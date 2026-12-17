import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
import {compile} from './compile.mjs'
import {schedule} from './economy.mjs'

assert.equal(compile().hash,model.hash)
const rates=[8,16,24,32]
assert.throws(()=>schedule([1,2,3]))
assert.throws(()=>schedule([1,2,-1,3]))
for(const smooth of [false,true]){
 const curve=schedule(rates,smooth)
 const graph=compile(rates,smooth)
 const cell=createCell(graph)
 const opening=cell('reset')
 assert.equal(opening.maxHP*opening.count,40)
 assert.equal(curve[19],368)
 for(const mode of [0,1,2,3])for(const invading of [0,1]){
   let total=40
   for(let wave=1;wave<20;wave++){
     // Empty final tick. One prior wound holds pressure at zero.
     cell('reset')
     const snap=cell.snapshot()
     for(const [key,value] of Object.entries({mode,invading,wave,clock:120,wounds:1}))
       snap.state[graph.keys.indexOf(key)]=value
     cell.restore(snap)
     const s=cell('step')
     assert.equal(s.pending,1)
     assert.equal(s.pressure,0)
     assert.equal(s.count,Math.min(14,5+wave))
     assert.equal(s.maxHP,8+curve[wave])
     total+=s.count*s.maxHP
   }
   assert.equal(total,40040)
 }
}
console.log('Shared economy, schedule parity and release hash passed')

// Release parity at equal pressure, including the extra count threshold,
// the continuation past the checkpoint and the endless cap.
assert.equal(compile(rates,true).hash,model.hash)
for(const [wave,pressure,hp,count] of [[1,0,13,6],[1,6,25,7],[19,10,396,14],[20,0,409,14],[500,10,3600,14]]){
 for(const mode of [0,1,2,3])for(const invading of [0,1]){
   const cell=createCell(model)
   cell('reset')
   const snap=cell.snapshot()
   for(const [key,value] of Object.entries({wave,pressure,mode,invading,clock:120,pace:1000}))
     snap.state[model.keys.indexOf(key)]=value
   cell.restore(snap)
   const end=cell('step')
   assert.deepEqual([end.pressure,end.maxHP,end.count],[pressure,hp,count])
 }
}
