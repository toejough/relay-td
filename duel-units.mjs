// Measurements only. Both seats submit the same auto token to the shipping cell.
import './weights.js'
import './cell.js'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
const g=model.duel
const limit=Number(process.argv[2]||30)
const names=['returns','retreats','lostIntel','delivered','holds','relayed','casualties']
const measure=seed=>{
 const f=createCell(g)
 f('reset')
 let s=f(g.starts[seed])
 const teams=[0,1].map(()=>({counts:Object.fromEntries(names.map(k=>[k,0])),mobile:{},pads:{},firstReport:null,unarmed:[]}))
 let steps=0
 while(!s.ended&&s.round<=limit){
   assert(++steps<=limit*500,'Combat failed to finish')
   const before=s
   s=f(s.clock?'tick':['0:auto','1:auto'])
   for(const [p,t] of teams.entries()){
     for(const k of names)t.counts[k]+=s[p+k]
     if(s[p+'delivered']&&!t.firstReport)t.firstReport=[s.round,s.time]
     if(before.clock){
       for(const i of f.graph.mobile){
         if(!before[p+'hp'+i]||before[p+'gun'+i])continue
         const event=t.unarmed.findLast(e=>e.slot===i)
         if(!event)continue
         const site=before[p+'cargo'+i]-1
         if(site>=0)event.carried=true
         if(site>=0&&s[p+'linked'+i]&&!s[p+'visible'+site]&&s[p+'stamp'+site]===before[p+'when'+i]&&s[p+'stamp'+site]>before[p+'stamp'+site])event.sent=true
         if(!s[p+'hp'+i])event.exit='destroyed'
         else if(s[p+'back'+i]&&s[p+'pos'+i]===(p?g.width:1))event.exit='home'
       }
       continue
     }
     const a=g.actions[s[p+'chosen']-1]
     if(a!=='attack'&&!a.startsWith('build')||s.clash)continue
     const i=a==='attack'?f.graph.mobile.find(j=>!before[p+'hp'+j]):Number(a.slice(5))
     const v=g.traits.map(k=>s[p+k+i])
     assert(v.reduce((a,b,j)=>a+b*g.prices[j],0)<=g.budget)
     assert.equal(v[1]>0,a==='attack')
     if(a==='attack'&&!v[2])t.unarmed.push({round:before.round,slot:i,design:v})
     const designs=t[a==='attack'?'mobile':'pads']
     designs[v]=(designs[v]||0)+1
   }
 }
 return {seed,teams,rounds:Math.min(limit,s.round),result:s.draw?'draw':s['0won']?'iris':s['1won']?'echo':'open'}
}
if(process.argv.length>3){
 for(let seed=+process.argv[3];seed<64;seed+=8)console.log(JSON.stringify(measure(seed)))
}else{
 const run=promisify(execFile)
 const rows=(await Promise.all(Array.from({length:8},async(_,i)=>{
   const {stdout}=await run(process.execPath,[fileURLToPath(import.meta.url),String(limit),String(i)])
   return stdout.trim().split('\n').map(JSON.parse)
 }))).flat().sort((a,b)=>a.seed-b.seed)
 const totals={iris:0,echo:0,draw:0,open:0},metrics={},designs={mobile:{},pads:{}}
 for(const m of rows){
   const mirror=rows[(m.seed%8)*8+Math.floor(m.seed/8)]
   assert.deepEqual(m.teams[0],mirror.teams[1])
   assert.equal(m.result,({iris:'echo',echo:'iris'})[mirror.result]||mirror.result)
   totals[m.result]++
   for(const team of m.teams){
     for(const k of names)metrics[k]=(metrics[k]||0)+team.counts[k]
     for(const group of Object.keys(designs))for(const [k,n] of Object.entries(team[group]))designs[group][k]=(designs[group][k]||0)+n
   }
   console.log(JSON.stringify(m))
 }
 console.error({totals,metrics})
 for(const [k,d] of Object.entries(designs))console.error(k,Object.keys(d).length,Object.values(d).reduce((a,b)=>a+b),Object.entries(d).sort((a,b)=>b[1]-a[1]).slice(0,4))
}
