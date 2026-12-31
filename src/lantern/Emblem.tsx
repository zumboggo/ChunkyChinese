import type { Card } from './battle'

// Small paper-cut portraits. The same silhouettes are used on cards and counters.
export function Emblem({ card }: { card: Card | 'light' }) {
  const fur = card === 'panda' ? '#cf5c34' : card === 'fox' ? '#ee872e' : card === 'ox' ? '#946443' : '#f5e8ce'
  const ivory = '#fff1cf', dark = '#222c32', rose = '#ee9973', gold = '#ffcb68'
  return <svg aria-hidden="true" viewBox="0 0 64 64" className="lp-emblem" fill={dark}>
    {card === 'mantis' ? <>
      <path fill="#286455" d="M1 14 20 30 13 40 24 58 13 54 4 40 12 30ZM63 14 44 30 51 40 40 58 51 54 60 40 52 30Z"/>
      <path fill="#4e965e" d="M11 13 32 20 53 13 46 34 32 45 18 34ZM23 41 32 46 41 41 37 61H27Z"/>
      <path d="m25 22-6-16m20 16 6-16" stroke="#275440" strokeWidth="3"/>
      {[19,45].map(x=><g key={x}><circle fill="#d6dc61" r="8" cx={x} cy="22"/><circle r="4" cx={x} cy="22"/></g>)}
    </> : card === 'badger' ? <>
      <path d="M4 42 10 25Q1 10 17 8L24 13 40 13 47 8Q63 10 54 25L60 42 43 52 32 60 21 52Z" fill="#494259"/>
      <path d="M6 38 14 19 27 47 18 44ZM58 38 50 19 37 47 46 44ZM27 12H37L35 30 44 47 32 56 20 47 29 30Z" fill={ivory}/>
      <path d="M14 26 25 32 20 34ZM50 26 39 32 44 34Z" fill={gold}/><path d="M24 43H40L32 51Z"/>
      <path d="M3 54Q29 67 62 34Q44 65 3 54Z" fill="#d67b3f"/>
    </> : card === 'quail' ? <>
      <path d="M30 20Q21 1 42 5Q55 6 44 16L38 11Q28 9 34 20Z"/>
      <path fill="#8c5043" d="M6 47 17 23 32 16 47 23 58 47 32 60Z"/>
      <path fill="#e7a558" d="M10 42 12 28 26 38 32 34 38 38 52 28 54 42 32 56Z"/>
      <path d="M16 25 28 32 18 32ZM48 25 36 32 46 32Z" fill={ivory}/><path d="M25 37H39L32 53Z"/>
    </> : card === 'ram' ? <>
      <path d="M18 21Q32 7 46 21L47 43 32 60 17 43Z" fill="#74524d"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(64) scale(-1 1)':undefined}>
        <path fill="#bd7436" d="M31 17Q4 -4 2 25Q3 51 20 42L15 30 11 33Q5 21 16 19L24 27Z"/>
        <path fill={gold} d="M5 26Q7 4 28 17L25 21Q10 11 5 26Z"/>
        <path fill={ivory} d="M18 28 29 33 22 35Z"/>
      </g>)}
      <path fill="#dda16e" d="M24 42H40L32 52Z"/>
    </> : card === 'viper' ? <>
      <path fill="#347954" d="M5 21Q32 -8 59 21L49 45 32 49 15 45Z"/><path fill="#87b454" d="M11 20 32 9 53 20 42 36H22Z"/>
      <path d="M11 19 27 27 17 29ZM53 19 37 27 47 29Z"/><path fill={ivory} d="M18 36H46L41 49 38 39H26L23 49Z"/>
      <path fill="#c73c3e" d="M30 40H34V54L41 62 32 58 23 62 30 54Z"/>
    </> : card === 'owl' ? <>
      <path fill="#41649a" d="M6 6 23 14H41L58 6 53 24 57 43 32 60 7 43 11 24Z"/>
      {[20,44].map(x=><g key={x}><circle fill="#b2eff2" cx={x} cy="31" r="12"/><circle cx={x} cy="31" r="6"/><circle fill="white" cx={x+2} cy="29" r="2"/></g>)}
      <path fill={gold} d="M27 39H37L32 47Z"/><path fill={ivory} d="M7 13 32 22 57 13 32 28Z"/>
    </> : card === 'deer' ? <>
      <path d="M25 28 11 15 10 3M11 16 2 12M20 23 21 8M39 28 53 15 54 3M53 16 62 12M44 23 43 8" stroke="#734747" strokeWidth="4" fill="none"/>
      <path fill="#b36448" d="M17 37 2 23 22 26Q32 16 42 26L62 23 47 37 41 54 32 60 23 54Z"/>
      <path fill="#ffa8b7" d="M32 23 38 31 32 40 26 31Z"/>
      <circle cx="21" cy="37" r="3"/><circle cx="43" cy="37" r="3"/><path d="M26 48H38L32 54Z"/>
    </> : card === 'beetle' ? <>
      <path d="M21 24 13 8 25 17H39L51 8 43 24M18 26 4 21 15 35 3 42 18 43 11 57H53L46 43 61 42 49 35 60 21 46 26Z"/>
      <ellipse fill="#b44338" cx="32" cy="38" rx="19" ry="22"/>
      <path fill={gold} d="M30 17H34V58H30ZM14 31 27 40 21 42ZM50 31 37 40 43 42Z"/><ellipse cx="32" cy="19" rx="12" ry="8"/>
    </> : card === 'gecko' ? <>
      <path d="M7 26Q32 0 57 26L55 46 32 54 9 46Z" fill="#257c79"/>
      {[16,48].map(x=><g key={x}><circle cx={x} cy="26" r="12" fill="#70bd97"/><circle cx={x} cy="26" r="8" fill={gold}/><ellipse cx={x} cy="26" rx="3" ry="7"/></g>)}
      <path d="M13 40Q32 52 51 40Q32 58 13 40Z"/><circle fill={ivory} cx="32" cy="24" r="3"/>
    </> : card === 'carp' ? <>
      <path d="M7 36Q12 11 43 16L61 4 57 26 62 44 45 36Q14 62 7 36Z" fill="#dc633a"/>
      <path d="M20 19Q33 33 24 46L39 39Q44 26 33 16Z" fill={ivory}/>
      <circle cx="15" cy="31" r="4"/><path d="M26 35 45 31 34 45Z" fill={gold}/>
      <path d="M3 46Q28 62 58 41Q44 66 3 52Z" fill="#408881"/>
    </> : card === 'wolf' ? <>
      <path d="M4 3 24 15H40L60 3 55 30 62 43 44 47 32 61 20 47 2 43 9 30Z" fill="#485769"/>
      <path fill="#a7bec8" d="M10 14 24 22 32 44 40 22 54 14 46 36 53 40 32 54 11 40 18 36Z"/>
      <path fill="#98452c" d="M12 25 27 31 19 33ZM52 25 37 31 45 33Z"/><path d="M25 44H39L32 52Z"/>
    </> : card === 'yak' ? <>
      <path fill="#603d37" d="M7 26 24 14 40 14 57 26 53 54 46 49 44 61 32 53 20 61 18 49 11 54Z"/>
      <path d="M20 20Q9 20 2 4Q0 27 19 30ZM44 20Q55 20 62 4Q64 27 45 30Z" fill="#a56e43"/>
      <ellipse cx="32" cy="43" rx="15" ry="10" fill="#cc946e"/>
      <path fill={gold} d="M15 28 26 31 17 34ZM49 28 38 31 47 34ZM29 51H35L40 60H24Z"/><circle cx="26" cy="41" r="3"/><circle cx="38" cy="41" r="3"/>
    </> : card === 'kite' ? <>
      <path fill="#9b3e65" d="M32 2 61 21 32 51 3 21Z"/><path fill="#dd6952" d="M32 2V21H3ZM61 21H32V51Z"/>
      <path d="M32 50Q45 51 45 58T28 60" stroke="#8d3860" strokeWidth="3" fill="none"/>
      <path fill={gold} d="M32 9 42 22 32 36 22 22Z"/>
    </> : card === 'monk' ? <>
      <circle cx="32" cy="25" r="21" fill="#df9656"/><circle cx="32" cy="25" r="16" fill="#ffdfac"/>
      <path d="M20 24Q24 28 28 24M36 24Q40 28 44 24" stroke={dark} strokeWidth="3" fill="none"/>
      <path fill="#b6405d" d="M32 60Q10 61 3 37L22 44 32 32 42 44 61 37Q54 61 32 60Z"/>
      <path fill="#f99791" d="M32 32 43 46 32 58 21 46Z"/>
    </> : card === 'mortar' ? <>
      <path d="M5 51H58V60H5Z" fill="#764334"/><path d="M13 39 41 8 58 25 27 51Z" fill="#405368"/>
      <path d="M35 11 41 4 62 25 55 32Z" fill="#a24937"/><circle cx="22" cy="45" r="13" fill="#b17c4a"/><circle cx="22" cy="45" r="6"/>
      <circle cx="18" cy="14" r="7"/>
    </> : card === 'shrine' || card === 'lodge' ? <>
      <path fill="#92543d" d="M9 55H55V60H9ZM15 54V26H49V54H41V33H23V54Z"/>
      <path fill={card==='lodge'?'#347667':'#b64b35'} d="M2 26 32 4 62 26 56 31H8ZM6 42 32 26 58 42H49L32 34 15 42Z"/>
      {card==='shrine'?<><circle cx="32" cy="22" r="8" fill={gold}/><path d="M28 38H36L40 50H24Z" fill="#cc8032"/></>:
        <path fill="#63a254" d="M3 56 1 17 11 38 18 30 11 56ZM53 56 46 28 56 40 63 19 60 56Z"/>}
    </> : card === 'bolt' || card === 'flurry' || card === 'spring' ? <>
      <path d="M32 1 58 15 61 44 32 63 3 44 6 15Z" fill={card==='bolt'?'#37385d':card==='spring'?'#176c58':'#376699'}/>
      {card==='bolt'?<path fill={gold} d="M34 6 13 36 29 34 23 57 51 25 34 27 43 6Z"/>:
        card==='spring'?<path fill="#88e9b8" d="M29 54V38Q11 38 10 19Q26 17 32 31Q34 14 54 12Q52 34 36 38V54Z"/>:
        <g stroke="#b6f4ff" strokeWidth="4">{[0,60,120].map(angle=><path key={angle} transform={'rotate('+angle+' 32 32)'} d="M32 9V55M24 15 32 22 40 15M24 49 32 42 40 49" fill="none"/>)}</g>}
    </> : card === 'light' ? <>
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
