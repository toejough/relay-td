// Offline A04a search. Only the compiled player can issue waypoints.
// Keep validation starts separate from training and mirror both controllers.
import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {rivals} from './duel-replay.mjs'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
import {writeFileSync} from 'node:fs'
const file=fileURLToPath(import.meta.url)
const run=promisify(execFile)
function play({weights,opponent,seed,mirror,limit,targets=['iris','echo']}){
 if(targets.length!==2||targets.some(name=>!Object.hasOwn(rivals,name)))throw Error('Unknown targeting circuit')
 const pair=(x,y)=>mirror?[y,x]:[x,y]
 const graph=compileDuel({circuits:pair(...targets.map(k=>rivals[k])),redeploy:pair(weights,opponent)})
 const f=createCell(graph)
 f('reset')
 let s=f(graph.validation[mirror?8*(seed%8)+Math.floor(seed/8):seed])
 let ticks=0,shots=0,late=0,last=0,deaths=0,orders=[0,0]
 while(!s.ended&&s.round<=limit&&ticks<3000){
  const pre=s
  s=f(s.clock?'tick':['0:auto','1:auto'])
  if(!pre.clock){
   if(s.clock)for(const p of [0,1])for(const i of f.graph.mobile){
    if(pre[p+'goal'+i]&&pre[p+'goal'+i]===pre[p+'pos'+i]&&s[p+'goal'+i]!==pre[p+'goal'+i])orders[p^mirror]++
   }
   continue
  }
  ticks++
  for(const p of [0,1]){
   deaths+=s[p+'casualties']
   for(const i of [...graph.sites.keys(),...f.graph.mobile])if(s[p+'shot'+i]){
    shots++
    last=pre.round
    if(last>limit-10)late++
   }
  }
 }
 const result=s.draw?'draw':s[mirror+'won']?'win':s[1-mirror+'won']?'loss':'open'
 return {seed,mirror,result,round:s.round,ticks,shots,late,last,deaths,orders}
}
export async function batch(jobs){
 const results=[]
 let cursor=0
 await Promise.all(Array.from({length:8},async()=>{
  while(cursor<jobs.length){
   const i=cursor++
   results[i]=JSON.parse((await run(process.execPath,[file,JSON.stringify(jobs[i])])).stdout)
  }
 }))
 return results
}
export async function train(reverse=false){
 let rng=4321
 const rand=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/2**32)
 const bounds=[16,1,2,2,4,6,6,3,1,48,2,2,2,6,12,12,3,1]
 let parent=Array(18).fill(0)
 const history=[]
 for(const seed of [10,28]){
  const children=Array.from({length:4},()=>parent.map((w,i)=>Math.max(-64,Math.min(64,w+Math.round((2*rand()-1)*bounds[i])))))
  const results=await batch(children.flatMap(weights=>[0,1].map(mirror=>({weights,opponent:parent,seed,mirror,limit:30,targets:reverse?['echo','iris']:['iris','echo']}))))
  const trials=children.map((weights,i)=>{
   const games=results.slice(i*2,i*2+2)
   const score=games.reduce((v,g)=>v+(g.result==='win')-(g.result==='loss'),0)
   return {weights,games,score}
  })
  // If no candidate beats its parent, keep the parent. Activity alone
  // is a diagnostic, never a substitute for winning.
  const best=trials.slice().sort((a,b)=>b.score-a.score)[0]
  if(best.score>0)parent=best.weights
  history.push({seed,trials,parent})
  console.log(JSON.stringify(history.at(-1)))
 }
 const active=history.flatMap(h=>h.trials).sort((a,b)=>b.games[0].orders[0]-a.games[0].orders[0])[0]
 const selected=parent.some(Boolean)?parent:active.weights
 return {history,selected}
}
async function search(){
 const {history,selected}=await train()
 const validation={}
 const assault=Array(18).fill(0)
 assault[0]=1
 assault[9]=64
 for(const [name,weights,opponent] of [['paired',selected,selected],['againstControl',selected,null],['control',null,null],['echoOnly',null,selected],['vsAssault',selected,assault],['assaultVsEcho',assault,selected]]){
  validation[name]=await batch([1,19,37,55].flatMap(seed=>[0,1].map(mirror=>({weights,opponent,seed,mirror,limit:60}))))
  console.log(name,JSON.stringify(validation[name]))
 }
 writeFileSync('duel-orders.json',JSON.stringify({history,selected,validation},null,2)+'\n')
}
if(process.argv[1]===file){
 if(process.argv[2])console.log(JSON.stringify(play(JSON.parse(process.argv[2]))))
 else await search()
}
