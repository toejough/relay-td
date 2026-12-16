import {writeFileSync} from 'node:fs'
// Compile a sparse recurrent ReLU cell. Each row is bias, then (source, weight) pairs.
const path=[], pads=[]
for(let y of [2,5,8]){
  for(let x=1;x<=15;x++) path.push([y===5?16-x:x,y])
  if(y<8) path.push([y===2?15:1,y+1],[y===2?15:1,y+2])
}
// Turn earlier on the first leg. Each route ends on the same core.
const routes=[15,13,10].map(turn=>[
  ...path.slice(0,turn),[turn,3],[turn,4],...path.slice(17+15-turn)
])
const maps=['Switchback','Cutoff','Narrows']
for(let y of [1,3,4,6,7,9])
  for(let x of [2,5,8,11,14]) pads.push([x,y])
// Classic tower values from tower-defense-urn/src/core.ts.
const towers=[
  {name:'Basic',cost:[50,60,80],damage:10,range:3,rate:2,all:false},
  {name:'Sniper',cost:[100,120,160],damage:25,range:5,rate:3,all:false},
  {name:'Splash',cost:[85,105,140],damage:12,range:3,rate:2,all:true}
]
const enemies=[
  {name:'Runner',hp:10,speed:2,reward:8},
  {name:'Soldier',hp:25,speed:1,reward:12},
  {name:'Tank',hp:60,speed:1,reward:25}
]
// Compile feasible rosters. Speed budget = sum of each spawn's cells/tick.
// Keep every class represented so each wave samples all three matchups.
const waves=[[150,11],[225,15],[300,19],[360,23],[425,27],[500,31]].map(([health,speed],w)=>{
  const options=[]
  for(let r=1;r<=speed/2;r++)for(let s=1;s<=health/25;s++)for(let t=1;t<=health/60;t++){
    const counts=[r,s,t]
    const cost=key=>counts.reduce((n,c,i)=>n+c*enemies[i][key],0)
    const hp=cost('hp'),pace=cost('speed')
    if(hp>health||pace>speed||hp<health*.86)continue
    options.push({counts,hp,pace})
  }
  const plans=enemies.map((_,k)=>{
    const best=options.slice().sort((a,b)=>b.counts[k]-a.counts[k]||b.hp-a.hp||b.pace-a.pace)[0]
    // Distribute escorts through the pack instead of sending solid blocks.
    const order=best.counts.flatMap((n,i)=>Array.from({length:n},(_,j)=>({at:(j+.5)/n,i})))
      .sort((a,b)=>a.at-b.at).map(x=>x.i)
    return {...best,order}
  })
  if(!w)plans.fill(plans[0])
  return {health,speed,plans}
})
// Independent shift registers let fast enemies pass without merging HP.
// Soldiers and tanks never catch each other. A bit travels with tank HP.
const slots=[]
for(const [lane,speed] of [enemies[1].speed,enemies[0].speed].entries()){
  for(let pos=0;pos<path.length;pos+=speed){
    slots.push({lane,pos,prev:pos?slots.length-1:null,next:pos+speed<path.length?slots.length+1:null})
  }
}
const priority=slots.map((_,j)=>j).sort((a,b)=>slots[b].pos-slots[a].pos)
const modes=['Standard','Relaxed','Expert']
const seeds=Array.from({length:64},(_,i)=>'seed'+i)
const parts=['Core','Link','Surge'].flatMap((trigger,g)=>['Impact','Flak','Mint'].map((payload,p)=>({trigger,payload,g,p})))
const tests=Array.from({length:9},(_,i)=>'trial'+i)
const duels=Array.from({length:6},(_,i)=>'duel'+i)
const writes=[]
const tokens=['scarce','reroll',...duels,'resolve','draft','evolution',...tests,'classic','endless','repair',...seeds,...modes,'reset','step','launch',...pads.flatMap((_,i)=>towers.map(t=>t.name+i))]
const keys=['redrawn','fee',...duels.map((_,i)=>'result'+i),'forge','pending','plate','pack','fitness',...tests.map((_,i)=>'eval'+i),
 ...towers.flatMap((_,i)=>['part'+i,'site'+i]),...pads.flatMap((_,i)=>parts.map((_,j)=>'m'+i+'_'+j)),'breaches','infinite','rng','route','event','heat','scale','price','units','thousands','millions',
  ...slots.map((_,i)=>'shield'+i),'mode','extra','armorR','armorS','plan',...enemies.flatMap((_,k)=>['reach'+k,'memory'+k,'score'+k]),'cash','life','wave','clock','won','lost',
  ...pads.flatMap((_,i)=>['t'+i,'kind'+i,'cd'+i]),...slots.map((_,i)=>'h'+i),...path.map((_,i)=>'tank'+i)]
const rows=[], ids=Object.fromEntries([...tokens,...keys].map((k,i)=>[k,i]))
function relu(b,...terms){
  rows.push([b,...terms.flatMap(t=>{
    let [x,w]=Array.isArray(t)?t:[t,1]
    return [typeof x==='string'?ids[x]:x,w]
  })])
  return tokens.length+keys.length+rows.length-1
}
const neg=x=>[x,-1], ge=(x,n)=>relu(0,relu(1-n,x),neg(relu(-n,x)))
const and=(...xs)=>relu(1-xs.length,...xs)
const eq=(x,n)=>relu(1,neg(relu(-n,x)),neg(relu(n,neg(x))))
const gate=(x,b)=>relu(-4096,x,[b,4096])
const live=relu(1,neg('won'),neg('lost'))
const run=ge('clock',1), tick=and(live,run,'step')
const start=and(live,'launch',relu(1,neg(run)),eq('pending',0))
const out={}, expenses=[], shots=[], damage=slots.map(()=>[])
const clamp=(x,limit)=>relu(0,x,neg(relu(-limit,x)))
const choose=(old,next,change)=>relu(0,old,neg(gate(old,change)),gate(next,change))
const setup=eq('wave',0)
const openShop=and(setup,eq('redrawn',0),eq(relu(0,...pads.map((_,i)=>'t'+i)),0))
out.infinite=choose('infinite',relu(0,'endless','evolution'),and(openShop,relu(0,'classic','endless','evolution')))
const mapOn=routes.map((_,m)=>eq('route',m))
const phases=eq('event',1),medics=eq('event',2),bounty=eq('event',3)
const select=and(openShop,relu(0,...modes,'scarce'))
out.mode=relu(0,'mode',neg(gate('mode',select)),gate(relu(0,modes[1],[modes[2],2],['scarce',3]),select))
out.mode=choose(out.mode,relu(0),and(openShop,eq('mode',3),relu(0,'endless','classic')))
const easy=eq('mode',1),hard=ge('mode',2),scarce=eq('mode',3)
const roll=state=>{
  const raw=relu(1,[state,5])
  return relu(0,raw,...[1,2,3,4].map(i=>[ge(raw,1024*i),-1024]))
}
// Evolution's generator. A site and a trigger/payload pair form one offer.
// Three spatially interleaved pools keep the three offered sites distinct.
const evo='forge'
const draft=and('draft',evo,'pending',live,eq(run,0))
const active=and(evo,eq('pending',0),eq(run,0))
const off=eq(evo,0)
const write=(node,column,key)=>writes.push({row:node-tokens.length-keys.length,column,key:ids[key]})
const one=relu(1)
const resupply=relu(0,...modes,...seeds,'scarce')
const fee=relu(20,[hard,20],[easy,-20])
const reroll=and('reroll',active,live,eq('redrawn',0),eq(scarce,0),ge(relu(1,'cash',neg(fee)),1))
expenses.push(neg(gate(fee,reroll)))
out.forge=choose(evo,'evolution',and(openShop,relu(0,'classic','endless','evolution')))
out.fee=gate(relu(20,[ge(out.mode,2),20],[eq(out.mode,1),-20]),out.forge)
const offers=[], trials=[], results=[], probeFlags=[]
const streamFor=(x,again)=>choose(x,roll(roll(roll(roll(x)))),again)
let stream=streamFor('rng','redrawn')
function drawInt(size){
  stream=roll(stream)
  return relu(0,...Array.from({length:size-1},(_,j)=>ge(stream,Math.ceil((j+1)*1024/size))))
}
// If a candidate site cannot be used, test splicing its part into an
// affordable existing tower instead. The player may use any tower.
const poolDraw=drawInt(3)
let fallback=relu(0)
pads.forEach((_,i)=>{
  const eligible=relu(0,...towers.flatMap((t,k)=>[1,2].map(n=>
    and(eq('kind'+i,k+1),eq('t'+i,n),ge('cash',t.cost[n])))))
  fallback=choose(fallback,relu(i+1),eligible)
})
const occupied=pads.map((_,i)=>ge('t'+i,1))
const availablePools=towers.map((_,k)=>ge(relu(0,...occupied.flatMap((x,i)=>i%3===k?[relu(1,neg(x))]:[])),1))
const allOpen=and(...availablePools)
const pickBest=(values)=>values.map((x,i)=>and(...values.flatMap((y,j)=>
  i===j?[]:[ge(relu(1,x,neg(y)),j<i?2:1)])))
for(let k=0;k<3;k++){
  const pool=pads.map((_,i)=>i).filter(i=>i%3===k)
  stream=roll(stream)
  const empty=pool.map(i=>eq('t'+i,0))
  const count=relu(0,...empty)
  // Rank the remaining open pads. A random rank avoids bias toward
  // the site following a long stretch of occupied pads.
  const startRank=relu(0,...pool.map((_,n)=>gate(relu(0,...pool.slice(1,n+1).map((_,j)=>
    ge(stream,Math.ceil(1024*(j+1)/(n+1))))),eq(count,n+1))))
  const options=[]
  for(let b=0;b<3;b++){
    const n=k*3+b
    const part=relu(1,drawInt(9))
    const shift=relu(0,...pool.map((_,j)=>[eq(count,j+1),Math.floor(b*(j+1)/3)]))
    const total=relu(0,startRank,shift)
    const rank=relu(0,total,neg(gate(count,ge(relu(1,total,neg(count)),1))))
    const site=relu(0,...pool.map((i,j)=>{
      const index=relu(0,...empty.slice(0,j))
      const match=eq(relu(0,relu(0,index,neg(rank)),relu(0,rank,neg(index))),0)
      return [and(empty[j],match),i+1]
    }))
    options.push({site,part})
    const target=choose(fallback,site,and(ge(site,1),ge('cash',towers[k].cost[0])))
    trials.push({k,site:target,part,token:'trial'+n})
    results.push(ids['eval'+n])
    out['eval'+n]=relu(0)
  }
  const scores=options.map((_,j)=>'eval'+(k*3+j))
  const best=pickBest(scores)
  for(const field of ['site','part']){
    const key=field+k
    const chosen=relu(0,...options.map((o,j)=>gate(o[field],best[j])))
    const hidden=and(scarce,eq(poolDraw,k),allOpen)
    out[key]=choose(key,field==='site'?gate(chosen,eq(hidden,0)):chosen,draft)
  }
  offers.push({site:'site'+k,part:'part'+k})
}
const spar=relu(0,...duels)
const challenge=relu(0,duels[1],duels[3],duels[5])
trials[0].token=relu(0,trials[0].token,challenge)
const probe=ge(relu(0,spar,...trials.map(p=>p.token)),1)
const selectedPart=relu(0,...towers.map((t,k)=>gate('part'+k,relu(0,...pads.map((_,i)=>t.name+i)))),
  ...trials.map(p=>gate(p.part,p.token)))
const moduleBits=parts.map((_,j)=>eq(selectedPart,j+1))
const access=pads.map((_,i)=>relu(0,off,and(active,ge(relu(0,...offers.map(o=>eq(o.site,i+1))),1))))
const buys=pads.map((_,i)=>towers.map((t,k)=>relu(0,and(t.name+i,live,relu(0,off,active)),
  ...trials.filter(p=>p.k===k).map(p=>and(p.token,eq(p.site,i+1))))))
const harvest=[]
const boost=(node,keys)=>{
  const n=relu(0,...keys.map(()=>[node,0]))
  keys.forEach((key,j)=>write(n,2+j*2,key))
  return n
}
const present=slots.map((_,j)=>ge('h'+j,1))
// Estimate how much damage a lone unit could take crossing the current board.
// Fractional attack windows are rounded per tower, before applying its tier.
const coverage=[[],[]]
const affordable=towers.map(t=>t.cost.map(n=>ge('cash',n)))
pads.forEach(([a,b],i)=>{
  const tier='t'+i, kind='kind'+i, cd='cd'+i
  const levels=[0,1,2].map(n=>eq(tier,n))
  const owned=towers.map((_,k)=>eq(kind,k+1))
  // A click on an occupied pad upgrades the original tower.
  const click=relu(0,...buys[i])
  const firing=[]
  const linked=ge(relu(0,...pads.flatMap(([x,y],j)=>i!==j&&Math.abs(a-x)+Math.abs(b-y)<=3?['t'+j]:[])),1)
  const surge=ge(relu(100,neg('cash')),1)
  // Writable synapses convert the trigger vector into payload intensities.
  const payloads=[0,1,2].map(p=>{
    const row=relu(0,[one,0],[linked,0],[surge,0])
    for(let g=0;g<3;g++)write(row,2+2*g,'m'+i+'_'+(g*3+p))
    return row
  })
  const impact=relu(0,[payloads[0],4])
  const flak=relu(0,impact,[payloads[1],10])
  const builds=[], upgrades=[], reload=[]
  const ready=and(tick,eq(cd,0))
  towers.forEach((spec,k)=>{
    const build=and(live,levels[0],buys[i][k],and(affordable[k][0],ge(relu(0,access[i],probe),1)))
    builds.push([build,k+1])
    upgrades.push(build)
    expenses.push([build,-spec.cost[0]])
    for(const n of [1,2]){
      const up=and(live,click,owned[k],levels[n],affordable[k][n])
      upgrades.push(up)
      expenses.push([up,-spec.cost[n]])
    }
    for(const lane of [0,1]){
      const placed=gate(tier,owned[k])
      routes.forEach((route,m)=>{
        const steps=slots.filter(q=>q.lane===lane&&route[q.pos]&&
          Math.abs(route[q.pos][0]-a)+Math.abs(route[q.pos][1]-b)<=spec.range).length
        if(steps)coverage[lane].push([gate(placed,mapOn[m]),Math.round(steps*spec.damage*(spec.all?1.10:1)/spec.rate)])
      })
    }
    const fire=and(ready,owned[k])
    reload.push([fire,spec.rate-1])
    // Descending priority encoder. Only Splash leaves the gate open.
    let available=fire
    for(const j of priority){
      const inRange=routes.flatMap((route,m)=>{
        const cell=route[slots[j].pos]
        return cell&&Math.abs(a-cell[0])+Math.abs(b-cell[1])<=spec.range?[mapOn[m]]:[]
      })
      if(!inRange.length)continue
      const hit=and(available,present[j],relu(0,...inRange))
      shots.push([i,j,hit])
      firing.push(hit)
      damage[j].push(neg(gate(slots[j].lane?flak:impact,hit)))
      damage[j].push([gate(tier,hit),-spec.damage])
      if(!spec.all)available=relu(0,available,neg(hit))
    }
  })
  const graft=and(evo,relu(0,...upgrades))
  parts.forEach(({g},j)=>{
    const key='m'+i+'_'+j
    out[key]=relu(0,key,[and(graft,moduleBits[j]),[1,2,2][g]])
  })
  harvest.push(gate(payloads[2],ge(relu(0,...firing),1)))
  out[tier]=relu(0,tier,...upgrades)
  out[kind]=relu(0,kind,...builds)
  out[cd]=relu(0,cd,neg(and(tick,ge(cd,1))),...reload)
})
const rewards=[], leaks=[], tanks=[], observations=enemies.map(()=>[])
const shields=[]
const hp=slots.map(({lane,pos},i)=>{
  const exit=relu(0,...routes.flatMap((route,m)=>pos<route.length&&pos+(lane?2:1)>=route.length?[mapOn[m]]:[]))
  // Phase runners consume a shield on the first volley. Menders recover
  // three HP each surviving tick, capped at the base soldier health.

  // Opponent writes two bounded synapses. Armor never heals; pack
  // recovery requires a surviving neighbor and cannot resurrect a kill.
  const loss=relu(0,...damage[i].map(([x,w])=>[x,-w]))
  const block=boost(one,['plate'])
  const raw=relu(0,'h'+i,neg(relu(0,loss,neg(block))))
  const protectedHP=lane?choose(raw,'h'+i,'shield'+i):raw
  shields[i]=lane?and('shield'+i,eq(relu(0,'h'+i,neg(raw)),0),eq(exit,0)):relu(0)
  const healing=lane?relu(0):gate(clamp(relu(25,['scale',2],neg(raw)),3),and(medics,eq('tank'+i,0),ge(raw,1)))
  const neighbor=ge(relu(0,...slots.flatMap((q,j)=>i!==j&&Math.abs(pos-q.pos)<=2?[present[j]]:[])),1)
  const regen=boost(and(neighbor,ge(raw,1)),['pack'])
  const recover=relu(0,regen,neg(relu(0,regen,protectedHP,neg('h'+i))))
  const left=relu(0,protectedHP,healing,recover)
  const alive=ge(left,1)
  const killed=relu(-1,tick,present[i],neg(alive))
  if(lane)rewards.push([killed,enemies[0].reward])
  else{
    const tank='tank'+i
    tanks[i]=and(tank,alive,eq(exit,0))
    rewards.push([killed,enemies[1].reward],[and(killed,tank),enemies[2].reward-enemies[1].reward])
  }
  const escaped=and(tick,alive,exit)
  leaks.push(neg(escaped))
  // Record final position once per enemy. A breach is worth 80 points.
  const result=relu(0,[killed,slots[i].pos+1],[escaped,80])
  if(lane)observations[0].push(result)
  else{
    const heavy=gate(result,'tank'+i)
    observations[1].push(result,neg(heavy))
    observations[2].push(heavy)
  }
  return gate(left,eq(exit,0))
})
// The selected plan is latched at launch. Only model neurons schedule spawns.
const plans=waves.flatMap(({plans},w)=>plans.map((p,k)=>({
  ...p,gap:w===0?2:[2,1,3][k],on:and(eq(clamp('wave',6),w+1),eq('plan',k))
})))
const extras=[[0,0,0,0],[1,1,1,1,1,1,1,1],[0,1,0,1]]
// Compress crowds and stagger heavy units. The whole schedule is locked
// before purchases. The speed allowance still counts movement per unit.
const schedule=plans.map(p=>({
  ...p,times:Array.from({length:p.order.length+extras[1].length},(_,i)=>eq('clock',1+p.gap*i))
}))
const spawn=enemies.map((_,k)=>relu(0,...schedule.map(({on,order,times})=>
  and(on,relu(0,...times.filter((_,i)=>order[i]===k))))))
const enabled=extras[1].map((_,i)=>ge('extra',i+1))
const reinforcements=extras[1].map((_,i)=>and(enabled[i],relu(0,...schedule.map(p=>and(p.on,p.times[p.order.length+i])))))
const sent=relu(0,...plans.map(p=>and(p.on,ge(relu(0,'clock',['extra',-p.gap]),1+p.gap*(p.order.length-1)))))
const escort=enemies.map((_,k)=>enabled.map((_,i)=>
  relu(0,...extras.flatMap((row,m)=>row[i]===k?[eq('plan',m)]:[]))))
const fresh=spawn.map((x,k)=>relu(0,[x,enemies[k].hp],[gate('scale',x),k+1],...escort[k].map((matches,i)=>
  gate(k?'armorS':'armorR',and(matches,reinforcements[i])))))
const hold=(key,value)=>relu(0,key,neg(gate(key,tick)),gate(value,tick))
slots.forEach(({lane,prev},i)=>{
  const entry=lane?fresh[0]:relu(0,fresh[1],fresh[2])
  out['shield'+i]=hold('shield'+i,prev===null?(lane?and(phases,ge(entry,1)):relu(0)):shields[prev])
  out['h'+i]=hold('h'+i,prev===null?entry:hp[prev])
  if(!lane)out['tank'+i]=hold('tank'+i,prev===null?spawn[2]:tanks[prev])
})
const remaining=relu(0,...slots.map((_,i)=>out['h'+i]))
const finish=and(tick,sent,eq(remaining,0))
out.clock=relu(0,'clock',start,tick,neg(gate(relu(1,'clock'),finish)))
// Keep the difficulty clock bounded. A separate base-1000 display counter
// carries without feeding large integers back into combat or reset gates.
out.wave=clamp(relu(0,'wave',start),100)
let carry=start
for(const key of ['units','thousands','millions']){
  const value=relu(0,key,carry)
  carry=ge(value,1000)
  out[key]=relu(0,value,[carry,-1000])
}
const price=relu(110,['wave',8],[hard,30],[easy,-30])
const repair=and('repair','infinite',live,eq(run,0),ge('wave',1),eq(ge('life',6),0),ge(relu(1,'cash',neg(price)),1))
out.price=gate(relu(110,[out.wave,8],[hard,30],[easy,-30]),ge(out.wave,1))
const income=relu(0,...rewards)
out.cash=clamp(relu(0,'cash',...expenses,...harvest,income,gate(income,bounty),[finish,20],neg(gate(price,repair))),3000)
out.life=relu(0,'life',...leaks,repair)
out.lost=eq(out.life,0)
out.won=relu(0,'won',relu(-1,finish,eq('wave',waves.length),neg(out.lost),neg('infinite')))
// Unsigned floor division for a quotient <= 127. All operations are
// affine + ReLU, including comparisons, so no floating-point tie drift.
function divide(total,count){
  let remainder=total
  const bits=[]
  for(let weight=64;weight>=1;weight/=2){
    const bit=ge(relu(1,remainder,[count,-weight]),1)
    bits.push([bit,weight])
    remainder=relu(0,remainder,[gate(count,bit),-weight])
  }
  return relu(0,...bits)
}
const idle=and(eq(out.clock,0),eq(out.lost,0),eq(out.won,0))
const pick=(old,next,change)=>relu(0,old,neg(gate(old,change)),gate(next,change))
const scores=enemies.map((_,k)=>{
  const sum=relu(0,'reach'+k,...observations[k])
  out['reach'+k]=relu(0,sum,neg(gate(sum,finish)))
  const count=relu(0,...plans.map(p=>[p.on,p.counts[k]]),...enabled.map((e,i)=>and(e,escort[k][i])))
  const mean=divide(sum,count)
  const prior='memory'+k
  const average=divide(relu(0,prior,mean),relu(2))
  const learned=pick(average,mean,eq('wave',1))
  const memory=out[prior]=pick(prior,learned,finish)
  // Runners cross short splash zones; crowds saturate snipers; tanks
  // soak basic shots. Outcome feedback can override these prior biases.
  const pressure=relu(0,...pads.map((_,i)=>gate(out['t'+i],eq(out['kind'+i],[3,2,1][k]))))
  const bonus=relu(0,pressure,neg(relu(-6,pressure)))
  const score=relu(0,[memory,[3,2,1][k]],[bonus,22])
  out['score'+k]=pick('score'+k,score,idle)
  return score
})
const winners=scores.map((score,k)=>and(...scores.flatMap((other,j)=>
  j===k?[]:[ge(relu(1,score,neg(other)),j<k?2:1)])))
const choice=relu(0,winners[1],[winners[2],2])
out.plan=pick('plan',choice,and(idle,finish))
// Set the next allowance only after the last enemy leaves. Purchases
// between waves cannot increase the locked health of reinforcements.
const adjust=and(finish,idle)
// The browser supplies only a starting seed. Modulo 1024, 5x+1 has a
// full period. Advance once per completed endless wave, never on purchases.
const evolve=and(adjust,'infinite')
const seeded=and(openShop,relu(0,...seeds))
const seedValue=relu(0,...seeds.map((t,i)=>[t,i*15+7]))
const random=roll('rng'),noise=roll(roll(random))
out.rng=choose(choose('rng',seedValue,seeded),random,evolve)
const breaches=relu(0,'breaches',...leaks.map(([node])=>node))
out.breaches=choose(breaches,relu(0),finish)
const setback=gate(clamp(breaches,3),'infinite')
const strength=relu(-3,out.life,scarce,[hard,2],[easy,-2],clamp('wave',9),[setback,-2])
const heat=clamp(strength,12)
out.heat=choose('heat',heat,evolve)
const danger=relu(0,random,[heat,50])
const shortcut=and(ge(heat,4),ge(danger,980))
const narrows=and(ge(heat,7),ge(danger,1310))
out.route=choose('route',relu(0,shortcut,narrows),evolve)
const odds=relu(0,noise,[heat,32])
const reward=eq(ge(odds,290),0)
const mutation=and(ge(heat,4),ge(odds,740))
out.event=choose('event',relu(0,[reward,3],mutation,and(mutation,ge(noise,775))),evolve)
const growth=relu(-5,'wave')
out.scale=choose('scale',relu(0,[growth,7],[gate(growth,hard),3], [gate(growth,easy),-3]),evolve)
const lead=relu(-7,[out.life,2],clamp('wave',7),neg(easy),hard,[setback,-2])
const floor=relu(1,neg(easy),hard)
const pressure=relu(0,floor,relu(0,lead,neg(floor)))
const capped=relu(0,pressure,neg(relu(-4,pressure)))
const units=relu(0,capped,neg(relu(-1,capped,neg('wave'))))
out.extra=pick('extra',relu(0,units,gate(units,eq(choice,1))),adjust)
for(const lane of [0,1]){
  const key=lane?'armorR':'armorS'
  const power=relu(0,...coverage[lane])
  const unit=lane?1:2
  const cap=relu(15*unit,['wave',48*unit],[gate('wave',eq(choice,1)),-34*unit])
  const hp=clamp(relu(11*unit,power,neg(relu(0,power,neg(cap))),['wave',5*unit],[easy,-6*unit],[hard,7*unit]),3500)
  out[key]=pick(key,hp,adjust)
}
// Produce the next wave's mutable defense coefficients from observed play.
const change=and(adjust,evo)
const depth=clamp(relu(0,'wave',scarce,hard,neg(easy)),6)
const retainPlate=and(ge('plate',1),ge(out.memory2,24))
const retainPack=and(ge('pack',1),ge(out.memory1,24))
const plate=clamp(relu(0,ge(depth,2),ge(depth,5),retainPlate,eq(choice,2),neg(setback)),4)
const pack=clamp(relu(0,eq(choice,1),retainPack,ge(noise,600),neg(setback)),3)
// Challenge three defensive genomes on two copies of this board each.
// Transfer one point, never increase the total budget. Prefer boards
// where a purchase can change the result. Hard favors more pressure.
const toPlate=and(ge('pack',1),eq(ge('plate',4),0))
const toPack=and(ge('plate',1),eq(ge('pack',3),0))
const variants=[
  ['plate','pack'],
  [relu(0,'plate',toPlate),relu(0,'pack',neg(toPlate))],
  [relu(0,'plate',neg(toPack)),relu(0,'pack',toPack)]
]
const quality=variants.map((_,i)=>{
  const before='result'+(2*i),after='result'+(2*i+1)
  const improvement=relu(0,after,neg(before))
  const recoverable=ge(after,1)
  return relu(8000,neg(before),improvement,improvement,[recoverable,9000],
    gate(after,easy),neg(gate(after,hard)))
})
const chosen=pickBest(quality)
for(const [j,key] of ['plate','pack'].entries()){
  const target=relu(0,...variants.map((g,i)=>gate(g[j],chosen[i])))
  const trial=relu(0,...variants.map((g,i)=>gate(g[j],relu(0,duels[2*i],duels[2*i+1]))))
  const learned=choose(key,j?pack:plate,change)
  out[key]=choose(choose(learned,target,'resolve'),trial,spar)
}
duels.forEach((_,i)=>out['result'+i]=relu(0))
out.redrawn=choose(relu(0,'redrawn',reroll),relu(0),relu(0,change,select))
out.pending=and(out.forge,eq(probe,0),eq(draft,0),live,ge(relu(0,'pending',change,reroll,and(openShop,'evolution'),and(openShop,resupply)),1))
// Score a completed rollout by surviving lives, then the distance denied.
const value=relu(480,[clamp(out.life,6),560],...enemies.map((_,k)=>[out['memory'+k],-2]),...Array.from({length:12},(_,j)=>ge(out.cash,25*(j+1))))
out.fitness=choose('fitness',gate(value,finish),relu(0,finish,and(out.lost,live,eq(finish,0))))
const futureRoll=roll(streamFor(out.rng,out.redrawn))
const futurePool=relu(0,ge(futureRoll,342),ge(futureRoll,683))
tests.forEach((_,j)=>probeFlags.push(and(out.forge,out.pending,relu(0,eq(out.mode,1),
  and(eq(out.mode,0),eq(futurePool,Math.floor(j/3)))))))
const rollout={action:ids.draft,begin:ids.launch,advance:ids.step,
  running:ids.clock,limit:120,value:ids.fitness}
const duelReady=and(out.forge,out.pending,ge(out.wave,1),eq(out.redrawn,0))
const searches=[
  {...rollout,branches:duels.map(t=>ids[t]),enable:duels.map(()=>duelReady),
    results:duels.map((_,i)=>ids['result'+i]),resolve:ids.resolve},
  {...rollout,branches:tests.map(t=>ids[t]),results,enable:probeFlags}
]
const outputs=keys.map(k=>relu(0,neg(gate(out[k],'reset')),out[k],['reset',({cash:100,life:6})[k]??0]))
const model={tokens,keys,rows,outputs,path,pads,towers,shots,enemies,slots,waves,extras,modes,routes,maps,seeds,writes,searches,parts}
for(const [i,row] of rows.entries()){
  if(!row.every(Number.isFinite))throw Error('Invalid coefficient in row '+i)
  for(let j=1;j<row.length;j+=2)if(row[j]<0||row[j]>=tokens.length+keys.length+i)throw Error('Bad source in row '+i)
}
writeFileSync('weights.js','globalThis.model='+JSON.stringify(model)+';\n')
console.log(rows.length,'units',rows.reduce((a,r)=>a+(r.length+1)/2,0),'parameters')
