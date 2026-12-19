import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const {policies,groups,starts,reverse}=read('duel-transfer.json')
const pilot=read('duel-orders.json')
const forks=read('duel-order-forks.json')
assert.deepEqual(policies.iris,pilot.selected)
assert.deepEqual(policies.echo,reverse.selected)
assert.deepEqual(policies.iris,policies.echo)
assert.deepEqual(reverse.history.map(x=>x.trials.map(t=>t.weights)),pilot.history.map(x=>x.trials.map(t=>t.weights)))
const seeds=starts.concat(starts.map(s=>8*(s%8)+Math.floor(s/8)))
assert.equal(new Set(seeds).size,8)
assert(!seeds.some(s=>[1,19,37,55,10,28].includes(s)))
assert.equal(groups.length,10)
for(const test of ['assault','paired','hold','fixed','original']){
 for(const role of ['iris','echo']){
  const group=groups.find(x=>x.role===role&&x.test===test)
  assert.equal(group.targets[0],role)
  assert.deepEqual(group.games.map(g=>g.seed),seeds.flatMap(s=>[s,s]))
  for(let i=0;i<group.games.length;i+=2){
   const [a,b]=group.games.slice(i,i+2)
   assert.equal(a.mirror,0)
   assert.deepEqual({...a,mirror:1},b)
   assert(['win','loss','draw','open'].includes(a.result))
   if(a.result==='open')assert.equal(a.round,61)
  }
 }
}
const wins=groups.filter(x=>x.test==='assault').flatMap(x=>x.games.filter(g=>!g.mirror&&g.result==='win').map(g=>[x.role,g]))
assert.equal(forks.length,wins.length)
for(const [i,{role,seed,baseline,forks:events}] of forks.entries()){
 const [expected,game]=wins[i]
 assert.equal(role,expected)
 assert.equal(seed,game.seed)
 for(const field in baseline)assert.equal(baseline[field],game[field])
 for(const e of events){
  assert.notEqual(e.from,e.to)
  assert(e.outcome.round>=e.round)
 }
}
console.log('Matched mutations, disjoint validation starts, mirrored outcomes and replay baselines passed')
