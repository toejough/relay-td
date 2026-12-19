// Cross the challenger targeting circuit with the order policy while holding
// the challenger's seed digit fixed. A mirror swaps the entire assignment.
import {batch,train} from './duel-orders.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const pilot=JSON.parse(readFileSync(new URL('./duel-orders.json',import.meta.url)))
const reverse=await train(true)
assert(reverse.history.some(h=>h.trials.some(t=>t.score>0)))
const policies={iris:pilot.selected,echo:reverse.selected}
const assault=Array(18).fill(0)
assault[0]=1
assault[9]=64
const starts=[3,13,23,46]
const groups=[]
for(const [test,opponent] of [['assault',assault],['paired',pilot.selected],['fixed',assault],['original',assault],['hold',null]]){
 for(const role of ['iris','echo']){
  const other=role==='iris'?'echo':'iris'
  const targets=[role,test==='fixed'?(role==='iris'?'fixedEcho':'fixedIris'):test==='original'?'original':other]
  // Exactly equal weights produce the same compiled graph.
  for(const [trained,weights] of Object.entries(policies)){
   if(trained==='echo'&&JSON.stringify(weights)===JSON.stringify(policies.iris))continue
   const seeds=starts.concat(starts.map(n=>8*(n%8)+Math.floor(n/8)))
   const games=await batch(seeds.flatMap(seed=>[0,1].map(mirror=>({seed,mirror,limit:60,weights,opponent,targets}))))
   const row={test,role,trained,targets,games}
   groups.push(row)
   console.log(JSON.stringify(row))
  }
 }
}
writeFileSync('duel-transfer.json',JSON.stringify({reverse,policies,starts,groups},null,2)+'\n')
