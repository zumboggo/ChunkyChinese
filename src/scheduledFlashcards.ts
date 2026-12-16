import {fsrsDueTime, isFsrsCardDue, isNewFsrsCard} from './scheduler'
import type {VocabWord} from './types'

export function scheduledFlashcards(words: VocabWord[], mode: 'mixed'|'due'|'new', goal: number, ratingsToday: number, now: number) {
  const limit = Math.max(1,goal)
  const due = words.filter(w => isFsrsCardDue(w,now)).sort((a,b) => fsrsDueTime(a)-fsrsDueTime(b))
  if (mode === 'due' || (mode === 'mixed' && due.length)) return due.slice(0,limit)
  const fresh = words.filter(isNewFsrsCard).sort((a,b) => (a.lessonNumber ?? 9999)-(b.lessonNumber ?? 9999))
  return fresh.slice(0,Math.max(0,limit-ratingsToday))
}

export function reviewBacklog(words: VocabWord[], now: number) {
  const today = new Date(now)
  today.setHours(0,0,0,0)
  const due = words.filter(w => isFsrsCardDue(w,now))
  return {due:due.length, overdue:due.filter(w => fsrsDueTime(w)<today.getTime()).length}
}
