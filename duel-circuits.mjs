import {pathToFileURL} from 'node:url'
// Offline experiment. The harness prepares matched starts and mutates
// genomes between games. The compiled Duel cell owns every action and hit.
import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {writeFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import assert from 'node:assert/strict'

function random(seed){
 let x=seed
 return n=>{
   x=(Math.imul(x,1664525)+1013904223)>>>0
   return Math.floor(x*n/4294967296)
 }
}
const layout=[[2,3],[14,7]]
const empty=()=>({wins:0,losses:0,draws:0,open:0,hp:0,volleys:0})
function add(a,b){for(const k in a)a[k]+=b[k]}
function tally(a,s,p){
 const q=1-p
 a[s.draw?'draws':s[p+'won']?'wins':s[q+'won']?'losses':'open']++
}
// Both seats get the same physical army in opposite orientations.
// Shuffle slot order without moving a body. Every loadout fits 32 points.
export function encounter(cell,seed,permuted=false){
 const g=cell.graph,rand=random(Math.imul(seed+1,2654435761))
 cell('reset')
 cell(g.starts[seed%64])
 const snap=cell.snapshot()
 const set=(key,value)=>{const index=g.keys.indexOf(key);assert(index>=0,key);snap.state[index]=value}
 set('clock',1)
 const count=3+rand(2)
 for(const p of [0,1])set(p+'queue',0)
 for(let n=0;n<count;n++){
   const logic=rand(3),drive=1+rand(2),radio=rand(2)
   const free=32-3*(logic+radio)-4*drive
   const gun=1+rand(Math.min(5,Math.floor(free/4)))
   const armor=Math.min(5,Math.floor((free-4*gun)/4))
   const maxHP=6+4*armor,hp=1+rand(maxHP)
   const pos=22+rand(4)
   const parts={hp,maxHP,drive,gun,armor,logic,radio}
   for(const p of [0,1]){
     const i=g.mobile[permuted?count-1-n:n]
     for(const k of [...g.traits,'hp','maxHP','goal','pos'])
       set(p+k+i,k==='pos'?(p?g.width+1-pos:pos):parts[k]??0)
   }
 }
 cell.restore(snap)
 return cell('sense')
}
export function duel(a,b,seeds,permuted=false){
 const res=empty()
 for(const p of [0,1]){
   const g=compileDuel({circuits:p?[b,a]:[a,b],layout})
   const cell=createCell(g)
   for(const seed of seeds){
     let s=encounter(cell,seed,permuted)
     for(let t=0;s.clock&&!s.ended&&t<128;t++){
       s=cell('tick')
       res.volleys++
     }
     tally(res,s,p)
     for(const i of g.mobile)res.hp+=s[p+'hp'+i]-s[1-p+'hp'+i]
   }
 }
 return res
}
if(!isMainThread)parentPort.on('message',args=>parentPort.postMessage(duel(...args)))

async function search(seed){
 assert(Number.isSafeInteger(seed)&&seed>=0&&seed<=0xffffffff)
 const output=seed===12973?'duel-circuits.json':'duel-circuits-'+seed+'.json'
 const pool=Array.from({length:Math.min(8,availableParallelism())},()=>new Worker(new URL(import.meta.url)))
 const batch=async jobs=>{
   const results=[]
   let next=0
   await Promise.all(pool.map(async worker=>{
     while(next<jobs.length){
       const id=next++
       results[id]=await new Promise((resolve,reject)=>{
         const fail=e=>reject(e)
         worker.once('error',fail)
         worker.once('message',r=>{worker.off('error',fail);resolve(r)})
         worker.postMessage(jobs[id])
       })
     }
   }))
   return results
 }
 try{
   const rand=random(seed)
   const signed=n=>rand(2*n+1)-n
   // Identical random initial wiring for all four populations.
   const initial=Array.from({length:3},(_,h)=>({bias:signed(8),output:signed(3)||1,
     edges:Array.from({length:3},()=>[rand(10+h),signed(3)||1,0])}))
   function mutate(parent,rewire){
     const child=structuredClone(parent)
     for(let m=1+rand(5);m;m--){
       const h=rand(3),node=child[h],edge=node.edges[rand(3)]
       switch(rand(rewire?6:3)){
         case 0:node.bias=signed(16);break
         case 1:node.output=signed(4)||1;break
         case 2:edge[1]=signed(4)||1;break
         case 3:edge[0]=rand(10+h);break
         case 4:edge[2]=rand(2)?signed(9):0;break
         case 5:edge[1]=edge[1]?0:1;break
       }
     }
     return child
   }
   const seeds=(base,n)=>Array.from({length:n},(_,i)=>base+i)
   const history=[]
   const teams=['Iris','Echo']
   let parents=[initial,initial,initial,initial]
   for(let gen=0;gen<10;gen++){
     const groups=parents.map((parent,k)=>[parent,...Array.from({length:5},()=>mutate(parent,k<2))])
     const jobs=[]
     for(const [k,group] of groups.entries()){
       const rivals=[parents[k^1],gen%2?null:parents[(k+2)%4]]
       for(const candidate of group)for(const rival of rivals)
         jobs.push([candidate,rival,seeds(gen*8,8)])
     }
     const results=await batch(jobs)
     parents=groups.map((group,k)=>{
       const scores=group.map((brain,j)=>{
         const score=empty()
         add(score,results[(k*group.length+j)*2])
         add(score,results[(k*group.length+j)*2+1])
         return score
       })
       // Terminal wins and losses alone determine survival. Keep ties.
       const net=j=>scores[j].wins-scores[j].losses
       const best=group.reduce((a,_,j)=>net(j)>net(a)?j:a,0)
       history.push({gen,seat:teams[k%2],wiring:k<2?'mutable':'fixed',best,scores,brain:group[best]})
       return group[best]
     })
     console.log('Generation',gen+1,history.slice(-4).map(x=>x.best))
   }
   const [iris,echo,fixedIris,fixedEcho]=parents
   const rivals={iris,echo,fixedIris,fixedEcho,original:null,initial}
   const pairs=[['iris','echo'],['iris','original'],['echo','original'],['iris','fixedEcho'],['echo','fixedIris'],['fixedIris','original'],['fixedEcho','original'],['iris','initial'],['echo','initial']]
   const scores=await batch(pairs.flatMap(([a,b])=>[false,true].map(reverse=>[rivals[a],rivals[b],seeds(1000,48),reverse])))
   for(const s of scores)assert.equal(s.wins+s.losses+s.draws+s.open,96)
   const validation=pairs.map(([a,b],j)=>({a,b,normal:scores[2*j],reversed:scores[2*j+1]}))
   console.log(JSON.stringify(validation))
   const g=compileDuel({layout,circuits:[iris,echo]})
   writeFileSync(output,JSON.stringify({seed,hash:g.hash,inputs:g.circuitInputs,switches:g.circuitSwitches,rivals,history,validation})+'\n')
 }finally{await Promise.all(pool.map(w=>w.terminate()))}
}
if(isMainThread&&import.meta.url===pathToFileURL(process.argv[1]??'').href)await search(Number(process.argv[2]??12973))
