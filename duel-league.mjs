// Measure the compiled Duel policy across all 8 × 8 mirrored policy seeds.
// A cutoff censors a match. It never decides the in-game outcome.
import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
import {compileDuel} from './duel-network.mjs'
const attackPrice=Number(process.env.UNIT_PRICE??model.duel.costs.attack),sightValue=Number(process.env.SIGHT_VALUE??4)
const coreDamage=Number(process.env.CORE_DAMAGE??model.duel.coreDamage)
const g=compileDuel({attackPrice,sightValue,coreDamage})
const limit=Number(process.argv[2]??30)
assert(Number.isInteger(limit)&&limit>0)
const matches=[]
for(const [seed,token] of g.starts.entries()){
 const f=createCell(g)
 f('reset')
 let s=f(token)
 const counts=[{},{}]
 while(!s.ended&&s.round<=limit){
   const planning=!s.clock
   s=f(planning?['0:auto','1:auto']:'tick')
   if(planning)for(const p of [0,1]){
     const kind=g.actions[s[p+'chosen']-1].replace(/\d+$/,'')
     counts[p][kind]=(counts[p][kind]??0)+1
   }
 }
 const result={hash:g.hash,attackPrice,sightValue,coreDamage,seed,rounds:Math.min(limit,s.round),result:s.draw?'draw':s.ended?s['0won']?'left':'right':'open',counts}
 matches.push(result)
 console.log(JSON.stringify(result))
}
const totals={left:0,right:0,draw:0,open:0}
for(const m of matches){
 totals[m.result]++
 const other=matches[8*(m.seed%8)+Math.floor(m.seed/8)]
 assert.equal(other.result,({left:'right',right:'left'})[m.result]??m.result)
 assert.deepEqual(other.counts[0],m.counts[1])
 assert.equal(m.rounds,other.rounds)
}
console.error('Duel mirror checks passed',totals)
