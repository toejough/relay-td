// Headless Iris vs Echo. One process per seed. Use a fresh profile for every match.
import {compile} from './compile.mjs'
import './cell.js'
import assert from 'node:assert/strict'
const economy=process.env.ECONOMY??'defender'
assert(['defender','attacker','shared'].includes(economy))
const smooth=process.env.SMOOTH==='1'
const growth=process.env.GROWTH
if(economy==='shared'){
 assert(/^\d+(,\d+){3}$/.test(growth),'Set GROWTH to four comma-separated rates')
 globalThis.model=compile(growth.split(',').map(Number),smooth)
}else await import('./weights.js')
const [seed='0',limit='20',...settings]=process.argv.slice(2)
assert(model.seeds[Number(seed)] && Number.isInteger(+limit) && +limit>0)
// Keep the seeded Iris opening and all planning in Defender mode.
// Only live combat uses the alternate budget latch. Clear it before deal.
function budgetLatch(f,on){
 if(economy!=='attacker')return
 const snap=f.snapshot()
 snap.state[model.keys.indexOf('invading')]=Number(on)
 f.restore(snap)
}
// Lab only. Silence proposal gates in this process, leaving the live
// scoring, discovery schedule, combat, and budget rules intact.
const iris=Number(process.env.IRIS_CAP??4),echo=Number(process.env.ECHO_CAP??4)
for(const width of [iris,echo])assert([1,2,3,4].includes(width))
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
 f('reset');f(mode)
 let s=f(model.seeds[+seed])
 const lives=[],points=[],policies=[]
 for(let wave=1;wave<=+limit;wave++){
   if(s.pending)s=f('deal')
   assert(s.formation && !s.pending)
   points.push(s.budgetCount*s.budgetHP)
   const it=f.plan()
   let step
   do step=it.next();while(!step.done)
   const {orders,winner}=step.value
   assert(winner<echo)
   policies.push(winner)
   for(const token of orders)assert.equal(f(token).paidOrder,1)
   budgetLatch(f,true)
   s=f('launch')
   for(let j=0;j<150&&s.clock&&!s.lost;j++)s=f('step')
   assert(s.lost||s.pending)
   budgetLatch(f,false)
   lives.push(s.life)
   if(s.lost)break
 }
 console.log(JSON.stringify({economy,smooth,growth,limit:+limit,iris,echo,seed:+seed,mode,lives,points,policies,lost:s.lost}))
}
