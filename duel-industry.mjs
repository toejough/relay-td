// Compare two marginal preferences for one part at a time. Both seats get
// identical prices and run the same order, movement and combat circuits.
import './cell.js'
import {routes} from './board.mjs'
import {compileDuel} from './duel-network.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
const [mode='search',part,cost,slice]=process.argv.slice(2)
assert(['search','check','audit','normal','confirm'].includes(mode))
const confirm=mode==='confirm'
const reference=mode==='search'?[3,3,3]:confirm?[3,4,3]:[3,2,4]
const audit=confirm||mode==='audit'||mode==='normal'
if(part===undefined){
 const jobs=[]
 for(const k of [0,1,2])for(const price of [2,3,4])for(const split of [0,1,2,3])jobs.push([k,price,split])
 const run=promisify(execFile)
 await Promise.all(Array.from({length:8},async()=>{
   while(jobs.length){
     const {stdout}=await run(process.execPath,[process.argv[1],mode,...jobs.shift().map(String)])
     process.stdout.write(stdout)
   }
 }))
}else{
 const industry=reference.slice()
 industry[+part]=+cost
 const allocationBias=[mode==='normal'||confirm?0:12,-12].map(b=>Array.from({length:10},(_,i)=>i===7+Number(part)?b:undefined))
 const g=compileDuel({industry,allocationBias})
 const name=g.equipment[+part]
 for(let a=+slice;a<8;a+=4)for(const offset of (audit?[1,2,3,4,5,6,7,8]:[1,7])){
   const seed=audit?2*a*16+2*((a+offset)%8)+(confirm?17:0):a*8+(a+offset)%8
   const f=createCell(g)
   f('reset')
   let s=f((mode==='search'?g.starts:audit?g.audit:g.validation)[seed])
   const sides=[0,1].map(()=>({buys:0,equipped:0,mobile:0,launches:0,expansions:0,mined:0}))
   while(!s.ended&&s.round<=20){
     const old=s
     s=f(old.clock?'tick':['0:auto','1:auto'])
     for(const [p,stats] of sides.entries()){
       if(s.round>old.round)stats.mined+=s[p+'lastMine']
       // Count completed structures on their arrival tick. A mobile
       // producer launches from its current position, including at home.
       const home=p?g.width-1:0
       for(const i of [...g.sites.keys(),...f.graph.mobile]){
         if(old[p+'hp'+i]||!s[p+'hp'+i])continue
         assert(g.traits.reduce((sum,k,j)=>sum+s[p+k+i]*g.prices[j],0)<=g.budget)
         stats.buys++
         stats.equipped+=s[p+name+i]
         if(i>=g.sites.length){
           stats.mobile+=s[p+name+i]
           const source=s[p+'source'+i]-1
           const entry=g.entries[p][source]??(old[p+'pos'+source]-1)
           if(entry!==home)stats.launches++
         }else if(Math.hypot(...g.sites[i].map((x,k)=>x-routes[0][home][k]))>g.range.radio)stats.expansions++
       }
     }
   }
   console.log(JSON.stringify({mode,name,industry,cost:+cost,seed,sides,result:s.draw?'draw':s['0won']?'favor':s['1won']?'avoid':'open'}))
 }
}
