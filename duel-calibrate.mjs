// Iris takes the player seat, Echo the rival seat. Reverse handicaps
// mirror the complete seed grid at equal policy strength.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
const g=model.duel
const limit=30
// Disjoint grid chosen after the presets were locked. Only the two initial
// policy RNG states change. The rest of the model is the shipping graph.
const independent=[25,167,97,117,16,86,111,53,221,10,95,12,237,232,20,109]
if(process.argv[2]==='--run'){
 const [d,intelligence,complexity,holdout]=process.argv.slice(3).map(Number)
 const seeds=holdout>=2?g.audit:holdout?g.validation:g.starts
 const totals={d,intelligence,complexity,holdout,wins:0,losses:0,draws:0,open:0}
 for(const [i,start] of seeds.entries()){
   const f=createCell(g)
   f('reset');f(start)
   if(holdout===3){
     const snap=f.snapshot()
     snap.state[g.keys.indexOf('0seed')]=independent[i%16]
     snap.state[g.keys.indexOf('1seed')]=independent[Math.floor(i/16)]
     f.restore(snap)
   }
   f('difficulty'+d);f('intelligence'+intelligence)
   let s=f('complexity'+complexity)
   assert.equal(s['0baseRate'],40-Math.trunc(d))
   assert.equal(s['1baseRate'],40+Math.trunc(d))
   while(!s.ended&&s.round<=limit)s=f(s.clock?'tick':['0:auto','1:auto'])
   totals[s.draw?'draws':s['0won']?'wins':s['1won']?'losses':'open']++
 }
 console.log(JSON.stringify(totals))
}else{
 const run=promisify(execFile)
 const check=process.argv.includes('--independent')
 const audit=check||process.argv.includes('--audit')
 const validate=audit||process.argv.includes('--validate')
 const jobs=process.argv.includes('--presets')?[0,1,2].flatMap(grid=>Object.values(g.axes.difficulty.presets).map(d=>[d,3,5,grid])):validate?Object.values(g.axes.difficulty.presets).map(d=>[d,3,5,1]):
   Array.from({length:31},(_,d)=>[d,3,5,0])
 if(validate)for(const level of [0,1,2])jobs.push([0,level,5,1])
 if(audit)for(const job of jobs)job[3]=check?3:2
 const results=[]
 async function worker(){
   while(jobs.length){
     const args=jobs.shift()
     const {stdout}=await run(process.execPath,[fileURLToPath(import.meta.url),'--run',...args.map(String)])
     const result=JSON.parse(stdout)
     results.push(result)
     console.error(JSON.stringify(result))
   }
 }
 await Promise.all(Array.from({length:Math.min(16,jobs.length)},worker))
 console.log('handicap,intelligence,complexity,validation,iris_wins,echo_wins,draws,open_at_30,decided_win_pct')
 for(const r of results.sort((a,b)=>a.d-b.d||b.intelligence-a.intelligence||a.holdout-b.holdout)){
   const {d,intelligence,complexity,holdout,wins,losses,draws,open}=r
   console.log([d,intelligence,complexity,holdout,wins,losses,draws,open,wins+losses?(100*wins/(wins+losses)).toFixed(1):''].join())
 }
}
