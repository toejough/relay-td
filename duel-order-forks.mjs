// Replay an observed win. Disable the order gate for one launch where the
// challenger changed just one destination. Subsequent turns use intact weights.
import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {rivals} from './duel-replay.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {selected}=JSON.parse(readFileSync(new URL('./duel-orders.json',import.meta.url)))
const assault=Array(18).fill(0)
assault[0]=1
assault[9]=64
const auto=['0:auto','1:auto']
function replay(role,seed){
 const circuits=role==='iris'?[rivals.iris,rivals.echo]:[rivals.echo,rivals.iris]
 const f=createCell(compileDuel({circuits,redeploy:[selected,assault]}))
 f('reset')
 const events=[]
 function run(s,collect=false){
  let ticks=0,shots=0,deaths=0
  while(!s.ended&&s.round<=60&&ticks<3000){
   const pre=s
   const snap=collect&&!s.clock?f.snapshot():null
   s=f(pre.clock?'tick':auto)
   if(pre.clock){
    ticks++
    deaths+=s['0casualties']+s['1casualties']
    for(const p of [0,1])for(const i of [...f.graph.sites.keys(),...f.graph.mobile])if(s[p+'shot'+i])shots++
   }else if(snap&&s.clock){
    const changed=f.graph.mobile.filter(i=>pre['0goal'+i]&&pre['0goal'+i]===pre['0pos'+i]&&pre['0goal'+i]!==s['0goal'+i])
    if(changed.length===1){
     const i=changed[0]
     events.push({snap,round:pre.round,i,from:pre['0pos'+i],to:s['0goal'+i],hp:pre['0hp'+i],linked:pre['0linked'+i],energy:pre['0energy'],entities:pre['0entities'],goals:f.graph.mobile.map(j=>s['0goal'+j])})
    }
   }
  }
  return {result:s.draw?'draw':s['0won']?'win':s['1won']?'loss':'open',round:s.round,ticks,shots,deaths}
 }
 const baseline=run(f(f.graph.validation[seed]),true)
 const forks=[]
 for(const forward of [true,false]){
  const event=events.find(e=>(e.to>e.from)===forward)
  if(!event)continue
  const {snap,goals,...details}=event
  f.restore(snap)
  const k=f.graph.kernels.find(x=>x.name==='redeploy/0')
  const row=k.outputs[0]-k.arity,original=k.bank[row]
  let s
  try{
   k.bank[row]=[0]
   s=f(auto)
  }finally{k.bank[row]=original}
  assert.equal(s['0goal'+event.i],event.from)
  assert.deepEqual(f.graph.mobile.filter((i,j)=>s['0goal'+i]!==goals[j]),[event.i])
  const outcome=run(s)
  forks.push({...details,outcome})
 }
 return {role,seed,baseline,forks}
}
const results=process.argv.slice(2).map(spec=>{
 const [role,seed]=spec.split('/')
 return replay(role,+seed)
})
if(results.length)console.log(JSON.stringify(results))
else{
 const {groups}=JSON.parse(readFileSync('duel-transfer.json'))
 const wins=groups.filter(x=>x.test==='assault').flatMap(x=>x.games.filter(g=>!g.mirror&&g.result==='win').map(g=>replay(x.role,g.seed)))
 writeFileSync('duel-order-forks.json',JSON.stringify(wins,null,2)+'\n')
}
