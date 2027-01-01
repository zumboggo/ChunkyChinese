// Vite test page, opened only in isolated Playwright contexts with a mock server.
import '../../src/index.css'
import { createRoot } from 'react-dom/client'
import { getHotkeys, getUserSettings, importBackup } from '../../src/db'
import { deal } from '../../src/lantern/battle'
import LanternPass from '../../src/lantern/LanternPass'
import { today } from '../../src/lantern/reviews'

const owner='00000000-0000-4000-a000-000000000001'
async function start() {
  if (location.search==='?start') {
    const battle=deal()
    Object.assign(battle,{
      turn:5,deck:['viper','flurry','tower','mantis','frog','ox','heron','deer'],
      pieces:[{id:'a',side:'you',row:1,lane:1,power:2,card:'frog'},
        {id:'b',side:'rival',row:3,lane:0,power:3,card:'hare'},
        {id:'c',side:'rival',row:2,lane:1,power:5,card:'ox'}],intent:[],
    })
    const save={version:4,spent:4,levels:['viper','viper','viper'],wins:2,matches:3,battle,
      collection:['viper','deer','flurry']}
    await importBackup(JSON.stringify({lantern:{format:1,save,reviews:225,daily:today()}}),owner)
    history.replaceState(null,'',location.pathname)
  }
  const hotkeys=await getHotkeys()
  const settings=await getUserSettings()
  createRoot(document.getElementById('root')!).render(<LanternPass owner={owner} onExit={()=>{}}
    words={[]} hotkeys={hotkeys} settings={settings} onReview={()=>{}} playAudio={async()=>{}} stopAudio={()=>{}}/>)
}
void start()
