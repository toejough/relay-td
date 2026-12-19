import './running-lab.mjs'
import './running-config.js'
import './sandbox-weights.js'
import './sandbox.js'
import {sandboxSource} from './sandbox-network.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.equal(readFileSync(new URL('sandbox-weights.js',import.meta.url),'utf8'),sandboxSource())
const S=Sandbox
assert.deepEqual([S.core,S.tower,S.mob].map(S.cost),[14,5,5])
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
assert(!S.edit(g,us.units[0],fast))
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
 const actor={spec:{...S.mob,rate},step:0,join:0,hold:0,charge:20}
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
   S.tick(game,(a,b)=>{if(a===unit&&b.spec.strategic)hits++})
   assert(Math.abs(unit.x-x)+Math.abs(unit.y-y)<=speed)
 }
 assert.equal(hits,1)
 assert.equal(game.players[1-side].units[0].hp,9)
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

assert.equal(S.cost(S.basic),4)
assert(!S.valid({...S.basic,strategic:2}))
assert(!S.valid({...S.basic,strategic:-1}))
const quiet=()=>{
 const game=S.setup(100,10)
 game.orders=[]
 return game
}
function resolve(game){
 while(!game.status){assert(game.tick<3000,'unresolved wave');S.tick(game)}
}
const moved=quiet()
const start=moved.players[0].units[0]
assert(S.edit(moved,start,{...start.spec,speed:2}))
assert.equal(moved.players[0].cash,97)
const site=S.buy(moved,0,S.basic,'Base',0)
assert.equal(S.quote(moved,site,{...site.spec,strategic:1}).cost,2)
assert(S.edit(moved,site,{...site.spec,strategic:1,speed:1}))
assert.equal(moved.players[0].cash,89)
assert.equal(S.objectives(moved.players[0]),2)
assert(!S.buy(moved,0,S.tower,'Occupied',0))
S.start(moved)
const sy=site.y
S.tick(moved)
assert.equal(start.step,2)
assert.equal(site.y,sy-1)
assert.equal(site.x,40)
resolve(moved)

// A backup in any site can be attacked even at minimum reach and speed 7.
// The shot on the starter leaves a survivor holding until the next wave.
for(const side of [0,1])for(let index=0;index<12;index++){
 const game=quiet(),owner=game.players[side],enemy=1-side
 const spare=S.buy(game,side,{...S.basic,strategic:1},'Spare',index)
 const assault=S.buy(game,enemy,{...S.mob,hp:20,power:10,speed:7},'Assault')
 // Start close to the original objective, past all construction sites.
 S.start(game)
 assault.step=42*S.hz
 Object.assign(assault,S.position(enemy,assault.step))
 resolve(game)
 assert.equal(game.status,4)
 assert.deepEqual(owner.units,[spare])
 assert.equal(S.objectives(owner),1)
 assert.equal(assault.hold,1)
 const recruit=S.buy(game,side,S.mob,'Recruit')
 assert.equal(recruit.source,spare)
 game.orders=[]
 S.start(game)
 assert.deepEqual([recruit.x,recruit.y],[spare.x,spare.y])
 resolve(game)
 assert.equal(spare.hp,0)
 assert.equal(game.status,side+1)
}
// The last surviving Strategic unit may be mobile. It holds after taking
// an objective, carries its position into planning, then resumes the attack.
const convoy=quiet()
const flagship=S.buy(convoy,0,{...S.mob,hp:20,power:12,speed:4,strategic:1},'Flagship')
const decoy=S.buy(convoy,1,{...S.basic,strategic:1},'Outpost',4)
const strike=S.buy(convoy,1,{...S.mob,power:10},'Strike')
S.start(convoy)
flagship.step=4*S.hz
Object.assign(flagship,S.position(0,flagship.step))
strike.step=41*S.hz
Object.assign(strike,S.position(1,strike.step))
S.tick(convoy)
assert.equal(S.objectives(convoy.players[0]),1)
assert.equal(convoy.status,0)
resolve(convoy)
assert.equal(convoy.status,4)
assert.equal(decoy.hp,0)
assert.equal(flagship.hold,1)
assert(convoy.players[0].units.includes(flagship))
convoy.orders=[]
S.start(convoy);resolve(convoy)
assert.equal(convoy.status,2)
// Unreleased Strategic orders are canceled before last-objective evaluation.
const reserves=quiet()
const released=S.buy(reserves,0,S.mob,'First')
const backup=S.buy(reserves,0,{...S.mob,strategic:1},'Last')
assert(S.edit(reserves,backup,{...backup.spec,hp:3}))
assert(S.edit(reserves,backup,{...backup.spec,hp:4}))
S.buy(reserves,1,{...S.mob,reach:15,power:10},'Siege')
S.start(reserves)
S.tick(reserves)
assert.equal(reserves.status,1)
assert.equal(reserves.players[0].refund,10)
assert.equal(reserves.players[0].cash,95)
assert.deepEqual(reserves.players[0].units,[released])
assert(!released.source)

// Two identical designs, independent sources and the same team-wide cadence.
// A source on a site can be moving along the connector on release.
for(const side of [0,1]){
 const game=quiet(),p=game.players[side],home=p.units[0]
 const forward=S.buy(game,side,S.core,'Core',5)
 const ordinary=S.buy(game,side,S.tower,'Core',2)
 assert.equal(S.preferred(p),forward)
 assert.deepEqual(S.sources(p),[home,forward])
 assert(!S.buy(game,side,S.mob,'Invalid',-1,ordinary))
 assert(!S.buy(game,side,S.mob,'Invalid',-1,game.players[1-side].units[0]))
 assert(!S.buy(game,side,S.mob,'Invalid',-1,{...home}))
 const first=S.buy(game,side,{...S.mob,strategic:1},'Mobile',-1,home)
 assert(!S.buy(game,side,S.mob,'Invalid',-1,first))
 const second=S.buy(game,side,S.mob,'Mobile',-1,forward)
 const third=S.buy(game,side,S.mob,'Mobile',-1,home)
 assert.equal(second.source,forward)
 assert.equal(third.source,home)
 S.start(game)
 assert.equal(first.step,0)
 assert.equal(second.delay,10)
 assert.equal(third.delay,20)
 const launches=[]
 while(game.tick<21)S.tick(game,null,null,a=>{
   launches.push([game.tick,a.x,a.y,a.index,a.join])
 })
 assert.deepEqual(launches,[[11,forward.x,forward.y,5,20],[21,home.x,home.y,-1,0]])
 assert(!second.source)
 assert.equal(second.join,9)
 resolve(game)
}
for(const speed of [1,4]){
 const game=quiet(),p=game.players[0]
 const carrier=S.buy(game,0,S.tower,'Carrier',4)
 assert(S.edit(game,carrier,{...carrier.spec,speed,strategic:1}))
 S.buy(game,0,S.mob,'First',-1,p.units[0])
 const second=S.buy(game,0,S.mob,'Second',-1,carrier)
 S.start(game)
 for(let i=0;i<10;i++)S.tick(game)
 const expected=[carrier.x,carrier.y,carrier.step,carrier.join]
 assert.equal(carrier.join,speed===1?10:0)
 let actual
 S.tick(game,null,null,a=>{
   assert.equal(a,second)
   actual=[a.x,a.y,a.step,a.join]
 })
 assert.deepEqual(actual,expected)
 resolve(game)
}
// Cancel only the destroyed source's pending purchases. Keep the original
// release clock and refund once even when the team survives the wave.
const multi=quiet(),defense=multi.players[0],home=defense.units[0]
const spare=S.buy(multi,0,S.core,'Core',0)
const one=S.buy(multi,0,S.mob,'First',-1,home)
const two=S.buy(multi,0,S.mob,'Second',-1,home)
const three=S.buy(multi,0,S.mob,'Third',-1,spare)
assert(S.edit(multi,two,{...two.spec,strategic:1,power:3}))
const before=defense.cash
const blast=S.buy(multi,1,{...S.mob,power:10},'Blast')
S.start(multi)
blast.step=42*S.hz
Object.assign(blast,S.position(1,blast.step))
S.tick(multi)
assert.equal(defense.cash,before+10)
assert(!defense.units.includes(two))
assert(defense.units.includes(one))
assert.equal(three.delay,19)
assert.equal(S.objectives(defense),1)
assert.equal(S.preferred(defense),spare)
resolve(multi)
assert.equal(defense.refund,10)
assert.equal(defense.cash,before+10+10)
console.log('Independent sources, mirrored launches, live positions and full refunds passed')
// On tick 11 the second order releases before a lethal shot. On tick 10
// the same shot must instead refund the reserve and end the game.
for(const lethalTick of [10,11]){
 const game=quiet(),p=game.players[0]
 S.buy(game,0,S.mob,'Lead')
 const reserve=S.buy(game,0,{...S.mob,strategic:1},'Reserve')
 const enemy=S.buy(game,1,{...S.mob,power:10,reach:15},'Siege')
 S.start(game)
 // A released mobile objective has priority over the starting objective.
 enemy.charge=21-lethalTick
 for(let i=1;i<lethalTick;i++)S.tick(game)
 assert.equal(reserve.queued,true)
 S.tick(game)
 if(lethalTick===10){
   assert.equal(game.status,1)
   assert.equal(p.refund,6)
 }else{
   assert.equal(reserve.queued,false)
   assert.equal(reserve.hp,0)
   assert.equal(p.units[0].hp,10)
   assert.equal(p.refund,0)
   assert.equal(S.objectives(p),1)
 }
}
