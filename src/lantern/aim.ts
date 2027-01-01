import { sameTile, type Tile } from './field'

// Left/right traverse the entire reading order, including isolated diagonals.
// Up/down visit the next occupied target row, preferring the nearest column.
export function aim(choices:Tile[],current:Tile|undefined,key:string):Tile|undefined {
  const ordered=[...choices].sort((a,b)=>b.row-a.row || a.lane-b.lane)
  if (!current) return ordered[0]
  const index=ordered.findIndex(t=>sameTile(t,current))
  if (index<0) return ordered[0]
  const step=key==='arrowright' || key==='arrowup'?1:-1
  if (key==='arrowleft' || key==='arrowright') return ordered[(index+step+ordered.length)%ordered.length]
  for (let delta=1;delta<4;delta++) {
    const row=(current.row+4+step*delta)%4
    const nearest=ordered.filter(t=>t.row===row).sort((a,b)=>Math.abs(a.lane-current.lane)-Math.abs(b.lane-current.lane))[0]
    if (nearest) return nearest
  }
  return current
}
