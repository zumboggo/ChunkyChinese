import { adoptLegacy, scoped, markChanged, dailyKey, earnReview, reviewCounter, type Attempt, type Daily } from './lantern/reviews'
import {validReviewDays} from './scheduler'
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import JSZip from 'jszip'
import {
  basenameWithoutExt,
  makeWordId,
  normalizeFilename,
  parseCsv,
  sentencesFromCsvRows,
  stableHash,
  vocabFromCsvRows,
} from './csv'
import { getSentencePool } from './sentenceListening'
import type {
  AudioClip,
  ClipPack,
  ClipManifestEntry,
  ClipPackManifest,
  DashboardRange,
  DashboardStats,
  FsrsRating,
  HostedClipPack,
  HostedReaderPack,
  HotkeySettings,
  ImportSummary,
  ListeningEvent,
  ReaderBook,
  ReaderTextSyncRecord,
  ReaderPack,
  ReaderProgress,
  ReaderQueueState,
  ReaderSession,
  ReaderSessionStats,
  RenderedLesson,
  Sentence,
  SentenceSrsRecord,
  StudyTimeAdjustment,
  UserSettings,
  VocabWord,
  WordStatus,
  DictionaryEntry,
} from './types'
import { GENERATED_STORIES_PACK_ID, GENERATED_STORIES_PACK_NAME } from './generatedStories'
import {
  SAVED_FROM_READING_DECK_ID,
  effectiveWordDeckIds,
  sanitizeSelectedFlashcardDeckIds,
  uniqueDeckIds,
} from './flashcardDecks'
import { adjustedHistoricalStudySeconds, studySecondsForEvent } from './studyTime'
import { PRIVATE_CLIP_PACKS, PRIVATE_READER_PACKS } from './contentCatalog'
import { downloadPrivateContent } from './supabaseSync'
import { buildReadingProgress, qualifyReadingSession, READING_MEASUREMENT_VERSION } from './readingProgress'
import {
  applyFsrsRating,
  isEligibleForReadingCredit,
  isFsrsCardDue,
  isFsrsCardDueSoon,
  isNewFsrsCard,
  masteryForWord,
} from './scheduler'

type ProgressImportField =
  | 'lastReviewedAt'
  | 'seenCount'
  | 'correctCount'
  | 'wrongCount'
  | 'listenedSeconds'
  | 'fsrsDueAt'
  | 'fsrsIntervalDays'
  | 'fsrsEase'
  | 'fsrsRepetitions'
  | 'fsrsLapses'
  | 'fsrsState'
  | 'fsrsStability'
  | 'fsrsDifficulty'
  | 'fsrsLearningSteps'
  | 'readingAddedAt'
  | 'archivedAt'

type ProgressImportFields = Partial<Record<ProgressImportField, boolean>>

interface UpsertWordsOptions {
  progressFields?: ProgressImportFields
}

const DB_NAME = 'chunky-chinese-vocab'
const DB_VERSION = 11
const LMS_PACK_ID = 'lms-1000-azure'
const LMS_TEXT_FIX_VERSION = '2026-05-30-cedict-cleanup'
const ENGLISH_ONLY_CARD_CLEANUP_VERSION = '2026-07-09-english-only-duplicates'
const READER_PACK_FIX_VERSION = '2026-07-16-just-friends-eight-sentence-art'
const LMS_READER_TEXT_FIX_VERSION = '2026-07-22-phone-length-splits'
const AUDIO_LINK_REPAIR_VERSION = '2026-07-10-startup-link-repair'

export interface SyncMetadata {
  userId?: string
  lastSyncedAt?: string
}

export const DEFAULT_HOTKEYS: HotkeySettings = {
  choiceA: '1',
  choiceB: '2',
  choiceC: '3',
  choiceD: '4',
  choiceE: '5',
  choiceF: '6',
  playPause: 'p',
}

interface ChunkyDB extends DBSchema {
  vocabWords: {
    key: string
    value: VocabWord
    indexes: { status: WordStatus; lessonNumber: number }
  }
  sentences: {
    key: string
    value: Sentence
  }
  audioClips: {
    key: string
    value: AudioClip
    indexes: { type: string; filename: string }
  }
  listeningEvents: {
    key: string
    value: ListeningEvent
    indexes: { timestamp: string; type: string }
  }
  renderedLessons: {
    key: string
    value: RenderedLesson
  }
  clipPacks: {
    key: string
    value: ClipPack
  }
  readerPacks: {
    key: string
    value: ReaderPack
  }
  readerBooks: {
    key: string
    value: ReaderBook
    indexes: { packId: string }
  }
  readerProgress: {
    key: string
    value: ReaderProgress
    indexes: { bookId: string; packId: string }
  }
  readerSessions: {
    key: string
    value: ReaderSession
    indexes: { bookId: string; packId: string; startedAt: string }
  }
  settings: {
    key: string
    value: unknown
  }
  dictionary: {
    key: string
    value: DictionaryEntry
  }
  sentenceSrs: {
    key: string
    value: SentenceSrsRecord
  }
}

let dbPromise: Promise<IDBPDatabase<ChunkyDB>> | undefined
let bundledDictionaryPromise: Promise<Map<string, DictionaryEntry>> | undefined

export function getDB(): Promise<IDBPDatabase<ChunkyDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ChunkyDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('vocabWords')) {
          const words = db.createObjectStore('vocabWords', { keyPath: 'id' })
          words.createIndex('status', 'status')
          words.createIndex('lessonNumber', 'lessonNumber')
        }
        if (!db.objectStoreNames.contains('sentences')) {
          db.createObjectStore('sentences', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('audioClips')) {
          const audio = db.createObjectStore('audioClips', { keyPath: 'id' })
          audio.createIndex('type', 'type')
          audio.createIndex('filename', 'filename')
        }
        if (!db.objectStoreNames.contains('listeningEvents')) {
          const events = db.createObjectStore('listeningEvents', { keyPath: 'id' })
          events.createIndex('timestamp', 'timestamp')
          events.createIndex('type', 'type')
        }
        if (!db.objectStoreNames.contains('renderedLessons')) {
          db.createObjectStore('renderedLessons', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('clipPacks')) {
          db.createObjectStore('clipPacks', { keyPath: 'id' })
        }
        if (!db.objectStoreNames.contains('readerPacks')) {
          db.createObjectStore('readerPacks', { keyPath: 'packId' })
        }
        if (!db.objectStoreNames.contains('readerBooks')) {
          const readerBooks = db.createObjectStore('readerBooks', { keyPath: 'id' })
          readerBooks.createIndex('packId', 'packId')
        }
        if (!db.objectStoreNames.contains('readerProgress')) {
          const readerProgress = db.createObjectStore('readerProgress', { keyPath: 'id' })
          readerProgress.createIndex('bookId', 'bookId')
          readerProgress.createIndex('packId', 'packId')
        }
        if (!db.objectStoreNames.contains('readerSessions')) {
          const readerSessions = db.createObjectStore('readerSessions', { keyPath: 'id' })
          readerSessions.createIndex('bookId', 'bookId')
          readerSessions.createIndex('packId', 'packId')
          readerSessions.createIndex('startedAt', 'startedAt')
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings')
        }
        if (!db.objectStoreNames.contains('dictionary')) {
          db.createObjectStore('dictionary', { keyPath: 'simplified' })
        }
        if (!db.objectStoreNames.contains('sentenceSrs')) {
          db.createObjectStore('sentenceSrs', { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

export async function getDictionaryCount(): Promise<number> {
  const db = await getDB()
  return await db.count('dictionary')
}

export async function downloadDictionary(
  onProgress?: (progress: string) => void,
  forceRefresh = false,
): Promise<void> {
  const db = await getDB()
  const count = await db.count('dictionary')
  if (count > 0 && !forceRefresh) return

  if (onProgress) onProgress('Downloading dictionary file (16MB)...')
  const response = await fetchDictionary()

  if (onProgress) onProgress('Parsing JSON entries...')
  const entries = ((await response.json()) as RawDictionaryEntry[]).map(normalizeDictionaryEntry)
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Dictionary download did not contain any entries.')
  }

  const total = entries.length
  if (onProgress) onProgress(`Saving ${total.toLocaleString()} entries to database...`)
  if (forceRefresh) {
    await db.clear('dictionary')
  }

  const chunkSize = 10000
  for (let i = 0; i < total; i += chunkSize) {
    const chunk = entries.slice(i, i + chunkSize)
    const tx = db.transaction('dictionary', 'readwrite')
    for (const entry of chunk) {
      tx.store.put(entry)
    }
    await tx.done

    if (onProgress) {
      const percent = Math.min(100, Math.round(((i + chunk.length) / total) * 100))
      onProgress(`Saving entries to database: ${percent}%`)
    }
  }

  if (onProgress) onProgress('Dictionary download complete!')
}

export async function lookupDictionary(simplified: string): Promise<DictionaryEntry | undefined> {
  const dictionary = await loadBundledDictionary()
  return dictionary.get(simplified)
}

export async function seedLmsWordsIfEmpty(): Promise<number> {
  const db = await getDB()
  const count = await db.count('vocabWords')
  if (count > 0) {
    await ensureLmsPackForExistingWords()
    await applyBuiltInLmsCorrectionsIfNeeded()
    await cleanupAccidentalEnglishOnlyCards()
    return 0
  }

  const response = await fetch(`${import.meta.env.BASE_URL}seed/lms-vocab-1000.csv`)
  if (!response.ok) return 0
  const rows = parseCsv(await response.text())
  const pack = makeClipPack({
    id: LMS_PACK_ID,
    name: 'LMS 1000',
    source: 'hosted',
    language: 'zh-CN',
    description: 'Built-in Legendary Moonlight Sculptor 1000-word list.',
    browserTts: false,
  })
  const words = vocabFromCsvRows(rows, pack.id)
  pack.wordCount = words.length
  await db.put('clipPacks', pack)
  await upsertWords(words)
  await db.put('settings', new Date().toISOString(), 'lmsSeededAt')
  await db.put('settings', pack.id, 'activePackId')
  await db.put('settings', LMS_TEXT_FIX_VERSION, 'lmsTextFixVersion')
  await cleanupAccidentalEnglishOnlyCards()
  return words.length
}

async function ensureLmsPackForExistingWords(): Promise<void> {
  const db = await getDB()
  const existingPack = await db.get('clipPacks', LMS_PACK_ID)
  const activePackId = (await db.get('settings', 'activePackId')) as string | undefined
  if (existingPack && activePackId) return

  const response = await fetch(`${import.meta.env.BASE_URL}seed/lms-vocab-1000.csv`)
  if (!response.ok) return
  const rows = parseCsv(await response.text())
  const pack = existingPack ?? makeClipPack({
    id: LMS_PACK_ID,
    name: 'LMS 1000',
    source: 'hosted',
    language: 'zh-CN',
    description: 'Built-in Legendary Moonlight Sculptor 1000-word list.',
    browserTts: false,
  })
  const words = vocabFromCsvRows(rows, pack.id)
  pack.wordCount = words.length
  await db.put('clipPacks', pack)
  await upsertWords(words)
  if (!activePackId) {
    await db.put('settings', pack.id, 'activePackId')
  }
}

export async function applyBuiltInLmsCorrectionsIfNeeded(force = false): Promise<number> {
  const db = await getDB()
  const appliedVersion = (await db.get('settings', 'lmsTextFixVersion')) as string | undefined
  if (!force && appliedVersion === LMS_TEXT_FIX_VERSION) return 0

  const response = await fetch(`${import.meta.env.BASE_URL}seed/lms-vocab-1000.csv`)
  if (!response.ok) return 0
  const rows = parseCsv(await response.text())
  const seedWords = vocabFromCsvRows(rows, LMS_PACK_ID)
  const tx = db.transaction('vocabWords', 'readwrite')
  let updated = 0
  const now = new Date().toISOString()

  for (const seedWord of seedWords) {
    const existing = await tx.store.get(seedWord.id)
    if (!existing || existing.userEditedAt) continue

    const wordChanged = existing.word !== seedWord.word
    const meaningChanged = existing.meaning !== seedWord.meaning
    const pinyinChanged = (existing.pinyin ?? '') !== (seedWord.pinyin ?? '')
    const notesChanged = (existing.notes ?? '') !== (seedWord.notes ?? '')
    if (!wordChanged && !meaningChanged && !pinyinChanged && !notesChanged) continue

    await tx.store.put({
      ...existing,
      word: seedWord.word,
      meaning: seedWord.meaning,
      pinyin: seedWord.pinyin || existing.pinyin,
      notes: seedWord.notes || existing.notes,
      audioWordId: wordChanged ? undefined : existing.audioWordId,
      audioWordFilename: wordChanged ? undefined : existing.audioWordFilename,
      audioMeaningId: meaningChanged ? undefined : existing.audioMeaningId,
      audioMeaningFilename: meaningChanged ? undefined : existing.audioMeaningFilename,
      updatedAt: now,
    })
    updated += 1
  }

  await tx.done
  await db.put('settings', LMS_TEXT_FIX_VERSION, 'lmsTextFixVersion')
  return updated
}

export async function cleanupAccidentalEnglishOnlyCards(): Promise<number> {
  const db = await getDB()
  const appliedVersion = (await db.get('settings', 'englishOnlyCardCleanupVersion')) as string | undefined
  if (appliedVersion === ENGLISH_ONLY_CARD_CLEANUP_VERSION) return 0

  const words = await db.getAll('vocabWords')
  const chineseMeaningKeys = new Set(
    words
      .filter((word) => hasHanText(word.word))
      .flatMap((word) => englishCardKeys(word.meaning)),
  )
  const accidentalCards = words.filter((word) => isAccidentalEnglishOnlyCard(word, chineseMeaningKeys))
  if (accidentalCards.length === 0) {
    await db.put('settings', ENGLISH_ONLY_CARD_CLEANUP_VERSION, 'englishOnlyCardCleanupVersion')
    return 0
  }

  const tx = db.transaction('vocabWords', 'readwrite')
  for (const word of accidentalCards) {
    await tx.store.delete(word.id)
  }
  await tx.done
  await db.put('settings', ENGLISH_ONLY_CARD_CLEANUP_VERSION, 'englishOnlyCardCleanupVersion')
  return accidentalCards.length
}

export async function getAllWords(): Promise<VocabWord[]> {
  return (await (await getDB()).getAll('vocabWords')).sort((a, b) => {
    const lessonDelta = (a.lessonNumber ?? 9999) - (b.lessonNumber ?? 9999)
    if (lessonDelta !== 0) return lessonDelta
    return a.word.localeCompare(b.word, 'zh-Hans-CN')
  })
}

export function isActiveVocabWord(word: VocabWord): boolean {
  return !word.archivedAt
}

export async function getAllSentences(): Promise<Sentence[]> {
  return (await (await getDB()).getAll('sentences')).sort((a, b) =>
    a.chinese.localeCompare(b.chinese, 'zh-Hans-CN'),
  )
}

export async function getAllListeningEvents(): Promise<ListeningEvent[]> {
  return (await (await getDB()).getAll('listeningEvents')).sort(
    (a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp),
  )
}

export async function getAllAudioClips(): Promise<AudioClip[]> {
  return await (await getDB()).getAll('audioClips')
}

export async function getPromptAudioClips(): Promise<AudioClip[]> {
  return await (await getDB()).getAllFromIndex('audioClips', 'type', 'prompt')
}

export async function getAllClipPacks(): Promise<ClipPack[]> {
  return (await (await getDB()).getAll('clipPacks')).sort((a, b) =>
    a.name.localeCompare(b.name),
  )
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  readingGoalWords: 6000,
  readingGoalPages: 20,
  listeningGoalHours: 7.5,
  lingqCreatedGoal: 390,
  lingqLearnedGoal: 90,
  flashcardsPerDay: 50,
  listeningRepsGoal: 75,
  flashcardQueueMode: 'mixed',
  flashcardReviewDays: 127,
  selectedFlashcardDeckIds: ['all'],
  flashcardAudioFrontPercent: 40,
  darkMode: false,
  readerPinyinMode: 'adaptive',
  readerTheme: 'sepia',
  readerLargeText: false,
  readerFontScale: 1,
  readerLineHeight: 1.9,
  readerListeningRate: 0.8,
  readerListeningRepeats: 3,
  readerListeningPauseFactor: 1,
  readerListeningAutoAdvance: true,
  readerShowEnglish: true,
  readerStatusHighlight: true,
  readerCompactText: false,
  sentenceRepeats: 2,
  sentenceIncludeEnglish: true,
  sentencePauseFactor: 1,
  sentenceSessionSize: 5,
  sentenceRounds: 5,
  sentenceShuffle: false,
  sentencePoolId: 'china-life',
}

export interface AiStorySettings {
  /** Stored only in this device's IndexedDB; never synced or bundled. */
  openRouterApiKey: string
  model: string
  defaultSentenceCount: number
  /** Legacy setting retained only while older IndexedDB records migrate. */
  defaultLengthChars?: number
  generateCover: boolean
  generateAudio: boolean
  azureSpeechKey: string
  azureSpeechRegion: string
  azureVoice: string
}

export const DEFAULT_AI_STORY_SETTINGS: AiStorySettings = {
  openRouterApiKey: '',
  model: 'deepseek/deepseek-chat',
  defaultSentenceCount: 250,
  generateCover: true,
  generateAudio: false,
  azureSpeechKey: '',
  azureSpeechRegion: '',
  azureVoice: 'zh-CN-XiaoxiaoNeural',
}

export async function getAiStorySettings(): Promise<AiStorySettings> {
  const saved = (await (await getDB()).get('settings', 'aiStorySettings')) as
    | Partial<AiStorySettings>
    | undefined
  const merged = { ...DEFAULT_AI_STORY_SETTINGS, ...saved }
  if (saved && saved.defaultSentenceCount === undefined) merged.defaultSentenceCount = 250
  return merged
}

export async function saveAiStorySettings(settings: AiStorySettings): Promise<void> {
  await (await getDB()).put('settings', settings, 'aiStorySettings')
}

export async function getUserSettings(): Promise<UserSettings> {
  const db = await getDB()
  const saved = (await db.get('settings', 'userSettings')) as (Partial<UserSettings> & { coins?: number }) | undefined
  const { settings, cleaned } = sanitizeUserSettings(saved)
  if (cleaned) await db.put('settings', settings, 'userSettings')
  return settings
}

export async function saveUserSettings(settings: UserSettings): Promise<void> {
  await (await getDB()).put('settings', sanitizeUserSettings(settings).settings, 'userSettings')
}

export function sanitizeUserSettings(saved?: Partial<UserSettings> & { coins?: number; readerInterlinear?: boolean }): { settings: UserSettings; cleaned: boolean } {
  if (!saved) return { settings: DEFAULT_USER_SETTINGS, cleaned: false }
  const { coins: _coins, readerInterlinear: _legacyReaderInterlinear, ...rest } = saved
  const migrateReaderPlaylistDefaults = saved.readerListeningPauseFactor === undefined
  const merged = { ...DEFAULT_USER_SETTINGS, ...rest }
  const settings: UserSettings = {
    ...merged,
    flashcardReviewDays: validReviewDays(merged.flashcardReviewDays),
    readerPinyinMode: migrateReaderPlaylistDefaults ? 'adaptive' : merged.readerPinyinMode,
    selectedFlashcardDeckIds: sanitizeSelectedFlashcardDeckIds(merged.selectedFlashcardDeckIds),
    readerListeningRate: clampReaderListeningRate(merged.readerListeningRate),
    readerListeningRepeats: clampReaderListeningRepeats(migrateReaderPlaylistDefaults ? 3 : merged.readerListeningRepeats),
    readerListeningPauseFactor: clampNumber(merged.readerListeningPauseFactor, 0, 2, DEFAULT_USER_SETTINGS.readerListeningPauseFactor),
    readerListeningAutoAdvance: Boolean(merged.readerListeningAutoAdvance),
    readerShowEnglish: migrateReaderPlaylistDefaults ? true : merged.readerShowEnglish !== false,
    readerStatusHighlight: merged.readerStatusHighlight !== false,
    readerCompactText: Boolean(merged.readerCompactText),
    listeningRepsGoal: clampInt(merged.listeningRepsGoal, 10, 500, DEFAULT_USER_SETTINGS.listeningRepsGoal),
    sentenceRepeats: clampInt(merged.sentenceRepeats, 1, 5, DEFAULT_USER_SETTINGS.sentenceRepeats),
    sentenceIncludeEnglish: merged.sentenceIncludeEnglish !== false,
    sentencePauseFactor: clampNumber(merged.sentencePauseFactor, 0, 2, DEFAULT_USER_SETTINGS.sentencePauseFactor),
    sentenceSessionSize: clampInt(merged.sentenceSessionSize, 1, 10, DEFAULT_USER_SETTINGS.sentenceSessionSize),
    sentenceRounds: clampInt(merged.sentenceRounds, 1, 25, DEFAULT_USER_SETTINGS.sentenceRounds),
    sentenceShuffle: Boolean(merged.sentenceShuffle),
    sentencePoolId: getSentencePool(merged.sentencePoolId).id,
  }
  return {
    settings,
    cleaned:
      _coins !== undefined ||
      saved.readingGoalPages === undefined ||
      saved.readerListeningRate === undefined ||
      saved.readerListeningRepeats === undefined ||
      saved.readerListeningPauseFactor === undefined ||
      saved.readerListeningAutoAdvance === undefined ||
      saved.readerShowEnglish === undefined ||
      _legacyReaderInterlinear !== undefined ||
      saved.selectedFlashcardDeckIds === undefined ||
      JSON.stringify(settings.selectedFlashcardDeckIds) !== JSON.stringify(saved.selectedFlashcardDeckIds) ||
      settings.readerListeningRate !== saved.readerListeningRate ||
      settings.readerListeningRepeats !== saved.readerListeningRepeats ||
      settings.readerListeningPauseFactor !== saved.readerListeningPauseFactor,
  }
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, value))
}

function clampReaderListeningRate(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_USER_SETTINGS.readerListeningRate
  return Math.min(1.2, Math.max(0.6, Math.round(value * 10) / 10))
}

function clampReaderListeningRepeats(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_USER_SETTINGS.readerListeningRepeats
  return Math.min(5, Math.max(1, Math.round(value)))
}

export async function getSyncMetadata(): Promise<SyncMetadata> {
  const saved = (await (await getDB()).get('settings', 'syncMetadata')) as SyncMetadata | undefined
  return saved ?? {}
}

export async function saveSyncMetadata(metadata: SyncMetadata): Promise<void> {
  await (await getDB()).put('settings', metadata, 'syncMetadata')
}

export async function getActivePackId(): Promise<string | undefined> {
  return (await (await getDB()).get('settings', 'activePackId')) as string | undefined
}

export async function setActivePackId(packId: string | undefined): Promise<void> {
  const db = await getDB()
  if (packId) await db.put('settings', packId, 'activePackId')
  else await db.delete('settings', 'activePackId')
}

export async function getHotkeys(): Promise<HotkeySettings> {
  const saved = (await (await getDB()).get('settings', 'hotkeys')) as
    | (Partial<HotkeySettings> & {
        answerA?: string
        answerB?: string
        ratingGood?: string
        ratingEasy?: string
      })
    | undefined
  const savedUtilityKeys = {
    choiceE: saved?.choiceE ?? DEFAULT_HOTKEYS.choiceE,
    choiceF: saved?.choiceF ?? DEFAULT_HOTKEYS.choiceF,
    playPause: saved?.playPause ?? DEFAULT_HOTKEYS.playPause,
  }
  // Reset old default layouts to the current 1/2/3/4 choice layout while preserving utility keys.
  if (
    (saved?.choiceA === '3' && saved.choiceB === '4' && saved.choiceC === '5' && saved.choiceD === '6') ||
    (saved?.choiceA === '3' && saved.choiceB === '4' && saved.choiceC === '1' && saved.choiceD === '2')
  ) {
    return normalizeHotkeys({ ...DEFAULT_HOTKEYS, ...savedUtilityKeys })
  }
  return normalizeHotkeys({
    choiceA: saved?.choiceA ?? saved?.answerA ?? DEFAULT_HOTKEYS.choiceA,
    choiceB: saved?.choiceB ?? saved?.answerB ?? DEFAULT_HOTKEYS.choiceB,
    choiceC: saved?.choiceC ?? saved?.ratingGood ?? DEFAULT_HOTKEYS.choiceC,
    choiceD: saved?.choiceD ?? saved?.ratingEasy ?? DEFAULT_HOTKEYS.choiceD,
    choiceE: saved?.choiceE ?? DEFAULT_HOTKEYS.choiceE,
    choiceF: saved?.choiceF ?? DEFAULT_HOTKEYS.choiceF,
    playPause: saved?.playPause ?? DEFAULT_HOTKEYS.playPause,
  })
}

export async function saveHotkeys(hotkeys: HotkeySettings): Promise<void> {
  await (await getDB()).put('settings', normalizeHotkeys(hotkeys), 'hotkeys')
}

export async function getNewWordsPerDay(): Promise<number> {
  const db = await getDB()
  const saved = (await db.get('settings', 'newWordsPerDay')) as number | undefined
  const migratedOldDefault = (await db.get('settings', 'newWordsPerDayDefaultV2')) as boolean | undefined
  if (saved === 5 && !migratedOldDefault) {
    await db.put('settings', true, 'newWordsPerDayDefaultV2')
    await db.put('settings', 15, 'newWordsPerDay')
    return 15
  }
  return normalizeNewWordsPerDay(saved)
}

export async function saveNewWordsPerDay(value: number): Promise<void> {
  const db = await getDB()
  await db.put('settings', true, 'newWordsPerDayDefaultV2')
  await db.put('settings', normalizeNewWordsPerDay(value), 'newWordsPerDay')
}

export async function getStudyTimeAdjustment(): Promise<StudyTimeAdjustment | undefined> {
  const saved = (await (await getDB()).get('settings', 'studyTimeAdjustment')) as
    | StudyTimeAdjustment
    | undefined
  if (
    !saved ||
    !Number.isFinite(Date.parse(saved.cutoffAt)) ||
    !Number.isFinite(saved.scale) ||
    saved.scale < 0 ||
    !Number.isFinite(saved.targetMinutes) ||
    saved.targetMinutes < 0 ||
    !Number.isFinite(saved.rawSeconds) ||
    saved.rawSeconds < 0
  ) return undefined
  return saved
}

export async function setHistoricalStudyMinutes(targetMinutes: number): Promise<StudyTimeAdjustment> {
  if (!Number.isFinite(targetMinutes) || targetMinutes < 0) {
    throw new Error('Historical study minutes must be zero or greater.')
  }
  const db = await getDB()
  const [events, readerSessions] = await Promise.all([
    db.getAll('listeningEvents'),
    db.getAll('readerSessions'),
  ])
  const rawSeconds =
    events.reduce(
      (sum, event) => Number.isFinite(Date.parse(event.timestamp)) ? sum + studySecondsForEvent(event) : sum,
      0,
    ) +
    readerSessions.reduce(
      (sum, session) => Number.isFinite(Date.parse(session.startedAt))
        ? sum + Math.max(0, session.activeSeconds ?? 0)
        : sum,
      0,
    )
  const adjustment: StudyTimeAdjustment = {
    cutoffAt: new Date().toISOString(),
    scale: rawSeconds > 0 ? (targetMinutes * 60) / rawSeconds : 1,
    targetMinutes,
    rawSeconds,
  }
  await db.put('settings', adjustment, 'studyTimeAdjustment')
  return adjustment
}

export async function clearStudyTimeAdjustment(): Promise<void> {
  await (await getDB()).delete('settings', 'studyTimeAdjustment')
}

export async function getHostedClipPackIndex(): Promise<HostedClipPack[]> {
  return PRIVATE_CLIP_PACKS
}

export async function getHostedReaderPackIndex(): Promise<HostedReaderPack[]> {
  return PRIVATE_READER_PACKS
}

export async function getAudioClip(id: string): Promise<AudioClip | undefined> {
  return await (await getDB()).get('audioClips', id)
}

export async function getPromptClip(promptId: string): Promise<AudioClip | undefined> {
  const clips = await getAllAudioClips()
  return clips.find(
    (clip) =>
      clip.type === 'prompt' &&
      (clip.manifestId === promptId ||
        clip.id === promptId ||
        normalizePromptId(clip.label) === promptId),
  )
}

export async function upsertWords(words: VocabWord[], options: UpsertWordsOptions = {}): Promise<ImportSummary> {
  const db = await getDB()
  const tx = db.transaction('vocabWords', 'readwrite')
  let created = 0
  let updated = 0
  const warnings: string[] = []
  const explicitProgressFields = options.progressFields
  const explicitProgressImport = explicitProgressFields
    ? Object.values(explicitProgressFields).some(Boolean)
    : false

  for (const word of words) {
    const existing = await tx.store.get(word.id)
    if (existing) {
      updated += 1
      const hasProgress = hasImportedProgress(word)
      const preserveUserText = Boolean(existing.userEditedAt)
      const shouldUseProgressField = (field: ProgressImportField) =>
        explicitProgressFields ? Boolean(explicitProgressFields[field]) : hasProgress
      await tx.store.put({
        ...existing,
        word: preserveUserText ? existing.word : word.word,
        meaning: preserveUserText ? existing.meaning : word.meaning,
        status: shouldUseProgressField('fsrsState') ? word.status : existing.status,
        lessonNumber: word.lessonNumber ?? existing.lessonNumber,
        tags: word.tags?.length ? word.tags : existing.tags,
        partOfSpeech: word.partOfSpeech || existing.partOfSpeech,
        audioWordFilename: preserveUserText ? existing.audioWordFilename : word.audioWordFilename || existing.audioWordFilename,
        audioMeaningFilename: preserveUserText
          ? existing.audioMeaningFilename
          : word.audioMeaningFilename || existing.audioMeaningFilename,
        pinyin: preserveUserText ? existing.pinyin : word.pinyin || existing.pinyin,
        source: word.source || existing.source,
        notes: preserveUserText ? existing.notes : word.notes || existing.notes,
        fsrsDueAt: shouldUseProgressField('fsrsDueAt') ? word.fsrsDueAt || existing.fsrsDueAt : existing.fsrsDueAt,
        fsrsIntervalDays: shouldUseProgressField('fsrsIntervalDays')
          ? word.fsrsIntervalDays ?? existing.fsrsIntervalDays
          : existing.fsrsIntervalDays,
        fsrsEase: shouldUseProgressField('fsrsEase') ? word.fsrsEase ?? existing.fsrsEase : existing.fsrsEase,
        fsrsRepetitions: shouldUseProgressField('fsrsRepetitions')
          ? word.fsrsRepetitions ?? existing.fsrsRepetitions
          : existing.fsrsRepetitions,
        fsrsLapses: shouldUseProgressField('fsrsLapses') ? word.fsrsLapses ?? existing.fsrsLapses : existing.fsrsLapses,
        fsrsState: shouldUseProgressField('fsrsState') ? word.fsrsState ?? existing.fsrsState : existing.fsrsState,
        fsrsStability: shouldUseProgressField('fsrsStability')
          ? word.fsrsStability ?? existing.fsrsStability
          : existing.fsrsStability,
        fsrsDifficulty: shouldUseProgressField('fsrsDifficulty')
          ? word.fsrsDifficulty ?? existing.fsrsDifficulty
          : existing.fsrsDifficulty,
        fsrsLearningSteps: shouldUseProgressField('fsrsLearningSteps')
          ? word.fsrsLearningSteps ?? existing.fsrsLearningSteps
          : existing.fsrsLearningSteps,
        readingAddedAt: shouldUseProgressField('readingAddedAt')
          ? word.readingAddedAt || existing.readingAddedAt
          : existing.readingAddedAt,
        archivedAt: shouldUseProgressField('archivedAt')
          ? word.archivedAt || existing.archivedAt
          : existing.archivedAt,
        packIds: unique([...(existing.packIds ?? []), ...(word.packIds ?? [])]),
        deckIds: uniqueDeckIds([...effectiveWordDeckIds(existing), ...effectiveWordDeckIds(word)]),
        lastReviewedAt: shouldUseProgressField('lastReviewedAt')
          ? word.lastReviewedAt || existing.lastReviewedAt
          : existing.lastReviewedAt,
        seenCount: shouldUseProgressField('seenCount') ? word.seenCount : existing.seenCount,
        correctCount: shouldUseProgressField('correctCount') ? word.correctCount : existing.correctCount,
        wrongCount: shouldUseProgressField('wrongCount') ? word.wrongCount : existing.wrongCount,
        listenedSeconds: shouldUseProgressField('listenedSeconds') ? word.listenedSeconds : existing.listenedSeconds,
        updatedAt: new Date().toISOString(),
      })
    } else {
      created += 1
      await tx.store.put(word)
    }
  }

  await tx.done
  if (updated > 0 && explicitProgressImport) {
    warnings.push(
      'CSV included review progress columns, so matching existing words updated those FSRS/progress fields. JSON backup remains the safest full-progress format.',
    )
  }
  return { created, updated, skipped: 0, warnings }
}

export async function saveReaderVocabularyWord(
  text: string,
  pinyin: string,
  meaning: string,
): Promise<VocabWord> {
  const db = await getDB()
  const tx = db.transaction('vocabWords', 'readwrite')
  const store = tx.store
  const now = new Date().toISOString()
  const wordText = text.trim()
  const stableId = makeWordId(wordText)
  const existingById = await store.get(stableId)
  const existing =
    existingById ??
    (await store.getAll()).find((word) => word.word === wordText)

  const savedWord: VocabWord = existing
    ? {
        ...existing,
        word: existing.userEditedAt ? existing.word : wordText,
        pinyin: existing.userEditedAt ? existing.pinyin : pinyin || existing.pinyin,
        meaning: existing.userEditedAt ? existing.meaning : meaning || existing.meaning,
        status: existing.status || 'learning',
        readingAddedAt: existing.readingAddedAt ?? now,
        deckIds: uniqueDeckIds([...effectiveWordDeckIds(existing), SAVED_FROM_READING_DECK_ID]),
        archivedAt: undefined,
        updatedAt: now,
      }
    : {
        id: stableId,
        word: wordText,
        meaning,
        pinyin,
        status: 'learning',
        readingAddedAt: now,
        deckIds: [SAVED_FROM_READING_DECK_ID],
        seenCount: 0,
        correctCount: 0,
        wrongCount: 0,
        listenedSeconds: 0,
        createdAt: now,
        updatedAt: now,
      }

  await store.put(savedWord)
  await tx.done
  return savedWord
}

export async function archiveWord(wordId: string): Promise<VocabWord | undefined> {
  const db = await getDB()
  const word = await db.get('vocabWords', wordId)
  if (!word) return undefined
  const now = new Date().toISOString()
  const updatedWord: VocabWord = {
    ...word,
    archivedAt: word.archivedAt ?? now,
    updatedAt: now,
  }
  await db.put('vocabWords', updatedWord)
  return updatedWord
}

export async function restoreArchivedWord(wordId: string): Promise<VocabWord | undefined> {
  const db = await getDB()
  const word = await db.get('vocabWords', wordId)
  if (!word) return undefined
  const updatedWord: VocabWord = {
    ...word,
    archivedAt: undefined,
    updatedAt: new Date().toISOString(),
  }
  await db.put('vocabWords', updatedWord)
  return updatedWord
}

export async function upsertSentences(sentences: Sentence[]): Promise<ImportSummary> {
  const db = await getDB()
  const tx = db.transaction('sentences', 'readwrite')
  let created = 0
  let updated = 0

  for (const sentence of sentences) {
    const existing = await tx.store.get(sentence.id)
    if (existing) {
      updated += 1
      await tx.store.put({
        ...existing,
        chinese: sentence.chinese,
        english: sentence.english,
        targetWords: sentence.targetWords,
        difficulty: sentence.difficulty ?? existing.difficulty,
        tags: sentence.tags?.length ? sentence.tags : existing.tags,
        audioSentenceFilename:
          sentence.audioSentenceFilename || existing.audioSentenceFilename,
        audioEnglishFilename: sentence.audioEnglishFilename || existing.audioEnglishFilename,
        packIds: unique([...(existing.packIds ?? []), ...(sentence.packIds ?? [])]),
        updatedAt: new Date().toISOString(),
      })
    } else {
      created += 1
      await tx.store.put(sentence)
    }
  }

  await tx.done
  return { created, updated, skipped: 0, warnings: [] }
}

export async function importVocabCsv(text: string, packId?: string): Promise<ImportSummary> {
  const rows = parseCsv(text)
  return await upsertWords(vocabFromCsvRows(rows, packId), {
    progressFields: detectProgressImportFields(rows),
  })
}

export async function importSentencesCsv(text: string, packId?: string): Promise<ImportSummary> {
  return await upsertSentences(sentencesFromCsvRows(parseCsv(text), packId))
}

export async function importCsvTtsPack(
  text: string,
  name: string,
  language = 'zh-CN',
): Promise<ImportSummary> {
  const pack = makeClipPack({
    id: makePackId(name),
    name: name.trim() || 'CSV TTS Pack',
    source: 'csv',
    language,
    browserTts: true,
    description: 'CSV-only pack that uses browser text-to-speech when clips are missing.',
  })
  const summary = await importVocabCsv(text, pack.id)
  const db = await getDB()
  pack.wordCount = (await db.getAll('vocabWords')).filter((word) =>
    word.packIds?.includes(pack.id),
  ).length
  pack.sentenceCount = 0
  pack.audioCount = 0
  await db.put('clipPacks', pack)
  await db.put('settings', pack.id, 'activePackId')
  summary.warnings.push(
    'This CSV pack uses browser TTS for missing clips. It is best for foreground practice, not locked-phone background audio.',
  )
  return summary
}

export interface RatingContext {
  lantern?: Attempt
  lanternOwner?: string
  source?: ListeningEvent['source']
  sessionId?: string
  seconds?: number
}

export async function updateWordText(
  wordId: string,
  patch: Pick<VocabWord, 'word' | 'pinyin' | 'meaning' | 'notes'>,
): Promise<VocabWord | undefined> {
  const db = await getDB()
  const word = await db.get('vocabWords', wordId)
  if (!word) return

  const now = new Date().toISOString()
  const nextWord = patch.word.trim()
  const nextMeaning = patch.meaning.trim()
  const wordChanged = nextWord !== word.word
  const meaningChanged = nextMeaning !== word.meaning
  const updatedWord: VocabWord = {
    ...word,
    word: nextWord || word.word,
    pinyin: patch.pinyin?.trim() ?? '',
    meaning: nextMeaning || word.meaning,
    notes: patch.notes?.trim() ?? '',
    audioWordId: wordChanged ? undefined : word.audioWordId,
    audioWordFilename: wordChanged ? undefined : word.audioWordFilename,
    audioMeaningId: meaningChanged ? undefined : word.audioMeaningId,
    audioMeaningFilename: meaningChanged ? undefined : word.audioMeaningFilename,
    userEditedAt: now,
    updatedAt: now,
  }
  await db.put('vocabWords', updatedWord)
  return updatedWord
}

export async function rateWordFsrs(
  wordId: string,
  rating: FsrsRating,
  context: RatingContext = {},
): Promise<VocabWord | undefined> {
  const db = await getDB()
  const attempt = context.lantern
  const tx = db.transaction(attempt ? ['vocabWords', 'listeningEvents', 'settings'] : ['vocabWords', 'listeningEvents'], 'readwrite')
  const word = await tx.objectStore('vocabWords').get(wordId)
  if (!word) {
    await tx.done
    return
  }

  const id = attempt?.id ?? `event:${crypto.randomUUID()}`
  const events = tx.objectStore('listeningEvents')
  const previous = attempt && await events.get(id)
  if (attempt) {
    if (context.source !== 'flashcards' || word.archivedAt || attempt.before.id !== wordId ||
        (previous && (previous.itemId !== wordId || previous.sessionId !== context.sessionId))) {
      throw new Error('This review is no longer available.')
    }
    if (previous && !attempt.correcting) return word
    if (attempt.correcting ? !previous || previous.timestamp !== word.lastReviewedAt
      : attempt.before.lastReviewedAt !== word.lastReviewedAt) {
      throw new Error('This card changed. Return to the board and start a fresh review.')
    }
  }
  const now = previous ? new Date(previous.timestamp) : new Date()
  const nowIso = now.toISOString()
  const next = applyFsrsRating(attempt?.correcting ? attempt.before : word, rating, now)
  if (attempt && !previous) {
    const store = tx.objectStore('settings')
    const owner = context.lanternOwner ?? 'guest'
    await adoptLegacy(store,owner)
    const counter = scoped(reviewCounter,owner)
    const daily = scoped(dailyKey,owner)
    await store.put(Number(await store.get(counter) ?? 0) + 1, counter)
    await store.put(earnReview(await store.get(daily) as Daily | undefined,now),daily)
    await markChanged(store,owner)
  }
  const updatedWord = {
    ...word,
    ...next,
    lastReviewedAt: nowIso,
    updatedAt: previous ? new Date().toISOString() : nowIso,
  }

  await tx.objectStore('vocabWords').put(updatedWord)
  await events.put({
    id,
    timestamp: nowIso,
    type: 'fsrs_rating',
    itemType: 'word',
    itemId: wordId,
    correct: rating !== 'again',
    rating,
    source: context.source,
    sessionId: context.sessionId,
    seconds: previous?.seconds ?? context.seconds,
  })
  await tx.done

  return updatedWord
}

export interface ReadingExposureResult {
  updatedWords: VocabWord[]
  creditedWordIds: string[]
  promotedWords: VocabWord[]
}

// Passive reading credit: every exposure bumps seenCount; a word the user
// didn't look up also gains one reading exposure (max once per calendar day,
// see isEligibleForReadingCredit), and reaching READING_MASTERY_TARGET carries
// it to "known" via masteryForWord. Words looked up this sentence only get the
// seen bump — a lookup means you didn't recall it, so it shouldn't count.
export async function applyReadingExposures(
  exposures: Array<{ wordId: string; tapped: boolean }>,
): Promise<ReadingExposureResult> {
  const result: ReadingExposureResult = {
    updatedWords: [],
    creditedWordIds: [],
    promotedWords: [],
  }
  const deduped = new Map<string, boolean>()
  for (const { wordId, tapped } of exposures) {
    deduped.set(wordId, (deduped.get(wordId) ?? false) || tapped)
  }
  if (deduped.size === 0) return result

  const db = await getDB()
  const tx = db.transaction('vocabWords', 'readwrite')
  const wordStore = tx.objectStore('vocabWords')
  const now = new Date()
  const nowIso = now.toISOString()

  for (const [wordId, tapped] of deduped) {
    const word = await wordStore.get(wordId)
    if (!word || word.archivedAt) continue
    let updated: VocabWord = {
      ...word,
      seenCount: word.seenCount + 1,
      updatedAt: nowIso,
    }
    if (!tapped && isEligibleForReadingCredit(word, now)) {
      const prevLevel = masteryForWord(word).level
      updated = {
        ...updated,
        readingExposures: (word.readingExposures ?? 0) + 1,
        lastReadingCreditAt: nowIso,
      }
      result.creditedWordIds.push(wordId)
      if (masteryForWord(updated).level > prevLevel) {
        result.promotedWords.push(updated)
      }
    }
    await wordStore.put(updated)
    result.updatedWords.push(updated)
  }
  await tx.done
  return result
}

// Before reading credit became an exposure meter (Jul 2026), each daily reading
// credit applied an FSRS "good" rating and logged a listeningEvents record with
// source 'reading'. Those events are the only surviving trace of that reading
// history, so words that were read back then start their exposure meter from
// the distinct days they were actually credited instead of zero.
export async function backfillReadingExposuresFromEvents(): Promise<number> {
  const db = await getDB()
  const done = (await db.get('settings', 'readingExposureBackfillV1')) as boolean | undefined
  if (done) return 0

  const events = await db.getAll('listeningEvents')
  const daysByWord = new Map<string, Set<string>>()
  for (const event of events) {
    if (event.type !== 'fsrs_rating' || event.itemType !== 'word') continue
    if (event.source !== 'reading' || !event.itemId) continue
    const day = event.timestamp.slice(0, 10)
    const days = daysByWord.get(event.itemId) ?? new Set<string>()
    days.add(day)
    daysByWord.set(event.itemId, days)
  }

  let changed = 0
  if (daysByWord.size > 0) {
    const nowIso = new Date().toISOString()
    const tx = db.transaction('vocabWords', 'readwrite')
    for (const [wordId, days] of daysByWord) {
      const word = await tx.store.get(wordId)
      if (!word) continue
      const next = Math.max(word.readingExposures ?? 0, days.size)
      if (next === (word.readingExposures ?? 0)) continue
      await tx.store.put({ ...word, readingExposures: next, updatedAt: nowIso })
      changed += 1
    }
    await tx.done
  }
  await db.put('settings', true, 'readingExposureBackfillV1')
  return changed
}

export async function deleteWordPermanently(wordId: string): Promise<void> {
  const db = await getDB()
  await db.delete('vocabWords', wordId)
}

export async function recordEvent(event: Omit<ListeningEvent, 'id' | 'timestamp'>) {
  const db = await getDB()
  await db.put('listeningEvents', {
    ...event,
    id: `event:${crypto.randomUUID()}`,
    timestamp: new Date().toISOString(),
  })
}

export async function getReviewSignalEvents(): Promise<ListeningEvent[]> {
  const db = await getDB()
  return (await db.getAll('listeningEvents'))
    .filter((event) => event.type === 'fsrs_rating' || event.type === 'quiz_answer')
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
}

export async function putSyncedWords(words: VocabWord[]): Promise<void> {
  if (words.length === 0) return
  const db = await getDB()
  const tx = db.transaction('vocabWords', 'readwrite')
  for (const word of words) {
    await tx.store.put(word)
  }
  await tx.done
}

export async function putSyncedListeningEvents(events: ListeningEvent[]): Promise<void> {
  if (events.length === 0) return
  const db = await getDB()
  const tx = db.transaction('listeningEvents', 'readwrite')
  for (const event of events) {
    await tx.store.put(event)
  }
  await tx.done
}

export async function recordQuizAnswer(wordId: string, correct: boolean): Promise<void> {
  const db = await getDB()
  const tx = db.transaction(['vocabWords', 'listeningEvents'], 'readwrite')
  const word = await tx.objectStore('vocabWords').get(wordId)
  if (!word) {
    await tx.done
    return
  }

  const now = new Date().toISOString()
  await tx.objectStore('vocabWords').put({
    ...word,
    correctCount: word.correctCount + (correct ? 1 : 0),
    wrongCount: word.wrongCount + (correct ? 0 : 1),
    lastReviewedAt: now,
    updatedAt: now,
  })
  await tx.objectStore('listeningEvents').put({
    id: `event:${crypto.randomUUID()}`,
    timestamp: now,
    type: 'quiz_answer',
    itemType: 'quiz',
    itemId: wordId,
    correct,
  })
  await tx.done

}

export async function completeWordExposure(wordId: string, seconds = 0): Promise<void> {
  const db = await getDB()
  const word = await db.get('vocabWords', wordId)
  if (!word) return
  await db.put('vocabWords', {
    ...word,
    seenCount: word.seenCount + 1,
    listenedSeconds: word.listenedSeconds + seconds,
    lastReviewedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  })
}

export async function deferWordsAfterListening(wordIds: string[], days = 1): Promise<void> {
  if (wordIds.length === 0) return
  const db = await getDB()
  const tx = db.transaction('vocabWords', 'readwrite')
  const store = tx.objectStore('vocabWords')
  const now = new Date()
  const nowIso = now.toISOString()
  const listeningDueAt = new Date(now.getTime() + days * 86_400_000)

  for (const wordId of new Set(wordIds)) {
    const word = await store.get(wordId)
    if (!word) continue
    const existingDueTime = word.fsrsDueAt ? Date.parse(word.fsrsDueAt) : Number.NaN
    const nextDueAt =
      Number.isFinite(existingDueTime) && existingDueTime > listeningDueAt.getTime()
        ? new Date(existingDueTime)
        : listeningDueAt
    await store.put({
      ...word,
      fsrsDueAt: nextDueAt.toISOString(),
      seenCount: word.seenCount + 1,
      lastReviewedAt: nowIso,
      updatedAt: nowIso,
    })
  }

  await tx.done
}

export async function importAudioFiles(files: FileList | File[], packId?: string): Promise<ImportSummary> {
  const fileArray = Array.from(files).filter((file) =>
    file.name.toLocaleLowerCase().endsWith('.mp3'),
  )
  const db = await getDB()
  const words = await db.getAll('vocabWords')
  const sentences = await db.getAll('sentences')
  const tx = db.transaction(['audioClips', 'vocabWords', 'sentences'], 'readwrite')
  let created = 0
  let updated = 0
  let linkedAudio = 0
  const warnings: string[] = []

  for (const file of fileArray) {
    const path = normalizeFilename(readRelativePath(file) || file.name)
    const filename = file.name
    const type = detectAudioType(path)
    const label = basenameWithoutExt(path)
    const id = `audio:${stableHash(`${path}|${file.size}|${file.lastModified}`)}`
    const existing = await tx.objectStore('audioClips').get(id)
    const clip: AudioClip = {
      id,
      type,
      label,
      filename,
      path,
      blob: file,
      packId,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      linkedWordIds: existing?.linkedWordIds,
      linkedSentenceId: existing?.linkedSentenceId,
    }
    await tx.objectStore('audioClips').put(clip)
    if (existing) updated += 1
    else created += 1

    const linked = await linkClip(tx, clip, words, sentences)
    linkedAudio += linked
    if (linked === 0) warnings.push(`No match for ${path}`)
  }

  await tx.done
  return { created, updated, skipped: 0, linkedAudio, warnings }
}

export async function importClipPackFiles(files: FileList | File[]): Promise<ImportSummary> {
  const fileArray = Array.from(files)
  const fileByPath = new Map<string, File>()
  for (const file of fileArray) {
    const path = normalizeFilename(readRelativePath(file) || file.name)
    fileByPath.set(path, file)
    fileByPath.set(file.name.toLocaleLowerCase(), file)
  }

  const manifestFile = findPackFile(fileArray, 'clips_manifest.json')
  if (!manifestFile) {
    return {
      created: 0,
      updated: 0,
      skipped: 0,
      warnings: ['No clips_manifest.json found in the selected clip pack.'],
    }
  }

  const manifest = JSON.parse(await manifestFile.text()) as ClipPackManifest
  const packId = makePackId(manifest.packName || 'Clip pack')
  const pack = makeClipPack({
    id: packId,
    name: manifest.packName || packId,
    source: 'folder',
    browserTts: false,
  })
  const warnings: string[] = []
  let importedWords = 0
  let importedSentences = 0

  const vocabFile = findPackFile(fileArray, manifest.vocabCsvPath ?? 'vocab.csv')
  if (vocabFile) {
    const summary = await importVocabCsv(await vocabFile.text(), packId)
    importedWords = summary.created + summary.updated
    warnings.push(...summary.warnings)
  } else {
    warnings.push('No vocab.csv found in clip pack.')
  }

  const sentencesFile = findPackFile(fileArray, manifest.sentencesCsvPath ?? 'sentences.csv')
  if (sentencesFile) {
    const summary = await importSentencesCsv(await sentencesFile.text(), packId)
    importedSentences = summary.created + summary.updated
  } else {
    warnings.push('No sentences.csv found in clip pack.')
  }

  const db = await getDB()
  const words = await db.getAll('vocabWords')
  const sentences = await db.getAll('sentences')
  const tx = db.transaction(['audioClips', 'vocabWords', 'sentences'], 'readwrite')
  let created = 0
  let updated = 0
  let skipped = 0
  let linkedAudio = 0

  for (const entry of manifest.clips ?? []) {
    const file = resolveManifestFile(fileByPath, entry.path)
    if (!file) {
      skipped += 1
      warnings.push(`Missing audio file: ${entry.path}`)
      continue
    }

    const existing = await tx.objectStore('audioClips').get(entry.id)
    const clip: AudioClip = {
      id: entry.id,
      type: entry.type,
      label: entry.label || entry.text || basenameWithoutExt(entry.path),
      filename: file.name,
      path: normalizeFilename(entry.path),
      blob: file,
      linkedWordIds: entry.linkedWordIds,
      linkedSentenceId: entry.linkedSentenceId,
      manifestId: entry.id,
      text: entry.text,
      language: entry.language,
      provider: entry.provider,
      voice: entry.voice,
      packId,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    }
    await tx.objectStore('audioClips').put(clip)
    if (existing) updated += 1
    else created += 1
    linkedAudio += await linkClip(tx, clip, words, sentences, entry)
  }

  await tx.done
  linkedAudio += await repairAudioClipLinks()
  pack.wordCount = (await db.getAll('vocabWords')).filter((word) =>
    word.packIds?.includes(packId),
  ).length
  pack.sentenceCount = (await db.getAll('sentences')).filter((sentence) =>
    sentence.packIds?.includes(packId),
  ).length
  pack.audioCount = created + updated
  await db.put('clipPacks', pack)
  await db.put('settings', manifest, 'lastClipPackManifest')
  await db.put('settings', packId, 'activePackId')
  return {
    created,
    updated,
    skipped,
    linkedAudio,
    importedWords,
    importedSentences,
    warnings,
  }
}

export async function importHostedClipPack(
  storagePath: string,
  onProgress?: (completed: number, total: number, label: string) => void,
  hosted?: Partial<HostedClipPack>,
): Promise<ImportSummary> {
  onProgress?.(0, 1, 'Downloading private pack')
  const archive = await downloadPrivateContent(storagePath)
  const files = await zipToFiles(archive)
  onProgress?.(1, 1, hosted?.name ?? 'Importing pack')
  return importClipPackFiles(files)
}

export async function seedReaderBooksIfEmpty(): Promise<number> {
  const db = await getDB()
  const existingBooks = await db.getAll('readerBooks')
  const currentFixVersion = await db.get('settings', 'readerPackFixVersion')
  const currentLmsTextFixVersion = await db.get('settings', 'lmsReaderTextFixVersion')
  const hostedPacks = await getHostedReaderPackIndex()
  const installedPackIds = new Set(existingBooks.map((book) => book.packId))
  const hasEveryHostedPack = hostedPacks.every((pack) => installedPackIds.has(pack.id))
  const lmsIllustrationsAreCurrent = existingBooks
    .filter((book) => book.packId === 'lms-books')
    .every((book) => {
      const sentenceCount = book.stories.flatMap((story) => story.sentences).length
      const expectedIllustrationCount = book.id === 'lms-book-1-chapters-16-20'
        ? sentenceCount
        : Math.ceil(sentenceCount / 2)
      return (book.illustrations?.length ?? 0) >= expectedIllustrationCount
    })
  const cachedReaderEnglishIsComplete = existingBooks.every((book) =>
    book.stories.every((story) =>
      story.sentences.every((sentence) => typeof sentence.english === 'string' && sentence.english.trim().length > 0),
    ),
  )
  if (
    currentFixVersion === READER_PACK_FIX_VERSION &&
    currentLmsTextFixVersion === LMS_READER_TEXT_FIX_VERSION &&
    existingBooks.length > 0 &&
    hasEveryHostedPack &&
    lmsIllustrationsAreCurrent &&
    cachedReaderEnglishIsComplete
  ) {
    return 0
  }
  if (hostedPacks.length === 0) return 0

  // Remove any packs (and their books) that are no longer in the hosted index.
  const hostedPackIds = new Set(hostedPacks.map((p) => p.id))
  const existingPacks = await db.getAll('readerPacks')
  for (const pack of existingPacks) {
    if (pack.packId !== GENERATED_STORIES_PACK_ID && !hostedPackIds.has(pack.packId)) {
      const staleTx = db.transaction(['readerPacks', 'readerBooks'], 'readwrite')
      await staleTx.objectStore('readerPacks').delete(pack.packId)
      const bookIndex = staleTx.objectStore('readerBooks').index('packId')
      let cursor = await bookIndex.openCursor(IDBKeyRange.only(pack.packId))
      while (cursor) {
        await cursor.delete()
        cursor = await cursor.continue()
      }
      await staleTx.done
    }
  }

  const results = await Promise.allSettled(
    hostedPacks.map((pack) =>
      importHostedReaderPack(pack.storagePath, undefined, pack, {
        downloadAudio: false,
      }),
    ),
  )
  const importedSentences = results.reduce(
    (total, result) =>
      result.status === 'fulfilled'
        ? total + (result.value.importedSentences ?? 0)
        : total,
    0,
  )
  if (results.every((result) => result.status === 'fulfilled')) {
    await db.put('settings', LMS_READER_TEXT_FIX_VERSION, 'lmsReaderTextFixVersion')
    await db.put('settings', READER_PACK_FIX_VERSION, 'readerPackFixVersion')
  } else {
    for (const result of results) {
      if (result.status === 'rejected') {
        console.warn('Could not seed a hosted reader pack.', result.reason)
      }
    }
  }
  return importedSentences
}

export async function getAllReaderPacks(): Promise<ReaderPack[]> {
  return (await (await getDB()).getAll('readerPacks')).sort((a, b) =>
    a.name.localeCompare(b.name),
  )
}

const temporaryReaderBooks = new Map<string, ReaderBook>()

export async function getAllReaderBooks(): Promise<ReaderBook[]> {
  return [...await (await getDB()).getAll('readerBooks'), ...temporaryReaderBooks.values()].sort(
    (a, b) => a.chapterStart - b.chapterStart || a.title.localeCompare(b.title),
  )
}

function buildGeneratedPackSummary(books: ReaderBook[]): ReaderPack {
  return {
    packId: GENERATED_STORIES_PACK_ID,
    name: GENERATED_STORIES_PACK_NAME,
    description: 'AI-generated local stories tuned to your known vocabulary.',
    language: 'zh-CN',
    createdAt: new Date().toISOString(),
    audioAvailable: false,
    synthesizedAudioCount: 0,
    storyCount: books.length,
    sentenceCount: books.reduce(
      (sum, item) => sum + item.stories.flatMap((story) => story.sentences).length,
      0,
    ),
    books: books.map((item) => ({
      id: item.id,
      title: item.title,
      book: item.book,
      chapterStart: item.chapterStart,
      chapterEnd: item.chapterEnd,
      storyCount: item.stories.length,
      sentenceCount: item.stories.flatMap((story) => story.sentences).length,
      path: item.path ?? '',
      coverImage: item.coverImage,
    })),
  }
}

export async function saveGeneratedReaderBook(book: ReaderBook, synced?: ReaderTextSyncRecord): Promise<void> {
  if (book.library?.temporary) {
    temporaryReaderBooks.set(book.id, book)
    return
  }
  const db = await getDB()
  // Exclude any previous version of this book so re-saving (e.g. appending a
  // chapter) updates the pack summary instead of duplicating the entry.
  const existingBooks = (await db.getAll('readerBooks')).filter(
    (row) => row.packId === GENERATED_STORIES_PACK_ID && row.id !== book.id,
  )
  const pack = buildGeneratedPackSummary([...existingBooks, book])
  const tx = db.transaction(['readerPacks', 'readerBooks', 'settings'], 'readwrite')
  const previous = await tx.objectStore('settings').get(`readerTextSync:${book.id}`) as ReaderTextSyncRecord | undefined
  await tx.objectStore('settings').put({ bookId: book.id, ownerId: synced?.ownerId ?? previous?.ownerId, updatedAt: synced?.updatedAt ?? new Date(Math.max(Date.now(), (Date.parse(previous?.updatedAt ?? '') || 0) + 1)).toISOString(), book: null }, `readerTextSync:${book.id}`)
  await tx.objectStore('readerPacks').put(pack)
  await tx.objectStore('readerBooks').put(book)
  await tx.done
  temporaryReaderBooks.delete(book.id)
}

export async function deleteGeneratedReaderBook(bookId: string, synced?: ReaderTextSyncRecord): Promise<void> {
  if (temporaryReaderBooks.delete(bookId)) return
  const db = await getDB()
  const book = await db.get('readerBooks', bookId)
  if (!book || book.packId !== GENERATED_STORIES_PACK_ID) return
  const tx = db.transaction(
    ['readerBooks', 'readerPacks', 'readerProgress', 'readerSessions', 'audioClips', 'settings'],
    'readwrite',
  )
  const previous = await tx.objectStore('settings').get(`readerTextSync:${bookId}`) as ReaderTextSyncRecord | undefined
  await tx.objectStore('settings').put({ bookId, ownerId: synced?.ownerId ?? previous?.ownerId, updatedAt: synced?.updatedAt ?? new Date(Math.max(Date.now(), (Date.parse(previous?.updatedAt ?? '') || 0) + 1)).toISOString(), book: null }, `readerTextSync:${bookId}`)
  await tx.objectStore('readerBooks').delete(bookId)
  for (const key of await tx.objectStore('readerProgress').index('bookId').getAllKeys(bookId)) {
    await tx.objectStore('readerProgress').delete(key)
  }
  for (const key of await tx.objectStore('readerSessions').index('bookId').getAllKeys(bookId)) {
    await tx.objectStore('readerSessions').delete(key)
  }
  // Clip ids are `${bookId}:audio...`; the store has no packId index, so
  // delete by key-prefix range.
  await tx.objectStore('audioClips').delete(
    IDBKeyRange.bound(`${bookId}:audio`, `${bookId}:audio￿`),
  )
  const remaining = await tx.objectStore('readerBooks').index('packId').getAll(GENERATED_STORIES_PACK_ID)
  if (remaining.length === 0) {
    await tx.objectStore('readerPacks').delete(GENERATED_STORIES_PACK_ID)
  } else {
    await tx.objectStore('readerPacks').put(buildGeneratedPackSummary(remaining))
  }
  await tx.done
}

export async function saveAudioClip(clip: AudioClip): Promise<void> {
  await (await getDB()).put('audioClips', clip)
}

export async function saveWordMeaningAudio(wordId: string, clip: AudioClip): Promise<void> {
  const db = await getDB()
  const tx = db.transaction(['audioClips', 'vocabWords'], 'readwrite')
  await tx.objectStore('audioClips').put(clip)
  const word = await tx.objectStore('vocabWords').get(wordId)
  if (word) {
    await tx.objectStore('vocabWords').put({
      ...word,
      audioMeaningId: clip.id,
      audioMeaningFilename: clip.filename,
      updatedAt: new Date().toISOString(),
    })
  }
  await tx.done
}

export async function repairAudioClipLinks(): Promise<number> {
  const db = await getDB()
  const words = await db.getAll('vocabWords')
  const sentences = await db.getAll('sentences')
  const clips = await db.getAll('audioClips')
  const tx = db.transaction(['vocabWords', 'sentences'], 'readwrite')
  let linkedAudio = 0

  for (const clip of clips) {
    linkedAudio += await linkClip(tx, clip, words, sentences)
  }

  await tx.done
  return linkedAudio
}

/** Critical-path seed check. Existing libraries skip all correction/cleanup scans. */
export async function seedCoreWordsIfEmpty(): Promise<number> {
  const db = await getDB()
  return (await db.count('vocabWords')) === 0 ? seedLmsWordsIfEmpty() : 0
}

/** Full repair is migration-only; imports continue to link their own clips incrementally. */
export async function repairAudioClipLinksIfNeeded(): Promise<number> {
  const db = await getDB()
  if (await db.get('settings', 'audioLinkRepairVersion') === AUDIO_LINK_REPAIR_VERSION) return 0
  const repaired = await repairAudioClipLinks()
  await db.put('settings', AUDIO_LINK_REPAIR_VERSION, 'audioLinkRepairVersion')
  return repaired
}

export async function getReaderProgress(
  packId: string,
  bookId: string,
): Promise<ReaderProgress | undefined> {
  return await (await getDB()).get('readerProgress', readerProgressId(packId, bookId))
}

export async function getAllReaderProgress(): Promise<ReaderProgress[]> {
  return (await (await getDB()).getAll('readerProgress')).sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  )
}

export async function getLatestReaderProgress(
  books: ReaderBook[],
): Promise<ReaderProgress | undefined> {
  const bookMap = new Map(books.map((book) => [book.id, book]))
  return (await getAllReaderProgress()).find((progress) => {
    if (progress.completedAt) return false
    const book = bookMap.get(progress.bookId)
    if (!book || book.packId !== progress.packId) return false
    const sentenceCount = book.stories.flatMap((story) => story.sentences).length
    return progress.sentenceIndex >= 0 && progress.sentenceIndex < sentenceCount
  })
}

export async function saveReaderProgress(progress: Omit<ReaderProgress, 'id' | 'updatedAt'>): Promise<void> {
  const db = await getDB()
  const id = readerProgressId(progress.packId, progress.bookId)
  const existing = await db.get('readerProgress', id)
  const completedAt = Object.prototype.hasOwnProperty.call(progress, 'completedAt')
    ? progress.completedAt
    : existing?.completedAt
  await db.put(
    'readerProgress',
    {
      ...progress,
      id,
      completedAt,
      updatedAt: new Date().toISOString(),
    },
  )
}

const READER_QUEUE_STATE_KEY = 'readerQueueState'

export async function getReaderQueueState(): Promise<ReaderQueueState> {
  const saved = (await (await getDB()).get('settings', READER_QUEUE_STATE_KEY)) as ReaderQueueState | undefined
  if (!saved || saved.version !== 1) {
    return { version: 1, orderedBookIds: [], excludedBookIds: [], updatedAt: '' }
  }
  return {
    version: 1,
    orderedBookIds: Array.isArray(saved.orderedBookIds) ? saved.orderedBookIds : [],
    excludedBookIds: Array.isArray(saved.excludedBookIds) ? saved.excludedBookIds : [],
    updatedAt: saved.updatedAt || '',
  }
}

export async function saveReaderQueueState(
  state: Omit<ReaderQueueState, 'version' | 'updatedAt'>,
): Promise<ReaderQueueState> {
  const value: ReaderQueueState = {
    ...state,
    version: 1,
    updatedAt: new Date().toISOString(),
  }
  await (await getDB()).put('settings', value, READER_QUEUE_STATE_KEY)
  return value
}

export async function putSyncedReaderProgress(progressRows: ReaderProgress[]): Promise<void> {
  if (progressRows.length === 0) return
  const db = await getDB()
  const tx = db.transaction('readerProgress', 'readwrite')
  for (const progress of progressRows) {
    await tx.store.put(progress)
  }
  await tx.done
}

export async function getSentenceSrs(id: string): Promise<SentenceSrsRecord | undefined> {
  return await (await getDB()).get('sentenceSrs', id)
}

export async function getAllSentenceSrs(): Promise<SentenceSrsRecord[]> {
  return await (await getDB()).getAll('sentenceSrs')
}

export async function saveSentenceSrs(record: SentenceSrsRecord): Promise<void> {
  await (await getDB()).put('sentenceSrs', record)
}

export async function getDueSentenceSrs(): Promise<SentenceSrsRecord[]> {
  const all = await getAllSentenceSrs()
  const now = Date.now()
  return all.filter((record) => {
    if (!record.fsrsDueAt) return true
    return Date.parse(record.fsrsDueAt) <= now
  })
}

export async function restoreWordFsrs(word: VocabWord): Promise<void> {
  const db = await getDB()
  await db.put('vocabWords', word)
}

/**
 * Each collection keeps its own place in the queue, so switching to "taxis" and
 * back to "LMS 1000" resumes each where you left it. The LMS pool keeps using
 * the original `sentenceQueueOffset` key so existing progress is not lost.
 */
function sentenceQueueOffsetKey(poolId?: string): string {
  return !poolId || poolId === 'lms-1000'
    ? 'sentenceQueueOffset'
    : `sentenceQueueOffset:${poolId}`
}

export async function getSentenceRepData(poolId?: string): Promise<{
  queueOffset: number
  repsToday: number
  totalReps: number
}> {
  const db = await getDB()
  const today = new Date().toISOString().slice(0, 10)
  const storedDate = (await db.get('settings', 'sentenceRepsDate')) as string | undefined
  const storedToday = storedDate === today
    ? ((await db.get('settings', 'sentenceRepsToday')) as number | undefined) ?? 0
    : 0
  const queueOffset =
    ((await db.get('settings', sentenceQueueOffsetKey(poolId))) as number | undefined) ?? 0
  const totalReps = ((await db.get('settings', 'sentenceTotalReps')) as number | undefined) ?? 0
  return { queueOffset, repsToday: storedToday, totalReps }
}

export async function saveSentenceRepData(delta: {
  reps: number
  queueOffset: number
  poolId?: string
}): Promise<{ repsToday: number; totalReps: number }> {
  const db = await getDB()
  const today = new Date().toISOString().slice(0, 10)
  const storedDate = (await db.get('settings', 'sentenceRepsDate')) as string | undefined
  const storedToday = storedDate === today
    ? ((await db.get('settings', 'sentenceRepsToday')) as number | undefined) ?? 0
    : 0
  const storedTotal = ((await db.get('settings', 'sentenceTotalReps')) as number | undefined) ?? 0
  const newToday = storedToday + delta.reps
  const newTotal = storedTotal + delta.reps
  await db.put('settings', today, 'sentenceRepsDate')
  await db.put('settings', newToday, 'sentenceRepsToday')
  await db.put('settings', newTotal, 'sentenceTotalReps')
  await db.put('settings', delta.queueOffset, sentenceQueueOffsetKey(delta.poolId))
  return { repsToday: newToday, totalReps: newTotal }
}

export async function putSyncedSentenceSrs(rows: SentenceSrsRecord[]): Promise<void> {
  if (rows.length === 0) return
  const db = await getDB()
  const tx = db.transaction('sentenceSrs', 'readwrite')
  for (const row of rows) {
    await tx.store.put(row)
  }
  await tx.done
}

function readerSessionId(bookId: string, startedAt: string): string {
  return `reader-session:${bookId}:${startedAt}`
}

export async function startReaderSession(
  packId: string,
  bookId: string,
): Promise<ReaderSession> {
  const session: ReaderSession = {
    id: readerSessionId(bookId, new Date().toISOString()),
    bookId,
    packId,
    startedAt: new Date().toISOString(),
    activeSeconds: 0,
    wordsRead: 0,
    sentenceIdsRead: [],
    exposuresCredited: 0,
    promotedWordIds: [],
    measurementVersion: READING_MEASUREMENT_VERSION,
    focusedActiveSeconds: 0,
    focusedWordsRead: 0,
    knownTokenCount: 0,
    learningTokenCount: 0,
    newTokenCount: 0,
    challengePercent: 0,
    progressQualified: false,
    baselinePhase: 1,
    updatedAt: new Date().toISOString(),
  }
  await (await getDB()).put('readerSessions', session)
  return session
}

export async function updateReaderSession(
  session: ReaderSession,
): Promise<void> {
  session.updatedAt = new Date().toISOString()
  await (await getDB()).put('readerSessions', session)
}

export async function getReaderSessionStats(): Promise<ReaderSessionStats> {
  const db = await getDB()
  const [sessions, adjustment] = await Promise.all([
    db.getAll('readerSessions'),
    getStudyTimeAdjustment(),
  ])
  const start = startOfToday()
  const todaySessions = sessions.filter((s) => new Date(s.startedAt) >= start)
  const todayActiveSeconds = todaySessions.reduce(
    (sum, s) => sum + adjustedHistoricalStudySeconds(s.activeSeconds, s.startedAt, adjustment),
    0,
  )
  const todayWordsRead = todaySessions.reduce((sum, s) => sum + s.wordsRead, 0)
  const todayPagesRead = new Set(todaySessions.flatMap((s) => s.sentenceIdsRead ?? [])).size
  const todayWpm = todayActiveSeconds > 0 ? Math.round((todayWordsRead / todayActiveSeconds) * 60) : 0
  return {
    todayActiveSeconds,
    todayWordsRead,
    todayPagesRead,
    todayWpm,
    totalSessions: sessions.length,
  }
}

export async function getAllReaderSessions(): Promise<ReaderSession[]> {
  return (await (await getDB()).getAll('readerSessions')).sort(
    (a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt),
  )
}

export async function putSyncedReaderSessions(sessions: ReaderSession[]): Promise<void> {
  if (sessions.length === 0) return
  const db = await getDB()
  const tx = db.transaction('readerSessions', 'readwrite')
  for (const session of sessions) await tx.store.put(session)
  await tx.done
}

export async function rebaselineReadingProgress(): Promise<number> {
  const db = await getDB()
  const sessions = (await db.getAll('readerSessions')).filter(qualifyReadingSession)
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
  if (sessions.length < 12) return 0
  const nextPhase = Math.max(1, ...sessions.map(session => session.baselinePhase ?? 1)) + 1
  const selected = sessions.slice(-12)
  const tx = db.transaction('readerSessions', 'readwrite')
  for (const session of selected) await tx.store.put({ ...session, baselinePhase: nextPhase, updatedAt: new Date().toISOString() })
  await tx.done
  return selected.length
}

export async function importHostedReaderPack(
  storagePath: string,
  onProgress?: (completed: number, total: number, label: string) => void,
  hosted?: Partial<HostedReaderPack>,
  options: { downloadAudio?: boolean } = {},
): Promise<ImportSummary> {
  onProgress?.(0, 1, 'Downloading private reader pack')
  const archivePaths = hosted?.storagePaths ?? [storagePath]
  const zips = await Promise.all(
    archivePaths.map(async (path) => JSZip.loadAsync(await downloadPrivateContent(path))),
  )
  const findEntry = (path: string) => zips.map((zip) => zip.file(path)).find(Boolean) ?? null
  const manifestEntry = findEntry('reader_manifest.json')
  if (!manifestEntry) throw new Error('Reader pack is missing reader_manifest.json.')
  const manifest = JSON.parse(await manifestEntry.async('text')) as ReaderPack
  const packId = hosted?.id ?? manifest.packId
  const syntheticBase = `${import.meta.env.BASE_URL}private-content/${packId}`
  const pack: ReaderPack = {
    ...manifest,
    packId,
    name: hosted?.name ?? manifest.name,
    description: hosted?.description ?? manifest.description,
    language: hosted?.language ?? manifest.language ?? 'zh-CN',
    baseUrl: syntheticBase,
    installedAt: new Date().toISOString(),
  }
  const books: ReaderBook[] = []
  for (const summary of pack.books) {
    const entry = findEntry(summary.path)
    if (!entry) throw new Error(`Reader pack is missing ${summary.path}.`)
    const book = JSON.parse(await entry.async('text')) as Omit<ReaderBook, 'packId'>
    books.push({ ...book, packId, path: summary.path, coverImage: book.coverImage ?? summary.coverImage })
  }

  const db = await getDB()
  const tx = db.transaction(['readerPacks', 'readerBooks'], 'readwrite')
  await tx.objectStore('readerPacks').put(pack)
  for (const book of books) await tx.objectStore('readerBooks').put(book)

  await tx.done

  const mediaEntries = zips.flatMap((zip) => Object.values(zip.files)).filter((entry) => {
    if (entry.dir || !/\.(?:mp3|webp|png|jpe?g|avif)$/iu.test(entry.name)) return false
    return options.downloadAudio !== false || !entry.name.toLowerCase().endsWith('.mp3')
  })
  let audioCount = 0
  const mediaCache = await caches.open('chunky-reader-downloads-v1')
  for (const [index, entry] of mediaEntries.entries()) {
    const blob = await entry.async('blob')
    const mediaUrl = `${syntheticBase}/${entry.name}`
    const response = new Response(blob, { headers: { 'Content-Type': contentTypeForMedia(entry.name) } })
    await mediaCache.put(mediaUrl, response.clone())
    await mediaCache.put(
      `${import.meta.env.BASE_URL}reader-packs/${packId}/${entry.name}`,
      response.clone(),
    )
    if (entry.name.toLowerCase().endsWith('.mp3')) audioCount += 1
    onProgress?.(index + 1, mediaEntries.length, entry.name)
  }
  const sentences = books.flatMap((book) => book.stories.flatMap((story) => story.sentences))
  const readerClips: AudioClip[] = []
  if (options.downloadAudio !== false) {
    for (const sentence of sentences) {
      if (!sentence.audioFilename || !sentence.audioClipId) continue
      const entry = findEntry(sentence.audioFilename)
      if (!entry) continue
      readerClips.push(readerSentenceToClip(sentence, await entry.async('blob'), packId, pack.voice))
    }
  }
  const audioTx = db.transaction('audioClips', 'readwrite')
  for (const clip of readerClips) await audioTx.objectStore('audioClips').put(clip)
  await audioTx.done
  return {
    created: audioCount,
    updated: 0,
    skipped: 0,
    linkedAudio: audioCount,
    importedWords: uniqueReaderWordCount(books),
    importedSentences: sentences.length,
    warnings: [],
  }
}

async function zipToFiles(archive: Blob): Promise<File[]> {
  const zip = await JSZip.loadAsync(archive)
  const files: File[] = []
  for (const entry of Object.values(zip.files)) {
    if (entry.dir || entry.name.toLowerCase().endsWith('.ssml')) continue
    const blob = await entry.async('blob')
    files.push(new File([blob], entry.name.split('/').pop() ?? entry.name, {
      type: contentTypeForMedia(entry.name),
    }))
    Object.defineProperty(files[files.length - 1], 'webkitRelativePath', { value: entry.name })
  }
  return files
}

function contentTypeForMedia(path: string): string {
  const lower = path.toLowerCase()
  if (lower.endsWith('.mp3')) return 'audio/mpeg'
  if (lower.endsWith('.json')) return 'application/json'
  if (lower.endsWith('.csv')) return 'text/csv'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  return 'application/octet-stream'
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const db = await getDB()
  const words = (await db.getAll('vocabWords')).filter(isActiveVocabWord)
  const events = await db.getAll('listeningEvents')
  const readerSessions = await db.getAll('readerSessions')
  const studyTimeAdjustment = await getStudyTimeAdjustment()
  const scopedWords = words
  const scopedWordIds = new Set(words.map((word) => word.id))
  const start = startOfToday()
  const todayEvents = events.filter((event) => new Date(event.timestamp) >= start)
  const now = Date.now()
  const soon = now + 24 * 60 * 60 * 1000
  const {flashcardReviewDays} = await getUserSettings()
  const dueWords = scopedWords.filter(word => isFsrsCardDue(word,now,flashcardReviewDays))
  const todayRatings = todayEvents.filter((event) => event.type === 'fsrs_rating' && scopedWordIds.has(event.itemId))
  const successfulRatingsToday = todayRatings.filter(
    (event) => event.rating === 'good' || event.rating === 'easy',
  )
  const heatmap = buildStudyHeatmap(events, readerSessions, 84, studyTimeAdjustment)
  const todayHeatmap = heatmap[heatmap.length - 1]
  const { ranges, previousRanges } = buildDashboardRangeStats(
    events,
    readerSessions,
    scopedWords,
    scopedWordIds,
    studyTimeAdjustment,
  )
  const flashcardSetEvents = events.filter((e) => e.type === 'complete' && e.source === 'flashcards' && e.seconds && e.seconds > 0)
  const avgFlashcardSetSeconds = flashcardSetEvents.length > 0
    ? flashcardSetEvents.reduce((sum, e) => sum + (e.seconds ?? 0), 0) / flashcardSetEvents.length
    : 0
  const lastFlashcardSetSeconds = flashcardSetEvents.length > 0
    ? flashcardSetEvents.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0].seconds ?? 0
    : 0

  return {
    counts: {
      new: scopedWords.filter(isNewFsrsCard).length,
      learning: scopedWords.filter(
        (word) => word.fsrsState === 'Learning' || word.fsrsState === 'Relearning',
      ).length,
      due: dueWords.length,
      scheduled: scopedWords.filter((word) => Boolean(word.fsrsDueAt)).length,
    },
    dueNow: dueWords.length,
    dueSoon: scopedWords.filter((word) => isFsrsCardDueSoon(word,now,soon,flashcardReviewDays)).length,
    scheduled: scopedWords.filter((word) => Boolean(word.fsrsDueAt)).length,
    minutesToday: (todayHeatmap?.studySeconds ?? 0) / 60,
    clipsCompletedToday: todayEvents.filter((event) => event.type === 'complete').length,
    listeningLessonsToday: todayEvents.filter(
      (event) => event.type === 'complete' && event.itemType === 'lesson' && event.source !== 'flashcards' && event.source !== 'game',
    ).length,
    knownToday: successfulRatingsToday.length,
    lingqsCreatedToday: todayRatings.length,
    lingqsLearnedToday: successfulRatingsToday.length,
    newWordsToday: scopedWords.filter(
      (word) =>
        (word.fsrsRepetitions ?? 0) <= 1 &&
        word.lastReviewedAt &&
        new Date(word.lastReviewedAt) >= start,
    ).length,
    ranges,
    previousRanges,
    currentStreak: calculateStreak(buildStudyHeatmap(events, readerSessions, 365, studyTimeAdjustment)),
    longestStreak: calculateLongestStreak(buildStudyHeatmap(events, readerSessions, 365, studyTimeAdjustment)),
    avgFlashcardSetSeconds,
    lastFlashcardSetSeconds,
    learningProcessSeries: buildLearningProcessSeries(events, readerSessions, scopedWordIds, 28, studyTimeAdjustment),
    studyHeatmap: heatmap,
    retentionSeries: buildRetentionSeries(scopedWords, events, 12),
    readingSeries: buildReadingSeries(readerSessions, 12, studyTimeAdjustment),
    readingProgress: buildReadingProgress(readerSessions),
  }
}

function calculateStreak(heatmap: DashboardStats['studyHeatmap']): number {
  if (heatmap.length === 0) return 0
  let streak = 0
  // heatmap[heatmap.length - 1] is today
  for (let i = heatmap.length - 1; i >= 0; i--) {
    if (heatmap[i].studySeconds > 0) {
      streak++
    } else if (i === heatmap.length - 1) {
      // If today is 0, we don't break the streak immediately, we check yesterday
      continue
    } else {
      break
    }
  }
  return streak
}

function calculateLongestStreak(heatmap: DashboardStats['studyHeatmap']): number {
  if (heatmap.length === 0) return 0
  let longest = 0
  let current = 0
  for (let i = 0; i < heatmap.length; i++) {
    if (heatmap[i].studySeconds > 0) {
      current++
      if (current > longest) longest = current
    } else {
      current = 0
    }
  }
  return longest
}

function buildDashboardRangeStats(
  events: ListeningEvent[],
  readerSessions: ReaderSession[],
  words: VocabWord[],
  scopedWordIds: Set<string>,
  adjustment?: StudyTimeAdjustment,
): Pick<DashboardStats, 'ranges' | 'previousRanges'> {
  const today = startOfToday()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const week = new Date(today)
  week.setDate(today.getDate() - today.getDay())
  const nextWeek = new Date(week)
  nextWeek.setDate(week.getDate() + 7)
  const lastWeek = new Date(week)
  lastWeek.setDate(week.getDate() - 7)
  const month = new Date(today.getFullYear(), today.getMonth(), 1)
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return {
    ranges: {
      today: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment, today, tomorrow),
      week: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment, week, nextWeek),
      month: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment, month, nextMonth),
      allTime: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment),
    },
    previousRanges: {
      today: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment, yesterday, today),
      week: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment, lastWeek, week),
      month: buildDashboardRangeStat(events, readerSessions, words, scopedWordIds, adjustment, lastMonth, month),
    },
  }
}

function buildDashboardRangeStat(
  events: ListeningEvent[],
  readerSessions: ReaderSession[],
  words: VocabWord[],
  scopedWordIds: Set<string>,
  adjustment?: StudyTimeAdjustment,
  start?: Date,
  end?: Date,
): DashboardStats['ranges'][DashboardRange] {
  const ratingEvents = events.filter((event) => {
    const time = Date.parse(event.timestamp)
    return (
      event.type === 'fsrs_rating' &&
      scopedWordIds.has(event.itemId) &&
      Number.isFinite(time) &&
      (!start || time >= start.getTime()) &&
      (!end || time < end.getTime())
    )
  })
  const studySeconds =
    events
      .filter((event) => {
        const time = Date.parse(event.timestamp)
        return (
          Number.isFinite(time) &&
          (!start || time >= start.getTime()) &&
          (!end || time < end.getTime())
        )
      })
      .reduce(
        (sum, event) => sum + adjustedHistoricalStudySeconds(studySecondsForEvent(event), event.timestamp, adjustment),
        0,
      ) +
    readerSessions
      .filter((session) => {
        const time = Date.parse(session.startedAt)
        return (
          Number.isFinite(time) &&
          (!start || time >= start.getTime()) &&
          (!end || time < end.getTime())
        )
      })
      .reduce(
        (sum, session) => sum + adjustedHistoricalStudySeconds(session.activeSeconds ?? 0, session.startedAt, adjustment),
        0,
      )
  return {
    cardsReviewed: ratingEvents.length,
    successfulRecalls: ratingEvents.filter((event) => event.rating === 'good' || event.rating === 'easy').length,
    studyMinutes: studySeconds / 60,
    newWords: words.filter((word) => {
      const reviewedAt = Date.parse(word.lastReviewedAt ?? '')
      return (
        (word.fsrsRepetitions ?? 0) <= 1 &&
        Number.isFinite(reviewedAt) &&
        (!start || reviewedAt >= start.getTime()) &&
        (!end || reviewedAt < end.getTime())
      )
    }).length,
    readingGraduatedWords: words.filter((word) => {
      const readingAddedAt = Date.parse(word.readingAddedAt ?? '')
      return (
        Number.isFinite(readingAddedAt) &&
        (!start || readingAddedAt >= start.getTime()) &&
        (!end || readingAddedAt < end.getTime())
      )
    }).length,
  }
}

export async function saveRenderedLesson(lesson: RenderedLesson): Promise<void> {
  await (await getDB()).put('renderedLessons', lesson)
}

export async function getAllRenderedLessons(): Promise<RenderedLesson[]> {
  return (await (await getDB()).getAll('renderedLessons')).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  )
}

export async function exportBackup(owner='guest'): Promise<string> {
  const {loadLocal}=await import('./lantern/snapshot')
  const {snapshot:lantern}=await loadLocal(owner)
  const db = await getDB()
  const backup = {
    lantern,
    exportedAt: new Date().toISOString(),
    vocabWords: await db.getAll('vocabWords'),
    sentences: await db.getAll('sentences'),
    listeningEvents: await db.getAll('listeningEvents'),
    clipPacks: await db.getAll('clipPacks'),
    readerPacks: await db.getAll('readerPacks'),
    readerBooks: await db.getAll('readerBooks'),
    readerProgress: await db.getAll('readerProgress'),
    readerSessions: await db.getAll('readerSessions'),
    settings: {
      lmsSeededAt: await db.get('settings', 'lmsSeededAt'),
      activePackId: await db.get('settings', 'activePackId'),
      userSettings: await getUserSettings(),
      hotkeys: await getHotkeys(),
      newWordsPerDay: await getNewWordsPerDay(),
      studyTimeAdjustment: await getStudyTimeAdjustment(),
    },
  }
  return JSON.stringify(backup, null, 2)
}

export async function importBackup(text: string, owner='guest'): Promise<ImportSummary> {
  const backup = JSON.parse(text) as {
    lantern?: unknown
    vocabWords?: VocabWord[]
    sentences?: Sentence[]
    listeningEvents?: ListeningEvent[]
    clipPacks?: ClipPack[]
    readerPacks?: ReaderPack[]
    readerBooks?: ReaderBook[]
    readerProgress?: ReaderProgress[]
    readerSessions?: ReaderSession[]
    settings?: {
      activePackId?: string
      userSettings?: UserSettings
      hotkeys?: HotkeySettings
      lmsSeededAt?: string
      newWordsPerDay?: number
      studyTimeAdjustment?: StudyTimeAdjustment
    }
  }
  const storage=backup.lantern!==undefined ? await import('./lantern/snapshot') : undefined
  const game=storage?.validateSnapshot(backup.lantern)
  const db = await getDB()
  const tx = db.transaction(
    [
      'settings',
      'vocabWords',
      'sentences',
      'listeningEvents',
      'clipPacks',
      'readerPacks',
      'readerBooks',
      'readerProgress',
      'readerSessions',
    ],
    'readwrite',
  )
  let created = 0
  let updated = 0

  for (const word of backup.vocabWords ?? []) {
    const existing = await tx.objectStore('vocabWords').get(word.id)
    await tx.objectStore('vocabWords').put(word)
    if (existing) updated += 1
    else created += 1
  }
  for (const sentence of backup.sentences ?? []) {
    await tx.objectStore('sentences').put(sentence)
  }
  for (const event of backup.listeningEvents ?? []) {
    await tx.objectStore('listeningEvents').put(event)
  }
  for (const pack of backup.clipPacks ?? []) {
    await tx.objectStore('clipPacks').put(pack)
  }
  for (const pack of backup.readerPacks ?? []) {
    await tx.objectStore('readerPacks').put(pack)
  }
  for (const book of backup.readerBooks ?? []) {
    await tx.objectStore('readerBooks').put(book)
  }
  for (const progress of backup.readerProgress ?? []) {
    await tx.objectStore('readerProgress').put(progress)
  }
  for (const session of backup.readerSessions ?? []) {
    await tx.objectStore('readerSessions').put(session)
  }
  if (game && storage) {
    const settings=tx.objectStore('settings')
    await adoptLegacy(settings,owner)
    await storage.replaceLocal(settings,owner,game)
  }
  await tx.done
  if (backup.settings?.activePackId) await db.put('settings', backup.settings.activePackId, 'activePackId')
  if (backup.settings?.userSettings) await saveUserSettings(backup.settings.userSettings)
  if (backup.settings?.hotkeys) await saveHotkeys(backup.settings.hotkeys)
  if (backup.settings?.lmsSeededAt) await db.put('settings', backup.settings.lmsSeededAt, 'lmsSeededAt')
  if (backup.settings?.newWordsPerDay !== undefined) {
    await saveNewWordsPerDay(backup.settings.newWordsPerDay)
  }
  if (backup.settings?.studyTimeAdjustment) {
    await db.put('settings', backup.settings.studyTimeAdjustment, 'studyTimeAdjustment')
  }
  return { created, updated, skipped: 0, warnings: [] }
}

async function linkClip(
  tx: {
    objectStore(name: 'vocabWords'): {
      put(value: VocabWord): Promise<IDBValidKey>
    }
    objectStore(name: 'sentences'): {
      put(value: Sentence): Promise<IDBValidKey>
    }
  },
  clip: AudioClip,
  words: VocabWord[],
  sentences: Sentence[],
  manifestEntry?: ClipManifestEntry,
): Promise<number> {
  const label = basenameWithoutExt(clip.path || clip.filename)
  const path = normalizeFilename(clip.path || clip.filename)
  let links = 0

  const manifestWordIds = new Set([
    ...(clip.linkedWordIds ?? []),
    ...(manifestEntry?.linkedWordIds ?? []),
  ])
  const manifestSentenceId = manifestEntry?.linkedSentenceId ?? clip.linkedSentenceId

  if (
    clip.type === 'word' ||
    clip.type === 'meaning' ||
    clip.type === 'combined' ||
    clip.type === 'prompt'
  ) {
    for (const word of words) {
      const wordFile = normalizeFilename(word.audioWordFilename)
      const meaningFile = normalizeFilename(word.audioMeaningFilename)
      const wordMatch =
        clip.type === 'word' &&
        (manifestWordIds.has(word.id) ||
          manifestWordIds.has(word.word) ||
          path === wordFile ||
          label === word.word.toLocaleLowerCase())
      const meaningMatch =
        clip.type === 'meaning' &&
        (manifestWordIds.has(word.id) ||
          manifestWordIds.has(word.word) ||
          path === meaningFile ||
          label === word.meaning.toLocaleLowerCase() ||
          label === word.meaning.toLocaleLowerCase().replaceAll(' ', '-'))

      if (wordMatch || meaningMatch) {
        const nextAudioWordId = wordMatch ? clip.id : word.audioWordId
        const nextAudioMeaningId = meaningMatch ? clip.id : word.audioMeaningId
        const nextPackIds = clip.packId
          ? unique([...(word.packIds ?? []), clip.packId])
          : word.packIds
        const changed =
          nextAudioWordId !== word.audioWordId ||
          nextAudioMeaningId !== word.audioMeaningId ||
          (clip.packId !== undefined && !(word.packIds ?? []).includes(clip.packId))
        if (!changed) continue
        const nextWord = {
          ...word,
          audioWordId: nextAudioWordId,
          audioMeaningId: nextAudioMeaningId,
          packIds: nextPackIds,
          updatedAt: new Date().toISOString(),
        }
        await tx.objectStore('vocabWords').put(nextWord)
        Object.assign(word, nextWord)
        links += 1
      }
    }
  }

  if (clip.type === 'sentence' || clip.type === 'sentenceMeaning') {
    for (const sentence of sentences) {
      const sentenceFile = normalizeFilename(sentence.audioSentenceFilename)
      const englishFile = normalizeFilename(sentence.audioEnglishFilename)
      const sentenceMatch =
        manifestSentenceId === sentence.id ||
        path === sentenceFile ||
        label === sentence.chinese.toLocaleLowerCase()
      const englishMatch =
        manifestSentenceId === sentence.id ||
        path === englishFile ||
        label === sentence.english.toLocaleLowerCase() ||
        label === sentence.english.toLocaleLowerCase().replaceAll(' ', '-')

      if (clip.type === 'sentence' && sentenceMatch) {
        const nextPackIds = clip.packId
          ? unique([...(sentence.packIds ?? []), clip.packId])
          : sentence.packIds
        const changed =
          sentence.audioSentenceId !== clip.id ||
          (clip.packId !== undefined && !(sentence.packIds ?? []).includes(clip.packId))
        if (!changed) continue
        const nextSentence = {
          ...sentence,
          audioSentenceId: clip.id,
          packIds: nextPackIds,
          updatedAt: new Date().toISOString(),
        }
        await tx.objectStore('sentences').put(nextSentence)
        Object.assign(sentence, nextSentence)
        links += 1
      } else if (clip.type === 'sentenceMeaning' && englishMatch) {
        const nextPackIds = clip.packId
          ? unique([...(sentence.packIds ?? []), clip.packId])
          : sentence.packIds
        const changed =
          sentence.audioEnglishId !== clip.id ||
          (clip.packId !== undefined && !(sentence.packIds ?? []).includes(clip.packId))
        if (!changed) continue
        const nextSentence = {
          ...sentence,
          audioEnglishId: clip.id,
          packIds: nextPackIds,
          updatedAt: new Date().toISOString(),
        }
        await tx.objectStore('sentences').put(nextSentence)
        Object.assign(sentence, nextSentence)
        links += 1
      }
    }
  }

  return links
}

function detectAudioType(path: string): AudioClip['type'] {
  if (path.includes('/prompts/') || path.startsWith('prompts/')) return 'prompt'
  if (path.includes('/meanings/') || path.startsWith('meanings/')) return 'meaning'
  if (
    path.includes('/sentence_meanings/') ||
    path.startsWith('sentence_meanings/') ||
    path.includes('/sentence-meanings/') ||
    path.startsWith('sentence-meanings/')
  ) {
    return 'sentenceMeaning'
  }
  if (path.includes('/sentences/') || path.startsWith('sentences/')) return 'sentence'
  if (path.includes('/full_lessons/') || path.startsWith('full_lessons/')) {
    return 'fullLesson'
  }
  if (path.includes('/combined/') || path.startsWith('combined/')) return 'combined'
  return 'word'
}

function findPackFile(files: File[], wantedPath: string): File | undefined {
  const wanted = normalizeFilename(wantedPath)
  return files.find((file) => {
    const path = normalizeFilename(readRelativePath(file) || file.name)
    return path === wanted || path.endsWith(`/${wanted}`) || file.name.toLocaleLowerCase() === wanted
  })
}

function resolveManifestFile(files: Map<string, File>, path: string): File | undefined {
  const wanted = normalizeFilename(path)
  if (files.has(wanted)) return files.get(wanted)
  for (const [candidate, file] of files) {
    if (candidate.endsWith(`/${wanted}`)) return file
  }
  return undefined
}

function readerSentenceToClip(
  sentence: ReaderBook['stories'][number]['sentences'][number],
  blob: Blob,
  packId: string,
  voice?: string,
  createdAt = new Date().toISOString(),
): AudioClip {
  const filename = sentence.audioFilename.split('/').pop() || `${sentence.id}.mp3`
  return {
    id: sentence.audioClipId,
    type: 'sentence',
    label: sentence.chinese,
    filename,
    path: normalizeFilename(sentence.audioFilename),
    blob,
    linkedSentenceId: sentence.id,
    manifestId: sentence.audioClipId,
    text: sentence.chinese,
    language: 'zh-CN',
    provider: 'azure',
    voice,
    packId,
    createdAt,
  }
}

function uniqueReaderWordCount(books: ReaderBook[]): number {
  const words = new Set<string>()
  for (const book of books) {
    for (const story of book.stories) {
      for (const word of story.newWords) words.add(word.word)
    }
  }
  return words.size
}

function readerProgressId(packId: string, bookId: string): string {
  return `reader-progress:${packId}:${bookId}`
}

function makeClipPack(input: {
  id: string
  name: string
  source: ClipPack['source']
  language?: string
  description?: string
  baseUrl?: string
  browserTts?: boolean
}): ClipPack {
  const now = new Date().toISOString()
  return {
    id: input.id,
    name: input.name,
    source: input.source,
    language: input.language,
    description: input.description,
    baseUrl: input.baseUrl,
    browserTts: input.browserTts,
    installedAt: now,
    createdAt: now,
    updatedAt: now,
    wordCount: 0,
    sentenceCount: 0,
    audioCount: 0,
  }
}

function makePackId(name: string): string {
  const slug = name
    .trim()
    .toLocaleLowerCase()
    .replace(/[^a-z0-9\u3400-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || `pack-${stableHash(name)}`
}

function normalizeHotkeys(hotkeys: HotkeySettings): HotkeySettings {
  return {
    choiceA: normalizeKey(hotkeys.choiceA, DEFAULT_HOTKEYS.choiceA),
    choiceB: normalizeKey(hotkeys.choiceB, DEFAULT_HOTKEYS.choiceB),
    choiceC: normalizeKey(hotkeys.choiceC, DEFAULT_HOTKEYS.choiceC),
    choiceD: normalizeKey(hotkeys.choiceD, DEFAULT_HOTKEYS.choiceD),
    choiceE: normalizeKey(hotkeys.choiceE, DEFAULT_HOTKEYS.choiceE),
    choiceF: normalizeKey(hotkeys.choiceF, DEFAULT_HOTKEYS.choiceF),
    playPause: normalizeKey(hotkeys.playPause, DEFAULT_HOTKEYS.playPause),
  }
}

function normalizeNewWordsPerDay(value: unknown): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return 15
  return Math.min(50, Math.max(0, Math.round(number)))
}

type RawDictionaryEntry = Omit<DictionaryEntry, 'english'> & {
  english: string | string[]
}

const DICTIONARY_URLS = [
  `${import.meta.env.BASE_URL}dictionary/cedict.json`,
]

async function fetchDictionary(): Promise<Response> {
  let lastError = 'unknown error'
  for (const url of DICTIONARY_URLS) {
    try {
      const response = await fetch(url)
      if (response.ok) return response
      lastError = `${url} returned HTTP ${response.status}`
    } catch (error) {
      lastError = `${url} failed: ${error instanceof Error ? error.message : String(error)}`
    }
  }
  throw new Error(`Failed to download dictionary. ${lastError}`)
}

async function loadBundledDictionary(): Promise<Map<string, DictionaryEntry>> {
  if (!bundledDictionaryPromise) {
    bundledDictionaryPromise = (async () => {
      const response = await fetchDictionary()
      const entries = ((await response.json()) as RawDictionaryEntry[]).map(normalizeDictionaryEntry)
      const dictionary = new Map<string, DictionaryEntry>()
      for (const entry of entries) {
        dictionary.set(entry.simplified, entry)
      }
      return dictionary
    })()
  }
  return bundledDictionaryPromise
}

function normalizeDictionaryEntry(entry: RawDictionaryEntry): DictionaryEntry {
  return {
    traditional: entry.traditional,
    simplified: entry.simplified,
    pinyin: entry.pinyin,
    english: Array.isArray(entry.english) ? entry.english.join('; ') : entry.english,
  }
}

function normalizeKey(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim()
  if (value === undefined) return fallback
  return trimmed ? trimmed.toLocaleLowerCase() : ''
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)))
}

function normalizePromptId(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function readRelativePath(file: File): string | undefined {
  return (file as File & { webkitRelativePath?: string }).webkitRelativePath
}

function hasImportedProgress(word: VocabWord): boolean {
  return Boolean(
    word.lastReviewedAt ||
      word.fsrsDueAt ||
      word.fsrsRepetitions ||
      word.fsrsIntervalDays ||
      word.fsrsLapses ||
      word.fsrsState ||
      word.fsrsStability ||
      word.fsrsDifficulty ||
      word.fsrsLearningSteps ||
      word.seenCount ||
      word.correctCount ||
      word.wrongCount ||
      word.listenedSeconds,
  )
}

function isAccidentalEnglishOnlyCard(word: VocabWord, chineseMeaningKeys: Set<string>): boolean {
  const belongsToLms = word.source === 'LMS 1000' || word.packIds?.includes(LMS_PACK_ID)
  if (hasHanText(word.word) || hasHanText(word.meaning)) return false

  const frontKeys = englishCardKeys(word.word)
  const backKeys = englishCardKeys(word.meaning)
  const exactEnglishMirror = frontKeys.some((key) => backKeys.includes(key))
  const duplicatesChineseCard = [...frontKeys, ...backKeys].some((key) => chineseMeaningKeys.has(key))

  return !belongsToLms || exactEnglishMirror || duplicatesChineseCard
}

function hasHanText(value: string | undefined): boolean {
  return /[\u3400-\u9fff]/u.test(value ?? '')
}

function englishCardKeys(value: string | undefined): string[] {
  const text = value?.toLocaleLowerCase().replace(/\([^)]*\)/g, ' ')
  const normalize = (part: string) =>
    part
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const normalized = text ? normalize(text) : ''
  if (!normalized) return []
  const parts = (text ?? '')
    .split(/\s*(?:[;,/]|\bor\b|\band\b)\s*/u)
    .map(normalize)
    .filter((part) => part.length > 1)
  return unique([normalized, ...parts])
}

function detectProgressImportFields(rows: Record<string, string>[]): ProgressImportFields {
  const headers = new Set(rows.flatMap((row) => Object.keys(row).map((key) => normalizeProgressHeader(key))))
  return {
    lastReviewedAt: headers.has('lastreviewedat'),
    seenCount: headers.has('seencount'),
    correctCount: headers.has('correctcount'),
    wrongCount: headers.has('wrongcount'),
    listenedSeconds: headers.has('listenedseconds'),
    fsrsDueAt: headers.has('fsrsdueat') || headers.has('dueat'),
    fsrsIntervalDays: headers.has('fsrsintervaldays') || headers.has('intervaldays'),
    fsrsEase: headers.has('fsrsease') || headers.has('ease'),
    fsrsRepetitions: headers.has('fsrsrepetitions') || headers.has('repetitions'),
    fsrsLapses: headers.has('fsrslapses') || headers.has('lapses'),
    fsrsState: headers.has('fsrsstate') || headers.has('state'),
    fsrsStability: headers.has('fsrsstability') || headers.has('stability'),
    fsrsDifficulty: headers.has('fsrsdifficulty') || headers.has('difficulty'),
    fsrsLearningSteps: headers.has('fsrslearningsteps') || headers.has('learningsteps'),
    readingAddedAt: headers.has('readingaddedat'),
    archivedAt: headers.has('archivedat'),
  }
}

function normalizeProgressHeader(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, '')
}

function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function buildStudyHeatmap(
  events: ListeningEvent[],
  sessions: ReaderSession[],
  dayCount: number,
  adjustment?: StudyTimeAdjustment,
): DashboardStats['studyHeatmap'] {
  const today = startOfToday()
  const firstDay = new Date(today)
  firstDay.setDate(today.getDate() - (dayCount - 1))
  const byDay = new Map<string, { studySeconds: number; activityCount: number }>()

  for (let offset = 0; offset < dayCount; offset += 1) {
    const day = new Date(firstDay)
    day.setDate(firstDay.getDate() + offset)
    byDay.set(dateKey(day), { studySeconds: 0, activityCount: 0 })
  }

  for (const event of events) {
    const date = new Date(event.timestamp)
    if (Number.isNaN(date.getTime()) || date < firstDay) continue
    const key = dateKey(date)
    const day = byDay.get(key)
    if (!day) continue
    day.studySeconds += adjustedHistoricalStudySeconds(
      studySecondsForEvent(event),
      event.timestamp,
      adjustment,
    )
    day.activityCount += 1
  }

  for (const session of sessions) {
    const date = new Date(session.startedAt)
    if (Number.isNaN(date.getTime()) || date < firstDay) continue
    const key = dateKey(date)
    const day = byDay.get(key)
    if (!day) continue
    day.studySeconds += adjustedHistoricalStudySeconds(
      session.activeSeconds ?? 0,
      session.startedAt,
      adjustment,
    )
    day.activityCount += 1
  }

  return Array.from(byDay, ([date, value]) => ({ date, ...value }))
}

function buildRetentionSeries(
  words: VocabWord[],
  events: ListeningEvent[],
  weekCount: number,
): DashboardStats['retentionSeries'] {
  const wordIds = new Set(words.map((word) => word.id))
  const levelEvents = events
    .filter((event) => wordIds.has(event.itemId))
    .map((event) => ({ ...event, time: Date.parse(event.timestamp) }))
    .filter((event) => Number.isFinite(event.time))
    .sort((a, b) => a.time - b.time)
  const currentLevelEvents = words
    .filter((word) => (word.fsrsRepetitions ?? 0) > 0 || Boolean(word.fsrsDueAt))
    .map((word) => ({
      itemId: word.id,
      time: Date.parse(word.lastReviewedAt || word.updatedAt || word.createdAt),
      level: wordToRetentionLevel(word),
    }))
    .filter((event) => Number.isFinite(event.time))
    .sort((a, b) => a.time - b.time)

  const today = startOfToday()
  const points: DashboardStats['retentionSeries'] = []

  for (let offset = weekCount - 1; offset >= 0; offset -= 1) {
    const pointDate = new Date(today)
    pointDate.setDate(today.getDate() - offset * 7)
    pointDate.setHours(23, 59, 59, 999)
    const levels = new Map<string, 'barelyKnown' | 'familiar' | 'wellKnown'>()

    for (const event of levelEvents) {
      if (event.time > pointDate.getTime()) break
      const level = eventToRetentionLevel(event)
      if (level) levels.set(event.itemId, level)
    }

    // Backups can restore current FSRS progress without older rating events. This keeps
    // the chart useful by adding the saved schedule at its recorded review/update date.
    for (const event of currentLevelEvents) {
      if (event.time > pointDate.getTime()) break
      levels.set(event.itemId, event.level)
    }

    const counts = {
      unknown: Math.max(0, words.length - levels.size),
      barelyKnown: 0,
      familiar: 0,
      wellKnown: 0,
    }
    for (const level of levels.values()) {
      counts[level] += 1
    }
    points.push({ date: dateKey(pointDate), ...counts })
  }

  return points
}

export function buildReadingSeries(
  sessions: ReaderSession[],
  weekCount: number,
  adjustment?: StudyTimeAdjustment,
): DashboardStats['readingSeries'] {
  const today = startOfToday()
  const points: DashboardStats['readingSeries'] = []

  // Ensure we align to the start of the current week (Sunday)
  const currentWeekStart = new Date(today)
  currentWeekStart.setDate(today.getDate() - today.getDay())

  for (let offset = weekCount - 1; offset >= 0; offset -= 1) {
    const weekStart = new Date(currentWeekStart)
    weekStart.setDate(currentWeekStart.getDate() - offset * 7)
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 7)

    const weekSessions = sessions.filter((s) => {
      const time = new Date(s.startedAt).getTime()
      return s.measurementVersion === READING_MEASUREMENT_VERSION && time >= weekStart.getTime() && time < weekEnd.getTime()
    })

    const wordsRead = weekSessions.reduce((sum, s) => sum + (s.focusedWordsRead ?? 0), 0)
    const activeSeconds = weekSessions.reduce(
      (sum, s) => sum + adjustedHistoricalStudySeconds(s.focusedActiveSeconds ?? 0, s.startedAt, adjustment),
      0,
    )
    const wpm = activeSeconds > 0 ? Math.round((wordsRead / activeSeconds) * 60) : 0

    points.push({
      date: dateKey(weekStart),
      wordsRead,
      activeSeconds,
      wpm,
    })
  }

  return points
}

function buildLearningProcessSeries(
  events: ListeningEvent[],
  readerSessions: ReaderSession[],
  scopedWordIds: Set<string>,
  dayCount: number,
  adjustment?: StudyTimeAdjustment,
): DashboardStats['learningProcessSeries'] {
  const heatmap = buildStudyHeatmap(events, readerSessions, dayCount, adjustment)
  const firstDay = heatmap[0] ? new Date(`${heatmap[0].date}T00:00:00`) : startOfToday()
  const byDay = new Map(
    heatmap.map((day) => [
      day.date,
      {
        date: day.date,
        studyMinutes: day.studySeconds / 60,
        successfulRecalls: 0,
        recallAttempts: 0,
      },
    ]),
  )

  for (const event of events) {
    const time = Date.parse(event.timestamp)
    if (!Number.isFinite(time) || time < firstDay.getTime() || !scopedWordIds.has(event.itemId)) continue
    if (event.type !== 'fsrs_rating') continue
    const day = byDay.get(dateKey(new Date(time)))
    if (!day) continue
    day.recallAttempts += 1
    if (event.rating === 'good' || event.rating === 'easy') {
      day.successfulRecalls += 1
    }
  }

  const points = Array.from(byDay.values()).map((day) => ({
    ...day,
    value:
      day.studyMinutes > 0 && day.recallAttempts > 0
        ? roundProcessValue((day.successfulRecalls / day.studyMinutes) * 10)
        : null,
    center: null,
    upperLimit: null,
    lowerLimit: null,
  }))
  const values = points
    .map((point) => point.value)
    .filter((value): value is number => value !== null && Number.isFinite(value))

  if (values.length < 3) return points

  const center = roundProcessValue(values.reduce((sum, value) => sum + value, 0) / values.length)
  const movingRanges = values.slice(1).map((value, index) => Math.abs(value - values[index]))
  const averageMovingRange =
    movingRanges.reduce((sum, range) => sum + range, 0) / Math.max(1, movingRanges.length)
  const upperLimit = roundProcessValue(center + 2.66 * averageMovingRange)
  const lowerLimit = roundProcessValue(Math.max(0, center - 2.66 * averageMovingRange))

  return points.map((point) => {
    const value = point.value
    const signal = value === null ? undefined : value > upperLimit ? 'high' : value < lowerLimit ? 'low' : undefined
    return {
      ...point,
      center,
      upperLimit,
      lowerLimit,
      signal,
    }
  })
}

function roundProcessValue(value: number): number {
  return Math.round(value * 10) / 10
}

function eventToRetentionLevel(
  event: ListeningEvent,
): 'barelyKnown' | 'familiar' | 'wellKnown' | undefined {
  if (event.type === 'fsrs_rating') {
    if (event.rating === 'easy') return 'wellKnown'
    if (event.rating === 'good') return 'familiar'
    if (event.rating === 'hard' || event.rating === 'again') return 'barelyKnown'
  }
  return undefined
}

function wordToRetentionLevel(word: VocabWord): 'barelyKnown' | 'familiar' | 'wellKnown' {
  if ((word.fsrsIntervalDays ?? 0) >= 14) return 'wellKnown'
  if ((word.fsrsIntervalDays ?? 0) >= 2) return 'familiar'
  return 'barelyKnown'
}

function dateKey(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function downloadText(filename: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export { makeWordId }

// Text metadata and deletion markers live in the existing settings store, so
// offline saves need no schema upgrade. Temporary books never enter this store.
export async function getReaderTextSyncRecords(userId: string): Promise<ReaderTextSyncRecord[]> {
  const db = await getDB()
  const tx = db.transaction(['readerBooks', 'settings'], 'readwrite')
  const books = (await tx.objectStore('readerBooks').getAll()).filter(book => book.packId === GENERATED_STORIES_PACK_ID && !book.library?.temporary)
  const settings = tx.objectStore('settings')
  const keys = await settings.getAllKeys(IDBKeyRange.bound('readerTextSync:', 'readerTextSync:\uffff'))
  const metadata = new Map<string, ReaderTextSyncRecord>()
  for (const key of keys) {
    const record = await settings.get(key) as ReaderTextSyncRecord
    metadata.set(record.bookId, record)
  }
  const ids = new Set([...metadata.keys(), ...books.map(book => book.id)])
  const result: ReaderTextSyncRecord[] = []
  for (const id of ids) {
    const previous = metadata.get(id)
    if (previous?.ownerId && previous.ownerId !== userId) continue
    const record = { bookId: id, ownerId: userId, updatedAt: previous?.updatedAt ?? '2000-01-01T00:00:00.000Z', book: books.find(book => book.id === id) ?? null }
    await settings.put({ ...record, book: null }, `readerTextSync:${id}`)
    result.push(record)
  }
  await tx.done
  return result
}

export async function applyReaderTextSyncRecord(record: ReaderTextSyncRecord): Promise<void> {
  const db = await getDB()
  const previous = await db.get('settings', `readerTextSync:${record.bookId}`) as ReaderTextSyncRecord | undefined
  if (previous?.ownerId && previous.ownerId !== record.ownerId) return
  // Recheck after network waits: a local edit or deletion may have happened.
  const existing = await db.get('readerBooks', record.bookId)
  if (record.book && previous && (!existing || Date.parse(previous.updatedAt) > Date.parse(record.updatedAt))) return
  if (record.book) {
    if (record.book.id !== record.bookId || record.book.packId !== GENERATED_STORIES_PACK_ID || record.book.library?.temporary) return
    await saveGeneratedReaderBook(record.book, record)
  } else {
    await deleteGeneratedReaderBook(record.bookId, record)
    await db.put('settings', { ...record, book: null }, `readerTextSync:${record.bookId}`)
  }
}
