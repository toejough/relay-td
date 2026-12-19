import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileDuel} from './duel-network.mjs'
import {duel} from './duel-circuits.mjs'

const layout=[[2,3],[14,7]]
const off=[0,0,0]
const node=(...edges)=>({bias:12,output:1,edges:[...edges,off,off,off].slice(0,3)})
// Two identical shooters, only the second has Memory. Opposite distance
// preferences from the same genome, switched by local equipment.
const split=[node([0,1,5],[0,-1,-5]),node(),node()]
function testVolley(brain,{swap=false,logic=0,radio=0,mute=false,far=4}={}){
 const g=compileDuel({layout,circuits:[brain,null],mute:[mute,false]})
 const f=createCell(g)
 f('reset')
 const snap=f.snapshot()
 const set=(k,v)=>{const i=g.keys.indexOf(k);assert(i>=0,k);snap.state[i]=v}
 set('clock',1)
 const [a,b]=g.mobile
 for(const p of [0,1])for(const i of [a,b]){
   const pos=p?((i===a)!==swap?2:far):1
   const attrs={hp:6,maxHP:6,drive:1,gun:p?0:3,logic:p?0:logic,radio:p?0:radio,memory:+(i===b),pos}
   for(const k of [...g.traits,'hp','maxHP','pos','goal'])set(p+k+i,attrs[k]??0)
 }
 f.restore(snap)
 const before=f('sense'),checkpoint=f.snapshot()
 const after=f('tick')
 f.restore(checkpoint)
 assert.deepEqual(f('tick'),after)
 return [a,b].map(i=>before['1pos'+(after['0shot'+i]-1)])
}
for(const swap of [false,true]){
 assert.deepEqual(testVolley(split,{swap}),[2,4])
 assert.deepEqual(testVolley(split,{swap,far:5}),[2,2])
 const relay=[node([0,-1,0]),node([3,-3,0]),node()]
 assert.deepEqual(testVolley(relay,{swap,logic:2,radio:1}),[2,4])
 assert.deepEqual(testVolley(relay,{swap,logic:2,radio:1,mute:true}),[2,2])
 // A second node can invert the first through a learned edge.
 const chain=[node([0,1,0]),{...node([10,2,0]),output:-1},node()]
 assert.deepEqual(testVolley(chain,{swap}),[4,4])
 assert.deepEqual(testVolley(chain,{swap,logic:1}),[2,2])
}
for(const edge of [[10,1,0],[0,5,0],[1,1,10],[-1,1,0]]){
 assert.throws(()=>testVolley([node(edge),node(),node()]),/Invalid local connection/)
}
const {rivals,validation,hash}=JSON.parse(readFileSync(new URL('./duel-circuits.json',import.meta.url)))
const g=compileDuel({layout,circuits:[rivals.iris,rivals.echo]})
assert.equal(g.hash,hash)
assert.deepEqual(g.reshape(8).kernels.filter(k=>k.name.startsWith('local/')),g.kernels.filter(k=>k.name.startsWith('local/')))
const seeds=Array.from({length:48},(_,i)=>1000+i)
for(const reversed of [false,true]){
 const result=duel(rivals.iris,rivals.echo,seeds,reversed)
 assert.deepEqual(result,validation[0][reversed?'reversed':'normal'])
}
console.log('Local wiring, bounds, contact, relay, replay, expansion and saved duel passed')
