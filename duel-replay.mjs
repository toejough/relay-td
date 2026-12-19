// Offline recorder. All decisions, including interventions, run through createCell.
// Probes are addresses into a single inference, read before the scratch buffer is reused.
import './cell.js'
import {encounter} from './duel-circuits.mjs'
import {compileDuel} from './duel-network.mjs'
import {routes} from './board.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export const {rivals}=JSON.parse(readFileSync(new URL('./duel-circuits.json',import.meta.url)))
export function recorder(circuits,options={}){
 let activations
 const root=compileDuel({...options,circuits,inspect:true})
 const f=createCell(root,v=>{activations=v})
 function volley(s){
  const g=f.graph,after=f('tick'),v=activations,units=[]
  for(const {p,i,firing,processor,returning,work,contacts} of g.probes){
   const hp=s[p+'hp'+i],pos=s[p+'pos'+i]
   if(!hp||(!pos&&i>=g.sites.length))continue
   const targets=[]
   for(const c of contacts)if(v[c.eligible]){
    targets.push({id:c.j,d:v[c.distance],ally:v[c.commitment],n:c.nodes.map(x=>v[x]),score:v[c.raw],key:v[c.tie],hit:v[c.damage]})
   }
   units.push({p,i,hp,pos,max:s[p+'maxHP'+i],gun:s[p+'gun'+i],logic:s[p+'logic'+i],link:s[p+'linked'+i],
    sight:s[p+'sight'+i],goal:s[p+'goal'+i],delay:s[p+'delay'+i],build:s[p+'construction'+i],
    fire:v[firing],work:v[work],back:v[returning],share:v[processor],targets})
  }
  return {after,units}
 }
 return {f,volley}
}
// Fork with the exact same registers. Only substitute a compiled kernel of
// identical shape for one tick. Restore both weights and state even on error.
export function intervene(r,snapshot,changes){
 const {f}=r,saved=f.snapshot(),g=f.graph
 const original=[]
 try{
  const s=f.restore(snapshot)
  assert.equal(g,f.graph)
  for(const k of changes){
   const id=g.kernels.findIndex(x=>x.name===k.name)
   assert(id>=0)
   const prev=g.kernels[id]
   assert.deepEqual([prev.arity,prev.outputs.length,prev.bank.length],[k.arity,k.outputs.length,k.bank.length])
   original.push([id,prev])
   g.kernels[id]=k
  }
  return r.volley(s)
 }finally{
  for(const [id,k] of original)g.kernels[id]=k
  f.restore(saved)
 }
}
export function cut(circuits,remove){
 const copy=structuredClone(circuits)
 for(const [p,nodes] of copy.entries())for(const [h,node] of nodes.entries())
  for(const [e,edge] of node.edges.entries())if(remove(p,h,e,edge[0]))edge[1]=0
 // Target kernels are shared across layouts and fleet sizes.
 return compileDuel({layout:[[2,3],[14,7]],circuits:copy,inspect:true}).kernels.filter(k=>k.name.startsWith('local/'))
}
export function redirect(f,s){
 let orders=0
 for(const p of [0,1])for(const i of f.graph.mobile){
  if(!s[p+'hp'+i]||s[p+'goal'+i]!==s[p+'pos'+i])continue
  f('pilot'+p+'_'+i)
  s=f('assault'+p)
  orders++
 }
 return {s,orders}
}
export function record(seed=1,limit=60,skirmish=false){
 const circuits=[rivals.iris,rivals.echo],r=recorder(circuits,skirmish?{layout:[[2,3],[14,7]]}:{}),{f}=r
 const cuts=[cut(circuits,(_p,_h,_e,src)=>src===0),cut(circuits,(_p,_h,_e,src)=>src===3)]
 const edge=cut(circuits,(p,h,e)=>p===0&&h===0&&e===2)
 const tape={seed,hash:f.graph.hash,sites:f.graph.sites,route:routes[0],circuits,frames:[]}
 f('reset')
 let s=skirmish?encounter(f,seed):f(f.graph.validation[seed]),tick=0
 let checkpoint
 function run(frames){
  while(!s.ended&&s.round<=limit&&tick<3000){
   if(!s.clock&&skirmish)break
   if(!s.clock&&s.round===55&&!checkpoint)checkpoint=f.snapshot()
   if(!s.clock){s=f(['0:auto','1:auto']);continue}
   const snap=f.snapshot(),{after,units}=r.volley(s)
   const frame={round:s.round,tick:++tick,energy:[s['0energy'],s['1energy']],upkeep:[s['0upkeep'],s['1upkeep']],units}
   if(units.some(u=>u.targets.length)){
    const noLogic={...snap,state:snap.state.map((v,i)=>/^[01]logic[0-9]+$/.test(f.graph.keys[i])?0:v)}
    for(const fork of [...cuts.map(change=>intervene(r,snap,change)),intervene(r,noLogic,[]),intervene(r,snap,edge)]){
     for(const [j,u] of units.entries()){
      const alt=fork.units[j]
      assert.equal(alt.i,u.i)
      assert.equal(alt.p,u.p)
      assert.equal(alt.targets.length,u.targets.length)
      for(const [h,t] of u.targets.entries()){
       const a=alt.targets[h]
       assert.equal(a.id,t.id)
       ;(t.forks??=[]).push([a.score,a.hit,a.n,a.ally])
      }
     }
    }
   }
   frames.push(frame)
   s=after
  }
 }
 run(tape.frames)
 if(checkpoint){
  const fork=redirect(f,f.restore(checkpoint))
  s=fork.s
  tick=0
  tape.orders=fork.orders
  tape.assault=[]
  run(tape.assault)
 }
 return tape
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 let demo
 for(let seed=1000;seed<1048;seed++){
  demo=record(seed,1,true)
  if(demo.frames.some(x=>x.units.some(u=>u.targets.some(t=>t.hit!==t.forks[0][1]))))break
 }
 const tape=[demo,record()]
 writeFileSync(new URL('./duel-recording.js',import.meta.url),'globalThis.duelRecording='+JSON.stringify(tape)+'\n')
 console.log(tape.map(t=>[t.seed,t.frames.length]))
}
