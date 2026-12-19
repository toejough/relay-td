// Offline only. Use the shipped combat engine, with legal scripted purchases.
import './running-lab.mjs'
import './running-config.js'
import assert from 'node:assert/strict'
const c={...runningConfig.c,B:22,E:1}
const R=Running
const base=R.recipes(c)
const trials=6,budget=96
// [first escorts, first attackers, second escorts, second attackers]
const scenarios=[
 [[1,4,2,3],[2,3,3,4]],
 [[2,4,1,4],[1,3,4,3]]
].map((waves,k)=>waves.flatMap(w=>Array.from({length:6},(_,i)=>[2*i+k,...w])))
function match(slot,recipe,[site,e1,a1,e2,a2],def){
 const types={...base,[slot]:recipe}
 const g=R.setup(c,0,types)
 const side=slot==='tower'?def:1-def
 let tower
 const arrivals=new Set()
 let sent=0
 for(const [round,[escorts,attackers]] of [[e1,a1],[e2,a2]].entries()){
   const orders=g.players.map(p=>R.draft(g,p.side))
   if(!round)assert(R.buy(g,orders[def],site))
   for(const d of orders){
     const n=d.side===def?escorts:attackers
     for(let i=0;i<n;i++)assert(R.buy(g,d,-1))
   }
   sent+=attackers
   R.commit(g,orders)
   if(!round)tower=g.players[def].units[0]
   while(!g.status){
     assert(g.tick<2000)
     R.tick(g,(a,b)=>{if(a.side!==def&&a.mobile&&b.objective)arrivals.add(a)})
   }
   if(g.status!==4)break
 }
 const dealt=c.A-g.players[1-side].core.hp,taken=c.A-g.players[side].core.hp
 return [dealt,taken,slot==='tower'?+!!tower.hp:arrivals.size/sent,+(dealt+ taken===0)]
}
let matches=0
function evaluate(slot,recipe,k){
 const rows=scenarios[k].map(s=>{
   const left=match(slot,recipe,s,0)
   assert.deepEqual(left,match(slot,recipe,s,1))
   matches+=2
   return left
 })
 const [dealt,taken,survival,stalls]=rows[0].map((_,i)=>rows.reduce((v,r)=>v+r[i],0)/rows.length)
 return {dealt,taken,survival,stalls}
}
function random(seed){
 return n=>{
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   return Math.floor(seed*n/4294967296)
 }
}
function dominates(a,b){
 return a.every((x,i)=>x>=b[i])&&a.some((x,i)=>x>b[i])
}
function compare(a,b){
 for(let i=0;i<a.score.length;i++)if(a.score[i]!==b.score[i])return b.score[i]-a.score[i]
 return 0
}
// Post-search diagnostics only. Keep these separate from the blind comparison.
function probes(slot){
 const changes=slot==='tower'?
   [{hp:22,damage:5,range:5},{hp:22,damage:5,range:3},{hp:22,damage:3,range:5}]:
   [{speed:2},{hp:16,damage:8,range:3,rate:1,speed:2},
    {hp:16,damage:8,range:3,rate:1,speed:1},{hp:12,damage:6}]
 return changes.map(change=>({change,results:[0,1].map(k=>evaluate(slot,{...base[slot],...change},k))}))
}
function experiment(slot){
 const tower=slot==='tower'
 // Higher genes always request more capability. Interval sorted slow to fast.
 const axes={hp:tower?[10,14,18,22,26,30]:[8,12,16,20,24,28],
   damage:tower?[1,2,3,4,5,6]:[2,4,6,7,8,10],
   range:tower?[1,2,3,4,5]:[1,2,3],rate:[6,5,4,3,2,1]}
 if(!tower)axes.speed=[1,2]
 const keys=Object.keys(axes)
 const shipped=keys.map(k=>axes[k].indexOf(base[slot][k]))
 const max=keys.map(k=>axes[k].length-1)
 const build=x=>Object.fromEntries(keys.map((k,i)=>[k,axes[k][x[i]]]))
 const control=[0,1].map(k=>evaluate(slot,base[slot],k))
 const cache=[new Map(),new Map()]
 function assess(x,k){
   const id=x.join()
   if(!cache[k].has(id)){
     const stats=evaluate(slot,{...base[slot],...build(x)},k)
     stats.prevented=control[k].taken-stats.taken
     cache[k].set(id,stats)
   }
   return cache[k].get(id)
 }
 function search(seed,evolve){
   const rand=random(seed),pick=a=>a[rand(a.length)]
   const seen=new Set(),pool=[]
   let front=[]
   while(pool.length<budget){
     let x=max.map(m=>rand(m+1))
     if(evolve&&pool.length>=16&&rand(5)){
       const parent=()=>[pick(front),pick(front),pick(front)].sort(compare)[0].x
       const a=parent(),b=parent()
       x=a.map((v,i)=>rand(3)?v:b[i])
       const j=rand(keys.length)
       x[j]=rand(max[j]+1)
     }
     if(seen.has(x.join()))continue
     seen.add(x.join())
     const {dealt,taken,survival}=assess(x,0)
     const score=tower?[-taken,dealt,survival]:[dealt,-taken,survival]
     const row={x,score,objectives:[...score,...x.map(v=>-v)]}
     pool.push(row)
     if(!front.some(r=>dominates(r.objectives,row.objectives))){
       front=front.filter(r=>!dominates(row.objectives,r.objectives))
       front.push(row)
     }
   }
   // Choose on training data alone. Each cap limits one attribute independently.
   return Object.fromEntries(Object.entries({open:max,limited:shipped,
     short:max.map((m,i)=>keys[i]==='range'?m-2:m)}).map(([name,cap])=>{
     const best=front.filter(r=>r.x.every((v,i)=>v<=cap[i])).sort(compare)[0]
     return [name,best?{recipe:build(best.x),train:assess(best.x,0),test:assess(best.x,1)}:null]
   }))
 }
 const runs=Array.from({length:trials},(_,i)=>{
   const seed=1709+i*997
   return {seed,random:search(seed,false),evolved:search(seed,true)}
 })
 return {axes,baseline:build(shipped),control,maximum:assess(max,1),runs}
}
const tower=experiment('tower'),mob=experiment('mob')
const diagnostics={tower:probes('tower'),mob:probes('mob')}
console.log(JSON.stringify({budget,trials,scenarios,matches,tower,mob,diagnostics},(_,v)=>
 typeof v==='number'?+v.toFixed(5):v,2))
