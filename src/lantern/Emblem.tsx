import type { Card } from './battle'

// Small paper-cut portraits. The same silhouettes are used on cards and counters.
export function Emblem({ card }: { card: Card | 'light' }) {
  const fur = card === 'panda' ? '#cf5c34' : card === 'fox' ? '#ee872e' : card === 'ox' ? '#946443' : '#f5e8ce'
  const ivory = '#fff1cf', dark = '#222c32', rose = '#ee9973', gold = '#ffcb68'
  return <svg aria-hidden="true" viewBox="0 0 64 64" className="lp-emblem" fill={dark}>
    {card === 'light' ? <>
      <path fill={gold} d="M30 1h4v12h-4zm-1 43h6l3 15-6 4-6-4z"/>
      <ellipse cx="32" cy="28" rx="23" ry="20" fill="#eb6543"/>
      <ellipse cx="32" cy="28" rx="13" ry="20" fill="#ffa246"/>
      <path fill={gold} d="M20 6h24v6H20zm0 38h24v6H20zm12-27 7 11-7 11-7-11z"/>
    </> : card === 'wall' ? <>
      {[10,21,32,43,54].map((x,i)=><g key={x}>
        <path d={'M'+(x-5)+' 57V'+(12+i%2*6)+'l5-7 5 7V57Z'} fill={i%2?'#4f8351':'#346445'}/>
        <path d={'M'+(x-2)+' 52V'+(14+i%2*6)} stroke="#abd275" strokeWidth="3"/>
      </g>)}
      <path d="M3 22H61V28H3ZM3 42H61V48H3Z" fill="#8e4e30"/>
      <path d="M32 20L44 33 32 47 20 33Z" fill={gold}/><path d="M32 27L38 33 32 40 26 33Z" fill="#506d42"/>
    </> : card === 'tea' ? <>
      <path fill="#b96a39" d="M10 28H54V56H10Z"/>
      <path fill="#35716b" d="M2 29Q24 21 32 7 40 21 62 29L53 35H11Z"/>
      <path fill={ivory} d="M23 36H41V56H23ZM14 39H20V48H14ZM44 39H50V48H44Z"/>
      <path fill="#6c3c29" d="M4 55H60V60H4ZM26 40H38Q38 50 32 50T26 40Z"/>
      <circle fill={gold} cx="32" cy="23" r="6"/>
    </> : card === 'otter' ? <>
      {[13,51].map(x=><circle key={x} cx={x} cy="23" r="9" fill="#6d4934"/>)}
      <ellipse cx="32" cy="34" rx="27" ry="24" fill="#9a6044"/>
      <ellipse cx="32" cy="44" rx="22" ry="14" fill={ivory}/>
      <path d="M25 35Q32 32 39 35L32 42Z"/>
      <circle cx="20" cy="28" r="3"/><circle cx="44" cy="28" r="3"/>
      <path d="M23 42L2 39M23 46L3 50M41 42L62 39M41 46L61 50" stroke={dark} strokeWidth="2"/>
    </> : card === 'crane' ? <>
      <path fill="#356075" d="M2 8L32 24 62 8 56 30 37 40 32 59 27 40 8 30Z"/>
      <path fill={ivory} d="M6 11L32 19 58 11 48 26 34 29 32 43 30 29 16 26Z"/>
      <circle cx="32" cy="14" r="8" fill="#bc3933"/>
      <path fill={gold} d="M28 13L32 1 36 13Z"/>
      <path d="M28 32L13 56M36 32L51 56" stroke={dark} strokeWidth="3"/>
    </> : card === 'boar' ? <>
      <path fill="#47455a" d="M4 9L20 15 32 3 44 15 60 9 54 32Q60 53 32 60 4 53 10 32Z"/>
      <path fill="#957785" d="M13 34L32 12 51 34 42 51H22Z"/>
      <path fill={ivory} d="M6 31Q4 52 23 50L20 42Q10 43 6 31M58 31Q60 52 41 50L44 42Q54 43 58 31"/>
      <ellipse cx="32" cy="46" rx="13" ry="9" fill={rose}/>
      <path d="M14 27L26 32H17ZM50 27L38 32H47Z"/>
      <circle cx="27" cy="46" r="2"/><circle cx="37" cy="46" r="2"/>
    </> : card === 'monkey' ? <>
      {[10,54].map(x=><g key={x}><circle cx={x} cy="34" r="10" fill="#9e502b"/><circle cx={x} cy="34" r="6" fill={gold}/></g>)}
      <path fill="#c97a28" d="M8 34Q9 12 26 10L33 2 38 10Q56 12 56 34T32 59 8 34"/>
      <path fill="#ffe2a1" d="M32 25C17 11 8 30 20 40Q14 54 32 55 50 54 44 40 56 11 32 25Z"/>
      <circle cx="23" cy="32" r="3"/><circle cx="41" cy="32" r="3"/>
      <path d="M25 43Q32 50 39 43" fill="none" stroke={dark} strokeWidth="2.5"/>
    </> : card === 'bear' ? <>
      {[13,51].map(x => <g key={x}><circle cx={x} cy="17" r="11" fill="#63342a"/><circle cx={x} cy="17" r="6" fill="#d18454"/></g>)}
      <path fill="#8e4f36" d="M5 41Q4 9 32 9T59 41Q57 60 32 60T5 41"/>
      <path fill="#bd7246" d="M32 10Q52 9 56 35L33 52 11 35Q15 11 32 10"/>
      <ellipse cx="32" cy="44" rx="16" ry="12" fill={ivory}/>
      <path d="M23 37Q32 34 41 37L35 44H29Z"/>
      {[19,45].map(x => <circle key={x} cx={x} cy="30" r="3.3"/>)}
      <path d="M20 17L32 21 44 17 32 26Z" fill={gold}/>
    </> : card === 'lynx' ? <>
      <path d="M3 1L24 16 40 16 61 1 55 32 62 48 32 61 2 48 9 32Z" fill="#425471"/>
      <path d="M9 13L24 20Q32 16 40 20L55 13 49 30 58 46 32 56 6 46 15 30Z" fill="#c8dce8"/>
      <path fill={ivory} d="M4 38L23 41 32 35 41 41 60 38 43 54 32 59 21 54Z"/>
      <path d="M17 29L28 35 21 36ZM47 29L36 35 43 36ZM26 42H38L32 48Z"/>
      <path d="M24 18L30 30 32 20 35 30 40 18Z" fill="#536e8c"/>
    </> : card === 'tower' ? <>
      <path fill="#884334" d="M13 57h38v4H13zm4-28h30v28H17z"/>
      <path fill="#ed995e" d="M22 26h20v30H22z"/>
      <path d="M4 21q12 3 28-18 16 21 28 18l-6 8H10zm5 17q16 1 23-9 7 10 23 9l-4 6H13zM28 56v-6a4 4 0 0 1 8 0v6z"/>
      <path fill={gold} d="M30 1h4v8h-4zm-4 22h12v9H26zM7 40h50v3H7z"/>
    </> : card === 'moth' ? <>
      {[false,true].map(flip=><g key={String(flip)} transform={flip?'translate(64) scale(-1 1)':undefined}>
        <path d="M31 26Q8 6 2 10Q3 34 15 37Q8 46 14 59Q32 52 32 37Z" fill="#6c546e"/>
        <path d="M30 30L7 15Q12 41 30 34L16 42V52L30 40Z" fill={gold}/>
        <circle cx="17" cy="27" r="4" fill="#923f32"/>
        <path d="M32 25Q30 10 22 6" fill="none" stroke={dark} strokeWidth="2.5"/>
      </g>)}
      <ellipse cx="32" cy="35" rx="4" ry="16"/>
    </> : card === 'heron' ? <>
      <path d="M7 55Q32 47 28 30Q9 28 8 11L20 16Q35 2 43 19L60 25L40 29Q50 49 31 61Z" fill="#39737a"/>
      <path d="M12 56Q40 47 26 25L14 19L25 18Q39 8 44 24L35 29Q48 51 25 59Z" fill={ivory}/>
      <path fill="#db5534" d="M22 18Q32 3 41 16Z"/><path fill="#db902b" d="M41 21L63 29L39 27Z"/><circle cx="35" cy="21" r="2.6"/>
    </> : card === 'frog' ? <>
      <rect x="5" y="20" width="54" height="36" rx="18" fill="#498858"/>
      <ellipse cx="32" cy="42" rx="22" ry="13" fill="#b8ce78"/>
      {[18,46].map(cx=><g key={cx}><circle cx={cx} cy="22" r="13" fill="#498858"/><circle cx={cx} cy="22" r="9" fill={ivory}/><circle cx={cx} cy="22" r="5"/></g>)}
      <path d="M18 40q14 10 28 0" stroke={dark} strokeWidth="3" fill="none"/>
    </> : <>
      {[false,true].map(flip=><g key={String(flip)} transform={flip?'translate(64) scale(-1 1)':undefined}>
        {card === 'ox' ? <>
          <path d="M23 20Q11 22 5 5Q-1 31 22 32Z" fill="#e8b45b"/>
          <path d="M22 27L1 29L15 41Z" fill={fur}/>
        </> : card === 'hare' ? <>
          <ellipse cx="19" cy="20" rx="8" ry="20" transform="rotate(-15 19 20)" fill={fur}/>
          <ellipse cx="19" cy="19" rx="4" ry="15" transform="rotate(-15 19 19)" fill={rose}/>
        </> : <>
          <path d="M8 32L5 5Q20 7 28 22Z" fill={card==='panda'?ivory:dark}/>
          <path d="M11 30L10 12L24 23Z" fill={card==='panda'?dark:fur}/>
        </>}
      </g>)}
      <path d={card==='hare'?'M10 45Q14 24 32 24Q50 24 54 45Q49 59 32 59Q15 59 10 45':'M5 41Q10 15 32 16Q54 15 59 41L40 56H24Z'} fill={fur}/>
      {card==='panda' && <path d="M13 30l9-8 3 6zm38 0-9-8-3 6zM7 38l17 6-7 6zm50 0-17 6 7 6z" fill={ivory}/>}
      {card==='fox' && <path fill={ivory} d="M4 39Q22 34 32 49Q42 34 60 39L32 59Z"/>}
      {card!=='fox' && <ellipse cx="32" cy="49" rx={card==='ox'?16:11} ry="9" fill={card==='ox'?'#db9d72':ivory}/>}
      <circle cx="21" cy="36" r="3"/><circle cx="43" cy="36" r="3"/>
      {card==='ox'?<><circle cx="25" cy="49" r="2.5"/><circle cx="39" cy="49" r="2.5"/></>:<path d="M26 45h12l-6 6z"/>}
    </>}
  </svg>
}
