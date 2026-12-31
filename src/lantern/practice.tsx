// Isolated entry for the private practice match. No database, account, or sync.
import { createRoot } from 'react-dom/client'
import type { VocabWord } from '../types'
import { deal } from './battle'
import Game from './Game'
import { earnReview, today } from './reviews'
import { advance, type GameStore, type Save } from './session'
import type { GameProps } from './study'

const samples = [
  ['灯笼','dēnglong','lantern'],['桥','qiáo','bridge'],['对岸','duì’àn','the opposite bank'],
  ['守住','shǒuzhù','hold or defend a position'],['勇敢','yǒnggǎn','brave'],['突然','tūrán','suddenly'],
  ['狐狸','húli','fox'],['悄悄地','qiāoqiāo de','quietly, without being noticed'],['挡住','dǎngzhù','block the way'],
  ['队友','duìyǒu','teammate'],['追上','zhuīshàng','catch up with'],['石头','shítou','stone'],
  ['赶快','gǎnkuài','hurry up'],['犹豫','yóuyù','hesitate'],['反而','fǎn’ér','on the contrary'],
  ['危险','wēixiǎn','dangerous'],['故意','gùyì','on purpose'],['绕路','ràolù','take a detour'],
  ['送到','sòngdào','deliver to'],['力气','lìqi','physical strength'],['赶上','gǎnshàng','catch up or arrive in time'],
  ['胜利','shènglì','victory'],['市长','shìzhǎng','mayor'],['鹅','é','goose'],
  ['居然','jūrán','to one’s surprise'],['抬','tái','lift or carry together'],['半路','bànlù','halfway there'],
  ['翅膀','chìbǎng','wing'],['原来如此','yuánlái rúcǐ','so that’s how it is'],['下次','xià cì','next time'],
]
const queue: VocabWord[] = samples.map(([word,pinyin,meaning],i)=>({
  id:String(i), word, pinyin, meaning, status:'new', createdAt:'', updatedAt:'',
  seenCount:0, correctCount:0, wrongCount:0, listenedSeconds:0,
}))
const battle = deal()
// The same two opening choices each time. Subsequent battles shuffle as usual.
battle.deck = ['panda','hare','tower','lynx','frog','ox','heron','moth']
battle.enemyDeck = ['heron','ox','panda','tower','hare','frog','lynx','moth']
battle.intent = [{card:'heron',lane:3,row:3}]
let save: Save = {version:0,spent:0,levels:[],wins:0,matches:0,battle}
let reviews = 0
let daily = today()
let lastEvent = ''
let serial = 0
const store: GameStore = async change => {
  if (!change) return {progress:{...save,reviews,daily},frames:[]}
  const update = advance({...save,reviews,daily},change.action)
  save = update.save
  return {progress:{...save,reviews,daily},frames:update.frames}
}

const props: GameProps = {
  store, hotkeys:{choiceA:'1',choiceB:'2',choiceC:'3',choiceD:'4',choiceE:'5',choiceF:'6',playPause:'p'},
  loadReviews: async count => queue.slice(0,count).map(before=>({before,id:String(++serial)})),
  rateReview: async (attempt,rating) => {
    const i = queue.indexOf(attempt.before)
    if (i===-1 || (attempt.correcting && lastEvent!==attempt.id)) return
    if (attempt.id!==lastEvent) { reviews++; daily=earnReview(daily) }
    lastEvent = attempt.id
    queue.splice(i,1)
    queue.splice({again:4,hard:8,good:19,easy:29}[rating],0,attempt.before)
    return attempt.before
  },
  onReview: () => {},
  playAudio: async word => {
    if (!window.speechSynthesis) throw new Error('Audio unavailable')
    const speech = new SpeechSynthesisUtterance(word.word)
    speech.lang = 'zh-CN'
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(speech)
  },
  stopAudio: () => window.speechSynthesis?.cancel(),
}

createRoot(document.getElementById('root')!).render(<Game {...props}/>)
