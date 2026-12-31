import type { VocabWord } from '../types'

export const reviewCounter = 'lantern:reviews:v1'

// Corrections reuse the event and pre-review schedule. A scheduled repeat
// receives a new ID even if the scheduler offers the same word again.
export interface Attempt {
  id: string
  before: VocabWord
  correcting?: boolean
}
