import { useEffect, useRef, useState } from 'react'
import type { Beat } from './replay'

type Sound = 'step'|'hit'|'break'|'ice'|'lift'|'gear'|'wind'
const settings = 'lantern:feedback:v1'
type Preferences = { sound:boolean; vibration:boolean }
function read():Preferences {
  try {
    const pref=JSON.parse(localStorage.getItem(settings)??'{}')
    return {sound:pref.sound!==false,vibration:pref.vibration===true}
  } catch { return {sound:true,vibration:false} }
}

// Short percussive effects made locally. A noise transient and a decaying
// resonance give each material a different texture without audio downloads.
function play(ctx:AudioContext,sound:Sound) {
  const [length,pitch,volume,grain]={
    step:[.095,235,.045,.24], hit:[.18,145,.088,.48], break:[.46,86,.11,.8],
    ice:[.31,1470,.026,.21], lift:[.23,520,.03,.09], gear:[.16,675,.035,.61], wind:[.26,220,.025,.82],
  }[sound]
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  let phase=0,noise=0,seed=11
  for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate
    const u=t/length
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    noise+=((seed/2147483648-1)-noise)*(sound==='break' || sound==='wind' ? .09 : .52)
    phase+=2*Math.PI*pitch*(sound==='lift'?1+u*.7:1+.68*Math.exp(-21*t))/ctx.sampleRate
    const ring= Math.sin(phase)+.27*Math.sin(2.61*phase)
    const attack=Math.min(1,t*680)
    const echo=sound==='gear' && t>.064 ? .53*Math.exp(-55*(t-.064)):0
    const envelope=sound==='wind'?Math.sin(Math.PI*u):Math.exp(-6*u)+echo
    data[i]=volume*attack*envelope*((1-grain)*ring+grain*noise*2)
  }
  const node=ctx.createBufferSource()
  node.buffer=buffer
  node.connect(ctx.destination)
  node.start()
  return node
}

export function signal(beat:Beat):{sound:Sound;ms:number;tap:number} {
  const has=(name:string)=>beat.moments.some(m=>m.kind===name)
  const ms=beat.impact
  if(beat.broken) return {sound:'break',ms,tap:38}
  if(has('gate') || has('strike') || has('burst')) return {sound:'hit',ms,tap:18}
  if(has('frost')) return {sound:'ice',ms,tap:0}
  if(has('gear')) return {sound:'gear',ms,tap:0}
  if(has('wind')) return {sound:'wind',ms,tap:0}
  if(has('hit') || has('poison')) return {sound:'hit',ms,tap:9}
  if(has('growth') || has('heal')) return {sound:'lift',ms,tap:0}
  return {sound:'step',ms:65,tap:0}
}

export function useFeedback(beat?:Beat) {
  const [prefs,setPrefs]=useState(read)
  const audio=useRef<AudioContext|undefined>(undefined)
  const canVibrate=typeof navigator.vibrate==='function'
  const canPlay=!!window.AudioContext
  function unlock(enabled=prefs.sound) {
    if(!enabled || !canPlay) return
    try {
      const ctx=audio.current??=new AudioContext()
      if(ctx.state==='suspended') void ctx.resume().catch(()=>{})
    } catch { /* A blocked audio output never blocks a turn. */ }
  }
  function toggle(key:keyof Preferences) {
    const next={...prefs,[key]:!prefs[key]}
    if(key==='sound') unlock(next.sound)
    if(key==='vibration' && next.vibration && canVibrate) {
      try { navigator.vibrate(14) } catch { /* Not available in this browser. */ }
    }
    setPrefs(next)
    try { localStorage.setItem(settings,JSON.stringify(next)) } catch { /* Session only. */ }
  }

  useEffect(()=>()=>{
    void audio.current?.close().catch(()=>{})
    audio.current=undefined
  },[])
  useEffect(()=>{
    if(!beat || (!prefs.sound && !prefs.vibration)) return
    const {sound,ms,tap}=signal(beat)
    let node:AudioBufferSourceNode|undefined
    let tapped=false
    const timer=window.setTimeout(()=>{
      if(document.hidden) return
      try {
        if(tap && prefs.vibration && canVibrate) tapped=navigator.vibrate(tap)
        if(prefs.sound && audio.current?.state==='running') node=play(audio.current,sound)
      } catch { /* Feedback is optional. */ }
    },ms)
    return ()=>{
      window.clearTimeout(timer)
      node?.stop()
      if(tapped) try { navigator.vibrate(0) } catch { /* Unsupported. */ }
    }
  },[beat,canVibrate,prefs])
  return {prefs,canPlay,canVibrate,toggle,unlock}
}
