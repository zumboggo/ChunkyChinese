import type { Card } from './field'
import { factions, type Faction } from './factions'

// Atlas number and row-major cell. Only the game route needs these images.
const portraits: Record<Card,[number,number]> = {
  panda:[0,0], hare:[0,1], tower:[0,2], ox:[0,3], frog:[0,4], heron:[0,5], fox:[0,6], moth:[0,7], bear:[0,8], lynx:[0,9], wall:[0,10], tea:[0,11],
  monkey:[1,0], boar:[1,1], crane:[1,2], otter:[1,3], mantis:[1,4], badger:[1,5], quail:[1,6], ram:[1,7], viper:[1,8], owl:[1,9], deer:[1,10], beetle:[1,11],
  gecko:[2,0], carp:[2,1], wolf:[2,2], yak:[2,3], kite:[2,4], monk:[2,5], mortar:[2,6], shrine:[2,7], lodge:[2,8], bolt:[2,9], flurry:[2,10], spring:[2,11],
}

export function Emblem({card}:{card:Card|'light'}) {
  if (card==='light') return <svg aria-hidden="true" className="lp-emblem" viewBox="0 0 32 36">
    <path fill="#ffc764" d="M15 0h2v6h-2zM9 4h14v5H9zm1 22h12v4H10zm4 3h4l1 7h-6z"/>
    <ellipse cx="16" cy="17" rx="13" ry="11" fill="#e55321" stroke="#e29839"/>
    <ellipse cx="16" cy="17" rx="8.8" ry="11" fill="#ff962d"/>
    <ellipse cx="16" cy="17" rx="5.2" ry="10.5" fill="#ffde73"/>
    <path d="M4 13h24M4 21h24" stroke="#ffec9b" strokeWidth="1" opacity=".68"/>
  </svg>
  const [sheet,i]=portraits[card]
  return <span aria-hidden="true" className="lp-emblem lp-painting">
    <span className={'lp-atlas a'+sheet} style={{backgroundPosition:(i%4)*100/3+'% '+Math.floor(i/4)*50+'%'}}/>
  </span>
}

const marks = {
  neutral:'M12 2 15 8 22 12 15 16 12 22 9 16 2 12 9 8Z M12 9 9 12 12 15 15 12Z',
  frost:'M12 2V22 M8 5 12 9 16 5 M8 19 12 15 16 19 M3 7 21 17 M3 17 21 7 M3 11 7 9 6 4 M18 20 17 15 21 13 M3 13 7 15 6 20 M18 4 17 9 21 11',
  reed:'M3 21 14 10 M6 18Q-2 9 20 3Q21 25 6 18Z M11 13 11 9 M9 15H14',
  gear:'M12 2V5 M12 19V22 M2 12H5 M19 12H22 M5 5 7 7 M17 17 19 19 M5 19 7 17 M17 7 19 5 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  wind:'M2 8H12a3 3 0 1 0-3-3 M4 12H19a2.5 2.5 0 1 0-2.5-2.5 M2 16H13a3 3 0 1 1-3 3',
  home:'M2 11 12 3 22 11 M5 10V21H10V15H14V21H19V10',
  book:'M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21',
  deck:'M7 4 3 5 6 19 M9 2H17V5 M12 6 21 8 18 22 9 20Z',
  pack:'M4 3H20V21H4Z M4 6H20 M4 18H20 M12 9 15 12 12 15 9 12Z',
  trophy:'M6 3H18V8Q18 15 12 16Q6 15 6 8Z M6 6H2Q2 13 8 12 M18 6H22Q22 13 16 12 M12 16V21 M7 21H17',
  draw:'M4 12A8 8 0 0 1 18 6L21 9 M21 4V9H16 M20 12A8 8 0 0 1 6 18L3 15 M3 20V15H8',
  ink:'M9 2H15V5H9Z M8 6H16L17 9Q22 12 20 20H4Q2 12 7 9Z M7 10H17 M12 13 14 16 12 18 10 16Z',
  pin:'M12 22Q4 14 4 9a8 8 0 1 1 16 0Q20 14 12 22Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
}

export function Icon({kind}:{kind:keyof typeof marks}) {
  return <svg aria-hidden="true" className="lp-icon" viewBox="0 0 24 24" fill={kind==='neutral'?'currentColor':'none'}
    stroke="currentColor" strokeWidth={kind==='gear'?2.6:2} strokeLinecap="round" strokeLinejoin="round">
    <path d={marks[kind]} fillRule="evenodd"/>
  </svg>
}

export function Crest({id,label=false}:{id:Faction;label?:boolean}) {
  return <span className={'lp-crest lp-'+id} title={factions[id].name}>
    <Icon kind={id}/>{label && factions[id].name}
  </span>
}
