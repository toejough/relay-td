// ECS runner shared by the offline league and canvas. Neural systems are
// exported by compile.mjs. Route and reach use integer squared distances.
globalThis.Lane=(()=>{
 const net=laneWeights
 const route=[]
 for(const [x,y] of [[1,1],[13,1],[13,4],[1,4],[1,7],[13,7]]){
   const prev=route.at(-1)
   if(prev)for(let i=1;i<Math.abs(prev.x-x)+Math.abs(prev.y-y);i++)
     route.push({x:prev.x+i*Math.sign(x-prev.x),y:prev.y+i*Math.sign(y-prev.y)})
   route.push({x,y})
 }
 const mirror=p=>({x:14-p.x,y:8-p.y})
 const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
 const field=[2,4,6,8,10,12].map(x=>({x,y:2})).concat([1,3,5,7,9,11].map(x=>({x,y:3})))
 const sites=[field,field.map(mirror)]
 const masks=field.map(p=>route.map(q=>+(dist(p,q)<=9)))
 const features=masks.map((m,i)=>({cover:m.reduce((a,b)=>a+b),depth:field[i].x,
   bend:m.slice(13,16).reduce((a,b)=>a+b),overlap:0}))
 const overlap=masks.map(a=>masks.map(b=>a.reduce((s,x,i)=>s+x*b[i],0)))
 // Recipes define initial components. Kind is only a display label.
 function recipes(c){
   return {
     core:{kind:'core',objective:1,speed:0,hp:c.A,damage:0,rate:1,range:0,cost:0},
     tower:{kind:'tower',objective:0,speed:0,hp:c.B,damage:c.D,rate:c.E,range:3,cost:c.Z},
     mob:{kind:'mob',objective:0,speed:1,hp:c.C,damage:c.F,rate:c.G,range:2,cost:c.Y}
   }
 }
 function entity(side,t,index,site=false,delay=0){
   const pos=site?sites[side][index]:route[side?route.length-1:0]
   return {...pos,kind:t.kind,side,index,mobile:+(t.speed>0),stationary:+site,
     speed:t.speed,objective:t.objective,hp:t.hp,max:t.hp,damage:t.damage,
     rate:t.rate,reach:t.range**2,cd:0,delay,step:0,pending:0}
 }
 function start(config,grants,types=recipes(config)){
   const g={config,grants,round:1,tick:0,status:4,types}
   g.players=grants.map((cash,side)=>({cash,side,core:entity(side,types.core,0),units:[]}))
   return g
 }
 function draft(g,side){
   const p=g.players[side],enemy=g.players[1-side]
   return {side,cash:p.cash,own:p.units.length,enemy:enemy.units.length,queue:0,
     hurt:p.core.max-p.core.hp,enemyHurt:enemy.core.max-enemy.core.hp,round:g.round,
     occupied:field.map((_,i)=>+p.units.some(a=>a.index===i)),orders:[]}
 }
 function legal(g,d,i){
   return net.legal(d.cash,(i===-1?g.types.mob:g.types.tower).cost,i===-1?0:d.occupied[i])
 }
 function buy(g,d,i){
   if(!legal(g,d,i))return false
   d.cash=net.balance(d.cash,0,(i===-1?g.types.mob:g.types.tower).cost)
   d.orders.push(i)
   if(i===-1)d.queue=net.append(d.queue,1)
   else {d.own=net.append(d.own,1);d.occupied[i]=1}
   return true
 }
 function plan(g,side,w){
   const d=draft(g,side)
   for(;;){
     const [hold,mob]=net.policy(w,d,features[0])
     let best=hold,choice
     if(legal(g,d,-1)&&mob>best){choice=-1;best=mob}
     for(let i=0;i<field.length;i++)if(legal(g,d,i)){
       const b={...features[i],overlap:overlap[i].reduce((v,x,j)=>v+x*d.occupied[j],0)}
       const score=net.policy(w,d,b)[2]
       if(score>best){best=score;choice=i}
     }
     if(choice===undefined)return d
     buy(g,d,choice)
   }
 }
 function commit(g,drafts){
   if(g.status!==4)throw Error('Round closed')
   g.status=0
   g.tick=0
   for(const p of g.players){
     const d=drafts[p.side]
     p.cash=d.cash
     for(const a of p.units)a.cd=0
     for(const i of d.orders)if(i>=0)p.units.push(entity(p.side,g.types.tower,i,true))
     for(let i=0;i<d.queue;i++)p.units.push(entity(p.side,g.types.mob,i,false,net.launch(i)))
   }
 }
 function tick(g,beam){
   if(g.status)return
   g.tick++
   for(const p of g.players){
     const rival=g.players[1-p.side]
     for(const a of p.units){
       if(a.delay)continue
       let target=rival.core,best=net.rank(a,target,dist(a,target))
       for(const b of rival.units){
         if(b.delay)continue
         const score=net.rank(a,b,dist(a,b))
         if(score>best){target=b;best=score}
       }
       const order=net.intent(a,+!!best)
       a.cd=order.cd
       a.step=net.append(a.step,order.move)
       if(order.hit){
         target.pending=net.append(target.pending,order.hit)
         if(beam)beam(a,target)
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
   if(g.status===4){
     g.round=net.append(g.round,1)
     for(const p of g.players)p.cash=net.balance(p.cash,g.grants[p.side],0)
   }
 }
 return {route,sites,recipes,grants:(c,d)=>[net.grant(c.X,-d),net.grant(c.X,d)],start,draft,legal,buy,plan,commit,tick}
})()
