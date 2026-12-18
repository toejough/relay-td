import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
import {compile} from './compile.mjs'
import {createHash} from 'node:crypto'
const digest=graph=>createHash('sha256').update(JSON.stringify(graph)).digest('hex')
const reference=compile()
assert.equal(digest(model),digest(reference))
assert.equal(digest(model.duel.reshape(8)),digest(reference.duel.reshape(8)))
function start(attack=true){
 const f=createCell(model)
 f('reset')
 if(attack)f('assault')
 f('cores'); f('Normal');f('seed32')
 if(attack)f(model.attacks[1])
 return f
}
function plan(f){
 const it=f.plan()
 let step
 do step=it.next();while(!step.done)
 return step.value
}
function check(s){
 assert(s.cash>=0&&s.cash<=s.dCap&&s.aStock<=s.aCap&&s.aSpend<=s.aStock)
 assert.equal(s.aPoints,s.maxHP*s.count+s.bonusHP+s.speedCost+s.gapCost)
}
function finish(f){
 let s=f('launch')
 for(const token of ['dGenerator','aGenerator','aBattery','dBattery','moreEnergy','lessEnergy']){
   const before=s
   s=f(token)
   for(const key of ['aStock','aRate','dRate','cash','aSpend','aCap','dCap'])assert.equal(s[key],before[key])
 }
 for(let i=0;s.clock&&!s.lost&&i<150;i++)s=f('step')
 assert(s.pending&&!s.lost)
 return s
}
const f=start(),first=plan(f)
const startSnapshot=f.snapshot()
let s=f('aGenerator')
assert.equal(s.aRate,50)
assert.equal(s.aStock,100-model.core.generator)
assert.equal(s.aPublic,100)
assert.equal(f('aBattery').aCap,120)
for(let j=0;j<15;j++)s=f('lessEnergy')
assert.equal(s.aSpend,20)
assert.deepEqual(plan(f),first)
check(s)
f(model.editor.count[0])
s=f('moreEnergy')
assert.equal(s.count,1)
check(s)
for(const action of model.attacks)check(f(action))
assert.equal(f('Basic9').cash,50)
s=f('dGenerator')
assert.equal(s.cash,0)
assert.equal(s.dRate,50)
assert.equal(f('dGenerator').dRate,50)
assert.equal(f('launch').aStock,20)
f.restore(startSnapshot)
s=f('aBattery')
assert.equal(s.aCap,200)
assert.equal(s.aStock,70)
f('dBattery')
f('Basic9')
s=finish(f)
assert.equal(s.aStock,70)
assert.equal(s.cash,60)
assert.equal(s.dCap,200)
assert.equal(s.dBuilt+s.aBuilt,0)
f('deal')
f(model.attacks[1])
s=f('aGenerator')
assert.equal(s.aRate,40) // 40 reserved for deployment
s=f('lessEnergy')
assert.equal(s.aSpend,30)
assert.equal(s.canLower,0) // This roster needs 13 HP and 8 timing points.
assert.equal(f('lessEnergy').aSpend,30)
f(model.editor.count[0])
f('lessEnergy')
assert.equal(f('aGenerator').aRate,50)
const d=start(false)
const locked=d.state()
check(locked)
assert.equal(locked.aPublic,100)
d('dGenerator')
d('Basic9')
assert.equal(d.state().aPoints,locked.aPoints)
assert.equal(d.state().formation,locked.formation)
s=finish(d)
assert.equal(s.cash,50)
assert.equal(s.aPublic,locked.aStock-locked.aSpend+locked.aRate)
assert.equal(s.dBuilt,0)
check(d('deal'))
// Full batteries discard overflow. No ordinary kill reward.
const capped=start()
capped('lessEnergy'); capped('lessEnergy')
const snap=capped.snapshot()
for(const [key,value] of Object.entries({cash:115,aStock:120})){
 snap.state[model.keys.indexOf(key)]=value
}
capped.restore(snap)
s=finish(capped)
assert.equal(s.cash,120)
assert.equal(s.aStock,120)
console.log('Shared energy, caps, investments, reservation, roster costs and planning privacy passed')
