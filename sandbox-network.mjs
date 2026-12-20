// Integer ReLU circuits. One simulation second contains 20 steps.
import {compiler} from './lane-network.mjs'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export function sandboxSource(){
 const {network:n,source}=compiler()
 const sum=(r,x)=>r(0,...x.map(v=>[v]))
 const keys=['hp','power','reach','rate','strategic','speed']
 const armed=(r,ge,and)=>and(...['power','reach','rate'].map(k=>ge('x.'+k,1)))
 n('armed','x',armed)
 n('health','x',r=>r(1,['x.hp']))
 n('contactRange','x',(r,ge)=>r('x.reach',[ge(0,'x.reach')]))
 n('points','x',r=>sum(r,keys.map(k=>'x.'+k)))
 // Positive levels imply ownership for earlier saves. A separate bit
 // distinguishes an installed, unpowered capability from an empty slot.
 const owned=(r,ge,v,bit)=>ge(r(0,[v],[bit]),1)
 const slot=(r,ge,k)=>owned(r,ge,'x.'+k,'(x.'+k+'Equipped??0)')
 n('equipped','level,bit',(r,ge)=>owned(r,ge,'level','bit'))
 n('cost','x',(r,ge)=>sum(r,keys.flatMap(k=>['x.'+k,slot(r,ge,k)])))
 n('adjust','level,bit,delta,remove',(r,ge,and)=>{
   const installed=owned(r,ge,'level','bit')
   const keep=ge(0,'remove')
   const powered=r('level',['delta'],[installed,1],['1',-1],['remove',-101])
   return '{level:'+powered+',equipped:'+and(keep,ge(r(0,[installed],[r(0,['delta'])]),1))+'}'
 })
 // A reservation funds the more expensive of travel and settlement.
 n('invoice','old,travel,arrival',r=>{
   const reserve=r('arrival',['travel',-1]),total=r('travel',[reserve])
   const pay=r(total,['old',-1]),refund=r('old',[total,-1])
   return '{reserve:'+reserve+',total:'+total+',pay:'+pay+',refund:'+refund+',release:'+r(total,['arrival',-1])+'}'
 })
 n('refit','a,x,count,linked,blocked',(r,ge,and)=>{
   const hp=r(1,['a.hp'],['x.hp'],['a.max',-1])
   const remove=and('a.spec.strategic',ge(0,'x.strategic'))
   const last=and(remove,ge(1,'count'))
   const busy=and(remove,'linked')
   const stranded=and('a.mobile',ge(0,'x.speed'),'blocked')
   return '{hp:'+hp+',last:'+last+',busy:'+busy+',stranded:'+stranded+'}'
 })
 n('valid','x,mobile',(r,ge,and)=>and(ge(sum(r,keys.map(k=>slot(r,ge,k))),1),...keys.flatMap(k=>[
   ge('x.'+k,k==='speed'?'mobile':0),
   ge(({hp:100,power:50,reach:15,rate:20,strategic:1,speed:'mobile*10'})[k],'x.'+k)])))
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
 // A requirement is independent of the bank and of the rival's funding policy.
 n('movementGap','x',(r,ge)=>r(0,[ge(0,'x.speed'),2],[slot(r,ge,'speed'),-1]))
 // The starter Tower swaps the entire Attack slot for powered Movement.
 n('towerTravel','x',r=>'{power:'+r(0)+',powerEquipped:0,speed:'+r(0,['x.power'])+',speedEquipped:1}')
 n('sameGear','x,y',(r,ge,and)=>and(...keys.flatMap(k=>{
   const a=slot(r,ge,k),b=owned(r,ge,'y.'+k,'(y.'+k+'Equipped??0)')
   return [ge('x.'+k,'y.'+k),ge('y.'+k,'x.'+k),ge(a,b),ge(b,a)]
 })))
 // Research policy. Borrow power in display order. Damage is the minimum safe Armor.
 n('rivalTransfer','x,damage',(r,ge)=>{
   const stopped=ge(0,'x.speed')
   let need=r(0,[stopped,2],[slot(r,ge,'speed'),-1])
   const fields=['speed:'+r('x.speed',[stopped])]
   for(const k of ['hp','power','reach','rate']){
     const available=k==='hp'?r('x.hp',['damage',-1]):'x.'+k
     const next=r(need,[available,-1])
     fields.push(k+':'+r('x.'+k,[need,-1],[next]),k+'Equipped:'+slot(r,ge,k))
     need=next
   }
   return '{'+fields.join(',')+'}'
 })
 n('take','value,amount',r=>r('value',['amount',-1]))
 n('arrive','tile,before,after',(r,ge)=>ge(r(0,['tile'],['before'],['after']),1))
 n('contact','state,locked,speed,previous',(r,ge,and)=>{
   const apply=and(ge('state.hp',1),ge(0,'state.last'),ge(0,'state.busy'),ge(0,'state.stranded'))
   const mobile=ge(r(0,[and(apply,ge('speed',1))],[and(ge(0,apply),'previous')]),1)
   return '{apply:'+apply+',pursue:'+and('locked',mobile)+'}'
 })
 n('chase','mobile,point,here,locked,inRange,blocked,tick',(r,ge,and)=>{
   const toward=and('point',ge(0,'here'))
   const track=and('locked',ge(0,'inRange'))
   return and('mobile',ge(r(0,[toward],[track]),1),ge(0,'blocked'),ge(2700,'tick'))
 })
 n('stride','speed,distance,move',r=>r('speed',[r('speed',['distance',-1]),-1],['move',10],['1',-10]))
 n('guide','strategic,d',r=>r(-100000,['strategic',200000],['d',-1]))
 n('rank','a,b,d,lock=0,wall=0',(r,ge,and)=>{
   const eligible=and(ge('a.radius2','d'),ge('a.spec.power',1),ge('a.spec.rate',1),ge('a.spec.reach',1))
   return r(-2000000,[eligible,2200000],['lock',400000],['wall',800000],['b.spec.strategic',100000],['d',-1])
 })
 n('range','a,d',(r,ge)=>ge('a.contact2','d'))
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
