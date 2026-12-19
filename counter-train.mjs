// Offline selection alone changes. Both curricula use the frozen browser graph.
import {policy,script,rush,burst,play,both,cycle,samplePolicy} from './rush-fixtures.mjs'
import './running-config.js'
import {writeFileSync} from 'node:fs'
const {c:base,rival}=runningConfig,c={...base,B:22,E:1}
const seeds=[1723,4319,7127,9151]
function random(seed){
 return n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n)
}
const value={win:1,loss:-1,draw:0,open:0}
function train(seed,n,mixed){
 const pick=random(seed)
 const ordinary=Array.from({length:6},()=>policy(samplePolicy(pick)))
 const opponents=mixed?[rush,burst,script([0,6],4),script([2,9],3),policy(rival),ordinary[0]]:ordinary
 const fitness=w=>opponents.reduce((s,v)=>s+value[play(c,policy(w),v,{limit:20}).result],0)
 return Array.from({length:n},(_,i)=>{
   let w=samplePolicy(pick),top=fitness(w)
   for(let gen=0;gen<6;gen++){
     const parent=w
     for(let m=0;m<6;m++){
       const proposal=parent.map(x=>x+pick(17)-8)
       const score=fitness(proposal)
       if(score>top){w=proposal;top=score}
     }
   }
   return {seed,side:i%2?'Echo':'Iris',w,top}
 })
}
const fresh=train(88741,8,false).map(a=>policy(a.w))
function summary(){
 return {matches:0,win:0,loss:0,draw:0,open:0,open128:0,cycles:0,spam:0,pivots:0,pivotWins:0}
}
function measure(stats,u,v,learned=false){
 const a=both(c,u,v,{trace:true})
 stats.matches++;stats[a.result]++
 // Count only a real shift from buying defense to deploying saved resources.
 let tower=false,pivot=false,spam=true
 for(const [orders] of a.log){
   const mobs=orders.filter(k=>k===-1).length
   if(tower&&mobs>4)pivot=true
   if(mobs<orders.length)tower=true
   if(mobs!==4||tower)spam=false
 }
 stats.spam+=+spam
 stats.pivots+=+pivot
 stats.pivotWins+=+(pivot&&a.result==='win')
 if(a.result==='open'){
   if(learned&&cycle(c,u,v))stats.cycles++
   stats.open128+=+(both(c,u,v,{limit:128}).result==='open')
 }
}
const report={c,seeds}
for(const key of ['control','diverse']){
 const controllers=seeds.flatMap(id=>train(id,8,key==='diverse'))
 console.log(key,'trained',controllers.length)
 const tests={rush:[rush],burst:[burst],newPivots:[script([3,9],5),script([0,7],3),script([4,10],4)],fresh}
 const results={}
 for(const [name,group] of Object.entries(tests)){
   const stats=results[name]=summary()
   for(const {w} of controllers)for(const opponent of group)measure(stats,policy(w),opponent,name==='fresh')
 }
 const peers=results.peers=summary()
 for(const a of controllers)for(const b of controllers){
   if(a.side==='Iris'&&b.side==='Echo'&&a.seed!==b.seed)measure(peers,policy(a.w),policy(b.w),true)
 }
 report[key]={controllers,results}
 console.table(results)
}
writeFileSync(new URL('counter-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
