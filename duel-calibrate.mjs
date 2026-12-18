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
// Grids 4–7 refine the Hard split. Grids 8–15 are reserved for the final check.
const grids=[independent,
 [82, 239, 126, 59, 4, 68, 36, 105, 56, 125, 134, 18, 177, 127, 47, 213],
 [43, 1, 155, 31, 40, 169, 50, 163, 54, 121, 24, 225, 244, 149, 104, 243],
 [130, 19, 231, 148, 112, 30, 204, 28, 214, 64, 90, 197, 41, 181, 135, 102],
 [248, 190, 39, 83, 118, 174, 45, 222, 203, 108, 252, 32, 38, 17, 230, 73],
 [168, 241, 235, 157, 249, 85, 92, 106, 180, 218, 250, 210, 228, 66, 160, 94],
 [185, 76, 67, 120, 192, 242, 81, 209, 93, 150, 35, 226, 131, 253, 236, 179],
 [123, 27, 170, 5, 195, 0, 110, 144, 199, 29, 60, 103, 116, 240, 143, 22],
 [122, 182, 75, 154, 137, 184, 220, 234, 140, 151, 215, 223, 3, 51, 139, 205],
 [15, 7, 6, 14, 9, 107, 61, 11, 202, 79, 186, 152, 96, 44, 227, 136],
 [255, 88, 70, 176, 211, 172, 62, 212, 164, 8, 198, 156, 166, 58, 49, 74],
 [188, 189, 77, 101, 72, 23, 219, 78, 207, 52, 99, 165, 65, 132, 175, 91],
 [153, 87, 46, 159, 119, 114, 147, 33, 69, 173, 217, 206, 246, 191, 161, 194]
]
if(process.argv[2]==='--run'){
 const [d,intelligence,complexity,holdout]=process.argv.slice(3).map(Number)
 const seeds=holdout>=2?g.audit:holdout?g.validation:g.starts
 const totals={d,intelligence,complexity,holdout,wins:0,losses:0,draws:0,open:0}
 for(const [i,start] of seeds.entries()){
   const f=createCell(g)
   f('reset');f(start)
   if(holdout>=3){
     const grid=grids[holdout-3]
     const snap=f.snapshot()
     snap.state[g.keys.indexOf('0seed')]=grid[i%16]
     snap.state[g.keys.indexOf('1seed')]=grid[Math.floor(i/16)]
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
 const sweep=process.argv.includes('--sweep')
 const presets=Object.values(g.axes.difficulty.presets)
 const mining=g.axes.complexity.presets.Mining
 const paired=(grids,values)=>grids.flatMap(grid=>values.map(d=>[d,3,mining,grid]))
 const jobs=sweep?paired([0,1,2],[3,3.5,4,4.5,5,5.5,6,6.5,7,8]):
   process.argv.includes('--physical-check')?paired([4,5,6,7],presets):
   process.argv.includes('--fresh')?paired([8,9,10,11,12,13,14,15],presets):
   process.argv.includes('--refine')?paired([4,5,6,7],[3,3.5,4]):
   process.argv.includes('--presets')?paired([0,1,2],presets):
   validate?paired([1],presets):Array.from({length:31},(_,d)=>[d,3,mining,0])
 if(validate)for(const level of [0,1,2])jobs.push([0,level,mining,1])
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
