import type { HotkeySettings, UserSettings, VocabWord, FsrsRating } from '../types'
import type { GameStore } from './session'
import type { Attempt } from './reviews'

export interface StudyProps {
  words: VocabWord[]
  hotkeys: HotkeySettings
  settings: UserSettings
  playAudio: (word: VocabWord) => Promise<void>
  stopAudio: () => void
  onReview: (word: VocabWord) => void
}

export function keys(h: HotkeySettings) {
  return [h.choiceA, h.choiceB, h.choiceC, h.choiceD].map(k => k.toLowerCase())
}

export interface GameProps extends Omit<StudyProps, 'words' | 'settings'> {
  saveControl?: React.ReactNode
  refreshToken?: number
  store: GameStore
  loadReviews: (count: number) => Promise<Attempt[]>
  rateReview: (attempt: Attempt, rating: FsrsRating, seconds: number) => Promise<VocabWord | undefined>
  onExit?: () => void
}
