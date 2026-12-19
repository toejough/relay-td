import './running-lab.mjs'
import './running-config.js'
import './sandbox-weights.js'
import './sandbox.js'
import {sandboxSource} from './sandbox-network.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.equal(readFileSync(new URL('sandbox-weights.js',import.meta.url),'utf8'),sandboxSource())
const S=Sandbox
assert.deepEqual([S.core,S.tower,S.mob].map(S.cost),[13,5,5])
const g=S.setup(),us=g.players[0]
assert(g.orders.length>0)
const a=S.buy(g,0,S.mob,'Mob')
const fast={...S.mob,speed:10}
assert.equal(S.quote(g,a,fast).cost,10)
assert.equal(us.cash,35)
assert(S.edit(g,a,fast))
assert.equal(us.cash,25)
assert.equal(S.cost(a.spec),14)
const b=S.buy(g,0,a.spec,'Fast')
const c=S.buy(g,0,S.mob,'Mob')
assert.equal(us.cash,6)
assert(!S.buy(g,0,fast,'Fast'))
assert(!S.edit(g,c,fast))
assert.equal(c.spec.speed,1)
assert(S.edit(g,c,{...S.mob,speed:2}))
assert.equal(S.quote(g,c,{...S.mob,speed:3}).cost,1)
assert.equal(S.quote(g,c,{...S.mob,speed:3,power:2}).cost,3)
assert.equal(b.paid.speed,0)
assert.equal(a.paid.speed,1)
assert(!S.edit(g,b,S.mob))
assert(!S.edit(g,us.core,fast))
assert(!S.valid({...fast,speed:11},true))
assert(!S.valid(fast,false))
assert(!S.valid({...S.tower,rate:0},false))
assert(!S.valid({...fast,hp:.5},true))
S.start(g)
assert(!S.edit(g,c,c.spec))
assert(!S.buy(g,0,S.mob,'Mob'))
assert.equal(b.delay,10)
S.tick(g)
assert.equal(a.step,10)
assert.equal(b.step,0)
while(!g.status){assert(g.tick<2000);S.tick(g)}
assert.equal(g.status,4)
assert.equal(us.cash,19)
for(let rate=1;rate<=20;rate++){
 const actor={spec:{...S.mob,rate},step:0,charge:20}
 let hits=0
 for(let i=0;i<200;i++){
   const next=sandboxWeights.step(actor,1,1,840)
   hits+=next.hit
   actor.charge=next.charge
 }
 assert.equal(hits,rate*10)
}
for(const side of [0,1])for(let speed=1;speed<=10;speed++){
 const game=S.setup(40,0)
 game.orders=[]
 const unit=S.buy(game,side,{...S.mob,speed},'Scout')
 S.start(game)
 let hits=0
 while(!game.status){
   assert(game.tick<1000)
   const {x,y}=unit
   S.tick(game,(a,b)=>{if(a===unit&&b.objective)hits++})
   assert(Math.abs(unit.x-x)+Math.abs(unit.y-y)<=speed)
 }
 assert.equal(hits,1)
 assert.equal(game.players[1-side].core.hp,9)
}
const test=S.setup()
const t=S.buy(test,0,S.tower,'Tower',0)
assert(!S.buy(test,0,S.tower,'Tower',0))
assert(S.edit(test,t,{...S.tower,hp:4}))
test.orders=[]
S.start(test);S.tick(test)
assert.equal(S.quote(test,t,{...t.spec,hp:5}).cost,1)
assert.equal(S.quote(test,t,{...t.spec,reach:3}).cost,2)
assert.equal(S.setup(0,0).orders.length,0)
console.log('Sandbox costs, mixed queue, legal edits, cadence, motion, armor and banking passed')
// A fast unit cannot pass a tower without crossing its firing volume.
for(const side of [0,1]){
 const game=S.setup(40,0)
 game.orders=[]
 const target=S.buy(game,side,fast,'Fast')
 const shooter=S.buy(game,1-side,S.tower,'Tower',0)
 S.start(game)
 let hit=false
 while(!game.status){
   assert(game.tick<100)
   S.tick(game,(a,b)=>{if(a===shooter&&b===target)hit=true})
 }
 assert(hit)
 assert.equal(target.hp,0)
}
// Mutually lethal first shots must resolve together.
const simultaneous=S.setup(40,0)
simultaneous.orders=[]
for(const side of [0,1])S.buy(simultaneous,side,{...fast,reach:15,power:10},'Siege')
S.start(simultaneous)
S.tick(simultaneous)
assert.equal(simultaneous.status,3)
