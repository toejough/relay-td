import './weights.js'
import './cell.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {width,w}=JSON.parse(readFileSync(new URL('director.json',import.meta.url)))
// Independent full-precision reference against the compiled sigmoid.
function reference(wave,life,mode,points,s){
 const x=[1,wave/20,life/6,mode/3,points/5000,points/(wave+4)/200,(wave>20?5:20-wave)/19,
   s.roadCoverage,s.investment/1000,s.cash/100,s.walkerDamage/500]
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
   const expected=wave===20?0:reference(wave,life,mode,budgetCount*budgetHP,s)
   assert.equal(s.oddsWave,wave)
   assert.equal(s.oddsHorizon,wave>20?5:20-wave)
   assert.ok(Math.abs(s.winOdds-(invading?expected:1000-expected))<3)
   assert.equal(cell.restore(cell.snapshot()).winOdds,s.winOdds)
 }
}
// Three different towers, overlapping ranges and a tier-two Impact.
for(const route of [0,1,2]){
 cell('reset')
 const snap=cell.snapshot()
 const set=(key,value)=>{assert(model.keys.includes(key));snap.state[model.keys.indexOf(key)]=value}
 set('wave',8);set('clock',route===2?0:120);set('cash',76);set('event',route===1?12:0)
 set('route',route)
 for(const [i,k] of [[6,1],[7,2],[9,3]]){
   set('kind'+i,k);set('t'+i,i===6?2:1)
 }
 set('impact6',1)
 cell.restore(snap)
 const s=cell('step')
 assert.equal(s.route,route)
 const path=model.routes[s.route],tiles=new Set()
 let damage=0
 for(const [i,k] of [[6,1],[7,2],[9,3]]){
   const tower=model.towers[k-1]
   const [px,py]=model.pads[i]
   path.forEach(([x,y],pos)=>{
     if(Math.abs(x-px)+Math.abs(y-py)>tower.range)return
     tiles.add(pos)
     damage+=(tower.damage+(i===6?6:0))/tower.rate
   })
 }
 assert.equal(s.investment,50+60+100+85)
 assert.equal(s.cash,route===2?76:88)
 assert.ok(Math.abs(s.roadCoverage-tiles.size/path.length)<1e-5)
 assert.ok(Math.abs(s.walkerDamage-damage)<.001)
 if(route!==2)assert.ok(Math.abs(s.winOdds-(1000-reference(8,6,0,40,s)))<3)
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
