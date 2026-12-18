import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
import {compileFrontier as offline} from './frontier-network.mjs'
const g=globalThis.compileFrontier()
assert.deepEqual(JSON.stringify(g),JSON.stringify(offline()))
const create=(seed=0)=>{
 const f=createCell(g)
 f(g.starts[seed])
 return f
}
function patch(f,fields){
 const snapshot=f.snapshot()
 for(const [key,value] of Object.entries(fields)){
   const j=f.graph.keys.indexOf(key)
   assert(j>=0,key)
   snapshot.state[j]=value
 }
 f.restore(snapshot)
 return f('sense')
}
const tile=(x,y)=>y*g.width+x
{
 const f=create(),s=f.state()
 assert.equal(s['0hp0'],18)
 assert.equal(s['0energy'],24)
 assert.equal(s.contact0,0)
 assert.equal(s.move0,0)
 for(const n of g.tiles){
   const d=Math.hypot(n%g.width-1,Math.floor(n/g.width)-4)
   assert.equal(s['move'+n],d<=2?Math.ceil(d):0)
 }
 const m=f('to'+tile(3,4))
 assert.equal(m.available,22)
 assert.equal(m['0x0'],1)
 assert.equal(f('to'+tile(9,5)).available,22)
 assert.equal(f('cancel').available,24)
 f('to'+tile(3,4))
 assert.equal(f('resolve')['0x0'],3)
 f('lessdrive');f('moremining')
 const planned=f('build')
 assert.equal(planned.available,planned['0energy']-planned.price)
 f('lessmining')
 const result=f('resolve')
 assert.equal(result['0x1'],3)
 assert.equal(result['0y1'],4)
 assert.equal(result['0drive1'],0)
 assert.equal(result['0mining1'],1)
 assert.equal(f('choose1').canBuild,0)
 assert.equal(f('to'+tile(4,4))['0cost1'],0)
}
{
 const f=create()
 patch(f,{'0energy':1,'0production0':0})
 assert.equal(f('build')['0make0'],0)
 assert.equal(f('to'+tile(3,4))['0cost0'],0)
 patch(f,{'0energy':30})
 assert.equal(f('build')['0make0'],0)
 assert.equal(f('lessdrive').canBuild,1)
 assert.equal(f('build')['0make0'],1)
 assert.equal(f('cancel')['0make0'],0)
 f('moredrive')
 for(let i=0;i<6;i++)f('moregun')
 assert.equal(f.state().free,0)
 assert.equal(f('moremining').draftmining,0)
}
{
 // Selection, order changes and observations cannot reveal or change a plan.
 const f=create(5),h=create(5)
 f('build');f('moregun');f('cancel')
 const a=f('resolve'),b=h('resolve')
 for(const k of g.keys)if(k.startsWith('1'))assert.equal(a[k],b[k],k)
 const observed=patch(f,{'1x0':6,'1y0':4})
 assert.equal(observed.contact0,0)
 assert.equal(patch(f,{'1x0':7}).contact0,1)
 const hidden=patch(f,{'1x0':6})
 assert.deepEqual([hidden.enemyHP0,hidden.ex0,hidden.ey0],[0,0,0])
}
{
 const f=create()
 patch(f,{'0x0':3,'0y0':2,'0mining0':1,'0hp1':10,'0x1':3,'0y1':2,'0mining1':1})
 assert.equal(f('resolve')['0harvest'],4)
}
{
 // Simultaneous kills, no privileged founder, no posthumous actions.
 const duel={'0x0':5,'1x0':5,'0hp0':1,'1hp0':1,'1energy':0}
 const f=create()
 patch(f,duel)
 const s=f('resolve')
 assert.deepEqual([s.ended,s.draw],[1,1])
 assert.equal(f('auto').round,s.round)
 const h=create()
 patch(h,{...duel,'0hp1':6})
 const alive=h('resolve')
 assert.deepEqual([alive.win,alive['0count'],alive['0hp0']],[1,1,0])
}
{
 const f=create(3),tape=[]
 for(let i=0;i<16&&!f.state().ended;i++){
   const snap=f.snapshot(),previous=f.state()
   const s=f('auto')
   tape.push([snap,s])
   for(const p of [0,1])assert(s[p+'spent']<=previous[p+'energy'])
 }
 assert(f.graph.slots.length>4)
 const h=create()
 for(const [snap,expected] of tape){
   h.restore(snap)
   assert.deepEqual(h('auto'),expected)
 }
}
console.log('Frontier budgets, fog, movement, local fabrication, combat, mining and replay passed')
