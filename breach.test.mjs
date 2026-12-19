import assert from 'node:assert/strict'
import {arena,grid,xy,tile,field,neighbor,hz} from './breach-lab.mjs'
import {readFileSync} from 'node:fs'
const report=JSON.parse(readFileSync(new URL('breach-report.json',import.meta.url)))
const S=Sandbox
for(const [i,links] of grid.entries())for(const j of links){
 const [x,y]=xy(i),[u,v]=xy(j)
 assert.equal(Math.abs(x-u)+Math.abs(y-v),1)
 assert(x>=9||!(y+v===5&&x===u))
 assert(grid[j].includes(i))
}
// Independent shortest-open-path oracle checks every possible goal and origin
// with each bend occupancy mask. The simulation uses the ReLU field.
for(let mask=0;mask<8;mask++){
 const blocked=new Set([9,10,11].filter((_,i)=>mask&(1<<i)).map(x=>tile(x,2)))
 for(const goal of grid.keys()){
   if(blocked.has(goal))continue
   const scores=field(goal,blocked),dist=new Map([[goal,0]])
   for(const [i,d] of dist)for(const j of grid[i])
     if(!dist.has(j)&&!blocked.has(j))dist.set(j,d+1)
   for(const [i,d] of dist)if(i!==goal)assert.equal(dist.get(neighbor(i,scores,blocked)),d-1)
 }
}
for(const mirror of [false,true]){
 const m=arena(mirror)
 const dest=m.point(10,2)
 const unit=m.order(1,'builder',dest)
 assert.equal(m.order(1,'duplicate',dest),undefined)
 assert.equal(m.wave().status,4)
 assert.deepEqual(unit.spec,S.tower)
 assert.equal(unit.cell,dest)
 assert.equal(m.events.at(-1)[0],(unit.path.length-1)*hz)
 assert.equal(m.events.filter(e=>e[1]==='settle').length,1)
 assert.equal(unit.spent,5)
 const ally=m.order(1,'ally',m.point(10,1))
 assert.equal(m.wave().status,4)
 assert.equal(ally.cell,ally.dest)
 assert.equal(unit.spec.reach,2)
 for(const hp of [1,2]){
   const game=arena(mirror)
   game.order(1,'guard',game.point(5,3))
   game.wave()
   const traveler=game.order(0,'traveler',game.point(7,1),{...S.mob,hp})
   const before=traveler.spent
   assert.equal(game.wave().status,4)
   assert.equal(traveler.hp,hp-1)
   assert.equal(S.points(traveler.spec),before)
   assert.equal(traveler.spec.speed,2-hp)
   assert.equal(traveler.spec.reach,hp)
   assert.equal(game.events.filter(e=>e[1]==='settle'&&e[2]==='traveler').length,hp-1)
 }
 const close=arena(mirror,2,false,3)
 const victim=close.order(1,'exposed',close.point(10,2))
 close.wave()
 assert.equal(victim.hp,0)
 assert.equal(victim.path.length,1)
 const same=arena(mirror)
 const both=[0,1].map(i=>same.order(i,'challenger'+i,same.point(9,2)))
 assert.equal(same.wave().status,4)
 assert(both.filter(a=>a.hp&&!a.mobile).length<=1)
}
const {open,inner,middle,outer,sealed,straight,overlook}=report.cases
assert.equal(open.planned.length-1,21)
assert.deepEqual([open,inner,middle,outer,sealed,straight,overlook].map(r=>r.summary.damage),[10,4,3,10,3,0,0])
assert.equal(sealed.summary.firstBreach,11.05)
assert.equal(sealed.summary.firstPass,13)
assert.equal(sealed.summary.crossed,6)
assert.equal(report.sweep.sealed[1].firstKill,5)
assert.equal(report.sweep.sealed[1].firstCross,7)
console.log('Open-route oracle, contested goals, mirrored travel, transfer, death and breach passed')
