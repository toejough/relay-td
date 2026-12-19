// Component snapshots and execution of the compiled Sandbox circuits.
globalThis.Sandbox=(()=>{
 const N=sandboxWeights,L=runningWeights,hz=20
 const basic={hp:1,power:1,reach:1,rate:1,strategic:0,speed:0}
 const core={...basic,hp:10,strategic:1}
 const tower={...basic,reach:2}
 const mob={...basic,speed:1}
 const keys=Object.keys(core)
 const path=Lane.route,end=(path.length-1)*hz
 function position(side,step){
   const t=side?end-step:step,i=Math.floor(t/hz),a=path[i],b=path[i+1]||a
   return {x:a.x*hz+(b.x-a.x)*(t%hz),y:a.y*hz+(b.y-a.y)*(t%hz)}
 }
 const valid=(x,mobile=x?.speed>0)=>x&&keys.every(k=>Number.isSafeInteger(x[k]))&&!!N.valid(x,+mobile)
 // Every site on this map adjoins a route node. Keep this coordinate when a
 // player adds movement so the unit can actually travel to the route.
 const entrances=Lane.sites.map((sites,side)=>sites.map(site=>{
   const index=path.findIndex(p=>Math.abs(p.x-site.x)+Math.abs(p.y-site.y)===1)
   if(index<0)throw Error('Site missing lane entrance')
   return side?end-index*hz:index*hz
 }))
 function location(a,step=a.step,join=a.join){
   const p=position(a.side,step)
   if(!join)return p
   const site=Lane.sites[a.side][a.index]
   return {x:p.x+(site.x-p.x/hz)*join,y:p.y+(site.y-p.y/hz)*join}
 }
 function actor(side,spec,name,index,queued){
   const a={side,index,name,queued,spec:{...spec},mobile:+(spec.speed>0),
     paid:Object.fromEntries(keys.map(k=>[k,0])),max:spec.hp,hp:spec.hp,
     step:index<0?0:entrances[side][index],join:index<0?0:hz,hold:0,
     charge:hz,pending:0,delay:0,radius2:(spec.reach*hz)**2}
   return Object.assign(a,location(a))
 }
 function objectives(p){
   return p.units.reduce((n,a)=>L.append(n,a.spec.strategic),0)
 }
 // The frozen Duel policy expects a single summary of objective damage.
 // Adapt the observation only. No entity has privileged victory status.
 function opponent(g){
   const players=g.players.map(p=>{
     const core={hp:0,max:0}
     for(const a of p.units)if(a.spec.strategic){
       core.hp+=a.hp
       core.max+=a.max
     }
     return {...p,core,units:p.units.filter(a=>a.index>=0&&!a.mobile)}
   })
   return Running.plan({...g,players},1,runningConfig.rival).orders
 }
 function setup(cash=40,income=15){
   if(![cash,income].every(x=>Number.isInteger(x)&&x>=0&&x<=100))throw Error('Use whole numbers from 0 to 100')
   const g=Running.setup({...runningConfig.c,X:cash,Y:N.cost(mob),Z:N.cost(tower),A:core.hp,towerRange:tower.reach})
   g.grants=[income,income]
   g.players=g.players.map(({side,cash})=>({side,cash,serial:1,refund:0,
     units:[{...actor(side,core,'Core',-1,false),id:1}]}))
   // Plan from the last completed board, before either side reveals new orders.
   g.orders=opponent(g)
   return g
 }
 function sources(p){
   return p.units.filter(a=>N.source(a)>0)
 }
 function preferred(p){
   let best=0,chosen
   for(const a of p.units){
     const score=N.source(a)
     if(score>best){best=score;chosen=a}
   }
   return chosen
 }
 function canBuy(g,side,spec,index,source=preferred(g.players[side])){
   const p=g.players[side],mobile=index===-1
   if(g.status!==4||!valid(spec,mobile)||(!mobile&&!Lane.sites[side][index]))return false
   if(mobile&&(!p.units.includes(source)||!N.source(source)))return false
   const occupied=+(!mobile&&p.units.some(a=>a.join&&a.index===index))
   return !!L.legal(p.cash,N.cost(spec),occupied)
 }
 function buy(g,side,spec,name,index=-1,source=preferred(g.players[side])){
   if(!canBuy(g,side,spec,index,source))return
   const p=g.players[side],a=actor(side,spec,name,index,index===-1)
   a.id=++p.serial
   a.spent=N.cost(spec)
   if(a.queued)a.source=source
   p.cash=L.balance(p.cash,0,a.spent)
   p.units.push(a)
   return a
 }
 function quote(g,a,spec){
   const q=N.upgrade(a.spec,spec,a.paid)
   const p=g.players[0]
   q.ok=g.status===4&&p.units.includes(a)&&valid(spec)&&q.valid&&q.cost>0&&!!L.legal(p.cash,q.cost,0)
   return q
 }
 function edit(g,a,spec){
   const q=quote(g,a,spec)
   if(!q.ok)return false
   g.players[0].cash=L.balance(g.players[0].cash,0,q.cost)
   a.spent=L.append(a.spent??0,q.cost)
   a.hp=L.append(a.hp,L.settle(spec.hp,a.spec.hp))
   a.mobile=+(spec.speed>0)
   a.max=spec.hp
   a.spec={...spec}
   a.radius2=(spec.reach*hz)**2
   a.paid=q.paid
   return true
 }
 // Copy the live route attachment once. A released unit has no dependency
 // on its source, including if the source is killed on this same tick.
 function release(a){
   const {step,join,index,x,y}=a.source
   Object.assign(a,{step,join,index,x,y,queued:false})
   delete a.source
 }
 function start(g){
   if(g.status!==4)return
   for(const i of g.orders)buy(g,1,i<0?mob:tower,i<0?'Mob':'Tower',i)
   for(const p of g.players){
     p.refund=0
     let count=0
     for(const a of p.units){
       a.charge=hz
       a.hold=0
       if(a.queued){
         a.delay=N.delay(count++)
         if(N.release(a.delay))release(a)
       }
     }
   }
   g.tick=0
   g.status=0
 }
 function tick(g,beam,death,launch){
   if(g.status)return
   g.tick++
   for(const p of g.players)for(const a of p.units){
     if(a.queued&&N.release(a.delay)){
       release(a)
       launch?.(a)
     }
   }
   // All actors observe the same positions. Settle all damage before
   // counting objectives, including units waiting for their release slot.
   const turns=[]
   for(const p of g.players)for(const a of p.units){
     if(a.queued){turns.push({a});continue}
     let target,best=0,priority=0,goal=a.step
     for(const b of g.players[1-a.side].units){
       if(b.queued)continue
       const rank=N.rank(a,b,(a.x-b.x)**2+(a.y-b.y)**2)
       if(rank>best){best=rank;target=b}
       const guide=N.guide(a,b,end)
       if(guide>priority){priority=guide;goal=end-b.step}
     }
     const next=N.step(a,+!!target,target?.spec.strategic??0,goal)
     if(next.hit){
       target.pending=L.append(target.pending,next.hit)
       beam?.(a,target)
     }
     turns.push({a,next,target})
   }
   for(const {a} of turns){
     a.hp=L.settle(a.hp,a.pending)
     a.pending=0
     if(!a.hp)death?.(a)
   }
   let busy=0
   for(const {a,next,target} of turns){
     if(!a.hp)continue
     if(next){
       a.charge=next.charge
       a.step=next.step
       a.join=next.join
       if(a.mobile)Object.assign(a,location(a))
       if(target)a.hold=N.settled(a.hold,target.spec.strategic,target.hp)
     }else{
       const refund=N.refund(a.source.hp,a.spent)
       if(refund){
         const p=g.players[a.side]
         p.cash=L.append(p.cash,refund)
         p.refund=L.append(p.refund,refund)
         a.hp=0
         continue
       }
       a.delay=L.clock(a.delay)
     }
     busy+=N.busy(a.mobile,a.hold,+!!target)
   }
   for(const p of g.players)p.units=p.units.filter(a=>a.hp)
   g.status=L.status(objectives(g.players[0]),objectives(g.players[1]),busy)
   if(g.status===4){
     g.round=L.append(g.round,1)
     for(const p of g.players)p.cash=L.balance(p.cash,g.grants[p.side],0)
     g.orders=opponent(g)
   }
 }
 return {basic,core,tower,mob,hz,keys,position,location,objectives,sources,preferred,setup,valid,canBuy,buy,quote,edit,start,tick,cost:N.cost}
})()
