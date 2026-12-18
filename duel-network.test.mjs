import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
import {compileDuel} from './duel-network.mjs'
const live=model.duel
assert.equal(compileDuel().hash,live.hash)
// Small fixed coordinates isolate the combat and packet fixtures below.
// The shipped board is tested separately at its full dimensions.
const layout=[model.routes[0][0],[2,1],...[3,4,6,7].flatMap(y=>[2,4,6,8,10,12,14].map(x=>[x,y])),[14,9],model.routes[0].at(-1)]
const g=compileDuel({layout})
{
 const path=model.routes[0],all=new Set(path.map(String)),adjacent=new Set()
 for(const [x,y] of path)for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++){
   if(!all.has(String([u,v])))adjacent.add(String([u,v]))
 }
 assert.deepEqual(new Set(live.sites.map(String)),adjacent)
 assert.equal(live.sites.length,adjacent.size)
 const f=createCell(live)
 const s=f('reset')
 const find=(x,y)=>live.sites.findIndex(([a,b])=>a===x&&b===y)
 for(const [i,[x,y]] of live.sites.entries()){
   const j=live.sites.length-i-1
   assert.deepEqual(live.sites[j],[16-x,10-y])
   assert.equal(live.approaches[0][i]+live.approaches[1][j],live.width-1)
   for(const p of [0,1]){
     const d=Math.hypot(x-(p?15:1),y-(p?8:2))
     assert.equal(s[p+'canbuild'+i],1)
     assert.equal(s[p+'inView'+i],Number(d<=3))
     assert.equal(s[p+'radioReach'+i],Number(d<=2))
   }
 }
 // Exterior corners have no edge neighbor. Both seats must reach
 // the actual turn, then construct from there and remain on station.
 for(const [x,y,u,v] of [[16,1,15,2],[16,6,15,5],[0,4,1,5],[0,9,1,8]]){
   const site=find(x,y),at=path.findIndex(([a,b])=>a===u&&b===v)
   for(const p of [0,1])assert.equal(live.approaches[p][site],at)
 }
 const corner=createCell(live)
 corner('reset')
 const left=find(16,1),right=find(0,9)
 corner(['0:build'+left,'1:build'+right])
 corner(['0:wait','1:wait'])
 const first=live.mobile[0]
 for(let tick=0;tick<100&&corner.state().clock;tick++){
   const prior=corner.state(),after=corner('tick')
   for(const [p,j] of [left,right].entries()){
     if(after[p+'hp'+j])assert.equal(prior[p+'pos'+first],live.approaches[p][j]+1)
   }
 }
 assert.equal(corner.state().round,2)
 for(const [p,j] of [left,right].entries()){
   assert.equal(corner.state()[p+'hp'+j],18)
   assert.equal(corner.state()[p+'pos'+first],live.approaches[p][j]+1)
 }
 const remote=find(8,4),near=find(2,3),i=live.mobile[0]
 assert.equal(s['0roadSight3'],1)
 assert.equal(s['0roadRadio3'],0)
 const plan=f(['0:build'+remote,'1:wait'])
 assert.equal(plan['0job'+i],remote+1)
 assert.equal(plan['0known'+remote],0)
 f('clear0')
 const snap=f.snapshot()
 snap.state[live.keys.indexOf('0radio'+i)]=2
 f.restore(snap)
 const wider=f('sense')
 assert.equal(wider['0roadRadio4'],1)
 assert.equal(wider['0roadSight4'],0)
 assert.equal(wider['0inView'+near],1)
 f(['0:build'+near,'1:wait'])
 f(['0:wait','1:wait'])
 finish(f)
 assert.equal(f.state()['0hp'+near],18)
}
const opening=(seed=0)=>{
 const f=createCell(g)
 f('reset')
 f(g.starts[seed])
 // Fund multi-purchase fixtures independently of the opening grant.
 patch(f,{'0energy':100,'1energy':100})
 return f
}
// Isolate the legacy combat scenarios with stationary firing positions.
const start=seed=>{
 const f=opening(seed)
 for(const p of [0,1]){
   const i=g.core[p],a={[p+'hp'+i]:18,[p+'maxHP'+i]:18,[p+'queue']:0}
   for(const k of [...g.traits,'hp','maxHP','pos','goal'])a[p+k+32]=0
   g.traits.forEach((k,n)=>a[p+k+i]=k==='drive'?0:k==='gun'?3:g.starter[n])
   patch(f,a)
 }
 return f
}
const pair=(f,a='wait',b='wait')=>f(['0:'+a,'1:'+b])
function patch(f,changes){
 const snap=f.snapshot()
 for(const [k,n] of Object.entries(changes)){
   const m=k.match(/^(.)hp(\d+)$/)
   if(m&&n&&+m[2]>=g.sites.length)changes[m[1]+'maxHP'+m[2]]??=n
   if(m&&n&&+m[2]<g.sites.length&&!g.core.includes(+m[2]))changes[m[1]+'maxHP'+m[2]]??=18
 }
 for(const [key,n] of Object.entries(changes)){
   const i=f.graph.keys.indexOf(key)
   assert(i>=0,key)
   snap.state[i]=n
 }
 f.restore(snap)
 return f('sense')
}
{
 const f=createCell(g)
 const s=f('reset')
 assert.deepEqual([s['0energy'],s['1energy']],[24,24])
 for(const p of [0,1])assert.deepEqual(g.traits.map(k=>s[p+k+32]),g.starter)
}
{
 for(const opening of ['attack','build2']){
   const f=createCell(g)
   assert.equal(f('reset').onlyHold,0)
   const bought=pair(f,opening)
   assert.deepEqual([bought.onlyHold,bought['0energy']],[1,8])
   assert.equal(f('standard').onlyHold,1)
   pair(f)
   assert.equal(f.state().onlyHold,0)
 }
 const f=start()
 f('mobileBase')
 assert.equal(patch(f,{'0energy':16}).onlyHold,0)
 assert.equal(patch(f,{'0energy':15}).onlyHold,1)
}
{
 // Spend the maximum stored energy, assigning units independently.
 const f=start()
 patch(f,{'0energy':200,'0cap':200,'0hp9':18,'0hp16':18,'0hp2':18,'0production9':1})
 const seed=f.state()
 assert.equal(pair(f,'from31')['0energy'],200)
 assert.equal(f.state().time,seed.time)
 for(let i=0;i<12;i++){
   const pad=i%2?9:0,s=pair(f,'from'+pad)
   assert.equal(s.clock,0)
   assert.equal(s.round,1)
   assert.equal(s['0source'+f.graph.mobile[i]],pad+1)
   assert.equal(s['0energy'],200-(i+1)*16)
 }
 assert.equal(f.state()['0waiting9'],6)
 assert.equal(f.state()['0waiting0'],6)
 assert.equal(f.state()['0canattack'],0)
 const s=pair(f)
 assert.equal(s.clock,1)
 for(const [i,j] of f.graph.mobile.slice(0,12).entries()){
   assert.equal(s['0pos'+j],g.entries[0][i%2?9:0]+1)
   assert.equal(s['0delay'+j],Math.floor(i/2))
   assert.equal(s['0source'+j],0)
 }
 for(const i of g.sites.keys())assert.equal(g.entries[1][31-i],g.width-1-g.entries[0][i])
}
{
 const f=start()
 patch(f,{'1hp2':18,'1hp29':18,'1production2':1,'1production29':1,'1hp9':18,'1hp16':18,'1hp23':18,'1hp24':18,'1hp25':18,'1hp26':18,'1hp27':18,'1hp28':18})
 pair(f,'wait','from2')
 const s=pair(f,'wait','from29')
 assert.equal(s['0foeWaiting2'],1)
 assert.equal(s['0foeWaiting29'],0)
 assert.equal(s['0enemyQueue'],0)
 assert.equal(s['1energy'],68)
 assert.equal(s['0energy'],100)
}
{
 const f=start()
 pair(f,'battery')
 const s=pair(f,'generator')
 assert.deepEqual([s['0cap'],s['0rate'],s['0energy'],s.round],[200,50,20,1])
 assert.equal(pair(f)['0energy'],70)
}
function finish(f){
 for(let n=0;f.state().clock&&!f.state().ended;n++){
   assert(n<1000,'combat failed to settle')
   f('tick')
 }
}
{
 // Place, interrupt, cancel and reissue from a parked mobile factory.
 const f=opening()
 const plan=pair(f,'build4','build27')
 assert.deepEqual([plan['0hp4'],plan['0job32'],plan['0pending4'],plan['0energy']],[0,5,1,84])
 assert.equal(f('clear0')['0energy'],100)
 assert.equal(f('clear0')['0energy'],100)
 pair(f,'build4')
 pair(f)
 const moving=f('tick')
 assert.deepEqual([moving['0pos32'],moving['0hp4']],[2,0])
 const saved=f.snapshot()
 finish(f)
 const held=f.state(),at=g.approaches[0][4]+1
 assert.deepEqual([held['0pos32'],held['0hp4'],held['0job32'],held['0linked32'],held['0canfrom32']],[at,18,0,1,1])
 assert.equal(held['1pos32'],g.width+1-at)
 pair(f)
 finish(f)
 assert.equal(f.state()['0pos32'],at)
 pair(f,'from32')
 pair(f,'build2')
 f('aim0_0')
 const launch=pair(f)
 assert.equal(launch['0pos33'],at)
 assert.equal(launch['0pos32'],at)
 assert.equal(f('tick')['0pos32'],at-1)
 finish(f)
 assert.deepEqual([f.state()['0hp2'],f.state()['0pos32']],[18,1])
 f.restore(saved)
 patch(f,{'0pos32':at,'0hp32':1,'1hp3':18,'1gun3':4})
 const killed=f('tick')
 assert.deepEqual([killed['0hp32'],killed['0hp4'],killed['0failed'],killed['0pending4']],[0,0,1,0])
}
{
 // A built tower and the starting factory at distinct road points.
 // Selection, edits and further purchases must not reassign either queue.
 const f=opening()
 pair(f,'build2','build29')
 f('aim0_0')
 f('aim1_'+(g.width-1))
 pair(f)
 finish(f)
 for(const p of [0,1]){
   const j=p?29:2
   assert.equal(f.state()[p+'pos32'],p?g.width:1)
   assert.equal(f.state()[p+'canfrom'+j],1)
 }
 pair(f,'from2','from29')
 f('pilot0_32')
 f('mobileBase')
 pair(f,'from32','from32')
 const s=f.state()
 const launched=pair(f)
 for(const p of [0,1]){
   const j=p?29:2
   assert.deepEqual([s[p+'source33'],s[p+'source34'],s[p+'waiting'+j],s[p+'waiting32']],[j+1,33,1,1])
   assert.deepEqual([launched[p+'pos33'],launched[p+'pos34']],[g.entries[p][j]+1,p?g.width:1])
 }
}
{
 // Explicit selection, an optional next leg, and firing on station.
 const f=opening()
 patch(f,{'0hp33':18,'0drive33':1,'0construction33':1,'0pos33':2,'0gun33':4})
 f('pilot0_33')
 const sent=pair(f,'build3')
 assert.deepEqual([sent['0job32'],sent['0job33']],[0,4])
 f('aim0_7')
 pair(f)
 finish(f)
 assert.deepEqual([f.state()['0pos33'],f.state()['0hp3']],[8,18])
 patch(f,{'1hp5':5})
 pair(f)
 finish(f)
 assert.equal(f.state()['1hp5'],0)
 assert.equal(f.state()['0pos33'],8)
 f('aim0_3')
 pair(f)
 finish(f)
 assert.equal(f.state()['0pos33'],4)
}

{
 const f=start(),s=f.state()
 assert.equal(s['0visible9'],1) // sqrt(5), within sight but beyond build radius
 assert.equal(s['0visible3'],0) // sqrt(10)
 assert.equal(s['0canbuild2'],0)
 assert.equal(s['0canbuild9'],0)
 assert.throws(()=>f('0:attack'))
 assert.throws(()=>f(['0:wait','0:attack']))
 assert.equal(pair(f,'build9','generator')['1energy'],100)
 assert.equal(f.state().slot,0)
 f('towerBase')
 f('lessgun')
 f('lessmining')
 f('morevision')
 f('morevision')
 assert.equal(f('refit0_0')['0visible3'],1)
 assert.equal(f.state()['0sight0'],5)
 assert.equal(f.state()['0visible4'],0)
 assert.equal(pair(f,'generator')['0rate'],50)
 assert.equal(f.state()['0canbattery'],1)
 pair(f)
 assert.equal(f.state().clock,0)
 assert.equal(f.state().round,2)
 assert.equal(f.state()['0energy'],100)
 assert.equal(pair(f,'battery')['0cap'],200)
}
{
 // A race is decided on arrival, after the volley.
 const f=opening()
 const plan=pair(f,'build12','build12')
 assert.equal(plan.clash,0)
 assert.equal(plan['0energy'],84)
 pair(f)
 patch(f,{'0pos32':g.approaches[0][12]+1,'1pos32':g.approaches[1][12]+1})
 const clash=f('tick')
 assert.equal(clash.clash,1)
 assert.equal(clash['0energy'],100)
 assert.equal(clash['1energy'],100)
 assert.equal(clash['0hp12']+clash['1hp12'],0)
 const h=start()
 patch(h,Object.fromEntries([2,3,4,5,6,7,14,21].map(i=>['0hp'+i,18])))
 assert.equal(h.state()['0visible31'],0)
 patch(h,{'0vision21':2,'0radio14':1})
 const v=pair(h,'wait','attack')
 assert.equal(v['0visible31'],1)
 assert.equal(v['0enemyQueue'],1)
 assert.equal(v['0enemyEnergy'],84)
 assert.equal(pair(h,'wait','generator')['0enemyEnergy'],34)
}
{
 // B4 to B6 links through the middle road. Destroying B3 cuts both.
 const f=start()
 patch(f,{'0hp2':18,'0hp9':18,'0hp16':18,'0gun2':3,'0gun9':3})
 assert.equal(f.state()['0linked16'],1)
 const x=model.routes[0].findIndex(([x,y])=>x===2&&y===2)
 patch(f,{'0energy':40,'0gun0':1,'0hp2':5,'0radio9':0,'0radio0':0,'1logic32':1,'1hp32':5,'1pos32':x+1,'1gun32':5,'1drive32':2,clock:1})
 const s=f('tick')
 assert.equal(s['0hp2'],0)
 assert.equal(s['0incoming32'],3)
 assert.equal(s['1shot32'],3) // Local combat stays visible without radio.
 assert.equal(s['0linked16'],0)
 assert.equal(s['0canbuild17'],0)
 assert.equal(s['0canrepair16'],0)
 const v=patch(f,{'0hp2':18})
 assert.equal(v['0linked16'],1)
 assert.equal(v['0canbuild17'],0)
}
{
 // Compare isolated towers and mobile units from the exact same point.
 // The enemy home site lies on the road, so move its owner elsewhere.
 assert(!g.tokens.some(k=>/lens|scan/i.test(k)))
 for(const p of [0,1]){
   const q=1-p,site=g.core[q],pos=p?1:model.routes[0].length
   for(const level of [0,1,2]){
     const screens=[]
     for(const mobile of [false,true]){
       const f=start(),i=mobile?32:site
       const s=patch(f,{[q+'hp'+site]:0,[q+'hp12']:18,[p+'hp'+i]:18,[p+'maxHP'+i]:18,[p+'vision'+i]:level,
         [p+'pos32']:mobile?pos:0,[p+'drive32']:mobile?1:0,clock:1})
       assert.equal(s[p+'linked'+i],0)
       assert.equal(s[p+'sight'+i],3+level)
       assert.equal(s[p+'inView'+site],1)
       assert.equal(s[p+'visible'+site],0)
       assert.equal(s[p+'known'+site],0)
       screens.push([...g.sites.map((_,j)=>s[p+'inView'+j]),...model.routes[0].map((_,j)=>s[p+'roadSight'+j])])
     }
     assert.deepEqual(...screens)
   }
 }
 for(const preset of ['towerBase','mobileBase']){
   const f=start()
   f(preset)
   f('lessgun'); const base=f('lessgun')
   const plus=f('morevision')
   assert.equal(base.draftSight,3)
   assert.equal(plus.draftSight,4)
   assert.equal(base.free-plus.free,3)
   assert.equal(f('morevision').draftSight,5)
   assert.equal(f('morevision').draftSight,5)
 }
}
{
 // Walk across a bend without radio or memory. Live view supersedes,
 // but does not overwrite, even an older report of an occupied site.
 for(const p of [0,1]){
   const f=start(),q=1-p
   const path=model.routes[0],at=(a,b)=>path.findIndex(([x,y])=>x===a&&y===b)+1
   const j=g.sites.findIndex(([x,y])=>x===8&&y===4)
   const fields={clock:1,[p+'hp32']:14,[p+'pos32']:at(8,2),[q+'hp32']:9,[q+'pos32']:at(8,5),
     [q+'hp'+j]:11,[p+'report'+j]:7,[p+'known'+j]:1}
   const s=patch(f,fields)
   assert.equal(s[p+'linked32'],0)
   assert.equal(s[p+'sight32'],3)
   assert.equal(s[p+'foeHP32'],9)
   assert.equal(s[p+'viewHP'+j],11)
   assert.equal(s[p+'report'+j],7)
   assert.equal(s[p+'stamp'+j],0)
   const outside=patch(f,{[p+'pos32']:at(5,2)})
   assert.equal(outside[p+'foeHP32'],0)
   assert.equal(outside[p+'foeDestroyed32'],0)
   assert.equal(outside[p+'inView'+j],0)
   assert.equal(outside[p+'viewHP'+j],7)
   const improved=patch(f,{[p+'vision32']:2})
   assert.equal(improved[p+'foeHP32'],9)
   assert.equal(improved[p+'viewHP'+j],11)
   assert.equal(improved[p+'report'+j],7)
   assert.equal(patch(f,{[p+'pos32']:0})[p+'sight32'],0)
 }
}
{
 // A disconnected unit sees the rival core, remembers it and returns.
 const f=start()
 const unit={'0hp32':14,'0pos32':45,'0memory32':1,'0logic32':2,'0vision32':2,'0drive32':2,clock:1}
 patch(f,unit)
 const capture=f('tick')
 assert.equal(capture['0cargo32'],32)
 assert.equal(capture['0viewHP31'],18)
 assert.equal(capture['0visible31'],0)
 assert.equal(capture['0report31'],0)
 assert.equal(capture['0enemyEnergy'],0)
 const snap=f.snapshot()
 const turn=f('tick')
 assert.equal(turn['0back32'],1)
 assert.equal(turn['0pos32'],45)
 f.restore(snap)
 assert.deepEqual(f('tick'),turn)
 // Change the unseen world and reconnect on the far side of a bend.
 patch(f,{'1hp31':11,'1energy':12,'0hp2':18,'0hp9':18,'0pos32':32})
 const delivered=f.state()
 assert.equal(delivered['0contact'],1)
 assert.equal(delivered['0report31'],18)
 assert.equal(delivered['0cargo32'],0)
 assert.equal(delivered['0enemyEnergy'],100)
 assert.equal(delivered['0inbox'],1)
 // Destruction on the way back destroys the record before publication.
 f.restore(snap)
 patch(f,{'0hp32':1,'0pos32':48})
 const dead=f('tick')
 assert.equal(dead['0hp32'],0)
 assert.equal(dead['0lostIntel'],1)
 assert.equal(dead['0sight32'],0)
 assert.equal(dead['0inView31'],0)
 assert.equal(dead['0viewHP31'],0)
 assert.equal(dead['0cargo32'],0)
 assert.equal(dead['0report31'],0)
 f.restore(snap)
 assert.equal(patch(f,{time:100})['0cargo32'],0)
}
{
 // Two mobile links are both required for the remote report.
 const f=start()
 patch(f,{'0radio0':0,'0pos32':3,'0hp32':5,'0pos33':5,'0hp33':5,'0pos34':7,'0hp34':5,
    '0memory34':1,'0cargo34':32,'0when34':1,'0data34':51})
 assert.equal(f.state()['0report31'],51)
 assert.equal(f.state()['0relayed'],2)
 assert.equal(patch(f,{'0hp33':0})['0linked34'],0)
}
{
 // A single custom design moves between pad and road by reallocating points.
 const f=opening()
 assert.equal(f('morearmor').draftarmor,3)
 assert.equal(f('lessdrive')['0canattack'],0)
 assert.equal(f('morememory').free,2)
 const tower=pair(f,'build2')
 assert.equal(tower['0planmemory2'],1)
 assert.equal(tower['0plandrive2'],0)
 f('lessarmor');f('moredrive')
 const next=pair(f,'attack')
 assert.equal(next['0drive33'],1)
 assert.equal(next['0memory33'],1)
 assert.equal(next['0maxHP33'],14)
 assert.equal(next['0maxHP2'],0)
 assert.equal(next['0energy'],68)
 assert.equal(next['0canbuild1'],0)
 assert.equal(f('standard')['0canbuild1'],0)
 pair(f)
 finish(f)
 assert.equal(f.state()['0memory2'],1)
 assert.equal(f.state()['0maxHP2'],18)
}
{
 // Different hidden rival actions leave the chooser's next order unchanged.
 for(let i=0;i<8;i++){
   const a=opening(i),b=opening(i)
   pair(a,'auto','build29');pair(b,'auto','generator')
   for(let j=0;j<3;j++){
     const x=pair(a,'auto'),y=pair(b,'auto')
     for(const key of g.keys.filter(k=>k.startsWith('0')&&!/^0(packet|stored)/.test(k)))assert.equal(x[key],y[key],key)
   }
 }
}
{
 const f=start()
 patch(f,{'0hp0':5,'1hp31':5,'0pos32':48,'1pos32':2,'0hp32':14,'1hp32':14,'0gun32':5,'1gun32':5,clock:2})
 const still=f('tick')
 assert.equal(still.clock,1)
 assert.equal(still.ended,0)
 assert.deepEqual([still['0hp0'],still['1hp31'],still['0entities'],still['1entities']],[0,0,1,1])
 assert.deepEqual([still['0foeDestroyed31'],still['1foeDestroyed0']],[1,1])
 // The last mobile units kill one another.
 patch(f,{'0pos32':24,'1pos32':25,'0hp32':3,'1hp32':3,'0delay32':0,'1delay32':0})
 const end=f('tick')
 assert.equal(end.clock,0)
 assert.equal(end.round,1)
 assert.equal(end.draw,1)
 for(const p of [0,1]){
   assert.equal(end[p+'foeDestroyed32'],1)
   assert.equal(end[p+'shot32'],33)
   assert.equal(end[p+'incoming32'],33)
 }
 assert.equal(end.ended,1)
 assert.equal(end['0won']+end['1won'],0)
 assert.equal(end['0canattack'],0)
}
{
 // The next tick moves a living runner out of sensor range.
 const f=start()
 patch(f,{'0hp32':10,'0drive32':2,'0pos32':4,'0gun0':0,clock:1})
 assert.equal(f.state()['1foePos32'],0)
 patch(f,{'1hp0':0,'1hp31':0,'1hp1':18,'0hp0':0,'0pos32':4})
 assert.equal(f.state()['1foePos32'],4)
 const gone=f('tick')
 assert.equal(gone['0hp32'],10)
 assert.equal(gone['1foePos32'],0)
 assert.equal(gone['1foeDestroyed32'],0)
}
{
 // Reproduce a stale enemy tower report while a disconnected attacker
 // lands the last shot. Only the completed match reveals the whole board.
 for(const p of [0,1]){
   const q=1-p,f=start(),home=g.core[q],stale=p?2:29
   const before=patch(f,{[q+'hp'+home]:3,[p+'report'+stale]:14,[p+'known'+stale]:1,
     [p+'hp32']:14,[p+'pos32']:p?2:48,[p+'gun32']:5,clock:1})
   assert.equal(before[p+'report'+stale],14)
   assert.equal(before[p+'visible'+stale],0)
   assert.equal(before[q+'report'+g.core[p]],0)
   const end=f('tick')
   assert.deepEqual([end.ended,end[p+'won'],end[p+'entities'],end[q+'entities']],[1,1,2,0])
   assert.equal(end[p+'report'+stale],0)
   assert.equal(end[q+'foePos32'],end[p+'pos32'])
   assert.equal(end[q+'foeHP32'],end[p+'hp32'])
   assert.equal(end[q+'enemyEnergy'],0)
   for(const side of [0,1])for(const j of g.sites.keys()){
     assert.equal(end[side+'report'+j],end[(1-side)+'hp'+j])
     assert.equal(end[side+'visible'+j],1)
   }
 }
}
{
 // Mirrored seeds must mirror the whole combat history, including fog.
 const mirror=i=>g.sites.length-1-i
 for(let i=0;i<8;i++){
   const a=start(i+8*((i+1)%8)),b=start(i*8+(i+1)%8)
   for(let j=0;j<100;j++){
     const x=a.state(),y=b.state()
     for(const k of ['energy','coreHP','won','queue','contact','rate','cap'])assert.equal(x['0'+k],y['1'+k],k)
     for(const k of ['hp','report','visible','linked','stamp'])for(let t=0;t<g.sites.length;t++)
       assert.equal(x['0'+k+t],y['1'+k+mirror(t)],k)
     if(x.ended)break
     for(const f of [a,b])x.clock?f('tick'):pair(f,'auto','auto')
   }
 }
}
{
 const f=opening()
 const first=f('difficulty-4.5')
 assert.deepEqual([first['0baseRate'],first['1baseRate'],first.canTune],[44,36,1])
 const s=pair(f,'build2','build29')
 assert.equal(s.canTune,0)
 for(const token of ['difficulty7','complexity0','intelligence0'])assert.deepEqual(f(token),s)
 pair(f)
 finish(f)
 const next=f.state()
 assert.deepEqual([next.canTune,next['0energy'],next['1energy'],next['0mineRate'],next['1mineRate']],[1,120,120,6,6])
 assert.deepEqual([next['0baseRate'],next['1baseRate']],[45,35])
 const basic=f('complexity0')
 assert.deepEqual([basic['0mineRate'],basic['1mineRate'],basic['0hp2'],basic['0income']],[0,0,18,43])
 for(const p of [0,1])for(const a of ['generator','battery'])assert.equal(basic[p+'can'+a],0)
 const rookie=f('intelligence0')
 for(const k of Object.keys(basic))if(k!=='intelligence')assert.equal(rookie[k],basic[k],k)
 assert.equal(f('complexity'+g.axes.complexity.presets.Mining)['1mineRate'],6)
 const change=f('difficulty7')
 assert.deepEqual([change['0energy'],change['1energy'],change['0income'],change['1income']],[120,120,37,51])
}
{
 const f=start()
 assert.equal(patch(f,{'0hp12':18,'0mining12':1})['0mineRate'],0)
 assert.equal(patch(f,{'0hp2':18,'0hp3':18,'0hp4':18,'0hp5':18,'0mining2':1})['0mineRate'],12)
 assert.equal(patch(f,{'0hp3':0})['0mineRate'],6)
 assert.equal(patch(f,{'0hp2':0})['0mineRate'],0)
}
{
 const path=model.routes[0]
 for(const [i,[x,y]] of g.sites.entries()){
   const expected=coords=>coords.map(([u,v])=>(x-u)**2+(y-v)**2)
   assert.deepEqual(g.coverage[i],expected(path).flatMap((d,j)=>d<=9?[j]:[]))
   assert.deepEqual(g.radioLinks[i],expected(g.sites).flatMap((d,j)=>d<=4?[j]:[]))
 }
 // H4 can shoot the top and middle roads, including the circular edge.
 for(const pos of [7,24]){
   const f=start()
   patch(f,{'0hp2':18,'0hp3':18,'0hp4':18,'0hp5':18,'0hp12':18,'1pos32':pos+1,'1hp32':14,'0gun12':2,clock:1})
   const s=f('tick')
   assert.equal(s['0shot12'],33)
   assert.equal(s['0roadSight'+pos],1)
 }
}
{
 const f=start()
 pair(f,'attack');pair(f)
 for(let i=0;i<12;i++)f('tick')
 assert.equal(f.state().clock,1)
 assert.equal(f.state().canTune,0)
 assert.equal(f.state()['0energy'],84)
 finish(f)
 assert.equal(f.state().round,2)
 assert.equal(f.state().canTune,1)
 assert.equal(f('tick')['0energy'],120)
}
{
 const f=start()
 const root=patch(f,{'0hp0':0,'0hp12':18,'0construction12':1})
 assert.equal(root['0linked12'],1)
 assert.equal(root['0canbuild13'],0)
 const lost=patch(f,{'0hp12':0})
 assert.equal(lost['1won'],1)
}
{
 const f=start()
 patch(f,{'0hp0':0,'0hp34':7,'0drive34':1,'0production34':1,'0construction34':1,'0back34':1,'0pos34':2,clock:1})
 const home=f('tick')
 assert.deepEqual([home.ended,home.round,home['0queue'],home['0hp34'],home['0canbuild0']],[0,2,1,7,1])
 pair(f,'build0')
 pair(f,'attack')
 pair(f)
 assert.deepEqual([f.state()['0hp34'],f.state()['0hp32'],f.state()['0back34']],[7,18,0])
}
for(const [preset,odd,even] of [['Easy',46,47],['Normal',40,40],['Hard',34,33],['Extreme',30,29]]){
 const f=start()
 f('difficulty'+g.axes.difficulty.presets[preset])
 for(const grant of [odd,even,odd]){
   const s=f.state()
   assert.deepEqual([s['0baseRate'],s['1baseRate']],[grant,80-grant],preset)
   pair(f)
 }
}
{
 // Two shooters and an unarmed radio processor. Neither shooter has neurons.
 const shoot=(logic,radio,linked=true)=>{
   const f=start()
   const j=linked?1:12
   patch(f,{'0logic0':0,'0hp2':18,'0gun2':3,['0hp'+j]:12,['0logic'+j]:logic,['0radio'+j]:radio,
     '1hp32':3,'1hp33':10,'1pos32':1,'1pos33':2,clock:1})
   return f('tick')
 }
 assert.equal(shoot(1,1)['1hp33'],10)
 assert.equal(shoot(2,0)['1hp33'],10)
 assert.equal(shoot(2,1,false)['1hp33'],10)
 const coordinated=shoot(2,1)
 assert.equal(coordinated['1hp33'],7)
 assert.equal(coordinated['0coordinated'],1)
}
{
 const variants=new Set()
 for(let seed=0;seed<16;seed++){
   const f=start(seed)
   for(const base of ['mobileBase','towerBase']){
     const start=f(base)
     const tree=s=>g.tree.map(n=>g.traits.map(k=>s['node'+n.id+k]))
     const nodes=tree(start)
     variants.add(JSON.stringify(nodes))
     for(const {id,parent} of g.tree){
       const v=nodes[id]
       assert(v.every((x,j)=>x>=0&&x<=g.limits[j]))
       assert(v.reduce((n,x,j)=>n+x*g.prices[j],0)<=g.budget)
       assert.equal(!!v[1],base==='mobileBase')
       if(id){
         assert.notDeepEqual(v,nodes[parent])
         if(id%2===0)assert.notDeepEqual(v,nodes[id-1])
       }
       const t=f('node'+id)
       assert.deepEqual(tree(t),nodes)
       assert.deepEqual(g.traits.map(k=>t['draft'+k]),v)
       for(const k of ['time','slot','0energy','0seed','1seed'])assert.equal(t[k],start[k])
     }
     assert.deepEqual(tree(f('node0')),nodes)
     assert.equal(f.state().free,start.free)
   }
 }
 assert(variants.size>4)
}
{
 const f=start()
 patch(f,{'0hp0':12})
 f('towerBase')
 f('lessarmor')
 f('lessmining')
 f('moregun')
 f('moregun')
 assert.equal(f.state()['0canRefit0'],1)
 const changed=f('refit0_0')
 assert.equal(changed['0hp0'],8)
 assert.equal(changed['0gun0'],5)
 assert.equal(changed['0energy'],100)
 f('towerBase')
 assert.equal(f('refit0_0')['0hp0'],12)
 f('mobileBase')
 assert.equal(f('refit0_0')['0drive0'],0)
 f('towerBase')
 for(let i=0;i<3;i++)f('lessarmor')
 assert.equal(f('refit0_0')['0hp0'],12)
}
{
 // No funding changes after this fixture. The first twelve scouts really
 // travel the whole road and return. Their payout funds number thirteen.
 const f=start()
 patch(f,{'0cap':200,'0energy':200,'1gun31':0})
 for(const token of ['lessgun','lessgun','lessgun','moredrive'])f(token)
 const initial=f.snapshot()
 for(let i=0;i<12;i++)pair(f,'from0')
 const expanded=f.snapshot()
 assert(expanded.size>12)
 assert.equal(f.state()['0queue'],12)
 assert.equal(f.state()['0upkeep'],24)
 assert.deepEqual(f.graph.kernels.filter(k=>k.name!=='relay'),g.kernels.filter(k=>k.name!=='relay'))
 const copy=createCell(g)
 assert.deepEqual(copy.restore(expanded),f.state())
 assert.deepEqual(pair(f),pair(copy))
 finish(f)
 let s=f.state()
 assert.deepEqual([s['0lastUpkeep'],s['0queue'],s['0energy'],s.round],[24,12,24,2])
 assert.equal(f('lessarmor')['0energy'],24)
 s=pair(f,'from0')
 assert.deepEqual([s['0queue'],s['0energy'],s['0upkeep'],s['0income']],[13,8,26,14])
 assert.equal(s['0hp44'],14)
 for(let i=32;i<44;i++)assert.equal(s['0hp'+i],18)
 const saved=f.snapshot()
 assert.deepEqual(copy.restore(saved),s)
 assert.deepEqual(pair(f),pair(copy))
 finish(f)
 assert.deepEqual([f.state()['0lastUpkeep'],f.state()['0energy'],f.state()['0queue']],[26,22,13])
 // Changed output size and scratch reuse cannot contaminate a snapshot.
 f.restore(initial)
 assert.deepEqual(f.snapshot(),initial)
 assert.equal(copy.state()['0queue'],0)
}
{
 // Partial defeat reduces the charge. A terminal volley never pays out.
 const f=start()
 patch(f,{clock:1,'0energy':15,'0hp32':3,'0pos32':48,'0hp33':8,'0pos33':2,'0back33':1})
 const s=f('tick')
 assert.deepEqual([s['0hp32'],s['0hp33'],s['0energy'],s['0lastUpkeep']],[0,8,53,2])
 const lost=patch(f,{clock:1,'0hp0':0,'0hp33':3,'0pos33':48,'0back33':0})
 const end=f('tick')
 assert.equal(end.ended,1)
 assert.equal(end['0energy'],lost['0energy'])
}
{
 // A cut to generation cannot spend reserves, generate debt or kill a unit.
 const f=createCell(compileDuel({maintenance:12,layout}))
 f('reset')
 f('difficulty30')
 patch(f,{clock:1,'0energy':17,'0hp32':8,'0pos32':2,'0back32':1})
 const s=f('tick')
 assert.deepEqual([s['0queue'],s['0income'],s['0energy'],s['0lastUpkeep']],[1,0,17,10])
}
{
 // No part means no permission, even with energy, proximity and a link.
 for(const p of [0,1]){
   const f=start(),q=1-p,home=g.core[p],near=p?29:2
   const buy=a=>p?pair(f,'wait',a):pair(f,a)
   const s=patch(f,{[p+'production'+home]:0,[p+'construction'+home]:0})
   assert.equal(s[p+'canbuild'+near],0)
   assert.equal(s[p+'canfrom'+home],0)
   assert.equal(buy('from'+home)[p+'energy'],100)
   const dock=patch(f,{[p+'hp32']:7,[p+'maxHP32']:18,[p+'drive32']:1,[p+'armor32']:3,
     [p+'back32']:1,[p+'pos32']:p?g.width:1,[p+'production32']:1,[p+'construction32']:1,[p+'queue']:1})
   assert.equal(dock[p+'canbuild'+near],1)
   assert.equal(dock[p+'canfrom32'],1)
   assert.equal(dock[p+'canrepair32'],1)
   const repaired=buy('repair32')
   assert.equal(repaired[p+'hp32'],18)
   assert.equal(repaired[p+'energy'],80)
   assert.equal(repaired[p+'canrepair32'],0)
   const queued=buy('from32')
   assert.equal(queued[p+'source33'],33)
   assert.equal(queued[p+'waiting32'],1)
   f('mobileBase');f('lessgun');f('moreproduction')
   assert.equal(f.state()[p+'canRefit33'],1)
   const fitted=f('refit'+p+'_33')
   assert.equal(fitted[p+'production33'],1)
   assert.equal(fitted[p+'canfrom33'],0)
   assert.equal(fitted[p+'energy'],64)
   assert.equal(fitted[p+'source33'],33)
   patch(f,{[p+'hp32']:10,[p+'maxHP32']:18})
   const changed=f('refit'+p+'_32')
   assert.equal(changed[p+'hp32'],10)
   assert.equal(changed[p+'construction32'],0)
   assert.equal(changed[p+'canbuild'+near],0)
   f('towerBase')
   assert.equal(f('refit'+p+'_32')[p+'drive32'],1)
   const battle=pair(f)
   assert.equal(battle[p+'pos33'],p?g.width:1)
   assert.equal(battle[p+'canrepair32'],0)
   assert.equal(battle[p+'canRefit32'],0)
   assert.equal(battle[q+'energy'],100)
 }
}
{
 // A mobile miner works B3 from B2. Overlap, waiting and repeated passes
 // cannot duplicate a claim. It settles even after contact is lost.
 const f=start()
 const blank=patch(f,{'0hp2':18,'0hp32':10,'0drive32':2,'0pos32':2,clock:1,'0energy':0})
 assert.equal(blank['0mineRate'],0)
 const live=patch(f,{'0mining32':1})
 assert.equal(live['0worked2'],1)
 assert.equal(live['0mineRate'],6)
 assert.equal(patch(f,{'0mining2':1})['0mineRate'],6)
 const snap=f.snapshot()
 for(const k of ['0hp2','0hp32'])snap.state[g.keys.indexOf(k)]=0
 f.restore(snap)
 const end=f('tick')
 assert.equal(end['0lastMine'],6)
 assert.equal(end['0energy'],46)
 assert.equal(end['0worked2'],0)
 assert.equal(f('sense')['0mineRate'],0)
 assert.equal(pair(f)['0energy'],86)
}
console.log('Shared kernels, expansion, upkeep, Duel sight, legal orders, delayed reports, economy, simultaneous damage, replay and side swaps passed')
