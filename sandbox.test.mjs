import './running-lab.mjs'
import './running-config.js'
import './sandbox-weights.js'
import './sandbox.js'
import {sandboxSource} from './sandbox-network.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.equal(readFileSync(new URL('sandbox-weights.js',import.meta.url),'utf8'),sandboxSource())
const S=Sandbox
assert.deepEqual([S.core,S.tower,S.mob].map(S.cost),[16,6,6])
const g=S.setup(),us=g.players[0]
assert(g.orders.length>0)
const a=S.buy(g,0,S.mob,'Mob')
const fast={...S.mob,speed:10}
assert.equal(S.quote(g,a,fast).cost,9)
assert.equal(us.cash,34)
assert(S.edit(g,a,fast))
assert.equal(us.cash,25)
assert.equal(S.cost(a.spec),15)
const b=S.buy(g,0,a.spec,'Fast')
const c=S.buy(g,0,S.mob,'Mob')
assert.equal(us.cash,4)
assert(!S.buy(g,0,fast,'Fast'))
assert(!S.edit(g,c,fast))
assert.equal(c.spec.speed,1)
assert(S.edit(g,c,{...S.mob,speed:2}))
assert.equal(S.quote(g,c,{...S.mob,speed:3}).cost,1)
assert.equal(S.quote(g,c,{...S.mob,speed:3,power:2}).cost,3)
assert.equal(S.quote(g,b,S.mob).refund,9)
assert.equal(S.quote(g,a,S.mob).refund,9)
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
 assert.equal(hits,1)
 assert.equal(game.players[1-side].units[0].hp,9)
}
const test=S.setup()
const t=S.buy(test,0,S.tower,'Tower',0)
assert(!S.buy(test,0,S.tower,'Tower',0))
assert(S.edit(test,t,{...t.spec,hp:4}))
test.orders=[]
S.start(test);resolve(test)
assert.equal(S.quote(test,t,{...t.spec,hp:5}).cost,1)
assert.equal(S.quote(test,t,{...t.spec,reach:3}).cost,1)
assert.equal(S.setup(0,0).orders.length,0)
console.log('Sandbox costs, mixed queue, legal edits, cadence, motion, armor and banking passed')
// Mutually lethal first shots must resolve together.
const simultaneous=S.setup(40,0)
simultaneous.orders=[]
for(const side of [0,1])S.buy(simultaneous,side,{...fast,reach:15,power:10},'Siege')
Object.assign(simultaneous.players[1].units[0],S.board[118],{cell:118})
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
// Unreleased Strategic orders are canceled before last-objective evaluation.
const reserves=quiet()
const released=S.buy(reserves,0,S.mob,'First')
const backup=S.buy(reserves,0,{...S.mob,strategic:1},'Last')
assert(S.edit(reserves,backup,{...backup.spec,hp:3}))
assert(S.edit(reserves,backup,{...backup.spec,hp:4}))
S.buy(reserves,1,{...S.mob,reach:15,power:10},'Siege')
Object.assign(reserves.players[1].units[0],S.board[118],{cell:118})
S.start(reserves)
S.tick(reserves)
assert.equal(reserves.status,1)
assert.equal(reserves.players[0].refund,12)
assert.equal(reserves.players[0].cash,94)
assert.deepEqual(reserves.players[0].units,[released])
assert(!released.source)

const wave=g=>{g.orders=[];S.start(g);resolve(g)}
const put=(a,cell)=>Object.assign(a,{cell,to:null,...S.board[cell]})
const settle=(cell,split={reach:1})=>({kind:'settle',cell,split})
const point=cell=>({kind:'point',cell})
const track=target=>({kind:'track',target})
assert.deepEqual(S.travel(S.tower),S.mob)
assert.equal(S.cost(S.travel(S.basic)),6)
assert.equal(S.result(S.mob,settle(2,{reach:2})),undefined)
assert(!S.result(S.mob,settle(2,{reach:-1})))
for(const side of [0,1]){
 const at=i=>side?134-i:i
 const game=quiet(),p=game.players[side],home=p.units[0]
 const t=S.buy(game,side,{...S.tower,hp:4},'Tower',at(17))
 assert(t.queued)
 assert(!S.command(game,t,track(t)))
 assert.equal(S.sources(p).length,1)
 wave(game)
 assert.equal(t.cell,at(17))
 assert.equal(t.mobile,0)
 t.hp-=2
 const budget=p.cash
 assert(S.command(game,t,settle(at(33),{power:1,hp:1}),2))
 assert.equal(p.cash,budget-3)
 assert(!S.command(game,t,settle(at(32),{power:3}),2))
 wave(game)
 assert.deepEqual([t.hp,t.max,t.spec.power,t.spec.speed],[3,5,2,0])
 assert.equal(S.cost(t.spec),13)
 assert(S.command(game,t,settle(at(34))))
 assert.equal(p.cash,budget+5)
 wave(game)
 assert.equal(t.spec.reach,3)
 assert.equal(t.hp,3)
 assert.equal(t.cell,at(34))
 assert(S.command(game,t,settle(at(35))))
 assert(S.command(game,t,point(at(36))))
 wave(game)
 assert.equal(t.spec.reach,3)
 assert.equal(t.spec.speed,1)
 assert.equal(t.cell,at(36))
 assert(S.command(game,t,track(home)))
 assert(S.command(game,home,point(at(25))))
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
     const b=S.buy(g,1-side,S.tower,'Block',at(i))
     put(b,at(i))
     Object.assign(b,{queued:false,spec:S.basic,mobile:0,order:{kind:'hold'}})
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
 assert.equal(hunter.order.kind,'hold')
 assert.equal(hunter.spec.speed,1)
}
const tie=quiet()
for(const side of [0,1]){
 put(tie.players[side].units[0],side?69:65)
 S.buy(tie,side,{...S.tower,hp:4},'Tie',67)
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
 const enemy=S.buy(game,1,{...S.mob,power:10,reach:15},'Siege')
 S.start(game)
 enemy.charge=21-lethalTick
 for(let i=1;i<lethalTick;i++)S.tick(game)
 assert(reserve.queued)
 S.tick(game)
 if(lethalTick===10){
   assert.equal(game.status,1)
   assert.equal(p.refund,8)
 }else{
   assert(!reserve.queued)
   assert.equal(reserve.hp,1)
   assert.equal(p.refund,0)
   assert.equal(S.objectives(p),1)
 }
}
// A canceled order cannot affect a second live source or its slot.
for(const side of [0,1]){
 const g=quiet(),p=g.players[side],home=p.units[0]
 const other=S.buy(g,side,S.core,'Core',side?117:17)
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
 home.pending=10
 S.tick(g)
 assert.equal(p.cash,before+11)
 assert(!p.units.includes(b))
 assert(!a.source)
 assert.equal(c.source,other)
 assert.equal(c.delay,19)
 resolve(g)
 assert.equal(p.refund,11)
 assert.equal(p.cash,before+21)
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
 assert.equal(escort.order.kind,'hold')
 assert.equal(escort.spec.speed,2)
 const position=[escort.x,escort.y]
 wave(game)
 assert.deepEqual([escort.x,escort.y],position)
}
// An interrupted transfer carries no arrival bonus. Movement service
// can resume next wave without a fresh unlock or a second conversion.
const interrupted=quiet()
const traveler=S.buy(interrupted,0,S.tower,'Tower',18)
S.start(interrupted)
traveler.travelTicks=2700
resolve(interrupted)
assert.deepEqual(traveler.spec,S.mob)
wave(interrupted)
assert.deepEqual(traveler.spec,S.tower)
wave(interrupted)
assert.deepEqual(traveler.spec,S.tower)
const fatal=quiet()
const lost=S.buy(fatal,0,S.tower,'Tower',16)
S.start(fatal)
for(let i=0;i<19;i++)S.tick(fatal)
lost.pending=1
S.tick(fatal)
assert(!lost.hp)
assert.deepEqual(lost.spec,S.mob)
console.log('Release boundaries, multiple sources, speed, target loss and interruption passed')
// A modification is refundable once, independently of how the unit was made.
for(const side of [0,1]){
 const g=S.setup(3,0),p=g.players[side],a=p.units[0]
 const refit=changes=>S.edit(g,a,{...a.spec,...changes})
 assert(!refit({strategic:0}))
 assert(refit({speed:1}));assert.equal(p.cash,1)
 assert(!refit({reach:2}))
 assert(refit({speed:2}));assert.equal(p.cash,0)
 assert(refit({speed:0,reach:3}));assert.equal(p.cash,0)
 assert(refit({reach:1}));assert.equal(p.cash,3)
 assert(refit({hp:1}));assert.equal(p.cash,13)
 for(let i=0;i<20;i++){
   assert(refit({speed:4}));assert.equal(p.cash,8)
   assert(refit({speed:3}));assert.equal(p.cash,9)
   assert(refit({speed:4}));assert.equal(p.cash,8)
   assert(refit({speed:0}));assert.equal(p.cash,13)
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
const splitOrder=settle(17,{reach:1,power:1})
const pair={...S.mob,speed:2}
const second=S.buy(orders,0,S.core,'Forward',18)
assert.equal(second.spent,17)
wave(orders)
assert.equal(second.spent,16)
assert.equal(team.cash,94)
const waiting=S.buy(orders,0,pair,'Split',-1,start,splitOrder)
assert.equal(waiting.spent,8)
assert(!S.edit(orders,start,{...start.spec,strategic:0}))
assert(S.edit(orders,waiting,waiting.spec,waiting.order,second))
assert(S.edit(orders,start,{...start.spec,strategic:0}))
assert.equal(team.cash,88)
assert(S.command(orders,waiting,point(17)))
assert.equal(team.cash,89)
assert(S.command(orders,waiting,splitOrder))
assert.equal(team.cash,88)
assert(!S.edit(orders,waiting,{...waiting.spec,speed:0}))
wave(orders)
assert.equal(team.cash,98)
assert.equal(waiting.spent,8)
assert(S.edit(orders,waiting,{...S.basic,speed:4}))
assert.equal(team.cash,97)
assert(S.edit(orders,waiting,S.basic))
assert.equal(team.cash,102)
const cancel=quiet(),buyer=cancel.players[0]
S.buy(cancel,0,S.mob,'First')
const pending=S.buy(cancel,0,{...S.mob,speed:4},'Waiting')
assert(S.edit(cancel,pending,pair))
assert(S.command(cancel,pending,splitOrder))
assert.equal(buyer.cash,86)
S.start(cancel)
buyer.units[0].pending=10
S.tick(cancel)
assert.equal(buyer.cash,94)
assert.equal(buyer.refund,8)
const limited=S.setup(7,0)
assert(!S.buy(limited,0,pair,'Too costly',-1,undefined,splitOrder))
assert.equal(limited.players[0].cash,7)
console.log('Refunds, free swaps, damage, source reassignment and settlement escrow passed')
// Compare compiled quotes with an independent sum of the equipped points.
for(const side of [0,1]){
 const g=S.setup(100,0),p=g.players[side],a=p.units[0]
 for(let n=0;n<10000;n++){
   const x={...S.core,speed:n%11,hp:1+n%13,power:1+n%7,rate:1+n%5,reach:1+n%4}
   const expected=S.keys.reduce((s,k)=>s+x[k]+Number(x[k]>S.basic[k]),0)
   const q=S.quote(g,a,x)
   assert.equal(q.cost,expected-a.spent)
   assert(S.edit(g,a,x))
   assert.equal(p.cash+expected,116)
   assert.equal(a.hp,x.hp)
 }
}
