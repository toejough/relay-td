// Each shard runs the shipping cell. Grid modes have disjoint seed pools.
// Balanced modes pair each of the 256 seed states with a different opponent
// using a nonzero XOR mask. Swapping seats reconstructs the reverse match.
// Totals are wins, losses, draws, open after 30, rounds and round-one finishes.
import './weights.js'
import './cell.js'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
const g=model.duel
const run=promisify(execFile)
const pool=Array.from({length:256},(_,i)=>i)
let rng=629
for(let i=255;i>0;i--){
 rng=(Math.imul(1664525,rng)+1013904223)>>>0
 const j=rng%(i+1)
 ;[pool[j],pool[i]]=[pool[i],pool[j]]
}
const [mode,delta,part]=process.argv.slice(2)
const offsets={sweep:0,refine:10,test:26,repeat:42,audit:58,confirm:74,balanced:0,pairs:0}
if(!Object.hasOwn(offsets,mode))throw Error('Choose '+Object.keys(offsets).join(', '))
const n=mode==='sweep'?10:16
const masks={balanced:[1],pairs:[57,108,205]}[mode]
const runs=masks?256*masks.length:n*n
function seed(i,p){
 if(masks)return pool[(i%256)^(p*masks[Math.floor(i/256)])]
 return pool[offsets[mode]+(p?Math.floor(i/n):i%n)]
}
if(part!==undefined){
 const results=[0,0,0,0,0,0]
 for(let i=+part;i<runs;i+=4){
   const f=createCell(g)
   f('reset')
   const snap=f.snapshot()
   for(let p=0;p<2;p++)snap.state[g.keys.indexOf(p+'seed')]=seed(i,p)
   f.restore(snap)
   let s=f('difficulty'+delta)
   while(!s.ended&&s.round<=30)s=f(s.clock?'tick':['0:auto','1:auto'])
   results[s.draw?2:s['0won']?0:s['1won']?1:3]++
   results[4]+=Math.min(s.round,30)
   results[5]+=Number(s.round===1)
 }
 console.log(JSON.stringify(results))
}else{
 const values=mode==='sweep'?[3,3.5,4,4.5,5,5.5,6,6.5,7,8,9,10,11,12,13]:mode==='refine'?[4.5,5,5.5,6]:Object.values(g.axes.difficulty.presets)
 const jobs=values.flatMap(d=>[0,1,2,3].map(i=>[d,i]))
 const sums={}
 await Promise.all(Array.from({length:16},async()=>{
   while(jobs.length){
     const [d,i]=jobs.shift()
     const {stdout}=await run(process.execPath,[process.argv[1],mode,String(d),String(i)])
     const total=sums[d]??=Array(6).fill(0)
     JSON.parse(stdout).forEach((v,j)=>total[j]+=v)
     if(total.slice(0,4).reduce((a,b)=>a+b)===runs)console.log(JSON.stringify({d,total,decided:total[0]/(total[0]+total[1])}))
   }
 }))
}
