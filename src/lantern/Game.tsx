import { useEffect, useMemo, useRef, useState } from 'react'
import { nextPrice, roster, type Field, type Frame, type Move } from './battle'
import { Board } from './Board'
import { factionIds, factionRule, factions } from './factions'
import { Crest, Emblem, Icon } from './Emblem'
import { canTrain, ink, missing, owns, packPrice, turns, type Action, type Progress } from './session'
import { Campaign } from './Campaign'
import { Collection } from './Collection'
import { GoalMeter } from './CollectArt'
import { goalInfo } from './collect'
import { dailyGoal, dailyPrize } from './reviews'
import { Review } from './Review'
import type { GameProps } from './study'
import type { Attempt } from './reviews'
import { makeBeat } from './replay'
import { useFeedback } from './feedback'
import './lantern.css'
import './collection.css'

type Page = 'battle' | 'trail' | 'deck' | 'packs' | 'rules'
interface Replay { frames: Frame[]; next: Progress; start:Field; index:number }

export default function Game(props: GameProps) {
  const { store } = props
  const [draft,setDraft] = useState<{version:number; orders:Move[]}>()
  const [progress, setProgress] = useState<Progress>()
  const [page, setPage] = useState<Page>('battle')
  const [replay, setReplay] = useState<Replay>()
  const beat=useMemo(()=>replay && makeBeat(replay.frames[replay.index-1]??replay.start,
    replay.frames[replay.index],replay.index),[replay])
  const {prefs,toggle,unlock,canPlay,canVibrate}=useFeedback(beat)
  const [queue, setQueue] = useState<Attempt[]>([])
  const [last, setLast] = useState<Attempt>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const attempt = queue[0]
  const report = (e: unknown) => setError(e instanceof Error ? e.message : 'Could not access local game storage.')

  useEffect(() => {
    let current = true
    const load = () => {
      void store().then(({progress}) => {
        if (current && !locked.current) setProgress(progress)
      }).catch(report)
    }
    load()
    window.addEventListener('focus', load)
    return () => {
      current = false
      window.removeEventListener('focus', load)
    }
  }, [store, props.refreshToken])

  const studying = !!attempt
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page, studying])

  function finishReplay() {
    if (replay) setProgress(p=>p && p.version>replay.next.version?p:replay.next)
    setReplay(undefined)
  }
  useEffect(() => {
    if (!replay || !beat) return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    const stop=()=>{
      setProgress(p=>p && p.version>replay.next.version?p:replay.next)
      setReplay(undefined)
    }
    const timer = window.setTimeout(() => {
      if (replay.index+1<replay.frames.length) setReplay({...replay,index:replay.index+1})
      else stop()
    }, beat.duration)
    reduced.addEventListener('change',stop)
    return () => {
      window.clearTimeout(timer)
      reduced.removeEventListener('change',stop)
    }
  }, [replay,beat])

  async function act(action?: Action) {
    if (locked.current || !progress || replay) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      if (!action) {
        const batch = await props.loadReviews(3 - progress.reviews % 3)
        setQueue(batch)
        if (!batch.length) setError('Caught up for now. Your board and lights are saved. Return when more cards are due.')
      } else {
        if(action.type==='play' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) unlock()
        const { progress: next, frames } = await store({ version: progress.version, action })
        if (!['play','rematch','challenge','loadTeam','swap','equip'].includes(action.type)) {
          setDraft(d=>d?.version===progress.version?{...d,version:next.version}:undefined)
        }
        if (frames.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setReplay({ frames,next,index:0,start:progress.battle })
        } else setProgress(next)
        return next
      }
    } catch (e) {
      report(e)
      await store().then(data => setProgress(data.progress)).catch(report)
    } finally {
      setBusy(false)
      locked.current = false
    }
  }

  async function saved(review: Attempt) {
    const {progress: next} = await store()
    setLast(review)
    setProgress(next)
    setQueue(q => q.slice(1))
  }

  function leaveReview() {
    setQueue([])
    setError('')
  }
  function navigate(to: Page) {
    setError('')
    setPage(to)
  }

  if (!progress) return <main className="lp-app"><section className="lp-shell">
    <p role="status">{error || 'Preparing the bridges…'}</p>{props.onExit && <button onClick={props.onExit}>Home</button>}
  </section></main>

  const orders = draft?.version===progress.version ? draft.orders : []
  const balance = turns(progress)
  const canUpgrade = canTrain(progress.battle) && roster.some(c=>owns(progress,c) &&
    (nextPrice(c,progress.levels) ?? Infinity)<=ink(progress))
  const todayCount = progress.daily?.count ?? 0
  const goal=goalInfo(progress)
  const packReady = !!missing(progress).length && ink(progress)>=packPrice
  return <main className="lp-app">
    <section className="lp-shell" aria-label="Lantern Pass">
      <header className="lp-title">
        {!props.onExit && page==='battle' && !attempt ? <small>Practice</small> :
          <button onClick={attempt ? leaveReview : page==='battle' ? props.onExit : () => navigate('battle')} disabled={busy}>
            {attempt || page!=='battle' ? '‹ Battle' : <><Icon kind="home"/> Home</>}
          </button>}
        <h1>Lantern Pass</h1>
        <button onClick={() => navigate(page==='rules' ? 'battle' : 'rules')} disabled={!!replay || !!attempt || busy}>{page==='rules' ? 'Close' : <><Icon kind="book"/> Rules</>}</button>
      </header>
      <div className="lp-wallet">
        <div aria-label={progress.reviews%3 + ' of 3 lights'}>
          {[0,1,2].map(i => <span key={i} className={i<progress.reviews%3 ? 'on' : ''}><Emblem card="light"/></span>)}
          <small>{progress.reviews%3}/3</small>
        </div>
        <strong>{balance} {balance === 1 ? 'turn' : 'turns'}</strong>
        <span><Icon kind="ink"/> {ink(progress)} Ink</span>
      </div>
      <div className="lp-goal">
        {goal && page==='battle' && !attempt && !replay ?
          <button className="lp-compact-goal" disabled={busy} onClick={()=>navigate('deck')}
            aria-label={goal.name+' · '+goal.text+' · Open my deck'}>
            <span>{goal.name}</span>
            <progress value={Math.min(goal.cost,goal.wallet)} max={goal.cost} aria-label="Upgrade Ink"/>
            {goal.remaining?goal.remaining+' review'+(goal.remaining===1?'':'s'):canTrain(progress.battle)?'Ready':'After battle'} ›
          </button> : <>
          <span>{todayCount>=dailyGoal?'✓ Daily bonus · +'+dailyPrize+' Ink':'Today · '+todayCount+'/'+dailyGoal+' for +'+dailyPrize+' Ink'}</span>
          <progress max={dailyGoal} value={Math.min(dailyGoal,todayCount)} aria-label="Daily review goal"/>
        </>}
        {props.saveControl}
      </div>
      {error && <p className="lp-alert" role="status">{error}</p>}
      {attempt && goal && <GoalMeter p={progress}/>}
      {attempt ? <Review key={attempt.id + String(attempt.correcting)} {...props} attempt={attempt} onBack={leaveReview} onSaved={saved}/>
        : page==='trail' ? <Campaign p={progress} busy={busy} queued={!!orders.length}
          challenge={rival=>{
            void act({type:progress.battle.turn===1?'challenge':'rematch',rival})
            navigate('battle')
          }}/>
        : page === 'battle' ? <Board key={progress.version} progress={progress} beat={beat} steps={replay?.frames.length}
          busy={busy} hotkeys={props.hotkeys} orders={orders} stage={moves=>setDraft({version:progress.version,orders:moves})}
          play={() => void act({ type:'play', orders })}
          trail={()=>navigate('trail')} discard={card=>void act({type:'discard',card,orders})}
          skip={finishReplay} study={() => void act()} rematch={rival => void act({ type:'rematch',rival })}/>
        : page === 'deck' || page==='packs' ? <Collection p={progress} busy={busy}
          openPacks={page==='packs'} act={act} queued={!!orders.length}
          review={()=>{navigate('battle');void act()}}/>
        : <section className="lp-rules">
          <h2>Race to the gate</h2>
          <p>The losing village carries the mayor up the mountain. The mayor is a goose. He can fly.</p>
          <section className="lp-feedback" aria-label="Battle feedback">
            <h3>Battle effects</h3>
            <div>
              <button type="button" role="switch" aria-label="Battle sounds" aria-checked={prefs.sound && canPlay}
                disabled={!canPlay} onClick={()=>toggle('sound')}>Sound <b>{canPlay?(prefs.sound?'On':'Off'):'Unavailable'}</b></button>
              <button type="button" role="switch" aria-label="Battle vibration" aria-checked={prefs.vibration && canVibrate}
                disabled={!canVibrate} onClick={()=>toggle('vibration')}>Vibration <b>{canVibrate?(prefs.vibration?'On':'Off'):'Unavailable'}</b></button>
            </div>
            <p>Saved on this device. Previews stay silent. Your device’s reduced motion setting skips replays.</p>
          </section>
          <h3>Earn a turn</h3>
          <p>Every review earns a light and one Ink. Three lights become a turn. Even Again counts. Your 12th in-game review each day earns 6 extra Ink. All ratings count equally.</p>
          <h3>Recruit and train</h3>
          <p>Open a booster for 18 Ink and keep one of up to three unowned cards. Go to My deck to swap it in. Each card starts at I. Train it to II, III and IV for 12, 36 and 96 Ink. Save up to three lineups and switch between battles before your first discard.</p>
          <p>{props.onExit?'Your reviews use your selected flashcards and regular schedule. Your game saves on this device after each review and move. Sign in for cloud sync. Tap the save indicator to check its status or recover a copy.':'This playtest uses sample words. Reloading resets the practice match.'}</p>
          <p>Set a goal under My deck to estimate how many reviews you need. Today’s bonus counts, and future bonuses can get you there sooner. Choosing a goal doesn’t spend or reserve Ink.</p>
          <p>Open Book to scout all 36 cards and their combinations. Decks suggests lineups you can field with your collection. Save your current lineup there before trying another.</p>
          <h3>Plan your purchases</h3>
          <p>Supply refills each turn. Start with 2, then gain 1 more each turn up to 7. Leftovers expire. Tap a card to see its cost, health and movement. Tap again or tap the card summary for its full skill and faction effect.</p>
          <p>Jade is yours. Coral belongs to your rival. Dashed pieces are orders. The rival reserves its spaces first. Tap a glowing space to place a card. Tap the planned piece to take it back. You can place several different cards before you march.</p>
          <p>Once per turn, select an unplaced card and tap Discard to replace it with the named draw. The discarded card goes to the bottom. It costs nothing and cannot be undone. Tap Preview after placing an order to see the result or step through the march by row.</p>
          <h3>Push the front line</h3>
          <p>Your furthest surviving piece opens the entire row and all rows behind it. Buildings hold ground too. If the leader falls or exits, your front can retreat. Both sides must leave the last row before the opposing gate clear of deployments.</p>
          <p>A new courier in the lit column gains 1 health. The lantern moves from A to E and repeats. Survive a step across the river to gain 2 more.</p>
          <h3>Attack and defend</h3>
          <p>The starting army moves first every round. You open the first battle and the starter alternates on rematches. Both sides deploy, resolve spells and arrival skills, then fire buildings before anyone marches.</p>
          <p>Each army moves from the front row back toward its own gate, A through E in each row. Each courier finishes all its steps before the next one moves. Both armies finish even if a gate falls.</p>
          <p>Each step attacks the enemy straight ahead first, otherwise the weaker enemy immediately left or right. Ties favor A. A survivor takes the defeated enemy’s square. If there is no enemy, advance unless an ally blocks the way.</p>
          <p>A 5 HP courier hitting a 3 HP enemy survives with 2 HP and stops for the turn. Ties remove both. Stepping past the last row deals remaining health as gate damage.</p>
          <p>Gold marks the lit lane. Tap the gold lantern to see its bonus. Tea House boosts new couriers in neighboring lanes starting next turn. Golden Monkey gets an extra boost beside any friendly building already standing.</p>
          <p>You can have one of each building in play. The Watchtower stays put. It fires for 1 before movement at an enemy courier up to one space away, including diagonals. It favors its own row, then its column, then A through E.</p>
          <p>On the last row, the enemy gate is directly ahead. Couriers with a step left hit the gate, even with enemies beside them.</p>
          <h3>Factions</h3>
          <p>Mix cards freely. {factionRule} A gold halo around a faction badge means it has a partner. Check Preview for the exact result.</p>
          {factionIds.map(id=><p key={id}><Crest id={id} label/> {factions[id].effect}</p>)}
          <p>New marks apply before Mist Gecko strikes. Targets at the same distance are chosen from A to E. A new Frog needs an empty square beside a Reedkin.</p>
          <h3>Spells and combinations</h3>
          <p>Cast a spell on a highlighted piece already on the field, even beyond your front. You can target each piece once per side per round. Spells use Supply and cycle back into the deck. A star on a piece marks a pending spell.</p>
          <p>Frost stops movement and attacks for one round. Frozen pieces can still defend. Poison takes 1 HP each round and growth adds 1 HP. The newer mark replaces the older one. Pair frost or poison with Mist Gecko to strike every affected enemy.</p>
          <p>Bordering means one square up, down, left or right. Sweeps strike three squares ahead, including the diagonals. A defeated Cinder Beetle can trigger another explosion.</p>
          <h3>Challenge trail</h3>
          <p>Finish both armies’ moves before checking gates. A fallen gate loses. After eight turns, highest health wins. Two fallen gates or a tie at the limit are draws.</p>
          <p>Tap Challenges to scout all eight decks. One win opens Firefly Market, three open Goose Summit, then each win opens one more rival through Sky Citadel. Earn 6 bonus Ink the first time you defeat each rival. You can switch before your first placement or discard, or after the battle.</p>
          <h3>Controller</h3>
          <p>Choice A reveals. Choices A–D rate or select a card. Use left and right to cycle through every legal target, including diagonals. Up and down jump rows. Press Play/Pause to place, then press it again to march. Choice E undoes your last order or discards the selected card if no orders are queued. D discards and V previews. Choice F starts reviews or repeats audio.</p>
        </section>}
      {!attempt && !replay && <footer>
        <button onClick={() => navigate(page === 'battle' ? 'deck' : 'battle')} disabled={busy}>
          <Icon kind="deck"/> {page === 'battle' ? canUpgrade ? 'My deck ↑' : 'My deck' : 'Back to battle'}
        </button>
        {page==='battle' && <button className="lp-packs" disabled={busy} onClick={()=>navigate('packs')}>
          <Icon kind="pack"/> {progress.offer?.length?'Pick a card':packReady?'Packs •':'Packs'}
        </button>}
        {last && page === 'battle' ? <button disabled={busy} onClick={() => {
          setError('')
          setQueue([{ ...last, correcting: true }])
        }}>Change last rating</button> : <small><Icon kind="trophy"/> {progress.wins} wins · {progress.matches} played</small>}
      </footer>}
    </section>
  </main>
}
