import { getDB } from '../db'
import { scheduledFlashcards } from '../scheduledFlashcards'
import type { StudyProps } from './study'

// Only ask for cards the existing scheduler offers, including the user's
// chosen decks, review days, daily allowance and short learning steps.
export async function reviewSet({ words, settings }: Pick<StudyProps, 'words' | 'settings'>, count: number) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const db = await getDB()
  const today = await db.getAllFromIndex('listeningEvents', 'timestamp', IDBKeyRange.lowerBound(start.toISOString()))
  const pool = new Set(words.map(w => w.id))
  const rated = today.filter(e => e.type === 'fsrs_rating' && pool.has(e.itemId)).length
  const queue = scheduledFlashcards(words, 'mixed', settings.flashcardsPerDay || 50, rated, Date.now(), settings.flashcardReviewDays)
  return queue.slice(0, count).map(before => ({ before, id: 'event:' + crypto.randomUUID() }))
}
