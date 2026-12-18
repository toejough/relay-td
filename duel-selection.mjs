// One generation of offline selection. Only marginal values in the compiled
// allocation policy mutate. The game and both choices still run in the cell.
import './weights.js'
import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const traits=model.duel.traits
const run=promisify(execFile)
if(process.argv[2]==='--match'){
 const k=+process.argv[3],validation=process.argv[4]==='test'
 const mutation=traits.map((_,j)=>j===k?7:0)
 const g=compileDuel({allocationBias:[mutation]})
 const score={trait:traits[k]||'baseline',wins:0,losses:0,draws:0,open:0}
 // Matched seeds cycle through all eight starts in each seat.
 for(let i=0;i<8;i++){
   const f=createCell(g)
   f('reset')
   let s=f((validation?g.validation:g.starts)[i+8*((i+1)%8)])
   while(!s.ended&&s.round<=30)s=f(s.clock?'tick':['0:auto','1:auto'])
   score[s.draw?'draws':s['0won']?'wins':s['1won']?'losses':'open']++
 }
 console.log(JSON.stringify(score))
}else{
 const evaluate=async(k,set)=>{
   const {stdout}=await run(process.execPath,[fileURLToPath(import.meta.url),'--match',String(k),set])
   return JSON.parse(stdout)
 }
 const results=await Promise.all([-1,...traits.keys()].map(k=>evaluate(k,'train')))
 const net=x=>x.wins-x.losses
 const best=results.slice(1).sort((a,b)=>net(b)-net(a))[0]
 const validation=await Promise.all([-1,traits.indexOf(best.trait)].map(k=>evaluate(k,'test')))
 console.log(JSON.stringify({results,validation},null,2))
}
