import type { VocabWord } from '../types'

export const reviewCounter = 'lantern:reviews:v1'

export const dailyKey = 'lantern:daily:v1'
export const dailyGoal = 12
export const dailyPrize = 6
export interface Daily { day: string; count: number; bonus: number }

export function today(daily?: Daily, now = new Date()): Daily {
  const day = [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')
  return daily?.day===day ? daily : {day,count:0,bonus:daily?.bonus ?? 0}
}

export function earnReview(daily?: Daily, now = new Date()): Daily {
  const prior = today(daily,now)
  const count = prior.count+1
  return {...prior,count,bonus:prior.bonus+(count===dailyGoal ? dailyPrize : 0)}
}

// Corrections reuse the event and pre-review schedule. A scheduled repeat
// receives a new ID even if the scheduler offers the same word again.
export interface Attempt {
  id: string
  before: VocabWord
  correcting?: boolean
}
