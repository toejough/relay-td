// Duel is a separate weight-programmed recurrent cell. All loops below
// construct sparse ReLU weights from dimensions, never from live game state.
import {champion} from './duel-policy.mjs'
import {routes} from './board.mjs'
import {createHash} from 'node:crypto'
export function compileDuel(options={}){
 const graph=assemble(options,routes,champion)
 graph.hash=createHash('sha256').update(assemble.toString()).update(JSON.stringify(graph)).digest('hex')
 return attach(graph,assemble,options,routes,champion)
}
// Only dimensions enter the shape compiler. All game transitions are still
// evaluated by the same sparse inference engine as the initial graph.
function attach(graph,build,options,paths,policy){
 graph.reshape=size=>{
   const next=build({...options,fleetSize:size},paths,policy)
   next.hash=graph.hash
   return next
 }
 return graph
}
export function shapeSource(hash){
 return `((build,paths,policy)=>{
   const graph=build({},paths,policy)
   graph.hash=${JSON.stringify(hash)}
   return (${attach})(graph,build,{},paths,policy)
 })(${assemble},inputs.routes,${JSON.stringify(champion)})`
}
function assemble({fleetSize=5,maintenance=2,attackPrice=16,coreDamage=2,repairPrice=20,prices=[4,4,4,3,3,3,3],industry=[3,4,3],mute=[],allocationBias=[],policies,layout,circuits=[],inspect=false,redeploy=[]},routes,champion){
 // Lab-only player policy. Two affine rows score issuing an order and
 // a signed displacement in home-relative road coordinates.
 if(!Array.isArray(redeploy)||redeploy.length>2||redeploy.some(w=>w!=null&&
    (!Array.isArray(w)||w.length!==18||Array.from(w).some(v=>!Number.isInteger(v)||Math.abs(v)>64))))
   throw Error('Invalid redeployment weights')
 policies??=[champion,champion]
 if(!Number.isInteger(repairPrice)||repairPrice<1||repairPrice>100||
    !Number.isInteger(coreDamage)||coreDamage<1||coreDamage>20||
    !Number.isInteger(attackPrice)||attackPrice<1||attackPrice>100)throw Error('Invalid Duel parameters')
 if(!Number.isInteger(maintenance)||maintenance<0||maintenance>16||!Number.isInteger(fleetSize)||fleetSize<1)throw Error('Invalid economy or initial width')
 const path=routes[0],width=path.length
 // A half-turn exchanges seats and reverses every index.
 // All edge and corner neighbors are potential sites. Generate in
 // row order, so a half-turn maps each pad to its reverse index.
 const sites=layout??[]
 if(!layout)for(let y=1;y<=9;y++)for(let x=0;x<=16;x++){
   if(path.some(([u,v])=>x===u&&y===v))continue
   if(path.some(([u,v])=>Math.max(Math.abs(u-x),Math.abs(v-y))===1))sites.push([x,y])
 }
 const route=path,positions=route.map((_,i)=>i)
 // An edge pad is not a home base. Only layouts with an actual
 // on-spawn structure can provide a home reserve report.
 const core=[path[0],path.at(-1)].map(([x,y])=>sites.findIndex(([u,v])=>u===x&&v===y))
 const costs={build:attackPrice,repair:repairPrice,attack:attackPrice,generator:50,battery:30,wait:0}
 const range={radio:2,sight:3,fire:3}
 const cells=sites.map((_,i)=>i),lane=path.map((_,i)=>i),sides=[0,1]
 const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
 const dist=(i,j)=>distance(sites[i],sites[j])
 const roadDist=(i,x)=>distance(sites[i],route[x])
 const around=(i,d)=>cells.filter(j=>dist(i,j)<=d)
 const coverage=cells.map(i=>lane.filter(x=>roadDist(i,x)<=range.fire))

 const radioLinks=cells.map(i=>around(i,range.radio))
 const mobile=Array.from({length:fleetSize},(_,i)=>sites.length+i)
 const all=cells.concat(mobile),fixed=i=>i<sites.length
 // Entry is the nearest physical road point. Mirror ties toward home
 // and leave one forward step from the far endpoint.
 const entries=sides.map(p=>cells.map(i=>lane.slice(p?1:0,p?width:width-1)
   .sort((a,b)=>roadDist(i,a)-roadDist(i,b)||(p?b-a:a-b))[0]))
 const equipment=['production','mining','construction']
 if(prices.length===7)prices=[...prices,...industry]
 const traits=['armor','drive','gun','vision','radio','memory','logic',...equipment]
 const limits=[5,2,5,2,2,2,2,1,1,1], budget=32
 const defaults=[[3,0,3,0,0,0,0,1,1,0],[3,1,3,0,0,0,1,0,0,0]]
 const starter=[3,1,coreDamage,0,0,0,0,1,0,1]
 if(prices.length!==traits.length||prices.some(v=>![2,3,4].includes(v))||
    defaults.some(v=>v.reduce((n,x,j)=>n+x*prices[j],0)>budget))throw Error('Invalid prices')
 const tree=Array.from({length:15},(_,i)=>({id:i,parent:Math.floor((i-1)/2)}))
 const edits=[...sides.flatMap(p=>[...mobile.map(i=>'pilot'+p+'_'+i),...lane.map(x=>'aim'+p+'_'+x),'clear'+p,'assault'+p,'stay'+p]),'standard','mobileBase','towerBase',...tree.map(n=>'node'+n.id),
   ...sides.flatMap(p=>all.map(i=>'refit'+p+'_'+i)),...traits.flatMap(k=>['more'+k,'less'+k])]
 const siteActions=['build','repair']
 const actions=[...siteActions.flatMap(k=>cells.map(i=>k+i)),'attack','generator','battery','wait',...mobile.map(i=>'repair'+i)]
 const starts=Array.from({length:64},(_,i)=>'start'+i)
 const mines=[[2,3],[8,4],[8,6],[14,7]].map(([x,y])=>sites.findIndex(([u,v])=>x===u&&y===v)).filter(i=>i>=0),yieldPerMine=6
 const axes={
   difficulty:{min:-30,max:30,initial:0,presets:{Easy:-6.5,Normal:0,Hard:6.5,Extreme:10.5}},
   intelligence:{min:0,max:3,initial:3,presets:{Rookie:0,Apprentice:1,Tactician:2,Veteran:3}},
   complexity:{min:0,max:4,initial:4,presets:{Basic:0,Repairs:1,Economy:2,Design:3,Mining:4}}
 }
 for(const a of Object.values(axes))a.values=Array.from({length:a.max-a.min+1},(_,i)=>a.min+i)
 axes.difficulty.values.push(-4.5,4.5,-3.5,3.5,-5.5,5.5,-6.5,6.5,-10.5,10.5)
 axes.difficulty.slider=axes.difficulty.values.filter(x=>Math.abs(x)<=10.5).sort((a,b)=>a-b)
 const seeds=[2,21,34,48,63,80,98,115,128,145,162,178,193,208,224,245]
 const audit=Array.from({length:256},(_,i)=>'audit'+i)
 const unlock={repair:1,generator:2,battery:2,design:axes.complexity.presets.Design}
 const validation=starts.map((_,i)=>'validation'+i)
 const settings=Object.entries(axes).flatMap(([key,a])=>a.values.map(x=>key+x))
 const tokens=['reset','tick','sense',...edits,...starts,...validation,...audit,...settings,...sides.flatMap(p=>[...actions,'auto',...all.map(i=>'from'+i)].map(a=>p+':'+a))]
 const keys=['expand','alternate','onlyHold','canTune','difficulty','intelligence','complexity','mining','refresh','round','slot','clock','time','ended','draw','clash']
 const units=['hp','maxHP','linked','shot','pos','back','delay','held','cargo','when','data','bank','force',...traits]
 const reports=['visible','known','report','stamp']
 keys.push('branchSeed','selectedNode',...tree.flatMap(n=>traits.map(k=>'node'+n.id+k)),'custom','free','mobileDesign','padDesign','draftHP','draftSight','draftRadio','draftLife',...traits.flatMap(k=>['draft'+k,'plus'+k,'minus'+k]))
 for(const p of sides){
   keys.push(p+'pilot',p+'builder',p+'failed',p+'blocked',p+'completed')
   for(const i of mobile)keys.push(p+'job'+i,p+'goal'+i,p+'canAim'+i,p+'readyBuilder'+i)
   for(const i of cells)keys.push(p+'pending'+i,...traits.map(k=>p+'plan'+k+i))
   for(const k of ['energy','rate','baseRate','mineRate','lastMine','income','gross','upkeep','lastUpkeep','cap','queue','delivered','enemyQueue','enemyEnergy','seed','inbox',
      'coordinated','sharing','chosen','last','coreHP','entities','won','lostIntel','returns','relayed','retreats','holds','casualties','contact'])keys.push(p+k)
   for(const k of units)for(const i of all)keys.push(p+k+i)
   for(const k of reports)for(const i of cells)keys.push(p+k+i)
   for(const i of all)keys.push(p+'incoming'+i,p+'foeDestroyed'+i)
   for(const i of cells)keys.push(p+'inView'+i,p+'viewHP'+i,p+'radioReach'+i)
   for(const i of all)keys.push(p+'sight'+i)
   for(const i of mobile)keys.push(p+'foePos'+i,p+'foeHP'+i,p+'source'+i)
   for(const i of all)keys.push(p+'canRefit'+i,p+'canfrom'+i,p+'waiting'+i,p+'producer'+i)
   for(const i of cells)keys.push(p+'foeWaiting'+i)
   for(const i of mines)keys.push(p+'worked'+i,p+'extract'+i)
   for(const i of lane)keys.push(p+'army'+i,p+'foe'+i,p+'roadSight'+i,p+'roadRadio'+i)
   for(const i of all)for(const j of all)if(i<j&&(!fixed(j)||dist(i,j)<=4))keys.push(p+'wire'+i+'_'+j)
   for(const a of actions)keys.push(p+'can'+a)
 }
 const ids=Object.fromEntries([...tokens,...keys].map((k,i)=>[k,i]))
 const rows=[],out={},init={},base=tokens.length+keys.length
 // Immutable sparse rows share contiguous pages. Each record starts
 // with its edge count or a negative kernel ID. Never split a record.
 let page=[],rowCount=0,capture=null
 const reserve=()=>{
   if(!page.length||page.length>=32768){page=[];rows.push(page)}
   return page
 }
 const r=(b,...xs)=>{
   const row=capture?[]:reserve()
   const at=row.length
   if(!capture)row.push(0)
   row.push(b)
   for(const t of xs){
     const [x,w]=Array.isArray(t)?t:[t,1]
     const i=typeof x==='string'?ids[x]:x
     if(!Number.isInteger(i)||i<0||i>=base+rowCount||!Number.isFinite(w))throw Error('Bad input '+x)
     if(w)row.push(i,w)
   }
   if(capture)capture.push(row)
   else row[at]=(row.length-at-2)/2
   return base+rowCount++
 }
 // A call stores only gather indices. Every invocation reads one shared
 // coefficient bank, returning activations to its own place in the graph.
 const kernels=[],byName=new Map()
 function shared(name,inputs,define,repeat=1){
   let id=byName.get(name)
   if(id===undefined){
     const start=base+rowCount
     capture=[]
     const outputs=define(...inputs.map((_,i)=>i))
     const local=i=>{
       if(i<inputs.length)return i
       if(i<start)throw Error('Kernel captured external activation: '+name)
       return inputs.length+i-start
     }
     const bank=capture
     capture=null
     rowCount=start-base
     for(const row of bank)for(let j=1;j<row.length;j+=2)row[j]=local(row[j])
     id=kernels.push({name,arity:inputs.length,bank,repeat,outputs:outputs.map(local)})-1
     byName.set(name,id)
   }
   const kernel=kernels[id]
   if(inputs.length!==kernel.arity)throw Error('Kernel arity: '+name)
   const begin=base+rowCount
   const row=reserve()
   row.push(-1-id)
   for(const i of inputs)row.push(typeof i==='string'?ids[i]:i)
   rowCount+=kernel.outputs.length
   return kernel.outputs.map((_,j)=>begin+j)
 }
 const neg=x=>[x,-1],not=x=>r(1,neg(x))
 const ge=(x,t=1)=>not(r(t,neg(x))),eq=(x,t)=>r(1,neg(r(-t,x)),neg(r(t,neg(x))))
 const or=(...xs)=>ge(r(0,...xs)),and=(...xs)=>r(1-xs.length,...xs)
 const gate=(x,b)=>r(-65536,x,[b,65536])
 const pick=(a,b,on)=>r(0,a,neg(gate(a,on)),gate(b,on))
 const cap=(x,m)=>r(0,x,neg(r(-m,x)))
 const min=(a,b)=>r(0,a,neg(r(0,a,neg(b))))
 const zero=r(0),one=r(1),idle=and(not(ge('clock')),not('ended'))
 // Axes store indices. Fractional grants alternate with round parity.
 // Settings never advance the world or retroactively credit income.
 const tuning=and(idle,eq('slot',0))
 for(const [key,a] of Object.entries(axes)){
   const inputs=settings.filter(t=>t.startsWith(key))
   init[key]=a.values.indexOf(a.initial)
   out[key]=pick(key,r(0,...inputs.map((t,i)=>[t,i])),and(tuning,or(...inputs)))
 }
 out.mining=ge(out.complexity,axes.complexity.presets.Mining)
 const fight=and('tick',ge('clock'),not('ended'))
 const towards=(p,x)=>p?width-1-x:x
 const idx=(p,i)=>p?sites.length-1-i:i
 const group=(p,k)=>all.map(i=>p+k+i)
 const old=sides.map(p=>Object.fromEntries(units.concat(reports,'source','job','goal','pending','inView').map(k=>[k,group(p,k)])))
 // Editing the point budget is a model input, independent of paired orders.
 const design=ge(out.complexity,unlock.design)
 const editable=and(idle,design)
 const resetDesign=or(and(idle,'standard'),not(design))
 const remaining=r(budget,...traits.map((k,j)=>['draft'+k,-prices[j]]))
 const towerBase=and(editable,'towerBase')
 const mobileBase=and(editable,'mobileBase')
 const changed=[towerBase,mobileBase],baseParts=[]
 for(const [j,k] of traits.entries()){
   const id='draft'+k
   init[id]=defaults[1][j]
   const add=and(editable,'more'+k,ge(remaining,prices[j]),not(ge(id,limits[j])))
   const remove=and(editable,'less'+k,ge(id))
   changed.push(add,remove)
   const manual=r(0,id,add,neg(remove))
   baseParts.push(pick(pick(manual,r(defaults[1][j]),or(resetDesign,mobileBase)),r(defaults[0][j]),towerBase))
 }
 const rebase=or(resetDesign,...changed)
 const choose=and(editable,or(...tree.map(n=>'node'+n.id)))
 out.selectedNode=gate(pick('selectedNode',r(0,...tree.map(n=>['node'+n.id,n.id])),choose),not(rebase))
 out.custom=and(not(resetDesign),or('custom',choose,...changed))
 const roll=x=>{
   const z=r(1,[x,5])
   return r(0,z,...[1,2,3,4].map(i=>[ge(z,i*256),-256]))
 }
 // Immutable seeded tree. Each branch calls the same allocation kernel.
 const startTokens=[...starts,...validation,...audit]
 const startTree=and(eq('time',1),or(...startTokens))
 const root=r(0,...startTokens.map((t,i)=>[t,(73*i+17)%256]))
 init.branchSeed=17
 out.branchSeed=pick('branchSeed',root,startTree)
 const nodes=[baseParts.map((x,j)=>pick('node0'+traits[j],x,rebase))]
 for(const [j,k] of traits.entries())init['node0'+k]=defaults[1][j]
 function children(branch,...parts){
   const draft=parts.slice(0,traits.length)
   const zero=r(0),free=r(budget,...draft.map((x,j)=>[x,-prices[j]])),result=[]
   const options=[]
   for(const [a,k] of traits.entries()){
     const room=and(not(ge(draft[a],limits[a])),k==='drive'?ge(draft[a]):r(1))
     const spare=ge(free,prices[a])
     for(let b=-1;b<traits.length;b++){
       if(a===b)continue
       const ok=b<0?spare:and(not(spare),ge(draft[b],traits[b]==='drive'?2:1),ge(r(prices[b],free),prices[a]))
       branch=roll(roll(branch))
       const pair=k==='logic'?ge(draft[4]):k==='radio'?ge(draft[6],2):zero
       // Prefer keeping previous gains and avoid buying back a sacrifice.
       const retained=b<0?zero:ge(r(0,draft[b],neg(parts[traits.length+b])))
       const restored=ge(r(0,parts[traits.length+a],neg(draft[a])))
       options.push({a,b,score:gate(r(1,branch,[pair,36],[not(or(retained,restored)),320]),and(room,ok))})
     }
   }
   let previous=zero
   for(let i=0;i<2;i++){
     let best=zero,choice=zero
     for(const [j,{score,a}] of options.entries()){
       const candidate=gate(score,not(eq(previous,a+1)))
       const better=ge(r(0,candidate,neg(best)))
       choice=pick(choice,r(j+1),better)
       best=r(0,best,r(0,candidate,neg(best)))
     }
     const selected=options.map((_,j)=>eq(choice,j+1))
     previous=r(0,...options.map(({a},j)=>[selected[j],a+1]))
     for(const [j,k] of traits.entries())result.push(r(0,draft[j],
       ...options.map(({a,b},z)=>[selected[z],Number(a===j)-Number(b===j)])))
   }
   return result
 }
 let seed=out.branchSeed
 for(let i=0;i<7;i++){
   const both=shared('branches',[seed,...nodes[i],...nodes[0]],children)
   nodes.push(both.slice(0,traits.length),both.slice(traits.length))
   seed=roll(roll(roll(seed)))
 }
 const selected=tree.map(n=>eq(out.selectedNode,n.id))
 for(const [j,k] of traits.entries()){
   out['draft'+k]=r(0,...nodes.map((parts,i)=>gate(out['node'+i+k]=parts[j],selected[i])))
 }
 out.free=r(budget,...traits.map((k,j)=>[out['draft'+k],-prices[j]]))
 for(const [j,k] of traits.entries()){
   out['plus'+k]=and(editable,ge(out.free,prices[j]),not(ge(out['draft'+k],limits[j])))
   out['minus'+k]=and(editable,ge(out['draft'+k]))
 }
 out.mobileDesign=or(not(out.custom),ge(out.draftdrive))
 out.padDesign=or(not(out.custom),not(ge(out.draftdrive)))
 out.draftHP=r(6,[out.draftarmor,4])
 out.draftSight=r(range.sight,out.draftvision)
 out.draftRadio=r(range.radio,out.draftradio)
 out.draftLife=r(0,[out.draftmemory,64])
 // Only linked, positioned units can operate. Parked mobiles keep their position.
 // Queued purchases use their origin for service.
 const operates=(s,i,k)=>and(s.linked[i],ge(s.hp[i]),ge(s[k][i]))
 const service=(s,i)=>fixed(i)?s.linked[i]:or(s.linked[i],...all.map(j=>
   and(eq(s.source[i],j+1),s.linked[j])))
 // Every site has a road approach where construction takes place.
 // A builder token selects an available mobile, never a construction radius.
 const approaches=sides.map(p=>cells.map(i=>lane.reduce((a,b)=>{
   const diff=roadDist(i,b)-roadDist(i,a)
   return diff<0||diff===0&&p?b:a
 })))
 const delta=(a,b)=>r(0,r(0,a,neg(b)),r(0,b,neg(a)))
 const available=(s,i)=>and(ge(s.hp[i]),ge(s.drive[i]),ge(s.construction[i]),not(ge(s.job[i])),or(not(ge(s.goal[i])),eq(delta(s.goal[i],s.pos[i]),0)))
 function builder(s,preferred){
   let first=zero,chosen=zero
   for(const i of mobile.slice().reverse()){
     const ready=available(s,i)
     first=pick(first,r(i+1),ready)
     chosen=pick(chosen,r(i+1),and(ready,eq(preferred,i+1)))
   }
   return pick(first,chosen,ge(chosen))
 }
 // A newly queued worker measures distance from its producer, exactly
 // as at launch. An existing mobile starts where it last stopped.
 function departure(s,p,i,source,assigned){
   return r(0,gate(s.pos[i],eq(source,0)),...assigned.map((on,j)=>
     fixed(j)?[on,entries[p][j]+1]:gate(s.pos[j],on)))
 }
 const legal=(p,s,other,stock,rate,capacity,human=zero)=>{
   const m={},pay=k=>ge(stock,costs[k])
   const manual=and(out.custom,human)
   const selected=s.pilot??p+'pilot'
   const ready=and(ge(builder(s,zero)),or(not(human),not(or(...mobile.map(i=>
     and(eq(selected,i+1),ge(s.hp[i]),not(available(s,i))))))))
   for(const i of cells){
     // A coordinate can be targeted in fog. Occupancy stays private until observed.
     const empty=not(or(s.hp[i],s.pending[i],and(s.inView[i],ge(other.hp[i]))))
     m['build'+i]=and(ready,empty,pay('build'),not(and(manual,ge(out.draftdrive))))
   }
   for(const i of all)m['repair'+i]=and(ge(out.complexity,unlock.repair),service(s,i),ge(s.hp[i]),ge(r(0,s.maxHP[i],neg(s.hp[i]))),pay('repair'))
   m.attack=and(or(...all.map(j=>operates(s,j,'production'))),pay('attack'),not(and(manual,not(ge(out.draftdrive)))))
   m.generator=and(ge(out.complexity,unlock.generator),pay('generator'),not(ge(rate,80)))
   m.battery=and(ge(out.complexity,unlock.battery),pay('battery'),not(ge(capacity,200)))
   m.wait=one
   return m
 }
 // Candidate utilities use local orientation and delivered observations.
 // Both sides propose from the same pre-order state. Unknown sites beyond
 // radio reach cannot change a legal action.
 const proposals=sides.map(p=>{
   const s=old[p],m=legal(p,s,old[1-p],p+'energy',p+'rate',p+'cap',not(p+':auto'))
   // Intelligence controls the rival's use of delivered information and
   // how strongly its seeded exploration perturbs utility. No extra sight.
   const skill=p?out.intelligence:r(3)
   const count=r(0,...s.linked),threat=and(ge(skill,1),or(...lane.map(i=>p+'foe'+i),...cells.map(i=>p+'foeWaiting'+i),p+'enemyQueue'))
   const exposed=and(ge(skill,2),or(...s.report.slice(0,sites.length).map((hp,i)=>and(ge(hp),roadDist(i,towards(p,0))<=9?one:zero))))
   const explored=ge(r(0,...s.known.slice(0,sites.length)),22)
   const scores={},w=policies[p]
   const worker=builder(s,p+'pilot')
   const origin=r(0,...mobile.map(i=>gate(departure(s,p,i,s.source[i],
     all.map(j=>eq(s.source[i],j+1))),eq(worker,i+1))))
   for(const i of cells){
     const depth=Math.round(roadDist(i,towards(p,0))/2),near=radioLinks[i]
     const support=r(0,...near.map(j=>s.linked[j]))
     const danger=and(ge(skill,2),or(...near.map(j=>s.report[j])))
     scores['build'+i]=r(25+w[7]+depth*(2+w[8])+coverage[i].length,[delta(origin,r(approaches[p][i]+1)),-2],[support,-3+w[9]],mines.includes(i)?[and(out.mining,ge(skill,1)),10+w[10]]:zero,
       [not(ge(count,2)),39],[threat,20],[danger,11],[ge(count,4),-24])
     scores['repair'+i]=r(46+w[11],neg(s.hp[i]),[danger,13])
   }
   for(const i of mobile)scores['repair'+i]=r(46+w[11],neg(s.hp[i]),[threat,13])
   scores.attack=r(51+w[12],[exposed,11+w[13]],[ge(count,3),10],[ge(p+'queue',2),-12],[ge(p+'rate',60),6])
   scores.generator=r(46+w[14],[ge(p+'rate',60),-12],[threat,-26],[exposed,-14])
   scores.battery=r(12,[ge(p+'energy',105),55])
   scores.wait=r(1)
   // Small independent policy perturbations. The pair of seeds is public
   // to the replay harness only. Exchange octal digits to mirror a match.
   let seed=p+'seed'
   for(const a of ['generator','attack','build','repair']){
     seed=roll(roll(seed))
     const noise=r(0,...Array.from({length:8},(_,i)=>[ge(seed,(i+1)*28),3]))
     const explore=r(0,noise,gate(noise,not(ge(skill,3))),gate(noise,not(ge(skill,2))),[gate(noise,eq(skill,0)),2])
     for(const k in scores)if(k.startsWith(a))scores[k]=r(0,scores[k],explore)
   }
   const initial=r(0,...[...starts,...validation].map((k,i)=>[k,(i>=64?26:13)+29*(p?Math.floor(i%64/8):i%8)]),...audit.map((k,i)=>[k,seeds[p?Math.floor(i/16):i%16]]))
   init[p+'seed']=13
   const order=[...siteActions.flatMap(k=>cells.map(i=>k+idx(p,i))),...actions.slice(siteActions.length*cells.length)]
   let best=zero,choice=zero
   for(const a of order){
     // Break simultaneous refunded build ties without spending energy.
     const value=gate(scores[a],a.startsWith('build')?and(m[a],not('clash')):m[a])
     const better=ge(r(0,value,neg(best)))
     choice=pick(choice,r(actions.indexOf(a)+1),better)
     best=r(0,best,r(0,value,neg(best)))
   }
   const flags=Object.fromEntries(actions.map((a,i)=>[a,and(m[a],or(p+':'+a,and(p+':auto',eq(choice,i+1))))]))
   // Explicit origin inputs are purchases, never separate planning steps.
   const requested=all.map(i=>and(p+':from'+i,operates(s,i,'production')))
   const explicit=or(...requested)
   flags.attack=or(flags.attack,and(m.attack,explicit))
   let source=zero,top=zero
   for(const i of [...cells.map(j=>idx(p,j)),...mobile]){
     const progress=fixed(i)?r(towards(p,entries[p][i])):delta(s.pos[i],r(towards(p,0)+1))
     const score=gate(r(1,progress,[s.linked[i],4],[p+'waiting'+i,-5],s.hp[i]),operates(s,i,'production'))
     const better=ge(r(0,score,neg(top)))
     source=pick(source,r(i+1),better)
     top=pick(top,score,better)
   }
   source=pick(source,r(0,...requested.map((on,i)=>[on,i+1])),explicit)
   // Buy one point at a time by marginal value. No list of unit classes.
   const move=flags.attack
   const mineSite=or(...mines.map(i=>flags['build'+i]))
   const utility=[
     r(23,[threat,4]),r(16,[not(explored),6]),r(24,[exposed,5]),
     r(10,[not(explored),7]),r(12,[ge(count,2),5]),
     r(9,[not(explored),8]),r(14,[threat,3]),
     r(2,[not(move),17],[exposed,4]),gate(r(3,[mineSite,24],[move,6]),out.mining),
     gate(r(9,[not(ge(count,3)),4]),move)
   ]
   let buys=traits.map(k=>k==='drive'?move:zero)
   const priority=utility.map((u,k)=>{
     seed=roll(seed)
     const bias=allocationBias[p]?.[k]??(k<7?w[k]:0)
     if(!Number.isInteger(bias)||Math.abs(bias)>12)throw Error('Invalid allocation bias')
     return r(bias,u,...Array.from({length:10},(_,j)=>[ge(seed,23*(j+1)),2]))
   })
   for(let n=0;n<Math.floor(budget/Math.min(...prices));n++){
     const funds=r(budget,...buys.map((v,j)=>[v,-prices[j]]))
     let best=zero,winner=zero
     for(const j of limits.keys()){
       const marginal=r(10,priority[j],[buys[j],-7])
       const value=gate(r(0,[marginal,12/prices[j]]),and(ge(funds,prices[j]),not(ge(buys[j],limits[j])),j===1||traits[j]==='construction'?move:one))
       const better=ge(r(0,value,neg(best)))
       winner=pick(winner,r(j+1),better)
       best=r(0,best,r(0,value,neg(best)))
     }
     buys=buys.map((v,j)=>r(0,v,eq(winner,j+1)))
   }
   const allocation=traits.map((k,j)=>{
     const quick=pick(r(defaults[0][j]),r(defaults[1][j]),move)
     return pick(quick,pick(out['draft'+k],buys[j],p+':auto'),and(design,or(out.custom,p+':auto')))
   })
   return {source,allocation,flags,valid:or(...Object.values(flags)),seed,initial}
 })
 const order=and(idle,...proposals.map(m=>m.valid))
 const launch=and(order,...proposals.map(m=>m.flags.wait))
 const advance=or(order,fight)
 out.slot=and(not(launch),or('slot',order))
 out.time=cap(r(0,'time',advance),60000)
 init.round=init.time=1
 // Occupancy is resolved after this tick's volley, before construction.
 // Buyers on opposing sides cannot see each other's pending sites.
 const next=sides.map(()=>({}))
 // Pad and route slots differ in position encoding. Once positioned, all
 // use the same sight, attack, damage, memory and communication circuits.
 const position=s=>all.map(i=>fixed(i)?null:positions.map(x=>eq(s.pos[i],x+1)))
 const squared=x=>r(0,x,...Array.from({length:14},(_,k)=>[r(-k-1,x),2]))
 const canRefit=(i,life,damage,linked,parts,planning=idle)=>and(planning,design,out.custom,not(delta(ge(parts.drive[i]),ge(out.draftdrive))),linked,ge(life),
   ge(r(0,out.draftHP,neg(damage))),or(...traits.map(k=>not(eq(delta(parts[k][i],out['draft'+k]),0)))))
 const coordinates=mask=>mask.map(row=>row&&[0,1].map(d=>r(0,...row.map((on,x)=>[on,route[x][d]]))))
 // Integer ceil of Euclidean distance supports exact integer radii.
 function separation(A,B,i,j){
   if(fixed(i)&&fixed(j))return r(Math.ceil(dist(i,j)))
   if(fixed(i))return separation(B,A,j,i)
   if(fixed(j))return r(0,...positions.map(x=>[A.mask[i][x],Math.ceil(roadDist(j,x))]))
   return shared('distance',[...A.xy[i],...B.xy[j]],(x,y,u,v)=>{
     const d2=r(0,squared(delta(x,u)),squared(delta(y,v)))
     return [r(0,...Array.from({length:6},(_,k)=>ge(d2,k*k+1)))]
   })[0]
 }
 const within=(distance,bias,extra=zero)=>not(ge(r(-bias,distance,neg(extra))))
 const live=(s,i)=>and(ge(s.hp[i]),fixed(i)?one:ge(s.pos[i]))
 // Optional lab genome. Each body expresses its own sparse circuit.
 // Input IDs address local measurements only, never entity slots.
 const inputs=['distance','hp','maxHP','commitment','gun','selfHP','selfMax','movement','logic','radio']
 const switches=['drive','gun','vision','radio','memory','logic','production','mining','construction']
 const bounded=(x,n)=>Number.isInteger(x)&&Math.abs(x)<=n
 for(const genome of circuits)if(genome){
   if(genome.length!==3)throw Error('Expected three targeting nodes')
   for(const [h,node] of genome.entries()){
     if(!bounded(node.bias,16)||!bounded(node.output,4)||node.edges.length!==3)throw Error('Invalid targeting node')
     for(const [src,w,part] of node.edges)if(!bounded(src,inputs.length+h-1)||src<0||
       !bounded(w,4)||!bounded(part,switches.length))throw Error('Invalid local connection')
   }
 }
 // Signed part selectors require presence or absence. A node can
 // consume earlier nodes, never itself. Saturation bounds all sums.
 function express(genome,...args){
   const values=args.slice(0,inputs.length),parts=args.slice(inputs.length)
   const terms=[]
   for(const [h,node] of genome.entries()){
     const edges=node.edges.map(([src,w,part])=>{
       const on=parts[Math.abs(part)-1]
       return [part?gate(values[src],part>0?on:not(on)):values[src],w]
     })
     const v=cap(r(node.bias,...edges),64)
     const output=h?gate(v,ge(values[8],h)):v
     values.push(output)
     terms.push([output,node.output])
   }
   return [r(769,...terms),...(inspect?values.slice(inputs.length):[])]
 }
 const orderFor=p=>[...mobile,...cells.map(i=>idx(p,i))]
 const probes=inspect?[]:null
 const hits=sides.map(()=>all.map(()=>[]))
 for(const s of old){
   s.mask=position(s);s.xy=coordinates(s.mask)
   s.live=all.map(i=>live(s,i))
 }
 for(const p of sides){
   const q=1-p,s=old[p],enemy=old[q],t=next[p]
   t.intent=[]
   // A linked radio processor can run the second target neuron for allies.
   // Resolve reservations in mirrored site order. Damage still lands together.
   const server=or(...all.map(i=>and(s.live[i],s.linked[i],ge(s.logic[i],2),ge(s.radio[i]))))
   out[p+'sharing']=mute[p]?zero:server
   const genome=circuits[p]
   // Seeded, mirrored physical tie keys stay attached to observations
   // when mobile storage is permuted. No key enters the learned score.
   const ties=genome&&all.map(j=>{
     const point=fixed(j)?r(width+idx(p,j)):p?r(width,neg(enemy.pos[j])):r(-1,enemy.pos[j])
     const key=r(1,[point,32],enemy.hp[j])
     return pick(key,r(8192,neg(key)),ge(p+'seed',128))
   })
   const planned=all.map(()=>zero),avoided=[]
   for(const i of [...cells.map(j=>idx(p,j)),...mobile]){
     const connected=mute[p]?zero:s.linked[i]
     const processor=and(connected,or(server,ge(s.logic[i],2)))
     const first=ge(s.logic[i])
     const self=s.live[i],armed=ge(s.gun[i])
     const w=policies[p].slice(15,18)
     const [turn]=shared('return/'+w,[s.cargo[i],s.maxHP[i],s.hp[i],s.logic[i],s.vision[i],s.gun[i],s.back[i],s.linked[i]],
       (cargo,max,hp,logic,vision,gun,back,linked)=>{
         const carries=ge(cargo),hurt=ge(r(0,max,[hp,-2]))
         const urgency=r(-4+w[0],[carries,3],[logic,2],vision,[hurt,1+w[1]],[gun,-1+w[2]])
         return [or(back,and(carries,ge(urgency),not(linked)))]
       })
     const work=fixed(i)?zero:ge(s.job[i])
     const destination=fixed(i)?zero:s.goal[i]
     const aimed=ge(destination)
     const reached=fixed(i)?zero:eq(delta(s.pos[i],destination),0)
     const returning=fixed(i)?zero:and(self,not(work),or(s.back[i],and(not(aimed),or(turn,eq(s.pos[i],towards(q,0)+1)))))

     const firing=and(fight,self,armed,not(returning),not(work),not(ge(s.delay[i])))
     const probe=inspect?{p,i,firing,processor,returning,work,contacts:[]}:null
     if(probe)probes.push(probe)
     let ready=firing
     const shots=[],incoming=[]
     // A more capable controller prioritizes an already wounded target.
     const candidates=[]
     const parts=genome&&switches.map(k=>ge(s[k][i]))
     let best=zero,tie=zero
     for(const j of orderFor(q)){
       if(fixed(i)&&fixed(j)&&dist(i,j)>range.fire)continue
       const distance=separation(s,enemy,i,j)
       const close=within(distance,range.fire)
       if(genome){
         const eligible=and(firing,close,enemy.live[j])
         const commitment=gate(planned[j],processor)
         const [raw,...nodes]=shared('local/'+p,[distance,enemy.hp[j],enemy.maxHP[j],commitment,
           s.gun[i],s.hp[i],s.maxHP[i],s.drive[i],s.logic[i],s.radio[i],...parts],
           (...args)=>express(genome,...args))
         if(probe)probe.contacts.push({j,distance,commitment,raw,nodes,tie:ties[j],eligible})
         const score=gate(raw,eligible)
         const better=ge(r(0,score,neg(best)))
         const equal=eq(delta(score,best),0)
         const wins=or(better,and(equal,ge(r(0,ties[j],neg(tie)))))
         tie=pick(tie,ties[j],wins)
         best=pick(best,score,better)
         candidates.push({j,score,masked:zero,priority:zero})
         continue
       }
       // Two hidden ReLUs reused over local candidates. Disabled channels
       // produce zero. No remote observations enter the local target set.
       const [target,masked,priority]=shared('target',[enemy.live[j],close,enemy.maxHP[j],enemy.hp[j],first,planned[j],processor],
         (live,near,max,hp,enabled,reserved,link)=>{
           const inRange=and(live,near)
           const wounded=r(-64,max,[hp,-2],[enabled,64])
           const covered=and(link,ge(r(1,reserved,neg(hp))))
           const target=and(inRange,not(covered))
           return [target,and(inRange,covered),and(target,ge(wounded))]
         })
       candidates.push({j,target,masked,priority})
     }
     if(genome)for(const c of candidates)c.target=and(ge(c.score),
       eq(delta(c.score,best),0),eq(delta(ties[c.j],tie),0))
     const priority=or(...candidates.map(a=>a.priority))
     for(const {j,target,masked,priority:urgent} of candidates){
       const seen=(side,z)=>fixed(z)?side+'inView'+z:ge(side+'foePos'+z)
       const [skipped,damage,reservation,visible,inbound,remaining]=shared('volley',
         [ready,masked,target,priority,urgent,s.gun[i],planned[j],connected,seen(p,j),s.live[i],seen(q,i),enemy.live[j]],
         (ready,masked,target,priority,urgent,gun,planned,connected,local,linked,remote,other)=>{
           const fire=and(ready,target,or(not(priority),urgent))
           return [and(ready,masked),gate(gun,fire),r(0,planned,gate(gun,and(fire,connected))),
             and(fire,local,linked),and(fire,remote,other),and(ready,not(fire))]
         })
       if(probe&&genome)probe.contacts[shots.length].damage=damage
       avoided.push(skipped)
       hits[q][j].push(damage)
       planned[j]=reservation
       shots.push([visible,j+1])
       incoming.push([inbound,j+1])
       ready=remaining
     }
     out[p+'shot'+i]=r(0,...shots)
     out[q+'incoming'+i]=r(0,...incoming)
     const attack=and(firing,not(ready))
     // Hold briefly for a nearby trailing ally when at the edge of contact.
     const hold=fixed(i)?zero:and(self,not(returning),not(attack),ge(s.radio[i]),ge(s.logic[i]),not(ge(s.held[i],2)),
       s.linked[i],or(...mobile.filter(j=>j!==i).map(j=>and(s.live[j],within(separation(s,s,i,j),range.sight,s.vision[i]),
         ge(r(0,[s.pos[i],p?-1:1],[s.pos[j],p?1:-1]))))))
     t.intent[i]={returning,attack,hold,work,aimed,reached,destination}
   }
   out[p+'coordinated']=r(0,...avoided)
 }
 // Resolve the last step on the nearest road point. A dead worker cannot finish.
 const arrivals=sides.map(p=>cells.map(j=>or(...mobile.map(i=>and(fight,
   eq(old[p].job[i],j+1),eq(old[p].pos[i],approaches[p][j]+1),
   ge(r(0,old[p].hp[i],...hits[p][i].map(neg))))))))
 const conflict=cells.map(j=>and(arrivals[0][j],arrivals[1][j]))
 out.clash=or(...conflict)
 for(const p of sides){
   const q=1-p,s=old[p],t=next[p],flags=proposals[p].flags
   const act=a=>and(order,flags[a])
   const requested=cells.map(i=>act('build'+i))
   const site=r(0,...requested.map((on,j)=>[on,j+1]))
   const pilot=r(0,...mobile.map(i=>['pilot'+p+'_'+i,i+1]))
   const owner=out[p+'pilot']=pick(p+'pilot',pilot,and(idle,ge(pilot)))
   const chosen=builder(s,owner)
   const aim=r(0,['assault'+p,towards(q,0)+1],...lane.map(x=>['aim'+p+'_'+x,x+1]))
   const clear=and(idle,'clear'+p)
   const build=cells.map(j=>and(arrivals[p][j],not(conflict[j]),not(or(s.hp[j],old[q].hp[j]))))
   const refunds=[]
   for(const j of cells)for(const [n,k] of traits.entries()){
     const key=p+'plan'+k+j
     out[key]=pick(key,proposals[p].allocation[n],requested[j])
   }
   out[p+'seed']=pick(pick(p+'seed',proposals[p].seed,order),proposals[p].initial,
     and(eq('time',1),or(...starts,...validation,...audit)))
   const gen=act('generator'),battery=act('battery')
   t.bill=r(0,...actions.map(a=>[act(a),costs[a.replace(/\d+$/,'')]]))
   out[p+'rate']=r(0,p+'rate',[gen,10])
   out[p+'cap']=r(0,p+'cap',[battery,80])
   const queued=r(0,p+'queue',act('attack'))
   out[p+'queue']=gate(queued,not(launch))
   out[p+'last']=pick(p+'last',queued,launch)
   out[p+'chosen']=pick(p+'chosen',r(0,...actions.map((a,i)=>[flags[a],i+1])),order)
   init[p+'energy']=24;init[p+'rate']=40;init[p+'cap']=120
   let freeSlot=act('attack')
   const births=all.map(i=>{
     if(fixed(i))return build[i]
     const born=and(freeSlot,not(ge(s.hp[i])))
     freeSlot=and(freeSlot,ge(s.hp[i]))
     return born
   })
   // Production orders bind immediately. A returning survivor has no
   // producer and departs from its existing dock at home.
   const origins=mobile.map(i=>pick(p+'source'+i,proposals[p].source,births[i]))
   t.source=all.map(i=>fixed(i)?zero:gate(origins[i-sites.length],not(launch)))
   const assigned=origins.map(source=>all.map(j=>eq(source,j+1)))
   t.waiting=all.map(j=>out[p+'waiting'+j]=gate(r(0,...assigned.map(row=>row[j])),not(launch)))
   const fallen=[],returns=[],turns=[],holds=[]
   for(const k of [...traits,'hp','maxHP','pos','back','delay','held'])t[k]=[]
   for(const i of all){
     const born=births[i],{returning,attack,hold}=t.intent[i]
     const set=(k,v)=>out[p+k+i]=t[k][i]=v
     // Exchange parts at equal point value. Damage follows the chassis.
     const wounds=r(0,s.maxHP[i],neg(s.hp[i]))
     const refit=and('refit'+p+'_'+i,fixed(i)?one:not(ge(s.job[i])),canRefit(i,s.hp[i],wounds,service(s,i),s))
     for(const [j,k] of traits.entries())set(k,pick(pick(s[k][i],fixed(i)?p+'plan'+k+i:proposals[p].allocation[j],born),out['draft'+k],refit))
     const repair=act('repair'+i)
     const [maximum,hp]=shared('damage',[pick(s.maxHP[i],out.draftHP,refit),t.armor[i],born,pick(s.hp[i],r(0,out.draftHP,neg(wounds)),refit),repair,r(0,...hits[p][i])],
       (old,armor,birth,life,fix,damage)=>{
         const max=pick(old,r(6,[armor,4]),birth)
         return [max,min(r(0,life,gate(max,birth),[fix,12],neg(damage)),max)]
       })
     set('maxHP',maximum)
     const dock=and(returning,eq(s.pos[i],towards(p,0)+1))
     const exit=and(fight,returning,not(dock),eq(s.pos[i],towards(p,1)+1),not(ge(s.delay[i])),ge(hp))
     returns.push(exit)
     fallen.push(and(s.live[i],not(ge(hp)),ge(s.cargo[i])))
     const alive=set('hp',hp)
     if(fixed(i)){
       for(const k of ['pos','delay','back','held'])set(k,zero)
     }else{
       const {work,aimed,reached,destination}=t.intent[i]
       const command=and(idle,eq(owner,i+1),ge(s.hp[i]))
       const cancel=and(command,clear)
       const assign=and(eq(chosen,i+1),ge(site))
       const approach=r(0,...cells.map(j=>[eq(s.job[i],j+1),approaches[p][j]+1]))
       const onSite=eq(delta(s.pos[i],approach),0)
       const done=and(fight,work,onSite)
       const complete=and(done,ge(alive),or(...cells.map(j=>and(eq(s.job[i],j+1),build[j]))))
       const lost=and(fight,work,not(ge(alive)))
       refunds.push(and(work,or(cancel,and(done,not(complete),ge(alive)))))
       const job=out[p+'job'+i]=gate(pick(s.job[i],site,assign),not(or(cancel,done,lost,born)))
       // A new build replaces a parked destination. A waypoint issued
       // afterwards is the next leg. Otherwise stay beside the new tower.
       let nextGoal=pick(s.goal[i],aim,and(command,or(ge(aim),'stay'+p)))
       const weights=redeploy[p]
       if(weights){
         // Decide once on the paired wait that launches combat. Only own
         // idle, parked mobiles qualify. No opponent orders or live targets.
         const parked=and(launch,p+':auto',s.live[i],aimed,reached,not(work),not(s.back[i]),not(assign))
         const progress=delta(s.pos[i],r(towards(p,0)+1))
         const [send,goalIndex]=shared('redeploy/'+p,[progress,s.hp[i],s.maxHP[i],s.gun[i],s.linked[i],s.construction[i],p+'entities',p+'energy'],
           (...x)=>{
             const terms=n=>x.map((v,k)=>[v,weights[n+k+1]])
             return [ge(r(weights[0],...terms(0))),cap(r(weights[9],x[0],...terms(9)),width-1)]
           })
         const waypoint=p?r(width,neg(goalIndex)):r(1,goalIndex)
         nextGoal=pick(nextGoal,waypoint,and(parked,send))
       }
       const rest=pick(zero,s.pos[i],ge(s.construction[i]))
       const cleared=pick(nextGoal,rest,cancel)
       const goal=pick(cleared,approach,and(done,not(ge(nextGoal))))
       const atGoal=and(not(work),aimed,reached,not(returning))

       const depart=and(launch,ge(alive))
       const moving=and(fight,s.live[i],not(dock),not(attack),not(hold),not(ge(s.delay[i])),not(atGoal),not(onSite))
       const direction=pick(destination,approach,work)
       const directed=and(not(returning),or(work,aimed))
       const west=ge(r(0,s.pos[i],neg(direction)))
       const towardHome=pick(returning,p?not(west):west,directed)
       const step=r(0,moving,[and(moving,towardHome),-1])
       const retreat=and(moving,towardHome)
       const k=i-sites.length
       out[p+'source'+i]=t.source[i]
       const entry=departure(s,p,i,origins[k],assigned[k])
       const guard=and(launch,ge(s.construction[i]),not(ge(goal)),not(work))
       out[p+'goal'+i]=gate(pick(goal,entry,guard),and(ge(alive),not(or(assign,born))))
       const stagger=r(0,...mobile.slice(0,k).map((j,h)=>and(ge(origins[k]),ge(t.hp[j]),eq(delta(origins[k],origins[h]),0))))
       const motion=shared('motion',
         [s.pos[i],s.delay[i],s.drive[i],s.back[i],s.held[i],depart,entry,step,retreat,ge(alive),fight,moving,stagger,returning,hold,born,p?one:zero],
         (pos,delay,drive,back,held,depart,entry,step,retreat,alive,fight,moving,stagger,returning,hold,born,reverse)=>{
           const east=or(and(step,not(reverse)),and(retreat,reverse))
           const west=or(and(step,reverse),and(retreat,not(reverse)))
           return [gate(r(0,gate(pos,not(depart)),gate(entry,depart),east,neg(west)),alive),
             gate(r(0,gate(delay,not(depart)),neg(and(fight,ge(delay))),and(moving,not(ge(drive,2))),gate(stagger,depart)),alive),
             and(alive,not(depart),or(back,and(fight,returning))),
             pick(r(0,held,and(fight,hold)),r(0),or(born,depart))]
         })
       set('pos',motion[0])
       set('delay',motion[1])
       set('back',motion[2])
       set('held',motion[3])
       turns.push(and(fight,returning,not(s.back[i]),ge(alive)))
       holds.push(and(fight,hold))
     }
   }
   const first=mobile[0]
   for(const [j,k] of traits.entries())init[p+k+first]=starter[j]
   init[p+'hp'+first]=init[p+'maxHP'+first]=6+4*starter[0]
   init[p+'pos'+first]=towards(p,0)+1
   init[p+'goal'+first]=towards(p,0)+1
   init[p+'queue']=1
   init[p+'pilot']=first+1
   t.job=group(p,'job').map(k=>out[k])
   t.goal=group(p,'goal').map(k=>out[k])
   t.pending=cells.map(j=>out[p+'pending'+j]=or(...mobile.map(i=>eq(t.job[i],j+1))))
   t.refund=r(0,...refunds.map(v=>[v,costs.build]))
   const count=(key,...events)=>out[p+key]=r(0,gate(p+key,not(launch)),...events)
   count('completed',...build)
   count('blocked',and(fight,ge(t.refund)))
   count('failed',...mobile.map(i=>and(fight,ge(s.job[i]),not(ge(t.hp[i])))))
   out[p+'coreHP']=t.hp[core[p]]??zero
   out[p+'lostIntel']=r(0,...fallen)
   out[p+'returns']=r(0,...returns)
   out[p+'retreats']=r(0,...turns)
   out[p+'holds']=r(0,...holds)
   out[p+'casualties']=r(0,...all.map(i=>{
     const killed=and(fight,s.live[i],not(ge(t.hp[i])))
     // A kill is observable at the volley, before sight is recomputed.
     // A live unit leaving the field of view never emits a death event.
     const seen=fixed(i)?q+'inView'+i:ge(q+'foePos'+i)
     out[q+'foeDestroyed'+i]=and(killed,seen)
     return killed
   }))
   t.mask=position(t);t.xy=coordinates(t.mask)
   t.live=all.map(i=>live(t,i))
   // Elect a tower first, then a mobile at home or on station.
   const links=all.map(()=>[])
   for(const i of all)for(const j of all){
     if(j<=i||fixed(j)&&dist(i,j)>4)continue
     const d=separation(t,t,i,j)
     const wire=and(t.live[i],t.live[j],or(within(d,range.radio,t.radio[i]),within(d,range.radio,t.radio[j])))
     links[i].push([j,wire]);links[j].push([i,wire])
     out[p+'wire'+i+'_'+j]=wire
   }
   let reached=all.map(()=>zero),vacant=one
   for(const i of [...cells.map(j=>idx(p,j)),...mobile]){
     const eligible=fixed(i)?t.live[i]:and(t.live[i],or(eq(t.pos[i],towards(p,0)+1),eq(delta(t.pos[i],t.goal[i]),0)))
     reached[i]=and(vacant,eligible)
     vacant=and(vacant,not(eligible))
   }
   out[p+'entities']=r(0,...t.hp.map(h=>ge(h)))
   // Reuse a single message-passing layer until the binary frontier settles.
   const wires=links.flatMap(row=>row.map(([,on])=>on))
   reached=shared('relay',[...reached,...wires],(...x)=>{
     let edge=all.length
     return all.map(i=>or(x[i],...links[i].map(([j])=>and(x[j],x[edge++]))))
   },all.length-1)
   t.linked=reached
   for(const i of all)out[p+'linked'+i]=reached[i]
   // A map coordinate, a live sensor and a radio path are independent.
   // Only linked observations update shared records. Radio coverage is
   // the union of the transmitters on the connected component.
   const maxSight=range.sight+limits[traits.indexOf('vision')]
   const sight=all.map(i=>out[p+'sight'+i]=gate(r(range.sight,t.vision[i]),t.live[i]))
   const observes=(i,d)=>and(t.live[i],within(d,0,sight[i]))
   const distances=all.map(i=>cells.map(j=>fixed(i)&&dist(i,j)>maxSight?null:separation(t,t,i,j)))
   t.local=all.map(i=>distances[i].map(d=>d===null?zero:observes(i,d)))
   t.visible=cells.map(j=>or(...all.filter(i=>t.local[i][j]!==zero).map(i=>and(t.linked[i],t.local[i][j]))))
   t.inView=cells.map(j=>or(...all.map(i=>t.local[i][j])))
   t.radioReach=cells.map(j=>out[p+'radioReach'+j]=or(...all.filter(i=>distances[i][j]!==null)
     .map(i=>and(t.linked[i],within(distances[i][j],range.radio,t.radio[i])))))
   t.roadSight=lane.map(x=>{
     const sensors=all.filter(i=>!fixed(i)||roadDist(i,x)<=maxSight)
     const d=sensors.map(i=>fixed(i)?r(Math.ceil(roadDist(i,x))):r(0,...positions.map(y=>
       [t.mask[i][y],Math.ceil(distance(route[x],route[y]))])))
     out[p+'roadRadio'+x]=or(...sensors.map((i,j)=>and(t.linked[i],within(d[j],range.radio,t.radio[i]))))
     return or(...sensors.map((i,j)=>observes(i,d[j])))
   })
   const direct=mobile.map(i=>or(...links[i].filter(([j])=>fixed(j)).map(([j,on])=>and(on,t.linked[j]))))
   out[p+'relayed']=r(0,...mobile.map((i,j)=>and(t.linked[i],not(direct[j]))))
   out[p+'contact']=r(0,...mobile.map(i=>t.linked[i]))
 }
 // Both volleys and both moves resolve before deciding whether to pay out.
 // Docked survivors retain damage and launch again next round.
 out.ended=or(...sides.map(p=>not(ge(out[p+'entities']))))
 // Stationed units keep fighting while there is contact, then yield
 // to planning. Allow a volley after arrivals and construction.
 const occupied=or(...next.flatMap((t,p)=>[
   and(or(...mobile.map(i=>t.live[i])),or(...t.intent.map(a=>a.attack))),
   ...mobile.map(i=>{
     const parked=and(eq(delta(t.pos[i],t.goal[i]),0),not(ge(t.delay[i])),not(ge(t.job[i])))
     const docked=and(t.back[i],eq(t.pos[i],towards(p,0)+1))
     return and(t.live[i],not(docked),or(launch,t.intent[i].work,not(t.intent[i].reached),not(parked)))
   })
 ]))
 const finish=and(or(launch,fight),not(occupied),not(out.ended))
 out.clock=and(or(launch,ge('clock')),occupied,not(out.ended))
 out.alternate=pick('alternate',not('alternate'),finish)
 out.round=cap(r(0,'round',finish),9999)
 for(const p of sides){
   const t=next[p],bill=t.bill
   out[p+'queue']=pick(out[p+'queue'],r(0,...mobile.map(i=>ge(t.hp[i]))),finish)
   // Income is computed from surviving structures after the final volley.
   const grant=parity=>r(0,...axes.difficulty.values.map((d,i)=>{
     const selected=eq(out.difficulty,i),sign=p?1:-1
     const amount=40+sign*Math.trunc(d)
     return Number.isInteger(d)?[selected,amount]:r(0,[selected,amount],[and(selected,parity),sign*Math.sign(d)])
   }))
   out[p+'baseRate']=grant(out.alternate)
   // A deposit pays once. Preview current coverage while planning,
   // latch actual extraction during combat and clear it at settlement.
   const miners=all.map(i=>operates(t,i,'mining'))
   const preview=[]
   const harvest=mines.map(j=>{
     const near=or(...around(j,1).map(i=>miners[i]),...mobile.map(i=>
       and(miners[i],or(...positions.filter(x=>roadDist(j,x)<=1).map(x=>t.mask[i][x])))))
     const active=and(out.mining,near)
     const worked=or(p+'worked'+j,active)
     out[p+'worked'+j]=and(worked,ge(out.clock))
     preview.push(out[p+'extract'+j]=or(active,out[p+'worked'+j]))
     return worked
   })
   const production=r(0,...harvest.map(on=>[on,yieldPerMine]))
   const forecast=out[p+'mineRate']=r(0,...preview.map(on=>[on,yieldPerMine]))
   out[p+'lastMine']=pick(p+'lastMine',production,finish)
   const gross=(baseGrant,extra)=>r(-40,baseGrant,out[p+'rate'],extra)
   // During planning this is the all-return estimate. Only finish transfers
   // funds. Fees can consume generation but cannot raid stored energy.
   const due=r(0,...mobile.map(i=>[ge(t.hp[i]),maintenance]))
   const earned=gross(grant('alternate'),production)
   const income=r(0,earned,neg(due))
   out[p+'lastUpkeep']=pick(p+'lastUpkeep',min(earned,due),finish)
   out[p+'gross']=gross(out[p+'baseRate'],forecast)
   out[p+'upkeep']=min(out[p+'gross'],due)
   out[p+'income']=r(0,out[p+'gross'],neg(due))
   out[p+'energy']=min(r(0,p+'energy',neg(bill),t.refund,gate(income,finish)),out[p+'cap'])
   const planning=and(not(out.ended),not(ge(out.clock)))
   for(const i of all){
     const free=fixed(i)?one:not(ge(t.job[i]))
     out[p+'canRefit'+i]=and(free,canRefit(i,t.hp[i],r(0,t.maxHP[i],neg(t.hp[i])),service(t,i),t,planning))
     if(!fixed(i)){
       out[p+'readyBuilder'+i]=and(planning,available(t,i))
       out[p+'canAim'+i]=and(planning,ge(t.hp[i]))
     }
   }
   init[p+'canwait']=1
 }
 out.canTune=and(not(ge(out.clock)),eq(out.slot,0),...sides.map(p=>ge(out[p+'entities'])))
 out.draw=and(...sides.map(p=>not(ge(out[p+'entities']))))
 for(const p of sides){
   const q=1-p,t=next[p],rival=next[q],s=old[p]
   out[p+'won']=and(out.ended,ge(out[p+'entities']))
   t.pilot=out[p+'pilot']
   out[p+'builder']=builder(t,t.pilot)
   const can=legal(p,t,rival,out[p+'energy'],out[p+'rate'],out[p+'cap'],one)
   const prep=and(not(out.ended),not(ge(out.clock)))
   // Budget is independent of the current draft. Never skip a possible
   // purchase just because the player is editing a different unit type.
   if(!p)out.onlyHold=and(prep,not(ge(out[p+'energy'],Math.min(...Object.values(costs).filter(x=>x>0)))))
   for(const a of actions)out[p+'can'+a]=and(prep,can[a])
   for(const i of all){
     const producer=out[p+'producer'+i]=and(prep,operates(t,i,'production'))
     out[p+'canfrom'+i]=and(producer,can.attack)
     if(fixed(i))out[p+'foeWaiting'+i]=gate(rival.waiting[i],t.inView[i])
   }
   const home=core[q]
   const seen=home<0?zero:and(t.visible[home],ge(rival.hp[home]))
   if(home<0)out[p+'enemyEnergy']=out[p+'enemyQueue']=zero
   // Once elimination is settled, publish the actual final board. Do not
   // grant sight to either policy or count the reveal as a delivered report.
   for(const x of lane)out[p+'roadSight'+x]=or(out.ended,t.roadSight[x])
   const mobileAt=mobile.map(i=>or(...lane.map(x=>and(rival.mask[i][x],out[p+'roadSight'+x]))))
   for(const [k,i] of mobile.entries()){
     out[p+'foePos'+i]=gate(rival.pos[i],mobileAt[k])
     out[p+'foeHP'+i]=gate(rival.hp[i],mobileAt[k])
   }
   for(const x of lane){
     out[p+'army'+x]=r(0,...mobile.map(i=>gate(t.hp[i],t.mask[i][x])))
     out[p+'foe'+x]=gate(r(0,...mobile.map(i=>gate(rival.hp[i],rival.mask[i][x]))),out[p+'roadSight'+x])
   }
   // One dated record per carrier. Keep the most recent occupied site,
   // preferring the launch site. Live reports supersede buffered ones.
   const packets=all.map(i=>{
     const active=and(t.live[i],ge(t.memory[i]))
     const valid=and(active,ge(s.cargo[i]),not(ge(r(0,out.time,neg(s.when[i]),[t.memory[i],-64]))))
     const deliver=and(valid,t.linked[i])
     let ready=and(active,not(t.linked[i]),advance)
     const picks=[]
     for(const j of [home,...cells.map(j=>idx(p,j))].filter((j,n)=>j>=0&&(!n||j!==home))){
       if(t.local[i][j]===zero)continue
       const take=and(ready,t.local[i][j],ge(rival.hp[j]),j===home?one:not(and(valid,eq(s.cargo[i],home+1))))
       picks.push([take,j])
       ready=and(ready,not(take))
     }
     const sampled=or(...picks.map(([on])=>on))
     const keep=and(valid,not(t.linked[i]),not(sampled))
     const record=(k,value)=>out[p+k+i]=r(0,gate(s[k][i],keep),value)
     record('cargo',r(0,...picks.map(([on,j])=>[on,j+1])))
     record('when',gate(out.time,sampled))
     record('data',r(0,...picks.map(([on,j])=>gate(rival.hp[j],on))))
     for(const [k,field] of [['bank','energy'],['force','queue']])record(k,home<0?zero:gate(field==='queue'?rival.waiting[home]:out[q+field],and(sampled,t.local[i][home])))
     return {i,deliver}
   })
   const delivered=[]
   for(const j of cells){
     const now=t.visible[j]
     let stamp=s.stamp[j],hp=s.report[j],received=zero
     let energy=p+'enemyEnergy',queue=p+'enemyQueue'
     for(const {i,deliver} of packets){
       if(t.local[i][j]===zero)continue
       const fresh=and(deliver,eq(s.cargo[i],j+1),ge(r(0,s.when[i],neg(stamp))),not(now))
       stamp=pick(stamp,s.when[i],fresh)
       hp=pick(hp,s.data[i],fresh)
       if(j===core[q]){
         energy=pick(energy,s.bank[i],fresh)
         queue=pick(queue,s.force[i],fresh)
       }
       received=or(received,fresh)
     }
     if(j===core[q]){
       out[p+'enemyEnergy']=pick(energy,out[q+'energy'],seen)
       out[p+'enemyQueue']=pick(queue,rival.waiting[core[q]],seen)
     }
     delivered.push(received)
     const reveal=or(now,out.ended)
     out[p+'report'+j]=pick(hp,rival.hp[j],reveal)
     out[p+'stamp'+j]=pick(stamp,out.time,reveal)
     out[p+'known'+j]=or(s.known[j],reveal,received)
     out[p+'visible'+j]=reveal
     const liveView=out[p+'inView'+j]=or(t.inView[j],out.ended)
     out[p+'viewHP'+j]=pick(hp,rival.hp[j],liveView)
   }
   out[p+'delivered']=r(0,...delivered)
   out[p+'inbox']=or(ge(out[p+'delivered']),and(p+'inbox',not(order)))
 }
 // Request space *before* another purchase can be submitted. Capacity is
 // a storage dimension, never an input to legality or action scoring.
 out.expand=and(not(out.ended),not(out.clock),or(...sides.map(p=>ge(out[p+'queue'],fleetSize))))
 // Reset uses a second generic inference pass for initial sensor outputs.
 out.refresh=zero;init.refresh=1
 const outputs=keys.map(k=>{
   if(out[k]===undefined)throw Error('Missing '+k)
   return pick(out[k],r(init[k]??0),'reset')
 })
 const graph={schema:1,kernels,elastic:{when:'expand',size:fleetSize},maintenance,follow:[{when:ids.refresh,action:ids.sense}],inputGroups:sides.map(p=>tokens.flatMap((k,i)=>k.startsWith(p+':')?[i]:[])),keys,tokens,outputs,rows,rowCount,learning:{outputs:[],opponent:[]},
   circuitInputs:circuits.length?inputs:undefined,circuitSwitches:circuits.length?switches:undefined,
   width,sites,mobile,tree,traits,equipment,limits,budget,prices,defaults,starter,core,coreDamage,costs,entries,approaches,range,coverage,radioLinks,actions,siteActions,starts,validation,audit,unlock,axes,mines,yieldPerMine}
 if(inspect)graph.probes=probes
 return graph
}
