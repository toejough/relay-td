import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'
import {compileDuel} from './duel-network.mjs'
const g=model.duel
assert.equal(compileDuel().hash,g.hash)
const start=(seed=0)=>{
 const f=createCell(g)
 f('reset')
 f(g.starts[seed])
 return f
}
const pair=(f,a='wait',b='wait')=>f(['0:'+a,'1:'+b])
function patch(f,changes){
 const snap=f.snapshot()
 for(const [key,n] of Object.entries(changes)){
   const i=g.keys.indexOf(key)
   assert(i>=0,key)
   snap.state[i]=n
 }
 f.restore(snap)
 return f('sense')
}
const finish=f=>{while(f.state().clock&&!f.state().ended)f('tick')}
{
 const f=start(),s=f.state()
 assert.equal(s['0visible14'],1)
 assert.equal(s['0visible15'],0)
 assert.equal(s['0canbuild13'],1)
 assert.equal(s['0canbuild14'],0)
 assert.equal(s['0canbuild2'],0)
 assert.throws(()=>f('0:attack'))
 assert.throws(()=>f(['0:wait','0:attack']))
 assert.equal(pair(f,'build14','generator')['1energy'],100)
 assert.equal(f.state().slot,0)
 assert.equal(pair(f,'scan11')['0visible16'],1)
 assert.equal(f.state()['0visible17'],0)
 assert.equal(pair(f,'generator')['0rate'],50)
 assert.equal(f.state()['0canbattery'],0)
 pair(f);pair(f);pair(f)
 assert.equal(f.state().clock,0)
 assert.equal(f.state().round,2)
 finish(f)
 assert.equal(f.state()['0energy'],80)
 assert.equal(f.state()['1energy'],120)
 assert.equal(pair(f,'battery')['0cap'],200)
}
{
 const f=start()
 pair(f,'build13','build19')
 const s=pair(f,'build15','build17')
 assert.equal(s['0report17'],18)
 assert.equal(s['1report15'],18)
 assert.equal(s['0visible21'],0)
 const clash=pair(f,'build16','build16')
 assert.equal(clash.clash,1)
 assert.equal(clash['0energy'],40)
 assert.equal(clash['1energy'],40)
 assert.equal(clash['0hp16']+clash['1hp16'],0)
 // A new lens reports the other core's preparation immediately.
 pair(f,'build16')
 assert.equal(f.state()['0visible21'],0)
 // Separate funded fixture for a five-step view and order changes.
 const h=start()
 patch(h,{'0hp13':18,'0hp15':18,'0hp16':18})
 const v=pair(h,'scan16','attack')
 assert.equal(v['0visible21'],1)
 assert.equal(v['0enemyQueue'],1)
 assert.equal(v['0enemyEnergy'],83)
 assert.equal(pair(h,'wait','generator')['0enemyEnergy'],33)
}
{
 const f=start()
 pair(f,'build13')
 pair(f,'build15')
 patch(f,{'0hp13':5,'1army2':5,clock:1})
 const s=f('tick')
 assert.equal(s['0hp13'],0)
 assert.equal(s['0raid2'],14)
 assert.equal(s['1strike2'],0) // outside rival sight
 assert.equal(s['0linked15'],0)
 assert.equal(s['0canbuild17'],0)
 assert.equal(s['0visible18'],0)
 assert.equal(s['0known18'],1)
 assert.equal(s['0canrepair15'],0)
 const v=pair(f,'build13')
 assert.equal(v['0linked15'],1)
 assert.equal(v['0canbuild17'],1)
}
{
 const f=start()
 pair(f,'scout','build19')
 pair(f,'wait','attack')
 for(let i=0;i<3;i++)pair(f)
 for(let i=0;i<6;i++)f('tick')
 const s=f.state()
 assert.equal(s['0contact'],0)
 assert.equal(s['0known19'],0)
 assert.equal(s['0packet19'],18)
 assert.equal(s['0enemyEnergy'],0)
 finish(f)
 // Scout is still away. The rival upgrades out of sight after the
 // scout passed it. Reconnection must return the old reading.
 assert.equal(f.state()['0report19'],0)
 pair(f,'wait','scan19')
 pair(f)
 const delivered=pair(f)
 assert.equal(delivered['0delivered'],1)
 assert.equal(delivered['0report19'],18)
 assert.equal(delivered['0seenLens19'],0)
 assert.equal(delivered['1lens19'],1)
 assert(delivered['0stamp19']<delivered.time)
 assert.equal(delivered['0enemyEnergy'],53)
 assert.equal(delivered['1energy'],73)
 const snap=f.snapshot(),later=pair(f)
 f.restore(snap)
 assert.deepEqual(pair(f),later)
}
{
 // Different hidden rival actions leave the chooser's next order unchanged.
 for(let i=0;i<8;i++){
   const a=start(i),b=start(i)
   pair(a,'auto','build19');pair(b,'auto','generator')
   for(let j=0;j<3;j++){
     const x=pair(a,'auto'),y=pair(b,'auto')
     for(const key of g.keys.filter(k=>k.startsWith('0')&&!/^0(packet|stored)/.test(k)))assert.equal(x[key],y[key],key)
   }
 }
}
{
 const f=start()
 patch(f,{'0hp11':5,'1hp21':5,'0army9':14,'1army1':14,clock:2})
 const end=f('tick')
 assert.equal(end.clock,0)
 assert.equal(end.round,1)
 assert.equal(end.draw,1)
 assert.equal(end.ended,1)
 assert.equal(end['0won']+end['1won'],0)
 assert.equal(end['0canattack'],0)
}
{
 // Mirrored seeds must mirror the whole combat history, including fog.
 const mirror=i=>Math.floor(i/11)*11+10-i%11
 for(let i=0;i<8;i++){
   const a=start(i+8*((i+1)%8)),b=start(i*8+(i+1)%8)
   for(let j=0;j<100;j++){
     const x=a.state(),y=b.state()
     for(const k of ['energy','coreHP','won','queue','scout','rate','cap'])assert.equal(x['0'+k],y['1'+k],k)
     for(const k of ['hp','report','visible','linked','stamp'])for(let t=0;t<33;t++)
       assert.equal(x['0'+k+t],y['1'+k+mirror(t)],k)
     if(x.ended)break
     for(const f of [a,b])x.clock?f('tick'):pair(f,'auto','auto')
   }
 }
}
{
 const f=start()
 const first=f('difficulty-4.5')
 assert.deepEqual([first['0baseRate'],first['1baseRate'],first.canTune],[44,36,1])
 const s=pair(f,'build1','build9')
 assert.equal(s.canTune,0)
 for(const token of ['difficulty7','complexity0','intelligence0'])assert.deepEqual(f(token),s)
 for(let i=0;i<4;i++)pair(f)
 finish(f)
 const next=f.state()
 assert.deepEqual([next.canTune,next['0energy'],next['1energy'],next['0mineRate'],next['1mineRate']],[1,120,112,6,6])
 assert.deepEqual([next['0baseRate'],next['1baseRate']],[45,35])
 const basic=f('complexity0')
 assert.deepEqual([basic['0mineRate'],basic['1mineRate'],basic['0hp1'],basic['0income']],[0,0,18,45])
 for(const p of [0,1])for(const a of ['scout','generator','battery','scan'+g.core[p]])assert.equal(basic[p+'can'+a],0)
 const rookie=f('intelligence0')
 for(const k of Object.keys(basic))if(k!=='intelligence')assert.equal(rookie[k],basic[k],k)
 assert.equal(f('complexity5')['1mineRate'],6)
 const change=f('difficulty7')
 assert.deepEqual([change['0energy'],change['1energy'],change['0income'],change['1income']],[120,112,39,53])
}
{
 const f=start()
 assert.equal(patch(f,{'0hp5':18})['0mineRate'],0)
 assert.equal(patch(f,{'0hp1':18,'0hp3':18})['0mineRate'],12)
 assert.equal(patch(f,{'0hp3':0})['0mineRate'],6)
 assert.equal(patch(f,{'0hp1':0})['0mineRate'],0)
}
{
 // Round-two mobile playtest. One rival squad destroys E2, then C2.
 const f=start(24)
 for(const a of ['build1','build13','build15','scout','wait'])pair(f,a,'auto')
 const hits=[]
 while(f.state().clock){
   const s=f('tick')
   assert(s.time<=20)
   if(s.time===18){
     assert.equal(s['0foe2'],12)
     assert.equal(s.clock,1)
     assert.equal(s.canTune,0)
     assert.equal(s['0energy'],0)
   }
   for(let x=0;x<g.width;x++)if(s['0raid'+x])hits.push([x,s['0raid'+x]-1,s['0hp'+(s['0raid'+x]-1)]])
 }
 assert.deepEqual(hits,[[5,15,3],[5,15,0],[3,13,8],[3,13,0],[2,1,13],[2,1,8]])
 assert.equal(f.state()['0energy'],46)
 assert.equal(f.state()['0foe2'],0)
 assert.equal(f.state().time,20)
 assert.equal(f.state().round,2)
 assert.equal(f.state().canTune,1)
 assert.equal(f('tick')['0energy'],46)
}
for(const [preset,odd,even] of [['Easy',44,44],['Normal',40,40],['Hard',36,36],['Extreme',34,33]]){
 const f=start()
 f('difficulty'+g.axes.difficulty.presets[preset])
 for(const grant of [odd,even,odd]){
   const s=f.state()
   assert.deepEqual([s['0baseRate'],s['1baseRate']],[grant,80-grant],preset)
   for(let i=0;i<5;i++)pair(f)
 }
}
console.log('Duel sight, legal orders, delayed reports, economy, simultaneous damage, replay and side swaps passed')
