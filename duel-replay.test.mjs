import assert from 'node:assert/strict'
import {compileDuel} from './duel-network.mjs'
import {recorder,rivals,record,cut,intervene} from './duel-replay.mjs'
import {encounter} from './duel-circuits.mjs'
import './duel-recording.js'
const [demo,full]=duelRecording
const circuits=[rivals.iris,rivals.echo],layout=[[2,3],[14,7]]
assert.deepEqual(record(demo.seed,1,true),demo)
const r=recorder(circuits,{layout}),control=createCell(compileDuel({layout,circuits}))
let s=encounter(r.f,demo.seed)
encounter(control,demo.seed)
const snap=r.f.snapshot(),normal=r.volley(s)
assert.deepEqual(normal.after,control('tick'))
const saved=r.f.snapshot()
const muted=cut(circuits,(_p,_h,_e,src)=>src===0)
const fork=intervene(r,snap,muted)
const altered=structuredClone(circuits)
for(const nodes of altered)for(const n of nodes)for(const edge of n.edges)if(edge[0]===0)edge[1]=0
const reference=createCell(compileDuel({layout,circuits:altered}))
encounter(reference,demo.seed)
assert.deepEqual(fork.after,reference('tick'))
assert.notDeepEqual(normal.after,fork.after)
assert.deepEqual(r.f.snapshot(),saved)
assert.throws(()=>intervene(r,snap,[muted[0],{name:'unknown'}]))
r.f.restore(snap)
assert.deepEqual(r.volley(s),normal)
for(const frame of demo.frames.slice(1))assert.deepEqual(r.f('tick'),control('tick'))
const shots=frames=>frames.flatMap(x=>x.units.flatMap(u=>u.targets)).filter(t=>t.hit).length
assert.equal(shots(full.frames.filter(x=>x.round>=55)),0)
assert.equal(full.orders,39)
assert.equal(shots(full.assault),317)
assert.equal(full.frames.length,474)
// JSON omits optional mobile-only registers on towers. Compare the exported form.
if(process.argv.includes("--full"))assert.deepEqual(JSON.parse(JSON.stringify(record())),full)
console.log('Replay parity, causal fork, isolation, saved targeting and assault traces passed')
