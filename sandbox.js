// Component snapshots and execution of the compiled Sandbox circuits.
globalThis.Sandbox=(()=>{
 const N=sandboxWeights,L=runningWeights,hz=20
 const empty={hp:0,power:0,reach:0,rate:0,strategic:0,speed:0}
 const basic={hp:1,power:1,reach:1,rate:1,strategic:0,speed:0}
 const core={...basic,hp:10,strategic:1}
 const tower={...basic,reach:2}
 const towerTravel={...tower,...N.towerTravel(tower)}
 const mob={...basic,speed:1}
 const keys=Object.keys(core)
 const cell=(x,y)=>y*15+x
 const board=Array.from({length:135},(_,i)=>({x:i%15*hz,y:Math.floor(i/15)*hz}))
 const links=board.map(({x,y})=>{
   x/=hz;y/=hz
   return [[1,0],[0,1],[0,-1],[-1,0]].flatMap(([dx,dy])=>{
     const edge=Math.min(y,y+dy)
     if(x+dx<0||x+dx>=15||y+dy<0||y+dy>=9||
       dy&&(edge===2&&x<12||edge===5&&x>=3))return []
     return [cell(x+dx,y+dy)]
   })
 })
 const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
 const equipped=(x,k)=>N.equipped(x[k],x[k+'Equipped']??0)
 function adjust(x,k,delta){
   const flag=k+'Equipped'
   const next=N.adjust(x[k],x[flag]??0,delta,+(delta===0))
   return {...x,[k]:next.level,[flag]:next.equipped}
 }
 const valid=(x,mobile=x?.speed>0)=>x&&keys.every(k=>Number.isSafeInteger(x[k])&&[0,1].includes(x[k+'Equipped']??0))&&!!N.valid(x,+mobile)
 function physical(spec){
   return {max:N.health(spec),radius2:(spec.reach*hz)**2,contact2:(N.contactRange(spec)*hz)**2}
 }
 function actor(side,spec,name,index,queued){
   const home=side?119:15
   return {side,index,name,queued,spec:{...spec},mobile:+(spec.speed>0),
     spent:N.cost(spec),hp:N.health(spec),
     cell:home,to:null,...board[home],step:0,order:{kind:'idle'},
     charge:hz,pending:0,delay:0,...physical(spec)}
 }
 // Propagate only changed activations. The score on entering a tile
 // includes its toll, even when the occupied tile is the destination.
 function field(goal,blocks){
   const scores=new Int32Array(board.length),queue=[goal]
   scores[goal]=N.edge(N.seed(1),+blocks.has(goal))
   for(let i=0;i<queue.length;i++){
     const u=queue[i]
     for(const v of links[u]){
       const score=N.edge(scores[u],+blocks.has(v))
       if(score>scores[v]){scores[v]=score;queue.push(v)}
     }
   }
   return scores
 }
 const progress=[15,119].map(home=>field(home,new Set()).map(v=>19999-v))
 function neighbor(a,u,scores){
   const edges=links[u]
   let best=-1,v
   for(let j=0;j<edges.length;j++){
     const i=edges[a.side?edges.length-1-j:j]
     if(scores[i]>best){v=i;best=scores[i]}
   }
   return v
 }
 const obstacles=(g,side)=>new Map(g.players[1-side].units.filter(a=>!a.queued&&N.obstacle(a.mobile,1)).map(a=>[a.cell,a]))
 function route(g,a,goal){
   const blocks=obstacles(g,a.side),scores=field(goal,blocks)
   const path=[a.to??a.cell]
   while(path.at(-1)!==goal&&path.length<=board.length)path.push(neighbor(a,path.at(-1),scores))
   return path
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
   const g=Running.setup({...runningConfig.c,X:cash,Y:N.cost(mob),Z:N.cost(towerTravel),A:N.health(core),towerRange:tower.reach})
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
 function rivalTrip(x,damage=0){
   return {...x,...N.rivalTransfer(x,damage)}
 }
 function result(spec,order){
   const end=order.arrival??spec
   if(valid(spec)&&valid(end))return end
 }
 function snapshot(o){
   return o.arrival?{...o,arrival:{...o.arrival}}:{...o}
 }
 function legalOrder(g,side,a,spec,o){
   const end=result(spec,o)
   if(!end||N.movementGap(spec))return false
   if(o.kind==='track')return o.target!==a&&!o.target?.queued&&g.players.some(p=>p.units.includes(o.target))
   if(o.kind==='point')return Number.isInteger(o.cell)&&!!board[o.cell]&&
     (!!end.speed||!g.players[side].units.some(b=>b!==a&&
       ((!b.mobile&&b.cell===o.cell)||(b.order.cell===o.cell&&!result(b.spec,b.order).speed))))
   return o.kind==='advance'&&!o.arrival
 }
 function invoice(x,o,old=0){
   const end=result(x,o)
   if(!end)return
   const travel=N.cost(x),arrival=N.cost(end)
   const q=N.invoice(old,travel,arrival)
   return {...q,travel,arrival,cost:q.pay-q.refund}
 }
 // Copy equipment only. A completed trip keeps its departure configuration
 // after the live order has been replaced with idle or continued pursuit.
 function blueprint(a){
   if(a.order.arrival)return {spec:{...a.spec},arrival:{...a.order.arrival}}
   if(a.departure)return {spec:{...a.departure},arrival:{...a.spec}}
   return {spec:{...a.spec}}
 }
 // Retarget a committed trip without changing either stage. Only reuse
 // the automatic swap when both halves still match the starter blueprint.
 function relocation(a){
   if(a.departure&&N.sameGear(a.spec,tower)&&N.sameGear(a.departure,towerTravel))
     return {spec:towerTravel,arrival:a.spec}
   return {spec:a.spec,arrival:a.order.arrival??a.spec}
 }
 function canBuy(g,side,spec,index=-1,source=preferred(g.players[side]),arrival){
   const bill=invoice(spec,{arrival})
   if(!bill)return false
   const p=g.players[side]
   return g.status===4&&valid(spec)&&p.units.includes(source)&&!!N.source(source)&&
     !!L.legal(p.cash,bill.total,0)
 }
 function buy(g,side,spec,name,index=-1,source=preferred(g.players[side]),order){
   if(!canBuy(g,side,spec,index,source,order?.arrival))return
   const x=spec
   order??=index<0?{kind:'advance'}:{kind:'point',cell:index,
     arrival:spec}
   if(!legalOrder(g,side,null,x,order))return
   const p=g.players[side],a=actor(side,x,name,-1,true)
   const q=invoice(x,order)
   if(!L.legal(p.cash,q.total,0))return
   Object.assign(a,{id:++p.serial,spent:q.total,source,order:snapshot(order)})
   p.cash=L.balance(p.cash,0,a.spent)
   p.units.push(a)
   return a
 }
 function command(g,a,order,travelSpec=a.spec){
   const x=typeof travelSpec==='object'?travelSpec:{...a.spec,speed:travelSpec}
   if(g.status!==4||!g.players[a.side].units.includes(a)||!legalOrder(g,a.side,a,x,order))return false
   return edit(g,a,x,order)
 }
 function quote(g,a,spec,order=a.order,source=a.source){
   const p=g.players[a.side]
   const changed=keys.some(k=>a.spec[k]!==spec[k]||equipped(a.spec,k)!==equipped(spec,k))||source!==a.source||order!==a.order
   const reset=!spec.speed&&a.mobile
   if(reset)order={kind:'idle'}
   const blocked=a.queued||a.to!==null||g.players.some(team=>team.units.some(b=>
     b!==a&&!b.queued&&!b.mobile&&b.cell===a.cell))
   const state=N.refit(a,spec,objectives(p),+p.units.some(b=>b.queued&&b.source===a),+blocked)
   const q=invoice(spec,order,a.spent)
   const arrival=q&&order.arrival&&N.refit(a,order.arrival,objectives(p),+p.units.some(b=>b.queued&&b.source===a),0)
   const reason=!N.cost(spec)?'Equip at least one capability.':arrival&&!arrival.hp?'Arrival Armor cannot cover existing damage.':
     arrival?.last?'Keep Strategic on arrival.':
     arrival?.busy?'Reassign launches before removing Strategic.':
     !state.hp?'Keep enough Armor to survive existing damage.':
     state.last?'Keep your last Strategic unit.':
     state.busy?'Reassign queued launches first.':
     state.stranded?(a.queued?'Movement required until launch.':'Move to an open tile first.'):
     a.queued&&!sources(p).includes(source)?'Select a live spawn source.':
     !valid(spec)||!q?'Invalid equipment.':''
   return {...q,changed,reason,reset,order,source,hp:state.hp,
     ok:changed&&!reason&&g.status===4&&p.units.includes(a)&&!!L.legal(p.cash,q.pay,0)}
 }
 function edit(g,a,spec,order=a.order,source=a.source){
   const q=quote(g,a,spec,order,source)
   if(!q.ok)return false
   const p=g.players[a.side]
   p.cash=L.balance(p.cash,q.refund,q.pay)
   if(a.queued)a.source=q.source
   if(q.order!==a.order)delete a.departure
   Object.assign(a,{spent:q.total,hp:q.hp,mobile:+(spec.speed>0),...physical(spec),
     spec:{...spec},order:snapshot(q.order),notice:null})
   return true
 }
 // Copy the live route attachment once. A released unit has no dependency
 // on its source, including if the source is killed on this same tick.
 function release(a){
   const {step,cell,to,x,y}=a.source
   Object.assign(a,{step,cell,to,x,y,queued:false})
   delete a.source
 }
 function start(g){
   if(g.status!==4)return
   for(const i of g.orders){
     const t=Lane.sites[1][i]
     const destination=t?cell(t.x,t.y):-1
     const a=i<0?buy(g,1,mob,'Mob'):buy(g,1,towerTravel,'Tower',destination,undefined,
       {kind:'point',cell:destination,arrival:tower})
     if(a)a.index=i
   }
   for(const p of g.players){
     p.refund=0
     let count=0
     for(const a of p.units){
       a.charge=hz
       a.travelTicks=0
       if(a.queued){
         a.delay=N.delay(count++)
         if(N.release(a.delay))release(a)
       }
     }
   }
   g.tick=0
   g.status=0
 }
 // Contact is sampled before movement and again after both teams move.
 // Collect changes first so neither seat gets first claim on a tile.
 function arrivals(g,turns){
   const claims=new Map(),requests=[]
   function claim(a){claims.set(a.cell,(claims.get(a.cell)||0)+1)}
   for(const {a,contact} of turns){
     if(!a.hp)continue
     const o=a.order
     if(!a.queued&&!a.mobile)claim(a)
     if(o.target&&!o.target.hp){
       finish(g,a,a.spec,{kind:'idle'},o.arrival?'Target lost before refit':'')
       continue
     }
     if(a.queued||!o.arrival&&o.kind!=='point')continue
     const tile=+(o.cell===a.cell&&a.to===null)
     const close=o.target?N.range(a,distance(a,o.target)):0
     if(!N.arrive(tile,contact||0,close))continue
     const end=result(a.spec,o)
     if(!end.speed&&a.mobile)claim(a)
     requests.push({a,end})
   }
   const changes=requests.map(({a,end})=>{
     const p=g.players[a.side]
     const occupied=+(claims.get(a.cell)>1)
     // Do not rely on another simultaneous removal to protect a team.
     const count=p.units.filter(b=>b.hp&&b.spec.strategic&&
       !requests.some(r=>r.a===b&&b!==a&&!r.end.strategic)).length
     const state=N.refit(a,end,count,+p.units.some(b=>b.hp&&b.queued&&b.source===a),occupied)
     const reason=!state.hp?'Too much damage for planned Armor':state.last?'Last Strategic unit':
       state.busy?'Launches still queued':state.stranded?'Tile contested':''
     const decision=N.contact(state,+!!a.order.target,end.speed,a.mobile)
     return {a,end,reason,decision}
   })
   for(const {a,end,reason,decision} of changes){
     const spec=decision.apply?end:a.spec
     const target=a.order.target
     const order=decision.pursue?{kind:'track',target}:{kind:'idle'}
     finish(g,a,spec,order,reason)
   }
   return changes.length
 }
 function finish(g,a,spec,order,reason){
   if(!reason&&a.order.arrival)a.departure={...a.spec}
   const p=g.players[a.side],spent=N.cost(spec)
   p.cash=L.append(p.cash,N.take(a.spent,spent))
   const hp=N.refit(a,spec,0,0,0).hp
   Object.assign(a,{spec:{...spec},hp,mobile:+(spec.speed>0),
     ...physical(spec),order,spent,notice:reason})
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
   const blocks=g.players.map(p=>obstacles(g,p.side))
   const cache=[new Map(),new Map()]
   function nextCell(a,u,goal){
     const fields=cache[a.side]
     if(!fields.has(goal))fields.set(goal,field(goal,blocks[a.side]))
     return neighbor(a,u,fields.get(goal))
   }
   const turns=[]
   for(const p of g.players)for(const a of p.units){
     if(a.queued){turns.push({a});continue}
     const o=a.order,enemies=g.players[1-a.side].units
     let lock=o.target,priority=0
     if(o.kind==='advance')for(const b of enemies){
       if(b.queued)continue
       const score=N.guide(b.spec.strategic,distance(a,b))
       if(score>priority){lock=b;priority=score}
     }
     const goal=lock?.to??lock?.cell??o.cell
     const here=+(goal===a.cell&&a.to===null)
     let to=a.to
     if(a.mobile&&goal!=null&&!here&&to===null){
       to=nextCell(a,a.cell,goal)
     }
     const obstacle=blocks[a.side].get(to)
     // A stationary contact may be between tile centers. Close to
     // weapon range before stopping at its occupied edge.
     const wall=obstacle&&N.range(a,distance(a,obstacle))?obstacle:null
     const move=N.chase(a.mobile,+(o.cell!=null),here,+!!lock,lock?N.range(a,distance(a,lock)):0,+!!wall,a.travelTicks+1)
     let target,best=0
     for(const b of enemies){
       if(b.queued)continue
       const rank=N.rank(a,b,distance(a,b),+(b===lock),+(b===wall))
       if(rank>best){best=rank;target=b}
     }
     const next=N.step(a,+!!target)
     if(next.hit){
       target.pending=L.append(target.pending,next.hit)
       beam?.(a,target)
     }
     turns.push({a,next,target,move,to,goal,contact:o.target?N.range(a,distance(a,o.target)):0})
   }
   for(const {a} of turns){
     a.hp=L.settle(a.hp,a.pending)
     a.pending=0
     if(!a.hp)death?.(a)
   }
   let busy=0
   for(const {a,next,target,move,to,goal} of turns){
     if(!a.hp)continue
     if(next){
       a.charge=next.charge
       if(move&&to!=null&&(!a.order.target||a.order.target.hp)){
         // Spend the remaining fraction of a tick after crossing a
         // tile center. Speeds 7, 8 and 9 must remain distinct.
         a.travelTicks=L.append(a.travelTicks,1)
         let budget=a.spec.speed,v=to
         while(budget){
           const dx=board[v].x-a.x,dy=board[v].y-a.y
           const d=Math.abs(dx)+Math.abs(dy),stride=N.stride(budget,d,move)
           a.x+=Math.sign(dx)*stride;a.y+=Math.sign(dy)*stride
           a.to=v
           if(stride<d)break
           a.cell=v;a.to=null
           budget=N.take(budget,stride)
           if(!budget||v===goal)break
           v=nextCell(a,v,goal)
           if(blocks[a.side].has(v))break
         }
         a.step=progress[a.side][a.cell]
       }
       busy+=move+Number(!!target)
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
       busy++
     }
   }
   busy+=arrivals(g,turns)
   for(const p of g.players)p.units=p.units.filter(a=>a.hp)
   g.status=L.status(objectives(g.players[0]),objectives(g.players[1]),busy)
   if(g.status===4){
     g.round=L.append(g.round,1)
     for(const p of g.players)p.cash=L.balance(p.cash,g.grants[p.side],0)
     g.orders=opponent(g)
   }
 }
 return {towerTravel,relocation,blueprint,equipped,adjust,invoice,points:N.points,health:N.health,armed:N.armed,contactRange:N.contactRange,empty,basic,core,tower,mob,hz,keys,cell,board,links,route,command,rivalTrip,movementGap:N.movementGap,result,legalOrder,objectives,sources,preferred,setup,valid,canBuy,buy,quote,edit,start,tick,cost:N.cost}
})()
