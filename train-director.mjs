// Offline, deterministic self-play training. Only the fitted weights ship.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const modes=['Easy','Normal','Hard','Extreme']
const games=readFileSync(0,'utf8').trim().split('\n').map(line=>JSON.parse(line))
games.sort((a,b)=>a.seed-b.seed||modes.indexOf(a.mode)-modes.indexOf(b.mode)||
 Number(!!a.smooth)-Number(!!b.smooth)||Number.parseInt(a.growth??0)-Number.parseInt(b.growth??0))
const train=[],test=[]
const heldOut=seed=>[8,9,16,17,18,19,26,27,28,29,30,31].includes(seed)||(seed>=32&&seed<48)
for(const g of games){
 const mode=modes.indexOf(g.mode)
 const end=g.limit??20
 assert(mode>=0&&g.lives.length===g.points.length&&g.lives.length<=end)
 assert.equal(!!g.lost,g.lives.at(-1)===0)
 assert(g.lost||g.lives.length===end)
 // Hold out entire seeds, including every difficulty and economic variant.
 const rows=heldOut(g.seed)?test:train
 assert.equal(g.defense.length,g.lives.length)
 g.lives.forEach((life,i)=>{
   const wave=i+1,through=wave>20?wave+5:20
   // Exclude resolved and censored checkpoints, even if defeat is observed early.
   if(!life||wave===20||through>end)return
   const points=g.points[i]
   const x=[1,wave/20,life/6,mode/3,points/5000,points/(wave+4)/200,(through-wave)/19]
   const y=Number(g.lost&&g.lives.length<=through)
   const board=g.defense[i]
   assert(board.length===4&&board.every(Number.isFinite))
   const [coverage,investment,gold,damage]=board
   x.push(coverage,investment/1000,gold/100,damage/500)
   rows.push({x,y,wave,seed:g.seed,old:g.old?.[i]})
 })
}
assert(train.length&&test.length)
const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
function fitNetwork(d,omit=-1){
 const width=10,offset=width*d
 // Standardize using training samples only. Fold scales into the first
 // layer so the browser graph needs no preprocessing outside the weights.
 const centers=Array.from({length:d},(_,i)=>i?mean(train.map(r=>r.x[i])):0)
 const scales=centers.map((c,i)=>Math.max(.01,Math.sqrt(mean(train.map(r=>(r.x[i]-c)**2)))))
 const normalize=x=>centers.map((c,i)=>i===omit?0:(x[i]-c)/scales[i])
 const samples=train.map(({x,y})=>({x:normalize(x),y}))
 let seed=524
 function rand(){seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/4294967296}
 // Pair initial parameters and batch order. New board connections begin
 // at zero so both networks start with identical predictions.
 const w=Array.from({length:offset+width+1},(_,i)=>i<offset&&i%d>=7?0:rand()-.5)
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
  for(let i=samples.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[samples[i],samples[j]]=[samples[j],samples[i]]
  }
  for(let start=0;start<samples.length;start+=64){
    const grad=w.map(()=>0)
    for(const {x,y} of samples.slice(start,start+64)){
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
 for(let j=0;j<width;j++){
   for(let k=1;k<d;k++){
     w[j*d+k]/=scales[k]
     w[j*d]-=w[j*d+k]*centers[k]
   }
 }
 return {fit:{width,w:w.map(x=>+x.toFixed(8))},predict}
}
const baseline=fitNetwork(7)
const {fit,predict}=fitNetwork(11)
// A trajectory contributes many correlated outcomes. Resample whole seeds,
// including all difficulties and checkpoints within the selected horizon.
function improvement(rows,reference){
 const blocks=new Map()
 for(const row of rows){
   const pair=blocks.get(row.seed)??[0,0]
   pair[0]+=(reference(row)-row.y)**2-(predict(row.x)-row.y)**2
   pair[1]++
   blocks.set(row.seed,pair)
 }
 let seed=341
 const groups=[...blocks.values()]
 const boot=Array.from({length:2000},()=>{
   let sum=0,n=0
   for(let i=0;i<groups.length;i++){
     seed=Math.imul(1664525,seed)+1013904223>>>0
     const [delta,count]=groups[Math.floor(seed/4294967296*groups.length)]
     sum+=delta
     n+=count
   }
   return sum/n
 }).sort((a,b)=>a-b)
 return [boot[50],boot[1949]]
}
for(const late of [false,true])for(const fresh of [false,true]){
 const pick=r=>(r.wave>20)===late
 const rows=test.filter(r=>pick(r)&&(!fresh||r.seed>=32))
 if(!rows.length)continue
 const prior=mean(train.filter(pick).map(r=>r.y))
 const brier=fn=>mean(rows.map(r=>(fn(r)-r.y)**2))
 const previous=rows.every(r=>Number.isFinite(r.old))?brier(r=>1-r.old/1000):undefined
 console.log({late,fresh,n:rows.length,constant:brier(()=>prior),previous,
  matched:brier(r=>baseline.predict(r.x)),board:brier(r=>predict(r.x)),
  matchedGain95:improvement(rows,r=>baseline.predict(r.x)),
  previousGain95:previous===undefined?undefined:improvement(rows,r=>1-r.old/1000)})
}
// Exploratory only. Never use the holdout scores to select inputs.
if(process.argv.includes('--ablate')){
 for(const [j,omit] of ['coverage','investment','gold','damage'].entries()){
   const reduced=fitNetwork(11,7+j)
   const scores=[false,true].map(late=>mean(test.filter(r=>(r.wave>20)===late)
     .map(r=>(reduced.predict(r.x)-r.y)**2)))
   console.log({omit,scores})
 }
}
writeFileSync(new URL('director.json',import.meta.url),JSON.stringify(fit)+'\n')
console.log(games.length,'matches',createHash('sha256').update(JSON.stringify(fit)).digest('hex'))
