import {describe,expect,it} from 'vitest'
import {reviewBacklog, scheduledFlashcards} from './scheduledFlashcards'
import type {VocabWord} from './types'

describe('scheduled flashcards',()=>{
  const at=(day:number,hour=0)=>new Date(2026,11,day,hour)
  const newWord={id:'fresh',word:'新'} as VocabWord
  const card=(id:string,day:number)=>({...newWord,id,fsrsState:'Review',fsrsDueAt:at(day,17).toISOString(),fsrsRepetitions:2} as VocabWord)
  const words=[newWord,card('today',16),card('future',18),card('missed',12)]
  it('carries forward misses, orders by due date, and leaves due reviews accessible past the goal',()=>{
    const now=at(16,8).getTime()
    expect(scheduledFlashcards(words,'mixed',1,50,now).map(w=>w.id)).toEqual(['missed'])
    expect(reviewBacklog(words,now)).toEqual({due:2,overdue:1})
    expect(reviewBacklog(words,at(20).getTime())).toEqual({due:3,overdue:3})
  })
  it('defers off-day reviews until class day and retains missed class work',()=>{
    const days=18 // Monday and Thursday
    const tuesday=card('tuesday',15)
    expect(scheduledFlashcards([newWord,tuesday],'mixed',10,0,at(16).getTime(),days)).toEqual([])
    expect(reviewBacklog([tuesday],at(17,8).getTime(),days)).toEqual({due:1,overdue:0})
    expect(reviewBacklog([tuesday],at(20,8).getTime(),days)).toEqual({due:1,overdue:1})
  })
  it('limits new material across sets and keeps short learning steps on the clock',()=>{
    const now=at(16,8).getTime()
    const learning={...card('step',16),fsrsState:'Learning' as const}
    expect(reviewBacklog([learning],now).due).toBe(0)
    expect(scheduledFlashcards([newWord,learning],'mixed',5,5,now)).toEqual([])
    expect(scheduledFlashcards([newWord,learning],'mixed',5,4,now)).toEqual([newWord])
  })
})
