import './lane-weights.js'
import './lane.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
let seed=483
const rand=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n)
const spawn=()=>[rand(200)-75,rand(30),rand(50)-22,rand(80)-40,rand(6)-2,rand(6)-2,rand(7)+2,rand(12),
 rand(300)-45,-rand(50)-10,rand(50)-25,rand(60)-30,rand(6)-2,rand(6)-3,rand(7)+2,rand(10),
 rand(25)-9,rand(23)-11,rand(14)-11,rand(40)-20]
const pool=Array.from({length:32},spawn)
const L=Lane
// Certify an endless cycle only when its choices cannot change with time.
// For a repeated board, each legal score before ReLU is affine in round.
// The winning logit beats the positive hold threshold. Identical choices
// at both ends imply identical choices between them, including tie order.
// On these bounded inputs 1e7 exceeds all crossings of integer slopes.
function cyclic(c,u,v,d){
 const g=L.start(c,L.grants(c,d)),seen=new Set()
 while(g.status===4&&g.round<=33){
   const key=JSON.stringify(g.players.map(p=>[p.cash,p.core.hp,p.units.map(a=>[a.index,a.hp])]))
   if(seen.has(key))return true
   seen.add(key)
   const plans=[L.plan(g,0,u),L.plan(g,1,v)]
   const future={...g,round:1e7}
   if([u,v].some((w,i)=>L.plan(future,i,w).orders.join()!==plans[i].orders.join()))seen.clear()
   L.commit(g,plans)
   while(!g.status)L.tick(g)
 }
 return false
}
function match(c,u,v,d,log){
 const g=L.start(c,L.grants(c,d))

 while(g.status===4&&g.round<=32){
   const plans=[L.plan(g,0,u),L.plan(g,1,v)]
   log?.(plans)
   L.commit(g,plans)
   while(!g.status){
     L.tick(g)
     assert.ok(g.tick<10000)
   }
   // Exact repeated decision inputs, including time-sensitive logits,
   // are not assumed to repeat when a policy uses the round number.
 }
 return [g.status,Math.min(32,g.round)]
}
function evaluate(c,pairs,d,log){
 const counts=[0,0,0,0,0]
 let rounds=0,cycles=0
 for(const [u,v] of pairs){
   const [status,r]=match(c,u,v,d,log)
   if(status===4&&log&&cyclic(c,u,v,d))cycles++
   counts[status]++
   rounds+=r
 }
 return {loss:counts[1],win:counts[2],draw:counts[3],open:counts[4],cycles,rounds:+(rounds/pairs.length).toFixed(2)}
}
const pairsOf=group=>group.flatMap((u,i)=>group.filter(v=>v!==u).map(v=>[u,v]))
const sample=pairsOf(pool.slice(0,9))
function search(){
 const options=[]
 for(let i=0;i<80;i++){
   const c={X:20+rand(13),Y:5+rand(7),Z:10+rand(16),A:18+rand(50),B:7+rand(14),C:6+rand(12),D:2+rand(6),E:1+rand(3),F:2+rand(5),G:1+rand(3)}
   const zero=evaluate(c,sample,0)
   const small=evaluate(c,sample,2)
   const medium=evaluate(c,sample,6)
   const cost=zero.open*2+zero.draw+Math.abs(zero.rounds-7)*2+Math.abs(small.loss-44)+Math.abs(medium.loss-57)
   options.push({c,zero,small,medium,cost})
 }
 console.log(options.sort((a,b)=>a.cost-b.cost).slice(0,3))
}
if(process.argv.includes('search')){search();process.exit()}
const c={X:34,Y:8,Z:10,A:43,B:14,C:17,D:5,E:2,F:5,G:3}
function evolve(w){
 const fitness=a=>pool.slice(0,8).reduce((score,b)=>{
   const [status]=match(c,a,b,0)
   return score+(status===2?1:status===1?-1:0)
 },0)
 let score=fitness(w),best=w
 for(let n=0;n<5;n++){
   const a=w.map(v=>v+rand(7)-3)
   const f=fitness(a)
   if(f>score){best=a;score=f}
 }
 return best
}
if(process.argv.includes('refine')){
 const options=[]
 for(let n=0;n<160;n++){
  const cfg={X:26+rand(9),Y:7+rand(5),Z:10+rand(10),A:24+rand(35),B:8+rand(17),C:8+rand(10),D:2+rand(6),E:1+rand(3),F:2+rand(5),G:1+rand(3)}
  const g=L.start(cfg,[cfg.X,cfg.X])
  const groups=[[],[],[]]
  for(const w of pool.slice(0,20)){
   const d=L.plan(g,0,w)
   groups[d.queue===0?0:d.own?1:2].push(w)
  }
  if(groups.some(s=>s.length<2))continue
  const pairs=groups.flatMap(s=>s.slice(0,3))
  const t=[0,1,3,6].map(d=>evaluate(cfg,pairsOf(pairs),d))
  const rates=groups.map(s=>evaluate(cfg,s.slice(0,3).flatMap(a=>pairs.map(b=>[a,b])),0).win/(Math.min(s.length,3)*pairs.length))
  const cost=rates.reduce((a,b)=>a+Math.abs(.45-b)*60,0)+t.reduce((a,b,i)=>a+b.open*.5+Math.abs(b.loss/pairsOf(pairs).length-[.5,.55,.65,.8][i])*40+Math.max(0,4-b.rounds)*2,0)
  options.push({cfg,cost,rates,t:t.map(r=>[r.loss,r.open,r.rounds])})
 }
 for(const a of options.sort((a,b)=>a.cost-b.cost).slice(0,4))console.log(JSON.stringify(a))
}
if(process.argv.includes('refine'))process.exit()
const population=pool.map(evolve),train=pairsOf(population)
const percent=(r,k,n)=>100*r[k]/n
const rows=[]
for(let q=0;q<=80;q++){
 const d=q/4,t=evaluate(c,train,d)
 const loss=percent(t,'loss',train.length),win=percent(t,'win',train.length)
 // Keep only offsets improving both sides of the calibration curve.
 if(!q||loss>rows.at(-1).loss&&win<=rows.at(-1).win)rows.push({d,loss,win})
 if(t.loss===train.length)break
}
const error=(r,i)=>(r.loss-50-i)**2+(r.win-50+i)**2
const offsets=Array.from({length:101},(_,k)=>{
 if(k===50)return 0
 const i=Math.abs(k-50)
 return Math.sign(k-50)*rows.reduce((a,b)=>error(a,i)<=error(b,i)?a:b).d
})
// Choose the browser policy from training only, requiring both purchases.
const rating=population.map(w=>evaluate(c,population.map(v=>[w,v]),0).win)
const rival=population.filter(w=>{
 const d=L.plan(L.start(c,[c.X,c.X]),0,w)
 return d.queue&&d.own
}).sort((a,b)=>Math.abs(rating[population.indexOf(a)]-16)-Math.abs(rating[population.indexOf(b)]-16))[0]
assert.ok(rival)
const config={c,offsets,rival}
console.log(config)
const hold=Array.from({length:32},()=>spawn()).map(evolve)
const test=pairsOf(hold)
const stats=[0,1].map(()=>({sites:new Set(),mobs:0,towers:0,saved:0}))
function log(ds){
 ds.forEach((d,i)=>{
  const s=stats[i]
  s.mobs+=d.queue
  if(!d.orders.length)s.saved++
  for(const k of d.orders)if(k>=0){s.sites.add(k);s.towers++}
 })
}
for(const w of hold)assert.ok([3,4].includes(match(c,w,w,0)[0]))
const checks=new Map()
for(const d of new Set(offsets))checks.set(d,evaluate(c,test,d,log))
const curve=offsets.map((offset,i)=>{
 const result=checks.get(offset),mirror=checks.get(-offset)
 assert.equal(result.win,mirror.loss)
 assert.equal(result.open,mirror.open)
 return {slider:i,offset,...result,rate:+percent(result,'loss',test.length).toFixed(2)}
})
const mae=curve.reduce((s,r)=>s+Math.abs(r.rate-r.slider),0)/101
const max=Math.max(...curve.map(r=>Math.abs(r.rate-r.slider)))
const reversals=curve.filter((r,i)=>i&&curve[i-1].rate>r.rate).map(r=>r.slider)
const browser=offsets.map((offset,slider)=>({slider,offset}))
const fixed=new Map()
for(const d of checks.keys())fixed.set(d,evaluate(c,hold.map(w=>[w,rival]),d))
for(const row of browser)Object.assign(row,fixed.get(row.offset))
const report={config,browser,starts:test.length,mae,max,reversals,stats:stats.map(s=>({...s,sites:[...s.sites]})),curve}
console.log({mae,max,reversals,stats,distinct:checks.size})
console.table(curve.filter(r=>r.slider%10===0||r.slider%25===0))
writeFileSync('lane-report.json',JSON.stringify(report,null,2)+'\n')
writeFileSync('lane-config.js','globalThis.laneConfig='+JSON.stringify(config)+'\n')
