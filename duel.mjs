// Headless Iris vs Echo. One process per seed. Use a fresh profile for every match.
import {liveGrowth} from './economy.mjs'
import {compile} from './compile.mjs'
import './cell.js'
import assert from 'node:assert/strict'
const economy='shared'
assert(!process.env.ECONOMY||process.env.ECONOMY===economy,'Role-specific budgets have been retired')
const growth=process.env.GROWTH??liveGrowth.join(',')
const smooth=process.env.SMOOTH!=='0'
if(process.env.GROWTH||process.env.SMOOTH){
 assert(/^\d+(,\d+){3}$/.test(growth),'Set GROWTH to four comma-separated rates')
 globalThis.model=compile(growth.split(',').map(Number),smooth)
}else await import('./weights.js')
const [seed='0',limit='20',...settings]=process.argv.slice(2)
assert(model.seeds[Number(seed)] && Number.isInteger(+limit) && +limit>0)
// Lab only. Silence proposal gates in this process, leaving the live
// scoring, discovery schedule, combat, and budget rules intact.
const iris=Number(process.env.IRIS_CAP??4),echo=Number(process.env.ECHO_CAP??4)
for(const width of [iris,echo])assert([1,2,3,4].includes(width))
// Optional fixed input tape to compare offers from the human attacker's side.
const cycle=process.env.LINEUPS==='cycle'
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
 f('reset');if(cycle)f('assault');f(mode)
 let s=f(model.seeds[+seed])
 const allocations=[],lives=[],points=[],policies=[],defense=[],holdOdds=[]
 for(let wave=1;wave<=+limit;wave++){
   if(s.pending)s=f('deal')
   assert((cycle||s.formation)&&!s.pending)
   const k=cycle?(wave-1)%model.attacks.length:s.formation-1
   allocations.push(s.allocationTrials?[s['allocation'+k],...model.alternatives[k].map(t=>s[t+'Odds']-1)]:null)
   points.push(s.budgetCount*s.budgetHP)
   const it=f.plan()
   let step
   do step=it.next();while(!step.done)
   const {orders,winner}=step.value
   assert(winner<echo)
   policies.push(winner)
   if(cycle)f(model.attacks[k])
   for(const token of orders)assert.equal(f(token).paidOrder,1)
   s=f('launch')
   for(let j=0;j<150&&s.clock&&!s.lost;j++)s=f('step')
   assert(s.lost||s.pending)
   defense.push([s.roadCoverage,s.investment,s.cash,s.walkerDamage])
   holdOdds.push(cycle?1000-s.winOdds:s.winOdds)
   lives.push(s.life)
   if(s.lost)break
 }
 console.log(JSON.stringify({cycle,steering,allocations,economy,smooth,growth,limit:+limit,iris,echo,seed:+seed,mode,lives,points,policies,defense,holdOdds,lost:s.lost}))
}
