import './weights.js'
import './cell.js'
import {playerTargets} from './economy.mjs'
import assert from 'node:assert/strict'
const read=(x,key)=>x[model.tokens.length+model.keys.indexOf(key)]
const roster=['count','maxHP','bonusHP','focusUnit','shareHP','speedCost','gapCost',
 ...Array.from({length:16},(_,i)=>['unitHP'+i,'sprint'+i,'arrival'+i]).flat()]
let changes=0
for(const role of ['defender','attacker'])for(const mode of model.modes){
 const f=createCell(model)
 f('reset')
 if(role==='attacker')f('assault')
 f(mode)
 const opening=f('seed32')
 assert.equal(opening.allocationTrials,0)
 f('Basic9');f('Basic14')
 let s=f('launch')
 while(s.clock&&!s.lost)s=f('step')
 const before=f.snapshot(),weights=f.weights(),starts={},odds={}
 const it=f.stages('deal',(branch,x)=>{
   const name=model.tokens[branch]
   if(!name.startsWith('allocate'))return
   starts[name]=roster.map(key=>read(x,key))
   const cost=read(x,'count')*read(x,'maxHP')+read(x,'bonusHP')+read(x,'gapCost')+read(x,'speedCost')
   assert.equal(cost,s.count*s.maxHP)
   assert.equal(read(x,'budgetHP')*read(x,'budgetCount'),cost)
   return y=>{
     if(read(y,'lost')||!read(y,'clock'))odds[name]=read(y,'lost')?0:1+Math.round(read(y,'winOdds')/10)
   }
 })
 let step
 while(!(step=it.next()).done)assert.deepEqual(f.weights(),weights)
 const plan=step.value,saved=f.snapshot()
 assert.equal(plan.allocationTrials,9)
 assert.equal(Object.keys(odds).length,9)
 assert.equal(plan.cash,s.cash)
 assert.equal(plan.life,s.life)
 assert.equal(plan.rng,s.rng)
 assert.equal(plan.winOdds,s.winOdds)
 for(const [k,group] of model.alternatives.entries()){
   const chosen=plan['allocation'+k]-1
   changes+=Number(chosen!==0)
   const scores=group.map((key,j)=>{
     assert.equal(plan[key+'Odds'],odds[key])
     return odds[key]?101-Math.abs(odds[key]-1-playerTargets[mode])+(j?0:2):0
   })
   assert.equal(chosen,scores.indexOf(Math.max(...scores)))
   f.restore(saved)
   const state=f(model.attacks[k])
   assert.deepEqual(roster.map(key=>state[key]),starts[group[chosen]])
   if(role==='attacker'){
     const edited=f('countTo1')
     assert.equal(edited.count,1)
     assert.equal(edited.maxHP,s.count*s.maxHP)
     for(const key of group)assert.equal(edited[key+'Odds'],plan[key+'Odds'])
   }
 }
 f.restore(before)
 assert.deepEqual(f('deal'),plan)
 if(mode==='Normal')for(const wave of [19,35]){
   before.state[model.keys.indexOf('wave')]=wave
   f.restore(before)
   assert.equal(f('deal').allocationTrials,0)
 }
}
assert.ok(changes>0)
console.log('Allocation cost, branch replay, selection, editing and private state passed')
