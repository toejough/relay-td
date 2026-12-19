// Offline option 3. Compile the lab graph in a separate namespace.
import {compileFunction} from 'node:vm'
import {laneSource} from './lane-network.mjs'
import './lane-weights.js'
import './lane.js'
import assert from 'node:assert/strict'
const net=compileFunction('return '+laneSource(true),['globalThis'])({})
const {route,sites,start,draft,buy,legal,commit}=Lane
const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const masks={}
function coverage(radius){
 const m=sites[0].map(p=>route.map(q=>+(dist(p,q)<=radius**2)))
 return m.map((a,i)=>({cover:a.reduce((x,y)=>x+y),depth:sites[0][i].x,
   bend:a.slice(13,16).reduce((x,y)=>x+y),weights:m.map(b=>a.reduce((s,x,j)=>s+x*b[j],0))}))
}
export function setup(c,delta=0){
 const g=start(c,Lane.grants(c,delta))
 assert.ok(c.coreRange>=c.mobRange&&c.speed<=2)
 g.features=masks[c.towerRange]??=coverage(c.towerRange)
 g.types.tower.range=c.towerRange
 g.types.mob.range=c.mobRange
 for(const p of g.players)Object.assign(p.core,{damage:c.power,rate:c.interval,reach:c.coreRange**2})
 return g
}
export function plan(g,side,w){
 const d=draft(g,side)
 for(;;){
   const [hold,mob]=net.policy(w,d,{...g.features[0],overlap:0})
   let best=hold,choice
   if(legal(g,d,-1)&&mob>best){choice=-1;best=mob}
   for(let i=0;i<g.features.length;i++)if(legal(g,d,i)){
     const f=g.features[i]
     const score=net.policy(w,d,{...f,overlap:f.weights.reduce((v,x,j)=>v+x*d.occupied[j],0)})[2]
     if(score>best){best=score;choice=i}
   }
   if(choice===undefined)return d
   buy(g,d,choice)
 }
}
export function wave(g,orders,beam){
 commit(g,orders)
 for(const p of g.players){
   p.core.cd=0
   for(const a of p.units)if(a.mobile)a.delay=net.spacing(a.index,g.config.gap)
 }
 while(!g.status){
   if(++g.tick>2000)throw Error('Unresolved wave')
   for(const p of g.players){
     const other=g.players[1-p.side]
     for(let i=-1;i<p.units.length;i++){
       const a=i<0?p.core:p.units[i]
       if(a.delay)continue
       let target=other.core,best=net.rank(a,target,dist(a,target))
       const arrived=+!!best
       for(const b of other.units)if(!b.delay){
         const s=net.rank(a,b,dist(a,b))
         if(s>best){best=s;target=b}
       }
       const shot=net.intent(a,+!!best)
       a.cd=shot.cd
       const move=net.advance(a,arrived,g.config.speed)
       a.step=net.append(a.step,move)
       if(shot.hit){
         target.pending=net.append(target.pending,shot.hit)
         if(beam)beam(a,target,move,g.tick)
       }
     }
   }
   let moving=0
   for(const p of g.players){
     p.core.hp=net.settle(p.core.hp,p.core.pending)
     p.core.pending=0
     let keep=0
     for(const a of p.units){
       a.hp=net.settle(a.hp,a.pending)
       a.pending=0
       if(!a.hp)continue
       if(a.mobile){
         moving++
         const pos=route[p.side?route.length-1-a.step:a.step]
         a.x=pos.x;a.y=pos.y
         a.delay=net.clock(a.delay)
       }
       p.units[keep++]=a
     }
     p.units.length=keep
   }
   g.status=net.status(g.players[0].core.hp,g.players[1].core.hp,moving)
 }
 if(g.status===4){
   g.round=net.append(g.round,1)
   for(const p of g.players)p.cash=net.balance(p.cash,g.grants[p.side],0)
 }
}
