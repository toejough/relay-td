// Offline, deterministic self-play training. Only the fitted weights ship.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const modes=['Easy','Normal','Hard','Extreme']
const games=readFileSync(0,'utf8').trim().split('\n').map(line=>JSON.parse(line))
games.sort((a,b)=>a.seed-b.seed||modes.indexOf(a.mode)-modes.indexOf(b.mode)||
 Number(!!a.smooth)-Number(!!b.smooth)||Number.parseInt(a.growth??0)-Number.parseInt(b.growth??0)||
 Number(a.economy==='attacker')-Number(b.economy==='attacker'))
const train=[],test=[]
for(const g of games){
 const mode=modes.indexOf(g.mode)
 const end=g.limit??20
 assert(mode>=0&&g.lives.length===g.points.length&&g.lives.length<=end)
 assert.equal(!!g.lost,g.lives.at(-1)===0)
 assert(g.lost||g.lives.length===end)
 // Hold out entire seeds, including every difficulty and economic variant.
 const rows=[8,9,16,17,18,19,26,27,28,29,30,31].includes(g.seed)?test:train
 g.lives.forEach((life,i)=>{
   const wave=i+1,through=wave>20?wave+5:20
   // Exclude resolved and censored checkpoints, even if defeat is observed early.
   if(!life||wave===20||through>end)return
   const points=g.points[i]
   const x=[1,wave/20,life/6,mode/3,points/5000,points/(wave+4)/200,(through-wave)/19]
   const y=Number(g.lost&&g.lives.length<=through)
   rows.push({x,y,wave,economy:g.economy})
 })
}
assert(train.length&&test.length)
const width=10,d=train[0].x.length,offset=width*d
let seed=524
function rand(){seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/4294967296}
const w=Array.from({length:offset+width+1},()=>rand()-.5)
const m=w.map(()=>0),v=m.slice(),h=Array(width)
function predict(x){
 let z=w.at(-1)
 for(let j=0;j<width;j++){
   let a=0
   for(let k=0;k<d;k++)a+=w[j*d+k]*x[k]
   h[j]=Math.max(0,a)
   z+=w[offset+j]*h[j]
 }
 return 1/(1+Math.exp(-z))
}
let t=0
for(let epoch=0;epoch<60;epoch++){
 for(let i=train.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1))
   ;[train[i],train[j]]=[train[j],train[i]]
 }
 for(let start=0;start<train.length;start+=64){
   const grad=w.map(()=>0)
   for(const {x,y} of train.slice(start,start+64)){
     const error=predict(x)-y
     grad[w.length-1]+=error
     for(let j=0;j<width;j++)if(h[j]>0){
       grad[offset+j]+=error*h[j]
       for(let k=0;k<d;k++)grad[j*d+k]+=error*w[offset+j]*x[k]
     }
   }
   t++
   for(let i=0;i<w.length;i++){
     const g=grad[i]/64+.0005*w[i]
     m[i]=.9*m[i]+.1*g
     v[i]=.999*v[i]+.001*g*g
     w[i]-=.008*m[i]/(1-.9**t)/(Math.sqrt(v[i]/(1-.999**t))+1e-8)
   }
 }
}
const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
for(const [late,economy] of [[false,null],[true,null],[false,'shared'],[false,'defender'],[false,'attacker']]){
 const pick=rows=>rows.filter(r=>(r.wave>20)===late&&(!economy||r.economy===economy))
 if(!pick(train).length||!pick(test).length)continue
 const prior=mean(pick(train).map(r=>r.y))
 const rows=pick(test)
 console.log({late,economy,train:pick(train).length,test:rows.length,prior,
  brier:mean(rows.map(r=>(predict(r.x)-r.y)**2)),
  baseline:mean(rows.map(r=>(prior-r.y)**2))})
}
const fit={width,w:w.map(x=>+x.toFixed(8))}
writeFileSync(new URL('director.json',import.meta.url),JSON.stringify(fit)+'\n')
console.log(games.length,'matches',createHash('sha256').update(JSON.stringify(fit)).digest('hex'))
