import './weights.js'
import './cell.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {width,w}=JSON.parse(readFileSync(new URL('director.json',import.meta.url)))
// Independent full-precision reference against the compiled sigmoid.
function reference(wave,life,mode,points){
 const x=[1,wave/20,life/6,mode/3,points/5000,points/(wave+4)/200,(wave>20?5:20-wave)/19]
 let z=w.at(-1)
 for(let j=0;j<width;j++){
   const a=x.reduce((sum,v,i)=>sum+w[j*x.length+i]*v,0)
   z+=Math.max(0,a)*w[width*x.length+j]
 }
 return 1000/(1+Math.exp(-z))
}
const cell=createCell(model)
for(const wave of [1,5,13,19,20,21,32,35])for(const mode of [0,1,2,3]){
 const life=6-mode,budgetCount=10,budgetHP=10*wave
 for(const invading of [0,1]){
   assert.equal(cell('reset').oddsWave,0)
   const snap=cell.snapshot()
   for(const [key,value] of Object.entries({mode,invading,wave,life,clock:120,budgetCount,budgetHP}))
     snap.state[model.keys.indexOf(key)]=value
   cell.restore(snap)
   const s=cell('step')
   const expected=wave===20?0:reference(wave,life,mode,budgetCount*budgetHP)
   assert.equal(s.oddsWave,wave)
   assert.equal(s.oddsHorizon,wave>20?5:20-wave)
   assert.ok(Math.abs(s.winOdds-(invading?expected:1000-expected))<3)
   assert.equal(cell.restore(cell.snapshot()).winOdds,s.winOdds)
 }
}
for(const invading of [0,1]){
 cell('reset')
 if(invading)cell('assault')
 cell('Normal');cell('seed0')
 let s
 for(let wave=1;wave<10;wave++){
   s=cell('launch')
   for(let i=0;i<150&&s.clock&&!s.lost;i++)s=cell('step')
   if(s.lost)break
   assert.equal(cell('deal').winOdds,s.winOdds)
 }
 assert(s.lost)
 assert.equal(s.winOdds,1000*invading)
}
console.log('Director probabilities, checkpoint, replay and terminal outcomes passed')
