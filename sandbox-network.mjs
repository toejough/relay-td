// Integer ReLU circuits. One simulation second contains 20 steps.
import {compiler} from './lane-network.mjs'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function sandboxSource(){
 const {network:n,source}=compiler()
 const sum=(r,x)=>r(0,...x.map(v=>[v]))
 const keys=['hp','power','reach','rate','strategic','speed']
 n('cost','x',r=>sum(r,keys.map(k=>'x.'+k)))
 n('valid','x,mobile',(r,ge,and)=>and(...keys.flatMap(k=>[
   ge('x.'+k,k==='speed'?'mobile':k==='strategic'?0:1),
   ge(({hp:100,power:50,reach:15,rate:20,strategic:1,speed:'mobile*10'})[k],'x.'+k)])))
 n('upgrade','x,y,paid',(r,ge,and)=>{
   const changes=keys.map(k=>r(0,['y.'+k],['x.'+k,-1]))
   const fees=keys.map((k,i)=>and(ge(changes[i],1),ge(0,'paid.'+k)))
   const ok=and(...keys.map(k=>ge('y.'+k,'x.'+k)))
   return '{valid:'+ok+',fees:'+sum(r,fees)+',cost:'+sum(r,[...changes,...fees])+',paid:{'+
     keys.map((k,i)=>k+':'+r(0,['paid.'+k],[fees[i]])).join(',')+'}}'
 })
 // Same eligibility for both armies. The rival prefers the furthest
 // deployed objective along its route. Ties preserve purchase order.
 n('source','a',(r,ge,and)=>{
   const live=and('a.spec.strategic',ge('a.hp',1),ge(0,'a.queued'))
   return r(-1000,[live,1001],['a.step'])
 })
 n('release','delay',(r,ge)=>ge(0,'delay'))
 n('refund','hp,spent',(r,ge)=>r(0,[ge(0,'hp'),'spent']))
 n('delay','i',r=>r(0,['i',10]))

 // Sparse field over 135 cells. Crossing one blocker costs more than
 // traversing every free tile. Each relaxation propagates one edge.
 n('seed','goal',r=>r(0,['goal',20000]))
 n('edge','score,enemy',r=>r(-1,['score'],['enemy',-136]))
 n('obstacle','mobile,hostile',(r,ge,and)=>and(ge(0,'mobile'),'hostile'))
 n('loan','value',(r,ge)=>ge('value',2))
 n('put','value,amount',r=>r('value',['amount']))
 n('take','value,amount',r=>r('value',['amount',-1]))
 n('arrive','hp,point,here,occupied',(r,ge,and)=>and(ge('hp',1),'point','here',ge(0,'occupied')))
 n('chase','mobile,point,here,locked,inRange,blocked,tick',(r,ge,and)=>{
   const toward=and('point',ge(0,'here'))
   const track=and('locked',ge(0,'inRange'))
   return and('mobile',ge(r(0,[toward],[track]),1),ge(0,'blocked'),ge(2700,'tick'))
 })
 n('stride','speed,distance,move',r=>r('speed',[r('speed',['distance',-1]),-1],['move',10],['1',-10]))
 n('guide','strategic,d',r=>r(-100000,['strategic',200000],['d',-1]))
 n('rank','a,b,d,lock=0,wall=0',(r,ge,and)=>{
   const eligible=ge('a.radius2','d')
   return r(-2000000,[eligible,2200000],['lock',400000],['wall',800000],['b.spec.strategic',100000],['d',-1])
 })
 n('range','a,d',(r,ge)=>ge('a.radius2','d'))
 n('step','a,found',(r,ge,and)=>{
   const fire=and('found',ge('a.charge',20))
   const next=r(0,['a.charge'],[fire,-20],['a.spec.rate'])
   // Preserve fractional cadence while firing. Idle units bank only one shot.
   const overflow=r(-20,[next],['found',-40])
   const charge=r(0,[next],[overflow,-1])
   const hit=r(-50,['a.spec.power'],[fire,50])
   return '{hit:'+hit+',charge:'+charge+'}'
 })
 return source('sandboxWeights')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 writeFileSync(new URL('sandbox-weights.js',import.meta.url),sandboxSource())
