import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {laneSource} from './lane-network.mjs'
import './lane-weights.js'
import './lane.js'
import './lane-config.js'
const {c,offsets,rival}=laneConfig,L=Lane
const report=JSON.parse(readFileSync(new URL('lane-report.json',import.meta.url)))
assert.deepEqual(report.config,laneConfig)
assert.equal(laneSource(),readFileSync(new URL('lane-weights.js',import.meta.url),'utf8'))
assert.equal(offsets.length,101)
for(const [i,x] of offsets.entries()){
 assert.ok(x===-offsets[100-i])
 assert.ok(!i||x>=offsets[i-1])
 assert.equal(report.curve[i].offset,x)
 const {win,loss,draw,open}=report.curve[i]
 assert.equal(win+loss+draw+open,report.starts)
}
const start=()=>L.start(c,[34,34])
const g=start(),d=L.draft(g,0)
assert.ok(L.buy(g,d,1))
assert.ok(!L.buy(g,d,1))
for(let i=0;i<3;i++)assert.ok(L.buy(g,d,-1))
assert.equal(d.cash,0)
assert.ok(!L.buy(g,d,-1))
assert.deepEqual(L.plan(g,1,rival),L.plan(start(),1,rival))
assert.equal(laneWeights.legal(7.75,8,0),0)
assert.equal(laneWeights.legal(8,8,0),1)
const a={reach:9,mobile:0,stationary:1,cd:0,damage:c.D,rate:c.E}
for(const pos of [{x:6,y:1},{x:6,y:4},{x:9,y:2}]){
 const dist=(pos.x-6)**2+(pos.y-2)**2
 assert.ok(laneWeights.rank(a,{mobile:1,stationary:0},dist)>0)
}
assert.equal(laneWeights.rank(a,{mobile:1,stationary:0},10),0)
assert.equal(laneWeights.rank(a,a,0),0)
for(let t=0;t<8;t++){
 const action=laneWeights.intent(a,1)
 assert.equal(action.hit,t%c.E?0:c.D)
 a.cd=action.cd
}
assert.equal(laneWeights.status(0,0,2),3)
function round(game,plans){
 L.commit(game,plans)
 const events=[]
 do{
   L.tick(game,(a,b)=>events.push([game.tick,a.side,a.kind,b.kind]))
   assert.ok(game.tick<500)
 }while(!game.status)
 return events
}
const bank=start()
round(bank,[L.draft(bank,0),L.draft(bank,1)])
assert.equal(bank.players[0].cash,68)
assert.equal(bank.round,2)
const seats=new Set(),orders=new Set()
for(const offset of new Set(offsets)){
 const game=L.start(c,L.grants(c,offset))
 for(let n=0;game.status===4&&n<6;n++){
   const plans=[0,1].map(i=>L.plan(game,i,rival))
   for(const d of plans){
     orders.add(d.queue)
     d.orders.filter(i=>i>=0).forEach(i=>seats.add(i))
   }
   const again=structuredClone(game)
   const swapped=structuredClone(game)
   swapped.players.reverse()
   swapped.grants.reverse()
   for(const [side,p] of swapped.players.entries()){
     p.side=side
     for(const a of [p.core,...p.units]){
       a.x=14-a.x;a.y=8-a.y;a.side=side
     }
   }
   const mirror=[0,1].map(i=>L.plan(swapped,i,rival))
   assert.deepEqual(mirror.map(d=>d.orders),plans.map(d=>d.orders).reverse())
   assert.deepEqual(round(game,plans),round(again,plans))
   assert.deepEqual(again,game)
   round(swapped,mirror)
   assert.equal(swapped.status,[0,2,1,3,4][game.status])
   assert.equal(swapped.tick,game.tick)
   assert.deepEqual(swapped.players.map(p=>p.core.hp),game.players.map(p=>p.core.hp).reverse())
 }
}
assert.ok(seats.size>1&&orders.size>1)
console.log('Duel replay, economy, decisions, coverage, cooldown, simultaneous defeat and mirrored seats passed')
