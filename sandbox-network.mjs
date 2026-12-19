// Integer ReLU circuits. One simulation second contains 20 steps.
import {compiler} from './lane-network.mjs'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function sandboxSource(){
 const {network:n,source}=compiler()
 const sum=(r,x)=>r(0,...x.map(v=>[v]))
 const keys=['hp','power','reach','rate','speed']
 n('cost','x',r=>sum(r,keys.map(k=>'x.'+k)))
 n('valid','x,mobile',(r,ge,and)=>and(...keys.flatMap(k=>[
   ge('x.'+k,k==='speed'?'mobile':1),
   ge(({hp:100,power:50,reach:15,rate:20,speed:'mobile*10'})[k],'x.'+k)])))
 n('upgrade','x,y,paid',(r,ge,and)=>{
   const changes=keys.map(k=>r(0,['y.'+k],['x.'+k,-1]))
   const fees=keys.map((k,i)=>and(ge(changes[i],1),ge(0,'paid.'+k)))
   const ok=and(...keys.map(k=>ge('y.'+k,'x.'+k)))
   return '{valid:'+ok+',fees:'+sum(r,fees)+',cost:'+sum(r,[...changes,...fees])+',paid:{'+
     keys.map((k,i)=>k+':'+r(0,['paid.'+k],[fees[i]])).join(',')+'}}'
 })
 n('delay','i',r=>r(0,['i',10]))
 n('rank','a,b,d',(r,ge,and)=>{
   const eligible=and(ge('a.radius2','d'),ge(r(0,['a.mobile'],['b.mobile']),1))
   return r(-400000,[eligible,500000],['b.objective',200000],['b.mobile',100000],['d',-1])
 })
 n('step','a,found,arrived,end',(r,ge,and)=>{
   const fire=and('found',ge('a.charge',20))
   const next=r(0,['a.charge'],[fire,-20],['a.spec.rate'])
   // Preserve fractional cadence while firing. Idle units bank only one shot.
   const overflow=r(-20,[next],['found',-40])
   const charge=r(0,[next],[overflow,-1])
   const hit=r(-50,['a.spec.power'],[fire,50])
   const progress=r(0,['a.step'],[r(0,['a.spec.speed'],['arrived',-10])])
   const step=r(0,[progress],[r(0,[progress],['end',-1]),-1])
   return '{hit:'+hit+',charge:'+charge+',step:'+step+'}'
 })
 return source('sandboxWeights')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 writeFileSync(new URL('sandbox-weights.js',import.meta.url),sandboxSource())
