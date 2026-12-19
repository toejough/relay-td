// Lab-only order fixtures. All purchases, grants and combat run in the
// same model as the browser. Pair IDs are indices into Lane.sites[0].
import {setup,plan,wave} from './running-lab.mjs'
import './running-config.js'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const {c:base,rival,offsets}=runningConfig
const sites=Lane.sites[0].map((_,i)=>i)
const pairs=sites.flatMap(a=>sites.filter(b=>a<b).map(b=>[a,b]))
const policy=w=>(g,i)=>plan(g,i,w)
const browser=policy(rival)
function script(order=[],pivot=Infinity,mode='replace'){
 return (g,i)=>{
   const d=Lane.draft(g,i)
   if(g.round<pivot){
     if(mode!=='bank'||g.round===1)for(const site of order)Lane.buy(g,d,site)
     if(mode==='expand')for(const site of sites)Lane.buy(g,d,site)
   }
   if(g.round>=pivot||mode==='mixed'||(mode==='burst'&&g.round%2===0))
     while(Lane.buy(g,d,-1)){}
   return d
 }
}
const rush=script([],1),burst=script([],Infinity,'burst')
function play(c,u,v=rush,{d=0,mirror=false,limit=32,trace=false}={}){
 const g=setup(c,mirror?-d:d),side=+mirror
 const us=g.players[side],them=g.players[1-side],log=[]
 let first=0,total=0,built=0
 for(let r=1;r<=limit;r++){
   const a=u(g,side),b=v(g,1-side)
   built+=a.orders.length-a.queue
   total+=a.queue
   wave(g,mirror?[b,a]:[a,b])
   if(!first&&us.core.hp<c.A)first=r
   if(trace)log.push([a.orders,b.orders,us.core.hp,them.core.hp,a.cash,us.units.filter(t=>t.stationary).map(t=>[t.index,t.hp])])
   if(g.status!==4||r===limit){
     const result=g.status===4?'open':g.status===3?'draw':g.status===side+1?'loss':'win'
     return {result,r,first,hp:us.core.hp,foe:them.core.hp,cash:a.cash,built,total,
       armor:us.units.reduce((n,t)=>n+t.stationary*t.hp,0),log}
   }
 }
}
function both(c,u,v=rush,opts={}){
 const a=play(c,u,v,opts)
 assert.deepEqual(play(c,u,v,{...opts,mirror:true}),a)
 return a
}
const tally=games=>{
 const out={win:0,loss:0,draw:0,open:0}
 for(const a of games)out[a.result]++
 return out
}
function audit(c){
 const data=[]
 for(const [a,b] of pairs)for(const order of [[a,b],[b,a]]){
   const row={order}
   for(const mode of ['replace','expand','bank','mixed'])row[mode]=both(c,script(order,Infinity,mode))
   row.pivots=[2,3,4,5,6,8,12].map(t=>both(c,script(order,t)))
   row.vBurst=both(c,script(order,3),burst)
   data.push(row)
 }
 const summary={}
 for(const key of ['replace','expand','bank','mixed','vBurst']){
   const matches=data.map(r=>r[key])
   summary[key]={...tally(matches),untouched:matches.filter(m=>!m.first).length}
 }
 for(const [i,t] of [2,3,4,5,6,8,12].entries())summary['pivot'+t]=tally(data.map(r=>r.pivots[i]))
 const held=data.filter(r=>r.replace.result==='open')
 summary.ordersMatter=pairs.filter((_,i)=>['replace','expand','bank','mixed'].some(k=>data[2*i][k].result!==data[2*i+1][k].result)).length
 summary.holdAndWin=held.filter(r=>r.pivots.some(p=>p.result==='win')).length
 return {summary,data}
}

console.log('rush mirror',both(base,rush,rush))
let seed=82937
const pick=n=>Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
const sample=pairs.filter((_,i)=>i%4===0)
const param=['X','Y','Z','A','B','C','D','E','F','G','power','interval','towerRange','gap']
function candidate(i){
 const c={...base}
 const change=[27+pick(6),7+pick(3),10+pick(4),32+4*pick(7),12+pick(15),15+pick(8),3+pick(6),1+pick(3),3+pick(5),2+pick(3),4+pick(5),1+pick(2),2+pick(3),1+pick(3)]
 for(let j=0;j<(i<300?2:7);j++){
   const k=pick(param.length)
   c[param[k]]=change[k]
 }
 return c
}
function screen(c){
 let holds=0,wins=0,burstKills=0,example
 const attack=play(c,rush,rush)
 if(attack.r===1||attack.result==='open')return
 for(const order of sample){
   const hold=play(c,script(order),rush,{limit:10})
   if(hold.result!=='open')continue
   holds++
   if(hold.cash<c.Y||hold.hp<c.A/3)continue
   const pivot=play(c,script(order,4))
   if(pivot.result==='win'){
     wins++
     example=order
     if(play(c,script(order,4),burst).result==='loss')burstKills++
   }
 }
 if(!wins||holds===sample.length)return
 const changes=param.filter(k=>c[k]!==base[k]).length
 const score=Math.abs(holds-8)+Math.max(0,5-wins)*2+changes*2+Math.abs(5-attack.r)+(!burstKills?3:0)
 return {c,holds,wins,burstKills,example,score}
}
function search(){
 const unique=new Set(),results=[]
 function check(c){
   const k=JSON.stringify(c)
   if(unique.has(k))return
   unique.add(k)
   const r=screen(c)
   if(r)results.push(r)
 }
 for(let D=3;D<=10;D++)for(let B=12;B<=28;B+=2)for(let E=1;E<=3;E++)check({...base,D,B,E})
 for(let i=0;i<1800;i++)check(candidate(i))
 results.sort((a,b)=>a.score-b.score)
 console.log(unique.size,results.length)
 for(const r of results.slice(0,7))console.log(Object.fromEntries(Object.entries(r.c).filter(([k,v])=>base[k]!==v)),r.holds,r.wins,r.burstKills,r.example)
 return results
}
const results=search()
// Same parameterization as running-sweep, independent training seeds.
const spawn=()=>[pick(200)-75,pick(30),pick(50)-22,pick(80)-40,pick(6)-2,pick(6)-2,pick(7)+2,pick(12),
 pick(300)-45,-pick(50)-10,pick(50)-25,pick(60)-30,pick(6)-2,pick(6)-3,pick(7)+2,pick(10),
 pick(25)-9,pick(23)-11,pick(14)-11,pick(40)-20]
const value={win:1,loss:-1,draw:0,open:0}
function group(c,id,n){
 seed=id
 const spar=Array.from({length:6},()=>policy(spawn()))
 const score=w=>spar.reduce((s,b)=>s+value[play(c,policy(w),b,{limit:20}).result],0)
 return Array.from({length:n},()=>{
   const w=spawn()
   let best=w,top=score(w)
   for(let i=0;i<4;i++){
     const a=w.map(v=>v+pick(9)-4),s=score(a)
     if(s>top){top=s;best=a}
   }
   return policy(best)
 })
}
// Only for learned policies. The pre-activation ranks are affine in round.
// At the same decision state the same winning score at both ends implies
// the same winner throughout. Integer slopes and bounded observed states
// put every crossing before 1e7. Store ordered tower state for target ties.
function cycle(c,u,v){
 const g=setup(c),seen=new Map()
 let launched=0
 for(let r=1;r<=33;r++){
   const key=JSON.stringify(g.players.map(p=>[p.cash,p.core.hp,p.units.map(a=>[a.index,a.hp])]))
   if(seen.has(key))return launched>seen.get(key)
   seen.set(key,launched)
   const orders=[u(g,0),v(g,1)]
   if([u,v].some((w,i)=>w({...g,round:1e7},i).orders.join()!==orders[i].orders.join()))seen.clear()
   launched+=orders[0].queue+orders[1].queue
   wave(g,orders)
 }
 return false
}
function league(c,bots,extended=false){
 const games=[],against=[]
 let activeCycles=0,open128=0
 for(const [i,b] of bots.entries()){
   against.push(both(c,b,rush))
   for(const a of bots.slice(0,i)){
     const m=both(c,a,b)
     games.push(m)
     if(extended&&m.result==='open'){
       if(cycle(c,a,b))activeCycles++
       if(both(c,a,b,{limit:128}).result==='open')open128++
     }
   }
 }
 const summary={matches:games.length,...tally(games),avg:games.reduce((s,r)=>s+r.r,0)/games.length,
   first:games.filter(r=>r.r===1).length,against:tally(against)}
 if(extended)Object.assign(summary,{activeCycles,open128})
 if(extended)summary.vBurst=tally(bots.map(b=>both(c,b,burst)))
 return summary
}
const ranking=results.filter((r,i)=>i<36||i%5===0).map(r=>{
 const l=league(r.c,group(r.c,89223,10))
 return {...r,l,rank:r.score*.45+l.open*3+l.first+l.draw*.25+Math.abs(l.avg-6)}
}).sort((a,b)=>a.rank-b.rank)
for(const r of ranking.slice(0,7))console.log('rank',JSON.stringify(Object.fromEntries(Object.entries(r.c).filter(([k,v])=>base[k]!==v))),r.holds,r.wins,r.l.open,r.l.draw,r.l.avg.toFixed(1),r.l.against.win)

function cliff(c,order){
 return [-1,-.5,-.25,0,.25,.5,1].map(d=>{
   const counts={}
   for(const [key,u] of Object.entries({browser,hold:script(order),pivot:script(order,4),rush})){
     const {result,r}=both(c,u,rush,{d})
     counts[key]=[result,r]
   }
   return {d,...counts}
 })
}
function detail(c){
 const {summary,data}=audit(c)
 const rows=data.filter((_,i)=>i%2===0)
 const best=rows.find(r=>r.replace.result==='open'&&r.pivots[2].result==='win'&&r.vBurst.result==='loss')||
   rows.find(r=>r.replace.result==='open'&&r.pivots[2].result==='win')||rows[0]
 const order=best.order,opts={trace:true,limit:8}
 return {c,summary,order,cliff:cliff(c,order),examples:{
    browser:both(c,browser,rush,opts),hold:both(c,script(order),rush,opts),
    counter:both(c,script(order,4),rush,opts),burst:both(c,script(order,4),burst,opts)
 },rows:rows.map(r=>[r.order,r.replace.result,r.replace.first,r.replace.r,r.replace.hp,r.replace.armor,r.replace.cash,r.pivots[2].result])}
}
function validate(c){
 const bots=group(c,32451,16)
 const score=w=>[rush,burst,...bots.slice(0,4)].reduce((s,b)=>s+value[play(c,policy(w),b).result],0)
 seed=80983
 const weights=Array.from({length:96},(_,i)=>i<48?rival.map(v=>v+pick(25)-12):spawn())
 const best=weights.map(w=>({w,score:score(w)})).sort((a,b)=>b.score-a.score)[0]
 const challenger=policy(best.w)
 const fresh=group(c,86211,20)
 const measure=u=>({rush:both(c,u,rush).result,burst:both(c,u,burst).result,
   fresh:tally(fresh.map(v=>both(c,u,v)))})
 const rushCurve=offsets.map(d=>both(c,rush,browser,{d}).result)
 const singles=sites.map(i=>both(c,script([i],Infinity,'mixed')).result)
 const report=detail(c)
 return {...report,rows:undefined,openingRows:report.rows,rushCurve,singles,league:league(c,fresh,true),browser:measure(browser),challenger:measure(challenger),weights:best.w}
}
const configs=[base,ranking[0].c,ranking[1].c,{...base,B:16,D:4,E:1},{...base,B:22,E:1}]
const reports=configs.map(validate)
writeFileSync('rush-report.json',JSON.stringify(reports,null,2)+'\n')
for(const a of reports)console.log(a.order,a.summary.replace,a.summary.holdAndWin,a.league,a.browser,a.challenger)
// Regression witness for a non-transitive matchup with identical resources.
const witness=configs.at(-1),counter=script([0,6],4)
assert.equal(both(witness,counter,rush).result,'win')
assert.equal(both(witness,burst,counter).result,'win')
assert.equal(both(witness,rush,burst).result,'win')
