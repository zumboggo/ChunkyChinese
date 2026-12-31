import { useEffect, useRef, useState } from 'react'
import { keys, type GameProps } from './study'
import { cappedFlashcardStudySeconds } from '../studyTime'
import { useSwipeCard, type SwipeDir } from '../useSwipeCard'
import type { FsrsRating } from '../types'
import type { Attempt } from './reviews'

const ratings: Record<SwipeDir, FsrsRating> = { left: 'again', up: 'hard', right: 'good', down: 'easy' }
const directions = ['left', 'up', 'right', 'down'] as const
interface Props extends GameProps {
  attempt: Attempt
  onSaved: (attempt: Attempt) => Promise<void>
  onBack: () => void
}

export function Review({ attempt, hotkeys, onReview, rateReview, onExit, onSaved, playAudio, stopAudio, onBack }: Props) {
  const word = attempt.before
  const [shown, setShown] = useState(!!attempt.correcting)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const start = useRef(0)
  const drag = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    start.current = Date.now()
    return stopAudio
  }, [stopAudio])
  const { cardRef, handlers, swipeDir } = useSwipeCard({ enabled: shown && !saving, shortFlicks: true, onSwipe: dir => void rate(dir) })

  const hear = () => void playAudio(word).catch(() => setError('Audio unavailable. You can still review the text.'))
  function reveal() {
    if (!shown) {
      setShown(true)
      hear()
    }
  }
  async function rate(dir: SwipeDir) {
    if (!shown || lock.current) return
    lock.current = true
    setSaving(true)
    stopAudio()
    try {
      const updated = await rateReview(attempt,ratings[dir],cappedFlashcardStudySeconds(start.current, Date.now()))
      if (!updated) throw new Error('Card unavailable. Return to the board to refresh.')
      onReview(updated)
      await onSaved(attempt)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save this review. Please retry.')
      setSaving(false)
      lock.current = false
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.altKey || e.ctrlKey || saving) return
      const k = e.key.toLowerCase()
      const choice = keys(hotkeys).indexOf(k)
      const arrow = directions.find(d => k === 'arrow' + d)
      if (k === 'escape') onBack()
      else if (k === hotkeys.choiceF) hear()
      else if (!shown && (choice === 0 || k === ' ' || k === 'enter')) reveal()
      else if (shown && (arrow || choice >= 0)) void rate(arrow ?? directions[choice])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return <section className="lp-review">
    <p className="lp-overline">{attempt.correcting ? 'Change your last rating' : 'Recall the meaning'}</p>
    <div className={'lp-paper' + (shown ? ' is-shown' : '')} ref={cardRef} {...handlers}
      onPointerDown={e => {
        if (shown && e.pointerType === 'mouse') {
          drag.current = { x: e.clientX, y: e.clientY }
          e.currentTarget.setPointerCapture(e.pointerId)
        }
      }}
      onPointerUp={e => {
        if (!drag.current || e.pointerType !== 'mouse') return
        const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
        drag.current = null
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 36) {
          void rate(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up')
        }
      }}
      onPointerCancel={() => { drag.current = null }}
      onClick={reveal}>
      <strong lang="zh-CN">{word.word}</strong>
      {shown ? <>
        <span>{word.pinyin}</span>
        <p>{word.meaning}</p>
        <small>{saving ? 'Saving…' : swipeDir ? ratings[swipeDir] : 'Swipe to rate'}</small>
      </> : <button type="button">Show answer</button>}
    </div>
    {shown && <div className="lp-directions">
      {directions.map((dir,i) => <span key={dir}>{['← Again', '↑ Hard', '→ Good', '↓ Easy'][i]}<small>{keys(hotkeys)[i]}</small></span>)}
    </div>}
    {error && <p role="alert">{error}</p>}
    <p>{attempt.correcting ? 'This replaces the last rating. Your Ink stays the same.' : onExit ? 'All four ratings earn 1 Ink and update your usual flashcard schedule.' : 'Every rating earns 1 Ink. These practice words stay separate from your deck.'}</p>
    <div className="lp-actions">
      <button onClick={onBack} disabled={saving}>Back to battle</button>
      <button onClick={hear} disabled={saving}>Hear word</button>
    </div>
  </section>
}
