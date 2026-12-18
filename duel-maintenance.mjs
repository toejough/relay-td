// Matched Iris/Echo self-play. Only the compiled maintenance price changes.
// One orientation per distinct seed pair plus four equal-start stress cases.
import './cell.js'
import {champion} from './duel-policy.mjs'
import {compileDuel} from './duel-network.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const [mode='search',group='current',fee,part]=process.argv.slice(2)
if(!['search','check','long'].includes(mode))throw Error('Choose search, check or long')
// Vary component preferences and the local withdrawal coefficients.
// The same compiled decision circuits still choose every purchase and move.
const recon=[10,10,-12,4,-6,12,9,...champion.slice(7,15),4,3,2]
const cautious=[8,6,1,0,-8,11,5,...champion.slice(7,15),3,3,2]
const archive={current:[champion,champion],patrol:[recon,cautious],mixed:[cautious,champion],scout:[recon,champion]}
if(!Object.hasOwn(archive,group))throw Error('Unknown pairing')
if(fee!==undefined){
 const g=compileDuel({maintenance:Number(fee),policies:archive[group]})
 const starts=mode==='long'?g.audit:mode==='check'?g.validation:g.starts
 const limit=mode==='long'?15:group==='current'?30:group==='patrol'?6:12
 const trials=mode==='long'?Array.from({length:8},(_,i)=>i+16*(i+5)):group!=='current'?Array.from({length:8},(_,i)=>i+8*((i+3)%8)):starts.map((_,i)=>i).filter(i=>i%8<Math.floor(i/8)||i%9===0&&i<36)
 for(let j=+part;j<trials.length;j+=mode==='long'?8:4){
   const f=createCell(g),seed=trials[j]
   f('reset')
   let s=f(starts[seed]),paid=0,returns=0,peak=0,dry=0,bought=0,n=0
   while(!s.ended&&s.round<=limit){
     if(++n>30000)throw Error('Unsettled simulation')
     const prior=s
     s=f(s.clock?'tick':['0:auto','1:auto'])
     for(const p of [0,1]){
       peak=Math.max(peak,s[p+'queue'],s[p+'last'])
       if(!prior.clock&&g.actions[s[p+'chosen']-1]==='attack')bought++
       if(prior.round!==s.round){
         paid+=s[p+'lastUpkeep']
         returns+=s[p+'queue']
         if(s[p+'energy']<g.costs.attack)dry++
       }
     }
   }
   console.log(JSON.stringify({mode,group,fee:+fee,seed,result:s.draw?'draw':s['0won']?'iris':s['1won']?'echo':'open',
     rounds:Math.min(s.round,limit),peak,paid,returns,dry,bought}))
 }
}else{
 const run=promisify(execFile)
 const jobs=(mode==='long'?[2,3]:[0,1,2,3,4,6,8,12]).flatMap(n=>Array.from({length:mode==='long'?8:4},(_,i)=>[n,i]))
 await Promise.all(Array.from({length:16},async()=>{
   while(jobs.length){
     const job=jobs.shift()
     const {stdout}=await run(process.execPath,[process.argv[1],mode,group,...job.map(String)])
     process.stdout.write(stdout)
   }
 }))
}
