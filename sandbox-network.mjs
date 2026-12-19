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
 // Target projection is measured along the route, independent of firing range.
 n('guide','a,b,end',r=>{
   const ahead=r('end',['b.step',-1],['a.step',-1])
   const behind=r('a.step',['b.step'],['end',-1])
   return r(0,['b.spec.strategic',1000],[ahead,-1],[behind,-1])
 })
 n('settled','hold,strategic,hp',(r,ge,and)=>ge(r(0,['hold'],[and('strategic',ge(0,'hp'))]),1))
 n('busy','mobile,hold,found',(r,ge,and)=>ge(r(0,[and('mobile',ge(0,'hold'))],['found']),1))
 n('rank','a,b,d',(r,ge,and)=>{
   const eligible=and(ge('a.radius2','d'),ge(r(0,['a.mobile'],['b.mobile']),1))
   return r(-400000,[eligible,500000],['b.spec.strategic',200000],['b.mobile',100000],['d',-1])
 })
 n('step','a,found,arrived,goal',(r,ge,and)=>{
   const fire=and('found',ge('a.charge',20))
   const next=r(0,['a.charge'],[fire,-20],['a.spec.rate'])
   // Preserve fractional cadence while firing. Idle units bank only one shot.
   const overflow=r(-20,[next],['found',-40])
   const charge=r(0,[next],[overflow,-1])
   const hit=r(-50,['a.spec.power'],[fire,50])
   // Move to the lane first. Clamp route travel to the nearest objective's
   // projection so even a fast, short-range unit can hit a site at a tangent.
   const speed=r(0,['a.spec.speed'],['arrived',-10],['a.hold',-10])
   const join=r('a.join',[speed,-1])
   const travel=r(0,[speed],['a.join',-1])
   const forward=r('goal',['a.step',-1])
   const reverse=r('a.step',['goal',-1])
   const step=r('goal',[r(0,[forward],[travel,-1]),-1],[r(0,[reverse],[travel,-1])])
   return '{hit:'+hit+',charge:'+charge+',step:'+step+',join:'+join+'}'
 })
 return source('sandboxWeights')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 writeFileSync(new URL('sandbox-weights.js',import.meta.url),sandboxSource())
