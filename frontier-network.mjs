// Graph construction only. Every transition, including both automated
// planners, is a sparse ReLU pass through cell.js. No match enters this file.
import {createHash} from 'node:crypto'
function frontier(size=4){
 const width=13,height=9,W=width-1,H=height-1
 const list=n=>Array.from({length:n},(_,i)=>i)
 const seats=[0,1],slots=list(size),tiles=list(width*height)
 const mines=[[3,2],[6,4],[9,6],[9,1],[3,7]]
 const traits=['armor','drive','gun','vision','production','mining','construction']
 const limits=[5,2,5,2,1,1,1],prices=[4,4,4,3,3,4,3],budget=32
 const starter=[3,1,1,1,1,0,1],initial=[2,1,2,0,0,0,0]
 const starts=list(64).map(i=>'start'+i)
 const tokens=['resolve','auto','cancel','build','sense',...starts,...tiles.map(i=>'to'+i),
   ...slots.map(i=>'choose'+i),...traits.flatMap(k=>['more'+k,'less'+k])]
 const fields=['hp','x','y',...traits,'cost','destX','destY','make','shot','hit','born',...traits.map(k=>'part'+k)]
 const keys=['round','ended','win','draw','expand','selected','free','price','canBuild','available',
   ...tiles.flatMap(i=>['move'+i,'light'+i]),...traits.flatMap(k=>['draft'+k,'plus'+k,'minus'+k])]
 for(const p of seats){
   for(const k of ['energy','income','seed','count','built','moves','spent','harvest'])keys.push(p+k)
   for(const i of slots)for(const k of fields)keys.push(p+k+i)
 }
 for(const i of slots)for(const k of ['contact','ex','ey','enemyHP','incoming','enemyGun'])keys.push(k+i)
 const rows=[],out={},init={}
 const base=tokens.length+keys.length,ids=Object.fromEntries([...tokens,...keys].map((k,i)=>[k,i]))
 const r=(b,...terms)=>{
   const row=[b]
   for(const t of terms){
     const [v,w]=Array.isArray(t)?t:[t,1],id=typeof v==='string'?ids[v]:v
     if(!Number.isInteger(id)||id<0||id>=base+rows.length||!Number.isFinite(w))throw Error('Bad wire '+v)
     if(w)row.push(id,w)
   }
   rows.push(row)
   return base+rows.length-1
 }
 const neg=x=>[x,-1],zero=r(0),one=r(1)
 const not=x=>r(1,neg(x)),ge=(x,n=1)=>not(r(n,neg(x)))
 const any=(...xs)=>ge(r(0,...xs)),and=(...xs)=>r(1-xs.length,...xs)
 const eq=(x,n)=>r(1,neg(r(-n,x)),neg(r(n,neg(x))))
 const gate=(x,b)=>r(-8192,x,[b,8192]),pick=(a,b,on)=>r(0,a,gate(b,on),neg(gate(a,on)))
 const min=(a,b)=>r(0,a,neg(r(0,a,neg(b))))
 const diff=(a,b)=>r(0,r(0,a,neg(b)),r(0,b,neg(a)))
 const sq=(x,n)=>r(0,x,...list(n-1).map(j=>[r(-j-1,x),2]))
 const dist=(a,b)=>r(0,sq(diff(a.x,b.x),W),sq(diff(a.y,b.y),H))
 const within=(d,n)=>not(ge(d,n*n+1))
 const sees=(u,d)=>and(u.live,any(within(d,3),and(ge(u.vision),within(d,4)),and(ge(u.vision,2),within(d,5))))
 const points=v=>r(0,...v.map((x,j)=>[x,prices[j]]))
 const price=v=>r(8,...list(8).map(j=>ge(v,1+j*4)))
 const canMake=(u,v)=>and(u.live,pick(u.construction,u.production,ge(v[1])))
 const roll=x=>{
   const z=r(1,[x,5])
   return r(0,z,...[1,2,3,4].map(j=>[ge(z,256*j),-256]))
 }
 const reset=any(...starts),playing=not('ended'),advance=and(playing,any('auto','resolve'))
 const constant=([x,y])=>({x:r(x),y:r(y)})
 const deposits=mines.map(constant)
 const reverse=u=>({...u,x:r(W,neg(u.x)),y:r(H,neg(u.y))})
 const units=seats.map(p=>slots.map(i=>{
   const u=Object.fromEntries(fields.map(k=>[k,p+k+i]))
   u.live=ge(u.hp)
   return u
 }))
 // Each seat uses its own local coordinates, facing right. The other seat
 // must pass through the observation mask before entering a policy score.
 const observe=(us,them)=>them.map(enemy=>{
   const v=reverse(enemy)
   const visible=and(v.live,any(...us.map(u=>sees(u,dist(u,v)))))
   return {live:visible,x:gate(v.x,visible),y:gate(v.y,visible),hp:gate(v.hp,visible),gun:gate(v.gun,visible)}
 })
 const commands=slots.map(i=>and('choose'+i,units[0][i].live))
 const selecting=any(...commands)
 const focus=slots.map(i=>eq('selected',i))
 const get=(us,k,which)=>r(0,...us.map((u,i)=>gate(u[k],which[i])))
 const selected=(us,which)=>Object.fromEntries(['x','y','drive','production','construction','live','cost'].map(k=>[k,get(us,k,which)]))
 const actor=selected(units[0],focus)
 const cash=(energy,us,unit)=>r(0,energy,unit.cost,...us.map(u=>neg(u.cost)))
 const canSpend=(money,bill)=>not(ge(r(0,bill,neg(money))))
 const free=cash('0energy',units[0],actor)
 const draft=traits.map(k=>'draft'+k),used=points(draft),bill=price(used)
 const edit=and(playing,not(advance)),make=and(edit,'build',canMake(actor,draft),canSpend(free,bill))
 const target={x:r(0,...tiles.map(i=>['to'+i,i%width])),y:r(0,...tiles.map(i=>['to'+i,Math.floor(i/width)]))}
 const travel=(u,d)=>and(u.live,ge(u.drive),ge(d),any(within(d,2),and(ge(u.drive,2),within(d,3))))
 const fare=d=>r(0,ge(d),ge(d,2),ge(d,5))
 const d=dist(actor,target),fee=fare(d)
 const walk=and(edit,any(...tiles.map(i=>'to'+i)),travel(actor,d),canSpend(free,fee))
 const replace=any(walk,make,and(edit,'cancel'))
 const offsets=[]
 for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++){
   const length=Math.hypot(x,y)
   if(length>0&&length<=3)offsets.push([x,y,Math.ceil(length)])
 }
 const next=[],plans=[]
 for(const p of seats){
   const us=units[p],enemies=observe(us,units[1-p])
   init[p+'energy']=24
   init[p+'x0']=1;init[p+'y0']=4;init[p+'hp0']=6+4*starter[0]
   traits.forEach((k,j)=>init[p+k+0]=starter[j])
   const bot=p?one:'auto'
   let money=p+'energy',seed=p+'seed'
   const orders=[]
   for(const [i,u] of us.entries()){
     // Choose a goal from observed contacts and public terrain. Once the
     // opposite spawn is empty, search new coordinates rather than reading fog.
     const arrived=and(ge(u.x,W-2),within(sq(diff(u.y,r(4)),H),2))
     seed=roll(seed)
     const search=any(arrived,ge(seed,228))
     let gx=pick(r(W-1),r(0,...list(W).map(j=>ge(seed,20*(j+1)))),search)
     seed=roll(seed)
     let gy=pick(r(4),r(0,...list(H).map(j=>ge(seed,30*(j+1)))),search)
     let best=zero
     for(const v of [...deposits,...enemies]){
       const deposit=v.live===undefined
       const score=gate(r(deposit?240:512,neg(dist(u,v))),deposit?u.mining:v.live)
       const better=ge(r(0,score,neg(best)))
       gx=pick(gx,v.x,better);gy=pick(gy,v.y,better)
       best=pick(best,score,better)
     }
     const contact=ge(best,280),goal={x:gx,y:gy},distance=dist(u,goal)
     const close=any(and(contact,within(distance,3),ge(u.gun)),and(not(contact),u.mining,within(distance,1)))
     let top=zero,mx=u.x,my=u.y,travelCost=zero
     for(const [dx,dy,c] of offsets){
       const x=r(dx,u.x),y=r(dy,u.y)
       const ok=and(u.live,ge(u.drive,c===3?2:1),ge(u.x,-dx),ge(u.y,-dy),not(ge(x,W+1)),not(ge(y,H+1)),ge(money,c),not(close))
       const score=gate(r(0,distance,neg(dist({x,y},goal))),ok)
       const better=ge(r(0,score,neg(top)))
       top=pick(top,score,better);mx=pick(mx,x,better);my=pick(my,y,better);travelCost=pick(travelCost,r(c),better)
     }
     // Greedy component allocation by marginal utility per point. Movement
     // is constrained by the fabricator, other preferences are soft weights.
     seed=roll(seed)
     const forward=ge(u.x,4)
     const mobile=and(u.production,any(not(u.construction),not(forward),ge(seed,100)))
     const prefs=[r(17,[contact,6]),r(12),r(18,[contact,9]),r(4),r(0,[forward,9]),r(7,[not(contact),7]),r(5)]
     const utility=prefs.map(v=>{
       seed=roll(seed)
       return r(0,v,...list(10).map(j=>[ge(seed,24*(j+1)),2]))
     })
     let parts=traits.map((k,j)=>j===1?mobile:zero)
     for(let n=0;n<10;n++){
       let high=zero,choice=zero
       const room=r(budget,neg(points(parts)))
       for(const [j,x] of parts.entries()){
         const legal=and(not(ge(x,limits[j])),ge(room,prices[j]),j===1?mobile:one)
         const score=gate(r(0,[r(0,utility[j],[x,-7]),12/prices[j]]),legal)
         const better=ge(r(0,score,neg(high)))
         high=pick(high,score,better);choice=pick(choice,r(j+1),better)
       }
       parts=parts.map((x,j)=>r(0,x,eq(choice,j+1)))
     }
     const charge=price(points(parts))
     const build=and(canMake(u,parts),canSpend(money,charge))
     const moving=and(not(build),ge(top))
     const spent=r(0,gate(charge,build),gate(travelCost,moving))
     money=r(0,money,neg(spent))
     const ai={cost:spent,make:build,destX:pick(u.x,mx,moving),destY:pick(u.y,my,moving)}
     const manual={cost:r(0,gate(fee,walk),gate(bill,make)),make,destX:gate(target.x,walk),destY:gate(target.y,walk)}
     traits.forEach((k,j)=>{ai['part'+k]=parts[j];manual['part'+k]=gate(draft[j],make)})
     const order={}
     for(const k of Object.keys(ai)){
       const plan=p?zero:pick(u[k],manual[k],and(focus[i],replace))
       order[k]=pick(plan,ai[k],bot)
       out[p+k+i]=gate(plan,not(advance))
     }
     order.moving=and(ge(order.cost),not(order.make))
     orders.push(order)
   }
   const startSeed=r(0,...starts.map((k,j)=>[k,13+29*(p?Math.floor(j/8):j%8)]))
   out[p+'seed']=pick(seed,p+'seed',not(advance))
   init[p+'seed']=startSeed
   plans.push(orders)
   // Match producer ranks to free slots. The elastic graph always has at
   // least one spare slot per living entity before accepting another round.
   const ranks=orders.map((_,i)=>r(0,...orders.slice(0,i).map(o=>o.make)))
   next.push(us.map((u,i)=>{
     const vacant=r(0,...us.slice(0,i).map(v=>not(v.live)))
     const from=orders.map((o,j)=>and(not(u.live),o.make,eq(diff(ranks[j],vacant),0)))
     const born=any(...from),created=key=>r(0,...from.map((on,j)=>gate(key(j),on)))
     const v={born}
     for(const k of ['x','y'])v[k]=pick(pick(u[k],orders[i]['dest'+k.toUpperCase()],orders[i].moving),created(j=>us[j][k]),born)
     for(const k of traits)v[k]=pick(u[k],created(j=>orders[j]['part'+k]),born)
     v.hp=pick(u.hp,r(6,[v.armor,4]),born)
     v.live=ge(v.hp)
     return v
   }))
 }
 const hits=seats.map(()=>slots.map(()=>[]))
 for(const p of seats){
   const q=1-p
   for(const [i,u] of next[p].entries()){
     let best=zero,choice=zero
     for(const [j,v] of next[q].entries()){
       const distance=dist(u,reverse(v))
       const score=gate(r(64,neg(v.hp),neg(distance)),and(v.live,within(distance,3)))
       const better=ge(r(0,score,neg(best)))
       choice=pick(choice,r(j+1),better);best=pick(best,score,better)
     }
     const shot=gate(choice,and(u.live,not(u.born),ge(u.gun)))
     out[p+'shot'+i]=pick(p+'shot'+i,shot,advance)
     for(const j of slots)hits[q][j].push(gate(u.gun,eq(shot,j+1)))
   }
 }
 const final=seats.map(p=>next[p].map((v,i)=>{
   const u=units[p][i],id=k=>p+k+i
   const hit=r(0,...hits[p][i])
   const t={cost:out[id('cost')]}
   for(const k of ['x','y',...traits,'hp'])t[k]=out[id(k)]=pick(u[k],k==='hp'?r(0,v.hp,neg(hit)):v[k],advance)
   t.live=ge(t.hp)
   out[id('hit')]=pick(u.hit,hit,advance)
   out[id('born')]=pick(u.born,v.born,advance)
   return t
 }))
 for(const p of seats){
   const us=final[p],orders=plans[p]
   const harvest=r(0,...deposits.map(v=>[any(...us.map(u=>and(u.live,u.mining,within(dist(u,v),1)))),4]))
   const spent=r(0,...orders.map(o=>o.cost)),income=r(5,harvest)
   out[p+'count']=r(0,...us.map(u=>u.live))
   for(const [k,x] of Object.entries({income,harvest,spent,built:r(0,...orders.map(o=>o.make)),moves:r(0,...orders.map(o=>o.moving))}))
     out[p+k]=pick(p+k,x,advance)
   out[p+'energy']=pick(p+'energy',min(r(0,p+'energy',income,neg(spent)),r(64)),advance)
 }
 out.expand=any(...seats.map(p=>ge(out[p+'count'],Math.floor(size/2)+1)))
 const alive=seats.map(p=>ge(out[p+'count']))
 out.ended=not(and(...alive))
 out.draw=not(any(...alive))
 out.win=and(alive[0],not(alive[1]))
 init.round=1
 out.round=r(0,'round',advance)
 let first=zero
 for(const i of slots.slice().reverse())first=pick(first,r(i),final[0][i].live)
 const keep=any(...focus.map((x,i)=>and(x,final[0][i].live)))
 out.selected=pick(pick(first,'selected',keep),r(0,...commands.map((x,i)=>[x,i])),selecting)
 const active=selected(final[0],slots.map(i=>eq(out.selected,i)))
 const available=out.available=r(0,out['0energy'],...final[0].map(u=>neg(u.cost)))
 const room=r(0,available,active.cost)
 const changes=traits.map((k,j)=>{
   init['draft'+k]=initial[j]
   const add=and(edit,'more'+k,not(ge(draft[j],limits[j])),ge(r(budget,neg(used)),prices[j]))
   const sub=and(edit,'less'+k,ge(draft[j]))
   return out['draft'+k]=r(0,draft[j],add,neg(sub))
 })
 const total=points(changes)
 out.free=r(budget,neg(total))
 out.price=price(total)
 out.canBuild=and(not(out.ended),canMake(active,changes),canSpend(room,out.price))
 traits.forEach((k,j)=>{
   out['plus'+k]=and(not(ge(changes[j],limits[j])),ge(out.free,prices[j]))
   out['minus'+k]=ge(changes[j])
 })
 for(const tile of tiles){
   const v=constant([tile%width,Math.floor(tile/width)])
   const d=dist(active,v),cost=fare(d)
   out['move'+tile]=gate(cost,and(not(out.ended),travel(active,d),canSpend(room,cost)))
   out['light'+tile]=any(...final[0].map(u=>sees(u,dist(u,v))))
 }
 for(const [i,v] of observe(final[0],final[1]).entries()){
   out['contact'+i]=v.live
   out['ex'+i]=v.x;out['ey'+i]=v.y
   out['enemyHP'+i]=v.hp;out['enemyGun'+i]=v.gun
   out['incoming'+i]=gate(out['1shot'+i],v.live)
 }
 const outputs=keys.map(k=>{
   if(out[k]===undefined)throw Error('Missing '+k)
   return pick(out[k],k.endsWith('seed')?init[k]:r(init[k]??0),reset)
 })
 return {schema:1,keys,tokens,rows,outputs,learning:{outputs:[],opponent:[]},elastic:{when:'expand',size},
   follow:[{when:reset,action:ids.sense}],width,height,slots,tiles,mines,traits,prices,limits,budget,starter,starts,initial}
}
function attachFrontier(build,hash){
 const shape=size=>Object.assign(build(size),{hash,reshape:shape})
 return shape(4)
}
const version=createHash('sha256').update(frontier.toString()).digest('hex')
export const compileFrontier=()=>attachFrontier(frontier,version)
export const frontierSource=()=>`globalThis.compileFrontier=()=>(${attachFrontier})(${frontier},'${version}');`
