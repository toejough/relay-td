// Component snapshots and execution of the compiled Sandbox circuits.
globalThis.Sandbox=(()=>{
 const N=sandboxWeights,L=runningWeights,hz=20
 const core={hp:10,power:1,reach:1,rate:1,speed:0}
 const tower={hp:1,power:1,reach:2,rate:1,speed:0}
 const mob={hp:1,power:1,reach:1,rate:1,speed:1}
 const keys=Object.keys(core)
 const path=Lane.route,end=(path.length-1)*hz
 function position(side,step){
   const t=side?end-step:step,i=Math.floor(t/hz),a=path[i],b=path[i+1]||a
   return {x:a.x*hz+(b.x-a.x)*(t%hz),y:a.y*hz+(b.y-a.y)*(t%hz)}
 }
 const valid=(x,mobile)=>x&&keys.every(k=>Number.isSafeInteger(x[k]))&&!!N.valid(x,+mobile)
 function actor(side,spec,name,index,objective=0){
   const mobile=+(spec.speed>0)
   const point=objective||mobile?position(side,0):Lane.sites[side][index]
   const scale=objective||mobile?1:hz
   return {side,index,name,objective,mobile,spec:{...spec},paid:Object.fromEntries(keys.map(k=>[k,0])),
     x:point.x*scale,y:point.y*scale,max:spec.hp,hp:spec.hp,step:0,charge:hz,pending:0,delay:0,radius2:(spec.reach*hz)**2}
 }
 function setup(cash=40,income=15){
   if(![cash,income].every(x=>Number.isInteger(x)&&x>=0&&x<=100))throw Error('Use whole numbers from 0 to 100')
   const g=Running.setup({...runningConfig.c,X:cash,Y:N.cost(mob),Z:N.cost(tower),A:core.hp,towerRange:tower.reach})
   g.grants=[income,income]
   for(const p of g.players)p.core=actor(p.side,core,'Core',0,1)
   // Plan from the last completed board, before either side reveals new orders.
   g.orders=Running.plan(g,1,runningConfig.rival).orders
   return g
 }
 function canBuy(g,side,spec,index){
   const p=g.players[side],mobile=index===-1
   if(g.status!==4||!valid(spec,mobile)||(!mobile&&!Lane.sites[side][index]))return false
   const occupied=+(!mobile&&p.units.some(a=>!a.mobile&&a.index===index))
   return !!L.legal(p.cash,N.cost(spec),occupied)
 }
 function buy(g,side,spec,name,index=-1){
   if(!canBuy(g,side,spec,index))return
   const p=g.players[side],a=actor(side,spec,name,index)
   p.cash=L.balance(p.cash,0,N.cost(spec))
   p.units.push(a)
   return a
 }
 function quote(g,a,spec){
   const q=N.upgrade(a.spec,spec,a.paid)
   const p=g.players[0]
   q.ok=g.status===4&&p.units.includes(a)&&valid(spec,a.mobile)&&q.valid&&q.cost>0&&!!L.legal(p.cash,q.cost,0)
   return q
 }
 function edit(g,a,spec){
   const q=quote(g,a,spec)
   if(!q.ok)return false
   g.players[0].cash=L.balance(g.players[0].cash,0,q.cost)
   a.hp=L.append(a.hp,L.settle(spec.hp,a.spec.hp))
   a.max=spec.hp
   a.spec={...spec}
   a.radius2=(spec.reach*hz)**2
   a.paid=q.paid
   return true
 }
 function start(g){
   if(g.status!==4)return
   for(const i of g.orders)buy(g,1,i<0?mob:tower,i<0?'Mob':'Tower',i)
   g.teams=g.players.map(p=>[p.core,...p.units])
   for(const team of g.teams){
     let count=0
     for(const a of team){
       a.charge=hz
       if(a.mobile)a.delay=N.delay(count++)
     }
   }
   g.tick=0
   g.status=0
 }
 function tick(g,beam,death){
   if(g.status)return
   g.tick++
   for(const team of g.teams)for(const a of team){
     if(a.delay)continue
     let target,best=0
     for(const b of g.teams[1-a.side]){
       if(b.delay)continue
       const rank=N.rank(a,b,(a.x-b.x)**2+(a.y-b.y)**2)
       if(rank>best){best=rank;target=b}
     }
     const next=N.step(a,+!!target,target?.objective??0,end)
     if(next.hit){
       target.pending=L.append(target.pending,next.hit)
       beam?.(a,target)
     }
     a.charge=next.charge
     a.step=next.step
   }
   let moving=0
   for(const team of g.teams)for(const a of team){
     a.hp=L.settle(a.hp,a.pending)
     a.pending=0
     if(!a.hp){death?.(a);continue}
     if(a.mobile){
       moving++
       a.delay=L.clock(a.delay)
       Object.assign(a,position(a.side,a.step))
     }
   }
   for(const p of g.players){
     p.units=p.units.filter(a=>a.hp)
     g.teams[p.side]=g.teams[p.side].filter(a=>a.hp)
   }
   g.status=L.status(g.players[0].core.hp,g.players[1].core.hp,moving)
   if(g.status===4){
     g.round=L.append(g.round,1)
     for(const p of g.players)p.cash=L.balance(p.cash,g.grants[p.side],0)
     g.orders=Running.plan(g,1,runningConfig.rival).orders
   }
 }
 return {core,tower,mob,hz,keys,position,setup,valid,canBuy,buy,quote,edit,start,tick,cost:N.cost}
})()
