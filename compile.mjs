import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {routes,pads,slots,towers,maps} from './board.mjs'
const modes=['Easy','Normal','Hard','Extreme']
const discoveries=[
 ['Research','Select a tower to choose an upgrade. Its combat history shapes the choices.'],
 ['Runners','Fast enemies use the outer track and move two cells per tick.'],
 ['Sniper','Build a long-range tower. It hits one enemy for 25 every three ticks.'],
 ['Splash','Build a tower that deals 12 damage to every enemy in range every two ticks.'],
 ['Resonance','Upgraded towers gain 6 damage near another tower within three grid steps.'],
 ['Salvage','Select a tower to sell it between waves. The panel shows its refund.'],
 ['Construction windows','New sites rotate between waves. Existing towers stay in place.'],
 ['Core repair','Between waves, spend 120 gold to restore one life, up to six.'],
 ['Armor','Incoming enemies block 3 damage from each volley.'],
 ['Menders','Wounded enemies recover up to 2 HP each tick.'],
 ['Phase','New enemies absorb their first damaging volley.'],
 ['Cutoff','The route turns earlier, bypassing the top right corner.'],
 ['Pack','Enemies with a neighbor within two path cells recover up to 4 damage per hit.'],
 ['Gold rush','Kills pay double gold.']
]
const branches=[
 ['Impact','+6 damage per hit.'],
 ['Fork','Hit a second target in range for half of base damage, rounded down.'],
 ['Piercing','Pass excess base damage to the next target in range.'],
 ['Flak','+15 damage against runners.'],
 ['Harvest','Earn 1 gold per volley that hits.']
]
const seeds=Array.from({length:64},(_,i)=>'seed'+i)
const tests=Array.from({length:14},(_,i)=>'trial'+i)
const tokens=['reset','launch','step','repair','deal',...tests,...modes,...seeds,
  ...pads.flatMap((_,i)=>[...towers.map(t=>t.name+i),'sell'+i,'A'+i,'B'+i])]
const keys=['mode','wave','units','thousands','millions','clock','rng','life','cash','lost','warn','interval','event','pending','notice','known','logWave','route','pressure','wounds','practice','familiar','pace','maxHP','count','sealed','score','moves','limit','ready','intent','signal','forecast',
 ...tests.map((_,j)=>'result'+j),
 ...discoveries.map((_,j)=>'seen'+j),
 ...Array.from({length:16},(_,j)=>['log'+j,'when'+j]).flat(),
 ...pads.flatMap((_,i)=>['kind','t','cd','fast','crowd','over','branch','impact','fork','pierce','flak','mint','refund','open','buy','price','linked','sellable','power','fastPower'].map(k=>k+i)),
 ...slots.flatMap((_,j)=>['h'+j,'shield'+j,'max'+j])]
const coverage=routes.map(()=>pads.map(()=>towers.map(()=>[])))
let rows=[]
const writes=[],shots=[],out={}
const base=keys.length+tokens.length,ids=Object.fromEntries([...tokens,...keys].map((k,i)=>[k,i]))
function r(b,...terms){
 const row=[b]
 for(const term of terms){
   const [x,w]=Array.isArray(term)?term:[term,1]
   const src=typeof x==='string'?ids[x]:x
   if(!Number.isInteger(src)||src>=base+rows.length||!Number.isFinite(w))throw Error('Invalid source '+x)
   row.push(src,w)
 }
 rows.push(row)
 return base+rows.length-1
}
const n=x=>[x,-1], no=x=>r(1,n(x)), ge=(x,t)=>r(0,r(1-t,x),n(r(-t,x)))
const eq=(x,t)=>r(1,n(r(-t,x)),n(r(t,n(x))))
const and=(...xs)=>r(1-xs.length,...xs), any=(...xs)=>ge(r(0,...xs),1)
const cap=(x,t)=>r(0,x,n(r(-t,x))),gate=(x,b)=>r(-8192,x,[b,8192])
const pick=(x,y,b)=>r(0,x,n(gate(x,b)),gate(y,b))
const argmax=arr=>arr.map((x,i)=>and(...arr.flatMap((y,j)=>j===i?[]:[ge(r(1,x,n(y)),j<i?2:1)])))
const code=bits=>r(0,...bits.map((x,j)=>[x,j+1]))
const roll=x=>{
 const z=r(1,[x,5])
 return r(0,z,...[1,2,3,4].map(i=>[ge(z,i*1024),-1024]))
}
const one=r(1),zero=r(0)
const synapse=(key,x)=>{
 const unit=r(0,[x,0])
 writes.push({key:ids[key],row:unit-base,column:2})
 return unit
}
const [easy,normal,hard,extreme]=modes.map((_,k)=>eq('mode',k))
const live=no('lost'),run=ge('clock',1),idle=and(live,no(run))
const setup=and(idle,eq('wave',0),eq(r(0,...pads.map((_,i)=>'t'+i)),0))
out.mode=pick('mode',r(0,...modes.map((m,j)=>[m,j])),and(setup,any(...modes)))
const start=and(idle,'launch',no('pending'))
const waiting=ge('warn',1),pulse=and(run,live,'step'),tick=and(pulse,no(waiting))
const warnStart=and(tick,extreme,eq('clock',4))
const warnEnd=and(pulse,eq('warn',1))
out.warn=r(0,'warn',[warnStart,12],n(and(pulse,waiting)))
const seed=and(setup,any(...seeds))
const ready=and(live,no('pending'),no('sealed'))
const sims=any(...tests)
const present=slots.map((_,j)=>ge('h'+j,1))
const priority=slots.map((_,i)=>i).sort((i,j)=>slots[j].pos-slots[i].pos)
const onMap=routes.map((_,m)=>eq('route',m))
const damage=slots.map(()=>[]),costs=[],earn=[],actions=[],refunds=[]
const seen=i=>'seen'+i
const event=i=>eq('event',i+1)

const money=t=>ge('cash',t)
const repair=and(idle,seen(7),'repair',no(ge('life',6)),money(120))
costs.push([repair,-120])
const battleLoss=[],progress=[]
const pool=Array.from({length:6},(_,i)=>pads.map((_,j)=>j).filter(j=>j%6===i))
const offers=[]
let stream=roll('rng')
for(const sites of pool){
  stream=roll(stream)
  const index=r(0,...[205,410,615,820].map(t=>ge(stream,t)))
  for(const shift of [0,2]){
    let found=zero
    for(let j=4;j>=0;j--){
      const opt=r(0,...sites.map((_,k)=>[eq(index,k),sites[(k+j+shift)%5]+1]))
      const vacant=any(...sites.map(i=>and(eq(opt,i+1),eq('t'+i,0))))
      found=pick(found,opt,vacant)
    }
    offers.push(found)
  }
}
const dealt=and(idle,'deal','pending')
const selected=pool.map((_,k)=>pick(offers[2*k],offers[2*k+1],
 ge(r(0,'result'+(2*k+1),n('result'+(2*k))),1)))
tests.forEach((_,j)=>out['result'+j]=zero)
const trades=[]
pads.forEach(([a,b],i)=>{
 const key=k=>k+i
 const tier=key('t'),kind=key('kind'),cd=key('cd')
 const empty=eq(tier,0),owned=towers.map((_,k)=>eq(kind,k+1))
 const neighbors=any(...pads.flatMap(([x,y],j)=>i!==j&&Math.abs(a-x)+Math.abs(b-y)<=3?['t'+j]:[]))
 const link=and(seen(4),neighbors,ge(tier,2))
 const sell=and(idle,seen(5),'sell'+i,no(empty),no('pending'),any(easy,normal,no('moves')))
 trades.push(sell)
 const age=key('open'),free=any(no('limit'),ge(age,1))
 const trial=any(...offers.map((o,j)=>and(tests[j],eq(o,i+1))),and(tests[13],eq(offers[0],i+1)))
 const built=[],upgrades=[]
 const upgradesOpen=and(ready,seen(0),no(empty),no(ge(tier,3)))
 const alt=r(0,...branches.map((_,j)=>[eq(key('branch'),j+1),j+1]))
 const branchActive=and('B'+i,ge(alt,1))
 const improve=any('A'+i,branchActive)
 const hits=[],excess=[],groups=[],fastHits=[],reload=[]
 const linkedPower=link
 const impact=synapse(key('impact'),one),flak=synapse(key('flak'),one)
 const fork=synapse(key('fork'),one),pierce=synapse(key('pierce'),one)
 const extra=r(0,[impact,6],[linkedPower,6])
 const paid=key('refund')
 earn.push(gate(paid,sell))
 towers.forEach((t,k)=>{
   const unlocked=k===0?one:seen(k+1)
   const build=and(empty,unlocked,money(t.cost[0]),any(and(ready,free,t.name+i),k===0?trial:zero))
   built.push(build)
   costs.push([build,-t.cost[0]])
   for(let level=1;level<=2;level++){
     const eligible=and(owned[k],eq(tier,level))
     const up=and(upgradesOpen,improve,eligible,money(t.cost[level]))
     upgrades.push(up);costs.push([up,-t.cost[level]])
   }
   const fire=and(tick,owned[k],eq(cd,0))
   reload.push([fire,t.rate-1])
   let first=fire,second=zero,spill=zero
   for(const j of priority){
     const {pos,lane}=slots[j]
     const mapsHere=routes.flatMap((path,m)=>{
       const q=path[pos]
       if(!q||Math.abs(q[0]-a)+Math.abs(q[1]-b)>t.range)return []
       // Export the same reach mask used to wire the targeting neurons.
       if(!lane)coverage[m][i][k].push(pos)
       return [onMap[m]]
     })
     if(!mapsHere.length)continue
     const valid=and(present[j],r(0,...mapsHere))
     const head=and(first,valid)
     const tail=t.all?zero:and(second,valid)
     const bonus=lane?r(0,extra,[flak,15]):extra
     const power=r(t.damage,bonus)
     const over=r(t.damage,n('h'+j))
     excess.push(and(head,ge(over,1)))
     const bounce=t.all?zero:gate(r(0,[fork,Math.floor(t.damage/2)],gate(spill,pierce)),tail)
     damage[j].push(gate(power,head),bounce)
     const hit=any(head,ge(bounce,1))
     shots.push([i,j,hit]);hits.push(hit)
     if(lane)fastHits.push(hit)
     groups.push(and(fire,valid))
     if(!t.all){
       first=r(0,first,n(head))
       second=r(0,second,head,n(tail))
       spill=r(0,spill,gate(over,head))
     }
   }
 })
 const buy=any(...built),up=any(...upgrades)
 actions.push(buy,up,sell)
 const resetIfSold=x=>gate(x,no(sell))
 out[tier]=resetIfSold(r(0,tier,buy,up))
 out[kind]=resetIfSold(r(0,kind,code(built)))
 out[cd]=resetIfSold(r(0,cd,n(and(tick,ge(cd,1))),...reload))
 const tapped=any(...hits)
 earn.push(synapse(key('mint'),tapped))
 for(const [name,mark] of [['over',any(...excess)],['crowd',ge(r(0,...groups),2)],['fast',any(...fastHits)]]){
   out[key(name)]=resetIfSold(cap(r(0,key(name),mark),999))
 }
 for(const [j,name] of ['impact','fork','pierce','flak','mint'].entries()){
   const take=j===0?'A'+i:and(branchActive,eq(alt,j+1))
   out[key(name)]=resetIfSold(r(0,key(name),and(up,take)))
 }
 // Missing flak history never unlocks it. Keep Splash on single-volley
 // upgrades. A purchased branch is never offered twice.
 const single=no(eq(out[kind],3))
 const options=[
   and(single,ge(out[key('crowd')],1),no(out[key('fork')])),
   and(single,ge(out[key('over')],1),no(out[key('pierce')])),
   and(ge(out[key('fast')],1),no(out[key('flak')])),
   and(any(out[key('over')],out[key('fast')],out[key('crowd')]),no(out[key('mint')]))
 ]
 const scores=options.map((ok,j)=>gate(r([2,3,5,1][j],...[['crowd'],['over'],['fast'],[]][j].map(z=>out[key(z)])),ok))
 const branch=gate(r(0,...argmax(scores).map((x,j)=>[x,j+2])),any(...options))
 out[key('branch')]=branch
 // Financial readouts for the renderer are generated from the new board.
 const after=towers.map((_,k)=>eq(out[kind],k+1))
 out[key('price')]=r(0,...towers.flatMap((t,k)=>[1,2].map(j=>[and(after[k],eq(out[tier],j)),t.cost[j]])))
 out[paid]=r(0,...towers.flatMap((t,k)=>t.cost.map((_,j)=>{
   const total=t.cost.slice(0,j+1).reduce((u,v)=>u+v)
   return gate(r(0,...[1,.75,.5,.25].map((p,q)=>[[easy,normal,hard,extreme][q],Math.floor(total*p)])),and(after[k],eq(out[tier],j+1)))
 })))
})
// The extra track is dormant until runners are discovered.
const shields=[],survivors=[],kills=[]
const armor=synapse('signal',one)
slots.forEach(({lane,pos},i)=>{
 const exit=r(0,...routes.flatMap((route,m)=>pos<route.length&&pos+(lane?2:1)>=route.length?[onMap[m]]:[]))
 const loss=r(0,...damage[i])
 const block=and('shield'+i,ge(loss,1))
 const raw=r(0,'h'+i,n(gate(r(0,loss,n(armor)),no(block))))
 const ally=any(...slots.flatMap((q,j)=>i!==j&&Math.abs(q.pos-pos)<=2?[present[j]]:[]))
 const healed=gate(cap(r(0,'max'+i,n(raw)),2),event(9))
 const group=gate(cap(r(0,'h'+i,n(raw)),4),and(event(12),ally))
 const hp=gate(r(0,raw,healed,group),ge(raw,1))
 const alive=ge(hp,1)
 const dead=and(tick,present[i],no(alive))
 kills.push(dead)
 const leak=and(tick,alive,exit)
 battleLoss.push(leak)
 progress.push([dead,pos+1],[leak,80])
 survivors.push(gate(hp,no(exit)))
 shields.push(and('shield'+i,no(block),no(exit)))
})
// Checkpointed difficulty and spawn schedule. A sliding budget responds
// to recent penetration and lives instead of scaling with tower damage.
const hold=(key,x)=>pick(key,x,tick)
const spawnAt=Array.from({length:16},(_,j)=>and(eq('clock',1+j*3),ge('count',j+1)))
const spawn=r(0,...spawnAt)
const swift=and(seen(1),r(0,...spawnAt.filter((_,j)=>j%3===2)))
const fresh=gate('maxHP',spawn)
slots.forEach(({prev,lane},i)=>{
 const arriving=prev===null?gate(fresh,lane?swift:no(swift)):survivors[prev]
 out['h'+i]=hold('h'+i,arriving)
 out['shield'+i]=hold('shield'+i,prev===null?and(ge(arriving,1),event(10)):shields[prev])
 out['max'+i]=hold('max'+i,prev===null?arriving:gate('max'+prev,ge(arriving,1)))
})
const sent=ge(r(3,'clock',['count',-3]),1)
const finish=and(tick,sent,no(any(...slots.map((_,i)=>out['h'+i]))))
out.clock=r(0,'clock',tick,start,n(gate(r(1,'clock'),finish)))
out.wave=cap(r(0,'wave',start),500)
let carry=start
for(const key of ['units','thousands','millions']){
 const value=r(0,key,carry)
 carry=ge(value,1000)
 out[key]=r(0,value,[carry,-1000])
}
const income=r(0,...kills)
out.cash=cap(r(0,'cash',...costs,...earn,[income,7],[gate(income,event(13)),7],[finish,12]),3000)
out.life=r(0,'life',repair,...battleLoss.map(n))
out.lost=eq(out.life,0)
const clear=and(finish,no(out.lost))
const wounds=r(0,'wounds',...battleLoss)
out.wounds=gate(wounds,no(finish))
const distance=cap(r(0,'pace',...progress),1600)
out.pace=gate(distance,no(finish))
const clean=and(eq(wounds,0),no(ge(r(0,distance,['count',-18]),1)))
const pressure=cap(r(0,'pressure',clean,[wounds,-2]),10)
out.pressure=pick('pressure',pressure,clear)
const tier=r(0,one,no(easy),hard,extreme)
const slope=r(0,['wave',3],[gate('wave',no(easy)),2],[gate('wave',hard),2],gate('wave',extreme))
// Ramp continuously after the twelfth wave. Settle the next forecast
// before the player can spend. The second copy tries a Basic purchase.
const late=r(-12,'wave')
const ramp=r(0,[late,5],[gate(late,no(easy)),4],[gate(late,hard),3])
const budget=cap(r(8,slope,[pressure,2],ramp),3600)
const defended=ge('result13',1)
const needsRelief=and(dealt,'forecast',no(defended))
const unchallenged=and(dealt,'forecast',defended,ge('result12',6550),hard)
const revised=r(0,'maxHP',n(gate(cap(r(-10,'maxHP'),80),needsRelief)),[unchallenged,4])
out.maxHP=pick(revised,budget,clear)
out.count=pick('count',cap(r(3,tier,clampWave('wave'),ge(pressure,6)),16),clear)
function clampWave(x){return cap(x,9)}
out.score=pick('score',r(1600,[out.life,900],n(distance)),any(finish,and(live,out.lost)))
out.moves=gate(any('moves',...trades),no(finish))
const random=roll('rng')
out.rng=pick(pick('rng',random,clear),r(0,...seeds.map((t,i)=>[t,13*i+9])),seed)
// Discovery is one shared budget. Practice is evidence, not a timer.
// Unused shops and insufficient gold count neither for nor against mastery.
const experience=any(...actions,repair)
out.practice=gate(any('practice',experience),no(finish))
const success=and(no(ge(wounds,1)),any('practice',experience,clean))
out.familiar=pick('familiar',cap(r(0,'familiar',success,n(ge(wounds,1))),6),clear)
const interval=r(1,normal,[easy,2])
const due=and(clear,no(extreme),ge(r(2,'interval',n(interval)),1))
out.interval=pick('interval',gate(r(1,'interval'),no(any(due,extreme))),clear)
const discover=any(due,warnEnd)
const stamp=r(0,out.units,no(extreme))
const built=any(...pads.map((_,i)=>out['t'+i]))
const trained=any(...pads.map((_,i)=>ge(out['t'+i],2)))
const dense=any(...pads.map((_,i)=>ge(out['crowd'+i],2)))
const surplus=any(...pads.map((_,i)=>ge(out['over'+i],1)))
const towersUsed=towers.map((_,k)=>any(...pads.map((_,i)=>eq(out['kind'+i],k+1))))
const depth=ge('known',2),mature=ge('known',4)
const needsPractice=no(ge(out.familiar,2))
// Prefer a related discovery after a breach, and avoid cooperation
// mechanics before the player has actually tried upgrading.
const struggled=any(ge(wounds,1),needsPractice)
const tried=any('practice',experience)
const goals=[
 [built,6,surplus,needsPractice],[one,5,clean],[depth,4,seen(1),and(struggled,seen(1))],[depth,4,dense,and(struggled,dense)],
 [and(trained,mature),3,trained,tried],[depth,2,needsPractice],
 [and(mature,seen(5),no(easy)),3,hard],[and(depth,no(ge(out.life,6))),5,needsPractice],
 [depth,2,towersUsed[0]],[depth,2,towersUsed[1]],[mature,2,towersUsed[2]],
 [and(mature,seen(5)),2,clean],[mature,2,dense],[depth,2,needsPractice]
]
// Bias only eligible discoveries. Personalization never edits combat stats.
const counterBias=towers.map(()=>r(0))
let noise=random
const candidates=goals.map(([valid,base,...reasons],i)=>{
 noise=roll(noise)
 const eligible=and(valid,i<8?no(seen(i)):no(event(i)))
 const freshRule=no(seen(i))
 return gate(r(base,[freshRule,14],counterBias[i-8]??zero,...reasons.map(x=>[x,3]),
   ...[128,256,384,512,640,768,896].map(t=>ge(noise,t))),eligible)
})
const proposed=gate(code(argmax(candidates)),any(...candidates))
// Extreme commits before launch. The warning starts on tick four.
// Mid-wave mutations never move enemies. Routes apply at the next boundary.
out.intent=pick('intent',proposed,clear)
const rule=pick(proposed,'intent',extreme)
const introduce=and(discover,ge(rule,1))
out.notice=pick('notice',rule,introduce)
out.logWave=pick('logWave',stamp,introduce)
out.known=cap(r(0,'known',introduce),99)
for(let i=0;i<16;i++){
 out['log'+i]=pick('log'+i,i?'log'+(i-1):rule,introduce)
 out['when'+i]=pick('when'+i,i?'when'+(i-1):stamp,introduce)
}
discoveries.forEach((_,i)=>out[seen(i)]=any(seen(i),and(introduce,eq(rule,i+1))))
// Permanent technologies remain. Only one environment modifier is active.
out.event=pick('event',rule,and(discover,ge(rule,9)))
out.signal=r(0,[eq(out.event,9),3])
out.route=pick('route',r(0,eq(out.event,12)),clear)
// Extreme's first site discovery does not revoke mid-wave construction.
out.sealed=and(ge(out.clock,1),extreme,any('sealed',and(start,seen(6))))
const renewal=and(clear,out[seen(6)],no(easy))
const forecast=and(clear,any(due,extreme))
out.forecast=and(no(any(sims,dealt)),any('forecast',forecast))
const renew=any(renewal,forecast)
out.pending=and(no(sims),no(dealt),any('pending',renew))
out.limit=pick('limit',and(out[seen(6)],no(easy)),clear)
out.ready=and(no(out.sealed),no(out.lost),no(out.pending))
pads.forEach(([a,b],i)=>{
 const key=k=>k+i
 const group=i%6
 const lifetime=r(1,[normal,2])
 const grant=and(dealt,out.limit,eq(selected[group],i+1),any(no(extreme),group<3?one:zero))
 const aged=r(0,key('open'),n(clear))
 out[key('open')]=pick(aged,lifetime,grant)
 out[key('buy')]=and(out.ready,eq(out[key('t')],0),any(no(out.limit),ge(out[key('open')],1)))
 out[key('sellable')]=and(out[seen(5)],no(ge(out.clock,1)),any(easy,normal,no(out.moves)),ge(out[key('t')],1),no(out.lost))
 out[key('linked')]=and(out[seen(4)],ge(out[key('t')],2),any(...pads.flatMap(([x,y],j)=>j!==i&&Math.abs(x-a)+Math.abs(y-b)<=3?[out['t'+j]]:[])))
 // Readouts describe the next volley before enemy defenses.
 out[key('power')]=r(0,...towers.map((t,k)=>[eq(out[key('kind')],k+1),t.damage]),
   [out[key('impact')],6],[out[key('linked')],6])
 out[key('fastPower')]=r(0,out[key('power')],[out[key('flak')],15])
})
// For Normal, run two legal site trials per pool. Other modes never need
// this search. The cell runtime only replays generic model-defined tokens.
const trialEnable=and(out.pending,normal,out.limit)
const searches=[{action:ids.deal,branches:tests.map(t=>ids[t]),enable:tests.map((_,j)=>j<12?trialEnable:out.forecast),
  begin:ids.launch,advance:ids.step,limit:130,running:ids.clock,value:ids.score,results:tests.map((_,j)=>ids['result'+j])}]
const initial={life:6,cash:100,count:4,maxHP:10,ready:1,intent:1}
const outputs=keys.map(k=>r(0,out[k],n(gate(out[k],'reset')),['reset',initial[k]??(k.startsWith('buy')?1:0)]))
// Compile a second feed-forward graph using the same state addresses.
// Only public board information enters the graph. No seed, future rules,
// planning scores, other players' actions or private trial outcomes.
function compileDefender(){
 const gameRows=rows
 rows=[]
 const routesNow=routes.map((_,i)=>eq('route',i))
 const candidates=[]
 const preference=Array.from({length:5+pads.length},()=>r(0))
 function offer(token,legal,score,...bonuses){
   const match=/^(Basic|Sniper|Splash|A|B)(\d+)$/.exec(token)
   const type=match&&[...towers.map(t=>t.name),'A','B'].indexOf(match[1])
   const imitate=match? r(0,score,[preference[type],9],[preference[5+Number(match[2])],16]):score
   candidates.push({action:r(ids[token]),steady:gate(score,legal),apprentice:gate(imitate,legal),
     responsive:gate(r(0,score,...bonuses),legal)})
 }
 const armored=eq('event',9),pack=eq('event',13),rush=ge('count',8)
 const planning=and('ready',eq('clock',0),no('lost'))
 offer('launch',planning,r(1))
 offer('repair',and(planning,'seen7',ge('cash',120),no(ge('life',6))),r(10),[no(ge('life',3)),180])
 pads.forEach((_,i)=>{
   const reach=towers.map((t,k)=>r(0,...routesNow.map((on,m)=>[on,coverage[m][i][k].length])))
   towers.forEach((t,k)=>{
     const legal=and(planning,'buy'+i,ge('cash',t.cost[0]),...(k?['seen'+(k+1)]:[]))
     const score=r(2,[reach[k],[9,5,8][k]])
     const bonuses=[[[eq('event',11),12]],[[armored,40],[ge('maxHP',35),18]],
       [[pack,45],[rush,30]]]
     offer(t.name+i,legal,score,...bonuses[k])
   })
   const price='price'+i, branch='branch'+i
   const canUpgrade=and(planning,'seen0',ge(price,1),ge(r(1,'cash',n(price)),1))
   const reachOwned=r(0,...reach.map((v,k)=>gate(v,eq('kind'+i,k+1))))
   offer('A'+i,canUpgrade,r(18,[reachOwned,4]),[armored,20])
   offer('B'+i,and(canUpgrade,ge(branch,2)),r(20,[reachOwned,4]),
     [and(eq(branch,2),rush),35],[eq(branch,4),25],[and(eq(branch,3),pack),20])
 })
 // A linear-size tournament. Ties favor the first legal token.
 const decisions={}
 for(const name of ['steady','responsive','apprentice']){
   let best=r(0),choice=r(0)
   for(const option of candidates){
     const better=ge(r(0,option[name],n(best)),1)
     choice=pick(choice,option.action,better)
     best=r(0,best,r(0,option[name],n(best)))
   }
   decisions[name]=choice
 }
 const graph={rows,decisions,bias:preference.map(x=>x-base)}
 rows=gameRows
 return graph
}
const defender=compileDefender()
// A bounded online update circuit. Each accepted human purchase reinforces
// its class and location. Other preferences decay as new evidence arrives.
function compileLearning(){
 const gameRows=rows
 rows=[]
 const names=[...towers.map(t=>t.name),'A','B']
 const types=names.map(name=>any(...pads.map((_,i)=>name+i)))
 const sites=pads.map((_,i)=>any(...names.map(name=>name+i)))
 const build=any(...types.slice(0,3))
 const update=any(...types)
 const bias=[]
 function learn(signal,enabled,gain){
   const prior=r(0)
   bias.push(prior-base)
   return cap(r(0,prior,[signal,gain+1],n(enabled)),6)
 }
 const outputs=[
   ...types.slice(0,3).map(signal=>learn(signal,build,2)),
   ...types.map(signal=>learn(signal,update,2)),
   ...sites.map(signal=>learn(signal,update,4))
 ]
 const graph={rows,bias,outputs,limit:6,opponent:counterBias.map(x=>x-base)}
 rows=gameRows
 return graph
}
const learning=compileLearning()
const model={schema:1,learning,defender,coverage,tokens,keys,rows,outputs,writes,searches,slots,shots,pads,towers,routes,maps,modes,seeds,discoveries,branches}
model.hash=createHash('sha256').update(JSON.stringify(model)).digest('hex')
writeFileSync(new URL('weights.js',import.meta.url),'globalThis.model='+JSON.stringify(model)+';\n')
console.log(rows.length,'units',rows.reduce((total,row)=>total+(row.length+1)/2,0),'parameters')
