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
function shop(f,k,orders){
 f(model.attacks[k])
 for(const token of orders)assert.equal(f(token).paidOrder,1)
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
   assert.deepEqual(basic.scores,reply.scores.slice(0,3))
   for(const pick of [basic,reply])assert.equal(pick.index,pick.scores.indexOf(Math.max(...pick.scores)))
   chosen.add(basic.index)
   if(reply.after)edits++
   for(const [j,score] of reply.scores.entries()){
     const k=j%3
     f.restore(before)
     shop(f,k,defense.orders)
     if(j>=3){
       const proposal=f('counter'+model.formations[k])
       plain.restore({...before,hash:model.hash})
       shop(plain,k,defense.orders)
       edit(plain,proposal)
     }
     assert.equal(7001-launch(f).projection,score)
   }
   f.restore(before)
   shop(f,model.attacks.indexOf(reply.action),defense.orders)
   if(reply.after)f(reply.after)
   if(launch(f).lost)break
 }
}
assert(chosen.size>1&&edits>0)
console.log('Echo commitment, Iris response scores, private trials and editor parity passed')
