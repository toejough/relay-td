// Offline, one bend, one tile per second. No live game configuration changes.
import './running-lab.mjs'
import './running-config.js'
import './sandbox-weights.js'
import './sandbox.js'
import {breachNetwork} from './breach-network.mjs'
import assert from 'node:assert/strict'
const S=Sandbox,W=sandboxWeights,L=runningWeights
export const width=12,height=6,hz=S.hz
export const tile=(x,y)=>y*width+x
export const xy=i=>[i%width,Math.floor(i/width)]
const count=width*height,N=breachNetwork(count)
export const grid=Array.from({length:count},(_,i)=>{
 const [x,y]=xy(i)
 const inward=y<height/2?1:-1
 return [[1,0],[-1,0],[0,inward],[0,-inward]].flatMap(([dx,dy])=>{
   const u=x+dx,v=y+dy
   if(u<0||v<0||u>=width||v>=height)return []
   if(x<width-3&&y+v===height-1)return []
   return [tile(u,v)]
 })
})
// Value iteration on the compiled max and edge circuits. Occupied cells
// remain in the graph so a cut has a reachable first obstacle.
const fields=new Map()
export function field(goal,blocked){
 const key=goal+':'+[...blocked.keys()].join(',')
 if(fields.has(key))return fields.get(key)
 let scores=grid.map((_,i)=>N.seed(+(i===goal)))
 for(let depth=0;depth<count;depth++){
   const next=grid.map((links,i)=>links.reduce((v,j)=>N.max(v,N.edge(scores[j],+blocked.has(j))),scores[i]))
   if(next.every((v,i)=>v===scores[i])){
     fields.set(key,next)
     return next
   }
   scores=next
 }
 throw Error('Distance field did not converge')
}
export function neighbor(at,scores,blocked){
 let best=0,to=at
 for(const j of grid[at]){
   const value=N.edge(scores[j],+blocked.has(j))
   if(value>best){best=value;to=j}
 }
 return to
}
const at=(a,i)=>{
 a.cell=i
 a.to=i
 const [x,y]=xy(i)
 a.x=x*hz;a.y=y*hz
}
function stride(a){
 const [x,y]=xy(a.to)
 a.x=N.stride(a.x,Math.sign(x*hz-a.x))
 a.y=N.stride(a.y,Math.sign(y*hz-a.y))
 if(a.x===x*hz&&a.y===y*hz){
   a.cell=a.to
   a.path.push(a.cell)
 }
}
export function arena(mirror=false,lane=1,capture=false,defenseLane=4){
 const g=S.setup(100,0)
 g.orders=[]
 const seat=+mirror
 const point=(x,y)=>tile(x,mirror?height-1-y:y)
 const teams=[g.players[seat],g.players[1-seat]]
 const home=[point(0,lane),point(0,defenseLane)]
 const actors=[],events=[],frames=[]
 let clock=0
 for(const [i,p] of teams.entries()){
   const a=p.units[0]
   a.hp=a.max=a.spec.hp // Original experiment predates intrinsic HP.
   at(a,home[i])
   a.tag=i?'defense':'attack'
   a.path=[a.cell]
   actors.push(a)
 }
 function order(team,tag,dest=null,spec=S.mob,source=teams[team].units[0]){
   assert.equal(spec.speed,1)
   const reserved=dest!==null&&actors.some(a=>a.hp&&a.side===source.side&&(a.dest===dest||(!a.mobile&&a.cell===dest)))
   if(!L.legal(teams[team].cash,S.points(spec),+reserved))return
   // This historical trial used the point-only economy.
   const p=teams[team],cash=p.cash
   p.cash+=S.cost(spec)-S.points(spec)
   const a=S.buy(g,p.side,spec,tag,-1,source)
   p.cash=cash-S.points(spec)
   a.hp=a.max=spec.hp
   a.spent=S.points(spec)
   assert(a,'unaffordable or invalid order')
   Object.assign(a,{tag,dest,path:[],visits:[],origin:source})
   actors.push(a)
   return a
 }
 function event(type,a,...args){events.push([clock,type,a.tag,...args])}
 function launch(a){
   const src=a.origin
   at(a,src.cell)
   // A moving source may be between nodes. Inherit its remaining edge.
   a.x=src.x;a.y=src.y;a.to=src.to
   a.path.push(a.cell)
   a.queued=false
   delete a.source
   event('launch',a,a.cell)
 }
 function wave(limit=hz*90){
   const start=clock
   S.start(g)
   for(const a of actors)if(a.hp&&a.origin&&!a.queued&&!a.path.length)launch(a)
   while(!g.status&&clock-start<limit){
     for(const a of actors)if(a.hp&&a.queued&&W.release(a.delay))launch(a)
     if(capture)frames.push(actors.map(a=>a.hp&&!a.queued?[a.x,a.y,a.hp,a.mobile]:null))
     clock++
     const live=actors.filter(a=>a.hp&&!a.queued)
     const occupied=new Set(live.filter(a=>!a.mobile).map(a=>a.cell))
     const steps=[]
     for(const p of g.players){
       const enemies=live.filter(b=>b.side!==p.side)
       const wall=new Map(enemies.filter(b=>N.block(b.mobile,1)).map(b=>[b.cell,b]))
       for(const a of live.filter(a=>a.side===p.side)){
         const goal=a.dest??home[p===teams[0]?1:0]
         let next=a.to,obstacle
         if(a.mobile&&a.cell===a.to&&a.cell!==goal){
           next=neighbor(a.cell,field(goal,wall),wall)
           obstacle=wall.get(next)
         }
         let best=0,target
         for(const b of enemies){
           const rank=N.rank(a,b,(a.x-b.x)**2+(a.y-b.y)**2)
           const score=N.fireRank(rank,+(obstacle===b))
           if(score>best){best=score;target=b}
         }
         const shot=W.step(a,+!!target,0,0)
         a.charge=shot.charge
         if(shot.hit){
           target.pending=L.append(target.pending,shot.hit)
           event('shot',a,target.tag,shot.hit)
         }
         const move=N.advance(+(!obstacle&&next!==a.cell),+(a.dest===null&&!!target?.spec.strategic),a.mobile)
         if(obstacle&&!obstacle.spec.strategic&&a.last!==obstacle)event('blocked',a,obstacle.tag)
         a.last=obstacle
         steps.push({a,move,next})
       }
     }
     // Fire simultaneously before arrival. A lethal hit prevents conversion.
     for(const a of live){
       a.hp=L.settle(a.hp,a.pending)
       a.pending=0
       if(!a.hp)event('death',a,a.cell)
     }
     for(const {a,move,next} of steps)if(a.hp&&move){
       a.to=next
       stride(a)
       if(a.cell===a.to)a.visits.push([clock,a.cell])
     }
     const arrivals=steps.map(({a})=>a).filter(a=>a.hp&&a.mobile&&a.dest===a.cell&&a.cell===a.to)
     for(const a of arrivals){
       const busy=occupied.has(a.cell)||arrivals.some(b=>a!==b&&a.cell===b.cell)
       const convert=N.arrive(a.hp,1,a.spec.speed,+busy)
       if(!convert)continue
       Object.assign(a.spec,N.transfer(a.spec,convert))
       a.mobile=+(a.spec.speed>0)
       a.radius2=(a.spec.reach*hz)**2
       event('settle',a,a.cell,a.hp,S.points(a.spec))
     }
     let moving=0
     for(const p of g.players){
       for(const a of p.units){
         if(a.queued){
           const refund=W.refund(a.origin.hp,a.spent)
           if(refund){p.cash=L.append(p.cash,refund);a.hp=0;event('refund',a,refund)}
           else a.delay=L.clock(a.delay)
         }
         if(a.hp)moving+=a.mobile
       }
       p.units=p.units.filter(a=>a.hp)
     }
     g.status=L.status(S.objectives(g.players[0]),S.objectives(g.players[1]),moving)
   }
   return {steps:clock-start,status:g.status}
 }
 return {g,teams,order,point,actors,events,frames,wave,home}
}
