import { useCallback, useEffect, useRef, useState } from 'react'

import { SwipeMotion, type SwipeDir } from './swipeMotion'
export type { SwipeDir } from './swipeMotion'

/** Rating-colored glow: again / hard / good / easy. */
export const SWIPE_RATING_GLOW: Record<SwipeDir, string> = {
  left: '#f87171', up: '#fb923c', right: '#4ade80', down: '#38bdf8',
}

/** Navigation-colored glow for reading/listening modes. */
export const SWIPE_NAV_GLOW: Record<SwipeDir, string> = {
  left: '#38bdf8', right: '#38bdf8', up: '#ec4899', down: '#0ea5e9',
}

export interface UseSwipeCardOptions {
  /** When false, touches are tracked but never produce a swipe. */
  enabled?: boolean
  /** Which directions count as swipes. Defaults to all four. */
  directions?: SwipeDir[]
  /** Let predominantly vertical gestures scroll the page normally. */
  allowVerticalScroll?: boolean
  /** Drag distance (px) before a direction locks in. */
  threshold?: number
  shortFlicks?: boolean
  glowColors?: Partial<Record<SwipeDir, string>>
  /** Called once when the finger lifts with a locked direction. */
  onSwipe: (dir: SwipeDir) => void
  /** How long the dismiss animation runs before onDismissed fires. */
  dismissMs?: number
  /** Called after the dismiss animation completes (via dismiss()). */
  onDismissed?: (dir: SwipeDir) => void
  haptics?: boolean
}

export interface SwipeCardHandle {
  cardRef: React.RefObject<HTMLDivElement | null>
  handlers: {
    onTouchStart: (e: React.TouchEvent) => void
    onTouchMove: (e: React.TouchEvent) => void
    onTouchCancel: () => void
    onTouchEnd: (e: React.TouchEvent) => void
  }
  /** Live direction while dragging past the threshold. */
  swipeDir: SwipeDir | null
  /** Direction of an in-flight dismiss animation. */
  dismissDir: SwipeDir | null
  /** '' or 'card-dismiss-left' etc — merge into the card className. */
  dismissClass: string
  /** Bumps after each completed dismiss; use in the card key to replay the enter animation. */
  animKey: number
  /** Clear all transient state/styles (call when the card content changes externally). */
  reset: () => void
  /** Programmatic dismiss with the same animation the swipe uses (hotkey parity). */
  dismiss: (dir: SwipeDir) => void
}

const ALL_DIRS: SwipeDir[] = ['left', 'right', 'up', 'down']

export function useSwipeCard({
  enabled = true,
  directions = ALL_DIRS,
  allowVerticalScroll = false,
  threshold = 40,
  shortFlicks = false,
  glowColors = SWIPE_RATING_GLOW,
  onSwipe,
  dismissMs = 300,
  onDismissed,
  haptics = true,
}: UseSwipeCardOptions): SwipeCardHandle {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const touchStartRef = useRef<{ motion: SwipeMotion; x: number; y: number; id: number } | null>(null)
  const touchAxisRef = useRef<'horizontal' | 'vertical' | null>(null)
  const dismissTimer = useRef<number | null>(null)
  const [swipeDir, setSwipeDir] = useState<SwipeDir | null>(null)
  const [dismissDir, setDismissDir] = useState<SwipeDir | null>(null)
  const [animKey, setAnimKey] = useState(0)

  const clearCardStyles = useCallback(() => {
    if (cardRef.current) {
      cardRef.current.style.transition = ''
      cardRef.current.style.transform = ''
      cardRef.current.style.boxShadow = ''
    }
  }, [])

  const cancel = useCallback(() => {
    touchStartRef.current = null
    touchAxisRef.current = null
    setSwipeDir(null)
    clearCardStyles()
  }, [clearCardStyles])

  useEffect(() => {
    const hidden = () => { if (document.hidden) cancel() }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [cancel])

  const reset = useCallback(() => {
    if (dismissTimer.current) {
      window.clearTimeout(dismissTimer.current)
      dismissTimer.current = null
    }
    touchStartRef.current = null
    touchAxisRef.current = null
    setSwipeDir(null)
    setDismissDir(null)
    clearCardStyles()
  }, [clearCardStyles])

  useEffect(() => () => {
    if (dismissTimer.current) window.clearTimeout(dismissTimer.current)
  }, [])

  const dismiss = useCallback((dir: SwipeDir) => {
    if (dismissDir) return
    if (haptics) navigator.vibrate?.(30)
    clearCardStyles()
    setSwipeDir(null)
    setDismissDir(dir)
    dismissTimer.current = window.setTimeout(() => {
      dismissTimer.current = null
      setDismissDir(null)
      setAnimKey(k => k + 1)
      onDismissed?.(dir)
    }, dismissMs)
  }, [clearCardStyles, dismissDir, dismissMs, haptics, onDismissed])

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (dismissDir || !enabled || e.touches.length !== 1) { cancel(); return }
    const t = e.touches[0]
    touchStartRef.current = { motion: new SwipeMotion({x:t.clientX, y:t.clientY, time:e.timeStamp}), x:t.clientX, y:t.clientY, id:t.identifier }
    touchAxisRef.current = null
    if (cardRef.current) {
      cardRef.current.style.transition = 'none'
      cardRef.current.style.boxShadow = ''
    }
    setSwipeDir(null)
  }, [cancel, dismissDir, enabled])

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current || !enabled || dismissDir) return
    const t = e.touches[0]
    const gesture = touchStartRef.current
    if (e.touches.length !== 1 || t.identifier !== gesture.id) { cancel(); return }
    const { dx, dy, direction, committed } = gesture.motion.read(t.clientX, t.clientY, e.timeStamp, threshold, shortFlicks)
    gesture.x = t.clientX
    gesture.y = t.clientY
    const absDx = Math.abs(dx)
    const absDy = Math.abs(dy)
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (allowVerticalScroll && !touchAxisRef.current && (absDx > 8 || absDy > 8)) {
      touchAxisRef.current = absDx > absDy ? 'horizontal' : 'vertical'
    }
    if (allowVerticalScroll && touchAxisRef.current === 'vertical') {
      setSwipeDir(null)
      clearCardStyles()
      return
    }
    if (e.cancelable) e.preventDefault()

    let dir: SwipeDir | null = null
    if (committed) dir = direction
    if (dir && !directions.includes(dir)) dir = null

    if (cardRef.current) {
      const tiltX = Math.min(14, (dx / 200) * 14)
      const tiltY = Math.min(6, (dy / 300) * 6) * -0.3
      cardRef.current.style.transform =
        `translateX(${dx * 0.18}px) translateY(${dy * 0.08}px) rotate(${tiltX + tiltY}deg)`
      const color = dir ? glowColors[dir] : undefined
      if (dir && color) {
        const intensity = Math.max(.15, Math.min(1, (dist - threshold) / 120))
        const alpha = Math.round(intensity * 180).toString(16).padStart(2, '0')
        cardRef.current.style.boxShadow =
          `0 0 ${8 + 20 * intensity}px ${4 + 10 * intensity}px ${color}${alpha}`
      } else {
        cardRef.current.style.boxShadow = ''
      }
    }

    setSwipeDir(dir)
  }, [allowVerticalScroll, cancel, clearCardStyles, directions, dismissDir, enabled, glowColors, threshold, shortFlicks])

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    const gesture = touchStartRef.current
    const verticalScroll = allowVerticalScroll && touchAxisRef.current === 'vertical'
    cancel()
    if (!gesture || !enabled || dismissDir || verticalScroll || e.touches.length) return
    const end = e.changedTouches?.[0]
    if (end && end.identifier !== gesture.id) return
    const release = gesture.motion.read(end?.clientX ?? gesture.x, end?.clientY ?? gesture.y, e.timeStamp, threshold, shortFlicks)
    if (release.committed && directions.includes(release.direction)) onSwipe(release.direction)
  }, [allowVerticalScroll, cancel, directions, dismissDir, enabled, onSwipe, shortFlicks, threshold])

  return {
    cardRef,
    handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: cancel },
    swipeDir,
    dismissDir,
    dismissClass: dismissDir ? `card-dismiss-${dismissDir}` : '',
    animKey,
    reset,
    dismiss,
  }
}
