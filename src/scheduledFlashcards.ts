import {fsrsDueTime, plannedReviewTime, validReviewDays, isFsrsCardDue, isNewFsrsCard} from './scheduler'
import type {VocabWord} from './types'

export const reviewSchedules = [
  {mask:2, label:'1 · Monday'}, {mask:18,label:'2 · Monday and Thursday'},
  {mask:42,label:'3 · Monday, Wednesday and Friday'}, {mask:54,label:'4 · Monday, Tuesday, Thursday and Friday'},
  {mask:62,label:'5 · Weekdays'}, {mask:126,label:'6 · Monday through Saturday'}, {mask:127,label:'7 · Every day'},
]

export function scheduledFlashcards(words: VocabWord[], mode: 'mixed'|'due'|'new', goal: number, ratingsToday: number, now: number, days=127) {
  const limit = Math.max(1,goal)
  const due = words.filter(w => isFsrsCardDue(w,now,days)).sort((a,b) => fsrsDueTime(a)-fsrsDueTime(b))
  if (mode === 'due' || (mode === 'mixed' && due.length)) return due.slice(0,limit)
  if (!(validReviewDays(days) & (1<<new Date(now).getDay()))) return []
  const fresh = words.filter(isNewFsrsCard).sort((a,b) => (a.lessonNumber ?? 9999)-(b.lessonNumber ?? 9999))
  return fresh.slice(0,Math.max(0,limit-ratingsToday))
}

export function reviewBacklog(words: VocabWord[], now: number, days=127) {
  const today = new Date(now)
  today.setHours(0,0,0,0)
  const due = words.filter(w => isFsrsCardDue(w,now,days))
  return {due:due.length, overdue:due.filter(w => plannedReviewTime(w,days)<today.getTime()).length}
}
