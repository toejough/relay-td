// Same per-tick transitions for canvas playback and headless training.
globalThis.Running=(()=>{
const net=runningWeights
const {route,sites,start,draft,buy,legal,commit}=Lane
const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const masks={}
function coverage(radius){
 const m=sites[0].map(p=>route.map(q=>+(dist(p,q)<=radius**2)))
 return m.map((a,i)=>({cover:a.reduce((x,y)=>x+y),depth:sites[0][i].x,
   bend:a.slice(13,16).reduce((x,y)=>x+y),weights:m.map(b=>a.reduce((s,x,j)=>s+x*b[j],0))}))
}
function recipes(c){
 const types=Lane.recipes(c)
 Object.assign(types.core,{damage:c.power,rate:c.interval,range:c.coreRange})
 types.tower.range=c.towerRange
 Object.assign(types.mob,{range:c.mobRange,speed:c.speed})
 return types
}
function setup(c,delta=0,types=recipes(c)){
 // One fixed objective and two purchase slots on the current board.
 const {core,tower,mob}=types
 if(!core.objective||tower.objective||mob.objective||core.speed||tower.speed||
    ![1,2].includes(mob.speed)||core.range<mob.range)
   throw Error('Unsupported running configuration')
 const g=start(c,Lane.grants(c,delta),types)
 g.features=masks[tower.range]??=coverage(tower.range)
 return g
}
function plan(g,side,w){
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
function begin(g,orders){
 commit(g,orders)
 // Preserve canonical ordering for target ties and simultaneous shots.
 g.actors=g.players.map(p=>[p.core,...p.units])
 for(const team of g.actors)for(const a of team){
   a.cd=0
   if(a.mobile)a.delay=net.spacing(a.index,g.config.gap)
 }
}
function tick(g,beam){
 if(g.status)return
 g.tick++
 for(const team of g.actors){
   for(const a of team){
     if(a.delay)continue
     let target,best=0
     for(const b of g.actors[1-a.side])if(!b.delay){
       const s=net.rank(a,b,dist(a,b))
       if(s>best){best=s;target=b}
     }
     const shot=net.intent(a,+!!best)
     a.cd=shot.cd
     const move=net.advance(a,target?.objective??0)
     a.step=net.append(a.step,move)
     if(shot.hit){
       target.pending=net.append(target.pending,shot.hit)
       if(beam)beam(a,target,move,g.tick)
     }
   }
 }
 let moving=0
 const objectives=[0,0]
 for(const team of g.actors){
   let keep=0
   for(const a of team){
     a.hp=net.settle(a.hp,a.pending)
     a.pending=0
     if(a.objective)objectives[a.side]=a.hp
     if(!a.hp)continue
     if(a.mobile){
       moving++
       const pos=route[a.side?route.length-1-a.step:a.step]
       a.x=pos.x;a.y=pos.y
       a.delay=net.clock(a.delay)
     }
     team[keep++]=a
   }
   team.length=keep
 }
 for(const p of g.players){
   let keep=0
   for(const a of p.units)if(a.hp)p.units[keep++]=a
   p.units.length=keep
 }
 g.status=net.status(objectives[0],objectives[1],moving)
 if(g.status===4){
   g.round=net.append(g.round,1)
   for(const p of g.players)p.cash=net.balance(p.cash,g.grants[p.side],0)
 }
}
function wave(g,orders,beam){
 begin(g,orders)
 while(!g.status){
   if(g.tick>=2000)throw Error('Unresolved wave')
   tick(g,beam)
 }
}
return {...Lane,recipes,setup,plan,commit:begin,tick,wave}
})()
