import {setup,plan,wave} from './running-lab.mjs'
import assert from 'node:assert/strict'
const sites=Lane.sites[0].map((_,i)=>i)
const policy=w=>(g,i)=>plan(g,i,w)
function script(order=[],pivot=Infinity,mode='replace'){
 return (g,i)=>{
   const d=Lane.draft(g,i)
   if(g.round<pivot){
     if(mode!=='bank'||g.round===1)for(const site of order)Lane.buy(g,d,site)
     if(mode==='expand')for(const site of sites)Lane.buy(g,d,site)
   }
   if(g.round>=pivot||mode==='mixed'||(mode==='burst'&&g.round%2===0))
     while(Lane.buy(g,d,-1)){}
   return d
 }
}
const rush=script([],1),burst=script([],Infinity,'burst')
function play(c,u,v=rush,{d=0,mirror=false,limit=32,trace=false}={}){
 const g=setup(c,mirror?-d:d),side=+mirror
 const us=g.players[side],them=g.players[1-side],log=[]
 let first=0,total=0,built=0
 for(let r=1;r<=limit;r++){
   const a=u(g,side),b=v(g,1-side)
   built+=a.orders.length-a.queue
   total+=a.queue
   wave(g,mirror?[b,a]:[a,b])
   if(!first&&us.core.hp<c.A)first=r
   if(trace)log.push([a.orders,b.orders,us.core.hp,them.core.hp,a.cash,us.units.filter(t=>t.stationary).map(t=>[t.index,t.hp])])
   if(g.status!==4||r===limit){
     const result=g.status===4?'open':g.status===3?'draw':g.status===side+1?'loss':'win'
     return {result,r,first,hp:us.core.hp,foe:them.core.hp,cash:a.cash,built,total,
       armor:us.units.reduce((n,t)=>n+t.stationary*t.hp,0),log}
   }
 }
}
function both(c,u,v=rush,opts={}){
 const a=play(c,u,v,opts)
 assert.deepEqual(play(c,u,v,{...opts,mirror:true}),a)
 return a
}
const tally=games=>{
 const out={win:0,loss:0,draw:0,open:0}
 for(const a of games)out[a.result]++
 return out
}
// Only for learned policies. The pre-activation ranks are affine in round.
// At the same decision state the same winning score at both ends implies
// the same winner throughout. Integer slopes and bounded observed states
// put every crossing before 1e7. Store ordered tower state for target ties.
function cycle(c,u,v){
 const g=setup(c),seen=new Map()
 let launched=0
 for(let r=1;r<=33;r++){
   const key=JSON.stringify(g.players.map(p=>[p.cash,p.core.hp,p.units.map(a=>[a.index,a.hp])]))
   if(seen.has(key))return launched>seen.get(key)
   seen.set(key,launched)
   const orders=[u(g,0),v(g,1)]
   if([u,v].some((w,i)=>w({...g,round:1e7},i).orders.join()!==orders[i].orders.join()))seen.clear()
   launched+=orders[0].queue+orders[1].queue
   wave(g,orders)
 }
 return false
}
const samplePolicy=pick=>[pick(200)-75,pick(30),pick(50)-22,pick(80)-40,pick(6)-2,pick(6)-2,pick(7)+2,pick(12),
 pick(300)-45,-pick(50)-10,pick(50)-25,pick(60)-30,pick(6)-2,pick(6)-3,pick(7)+2,pick(10),
 pick(25)-9,pick(23)-11,pick(14)-11,pick(40)-20]
export {policy,script,rush,burst,play,both,tally,cycle,samplePolicy}
