// Offline sweep. stdout is a portable match archive, stderr is the report.
// Replay a saved experiment with node balance.mjs <matches.jsonl --report
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {playerTargets} from './economy.mjs'
const targets=Object.fromEntries(Object.entries(playerTargets).map(([mode,p])=>[mode,p/100]))
const modes=Object.keys(targets)
const curves=['6,12,18,24','8,16,24,32','10,20,30,40']
const jobs=[]
for(let seed=0;seed<10;seed++)for(const mode of modes){
 for(const growth of curves)jobs.push({seed,mode,growth,smooth:false})
 jobs.push({seed,mode,growth:curves[1],smooth:true})
}
const records=new Map()
const id=({mode,seed,growth,smooth})=>[mode,seed,growth,!!smooth].join('/')
function add(row){
 assert(row.economy==='shared'&&row.iris===4&&row.echo===4)
 assert(row.points[0]===40&&row.lives.length<=20&&(row.lost||row.lives.length===20))
 assert.equal(row.lives.at(-1)===0,!!row.lost)
 assert(!records.has(id(row)))
 records.set(id(row),row)
}
if(process.argv.includes('--report')){
 for(const line of readFileSync(0,'utf8').trim().split('\n'))add(JSON.parse(line))
}else{
 const run=promisify(execFile),queue=jobs.slice()
 async function worker(){
   while(queue.length){
     const {mode,seed,growth,smooth}=queue.shift()
     const {stdout}=await run(process.execPath,[fileURLToPath(new URL('./duel.mjs',import.meta.url)),String(seed),'20',mode],
       {env:{...process.env,ECONOMY:'shared',SMOOTH:String(+smooth),GROWTH:growth,IRIS_CAP:'4',ECHO_CAP:'4'}})
     add(JSON.parse(stdout))
     process.stdout.write(stdout)
   }
 }
 const n=Number(process.env.JOBS??4)
 assert(Number.isInteger(n)&&n>=1&&n<=32)
 await Promise.all(Array.from({length:n},worker))
}
assert.equal(records.size,jobs.length)
const data=jobs.map(job=>{assert(records.has(id(job)));return records.get(id(job))})
const rate=rows=>rows.reduce((n,row)=>n+row.lost,0)/rows.length
function sample(growth,mode,smooth=false){
 return data.filter(r=>r.growth===growth&&(!mode||r.mode===mode)&&!!r.smooth===smooth)
}
// Fit by minimising mean squared error across modes. Never inspect seeds
// 6–9 during selection. Prefer the middle schedule on exact ties.
function fit(modes,target){
 const cost=g=>modes.reduce((sum,m)=>sum+(rate(sample(g,m).filter(r=>r.seed<6))-target)**2,0)
 return [curves[1],curves[0],curves[2]].sort((a,b)=>cost(a)-cost(b))[0]
}
const neutral=fit(modes,.5)
const held=data.filter(r=>!r.smooth&&r.growth===neutral&&r.seed>=6)
console.error('Neutral validation, Iris wins',held.filter(r=>r.lost).length,'/',held.length)
console.error('Shared neutral candidate',neutral)
for(const mode of modes){
 for(const role of ['Defender','Attacker']){
   const target=targets[mode],attack=role==='Attacker'
   const g=fit([mode],attack?target:1-target)
   const wins=sample(g,mode).filter(r=>r.seed>=6&&!!r.lost===attack).length
   console.error(mode,role,'target',target,'growth',g,'validation wins',wins,'/ 4')
 }
}
for(const g of curves)for(const smooth of g===curves[1]?[false,true]:[false]){
 const all=sample(g,null,smooth)
 console.error(g,smooth?'smooth':'staged','Iris wins per mode / 10',modes.map(m=>sample(g,m,smooth).filter(r=>r.lost).length),
  'cumulative by waves 5/10/15/20',[5,10,15,20].map(w=>all.filter(r=>r.lost&&r.lives.length<=w).length))
}

const transitions=[[0,0],[0,0]]
for(const stepped of sample(curves[1],null)){
 const smooth=records.get(id({...stepped,smooth:true}))
 transitions[stepped.lost][smooth.lost]++
}
console.error('Paired outcomes, stepped rows and smooth columns, Echo then Iris',transitions)
