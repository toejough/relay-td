import {setup,plan,wave} from './running-lab.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const stages=['screen','rank','validate','route','deep','finalists','tune','confirm','calibrate']
if(!process.argv[2]){
 for(const stage of stages)execFileSync(process.execPath,[process.argv[1],stage],{stdio:'inherit'})
 process.exit()
}
const cache=join(tmpdir(),'relay-running-lab')
mkdirSync(cache,{recursive:true})
const readFileSync=name=>read(join(cache,name))
const writeFileSync=(name,data)=>write(name==='running-balance.json'?new URL(name,import.meta.url):join(cache,name),data)
let seed=5311
const rand=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n)
const draw=(a,b)=>a+rand(b-a+1)
const spawn=()=>[rand(200)-75,rand(30),rand(50)-22,rand(80)-40,rand(6)-2,rand(6)-2,rand(7)+2,rand(12),
 rand(300)-45,-rand(50)-10,rand(50)-25,rand(60)-30,rand(6)-2,rand(6)-3,rand(7)+2,rand(10),
 rand(25)-9,rand(23)-11,rand(14)-11,rand(40)-20]
const pool=n=>Array.from({length:n},spawn)
const config=()=>{
 const mobRange=draw(1,3)
 return {X:draw(26,38),Y:draw(6,10),Z:draw(8,16),A:draw(24,68),B:draw(6,22),C:draw(10,24),
 D:draw(2,7),E:draw(1,4),F:draw(2,7),G:draw(1,4),power:draw(2,8),interval:draw(1,4),
 coreRange:draw(Math.max(2,mobRange),4),towerRange:draw(2,4),mobRange,speed:draw(1,2),gap:draw(1,4)}
}
const pairsOf=group=>group.flatMap(u=>group.filter(v=>v!==u).map(v=>[u,v]))
function fixed(g,site){
 const d=Lane.draft(g,0)
 if(site>=0)assert.ok(Lane.buy(g,d,site))
 while(Lane.buy(g,d,-1)){}
 return d
}
function battle(c,[u,v],d=0,limit=32,opening,certify=false){
 const g=setup(c,d),seen=new Set()
 let damaged=0,quiet=0,previous=c.A*2
 for(let i=1;i<=limit;i++){
   const orders=[i===1&&opening!==undefined?fixed(g,opening):plan(g,0,u),plan(g,1,v)]
   if(certify&&opening===undefined){
     const key=JSON.stringify(g.players.map(p=>[p.cash,p.core.hp,p.units.map(a=>[a.index,a.hp])]))
     if(seen.has(key))return {status:4,cycle:1,r:limit,damaged,quiet}
     seen.add(key)
     if([u,v].some((w,k)=>plan({...g,round:1e7},k,w).orders.join()!==orders[k].orders.join()))seen.clear()
   }
   wave(g,orders)
   const hp=g.players[0].core.hp+g.players[1].core.hp
   if(g.status!==4)return {status:g.status,r:i,damaged,quiet}
   if(hp<previous)damaged++
   else quiet++
   previous=hp
 }
 return {status:4,r:limit,damaged,quiet}
}
function league(c,pairs,d=0,limit=32,audit=false){
 const out={loss:0,win:0,tie:0,open:0,cycles:0,first:0,rounds:0,breach:0}
 for(const p of pairs){
   let b=battle(c,p,d,limit)
   if(audit&&b.status===4)b=battle(c,p,d,limit,undefined,true)
   out[['','loss','win','tie','open'][b.status]]++
   out.cycles+=b.cycle||0
   out.first+=+(b.r===1)
   out.rounds+=b.r
   out.breach+=+(b.damaged>0)
 }
 out.rounds=+(out.rounds/pairs.length).toFixed(2)
 return out
}
function openings(c,pairs,limit){
 const sites=Array.from({length:13},(_,i)=>({site:i-1,shots:0,hp:0,enemy:0,win:0,loss:0,open:0}))
 let changed=0,rushFirst=0
 for(const pair of pairs){
   const outcomes=new Set()
   for(const row of sites){
     const g=setup(c)
     wave(g,[fixed(g,row.site),plan(g,1,pair[1])],(a,b,move)=>{
       if(a.side===0&&a.stationary)row.shots++
       if(a.mobile)assert.equal(move,b.kind==='core'?0:c.speed)
     })
     row.hp+=c.A-g.players[0].core.hp
     row.enemy+=c.A-g.players[1].core.hp
     if(row.site<0&&g.status===2)rushFirst++
     const {status}=battle(c,pair,0,limit,row.site)
     row.win+=+(status===2);row.loss+=+(status===1);row.open+=+(status===4)
     if(row.site>=0)outcomes.add(status)
   }
   changed+=+(outcomes.size>1)
 }
 return {sites,changed,rushFirst,n:pairs.length}
}
function screen(){
 const policies=pool(16),pairs=policies.map((w,i)=>[w,policies[(i+7)%16]])
 const results=[]
 for(let i=0;i<320;i++){
   const c=config(),s=league(c,pairs,0,16)
   if(s.open+s.tie>4||s.first>4||s.breach<8)continue
   const o=openings(c,pairs.slice(0,6),16)
   const cost=s.open*10+s.tie*3+s.first*3+Math.abs(s.rounds-7)+
    o.rushFirst*3+Math.abs(o.sites[0].win-3)*2-o.changed*2
   results.push({cost,c,s,change:o.changed,rush:o.sites[0].win})
 }
 results.sort((a,b)=>a.cost-b.cost)
 writeFileSync('running-screen.json',JSON.stringify(results)+'\n')
 console.log(results.length,results.slice(0,2))
}
if(process.argv[2]==='screen')screen()
function trained(c,n,id){
 seed=id
 const spar=pool(6)
 return pool(n).map(w=>{
   const score=a=>spar.reduce((x,b)=>x+[0,-1,1,0,0][battle(c,[a,b],0,20).status],0)
   let best=w,max=score(w)
   for(let j=0;j<4;j++){
     const next=w.map(v=>v+draw(-4,4)),f=score(next)
     if(f>max){max=f;best=next}
   }
   return best
 })
}
function assess(c,n,id){
 const group=trained(c,n,id),pairs=pairsOf(group)
 const s=league(c,pairs,0,32,true)
 assert.equal(s.win,s.loss)
 const o=openings(c,group.map((w,i)=>[w,group[(i+1)%n]]),32)
 const wins=o.sites.slice(1).map(a=>a.win)
 const best=Math.max(...wins),worst=Math.min(...wins)
 const cost=(s.open*8+s.first*3+s.tie*2)/pairs.length+Math.abs(s.rounds-7)/18+
  (o.rushFirst*2+Math.abs(o.sites[0].win-n/2)+Math.max(0,o.sites[0].win-best)*2-o.changed-(best-worst)*.5)/n
 return {c,n,s,o,cost}
}
if(process.argv[2]==='rank'){
 const results=JSON.parse(readFileSync('running-screen.json')).slice(0,26)
   .map(({c})=>assess(c,12,472)).sort((a,b)=>a.cost-b.cost)
 writeFileSync('running-rank.json',JSON.stringify(results)+'\n')
 for(const {c,s,o,cost} of results.slice(0,8))console.log(cost.toFixed(2),c.X,c.A,s.open,s.cycles,s.tie,s.first,s.rounds,o.changed,o.sites.map(r=>r.win).join(','))
}
if(process.argv[2]==='validate'){
 const finalists=JSON.parse(readFileSync('running-rank.json')).slice(0,5)
 const result=finalists.map(({c})=>assess(c,24,9046))
 result.sort((a,b)=>a.s.cycles-b.s.cycles||a.s.open-b.s.open||a.cost-b.cost)
 writeFileSync('running-validate.json',JSON.stringify(result)+'\n')
 for(const {c,s,o,cost} of result)console.log(c.X,c.A,s,o.changed,o.sites.map(r=>r.win).join(','))
}
if(['curve','refit','calibrate'].includes(process.argv[2])){
 const chosen=process.argv[2]==='calibrate'
 const refit=chosen||process.argv[2]==='refit'
 const finalists=JSON.parse(readFileSync(chosen?'running-confirm.json':'running-validate.json'))
 const c=finalists[0].c
 const train=refit?[10462,80534,1739,15052,7659,6805,3764,37301].flatMap(id=>pairsOf(trained(c,16,id))):pairsOf(trained(c,16,10462)),rows=[]
 for(let i=0;i<4*c.X;i++){
   const d=i/4,s=league(c,train,d)
   if(!i||s.loss>rows.at(-1).loss&&s.win<=rows.at(-1).win)rows.push({d,...s})
   if(s.loss===train.length)break
 }
 const cost=(r,i)=>(100*r.loss/train.length-50-i)**2+(100*r.win/train.length-50+i)**2
 const offsets=Array.from({length:101},(_,k)=>{
   const i=Math.abs(k-50)
   return Math.sign(k-50)*rows.reduce((a,b)=>cost(a,i)<=cost(b,i)?a:b).d
 })
 const pairs=refit?[6571,31245,12682,98765,62355,67390,90201,82953].flatMap(id=>pairsOf(trained(c,16,id))):pairsOf(trained(c,32,80534))
 const measurements=new Map()
 for(const d of new Set(offsets))measurements.set(d,league(c,pairs,d,32,true))
 const curve=offsets.map((d,i)=>{
   const s=measurements.get(d)
   assert.equal(s.loss,measurements.get(-d).win)
   assert.equal(s.cycles,measurements.get(-d).cycles)
   return {i,d,...s,rate:100*s.loss/pairs.length}
 })
 const abs=curve.map(r=>Math.abs(r.i-r.rate))
 const metrics={mae:abs.reduce((a,b)=>a+b)/101,max:Math.max(...abs),
   reversals:curve.filter((r,i)=>i&&r.rate<curve[i-1].rate).map(r=>r.i),
   matches:measurements.size*pairs.length,
   open:[...measurements.values()].reduce((s,r)=>s+r.open,0),
   cycles:[...measurements.values()].reduce((s,r)=>s+r.cycles,0)}
 const o=refit?null:openings(c,pairs,32)
 const report={finalists,c,metrics,curve,o}
 writeFileSync(chosen?'running-balance.json':refit?'running-refit.json':'running-report.json',JSON.stringify(report,null,2)+'\n')
 console.log(metrics)
 console.table(curve.filter(r=>r.i%25===0))
 if(o)console.table(o.sites)
}
if(process.argv[2]==='route'){
 const shortlist=JSON.parse(readFileSync('running-screen.json'))
   .filter(({c})=>c.mobRange<3).slice(0,40)
 const ranked=shortlist.map(({c})=>assess(c,12,472))
   .filter(r=>r.o.sites.slice(1).every(s=>s.shots))
   .sort((a,b)=>a.cost-b.cost)
 const top=ranked.slice(0,10).map(({c})=>assess(c,24,9046))
 top.sort((a,b)=>a.s.cycles-b.s.cycles||a.s.open-b.s.open||a.cost-b.cost)
 writeFileSync('running-route.json',JSON.stringify(top)+'\n')
 for(const {c,s,o,cost} of top)console.log(c.X,c.A,c.mobRange,c.towerRange,s.open,s.tie,s.first,s.rounds,o.changed,o.sites.map(r=>r.win).join(','))
}
if(process.argv[2]==='deep'){
 seed=87561
 const group=pool(10),pairs=group.map((w,i)=>[w,group[(i+3)%10]])
 const more=[]
 for(let i=0;i<800;i++){
   const c=config()
   c.mobRange=draw(1,2)
   c.X=Math.max(c.X,3*c.Y)
   const s=league(c,pairs,0,16)
   if(s.first||s.open||s.breach<8||s.rounds<4)continue
   const o=openings(c,pairs,16)
   const wins=o.sites.slice(1).map(a=>a.win)
   if(o.changed<3||o.rushFirst||!o.sites.slice(1).every(a=>a.shots))continue
   const cost=Math.abs(o.sites[0].win-5)-o.changed-Math.max(...wins)+Math.min(...wins)+s.tie
   more.push({c,cost})
 }
 const top=more.sort((a,b)=>a.cost-b.cost).slice(0,15).map(({c})=>assess(c,24,9046))
 top.sort((a,b)=>a.s.cycles-b.s.cycles||a.s.open-b.s.open||a.cost-b.cost)
 console.log(more.length)
 writeFileSync('running-deep.json',JSON.stringify(top)+'\n')
 for(const {c,s,o,cost} of top)console.log(c.X,c.A,c.mobRange,c.towerRange,s.open,s.tie,s.first,s.rounds,o.changed,o.sites.map(r=>r.win).join(','))
}
if(process.argv[2]==='finalists'){
 const choices=['route','deep'].flatMap(name=>JSON.parse(readFileSync('running-'+name+'.json')).filter(a=>!a.s.open))
 for(const a of choices){
   const group=trained(a.c,24,93311),pairs=pairsOf(group)
   a.check=league(a.c,pairs,0,32,true)
   a.swap=openings(a.c,pairs,32)
   console.log(a.c.X,a.check,a.swap.changed,a.swap.sites.map(r=>r.win).join(','))
 }
 writeFileSync('running-finalists.json',JSON.stringify(choices)+'\n')
}
if(process.argv[2]==='tune'){
 const base=JSON.parse(readFileSync('running-finalists.json'))
 const options=[]
 for(let i of [3,0,2])for(let strength of [3,5,7,9])for(let radius of [2,3])for(let cost of [9,12,15]){
   const c={...base[i].c,D:strength,towerRange:radius,Z:cost}
   const r=assess(c,10,4732)
   if(!r.s.open&&!r.s.first&&r.o.changed>1)options.push(r)
 }
 const best=options.sort((a,b)=>a.cost-b.cost).slice(0,10)
 const tests=best.map(({c})=>{
   const group=trained(c,16,34524),pairs=pairsOf(group)
   return {c,s:league(c,pairs,0,32,true),o:openings(c,pairs,32)}
 })
 writeFileSync('running-tune.json',JSON.stringify(tests)+'\n')
 for(let {c,s,o} of tests)console.log(c.X,c.Z,c.D,c.towerRange,s.open,s.tie,s.first,s.rounds,o.changed,o.sites.map(r=>r.win).join(','))
}
if(process.argv[2]==='confirm'){
 const tests=JSON.parse(readFileSync('running-tune.json')).slice(0,3)
 const rows=[]
 for(const {c} of tests){
   const group=trained(c,32,72111),pairs=pairsOf(group)
   const s=league(c,pairs,0,32,true),o=openings(c,pairs,32)
   console.log(c.X,c.Z,s,o.changed,o.sites.map(a=>a.win).join(','))
   rows.push({c,s,o})
 }
 writeFileSync('running-confirm.json',JSON.stringify(rows)+'\n')
}
// Freeze a middle-ranked mixed-opening controller from the fitting population.
if(process.argv[2]==='browser'){
 const {c,curve}=JSON.parse(read(new URL('running-balance.json',import.meta.url)))
 const group=trained(c,16,10462)
 const candidates=group.map(w=>{
   const d=plan(setup(c),1,w)
   const {win,loss}=league(c,group.filter(v=>v!==w).map(v=>[w,v]))
   return {w,score:Math.abs(win-loss),mixed:d.queue&&d.own}
 }).filter(a=>a.mixed).sort((a,b)=>a.score-b.score)
 assert.ok(candidates.length)
 const config={c,offsets:curve.map(r=>r.d),rival:candidates[0].w}
 write(new URL('running-config.js',import.meta.url),'globalThis.runningConfig='+JSON.stringify(config)+'\n')
}
