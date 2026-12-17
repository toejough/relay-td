// Paired role benchmarks. Keep JSONL for inspecting individual matches.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {playerTargets,liveGrowth} from './economy.mjs'

const scenarios=['defender','attacker','custom']
const modes=Object.keys(playerTargets)
const jobs=scenarios.flatMap(scenario=>modes.flatMap(mode=>[0,1].flatMap(director=>
 Array.from({length:16},(_,i)=>[scenario,mode,director,32+i]))))

if(process.argv.includes('--report')){
 const runs=new Map()
 for(const line of readFileSync(0,'utf8').trim().split('\n')){
   const g=JSON.parse(line)
   assert(!g.cycle&&g.limit===20&&g.smooth&&g.iris===4&&g.echo===4&&g.growth===liveGrowth.join(','))
   const key=[g.custom?'custom':g.role,g.mode,+g.steering,g.seed].join()
   assert(!runs.has(key),key)
   runs.set(key,g)
 }
 assert.equal(runs.size,jobs.length)
 for(const job of jobs)assert(runs.has(job.join()),job.join())
 console.log('scenario,mode,target_pct,games,off_wins,on_wins,off_pct,on_pct,on_custom_picks,on_waves')
 for(const scenario of scenarios)for(const mode of modes){
   const group=[...runs.values()].filter(g=>(g.custom?'custom':g.role)===scenario&&g.mode===mode)
   const [off,on]=[false,true].map(flag=>group.filter(g=>g.steering===flag))
   const wins=games=>games.filter(g=>Boolean(g.lost)===(g.role==='attacker')).length
   const picks=on.flatMap(g=>g.choices)
   console.log([scenario,mode,playerTargets[mode],on.length,wins(off),wins(on),
     ...[off,on].map(gs=>100*wins(gs)/gs.length),picks.filter(t=>t.startsWith('counter')).length,picks.length].join())
 }
}else{
 const run=promisify(execFile)
 const workers=Number(process.env.JOBS??4)
 assert(Number.isInteger(workers)&&workers>0&&workers<=32)
 async function worker(){
   while(jobs.length){
     const [scenario,mode,director,seed]=jobs.shift()
     const env={...process.env,ROLE:scenario==='custom'?'attacker':scenario,
       LINEUPS:scenario==='custom'?'custom':'offers',DIRECTOR:String(director),
       IRIS_CAP:'4',ECHO_CAP:'4'}
     delete env.GROWTH
     delete env.SMOOTH
     const {stdout}=await run(process.execPath,['duel.mjs',String(seed),'20',mode],{env,cwd:import.meta.dirname})
     process.stdout.write(stdout)
   }
 }
 await Promise.all(Array.from({length:workers},worker))
}
