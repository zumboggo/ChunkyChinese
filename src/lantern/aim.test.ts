import { expect, it } from 'vitest'
import { aim } from './aim'

it('reaches the diagonal B3 spell target from A4 and wraps both ways',()=>{
  const a={lane:0,row:3},b={lane:1,row:2}
  for (const key of ['arrowright','arrowleft','arrowup','arrowdown']) {
    expect(aim([a,b],a,key)).toEqual(b)
    expect(aim([a,b],b,key)).toEqual(a)
  }
  expect(aim([],b,'arrowleft')).toBeUndefined()
})

it('cycles through all legal squares without landing on blocked spaces',()=>{
  const options=[{lane:4,row:0},{lane:0,row:0},{lane:2,row:1},{lane:0,row:2}]
  for(const arrow of ['arrowleft','arrowright']) {
    let at=aim(options,undefined,arrow)
    const seen=new Set()
    for (let i=0;i<options.length;i++) {
      seen.add(at)
      at=aim(options,at,arrow)
    }
    expect(seen).toEqual(new Set(options))
  }
  expect(aim(options,options[1],'arrowup')).toEqual(options[2])
})
