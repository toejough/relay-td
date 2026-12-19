import {recorder,rivals,redirect} from './duel-replay.mjs'
import {encounter} from './duel-circuits.mjs'
import assert from 'node:assert/strict'
const circuits=[rivals.iris,rivals.echo]
// Match by original physical identity, including when multiple units share a tile.
function permutation(){
 const r=recorder([rivals.iris,null],{layout:[[2,3],[14,7]]})
 function trace(seed,reverse){
  let s=encounter(r.f,seed,reverse)
  const ids=r.f.graph.mobile.filter(i=>s['0hp'+i])
  if(reverse)ids.reverse()
  const history=[]
  for(let t=1;s.clock&&!s.ended&&t<=128;t++){
   const {after}=r.volley(s)
   history.push([0,1].flatMap(p=>ids.map((i,n)=>[p,n,s[p+'pos'+i],s[p+'hp'+i],ids.indexOf(after[p+'shot'+i]-1),after[p+'hp'+i]])))
   s=after
  }
  return history
 }
 for(let seed=1000;seed<1048;seed++){
  const a=trace(seed,false),b=trace(seed,true)
  for(let t=0;t<a.length;t++){
   const j=a[t].findIndex((v,i)=>JSON.stringify(v)!==JSON.stringify(b[t]?.[i]))
   if(j>=0){
    console.log(JSON.stringify({seed,tick:t+1,fields:['seat','identity','position','hp','target','remaining'],normal:a[t],reversed:b[t]}))
    return
   }
  }
 }
}
permutation()
// One matched planning state. Replace no policies or resources, issue ordinary orders.
const {f}=recorder(circuits)
f('reset')
let s=f(f.graph.validation[1])
while(s.round<55&&!s.ended)s=f(s.clock?'tick':['0:auto','1:auto'])
assert(!s.clock&&!s.ended)
const saved=f.snapshot()
for(const send of [false,true]){
 s=f.restore(saved)
 let orders=0,shots=0,deaths=0,ticks=0
 const mobile=f.graph.mobile
 const parked=[0,1].map(p=>mobile.filter(i=>s[p+'hp'+i]&&s[p+'goal'+i]===s[p+'pos'+i]))
 const builders=parked.map((ids,p)=>ids.filter(i=>s[p+'construction'+i]).length)
 if(send)({s,orders}=redirect(f,s))
 while(!s.ended&&s.round<=60&&ticks<1000){
  const fight=s.clock
  s=f(fight?'tick':['0:auto','1:auto'])
  if(fight){
   ticks++
   for(const p of [0,1]){
    deaths+=s[p+'casualties']
    for(const i of [...f.graph.sites.keys(),...f.graph.mobile])if(s[p+'shot'+i])shots++
   }
  }
 }
 console.log({parked:parked.map(x=>x.length),builders,orders,shots,deaths,ticks,round:s.round,ended:s.ended})
}
