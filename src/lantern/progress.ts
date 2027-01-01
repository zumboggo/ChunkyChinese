import { getDB } from '../db'
import { choose, deal, gateHealth, maxTurns, type Frame } from './battle'
import { advance, type Change, type Save } from './session'
import { adoptLegacy, markChanged, scoped, saveKey, dailyKey, reviewCounter, today, type Daily } from './reviews'

export { saveKey } from './reviews'

// Serialize spending across tabs. The durable save always precedes the replay.
export async function lanternProgress(change?: Change, owner='guest') {
  const db = await getDB()
  const tx = db.transaction('settings', 'readwrite')
  await adoptLegacy(tx.store,owner)
  const reviews = Number(await tx.store.get(scoped(reviewCounter,owner)) ?? 0)
  const daily = today(await tx.store.get(scoped(dailyKey,owner)) as Daily | undefined)
  const saved = await tx.store.get(scoped(saveKey,owner)) as Save | undefined
  let save: Save = saved ?? { version: 0, spent: 0, levels: [], wins: 0, matches: 0, battle: deal() }
  // Older saves had one home-row order and eight gate health. Preserve the
  // existing board, damage, deck, counters and result when moving to Supply.
  const legacy = !Array.isArray(save.battle.intent)
  if (legacy) {
    const b = save.battle
    const active = b.turn <= maxTurns && b.you > 0 && b.rival > 0
    const extra = active ? gateHealth - 8 : 0
    save.battle = { ...b, intent: [], you: b.you + extra, rival: b.rival + extra }
    if (active) save.battle.intent = choose(save.battle)
  }
  let frames: Frame[] = []
  if (change) {
    if (change.version !== save.version) throw new Error('Another tab changed the game. The board has been refreshed.')
    const update = advance({ ...save, reviews, daily }, change.action)
    save = update.save
    frames = update.frames
  }
  if (!saved || change || legacy) await tx.store.put(save, scoped(saveKey,owner))
  if (change || legacy) await markChanged(tx.store,owner)
  await tx.done
  return { progress: { ...save, reviews, daily }, frames }
}
