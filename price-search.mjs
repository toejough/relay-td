import {arena,base,config,parity} from './price-lab.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const saved=JSON.parse(readFileSync(new URL('counter-results.json',import.meta.url)))
const groups={browser:[runningConfig.rival],control:saved.control.controllers.map(a=>a.w),
 diverse:saved.diverse.controllers.map(a=>a.w)}
const policies=Object.values(groups).flat()
for(const w of policies)parity(w)
console.error('Identical rosters match single-roster planning and all ticks for',policies.length,'policies')
const designs={
 mob:{standard:{},fast:{hp:16,damage:8,rate:1,range:3,speed:2},maximum:{hp:28,damage:10,rate:1,range:3,speed:2}},
 tower:{standard:{},long:{hp:22,damage:5,rate:1,range:5},maximum:{hp:30,damage:6,rate:1,range:5}}
}
const limit=Number(process.argv[2]??32)
assert([32,128].includes(limit))
function play(types,w,seat){
 const {g,orders,commit}=arena(seat?[base,types]:[types,base])
 const sides=[seat,1-seat]
 const log=[]
 for(let i=0;i<limit&&g.status===4;i++){
   const d=orders(w)
   commit(d)
   while(!g.status){
     assert(g.tick<2000)
     Running.tick(g)
   }
   log.push(sides.map(j=>[d[j].queue,d[j].orders.length-d[j].queue,g.players[j].core.hp,d[j].cash]))
 }
 const result=g.status===4?'open':g.status===3?'draw':g.status===seat+1?'loss':'win'
 return {result,log}
}
function summary(){
 return {win:0,loss:0,draw:0,open:0,untouched:0,activeUntouched:0,neverBought:0,
   changedOpening:0,changedMix:0,rounds:0,first:[0,0],units:[0,0],enemy:[0,0],hp:[0,0]}
}
function add(s,{log,result},ref,slot){
 s[result]++
 s.rounds+=log.length
 const totals=[[0,0],[0,0]]
 for(const row of log)for(const i of [0,1])for(const j of [0,1])totals[i][j]+=row[i][j]
 for(const i of [0,1]){
   s.first[i]+=log[0][0][i]
   s.units[i]+=totals[0][i]
   s.enemy[i]+=totals[1][i]
   s.hp[i]+=log.at(-1)[i][2]
 }
 const changed=i=>log[i][0][0]!==ref[i][0][0]||log[i][0][1]!==ref[i][0][1]
 s.changedOpening+=+changed(0)
 s.changedMix+=+log.some((_,i)=>i<ref.length&&changed(i))
 s.neverBought+=+(totals[0][slot==='mob'?0:1]===0)
 if(log.at(-1).every(a=>a[2]===config.A)){
   s.untouched++
   if(totals.every(t=>t[0]>0))s.activeUntouched++
 }
}
const refs=policies.map(w=>play(base,w,0).log)
const rows=[]
for(const [slot,variants] of Object.entries(designs))for(const [name,changes] of Object.entries(variants)){
 for(let cost=base[slot].cost;cost<=(slot==='mob'?28:32);cost++){
   const types={...base,[slot]:{...base[slot],...changes,cost}}
   const row={slot,name,cost,all:summary()}
   let i=0
   for(const [key,weights] of Object.entries(groups)){
     const stats=row[key]=summary()
     for(const w of weights){
       const a=play(types,w,0)
       assert.deepEqual(play(types,w,1),a)
       add(stats,a,refs[i],slot)
       add(row.all,a,refs[i++],slot)
     }
   }
   if(name==='standard'&&cost===base[slot].cost)assert.equal(row.all.win+row.all.loss+row.all.changedMix,0)
   rows.push(row)
 }
 console.error(slot,name,'complete')
}
console.log(JSON.stringify({limit,config,designs,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length])),rows}))
