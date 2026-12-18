// Matched cross-play with a fixed opponent archive. No inference overrides.
import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {champion} from './duel-policy.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const run=promisify(execFile)
const menus={flat:[4,4,4,4,4,4,4],compute:[4,4,4,4,2,4,2],information:[4,4,4,2,2,2,2],neuron:[4,4,4,4,4,4,2],
  middle:[4,4,4,4,3,4,3],broad:[4,4,4,3,3,3,3],relay:[4,4,4,4,2,4,3],local:[4,4,4,4,4,4,3]}
// Keep order weights identical. Vary the marginal value of computation,
// communication and information to compare different investment strategies.
const archive=[champion,[-9,11,10,-12,-12,-11,3],[-9,11,10,-12,2,-11,3],[-9,11,10,0,1,0,1]].map(a=>[...a.slice(0,7),...champion.slice(7)])
const [mode,menu,left,right]=process.argv.slice(2)
if(!['search','check','mute'].includes(mode))throw Error('Choose search, check or mute')
if(menu){
 const g=compileDuel({prices:menus[menu],policies:[archive[left],archive[right]],mute:[mode==='mute']})
 const result={menu,left:+left,right:+right,w:0,l:0,draw:0,open:0,rounds:0,units:0,processors:0,shared:0,skipped:0}
 for(let k=0;k<8;k++){
   const f=createCell(g)
   f('reset')
   const offset=mode==='search'?1:3
   let s=f((mode==='search'?g.starts:g.validation)[k+8*((k+offset)%8)])
   while(!s.ended&&s.round<=30){
     const old=s
     s=f(s.clock?'tick':['0:auto','1:auto'])
     if(old.clock){
       result.shared+=s['0sharing']
       result.skipped+=s['0coordinated']
     }else{
       for(let i=0;i<g.sites.length+f.graph.mobile.length;i++)if(!old['0hp'+i]&&s['0hp'+i]){
         result.units++
         result.processors+=Number(s['0logic'+i]===2)
         const cost=g.traits.reduce((v,t,j)=>v+s['0'+t+i]*g.prices[j],0)
         if(cost>g.budget)throw Error('over budget')
       }
     }
   }
   result.rounds+=Math.min(s.round,30)
   result[s.draw?'draw':s['0won']?'w':s['1won']?'l':'open']++
 }
 console.log(JSON.stringify(result))
}else{
 const jobs=[]
 for(const m of Object.keys(menus))for(const a of archive.keys())for(const b of archive.keys())
   if(a!==b)jobs.push([m,a,b])
 await Promise.all(Array.from({length:14},async()=>{
   while(jobs.length){
     const args=jobs.shift()
     const {stdout}=await run(process.execPath,[process.argv[1],mode,...args.map(String)])
     process.stdout.write(stdout)
   }
 }))
}
