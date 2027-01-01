import { cards, nextPrice, opener, ranks, training, validTeam, type Card } from './battle'
import { factionOf, factions, type Faction } from './factions'
import { dailyGoal, dailyPrize } from './reviews'
import { canTrain, ink, owns, type Progress, type Save } from './session'

// Forecast this day's guaranteed review rewards only. A victory, a purchase
// or tomorrow's new daily bonus changes the estimate, never the Ink balance.
export function reviewEstimate(gap:number, count:number) {
  const untilBonus=dailyGoal-count
  if (gap<=0) return 0
  return untilBonus>0 && untilBonus<=gap ? Math.max(untilBonus,gap-dailyPrize) : gap
}

export function goalInfo(p:Progress, card=p.goal) {
  if (!card || !owns(p,card)) return
  const cost=nextPrice(card,p.levels)
  if (!cost) return
  const wallet=ink(p)
  const remaining=reviewEstimate(cost-wallet,p.daily?.count??0)
  const level=ranks[training(card,p.levels)+1]
  const name=cards[card].name+' '+level
  const text=remaining>dailyGoal?'Up to '+remaining+' more reviews':
    remaining?remaining+' more review'+(remaining>1?'s':'')+' today':
    canTrain(p.battle)?'Ready to upgrade':'Ready after battle'
  return {card,cost,wallet,name,text,level,remaining,bonus:remaining<cost-wallet}
}

type Pair = [Card,Card,string]
// Specific tactics also cover neutral cards, which never trigger a faction.
const pairs:Pair[]=[
  ['viper','gecko','Poison a courier with Viper, then hit every marked enemy with Gecko.'],
  ['flurry','gecko','Freeze a distant courier, then send Gecko to hit every frozen or poisoned enemy.'],
  ['owl','gecko','Line up Owl with a courier. Gecko hits it after the freeze lands.'],
  ['hare','moth','Send Hare down an edge and Moth down the lit lane. Both get an extra step.'],
  ['heron','lynx','Leave Heron in play and send Lynx to freeze the closest enemy courier.'],
  ['tower','mantis','Build a Watchtower, then drop Mantis between enemies. Both allies gain 1 HP.'],
  ['frog','carp','Deploy Carp beside an open square. Its twin widens your front while the pair poisons an enemy.'],
  ['lodge','deer','Use Deer to give growth to a Frog sent out by the Lodge on an earlier turn.'],
  ['panda','heron','Send Panda toward an enemy, then play Heron behind it on the next turn for bonus HP.'],
  ['fox','hare','Run Fox down the center and Hare down an edge. The pair gives both an extra step.'],
  ['tea','monkey','Build the Tea House first. A Monkey played beside it next turn gains both building bonuses.'],
  ['boar','tower','Push Boar toward a building while the Tower guards home. Both gain 1 HP.'],
  ['wall','monkey','Anchor a lane with the Wall, then send Monkey down the neighboring lane.'],
  ['crane','quail','Line up both birds with enemy couriers. Their arrival hits can also trigger a freeze.'],
  ['ox','monk','Let Ox absorb the first attack. Monk heals the weakest other friendly courier.'],
  ['bear','owl','Keep Bear on the board while Owl freezes a courier ahead. The pair can freeze a second one.'],
  ['bolt','badger','Cast Inkbolt at the toughest blocker in the three squares Badger will sweep.'],
  ['spring','yak','Give a surviving Yak growth to keep it alive in a contested lane.'],
  ['beetle','viper','Poison a lane and leave Beetle where its burst can hit adjacent enemies.'],
  ['wolf','carp','Place Wolf beside Carp as it multiplies. Each bordering ally gives Wolf 1 HP.'],
  ['ram','mortar','Fire down a crowded lane with Ram while Mortar covers the second row ahead.'],
  ['kite','otter','Place Kite diagonally from your targets. Pairing it with Otter gives both an extra step.'],
  ['shrine','tea','Build Tea House next to an opening lane and use Shrine to heal allies in its row.'],
  ['otter','hare','Shift a second-row ally toward Otter, then race Hare along an edge.'],
  ['moth','fox','Send Fox through the center and Moth into the light to press two lanes.'],
  ['mantis','ram','Sweep both flanks with Mantis and hit the next two squares ahead with Ram.'],
  ['frog','viper','Poison a courier with Viper. If it is the closest enemy courier, the pair can hatch a Frog.'],
]

export function partnerTip(p:Save,card:Card,deck=p.battle.deck) {
  const options=pairs.filter(([a,b])=>a===card || b===card).map(([a,b,text])=>{
    const other=a===card?b:a
    return {other,text,score:deck.includes(other)?2:owns(p,other)?1:0}
  })
  const best=options.sort((a,b)=>b.score-a.score)[0]
  const faction=factionOf[card]
  const teammate=deck.find(c=>c!==card && faction!=='neutral' && factionOf[c]===faction)
  if (teammate && (!best || best.score<2)) return {other:teammate,text:factions[faction].effect,score:2}
  return best
}

export interface Plan {
  faction:Exclude<Faction,'neutral'>
  name:string
  strategy:string
  pool:Card[]
}
export const plans:Plan[]=[
  {faction:'wind',name:'Moonlit sprint',strategy:'Split your runners across the edges. Use the extra step to reach the gate before the defense settles.',
    pool:['hare','moth','monkey','fox','otter','tower','panda','ox','frog','heron']},
  {faction:'frost',name:'Winter crossing',strategy:'Freeze the most dangerous lane, then march a heavy courier through the opening.',
    pool:['heron','lynx','owl','flurry','gecko','quail','tower','ox','panda','bear','frog','hare']},
  {faction:'gear',name:'Brass fortress',strategy:'Keep one building standing. Add a Clockwork ally to strengthen the entire group.',
    pool:['tower','mantis','tea','ram','mortar','boar','frog','panda','ox','heron','bolt','badger']},
  {faction:'reed',name:'Reed nursery',strategy:'Use Frog to start a pair. Poison the nearest enemy, then trigger the pair again to hatch reinforcements.',
    pool:['frog','viper','gecko','carp','lodge','deer','beetle','panda','tower','heron','ox','badger','hare','bolt']},
]

// Use only cards the player can field today. Include at least two cheap
// openers and a working pair, even when the collection is incomplete.
export function lineup(p:Save,plan:Plan):Card[]|undefined {
  const pool=plan.pool.filter(c=>owns(p,c))
  const pair=pool.filter(c=>factionOf[c]===plan.faction).slice(0,2)
  if (pair.length<2) return
  const chosen=new Set([...pair,...pool.filter(opener).slice(0,2)])
  for (const card of pool) {
    if (chosen.size===8) break
    chosen.add(card)
  }
  const team=Array.from(chosen)
  return validTeam(team)?team:undefined
}
