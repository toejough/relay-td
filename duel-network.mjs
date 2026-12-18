// Duel is a separate weight-programmed recurrent cell. All loops below
// construct a static sparse ReLU graph. No callbacks ship with the weights.
import {createHash} from 'node:crypto'
export function compileDuel({attackPrice=17,sightValue=4}={}){
 if(!Number.isInteger(attackPrice)||attackPrice<1||attackPrice>100||
    !Number.isInteger(sightValue)||sightValue<0||sightValue>20)throw Error('Invalid Duel parameters')
 const width=11, height=3, core=[11,21], orders=5, duration=12
 const costs={build:30,repair:10,scan:20,attack:attackPrice,scout:10,generator:50,battery:30,wait:0}
 const range={build:2,radio:2,sight:3,extended:5,fire:2}
 const cells=Array.from({length:width*height},(_,i)=>i)
 const lane=cells.slice(0,width)
 const sides=[0,1], X=i=>i%width,Y=i=>Math.floor(i/width)
 const dist=(i,j)=>Math.abs(X(i)-X(j))+Math.abs(Y(i)-Y(j))
 const around=(i,d)=>cells.filter(j=>dist(i,j)<=d)
 const siteActions=['build','repair','scan']
 const actions=[...siteActions.flatMap(k=>cells.map(i=>k+i)),'attack','scout','generator','battery','wait']
 const starts=Array.from({length:64},(_,i)=>'start'+i)
 const tokens=['reset','tick','sense',...starts,...sides.flatMap(p=>[...actions,'auto'].map(a=>p+':'+a))]
 const keys=['refresh','round','slot','clock','time','ended','draw','clash']
 const units=['hp','lens','linked','visible','known','report','stamp','packet','packetTime','seenLens','packetLens','shot','incoming']
 for(const p of sides){
   for(const k of ['energy','rate','cap','queue','scout','home','contact','delivered','enemyQueue','enemyEnergy','seed','inbox','storedQueue','storedEnergy',
      'chosen','built','last','coreHP','won','enemyScout'])keys.push(p+k)
   for(const k of units)for(const i of cells)keys.push(p+k+i)
   for(const i of lane)keys.push(p+'army'+i,p+'foe'+i)
   for(const a of actions)keys.push(p+'can'+a)
 }
 const ids=Object.fromEntries([...tokens,...keys].map((k,i)=>[k,i]))
 const rows=[],out={},init={},base=tokens.length+keys.length
 const r=(b,...xs)=>{
   const row=[b]
   for(const t of xs){
     const [x,w]=Array.isArray(t)?t:[t,1]
     const i=typeof x==='string'?ids[x]:x
     if(!Number.isInteger(i)||i<0||i>=base+rows.length||!Number.isFinite(w))throw Error('Bad input '+x)
     if(w)row.push(i,w)
   }
   rows.push(row)
   return base+rows.length-1
 }
 const neg=x=>[x,-1],not=x=>r(1,neg(x))
 const ge=(x,t=1)=>not(r(t,neg(x))),eq=(x,t)=>r(1,neg(r(-t,x)),neg(r(t,neg(x))))
 const or=(...xs)=>ge(r(0,...xs)),and=(...xs)=>r(1-xs.length,...xs)
 const gate=(x,b)=>r(-65536,x,[b,65536])
 const pick=(a,b,on)=>r(0,a,neg(gate(a,on)),gate(b,on))
 const cap=(x,m)=>r(0,x,neg(r(-m,x)))
 const min=(a,b)=>r(0,a,neg(r(0,a,neg(b))))
 const zero=r(0),one=r(1),idle=and(not(ge('clock')),not('ended'))
 const fight=and('tick',ge('clock'),not('ended'))
 const towards=(p,x)=>p?width-1-x:x
 const idx=(p,i)=>Y(i)*width+towards(p,X(i))
 const group=(p,k)=>cells.map(i=>p+k+i)
 const old=sides.map(p=>Object.fromEntries(units.map(k=>[k,group(p,k)])))
 const legal=(p,s,other,stock,rate,capacity,queue,scout,upgrade)=>{
   const m={},pay=k=>ge(stock,costs[k])
   for(const i of cells){
     const near=or(...around(i,range.build).map(j=>s.linked[j]))
     const empty=not(or(s.hp[i],other.hp[i]))
     m['build'+i]=and(near,empty,pay('build'))
     m['repair'+i]=and(s.linked[i],not(ge(s.hp[i],i===core[p]?60:18)),pay('repair'))
     m['scan'+i]=and(s.linked[i],not(s.lens[i]),pay('scan'))
   }
   m.attack=and(pay('attack'),not(ge(queue,orders)))
   m.scout=and(pay('scout'),not(ge(scout)))
   m.generator=and(pay('generator'),not(upgrade),not(ge(rate,80)))
   m.battery=and(pay('battery'),not(upgrade),not(ge(capacity,200)))
   m.wait=one
   return m
 }
 // Candidate utilities use local orientation and delivered observations.
 // Both sides propose from the same pre-order state. Unknown sites beyond
 // radio reach cannot change a legal action.
 const proposals=sides.map(p=>{
   const s=old[p],m=legal(p,s,old[1-p],p+'energy',p+'rate',p+'cap',p+'queue',p+'scout',p+'built')
   const count=r(0,...s.linked),threat=or(...lane.map(i=>p+'foe'+i),p+'enemyQueue')
   const exposed=or(...s.report.map((hp,i)=>and(ge(hp),towards(p,X(i))<=6?one:zero)))
   const explored=ge(r(0,...s.known),22)
   const scores={}
   for(const i of cells){
     const depth=towards(p,X(i)),near=around(i,2)
     const support=r(0,...near.map(j=>s.linked[j]))
     const danger=or(...near.map(j=>s.report[j]))
     scores['build'+i]=r(29+depth*2-3*Math.abs(1-Y(i)),[support,-3],
       [not(ge(count,2)),39],[threat,20],[danger,11],[ge(count,4),-24])
     scores['repair'+i]=r(i===core[p]?135:46,neg(s.hp[i]),[danger,13])
     // Estimate marginal sight from the network's current footprint.
     // This does not consult the contents of unseen tiles.
     const newlyVisible=around(i,range.extended).filter(j=>dist(i,j)>range.sight)
     const gain=r(0,...newlyVisible.map(j=>not(s.visible[j])))
     scores['scan'+i]=r(12,[gain,sightValue],[danger,9])
   }
   scores.attack=r(51,[exposed,11],[ge(count,3),10],[ge(p+'queue',2),-12],[ge(p+'rate',60),6])
   scores.scout=r(14,[not(explored),37],[ge('slot',3),7])
   scores.generator=r(46,[ge(p+'rate',60),-12],[threat,-26],[exposed,-14])
   scores.battery=r(12,[ge(p+'energy',105),55])
   scores.wait=r(1)
   // Small independent policy perturbations. The pair of seeds is public
   // to the replay harness only. Exchange octal digits to mirror a match.
   const roll=x=>{
     const z=r(1,[x,5])
     return r(0,z,...[1,2,3,4].map(i=>[ge(z,i*256),-256]))
   }
   let seed=p+'seed'
   for(const a of ['generator','attack','scout','build','scan']){
     seed=roll(roll(seed))
     const noise=r(0,...Array.from({length:8},(_,i)=>[ge(seed,(i+1)*28),3]))
     for(const k in scores)if(k.startsWith(a))scores[k]=r(0,scores[k],noise)
   }
   const initial=r(0,...starts.map((k,i)=>[k,13+29*(p?Math.floor(i/8):i%8)]))
   init[p+'seed']=13
   const order=[...siteActions.flatMap(k=>cells.map(i=>k+idx(p,i))),...actions.slice(siteActions.length*cells.length)]
   let best=zero,choice=zero
   for(const a of order){
     const value=gate(scores[a],m[a])
     const better=ge(r(0,value,neg(best)))
     choice=pick(choice,r(actions.indexOf(a)+1),better)
     best=r(0,best,r(0,value,neg(best)))
   }
   const flags=Object.fromEntries(actions.map((a,i)=>[a,and(m[a],or(p+':'+a,and(p+':auto',eq(choice,i+1))))]))
   return {flags,valid:or(...Object.values(flags)),seed,initial}
 })
 const order=and(idle,...proposals.map(m=>m.valid))
 const launch=and(order,eq('slot',orders-1)),finish=and(fight,eq('clock',1))
 const advance=or(order,fight)
 out.slot=r(0,'slot',order,[launch,-orders])
 out.clock=r(0,'clock',[launch,duration],neg(fight))
 out.round=cap(r(0,'round',finish),9999)
 out.time=cap(r(0,'time',advance),60000)
 init.round=init.time=1
 const conflict=cells.map(i=>and(order,...proposals.map(q=>q.flags['build'+i])))
 out.clash=or(...conflict)
 const next=sides.map(()=>({}))
 const towerHits=sides.map(()=>lane.map(()=>[]))
 for(const p of sides){
   const q=1-p,t=next[p],s=old[p]
   t.shot=[]
   for(const i of cells){
     let ready=and(fight,ge(s.hp[i]))
     const targets=lane.filter(j=>dist(i,j+width)<=range.fire).sort((a,b)=>towards(p,a)-towards(p,b))
     const shots=[]
     for(const j of targets){
       const fire=and(ready,ge(q+'army'+j))
       shots.push([fire,j+1])
       towerHits[q][j].push([fire,i===core[p]?6:5])
       ready=and(ready,not(fire))
     }
     const tracer=r(0,...shots)
     t.shot[i]=gate(tracer,s.linked[i])
     out[q+'incoming'+i]=gate(tracer,old[q].visible[i])
   }
 }
 for(const p of sides){
   const q=1-p,s=old[p],t=next[p],flags=proposals[p].flags
   const act=a=>and(order,flags[a])
   const build=cells.map(i=>and(act('build'+i),not(conflict[i])))
   out[p+'seed']=pick(pick(p+'seed',proposals[p].seed,order),proposals[p].initial,
     and(eq('time',1),or(...starts)))
   const gen=act('generator'),battery=act('battery')
   const bill=r(0,...actions.map(a=>[act(a),costs[a.replace(/\d+$/,'')]]),[out.clash,-costs.build])
   out[p+'rate']=r(0,p+'rate',[gen,10])
   out[p+'cap']=r(0,p+'cap',[battery,80])
   out[p+'energy']=min(r(0,p+'energy',neg(bill),gate(p+'rate',finish)),p+'cap')
   out[p+'built']=and(not(finish),or(p+'built',gen,battery))
   const queued=r(0,p+'queue',act('attack'))
   out[p+'queue']=gate(queued,not(launch))
   out[p+'last']=pick(p+'last',queued,launch)
   out[p+'chosen']=pick(p+'chosen',r(0,...actions.map((a,i)=>[flags[a],i+1])),order)
   init[p+'energy']=100;init[p+'rate']=40;init[p+'cap']=120
   // Mobile groups occupy the middle road. They stop for contact.
   // Resolve both sets of strikes from the old world before moving.
   const hits=cells.map(()=>[])
   const forward=p?-1:1
   const army=i=>p+'army'+i,enemy=i=>q+'army'+i
   // Each squad fires at an opposing group first, then a structure.
   // Incoming fire is computed symmetrically for every lane position.
   const moving=lane.map(()=>[]),taken=towerHits[p]
   for(const x of lane){
     const near=[x,x+forward].filter(j=>j>=0&&j<width)
     const power=(side,j)=>r(0,...Array.from({length:12},(_,k)=>[ge(side+'army'+j,1+14*k),5]))
     let free=and(fight,ge(army(x)))
     for(const j of near)free=and(free,not(ge(enemy(j))))
     for(const j of near)for(const y of [1,0,2]){
       const i=j+y*width
       free=and(free,not(ge(q+'hp'+i)))
     }
     // The enemy approaches x from x+forward. If it shares a cell,
     // its full volley goes there before any adjacent target.
     for(const j of near){
       const contact=and(fight,ge(army(x)),j===x?one:not(ge(army(j))))
       taken[x].push(gate(power(q,j),contact))
     }
     const remain=r(0,army(x),...taken[x].map(term=>Array.isArray(term)?[term[0],-term[1]]:neg(term)))
     moving[x].push(gate(remain,not(free)))
     if(near.length===2)moving[near[1]].push(gate(remain,free))
     // Damage dealt to our buildings by the rival's squad at x.
     let attack=and(fight,ge(enemy(x)))
     const rivalReach=[x,x-forward].filter(j=>j>=0&&j<width)
     for(const j of rivalReach)attack=and(attack,not(ge(army(j))))
     const volley=power(q,x)
     for(const j of rivalReach)for(const y of [1,0,2]){
       const i=j+y*width
       const hit=and(attack,ge(s.hp[i]))
       hits[i].push(gate(volley,hit))
       attack=and(attack,not(hit))
     }
   }
   for(const x of lane)out[army(x)]=cap(r(0,...moving[x],...(x===X(core[p])?[[gate(queued,launch),14]]:[])),168)
   t.hp=cells.map(i=>cap(r(0,s.hp[i],[build[i],18],[act('repair'+i),12],...hits[i].map(neg)),i===core[p]?60:18))
   t.lens=cells.map(i=>and(ge(t.hp[i]),or(s.lens[i],act('scan'+i))))
   out[p+'coreHP']=t.hp[core[p]]
   init[p+'hp'+core[p]]=init[p+'coreHP']=60
   // Reachability is a bounded fixed point over surviving towers.
   t.linked=cells.map(i=>i===core[p]?ge(t.hp[i]):zero)
   for(let k=1;k<cells.length;k++){
     const prev=t.linked
     t.linked=cells.map(i=>and(ge(t.hp[i]),or(...around(i,range.radio).map(j=>prev[j]))))
   }
   init[p+'linked'+core[p]]=1
   t.visible=cells.map(i=>or(...around(i,range.extended).map(j=>
     dist(i,j)<=range.sight?t.linked[j]:and(t.linked[j],t.lens[j]))))
   // A scout walks out and back. Its location is indexed by distance
   // from home plus one. It transfers packets only inside radio range.
   const away=ge(p+'scout')
   const turn=eq(p+'scout',width)
   const back=or(p+'home',turn)
   const move=and(advance,away)
   const returned=and(move,back,eq(p+'scout',1))
   out[p+'scout']=r(0,p+'scout',act('scout'),and(move,not(back)),neg(and(move,back)))
   out[p+'home']=and(not(returned),back)
   t.at=lane.map(x=>eq(out[p+'scout'],1+towards(p,x)))
   out[p+'contact']=or(...lane.map(x=>and(t.at[x],or(...around(x+width,range.radio).map(i=>t.linked[i])))))
   init[p+'canwait']=1
 }
 out.draw=and(...sides.map(p=>not(ge(out[p+'coreHP']))))
 out.ended=or(...sides.map(p=>not(ge(out[p+'coreHP']))))
 for(const p of sides){
   const q=1-p,t=next[p],rival=next[q],s=old[p]
   out[p+'won']=and(out.ended,ge(out[p+'coreHP']))
   const can=legal(p,t,rival,out[p+'energy'],out[p+'rate'],out[p+'cap'],out[p+'queue'],out[p+'scout'],out[p+'built'])
   const prep=and(not(out.ended),not(ge(out.clock)))
   for(const a of actions)out[p+'can'+a]=and(prep,can[a])
   const seen=t.visible[core[q]]
   const watching=or(...lane.filter(x=>dist(core[q],x+width)<=1).map(x=>t.at[x]))
   for(const [field,cache] of [['energy','storedEnergy'],['queue','storedQueue']]){
     const packet=pick(p+cache,out[q+field],watching)
     out[p+cache]=gate(packet,not(out[p+'contact']))
     const name=p+(field==='energy'?'enemyEnergy':'enemyQueue')
     const fresh=and(out[p+'contact'],ge(r(0,p+'packetTime'+core[q],neg(p+'stamp'+core[q]))))
     out[name]=pick(pick(name,packet,fresh),out[q+field],seen)
   }
   out[p+'enemyScout']=r(0,...lane.map(x=>[and(rival.at[x],t.visible[x+width]),x+1]))
   for(const x of lane)out[p+'foe'+x]=gate(out[q+'army'+x],t.visible[x+width])
   const delivered=[]
   for(const i of cells){
     const now=t.visible[i]
     const sample=or(...lane.filter(x=>dist(i,x+width)<=1).map(x=>t.at[x]))
     const stamp=pick(s.packetTime[i],out.time,sample)
     const received=and(out[p+'contact'],ge(stamp),ge(r(0,stamp,neg(s.stamp[i]))))
     const publish=or(now,received)
     delivered.push(and(received,not(now)))
     const hp=pick(s.packet[i],rival.hp[i],sample),lens=pick(s.packetLens[i],rival.lens[i],sample)
     out[p+'packet'+i]=gate(hp,not(out[p+'contact']))
     out[p+'packetTime'+i]=gate(stamp,not(out[p+'contact']))
     out[p+'packetLens'+i]=gate(lens,not(out[p+'contact']))
     out[p+'report'+i]=pick(s.report[i],pick(hp,rival.hp[i],now),publish)
     out[p+'seenLens'+i]=pick(s.seenLens[i],pick(lens,rival.lens[i],now),publish)
     out[p+'stamp'+i]=pick(s.stamp[i],pick(stamp,out.time,now),publish)
     out[p+'known'+i]=or(s.known[i],publish)
     for(const k of ['hp','lens','linked','visible','shot'])out[p+k+i]=t[k][i]
   }
   out[p+'delivered']=or(...delivered)
   out[p+'inbox']=or(out[p+'delivered'],and(p+'inbox',not(order)))
 }
 // Reset uses a second generic inference pass for initial sensor outputs.
 out.refresh=zero;init.refresh=1
 const outputs=keys.map(k=>{
   if(out[k]===undefined)throw Error('Missing '+k)
   return pick(out[k],r(init[k]??0),'reset')
 })
 const graph={schema:1,follow:[{when:ids.refresh,action:ids.sense}],inputGroups:sides.map(p=>tokens.flatMap((k,i)=>k.startsWith(p+':')?[i]:[])),keys,tokens,outputs,rows,learning:{outputs:[],opponent:[]},
   width,height,core,costs,orders,duration,range,actions,siteActions,starts}
 graph.hash=createHash('sha256').update(JSON.stringify(graph)).digest('hex')
 return graph
}
