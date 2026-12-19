import {laneSource} from "./lane-network.mjs"
import {frontierSource} from './frontier-network.mjs'
import {compileDuel,shapeSource} from './duel-network.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {routes,pads,slots,towers,maps} from './board.mjs'
import {pathToFileURL} from 'node:url'
import {schedule,liveGrowth,playerTargets} from './economy.mjs'
function parameters(growth,smooth){
 const director=JSON.parse(readFileSync(new URL('director.json',import.meta.url),'utf8'))
 return {director,curve:schedule(growth,smooth),routes,pads,slots,towers,maps,playerTargets}
}
export function compile(growth=liveGrowth,smooth=true,options={}){
 const model=build(parameters(growth,smooth),compileDuel(),options)
 model.hash=createHash('sha256').update(JSON.stringify(model)).digest('hex')
 return model
}
function build({director:directorWeights,curve,routes,pads,slots,towers,maps,playerTargets},duel,{irisReply=false,custom=false,generator=50,conversion=40,investA=true,investD=true}={}){
if(!Number.isInteger(generator)||generator<30||generator>100||generator%10||
   !Number.isInteger(conversion)||conversion<10||conversion>140)throw Error('Invalid core pricing')
const core={generator,battery:30,gain:10,capacity:80,maxRate:80,maxCap:200,minimum:20,step:10,conversion}
const coreActions=['cores','corePilot','moreEnergy','lessEnergy','aGenerator','dGenerator','aBattery','dBattery']
const coreKeys=['coresOn','aPilot','aStock','aPublic','aSpend','aPoints','canRaise','canLower',
 ...['a','d'].flatMap(x=>['Rate','Cap','Built','CanGen','CanStore'].map(k=>x+k))]
const modes=['Easy','Normal','Hard','Extreme']
const discoveries=[
 ['Research','Each tower keeps its discoveries and has two upgrade slots.'],
 ['Runners','Fast enemies use the outer track and move two cells per tick.'],
 ['Sniper','Build a long-range tower. It hits one enemy for 25 every three ticks.'],
 ['Splash','Build a tower that deals 12 damage to every enemy in range every two ticks.'],
 ['Resonance','Upgraded towers gain 6 damage near another tower within three grid steps.'],
 ['Salvage','Select a tower to sell it between waves. The panel shows its refund.'],
 ['Construction windows','New sites rotate between waves. Existing towers stay in place.'],
 ['Core repair','Between waves, spend 120 energy to restore one life, up to six.'],
 ['Armor','Each enemy blocks 3 from the combined damage each tick. A total of 10 deals 7.'],
 ['Menders','Wounded enemies recover up to 2 HP each tick.'],
 ['Phase','New enemies absorb their first damaging volley.'],
 ['Cutoff','The route turns earlier, bypassing the top right corner.'],
 ['Pack','Survivors within two cells of another enemy recover up to 4 HP lost that tick.'],
 ['Surge','Each kill returns 1 energy.']
]
const branches=[
 ['Impact','+6 damage per hit.'],
 ['Fork','Second target takes half base damage, rounded down.'],
 ['Piercing','Excess base damage hits the next target.'],
 ['Flak','+15 damage against runners.'],
 ['Harvest','+1 energy per volley that hits.']
]
const upgradesByName=branches.map(([name])=>name)
const orderNames=[...towers.map(t=>t.name),...upgradesByName]
const seeds=Array.from({length:64},(_,i)=>'seed'+i)
const formations=['Spaced','Regular','Rush']
const controls=['gentle','guidedSites','randomSites','standardSites','practiceWave','assault']
const tests=Array.from({length:32},(_,i)=>'trial'+i)
const alternatives=formations.map((_,k)=>Array.from({length:3},(_,j)=>'allocate'+k+'_'+j))
const allocations=alternatives.flat()
const surveys=Array.from({length:12},(_,i)=>'survey'+i)
const attacks=formations.map(name=>'attack'+name)
// Lab-only proposals use the same composition graph as Iris. Extra
// actions never enter the browser token vocabulary or Echo's search.
const guesses=formations.map(name=>'guess'+name)
const counter=irisReply&&custom?formations.map(name=>'counter'+name):[]
const positions=Array.from({length:16},(_,i)=>i)
const intervals=[1,2,3,4,5],neutralGap=3
const intervalPrices=intervals.map(t=>Math.abs(t-neutralGap))
const editor={
 count:positions.map(j=>'countTo'+(j+1)),
 delay:positions.slice(1).flatMap(j=>intervals.map(t=>'delay'+j+'by'+t)),
 size:['removeUnit','addUnit'],gap:formations.map(name=>'gap'+name),
 speed:positions.map(i=>'sprintAt'+i),focus:positions.map(i=>'focusAt'+i),
 share:['evenHP','lightHP','heavyHP']
}
const edits=Object.values(editor).flat()
const tokens=['reset','launch','step','repair','deal',...tests,...modes,...seeds,...controls,
  ...pads.flatMap((_,i)=>[...orderNames.map(name=>name+i),'sell'+i]),...attacks,...edits,...surveys,...allocations,...counter,...guesses,...coreActions]
const observations={lastCash:'cash',lastBudgetCount:'budgetCount',lastBudgetHP:'budgetHP',lastCount:'count',lastHP:'maxHP',lastRunners:'runners',lastFormation:'formation'}
const keys=[...coreKeys,...Object.keys(observations),'allocationOdds','allocationTrials',
 ...formations.map((_,k)=>'allocation'+k),...allocations.map(t=>t+'Result'),
 ...allocations.map(t=>t+'Odds'),'seeded','openingPlan','searched',...surveys.map((_,i)=>'surveyScore'+i),
 ...formations.map((_,i)=>'finalist'+i),'overBudget','shortGap','longGap','invading','focusUnit','shareHP','canAdd','canRemove','minHP','peakHP',
 ...positions.flatMap(i=>['sprint'+i,'unitHP'+i,'canRun'+i,'delay'+i,'arrival'+i]),'furthest','budgetCount','budgetHP','paidOrder','previousFormation','lastType','formation','fallback','projection','gentleMode','assistance','slower',
 ...Array.from({length:15},(_,j)=>'trialScore'+j),
 ...Array.from({length:4},(_,j)=>'response'+j),
 ...formations.flatMap((_,k)=>['rating'+k,'paths'+k,'hp'+k,'echoAction'+k,'echoScore'+k,'prediction'+k]),
 'mode','wave','units','thousands','millions','clock','rng','life','cash','lost','warn','interval','event','pending','notice','known','logWave','route','pressure','wounds','practice','familiar','pace','maxHP','count','bonusHP','runners','speedCost','gapCost','sealed','score','moves','limit','ready','intent','signal','forecast',
 ...tests.map((_,j)=>'result'+j),
 ...discoveries.map((_,j)=>'seen'+j),
 ...Array.from({length:16},(_,j)=>['log'+j,'when'+j]).flat(),
 ...pads.flatMap((_,i)=>['kind','t','cd','fast','crowd','over','preferred',...upgradesByName.map(name=>'offer'+name),'impact','fork','pierce','flak','mint','refund','open','buy','price','linked','sellable','power','fastPower'].map(k=>k+i)),
 'roadCoverage','investment','walkerDamage','winOdds','oddsWave','oddsHorizon',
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
const cap=(x,t)=>r(0,x,n(r(-t,x))),gate=(x,b)=>r(-65536,x,[b,65536])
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
const setup=and(idle,no('dBuilt'),eq('wave',0),eq(r(0,...pads.map((_,i)=>'t'+i)),0))
for(const [key,token] of [['gentleMode','gentle'],['slower','practiceWave']])
 out[key]=pick(key,no(key),and(setup,token))
out.assistance=pick('assistance',r(0,'guidedSites',['randomSites',2]),and(setup,any('guidedSites','randomSites','standardSites')))
out.mode=pick('mode',r(0,...modes.map((m,j)=>[m,j])),and(setup,any(...modes)))
out.invading=any('invading',and(setup,'assault'))
const boot=and(setup,no('seeded'),no('coresOn'),any('cores','corePilot'))
out.coresOn=any('coresOn',boot)
out.aPilot=any('aPilot',and(boot,any(no('invading'),'corePilot')))
const start=and(idle,'launch',no('pending'))
const waiting=ge('warn',1),pulse=and(run,live,'step'),tick=and(pulse,no(waiting))
const warnStart=and(tick,extreme,eq('clock',4))
const warnEnd=and(pulse,eq('warn',1))
out.warn=r(0,'warn',[warnStart,12],n(and(pulse,waiting)))
const seed=and(setup,any(...seeds))
const ready=and(live,no('pending'),no('sealed'))
// A seed or a pre-build settings change requests the same search used
// between waves. Restart the opening from its original 40 points.
const opening=and(setup,no(out.invading),any(seed,and('seeded',any(...modes,...controls))))
out.seeded=any('seeded',seed)
out.openingPlan=opening
const surveying=any(...surveys)
const allocating=any(...allocations)
const sims=any(...tests,surveying,allocating)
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
// Compare matched wave starts. Index zero of each row holds the board.
// The next three positions repeat the last chassis on different sites.
// In rotating pools the two center sites compete for a single grant.
// The final response tries a different affordable chassis when possible.
const planning=and('forecast','pending')
const commit=and(dealt,planning)
const experiments=tests.slice(14,29)
const echoTrials=tests.slice(29)
const echoProbe=any(...echoTrials,surveying,allocating)
const hasHistory=r(0) // Profile readiness, written by the update circuit.
const variant=formations.map((_,i)=>any(echoTrials[i],...alternatives[i],...experiments.slice(i*5,i*5+5),...surveys.slice(4*i,4*i+4)))
const experiment=any(...variant)
const response=Array.from({length:5},(_,j)=>any(...variant.map((_,i)=>experiments[i*5+j])))
const afford=towers.map((t,k)=>and(money(t.cost[0]),k?seen(k+1):one))
const repeat=pick(one,'lastType',any(...afford.map((ok,k)=>and(ok,eq('lastType',k+1)))))
const different=pick(pick(one,r(2),and(afford[1],no(eq(repeat,2)))),
  r(3),and(afford[2],no(eq(repeat,3))))
const guided=any(eq('assistance',1),and(eq('assistance',0),any(easy,normal)))
const sites=[offers[0],offers[2],offers[3],offers[4]]
const types=[repeat,repeat,repeat,different]
const enabled=sites.map((site,j)=>and(afford[0],ge(site,1),
  ...(j===2?[guided,any(ge(r(0,site,n(sites[1])),1),ge(r(0,sites[1],n(site)),1))]:[])))
const responses=sites.map((site,j)=>and(response[j+1],enabled[j]))
const places=sites.map((site,j)=>gate(site,responses[j]))
const destination=r(0,...places)
const chassis=r(0,...types.map((kind,j)=>gate(kind,responses[j])))
const placedTypes=[],purchases=[]
const sampleEnable=experiments.map((_,j)=>and(planning,j%5?enabled[j%5-1]:one))
// One forecast per candidate against the same private Echo policy.
// Only the three finalists get the full hold and purchase matrix.
const gentle=any('gentleMode',easy,eq('life',1))
const breadth=[one,no(easy),any(hard,extreme),extreme]
const screening=and(planning,no(easy),no('invading'))
const surveyEnable=surveys.map((_,i)=>and(screening,breadth[i%4]))
const attackPressure=projection=>r(7001,n(projection))
const finalists=formations.map((_,k)=>{
 const group=surveys.slice(4*k,4*k+4)
 const ranks=group.map((_,j)=>{
   const i=4*k+j,key='surveyScore'+i
   out[key]=zero
   // High projection means more lives and earlier stops. Prefer a
   // survivable close call on Normal and a deeper breach above it.
   const pressure=attackPressure(key)
   const loss=r(0,'life',n(r(0,...Array.from({length:6},(_,l)=>ge(key,1001+l*1000)))))
   const close=and(ge(loss,1),no(ge(loss,3)))
   return gate(pick(r(1,pressure,[and(normal,close),7500]),key,gentle),and(surveyEnable[i],ge(key,1)))
 })
 const best=code(argmax(ranks))
 const key='finalist'+k
 out[key]=pick(key,best,commit)
 return pick(pick(key,best,planning),code(group),surveying)
})
out.searched=pick('searched',r(3,[and(screening,normal),3],[and(screening,hard),6],[and(screening,extreme),9]),commit)
// Compare legal allocations within each finalist's budget. The predictor
// scores the state after the shadow wave. Skip the resolved wave-20 label
// and forecasts outside training support. The opening stays unchanged.
const steer=and(planning,'seeded',ge('wave',1),no(eq('wave',19)),no(ge('wave',35)))
const targetOdds=r(0,...[easy,normal,hard,extreme].map((flag,i)=>[flag,playerTargets[modes[i]]]))
out.allocationTrials=pick('allocationTrials',gate(r(allocations.length),steer),commit)
const selectedAllocation=alternatives.map((group,k)=>{
 const scores=group.map((name,j)=>{
   const result=name+'Result',odds=name+'Odds'
   out[result]=zero
   out[odds]=pick(odds,gate(result,steer),commit)
   // Zero denotes a terminal trial. Prefer the original on close calls,
   // and preserve it when no nonterminal alternative exists.
   const diff=r(-1,result,n(targetOdds))
   const reverse=r(1,targetOdds,n(result))
   return gate(r(j?101:103,n(diff),n(reverse)),ge(result,1))
 })
 const key='allocation'+k
 const best=gate(code(argmax(scores)),steer)
 out[key]=pick(key,best,commit)
 return pick(pick(key,best,planning),code(group),allocating)
})
// Rotating sites are public too. Guidance compares route coverage
// before either side commits, so the grant cannot encode Iris's pick.
const reachAt=site=>r(0,...pool[1].map(i=>{
 const [x,y]=pads[i]
 return gate(r(0,...routes.map((path,m)=>[onMap[m],
   path.filter(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<=towers[0].range).length])),eq(site,i+1))
}))
const second=and(enabled[2],ge(r(0,reachAt(sites[2]),n(reachAt(sites[1]))),1))
const profiles=formations.map((_,k)=>{
 const [hold,prior,a,b,other]=experiments.slice(k*5,k*5+5).map((_,j)=>'result'+(14+k*5+j))
 const preferB=pick(ge(r(0,b,n(a)),1),second,'limit')
 const middle=pick(a,b,preferB)
 // Never count a discarded site as a viable alternative.
 const options=[prior,middle,other]
 const paths=r(0,...options.map(x=>ge(x,1)))
 const best=options.reduce((x,y)=>r(0,x,r(0,y,n(x))))
 const safe=any(ge(hold,1),ge(paths,2))
 const gain=and(enabled[0],enabled[1],ge(r(0,middle,n(prior)),100))
 const rescue=and(enabled[0],no(ge(prior,1)),ge(middle,1))
 const margin=r(0,[ge(paths,2),5],[gain,6],[rescue,3],
   [and(ge(best,1),no(ge(hold,1))),2])
 const mild=gentle
 const survives=ge(hold,1)
 // Wide gaps can buy enough HP to overwhelm a weak defense.
 // On gentle settings prefer the least costly hold before tie-breaks.
 const heldLives=r(0,...Array.from({length:6},(_,j)=>ge(hold,1001+j*1000)))
 const preferred=k===0?mild:k===1?and(no(mild),normal):and(no(mild),any(hard,extreme))
 // Favor a change when outcomes are similar. A demonstrated opportunity
 // to improve by switching sites outweighs the variety bonus.
 const novelty=and(no(mild),any(eq('wave',0),no(eq('previousFormation',k+1))))
 // Hold encodes 1000 per remaining life plus 1..1000 for travel.
 // Reward a breach of one or two lives against this exact layout.
 const deficit=r(0,['life',1000],n(hold))
 const pressureFit=and(no(mild),survives,ge(r(1,['life',1000],n(hold)),1),no(ge(deficit,2000)))
 // Echo tests one anticipated order. Its result only ranks candidates
 // that already passed the independent safety and purchase checks.
 const echo='result'+(29+k)
 const echoLives=r(0,...Array.from({length:6},(_,j)=>ge(echo,1001+j*1000)))
 const loss=r(0,'life',n(echoLives))
 const close=and(ge(echo,1),ge(loss,1),no(ge(loss,3)))
 const echoFit=and(ge(hasHistory,1),pick(close,eq(loss,0),mild))
 const aggressive=and(no(mild),any(hard,extreme))
 const harm=gate(r(0,'life',n(heldLives)),aggressive)
 const predicted=gate(loss,and(aggressive,ge(hasHistory,1)))
 const value=gate(r(1,margin,[echoFit,5],[pressureFit,6],[preferred,4],[novelty,5],[gate(heldLives,mild),24],
   [harm,6],[predicted,7],[gate(harm,extreme),3],[gate(paths,normal),4],k===1?hard:zero),safe)
 return {safe,value,paths}
})
const noSafe=no(any(...profiles.map(p=>p.safe)))
const winning=argmax(profiles.map(p=>p.value))
const choice=code(winning) // All zero ties fall back to the slowest formation.
const selected=pool.map((_,k)=>pick(offers[2*k],offers[2*k+1],
 pick(ge(r(0,'result'+(2*k+1),n('result'+(2*k))),1),k===1?second:zero,planning)))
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
 const chosen=upgradesByName.map(name=>and(name+i,key('offer'+name)))
 const improve=any(...chosen)
 const hits=[],excess=[],groups=[],fastHits=[],reload=[]
 const linkedPower=link
 const impact=synapse(key('impact'),one),flak=synapse(key('flak'),one)
 const fork=synapse(key('fork'),one),pierce=synapse(key('pierce'),one)
 const extra=r(0,[impact,6],[linkedPower,6])
 const paid=key('refund')
 earn.push(gate(paid,sell))
 towers.forEach((t,k)=>{
   const unlocked=k===0?one:seen(k+1)
   const build=and(empty,unlocked,money(t.cost[0]),any(and(ready,free,t.name+i),k===0?trial:zero,and(eq(destination,i+1),eq(chassis,k+1))))
   placedTypes.push([build,k+1])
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
 purchases.push(buy,up)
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
   const take=chosen[j]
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
 // History only grows until sale. Publish every eligible upgrade,
 // independently of cash or the defender's preferred specialization.
 const room=and(ge(out[tier],1),no(ge(out[tier],3)))
 upgradesByName.forEach((name,j)=>{
   out[key('offer'+name)]=and(room,j===0?one:options[j-1])
 })
 out[key('preferred')]=gate(r(0,...argmax(scores).map((x,j)=>[x,j+2])),any(...options))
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
const purchasedType=r(0,...placedTypes)
out.lastType=pick('lastType',purchasedType,ge(purchasedType,1))
// Persist the committed decision through shopping and combat, clear it on
// the next planning boundary. Private experiments use identical parameters.
const hold=(key,x)=>pick(key,x,tick)
const spacing=[4,3,2]
const timing=spacing.map((_,k)=>k===1?any(eq('formation',0),eq('formation',2)):eq('formation',k+1))
// Arrival times are cumulative offsets from the first spawn.
const spawnAt=positions.map(j=>and(ge('count',j+1),eq(r(0,'clock',n('arrival'+j)),1)))
const spawn=r(0,...spawnAt)
// Opening patterns. Later rosters gate runner eligibility by arrival time.
const runnerSlot=(k,j)=>j>=2&&k>0&&(j-2)%(k===1?3:2)===0
const swift=and(seen(1),any(...spawnAt.map((arrives,j)=>and(arrives,'sprint'+j))))
const fresh=r(0,...spawnAt.map((arrives,j)=>gate('unitHP'+j,arrives)))
slots.forEach(({prev,lane},i)=>{
 const arriving=prev===null?gate(fresh,lane?swift:no(swift)):survivors[prev]
 out['h'+i]=hold('h'+i,arriving)
 out['shield'+i]=hold('shield'+i,prev===null?and(ge(arriving,1),event(10)):shields[prev])
 out['max'+i]=hold('max'+i,prev===null?arriving:gate('max'+prev,ge(arriving,1)))
})
const sent=ge(r(0,'clock',n('arrival15')),1)
const finish=and(tick,sent,no(any(...slots.map((_,i)=>out['h'+i]))))
out.clock=r(0,'clock',tick,start,n(gate(r(1,'clock'),finish)))
// Launch makes the lineup public. Dealing, editing and shopping never
// overwrite the defender's observation of the last revealed wave.
for(const [key,field] of Object.entries(observations))out[key]=pick(key,field,start)
out.wave=cap(r(0,'wave',start),500)
let carry=start
for(const key of ['units','thousands','millions']){
 const value=r(0,key,carry)
 carry=ge(value,1000)
 out[key]=r(0,value,[carry,-1000])
}
const income=r(0,...kills)
const legacyIncome=gate(r(0,[income,7],[gate(income,event(13)),7],[finish,12]),no('coresOn'))
out.life=r(0,'life',repair,...battleLoss.map(n))
out.lost=eq(out.life,0)
const clear=and(finish,no(out.lost))
const wounds=r(0,'wounds',...battleLoss)
out.wounds=gate(wounds,no(finish))
const distance=cap(r(0,'pace',...progress),1600)
out.pace=gate(distance,no(finish))
// Track the leading occupied road cell, including the last one before
// a kill. Keep it through the next deal for the lab's paired comparison.
let furthest='furthest'
for(const [i,{pos}] of slots.entries()){
 const ahead=r(pos+1,n(furthest))
 furthest=r(0,furthest,gate(ahead,present[i]))
}
out.furthest=gate(furthest,no(start))
// Shared cores. Only a completed wave credits generation. Opening the
// shop, editing a roster or simulating a proposal cannot mint energy.
const minimum=(x,y)=>r(0,x,n(r(0,x,n(y))))
const boundary=any(boot,clear)
const preparing=and('coresOn',idle,no('pending'),'seeded')
const manual=and(preparing,'invading',no('aPilot'))
const aFunds=r(0,'aStock',n(gate('aSpend',start)),gate('aRate',clear))
const available=minimum(aFunds,'aCap')
out.aPublic=pick('aPublic',available,boundary)
// Iris estimates the payback horizon from prior damage and reserves.
// Leave a legal deployment even when the generator is expensive.
const automate=and(boundary,out.aPilot)
const noLeak=eq(wounds,0)
const invest=and(automate,investA?one:zero,ge(available,generator+core.minimum),
 no(ge('aRate',core.maxRate)),ge(out.life,3),any(boot,noLeak),no(ge(out.wave,16-generator/10)))
const store=and(automate,investA?one:zero,no(invest),eq('aCap',120),ge('aRate',60),
 ge(available,100),noLeak,ge(out.life,3))
const aGen=any(invest,and(manual,'aCanGen','aGenerator'))
const aBat=any(store,and(manual,'aCanStore','aBattery'))
const dGen=and(preparing,'dCanGen','dGenerator')
const dBat=and(preparing,'dCanStore','dBattery')
out.paidOrder=any(repair,...purchases,dGen,dBat)
for(const [prefix,gen,bat] of [['a',aGen,aBat],['d',dGen,dBat]]){
 const rate=prefix+'Rate',capacity=prefix+'Cap',built=prefix+'Built'
 out[rate]=r(0,rate,[gen,core.gain])
 out[capacity]=r(0,capacity,[bat,core.capacity])
 out[built]=any(gen,bat,and(built,no(boundary)))
}
out.aStock=r(0,available,[aGen,-generator],[aBat,-core.battery])
const balance=r(0,'cash',...costs,...earn,legacyIncome,gate(income,and('coresOn',event(13))),gate('dRate',and(clear,'coresOn')),
 [dGen,-generator],[dBat,-core.battery])
out.cash=minimum(balance,pick(r(3000),out.dCap,'coresOn'))
// After a clean defense, build reserves for a larger strike. Repeated
// breaches favor immediate spending. Human allocations stay editable.
const saving=and(noLeak,no(boot),ge(out.life,3),no(ge(out.aStock,110)))
const planned=pick(out.aStock,r(core.minimum),saving)
const normalSpend=minimum(out.aStock,r(40))
const provision=pick(normalSpend,planned,any(automate,'aPilot'))
const raise=and(manual,'canRaise','moreEnergy'),lower=and(manual,'canLower','lessEnergy')
const adjusted=r(0,'aSpend',[raise,core.step],[lower,-core.step])
out.aSpend=pick(adjusted,provision,boundary)
const free=r(0,out.aStock,n(out.aSpend))
out.canRaise=and(out.coresOn,no(out.aPilot),ge(free,core.step))

for(const [prefix,unspent] of [['a',free],['d',out.cash]]){
 const open=and(out.coresOn,no(out[prefix+'Built']),no(ge(out.clock,1)),no(out.lost))
 out[prefix+'CanGen']=and(open,ge(unspent,generator),no(ge(out[prefix+'Rate'],core.maxRate)))
 out[prefix+'CanStore']=and(open,ge(unspent,core.battery),eq(out[prefix+'Cap'],120))
}
// Attack energy buys a growing number of HP-equivalent points because
// deployed towers persist. Compile the exchange curve into threshold rows.
function exchange(spend,wave){
 const scale=i=>Math.max(1,Math.round(Math.pow(i+1,1.5)*conversion/140))
 return r(0,spend,...Array.from({length:40},(_,i)=>[gate(spend,ge(wave,i+1)),scale(i+1)-scale(i)]))
}
out.aPoints=pick('aPoints',exchange(out.aSpend,out.wave),any(boundary,raise,lower))
const clean=and(eq(wounds,0),no(ge(r(0,distance,['count',-18]),1)))
const pressure=cap(r(0,'pressure',clean,[wounds,-2]),10)
out.pressure=pick('pressure',pressure,clear)
// One allowance for both roles. The last marginal rate continues
// beyond the calibration horizon until the HP cap is reached.
function sharedBudget(){

 const slopes=curve.slice(1).map((x,i)=>x-curve[i])
 const terms=slopes.flatMap((rate,i)=>{
   const change=rate-(slopes[i-1]??0)
   return change?[[i?r(-i,'wave'):'wave',change]]:[]
 })
 return cap(r(8,...terms,[pressure,2]),3600)
}
const budget=sharedBudget()
// Before deal, count and maxHP hold the common budget factors. A solo
// entrant can hold all 50,400 points, hence the 65,536-unit state mux.
// Private Iris orders reuse the original factors, including the HP
// already spent on speed and spacing. A second pick cannot compound them.
const bindBudget=any(commit,allocating)
out.budgetCount=pick('budgetCount','count',bindBudget)
out.budgetHP=pick('budgetHP','maxHP',bindBudget)
const editing=and(idle,no('pending'),any(raise,lower,...edits))
const countering=counter.length?any(...counter):zero
const guessing=any(...guesses)
const attack=and(idle,no('pending'),any(...attacks,editing,...counter,...guesses))
const gapChoice=timing.map((current,k)=>pick(current,editor.gap[k],any(...editor.gap)))
const attackMask=attacks.map((token,k)=>pick(any(token,guesses[k],...(counter.length?[counter[k]]:[])),gapChoice[k],editing))
const baseCount=pick('count','budgetCount',attack)
const baseHP=pick('maxHP','budgetHP',attack)
const oldPoints=r(0,...Array.from({length:16},(_,j)=>gate(baseHP,ge(baseCount,j+1))))
// Echo never consumes the hidden deployment. Its three probes use
// a public reference expenditure that both sides can afford.
const estimated=exchange(minimum('aPublic',r(40)),'wave')
const points=pick(oldPoints,pick(out.aPoints,estimated,guessing),'coresOn')
const runnerReady=any(seen(1),and(extreme,eq('intent',2)))
// Generate full rosters from the first defense. The generators
// see only the pre-shopping board. Every probe, purchase trial and replay
// of a candidate therefore uses the same roster.
const compose=any(and('seeded',no('invading')),ge('wave',1),...counter)
const splash=any(...pads.map((_,i)=>eq('kind'+i,3)))
const flak=any(...pads.map((_,i)=>ge('flak'+i,1)))
const sniper=any(...pads.map((_,i)=>eq('kind'+i,2)))
const eligible=arrival=>any(seen(1),and(runnerReady,ge(arrival,4)))
const resized=r(0,'count',and('addUnit',no(ge('count',16))),n(and('removeUnit',ge('count',2))))
const editedSize=pick(resized,code(editor.count),any(...editor.count))
const solo=and(editing,eq(editedSize,1),any(...editor.count,...editor.size))
const resetGaps=any(...editor.gap)
const customGaps=positions.map(j=>{
 if(!j)return zero
 const options=editor.delay.slice((j-1)*intervals.length,j*intervals.length)
 const previous=pick(r(3),'delay'+j,ge('count',j+1))
 return pick(previous,code(options),any(...options))
})
const focusPick=any(...editor.focus)
const chosenUnit=pick('focusUnit',code(editor.focus),focusPick)
const sharePick=pick('shareHP',r(0,'lightHP',['heavyHP',2]),any(...editor.share))
const editedShare=pick(sharePick,one,and(focusPick,eq(sharePick,0)))
const plans=spacing.map((gap,k)=>{
 // Echo samples possible threats from public history, never the deal's
 // random stream, finalists or director-selected allocations.
 let seed=pick('rng',roll(r(17,'wave',['lastCount',13],['lastFormation',23])),guessing)
 for(let i=0;i<=k*3;i++)seed=roll(seed)
 // Independently salt the proposals without advancing the live RNG.
 const candidate=gate(counter.length?pick(finalists[k],r(2),countering):finalists[k],no(guessing))
 const variants=[seed]
 for(let i=0;i<3;i++){
   for(let j=0;j<5;j++)seed=roll(seed)
   variants.push(seed)
 }
 seed=r(0,...variants.map((x,i)=>gate(x,i?eq(candidate,i+1):no(ge(candidate,2)))))
 // Alternative random streams enter the same constrained roster generator.
 // Live RNG, total points and every manual edit remain independent of search.
 const salt=gate(counter.length?gate(selectedAllocation[k],no(countering)):selectedAllocation[k],no(guessing))
 const secondSeed=roll(roll(roll(seed)))
 const thirdSeed=roll(roll(roll(roll(secondSeed))))
 seed=pick(pick(seed,secondSeed,eq(salt,2)),thirdSeed,eq(salt,3))
 const draw=threshold=>ge(seed=roll(seed),threshold)
 const mix=r(0,seed,[sniper,160],[splash,-180])
 const offset=r(-2,...[170,380,650,860].map(t=>ge(mix,t)))
 // Retain a typical mix often, but sample the entire 1–16 range too.
 const broad=code(positions.map(j=>and(ge(seed,j*64),no(ge(seed,(j+1)*64)))))
 // The immediate next draw is correlated with the high count bits.
 // A second, separated draw lets even a solo proposal enter every pool.
 const distant=roll(roll(roll(roll(seed))))
 const explore=any(ge(roll(seed),768),ge(distant,896),eq(candidate,4))
 const generated=pick(cap(r(0,baseCount,offset),16),broad,explore)

 const size=pick(pick(cap(r([-2,0,2][k],baseCount),16),generated,compose),editedSize,editing)
 const roster={}
 const active=positions.map(j=>ge(size,j+1))
 // Reserve one HP each before purchasing timing and speed. If a
 // proposal runs out, neutral intervals and walkers remain legal.
 let available=r(0,points,n(size))
 let arrival=zero
 const arrivals=positions.map(j=>{
   if(!j)return zero
   const varied=any(draw(740),eq(candidate,4))
   const gapDraw=roll(seed)
   const interval=r(1,...[205,410,615,820].map(t=>ge(gapDraw,t)))
   const wanted=pick(r(gap),interval,and(compose,varied))
   const cost=r(0,r(-3,wanted),r(3,n(wanted)))
   const fits=ge(r(1,available,n(cost)),1)
   const proposed=pick(r(neutralGap),wanted,fits)
   available=r(0,available,n(gate(cost,and(active[j],fits))))
   const delay=gate(pick(proposed,pick(customGaps[j],r(gap),resetGaps),editing),active[j])
   roster['delay'+j]=delay
   arrival=r(0,arrival,delay)
   return arrival
 })
 const flags=positions.map(j=>{
   const rollFast=draw(530)
   const randomFast=and(rollFast,any(no(flak),ge(seed,885)),ge(available,3))
   available=r(0,available,[and(randomFast,active[j],eligible(arrivals[j])),-3])
   const user=pick('sprint'+j,no('sprint'+j),editor.speed[j])
   return roster['sprint'+j]=and(active[j],no(solo),eligible(arrivals[j]),pick(pick(runnerSlot(k,j)?one:zero,randomFast,compose),user,editing))
 })
 const runners=r(0,...flags)
 const concentrate=any(draw(550),splash)
 const heavy=draw(680)
 const target=code(argmax(active.map(on=>{seed=roll(seed);return gate(r(1,seed),on)})))
 const focus=pick(target,chosenUnit,editing)
 const share=pick(gate(r(1,heavy),and(compose,concentrate)),editedShare,editing)
 roster.shareHP=gate(share,and(ge(size,2),ge(focus,1),ge(r(1,size,n(focus)),1)))
 roster.focusUnit=gate(focus,ge(roster.shareHP,1))
 const speedCost=r(0,[runners,3])
 // Three ticks is neutral. Every tick of compression or separation
 // spends one point, with no charge before the first entrant.
 const gapCost=r(0,...positions.slice(1).flatMap(j=>{
   const d=roster['delay'+j]
   return [r(-neutralGap,d),r(0,[active[j],neutralGap],n(d))]
 }))
 // Binary long division by the candidate headcount. Spend the remainder
 // as one extra HP on each of the first entrants, never discard points.
 let remaining=r(0,points,n(speedCost),n(gapCost))
 const bits=[]
 for(let bit=32768;bit;bit>>=1){
   const fits=ge(r(1,remaining,[size,-bit]),1)
   bits.push([fits,bit])
   remaining=r(0,remaining,[gate(size,fits),-bit])
 }
 return {...roster,count:size,maxHP:r(0,...bits),bonusHP:remaining,runners,speedCost,gapCost}
})
// Reject unaffordable edits atomically. Every enemy needs at least 1 HP.
out.overBudget=and(editing,any(...plans.map((p,k)=>and(attackMask[k],eq(p.maxHP,0)))))
const accepted=and(attack,no(out.overBudget))
const memo=(key,x)=>{out[key]=gate(pick(key,x,commit),no(clear))}
memo('formation',choice)
out.previousFormation=pick('previousFormation',choice,commit)
out.formation=pick(pick(out.formation,code(variant),experiment),code(attackMask),accepted)
memo('fallback',noSafe)
profiles.forEach((p,k)=>{
 memo('rating'+k,p.value)
 memo('paths'+k,p.paths)
 memo('hp'+k,plans[k].maxHP)
 memo('echoScore'+k,'result'+(29+k))
 memo('echoAction'+k,'prediction'+k)
 out['prediction'+k]=zero
})
experiments.forEach((_,j)=>memo('trialScore'+j,'result'+(14+j)))
sites.forEach((site,j)=>memo('response'+j,gate(r(0,site,[types[j],100]),enabled[j])))
const headcount=cap(r(5,clampWave('wave'),ge(pressure,6)),14)
for(const key of Object.keys(plans[0])){
 const select=mask=>r(0,...plans.map((plan,k)=>gate(plan[key],mask[k])))
 const next=key==='count'?headcount:key==='maxHP'?budget:zero
 const scheduled=pick(pick(pick(key,next,clear),select(winning),commit),select(variant),experiment)
 out[key]=pick(pick(scheduled,select(attackMask),accepted),r(key==='count'?4:key==='maxHP'?10:0),opening)
}
// Allocate one eighth or one quarter from every other enemy. Cap
// donations so even the largest legal wave fits the state multiplexer.
// A smaller deployment must still fund every selected enemy and modifier.
const reduced=exchange(r(-core.step,out.aSpend),out.wave)
out.canLower=and(out.coresOn,no(out.aPilot),ge(out.aSpend,core.minimum+core.step),
 ge(r(1,reduced,n(out.count),n(out.speedCost),n(out.gapCost)),1))
out.canAdd=and(no(ge(out.count,16)),any(ge(out.maxHP,2),ge(out.bonusHP,1)))
out.canRemove=ge(out.count,2)
out.delay0=out.arrival0=zero
let shortest=r(5),longest=zero
for(const j of positions.slice(1)){
 const delay=out['delay'+j]
 out['arrival'+j]=r(0,out['arrival'+(j-1)],delay)
 shortest=r(0,shortest,n(gate(r(0,shortest,n(delay)),ge(delay,1))))
 longest=r(0,longest,r(0,delay,n(longest)))
}
out.shortGap=gate(shortest,ge(out.count,2))
out.longGap=longest
let donation=zero
for(let bit=64;bit;bit>>=1){
 const cost=r(0,[eq(out.shareHP,1),8],[eq(out.shareHP,2),4])
 const fits=ge(r(1,out.maxHP,[cost,-bit],[gate(donation,eq(out.shareHP,1)),-8],[gate(donation,eq(out.shareHP,2)),-4]),1)
 donation=r(0,donation,[and(ge(out.shareHP,1),fits),bit])
}
donation=cap(r(0,donation,and(eq(donation,0),ge(out.maxHP,2),ge(out.shareHP,1))),100)
const hpPool=r(0,...positions.map(j=>gate(donation,ge(out.count,j+1))))
let peak=zero,low=out.maxHP
for(const j of positions){
 const exists=ge(out.count,j+1)
 out['canRun'+j]=and(exists,eligible(out['arrival'+j]))
 const health=r(0,out.maxHP,ge(out.bonusHP,j+1),n(donation),gate(hpPool,eq(out.focusUnit,j+1)))
 out['unitHP'+j]=gate(health,exists)
 peak=r(0,peak,r(0,out['unitHP'+j],n(peak)))
 low=r(0,low,n(gate(r(0,low,n(health)),exists)))
}
out.minHP=low
out.peakHP=peak
// A surviving life dominates all transit penalties. Zero means defeat.
out.projection=gate(r(1,[out.life,1000],r(999,n(distance))),and(finish,no(out.lost)))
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
const interval=r(1,normal,[easy,2],'slower')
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
const forecast=any(clear,opening)
out.forecast=and(no(any(sims,dealt)),any('forecast',forecast))
const renew=any(renewal,forecast)
out.pending=and(no(sims),no(dealt),any('pending',renew))
out.limit=pick('limit',and(out[seen(6)],no(easy)),clear)
out.ready=and(no(out.sealed),no(out.lost),no(out.pending))
pads.forEach(([a,b],i)=>{
 const key=k=>k+i
 const group=i%6
 const lifetime=r(1,[normal,2])
 const grant=and(any(dealt,echoProbe),out.limit,eq(selected[group],i+1),any(no(extreme),group<3?one:zero))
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
// Outside formation trials, guided rotation compares two sites per pool.
// On a director turn the paired site experiments replace that search.
const directing=planning
const trialEnable=and('pending',guided,'limit',no(directing))
const searches=[{action:ids.deal,branches:tests.slice(0,14).map(t=>ids[t]),enable:tests.slice(0,14).map((_,j)=>j<12?trialEnable:zero),
  begin:ids.launch,advance:ids.step,limit:150,running:ids.clock,value:ids.score,results:tests.slice(0,14).map((_,j)=>ids['result'+j])},
 {action:ids.deal,branches:surveys.map(t=>ids[t]),enable:surveyEnable,
  begin:ids.launch,advance:ids.step,limit:150,running:ids.clock,value:ids.projection,
  policy:'echo',results:surveys.map((_,i)=>ids['surveyScore'+i])},
 {action:ids.deal,branches:allocations.map(t=>ids[t]),enable:allocations.map(()=>steer),
  begin:ids.launch,advance:ids.step,limit:150,running:ids.clock,value:ids.allocationOdds,
  policy:'echo',orders:128,results:allocations.map(t=>ids[t+'Result'])},
 {action:ids.deal,branches:experiments.map(t=>ids[t]),enable:sampleEnable,
  begin:ids.launch,advance:ids.step,limit:150,running:ids.clock,value:ids.projection,results:experiments.map((_,j)=>ids['result'+(14+j)])},
 {action:ids.deal,branches:echoTrials.map(t=>ids[t]),enable:echoTrials.map(()=>and(planning,ge(hasHistory,1))),
  policy:'echo',actions:echoTrials.map((_,k)=>ids['prediction'+k]),
  begin:ids.launch,advance:ids.step,limit:150,running:ids.clock,value:ids.projection,results:echoTrials.map((_,k)=>ids['result'+(29+k)])}]
// Reuse combat's route masks. Count distinct covered positions once,
// but sum each tower's exposure separately for a single walking target.
// Damage is a rate estimate before armor, crowding and target competition.
function defenseSignals(){
 const invested=[],damage=[],reached=[]
 const active=routes.map((_,m)=>eq(out.route,m))
 const tiles=routes.map(path=>path.map(()=>[]))
 pads.forEach((_,i)=>towers.forEach((tower,k)=>{
   const owned=eq(out['kind'+i],k+1)
   tower.cost.forEach((price,j)=>invested.push([and(owned,ge(out['t'+i],j+1)),price]))
   routes.forEach((_,m)=>{
     const positions=coverage[m][i][k]
     if(!positions.length)return
     const here=and(owned,active[m])
     for(const pos of positions)tiles[m][pos].push(here)
     damage.push([gate(out['power'+i],here),positions.length/tower.rate])
   })
 }))
 for(const path of tiles)for(const sources of path)
   if(sources.length)reached.push([any(...sources),1/path.length])
 out.roadCoverage=r(0,...reached)
 out.investment=r(0,...invested)
 out.walkerDamage=r(0,...damage)
}
defenseSignals()
// Read-only director. Train on completed waves, then hold the estimate
// through shopping and combat. Only private probes feed the selector.
function director(){
 const {width,w}=directorWeights
 const spent=pick(r(0,...positions.map(j=>gate('budgetHP',ge('budgetCount',j+1)))),'aPoints','coresOn')
 // Reciprocal of the wave scale, held constant beyond training support.
 const relative=r(0,[spent,1/5],...Array.from({length:34},(_,j)=>
   [gate(spent,ge('wave',j+2)),1/(j+6)-1/(j+5)]))
 const late=ge('wave',21)
 const horizon=pick(r(20,n('wave')),r(5),late)
 const features=[[cap('wave',35),20],[out.life,6],['mode',3],
   [spent,5000],[relative,200],[horizon,19],
   [out.roadCoverage,1],[out.investment,1000],[out.cash,100],[out.walkerDamage,500]]
 const stride=features.length+1
 if(w.length!==stride*width+width+1)throw Error('Invalid director dimensions')
 const hidden=Array.from({length:width},(_,j)=>r(w[j*stride],
   ...features.map(([x,scale],k)=>[x,w[j*stride+1+k]/scale])))
 // Piecewise linear sigmoid in per mille. Rectify the shifted logit.
 const z=r(6+w.at(-1),...hidden.map((x,j)=>[x,w[stride*width+j]]))
 const sigmoid=i=>1000/(1+Math.exp(6-i/4))
 let previous=0
 const hinges=[]
 for(let i=0;i<=48;i++){
   const slope=i===48?0:4*(sigmoid(i+1)-sigmoid(i))
   hinges.push([r(-i/4,z),slope-previous])
   previous=slope
 }
 const estimate=r(sigmoid(0),...hinges)
 const breach=pick(gate(estimate,no(eq('wave',20))),r(1000),out.lost)
 const update=any(finish,out.lost)
 out.winOdds=pick('winOdds',pick(r(1000,n(breach)),breach,'invading'),update)
 // Integer percent plus one keeps the argmax exact and reserves zero
 // for a core destroyed during the simulated wave.
 const percent=r(1,...Array.from({length:100},(_,i)=>no(r(1,n(r(-(10*i+5)*1048576,[out.winOdds,1048576]))))))
 out.allocationOdds=gate(percent,no(out.lost))
 out.oddsWave=pick('oddsWave','wave',update)
 out.oddsHorizon=pick('oddsHorizon',horizon,update)
}
director()
const initial={aStock:100,aPublic:100,aSpend:40,aPoints:40,aRate:40,dRate:40,aCap:120,dCap:120,unitHP0:10,unitHP1:10,unitHP2:10,unitHP3:10,minHP:10,peakHP:10,budgetCount:4,budgetHP:10,life:6,cash:100,count:4,maxHP:10,ready:1,intent:1}
for(const j of positions){
 initial['delay'+j]=j>0&&j<4?3:0
 initial['arrival'+j]=Math.min(j,3)*3
}
initial.shortGap=initial.longGap=3
const outputs=keys.map(k=>r(0,out[k],n(gate(out[k],'reset')),['reset',initial[k]??(k.startsWith('buy')?1:0)]))
// Compile a second feed-forward graph using the same state addresses.
// Only public board information enters the graph. No seed, future rules,
// planning scores, other players' actions or private trial outcomes.
// Shared feature order for the predictor and the online update circuit.
// Only signals available at the time of a human decision are eligible.
function playerContext(){
 return [no(any(...pads.map((_,i)=>'t'+i))),ge('cash',100),no(ge('life',3)),ge('lastRunners',1),
   eq('event',9),eq('event',13),ge('lastCount',9),...formations.map((_,k)=>eq('lastFormation',k+1))]
}
function compileDefender(){
 const gameRows=rows
 rows=[]
 const routesNow=routes.map((_,i)=>eq('route',i))
 const candidates=[]
 const context=playerContext()
 const specialtyOffset=5+pads.length*2+context.length*7
 const preference=Array.from({length:specialtyOffset+upgradesByName.length-1},()=>r(0))
 const conditional=Array.from({length:7},(_,k)=>r(0,...context.map((flag,j)=>
   gate(preference[5+pads.length+j*7+k],flag))))
 // Opening sites decay only when the player chooses another opening.
 const opening=pads.map((_,i)=>gate(preference[5+pads.length+context.length*7+i],context[0]))
 // In the Attacker run, propose complete alternative shopping lists.
 // All heads share the same purchase masks and the original Echo remains
 // a candidate at every depth. Alternative scores see only public inputs.
 const zeroScore=r(0)
 const near=pads.map(([x,y],i)=>r(0,...pads.flatMap(([a,b],j)=>
   j!==i&&Math.abs(a-x)+Math.abs(b-y)<=3?[ge('t'+j,1)]:[])))
 function offer(token,legal,score,...bonuses){
   const match=/^([A-Za-z]+)(\d+)$/.exec(token)
   const type=match?Math.min(4,orderNames.indexOf(match[1])):token==='launch'?5:6
   const prior=r(0,score,...bonuses)
   const personal=match?[[preference[type],9],[preference[5+Number(match[2])],16],[opening[Number(match[2])],20]]:[]
   if(type===4)personal.push([preference[specialtyOffset+upgradesByName.indexOf(match[1])-1],12])
   const echo=r(0,prior,...personal,[conditional[type],type===5?9:4])
   const i=match?Number(match[2]):0
   const build=match&&type<3,upgrade=match&&type>=3
   const front=build?r(0,...routesNow.map((on,m)=>[on,coverage[m][i][type].filter(p=>p<16).length])):zeroScore
   const rear=build?r(0,...routesNow.map((on,m)=>[on,coverage[m][i][type].filter(p=>p>=routes[m].length-16).length])):zeroScore
   const support=match?and('seen4',ge(near[i],1)):zeroScore
   const specialist=match?({Impact:14,Fork:6,Flak:12,Piercing:5}[match[1]]||0):0
   const early=r(upgrade?70:0,prior,[front,9])
   const spread=r(build?25:0,prior,build?[near[i],-9]:zeroScore,
     [support,12],type===2?[rush,30]:zeroScore)
   const reinforce=r(upgrade?105+specialist:0,prior,[support,32],
     [rear,9],match?.[1]==='Flak'?['lastRunners',7]:zeroScore)
   candidates.push({action:r(ids[token]),legal,steady:gate(score,legal),echo:gate(echo,legal),
     early:gate(early,legal),spread:gate(spread,legal),reinforce:gate(reinforce,legal),
     responsive:gate(prior,legal)})
 }
 const armored=eq('event',9),pack=eq('event',13),rush=ge('lastCount',8)
 const planning=and('ready',eq('clock',0),no('lost'))
 offer('launch',planning,r(1))
 offer('repair',and(planning,'seen7',ge('cash',120),no(ge('life',6))),r(10),[no(ge('life',3)),180])
 pads.forEach((_,i)=>{
   const reach=towers.map((t,k)=>r(0,...routesNow.map((on,m)=>[on,coverage[m][i][k].length])))
   towers.forEach((t,k)=>{
     const legal=and(planning,'buy'+i,ge('cash',t.cost[0]),...(k?['seen'+(k+1)]:[]))
     const score=r(2,[reach[k],[9,5,8][k]])
     const bonuses=[[[eq('event',11),12]],[[armored,40],[ge('lastHP',35),18]],
       [[pack,45],[rush,30]]]
     offer(t.name+i,legal,score,...bonuses[k])
   })
   const price='price'+i, preferred='preferred'+i
   const canUpgrade=and(planning,'seen0',ge(price,1),ge(r(1,'cash',n(price)),1))
   const reachOwned=r(0,...reach.map((v,k)=>gate(v,eq('kind'+i,k+1))))
   const extra=[[armored,20],[rush,35],[pack,20],[ge('lastRunners',1),25],[one,0]]
   upgradesByName.forEach((name,j)=>{
     const score=r(j?16:18,[reachOwned,4],[eq(preferred,j+1),4])
     offer(name+i,and(canUpgrade,'offer'+name+i),score,extra[j])
   })
 })
 // A linear-size tournament. Ties favor the first legal token.
 const decisions={}
 for(const name of ['steady','responsive','echo','early','spread','reinforce']){
   let best=r(0),choice=r(0)
   for(const option of candidates){
     const better=ge(r(0,option[name],n(best)),1)
     choice=pick(choice,option.action,better)
     best=r(0,best,r(0,option[name],n(best)))
   }
   // Compare investing and saving with immediate defense. Aggressive
   // coverage policies retain the full field budget as a counterfactual.
   if(investD&&['echo','spread','steady'].includes(name)){
     const safe=and(planning,'coresOn',no('dBuilt'),ge('life',name==='spread'?3:4),
       no(ge('wave',16-generator/10)),no(ge('dRate',core.maxRate)))
     const grow=and(safe,'dCanGen',any(ge('wave',1),ge('cash',generator+50)))
     const save=and(safe,no(grow),ge('wave',1),ge('life',5),no(ge('cash',generator)))
     choice=pick(choice,r(ids.launch),save)
     choice=pick(choice,r(ids.dGenerator),grow)
     choice=pick(choice,r(ids.dBattery),and(planning,'dCanStore',ge('dRate',70),
       ge('cash',110),ge('life',4),no(grow)))
   }
   decisions[name]=choice
 }
 const graph={rows,decisions,choice:any(...candidates.slice(1).map(c=>c.legal)),bias:preference.map(x=>x-base)}
 rows=gameRows
 return graph
}
const defender=compileDefender()

// Tournament for live Attacker games. Compare the same three threats
// across plans. Worst surviving life total dominates, then total lives,
// then transit through the weakest defense. Exact ties keep Echo first.
function compileShopping(){
 const saved=rows
 rows=[]
 const policies=['echo','early','spread','reinforce']
 const inputs=policies.map(()=>attacks.map(()=>({life:r(0),projection:r(0)})))
 const extra=irisReply?[...attacks,...counter].map(()=>r(0)):[]
 const offset=base+rows.length
 const enabled=policies.map((_,k)=>ge('mode',k))
 const min=(a,b)=>r(0,a,n(r(0,a,n(b))))
 const scores=inputs.map((outcomes,k)=>{
   const lives=outcomes.map(o=>o.life)
   const worst=outcomes.map(o=>o.projection).reduce(min)
   return gate(r(1,[lives.reduce(min),6400],...lives.map(i=>[i,300]),worst),enabled[k])
 })
 const winner=code(argmax(scores))
 // Independent private trials. Iris sees only the prior board.
 const replies=extra.map(attackPressure)
 const reply=irisReply?{choice:code(argmax(replies)),scores:replies,
   trials:extra.map((to,j)=>({action:ids[attacks[j%attacks.length]],
     after:ids[counter[j-attacks.length]],read:[[ids.projection,to]]}))}:undefined
 const graph={policies,enabled,scores,winner,reply,offset,rows:rows.slice(offset-base),
   trials:inputs.map(group=>group.map(({life,projection},j)=>({
     action:ids[guesses[j]],read:[[ids.life,life],[ids.projection,projection]]
   }))),
   begin:ids.launch,advance:ids.step,running:ids.clock,terminal:ids.lost,limit:150,maxOrders:128}
 rows=saved
 return graph
}
defender.shopping=compileShopping()
// A bounded online update circuit. Each accepted human purchase reinforces
// its class and location. Other preferences decay as new evidence arrives.
function compileLearning(){
 const gameRows=rows
 rows=[]
 const names=orderNames
 const orders=names.map(name=>any(...pads.map((_,i)=>name+i)))
 const specialties=orders.slice(4)
 const types=[...orders.slice(0,4),any(...specialties)]
 const sites=pads.map((_,i)=>any(...names.map(name=>name+i)))
 const build=any(...types.slice(0,3))
 const update=any(...types)
 const bias=[]
 function learn(signal,enabled,gain){
   const prior=r(0)
   bias.push(prior-base)
   return cap(r(0,prior,[signal,gain+1],n(enabled)),6)
 }
 const classes=[...types,'launch','repair']
 const observed=any(...classes)
 const context=playerContext()
 const outputs=[
   ...types.slice(0,3).map(signal=>learn(signal,build,2)),
   ...types.map(signal=>learn(signal,update,2)),
   ...sites.map(signal=>learn(signal,update,4)),
   ...context.flatMap(flag=>classes.map(signal=>learn(and(flag,signal),and(flag,observed),2))),
   ...sites.map(site=>learn(and(context[0],site),and(context[0],update),3)),
   ...specialties.map(signal=>learn(signal,types[4],3)),
   learn(observed,observed,1)
 ]
 const graph={rows,bias,outputs,limit:6,trained:hasHistory-base,opponent:counterBias.map(x=>x-base)}
 rows=gameRows
 return graph
}
const learning=compileLearning()
// Read-only taps for the canvas. These addresses never feed back into play.
const display={
  holds:formations.map((_,k)=>ids[experiments[5*k]]),
  launch:spawn,runner:swift
}
const model={schema:1,duel,core,alternatives,follow:[{when:ids.openingPlan,action:ids.deal}],display,formations,attacks,editor,spacing,intervals,intervalPrices,controls,learning,defender,coverage,tokens,keys,rows,outputs,writes,searches,slots,shots,pads,towers,routes,maps,modes,seeds,discoveries,branches}
return model
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const model=compile()
 writeFileSync(new URL("running-weights.js",import.meta.url),laneSource(true))
 writeFileSync(new URL("lane-weights.js",import.meta.url),laneSource())
 // Ship the graph constructors once instead of millions of repeated literals.
 // Only build-time constants enter them. No match state or dynamic eval.
 const source=`globalThis.model=(()=>{
 const inputs=${JSON.stringify(parameters(liveGrowth,true))}
 const graph=(${build})(inputs,${shapeSource(model.duel.hash)})
 graph.hash=${JSON.stringify(model.hash)}
 return graph
})();\n${frontierSource()}\n`
 writeFileSync(new URL('weights.js',import.meta.url),source)
 console.log(model.rows.length,'units',model.rows.reduce((total,row)=>total+(row.length+1)/2,0),'parameters')
}
