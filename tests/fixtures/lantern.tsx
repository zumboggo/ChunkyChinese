// Vite test page, opened only in isolated Playwright contexts with a mock server.
import '../../src/index.css'
import { createRoot } from 'react-dom/client'
import { getDB, getHotkeys, getUserSettings, importBackup } from '../../src/db'
import { deal } from '../../src/lantern/battle'
import LanternPass from '../../src/lantern/LanternPass'
import { saveKey, reviewCounter, today } from '../../src/lantern/reviews'

const owner=['?effects','?collect','?local'].includes(location.search)?'guest':'00000000-0000-4000-a000-000000000001'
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
  if(location.search==='?effects') {
    // This scenario only runs on a fresh guest profile in the local test server.
    const db=await getDB()
    if(await db.get('settings',saveKey) || await db.get('settings',reviewCounter)) {
      throw new Error('Use a new browser context for this fixture.')
    }
    const battle=deal()
    Object.assign(battle,{
      turn:7,rival:3,deck:['flurry','tower','hare','mantis','frog','ox','panda','moth'],
      pieces:[
        {id:'a',side:'you',row:1,lane:0,power:3,card:'panda',status:'growth'},
        {id:'b',side:'rival',row:2,lane:0,power:4,card:'yak',status:'poison'},
        {id:'c',side:'rival',row:2,lane:2,power:5,card:'ox'},
        {id:'d',side:'you',row:1,lane:3,power:3,card:'mantis'},
        {id:'e',side:'you',row:2,lane:4,power:4,card:'moth'},
      ],intent:[],
    })
    const save={version:6,spent:6,levels:[],wins:0,matches:0,battle,collection:['flurry']}
    await importBackup(JSON.stringify({lantern:{format:1,save,reviews:60,daily:today()}}),owner)
    history.replaceState(null,'',location.pathname+'?local')
  }
  const words=[]
  if(location.search==='?collect') {
    const db=await getDB()
    if(await db.get('settings',saveKey) || await db.get('settings',reviewCounter) || await db.count('vocabWords')) {
      throw new Error('Use a new browser context for this fixture.')
    }
    const battle=deal()
    battle.deck=['panda','hare','tower','heron','frog','moth','ox','lynx']
    const time=new Date().toISOString()
    words.push({id:'test-lamp',word:'灯',meaning:'lamp',status:'new' as const,createdAt:time,updatedAt:time,
      seenCount:0,correctCount:0,wrongCount:0,listenedSeconds:0})
    const save={version:8,spent:0,levels:['panda','panda','panda','tower','tower','hare'],wins:0,matches:0,battle}
    await importBackup(JSON.stringify({vocabWords:words,lantern:{format:1,save,reviews:236,daily:{...today(),count:11}}}),owner)
    history.replaceState(null,'',location.pathname+'?local')
  }
  const hotkeys=await getHotkeys()
  const settings=await getUserSettings()
  createRoot(document.getElementById('root')!).render(<LanternPass owner={owner} onExit={()=>{}}
    words={words} hotkeys={hotkeys} settings={settings} onReview={()=>{}} playAudio={async()=>{}} stopAudio={()=>{}}/>)
}
void start()
