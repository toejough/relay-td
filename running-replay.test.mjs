import './running-published.test.mjs'
import {laneSource} from "./lane-network.mjs"
import {setup,plan,wave} from './running-lab.mjs'
import './running-config.js'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {c,offsets,rival}=runningConfig
assert.equal(readFileSync(new URL("running-weights.js",import.meta.url),"utf8"),laneSource(true))
const report=JSON.parse(readFileSync(new URL('running-balance.json',import.meta.url)))
assert.deepEqual(report.c,c)
assert.deepEqual(report.curve.map(r=>r.d),offsets)
const hash=createHash('sha256')
for(const delta of new Set(offsets)){
 for(let site=-1;site<12;site++){
   const g=setup(c,delta)
   for(let round=1;round<=3&&g.status===4;round++){
     const d=Lane.draft(g,0),bot=plan(g,1,rival)
     if(site>=0)Lane.buy(g,d,site)
     while(Lane.buy(g,d,-1)){}
     const shots=[]
     wave(g,[d,bot],(a,b,m,t)=>shots.push([t,a.side,a.kind,a.index,b.kind,b.index,m]))
     // Project the two new recipe fields away for the original wire format.
     const legacy=({speed,objective,...actor})=>actor
     const players=g.players.map(p=>({...p,core:legacy(p.core),units:p.units.map(legacy)}))
     hash.update(JSON.stringify([d.orders,bot.orders,shots,g.tick,players,g.status]))
   }
 }
}
// Captured with the original whole-wave lab before extracting tick().
assert.equal(hash.digest('hex'),'5abc61b8907189ca39c897f1d4d632ca62d956ade90cdde1af6de7357f7beb67')
console.log('All grant pairs and 13 openings match the original lab replay')
