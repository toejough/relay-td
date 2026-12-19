// Offline adapter. Give each planner and purchase commit its own recipe table.
// Both sides share the world and use the published tick without modification.
import './running-lab.mjs'
import './running-config.js'
import assert from 'node:assert/strict'
const R=Running
export const config={...runningConfig.c,B:22,E:1}
export const base=R.recipes(config)
export function arena(rosters){
 const views=rosters.map(types=>R.setup(config,0,types))
 const g=views[0]
 function orders(w){
   return views.map(({types,features},side)=>R.plan({...g,types,features},side,w))
 }
 function commit(drafts){
   const teams=views.map(({types},side)=>{
     const part={...g,types,players:[g.players[side]]}
     R.commit(part,drafts)
     return part
   })
   g.actors=teams.flatMap(t=>t.actors)
   g.status=teams[0].status
   g.tick=teams[0].tick
 }
 return {g,orders,commit}
}
export function parity(w){
 const a=arena([base,structuredClone(base)]),b=R.setup(config)
 for(let i=0;i<32&&b.status===4;i++){
   const d=a.orders(w),ref=[0,1].map(side=>R.plan(b,side,w))
   assert.deepEqual(d,ref)
   a.commit(d)
   R.commit(b,ref)
   assert.deepEqual(a.g,b)
   while(!b.status){
     assert(b.tick<2000)
     R.tick(a.g)
     R.tick(b)
     assert.deepEqual(a.g,b)
   }
 }
}
