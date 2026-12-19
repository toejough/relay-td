// node breach-study.mjs > breach-report.json
import assert from 'node:assert/strict'
import {arena,xy,grid,field,neighbor,hz} from './breach-lab.mjs'
const bend=[9,10,11].map(x=>[x,2])
const straight=x=>[3,4,5].map(y=>[x,y])
const layouts={open:[],inner:bend.slice(1),middle:[bend[0],bend[2]],outer:bend.slice(0,2),
 sealed:bend,straight:straight(5),overlook:[[5,3]]}
const route=(m,cells)=>{
 const blocked=new Set(cells),scores=field(m.home[1],blocked)
 const path=[m.home[0]]
 while(path.at(-1)!==m.home[1]){
   const to=neighbor(path.at(-1),scores,blocked)
   assert(!path.includes(to))
   path.push(to)
 }
 return path
}
function run(mirror,lane,sites,n,capture=false){
 const m=arena(mirror,lane,capture)
 const canon=i=>m.point(...xy(i))
 const cells=sites.map(([x,y])=>m.point(x,y))
 const planned=route(m,cells)
 const defenders=cells.map((dest,i)=>m.order(1,'D'+i,dest))
 if(cells.length){
   assert.equal(m.wave().status,4)
   for(const a of defenders){
     assert.equal(a.cell,a.dest)
     assert.deepEqual(a.spec,Sandbox.tower)
     assert.equal(a.spent,5)
   }
 }
 const prep=m.events.at(-1)?.[0]??0
 const offset=prep
 const attackers=Array.from({length:n},(_,i)=>m.order(0,'A'+i))
 const result=m.wave()
 const down=m.events.filter(e=>e[1]==='death'&&e[2].startsWith('D'))
 const stops=m.events.filter(e=>e[1]==='blocked')
 const crossed=attackers.filter(a=>a.path.some(i=>cells.includes(i)))
 for(const a of m.actors){
   for(let i=1;i<a.path.length;i++)assert(grid[a.path[i-1]].includes(a.path[i]))
 }
 const firstPass=attackers.flatMap(a=>a.visits.filter(([t,i])=>cells.includes(i)).map(([t])=>t-offset))
 const summary={damage:10-m.actors[1].hp,losses:attackers.filter(a=>!a.hp).length,
   destroyed:down.length,blocked:stops.length,firstBreach:down.length?(down[0][0]-offset)/hz:null,
   crossed:crossed.length,firstPass:firstPass.length?Math.min(...firstPass)/hz:null,seconds:result.steps/hz,stalled:result.status===0}
 const events=m.events.map(([t,type,tag,target,...data])=>[t,type,tag,typeof target==='number'?canon(target):target,...data])
 const paths=m.actors.map(a=>a.path.map(canon))
 return {summary,paths,events,planned:planned.map(canon),prep,frames:m.frames}
}
let pairs=0
function pair(lane,sites,n,capture=false){
 const {frames,...a}=run(false,lane,sites,n,capture)
 const {frames:ignored,...b}=run(true,lane,sites,n,capture)
 // Normalize the enumeration order of simultaneous shots across seats.
 for(const r of [a,b])r.events.sort((x,y)=>x[0]-y[0]||x[2].localeCompare(y[2]))
 assert.deepEqual(a,b)
 assert(!a.summary.stalled)
 pairs++
 return {...a,frames}
}
const cases={}
for(const [key,sites] of Object.entries(layouts)){
 const {frames,...data}=pair(1,sites,12,true)
 cases[key]=data
 if(process.argv.includes('--frames'))data.frames=frames
 const used=data.planned.filter(i=>sites.some(([x,y])=>i===x+y*12))
 assert.equal(used.length,+(sites.length===3))
}
assert(cases.sealed.summary.blocked&&cases.sealed.summary.crossed)
assert(cases.sealed.summary.damage>0)
assert.equal(cases.straight.summary.damage,0)
const sweep={}
for(const [key,sites] of Object.entries({...layouts, ...Object.fromEntries([1,2,3,4,6,7,8].map(x=>['straight'+x,straight(x)]))})){
 sweep[key]=[0,1,2].map(lane=>{
   const rows=Array.from({length:20},(_,i)=>pair(lane,sites,i+1).summary)
   return {lane,damage:rows.map(r=>r.damage),firstKill:rows.findIndex(r=>r.destroyed>0)+1||null,
     firstCross:rows.findIndex(r=>r.crossed>0)+1||null}
 })
}
console.log(JSON.stringify({pairs,hz,layouts,cases,sweep},null,process.argv.includes('--frames')?0:1))
