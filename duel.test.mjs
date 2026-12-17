import assert from 'node:assert/strict'
import {compile} from './compile.mjs'
import './weights.js'
import './cell.js'

const offered=compile(undefined,true,{irisReply:true})
const custom=compile(undefined,true,{irisReply:true,custom:true})
function start(graph,mode){
 const f=createCell(graph)
 for(const token of ['reset','assault',mode,'seed32'])f(token)
 return f
}
function plan(f){
 const before=f.snapshot()
 const it=f.plan()
 let step
 do step=it.next();while(!step.done)
 assert.deepEqual(f.snapshot(),before)
 return step.value
}
function launch(f){
 let s=f('launch')
 for(let i=0;i<150&&s.clock&&!s.lost;i++)s=f('step')
 assert(s.lost||s.pending)
 return s
}
function roster(s){
 return Array.from({length:s.count},(_,i)=>[s['unitHP'+i],s['sprint'+i],s['arrival'+i]])
}
// Check that every extra proposal can be built through the real attack editor.
function edit(f,proposal){
 const e=model.editor
 f(e.count[0])
 let s=f(e.count[proposal.count-1])
 for(let i=1;i<proposal.count;i++)s=f(e.delay[(i-1)*5+proposal['delay'+i]-1])
 for(let i=0;i<proposal.count;i++)if(s['sprint'+i]!==proposal['sprint'+i])s=f(e.speed[i])
 if(proposal.focusUnit)f(e.focus[proposal.focusUnit-1])
 s=f(e.share[proposal.shareHP])
 assert.deepEqual(roster(s),roster(proposal))
}
const chosen=new Set()
let edits=0
for(const mode of model.modes){
 const f=start(custom,mode)
 for(let wave=1;wave<=4;wave++){
   if(wave>1)f('deal')
   const before=f.snapshot()
   const {reply,...defense}=plan(f)
   const plain=createCell(model)
   const cards=createCell(offered)
   // The lab adds tokens only. Reuse the same public state vector here.
   for(const [cell,graph] of [[plain,model],[cards,offered]]){
     assert.deepEqual(graph.keys,custom.keys)
     cell.restore({...before,hash:graph.hash})
   }
   const {reply:basic,...first}=plan(cards)
   assert.deepEqual(plan(plain),defense)
   assert.deepEqual(first,defense)
   // A different secret attack must leave Echo's proposals and all
   // simulation scores unchanged. Autoplay must be equally blind.
   const decide=createDefender(model,'echo')
   const baseline=decide(plain.state())
   for(const action of model.attacks){
     plain.restore({...before,hash:model.hash})
     plain(action)
     assert.deepEqual(plan(plain),defense)
     plain(model.editor.count[0])
     assert.equal(decide(plain.state()),baseline)
     assert.deepEqual(plan(plain),defense)
   }
   // Neither stream selection nor the director's hidden choices can
   // influence the defensive hypotheses.
   const secret=plain.snapshot()
   for(const key of ['rng','allocation0','allocation1','allocation2','finalist0','finalist1','finalist2']){
     const i=model.keys.indexOf(key)
     assert(i>=0)
     secret.state[i]=key==='rng'?987:secret.state[i]===2?1:2
   }
   plain.restore(secret)
   assert.deepEqual(plan(plain),defense)
   assert.deepEqual(basic.scores,reply.scores.slice(0,3))
   for(const pick of [basic,reply])assert.equal(pick.index,pick.scores.indexOf(Math.max(...pick.scores)))
   chosen.add(basic.index)
   if(reply.after)edits++
   for(const [j,score] of reply.scores.entries()){
     const k=j%3
     f.restore(before)
     f(model.attacks[k])
     if(j>=3){
       const proposal=f('counter'+model.formations[k])
       plain.restore({...before,hash:model.hash})
       plain(model.attacks[k])
       edit(plain,proposal)
     }
     assert.equal(7001-launch(f).projection,score)
   }
   // Commit purchases only after the attack is locked.
   // Rebuild the chosen attack on the untouched board first.
   f.restore(before)
   f(reply.action)
   if(reply.after)f(reply.after)
   const locked=roster(f.state())
   for(const order of defense.orders)assert.equal(f(order).paidOrder,1)
   assert.deepEqual(roster(f.state()),locked)
   const lockedBoard=f.state()
   const result=launch(f)
   assert.equal(result.lastFormation,lockedBoard.formation)
   assert.equal(result.lastCount,lockedBoard.count)
   assert.equal(result.lastCash,lockedBoard.cash)
   if(result.lost)break
 }
}
assert(chosen.size>1&&edits>0)
console.log('Echo commitment, Iris response scores, private trials and editor parity passed')
