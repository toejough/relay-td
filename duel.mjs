// Headless Iris vs Echo. One process per seed. Use a fresh profile for every match.
import {liveGrowth} from './economy.mjs'
import {compile} from './compile.mjs'
import './cell.js'
import assert from 'node:assert/strict'
const lineups=process.env.LINEUPS??'offers'
assert(['offers','custom','cycle'].includes(lineups))
const cycle=lineups==='cycle'
const role=process.env.ROLE??(lineups!=='offers'?'attacker':'defender')
assert(['attacker','defender'].includes(role))
const attacking=role==='attacker'
assert(!cycle||attacking)
const irisReply=attacking&&!cycle
const custom=lineups==='custom'
assert(!custom||irisReply)
const economy=process.env.ECONOMY??'energy'
const energy=economy==='energy'
const prices=energy?{generator:Number(process.env.GENERATOR??50),conversion:Number(process.env.CONVERSION??40),
 investA:process.env.INVEST_A!=='0',investD:process.env.INVEST_D!=='0'}:undefined
assert(energy||economy==='shared','Role-specific budgets have been retired')
const growth=process.env.GROWTH??liveGrowth.join(',')
const smooth=process.env.SMOOTH!=='0'
if(energy||irisReply||process.env.GROWTH||process.env.SMOOTH){
 assert(/^\d+(,\d+){3}$/.test(growth),'Set GROWTH to four comma-separated rates')
 globalThis.model=compile(growth.split(',').map(Number),smooth,{irisReply,custom,...prices})
}else await import('./weights.js')
const [seed='0',limit='20',...settings]=process.argv.slice(2)
assert(model.seeds[Number(seed)] && Number.isInteger(+limit) && +limit>0)
// Lab only. Silence proposal gates in this process, leaving the live
// scoring, discovery schedule, combat, and budget rules intact.
const iris=Number(process.env.IRIS_CAP??4),echo=Number(process.env.ECHO_CAP??4)
for(const width of [iris,echo])assert([1,2,3,4].includes(width))
const steering=process.env.DIRECTOR!=='0'
if(!steering){
 const branch=model.tokens.indexOf(model.alternatives[0][0])
 const gate=model.searches.find(q=>q.branches.includes(branch)).enable[0]
 model.rows[gate-model.tokens.length-model.keys.length]=[0]
}
const shopping=model.defender.shopping
const survey=model.searches.find(q=>q.policy==='echo'&&!q.actions)
assert.equal(survey.enable.length,model.attacks.length*shopping.policies.length)
survey.enable.forEach((gate,i)=>{
 if(i%shopping.policies.length>=iris)model.rows[gate-model.tokens.length-model.keys.length]=[0]
})
for(const gate of shopping.enabled.slice(echo))shopping.rows[gate-shopping.offset]=[0]
for(const mode of settings.length?settings:model.modes){
 assert(model.modes.includes(mode))
 const f=createCell(model)
 f('reset');if(attacking)f('assault');f(mode)
 if(energy)f('corePilot')
 const cores=[]
 let s=f(model.seeds[+seed])
 const choices=[],replies=[],allocations=[],lives=[],points=[],policies=[],defense=[],holdOdds=[]
 for(let wave=1;wave<=+limit;wave++){
   if(s.pending)s=f('deal')
   assert((attacking||s.formation)&&!s.pending)
   points.push(energy?s.aPoints:s.budgetCount*s.budgetHP)
   const it=f.plan()
   let step
   do step=it.next();while(!step.done)
   const {orders,winner}=step.value
   assert(winner<echo)
   policies.push(winner)
   const k=irisReply?model.attacks.indexOf(step.value.reply.action):cycle?(wave-1)%model.attacks.length:s.formation-1
   if(irisReply)replies.push(step.value.reply.scores)
   choices.push(step.value.reply?.after??model.formations[k])
   allocations.push(s.allocationTrials?[s['allocation'+k],...model.alternatives[k].map(t=>s[t+'Odds']-1)]:null)
   if(attacking)f(model.attacks[k])
   if(step.value.reply?.after){
     const edited=f(step.value.reply.after)
     assert.equal(edited.count*edited.maxHP+edited.bonusHP+edited.gapCost+edited.speedCost,points.at(-1))
   }
   for(const token of orders)assert.equal(f(token).paidOrder,1)
   if(energy){
     const v=f.state()
     assert.equal(v.count*v.maxHP+v.bonusHP+v.speedCost+v.gapCost,v.aPoints)
     assert(v.aStock>=v.aSpend&&v.aSpend>=model.core.minimum)
     cores.push({available:v.aPublic,spend:v.aSpend,attackRate:v.aRate,attackCap:v.aCap,
       defenseRate:v.dRate,defenseCap:v.dCap,cash:s.cash,reserve:v.cash,orders})
   }
   s=f('launch')
   for(let j=0;j<150&&s.clock&&!s.lost;j++)s=f('step')
   assert(s.lost||s.pending)
   defense.push([s.roadCoverage,s.investment,s.cash,s.walkerDamage])
   holdOdds.push(attacking?1000-s.winOdds:s.winOdds)
   lives.push(s.life)
   if(s.lost)break
 }
 console.log(JSON.stringify({prices,cores:energy?cores:undefined,role,custom,choices,replies,cycle,steering,allocations,economy,smooth,growth,limit:+limit,iris,echo,seed:+seed,mode,lives,points,policies,defense,holdOdds,lost:s.lost}))
}
