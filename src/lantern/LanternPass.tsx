import { rateWordFsrs } from '../db'
import { lanternProgress } from './progress'
import { reviewSet } from './queue'
import type { StudyProps } from './study'
import Game from './Game'

export default function LanternPass(props: StudyProps & { onExit: () => void }) {
  return <Game {...props} store={lanternProgress} loadReviews={count => reviewSet(props,count)}
    rateReview={(attempt,rating,seconds) => rateWordFsrs(attempt.before.id,rating,{
      source:'flashcards', sessionId:'lantern:' + attempt.id, lantern:attempt, seconds,
    })}/>
}
