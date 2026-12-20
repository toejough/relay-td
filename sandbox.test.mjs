import './running-lab.mjs'
import './running-config.js'
import './sandbox-weights.js'
import './sandbox.js'
import {sandboxSource} from './sandbox-network.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.equal(readFileSync(new URL('sandbox-weights.js',import.meta.url),'utf8'),sandboxSource())
const S=Sandbox
assert.deepEqual([S.core,S.tower,S.mob].map(S.cost),[19,9,10])
const g=S.setup(52),us=g.players[0]
assert(g.orders.length>0)
const a=S.buy(g,0,S.mob,'Mob')
const fast={...S.mob,speed:10}
assert.equal(S.quote(g,a,fast).cost,9)
assert.equal(us.cash,42)
assert(S.edit(g,a,fast))
assert.equal(us.cash,33)
assert.equal(S.cost(a.spec),19)
const b=S.buy(g,0,a.spec,'Fast')
const c=S.buy(g,0,S.mob,'Mob')
assert.equal(us.cash,4)
assert(!S.buy(g,0,fast,'Fast'))
assert(!S.edit(g,c,fast))
assert.equal(c.spec.speed,1)
assert(S.edit(g,c,{...S.mob,speed:2}))
assert.equal(S.quote(g,c,{...S.mob,speed:3}).cost,1)
assert.equal(S.quote(g,c,{...S.mob,speed:3,power:2}).cost,2)
assert.equal(S.quote(g,b,S.mob).refund,9)
assert.equal(S.quote(g,a,S.mob).refund,9)
assert(!S.edit(g,us.units[0],fast))
assert(!S.valid({...fast,speed:11},true))
assert(!S.valid(fast,false))
assert(S.valid({...S.tower,rate:0},false))
assert(!S.valid({...fast,hp:.5},true))
S.start(g)
assert(!S.edit(g,c,c.spec))
assert(!S.buy(g,0,S.mob,'Mob'))
assert.equal(b.delay,10)
S.tick(g)
assert.equal(a.x,10)
assert.equal(b.step,0)
while(!g.status){assert(g.tick<2000);S.tick(g)}
assert.equal(g.status,4)
assert.equal(us.cash,18)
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
 assert.equal(hits,2)
 assert.equal(game.players[1-side].units[0].hp,9)
}
function orderStationary(g,side,design,name,cell){
 return S.buy(g,side,S.rivalTrip(design),name,cell,undefined,{kind:'point',cell,arrival:design})
}
const test=S.setup()
const t=orderStationary(test,0,S.tower,'Tower',0)
assert(!orderStationary(test,0,S.tower,'Tower',0))
assert(S.edit(test,t,{...t.spec,hp:4},{...t.order,arrival:{...S.tower,hp:4}}))
test.orders=[]
S.start(test);resolve(test)
assert.equal(S.quote(test,t,{...t.spec,hp:5}).cost,1)
assert.equal(S.quote(test,t,{...t.spec,reach:3}).cost,1)
assert.equal(S.setup(0,0).orders.length,0)
console.log('Sandbox costs, mixed queue, legal edits, cadence, motion, armor and banking passed')
// Mutually lethal first shots must resolve together.
const simultaneous=S.setup(50,0)
simultaneous.orders=[]
for(const side of [0,1])S.buy(simultaneous,side,{...fast,reach:15,power:11},'Siege')
Object.assign(simultaneous.players[1].units[0],S.board[118],{cell:118})
S.start(simultaneous)
S.tick(simultaneous)
assert.equal(simultaneous.status,3)

assert.equal(S.cost(S.basic),8)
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
// Unreleased Strategic orders are canceled before last-objective evaluation.
const reserves=quiet()
const released=S.buy(reserves,0,S.mob,'First')
const backup=S.buy(reserves,0,{...S.mob,strategic:1},'Last')
assert(S.edit(reserves,backup,{...backup.spec,hp:3}))
assert(S.edit(reserves,backup,{...backup.spec,hp:4}))
S.buy(reserves,1,{...S.mob,reach:15,power:11},'Siege')
Object.assign(reserves.players[1].units[0],S.board[118],{cell:118})
S.start(reserves)
S.tick(reserves)
assert.equal(reserves.status,1)
assert.equal(reserves.players[0].refund,15)
assert.equal(reserves.players[0].cash,90)
assert.deepEqual(reserves.players[0].units,[released])
assert(!released.source)

const wave=g=>{g.orders=[];S.start(g);resolve(g)}
const put=(a,cell)=>Object.assign(a,{cell,to:null,...S.board[cell]})
const moveTo=(cell,arrival)=>({kind:'point',cell,arrival})
const point=cell=>({kind:'point',cell})
const track=target=>({kind:'track',target})
for(const side of [0,1]){
 const g=S.setup(40,0),p=g.players[side],unit=p.units[0],to=side?104:30
 const order=moveTo(to,S.core)
 const installed=S.adjust(unit.spec,'speed',1),powered=S.adjust(installed,'speed',1)
 assert.deepEqual([unit.spec,installed,powered].map(x=>S.movementGap(x)),[2,1,0])
 assert(!S.buy(g,side,S.tower,'Tower',to))
 assert(!S.buy(g,side,installed,'Inactive',to))
 assert(!S.command(g,unit,order))
 assert(!S.command(g,unit,order,installed))
 assert.equal(p.cash,40)
 assert.equal(S.quote(g,unit,{...powered,hp:9},order).pay,1)
 assert(S.command(g,unit,order,powered))
 assert.deepEqual([p.cash,unit.spec.hp],[38,10])
 wave(g)
 assert.deepEqual([p.cash,unit.spec.hp,unit.spec.speed],[40,10,0])
 const zero=S.setup(0,0),u=zero.players[side].units[0]
 assert(!S.command(zero,u,order,powered))
 assert(S.command(zero,u,order,{...powered,hp:8}))
 assert.equal(zero.players[side].cash,0)
}
const borrowed=S.rivalTrip(S.tower)
assert.deepEqual([borrowed.hp,borrowed.power,borrowed.reach,borrowed.speed],[0,0,2,1])
assert(S.equipped(borrowed,'hp')&&S.equipped(borrowed,'power'))
assert.equal(S.cost(S.rivalTrip(S.basic)),8)
assert.equal(S.rivalTrip(S.core).hp,8)
assert.equal(S.rivalTrip({...S.core,speedEquipped:1}).hp,9)
assert.equal(S.rivalTrip(S.core,9).hp,9)
assert.equal(S.rivalTrip(S.core,9).power,0)
assert.equal(S.cost(S.rivalTrip({...S.empty,strategic:1})),4)
assert.equal(S.cost(S.rivalTrip(S.mob)),S.cost(S.mob))
assert.equal(S.result(S.mob,moveTo(2,{...S.mob,reach:16})),undefined)
assert(!S.result(S.mob,moveTo(2,{...S.mob,reach:-1})))
for(const side of [0,1]){
 const g=S.setup(40,0),p=g.players[side],unit=p.units[0]
 const to=side?104:30,trip=S.rivalTrip(unit.spec)
 assert.equal(S.quote(g,unit,trip,moveTo(to,{...S.core,hp:11})).pay,1)
 assert(S.command(g,unit,moveTo(to,S.core),trip))
 assert.deepEqual([unit.spec.hp,p.cash],[8,40])
 wave(g)
 assert.deepEqual([unit.cell,unit.spec.hp,p.cash],[to,10,40])
 const poor=S.setup(0,0),anchor=poor.players[side].units[0]
 anchor.hp=1
 const safe=S.rivalTrip(anchor.spec,anchor.max-anchor.hp)
 assert.equal(safe.hp,10)
 assert.equal(S.armed(safe),0)
 assert(!S.command(poor,anchor,moveTo(to,{...S.core,hp:11}),safe))
 assert.equal(poor.players[side].cash,0)
}
for(const side of [0,1]){
 const at=i=>side?134-i:i
 const game=quiet(),p=game.players[side],home=p.units[0]
 const t=orderStationary(game,side,{...S.tower,hp:4},'Tower',at(17))
 assert(t.queued)
 assert(!S.command(game,t,track(t)))
 assert.equal(S.sources(p).length,1)
 wave(game)
 assert.equal(t.cell,at(17))
 assert.equal(t.mobile,0)
 t.hp-=2
 const budget=p.cash
 assert(S.command(game,t,moveTo(at(33),{...t.spec,power:2,hp:5}),2))
 assert.equal(p.cash,budget-3)
 assert(!S.command(game,t,moveTo(at(32),{...t.spec,power:51}),2))
 wave(game)
 assert.deepEqual([t.hp,t.max,t.spec.power,t.spec.speed],[4,6,2,0])
 assert.equal(S.cost(t.spec),14)
 assert(S.command(game,t,moveTo(at(34),{...t.spec,reach:3}),1))
 assert.equal(p.cash,budget+6)
 wave(game)
 assert.equal(t.spec.reach,3)
 assert.equal(t.hp,4)
 assert.equal(t.cell,at(34))
 assert(S.command(game,t,moveTo(at(35),{...t.spec,reach:4}),1))
 assert(S.command(game,t,point(at(36)),1))
 wave(game)
 assert.equal(t.spec.reach,3)
 assert.equal(t.spec.speed,1)
 assert.equal(t.cell,at(36))
 assert(S.command(game,t,track(home)))
 assert(S.command(game,home,point(at(25)),1))
 const lead=S.buy(game,side,S.mob,'Lead',at(16),home)
 const late=S.buy(game,side,S.mob,'Late',at(17),home)
 game.orders=[]
 S.start(game)
 for(let i=0;i<10;i++)S.tick(game)
 assert(lead&&!lead.queued&&late.queued)
 const {x,y}=home
 let seen=false
 S.tick(game,null,null,a=>{seen=true;assert.deepEqual([a.x,a.y],[x,y])})
 assert(seen)
 resolve(game)
 assert.equal(home.cell,at(25))
 assert(Math.hypot(t.x-home.x,t.y-home.y)<=20*t.spec.reach)
 assert.equal(t.spec.speed,1)
 wave(game)
 assert.equal(game.tick,1)
 assert(S.command(game,home,point(at(20))))
 wave(game)
 assert(Math.hypot(t.x-home.x,t.y-home.y)<=20*t.spec.reach)
 assert.equal(t.order.target,home)
 // All tile paths respect the two divider edges in both directions.
 for(let i=0;i<135;i++){
   const path=S.route(game,home,i)
   assert.equal(path.at(-1),i)
   for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j],u=Math.min(a,b)
     assert([1,15].includes(Math.abs(a-b)))
     if(Math.abs(a-b)===15)assert(!(u>=30&&u<42||u>=78&&u<90))
   }
 }
 for(const gap of [false,true]){
   const g=quiet(),op=g.players[1-side]
   const blockers=[]
   for(const i of gap?[4,19]:[4,19,34]){
     const b=orderStationary(g,1-side,S.tower,'Block',at(i))
     put(b,at(i))
     Object.assign(b,{queued:false,spec:S.basic,mobile:0,order:{kind:'idle'}})
     blockers.push(b)
   }
   const runner=S.buy(g,side,{...S.mob,hp:30,speed:5},'Siege',at(22))
   const path=S.route(g,g.players[side].units[0],at(22))
   assert.equal(path.some(i=>blockers.some(b=>b.cell===i)),!gap)
   S.start(g)
   while(!g.status){
     assert(g.tick<200)
     S.tick(g)
     assert(!blockers.some(b=>b.hp&&b.cell===runner.cell))
   }
   assert.equal(runner.cell,at(22))
   if(!gap)assert(blockers.some(b=>!b.hp))
 }
 const hunt=quiet(),enemy=hunt.players[1-side].units[0]
 const prey=S.buy(hunt,1-side,S.mob,'Prey',at(18))
 put(enemy,at(19))
 const hunter=S.buy(hunt,side,{...S.mob,hp:10},'Hunter')
 S.start(hunt)
 hunter.order=track(prey)
 resolve(hunt)
 assert(!prey.hp)
 assert.equal(hunter.order.kind,'idle')
 assert.equal(hunter.spec.speed,1)
}
const tie=quiet()
for(const side of [0,1]){
 put(tie.players[side].units[0],side?69:65)
 orderStationary(tie,side,{...S.tower,hp:4},'Tie',67)
}
S.start(tie)
for(let i=0;i<40;i++)S.tick(tie)
for(const p of tie.players)assert.equal(p.units[1].mobile,1)
resolve(tie)
assert(tie.players.flatMap(p=>p.units).filter(a=>a.cell===67&&!a.mobile).length<=1)
console.log('Mirrored traversal, transfer, breach, pursuit, refunds and simultaneous arrivals passed')
for(let speed=1;speed<=10;speed++){
 const g=quiet()
 const a=S.buy(g,0,{...S.mob,speed},'Pace',26)
 S.start(g)
 for(let i=0;i<20;i++)S.tick(g)
 assert.equal(a.x,speed*20)
}
// Release precedes shooting on tick 11. A loss on tick 10 refunds instead.
for(const lethalTick of [10,11]){
 const game=quiet(),p=game.players[0]
 put(game.players[1].units[0],118)
 S.buy(game,0,S.mob,'Lead')
 const reserve=S.buy(game,0,{...S.mob,strategic:1},'Reserve')
 const enemy=S.buy(game,1,{...S.mob,power:11,reach:15},'Siege')
 S.start(game)
 enemy.charge=21-lethalTick
 for(let i=1;i<lethalTick;i++)S.tick(game)
 assert(reserve.queued)
 S.tick(game)
 if(lethalTick===10){
   assert.equal(game.status,1)
   assert.equal(p.refund,12)
 }else{
   assert(!reserve.queued)
   assert.equal(reserve.hp,2)
   assert.equal(p.refund,0)
   assert.equal(S.objectives(p),1)
 }
}
// A canceled order cannot affect a second live source or its slot.
for(const side of [0,1]){
 const g=quiet(),p=g.players[side],home=p.units[0]
 const other=orderStationary(g,side,S.core,'Core',side?117:17)
 assert(!S.buy(g,side,S.mob,'Mob',-1,other))
 wave(g)
 assert.equal(S.sources(p).length,2)
 const a=S.buy(g,side,S.mob,'Mob',side?116:18,home)
 const b=S.buy(g,side,S.mob,'Mob',side?115:19,home)
 const c=S.buy(g,side,S.mob,'Mob',side?114:20,other)
 assert(S.edit(g,b,{...b.spec,power:3,strategic:1}))
 const before=p.cash
 g.orders=[]
 S.start(g)
 home.pending=11
 S.tick(g)
 assert.equal(p.cash,before+14)
 assert(!p.units.includes(b))
 assert(!a.source)
 assert.equal(c.source,other)
 assert.equal(c.delay,19)
 resolve(g)
 assert.equal(p.refund,14)
 assert.equal(p.cash,before+24)
 assert.equal(c.cell,side?114:20)
}
// Target locks track identity even after movement, then stay put on loss.
for(const side of [0,1]){
 const game=quiet(),at=i=>side?134-i:i
 const runner=S.buy(game,1-side,{...S.mob,hp:5},'Runner',at(22))
 S.start(game)
 put(runner,at(18))
 const escort=game.players[side].units[0]
 Object.assign(escort,{spec:{...S.core,speed:2},mobile:1,order:track(runner)})
 resolve(game)
 assert(!runner.hp)
 assert.equal(escort.cell,at(21))
 assert.equal(escort.order.kind,'idle')
 assert.equal(escort.spec.speed,2)
 const position=[escort.x,escort.y]
 wave(game)
 assert.deepEqual([escort.x,escort.y],position)
}
// An interrupted transfer carries no arrival bonus. Movement service
// can resume next wave without a fresh unlock or a second conversion.
const interrupted=quiet()
const traveler=orderStationary(interrupted,0,S.tower,'Tower',18)
S.start(interrupted)
traveler.travelTicks=2700
resolve(interrupted)
assert.deepEqual(traveler.spec,borrowed)
wave(interrupted)
assert.deepEqual(traveler.spec,S.tower)
wave(interrupted)
assert.deepEqual(traveler.spec,S.tower)
const fatal=quiet()
const lost=orderStationary(fatal,0,S.tower,'Tower',16)
S.start(fatal)
for(let i=0;i<19;i++)S.tick(fatal)
lost.pending=2
S.tick(fatal)
assert(!lost.hp)
assert.deepEqual(lost.spec,borrowed)
console.log('Release boundaries, multiple sources, speed, target loss and interruption passed')
// A modification is refundable once, independently of how the unit was made.
for(const side of [0,1]){
 const g=S.setup(3,0),p=g.players[side],a=p.units[0]
 const refit=changes=>S.edit(g,a,{...a.spec,...changes})
 assert(!refit({strategic:0}))
 assert(refit({speed:1}));assert.equal(p.cash,1)
 assert(!refit({reach:3}))
 assert(refit({speed:2}));assert.equal(p.cash,0)
 assert(refit({speed:0,reach:4}));assert.equal(p.cash,0)
 assert(refit({reach:1}));assert.equal(p.cash,3)
 assert(refit({hp:0}));assert.equal(p.cash,14)
 for(let i=0;i<20;i++){
   assert(refit({speed:4}));assert.equal(p.cash,9)
   assert(refit({speed:3}));assert.equal(p.cash,10)
   assert(refit({speed:4}));assert.equal(p.cash,9)
   assert(refit({speed:0}));assert.equal(p.cash,14)
   assert(!refit({speed:0}))
 }
 assert(refit({hp:10}));assert.equal(p.cash,3)
 a.hp=4
 assert(!refit({hp:6}))
 assert(refit({hp:7}));assert.equal(a.hp,1)
 assert(refit({hp:10}));assert.equal(a.hp,4)
 assert.equal(p.cash,3)
}
const orders=quiet(),team=orders.players[0],start=team.units[0]
const splitOrder=moveTo(17,{...S.tower,power:4})
const pair={...S.mob,speed:2}
const second=orderStationary(orders,0,S.core,'Forward',18)
assert.equal(second.spent,19)
wave(orders)
assert.equal(second.spent,19)
assert.equal(team.cash,91)
const waiting=S.buy(orders,0,pair,'Split',-1,start,splitOrder)
assert.equal(waiting.spent,12)
assert(!S.edit(orders,start,{...start.spec,strategic:0}))
assert(S.edit(orders,waiting,waiting.spec,waiting.order,second))
assert(S.edit(orders,start,{...start.spec,strategic:0}))
assert.equal(team.cash,81)
assert(S.command(orders,waiting,point(17)))
assert.equal(team.cash,82)
assert(S.command(orders,waiting,splitOrder))
assert.equal(team.cash,81)
assert(!S.edit(orders,waiting,{...waiting.spec,speed:0}))
wave(orders)
assert.equal(team.cash,91)
assert.equal(waiting.spent,12)
assert(S.edit(orders,waiting,{...S.basic,speed:4}))
assert.equal(team.cash,90)
assert(S.edit(orders,waiting,S.basic))
assert.equal(team.cash,95)
const cancel=quiet(),buyer=cancel.players[0]
S.buy(cancel,0,S.mob,'First')
const pending=S.buy(cancel,0,{...S.mob,speed:4},'Waiting')
assert(S.edit(cancel,pending,pair))
assert(S.command(cancel,pending,splitOrder))
assert.equal(buyer.cash,78)
S.start(cancel)
buyer.units[0].pending=11
S.tick(cancel)
assert.equal(buyer.cash,90)
assert.equal(buyer.refund,12)
const limited=S.setup(11,0)
assert(!S.buy(limited,0,pair,'Too costly',-1,undefined,splitOrder))
assert.equal(limited.players[0].cash,11)
console.log('Refunds, free swaps, damage, source reassignment and settlement escrow passed')
// Compare compiled quotes with an independent sum of the equipped points.
for(const side of [0,1]){
 const g=S.setup(100,0),p=g.players[side],a=p.units[0]
 for(let n=0;n<10000;n++){
   const x={...S.core,speed:n%11,hp:1+n%13,power:1+n%7,rate:1+n%5,reach:1+n%4}
   const expected=S.keys.reduce((s,k)=>s+x[k]+Number(x[k]>0),0)
   const q=S.quote(g,a,x)
   assert.equal(q.cost,expected-a.spent)
   assert(S.edit(g,a,x))
   assert.equal(p.cash+expected,119)
   assert.equal(a.hp,x.hp+1)
 }
}
// Fielded towers can fund repeated trips from existing equipment alone.
for(const side of [0,1]){
 const at=i=>side?134-i:i
 const g=S.setup(14,0)
 const p=g.players[side]
 const defense={...S.basic,hp:7},offense={...S.basic,power:7}
 const travel={...S.mob,speed:5}
 const a=S.buy(g,side,travel,'Switch',-1,undefined,moveTo(at(17),defense))
 wave(g)
 assert.deepEqual(a.spec,defense)
 assert.equal(p.cash,0)
 assert(S.command(g,a,moveTo(at(20),offense),travel))
 wave(g)
 assert.deepEqual(a.spec,offense)
 assert(S.command(g,a,moveTo(at(18),defense),travel))
 wave(g)
 assert.deepEqual(a.spec,defense)
 assert.equal(a.cell,at(18))
 assert.equal(p.cash,0)
 assert.equal(a.mobile,0)
 // First entry into reach lands between tile centers. Zero Movement
 // releases the target. A slower pursuer with new Reach retains it.
 for(const hostile of [false,true])for(const speed of [0,2]){
   const game=quiet(),team=game.players[side]
   const target=game.players[hostile?1-side:side].units[0]
   const seeker=hostile?team.units[0]:S.buy(game,side,S.mob,'Escort')
   if(!hostile){
     Object.assign(seeker,{queued:false})
     delete seeker.source
   }
   put(target,at(19))
   assert(S.command(game,target,point(at(25)),1))
   const transit={...seeker.spec,hp:10,speed:5}
   const arrival={...transit,speed,reach:2}
   assert(S.command(game,seeker,{...track(target),arrival},transit))
   const before=team.cash
   S.start(game)
   for(let i=0;i<14;i++)S.tick(game)
   assert.equal(seeker.spec.speed,5)
   S.tick(game)
   assert.deepEqual(seeker.spec,arrival)
   assert.equal(Math.abs(target.x-seeker.x),20)
   const first=seeker.x
   assert(first%20)
   for(let i=0;i<61;i++)S.tick(game)
   assert.equal(seeker.x===first,!speed)
   assert.equal(seeker.order.target,speed?target:undefined)
   assert.equal(team.cash,before+S.cost(transit)-S.cost(arrival))
   resolve(game)
   assert(!game.status||game.tick<2700)
   if(!hostile){
     assert.equal(game.status,4)
     assert(S.command(game,seeker,moveTo(at(20),transit),transit))
     wave(game)
     assert.equal(seeker.cell,at(20))
   }
 }
}
const damage=quiet(),owner=damage.players[0]
const fragile=S.buy(damage,0,{...S.mob,hp:4},'Fragile',-1,undefined,moveTo(16,{...S.basic,power:10}))
S.start(damage)
fragile.pending=4
resolve(damage)
assert.equal(fragile.hp,1)
assert.equal(fragile.spec.speed,1)
assert.match(fragile.notice,/damage/)
assert.equal(owner.cash,110-S.cost(fragile.spec))
const protect=quiet(),base=protect.players[0].units[0]
assert(!S.command(protect,base,moveTo(17,S.basic),{...S.core,speed:1}))
assert.equal(base.spec.speed,0)
console.log('Two-stage loadouts, repeated refits, first contact, pursuit and damage passed')
// Losing a lock releases only the unspent arrival reserve, once.
const lostLock=quiet(),ally=lostLock.players[0]
const friend=S.buy(lostLock,0,S.mob,'Friend',24)
wave(lostLock)
const saved=ally.cash
const tracker=S.buy(lostLock,0,S.mob,'Track',-1,undefined,
 {...track(friend),arrival:{...S.mob,power:12}})
assert.equal(ally.cash,saved-21)
lostLock.orders=[]
S.start(lostLock)
friend.pending=2
resolve(lostLock)
assert.equal(ally.cash,saved+10-10)
assert.match(tracker.notice,/Target lost/)
assert.equal(tracker.order.kind,'idle')
wave(lostLock)
assert.equal(ally.cash,saved+20-10)
// A source can acquire new launches after the journey was confirmed.
// Recheck dependencies at contact, before giving up Strategic.
const linked=quiet(),side0=linked.players[0],primary=side0.units[0]
orderStationary(linked,0,S.core,'Backup',18)
wave(linked)
assert(S.command(linked,primary,moveTo(16,{...S.core,strategic:0}),{...S.core,speed:5}))
S.buy(linked,0,S.mob,'First',21,primary)
const later=S.buy(linked,0,S.mob,'Second',22,primary)
wave(linked)
assert.match(primary.notice,/queued/)
assert.equal(primary.spec.strategic,1)
assert.equal(later.cell,22)
// Every nonempty subset of the six capabilities has the same price law.
for(let bits=0;bits<64;bits++){
 const spec=Object.fromEntries(S.keys.map((k,i)=>[k,(bits>>i)&1]))
 assert.equal(S.valid(spec),bits!==0)
 assert.equal(S.cost(spec),2*Object.values(spec).filter(Boolean).length)
 assert.equal(S.armed(spec),spec.power*spec.reach*spec.rate)
 assert.equal(S.health(spec),1+spec.hp)
}
for(const side of [0,1]){
 const at=i=>side?134-i:i
 const g=quiet(),p=g.players[side],a=p.units[0],b=g.players[1-side].units[0]
 const beacon={...S.empty,strategic:1}
 assert(!S.buy(g,side,S.empty,'Empty',at(18)))
 assert(!S.edit(g,a,S.empty))
 assert(S.edit(g,a,beacon))
 assert.equal(p.cash,117)
 assert.equal(a.hp,1)
 assert(S.edit(g,b,beacon))
 assert(!S.edit(g,a,S.empty))
 put(b,at(23))
 for(const key of ['power','rate','reach']){
   const partial={...S.core,[key]:0,reach:key==='reach'?0:12}
   assert(S.edit(g,a,partial))
   const location=b.cell
   put(b,at(16))
   wave(g)
   assert.equal(g.tick,1)
   assert.equal(b.hp,1)
   assert.equal(g.status,4)
   put(b,location)
 }
 assert(S.edit(g,a,beacon))
 const courier=S.buy(g,side,{...S.empty,speed:3},'Courier',-1,a,track(b))
 wave(g)
 assert.equal(courier.cell,at(22))
 assert.equal(courier.hp,1)
 assert.equal(b.hp,1)
 // An unarmed courier may be blocked indefinitely without stalling the wave.
 const w=quiet(),wall={...S.empty,hp:4}
 const origin=w.players[1-side].units[0]
 put(origin,at(24))
 for(const i of [4,19,34])assert(orderStationary(w,1-side,wall,'Wall',at(i)))
 wave(w)
 assert(w.players[1-side].units.slice(1).every(t=>!t.mobile&&t.hp===5&&!S.armed(t.spec)))
 const scout=S.buy(w,side,{...S.empty,speed:2},'Scout',at(22))
 wave(w)
 assert.equal(w.status,4)
 assert(w.tick<100)
 assert.equal(scout.cell,at(18))
 wave(w)
 assert.equal(w.tick,1)
 assert(S.edit(w,scout,{...scout.spec,power:5,rate:1,reach:1}))
 wave(w)
 assert.equal(scout.cell,at(22))
 const glass=quiet(),thin=glass.players[side].units[0]
 assert(S.edit(glass,thin,beacon))
 thin.pending=1
 wave(glass)
 assert.equal(thin.hp,0)
 assert.equal(glass.status,side?2:1)
}
console.log('All 64 equipment combinations, unarmed stalls, wall breach and intrinsic HP passed')
// Ownership survives a decrease to zero. Only Unequip returns the slot.
for(const key of S.keys){
 let spec=S.empty
 for(const [action,value,cost] of [[1,0,1],[1,1,2],...(key==='strategic'?[]:[[1,2,3],[-1,1,2]]),[-1,0,1],[0,0,0]]){
   spec=S.adjust(spec,key,action)
   assert.equal(spec[key],value)
   assert.equal(S.equipped(spec,key),+!!cost)
   assert.equal(S.cost(spec),cost)
   assert.equal(S.valid(spec),!!cost)
 }
}
for(let mask=0;mask<729;mask++){
 let code=mask,x=S.empty,price=0
 for(const key of S.keys){
   const n=code%3
   code=Math.floor(code/3)
   price+=n
   for(let j=0;j<n;j++)x=S.adjust(x,key,1)
 }
 assert.equal(S.cost(x),price)
 assert.equal(S.valid(x),mask!==0)
 assert.equal(S.armed(x),x.power*x.reach*x.rate)
 assert.equal(S.health(x),1+x.hp)
 assert.equal(S.cost(JSON.parse(JSON.stringify(x))),price)
}
for(const side of [0,1]){
 const g=S.setup(2,0),p=g.players[side],a=p.units[0]
 const change=delta=>S.edit(g,a,S.adjust(a.spec,'speed',delta))
 assert(change(1))
 assert.equal(p.cash,1)
 assert.equal(a.mobile,0)
 assert(change(1))
 assert.equal(p.cash,0)
 assert.equal(a.mobile,1)
 assert(change(-1))
 assert.equal(p.cash,1)
 assert.equal(a.mobile,0)
 assert(!S.edit(g,a,S.adjust(a.spec,'strategic',-1)))
 assert(change(0))
 assert.equal(p.cash,2)
 const inactive=S.adjust(S.empty,'strategic',1)
 const transit=S.adjust(S.adjust(S.empty,'speed',1),'speed',1)
 const arrived=S.buy(g,side,transit,'Shell',-1,a,moveTo(side?118:16,inactive))
 assert(arrived)
 wave(g)
 assert.equal(S.objectives(p),1)
 assert.equal(S.sources(p).length,1)
 assert.equal(arrived.hp,1)
 assert.equal(arrived.spent,1)
 assert.equal(p.cash,1)
 assert(!S.edit(g,arrived,S.empty))
 assert(S.edit(g,arrived,S.adjust(arrived.spec,'strategic',1)))
 assert.equal(p.cash,0)
 assert.equal(S.sources(p).length,2)
}
console.log('729 slot configurations and inactive-state refunds, arrival and survival passed')

// A reusable design contains only equipment, even across a completed refit.
for(const side of [0,1]){
 const to=side?117:17
 const travel={...S.mob,power:0,powerEquipped:1,speed:3}
 const arrived={...S.tower,rate:2,speedEquipped:1}
 const g=S.setup(40,0),p=g.players[side]
 const a=S.buy(g,side,travel,'Pair',-1,undefined,moveTo(to,arrived))
 const queued=S.blueprint(a)
 assert.deepEqual(queued,{spec:travel,arrival:arrived})
 const invoice=S.invoice(queued.spec,queued)
 assert.equal(invoice.total,11)
 assert.equal(p.cash,29)
 queued.spec.speed=9
 queued.arrival.reach=7
 wave(g)
 assert.deepEqual(S.blueprint(a),{spec:travel,arrival:arrived})
 assert.equal(a.spec.speed,0)
 const copy=S.blueprint(a)
 copy.arrival.speedEquipped=0
 copy.spec.powerEquipped=0
 assert.equal(S.blueprint(a).spec.powerEquipped,1)
 assert.equal(a.spec.speedEquipped,1)
 const small=S.setup(10,0)
 assert(!S.canBuy(small,side,S.mob,-1,undefined,arrived))
 assert(!S.buy(small,side,S.mob,'Short',-1,undefined,moveTo(to,arrived)))
 const refund=S.setup(11,0),cheap={...S.basic,rate:2}
 const b=S.buy(refund,side,travel,'Refund',-1,undefined,moveTo(to,cheap))
 assert.equal(S.invoice(travel,S.blueprint(b)).release,2)
 wave(refund)
 assert.equal(refund.players[side].cash,2)
 assert.deepEqual(S.blueprint(b),{spec:travel,arrival:cheap})
}
console.log('Two-stage blueprint isolation, inactive slots, reserves and refunds passed')

// Both sides send the same Tower and can redirect it without buying another.
for(const side of [0,1]){
 const g=S.setup(40,0),team=g.players[side]
 const at=i=>side?134-i:i
 const order=moveTo(at(18),S.tower)
 const q=S.invoice(S.towerTravel,order)
 assert.deepEqual([q.total,q.reserve,q.release],[9,0,0])
 assert.equal(S.armed(S.towerTravel),0)
 assert.equal(S.equipped(S.towerTravel,'power'),0)
 const tower=S.buy(g,side,S.towerTravel,'Tower',-1,undefined,order)
 const source=tower.source
 assert(tower.queued&&tower.hp===2)
 assert(S.command(g,tower,moveTo(at(19),S.tower)))
 assert.equal(tower.source,source)
 assert.equal(team.units.length,2)
 assert.equal(team.cash,31)
 g.orders=[]
 S.start(g)
 let moving=false
 while(!g.status){
   assert(g.tick<500)
   S.tick(g,a=>{if(a===tower)assert(!tower.mobile)})
   if(tower.mobile){
     assert(!S.armed(tower.spec))
     if(tower.cell!==source.cell)moving=true
   }
 }
 assert(moving)
 assert.deepEqual([tower.cell,tower.hp,tower.spec.power,tower.mobile,team.cash],[at(19),2,1,0,31])
 const trip=S.relocation(tower)
 assert.deepEqual(trip.spec,S.towerTravel)
 assert(S.command(g,tower,moveTo(at(17),trip.arrival),trip.spec))
 assert.equal(tower.cell,at(19))
 wave(g)
 assert.deepEqual([tower.cell,tower.spec,team.cash],[at(17),S.tower,31])
 assert(S.edit(g,tower,{...S.tower,reach:3}))
 assert.equal(S.relocation(tower).spec.speed,0)
}
const rival=S.setup(40,0)
rival.orders=[0]
S.start(rival)
assert.deepEqual(rival.players[1].units[1].spec,S.towerTravel)
console.log('Default Tower parity, travel, redirection, rearming and relocation passed')
