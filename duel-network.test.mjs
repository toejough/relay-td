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
 assert.equal(s['0visible9'],1) // sqrt(5), within sight but beyond build radius
 assert.equal(s['0visible3'],0) // sqrt(10)
 assert.equal(s['0canbuild2'],1)
 assert.equal(s['0canbuild9'],0)
 assert.throws(()=>f('0:attack'))
 assert.throws(()=>f(['0:wait','0:attack']))
 assert.equal(pair(f,'build9','generator')['1energy'],100)
 assert.equal(f.state().slot,0)
 assert.equal(pair(f,'scan0')['0visible3'],1)
 assert.equal(f.state()['0visible4'],0)
 assert.equal(pair(f,'generator')['0rate'],50)
 assert.equal(f.state()['0canbattery'],0)
 pair(f);pair(f);pair(f)
 assert.equal(f.state().clock,0)
 assert.equal(f.state().round,2)
 assert.equal(f.state()['0energy'],80)
 assert.equal(pair(f,'battery')['0cap'],200)
}
{
 // A pair of linked networks reach the center from opposite sides.
 const f=start()
 patch(f,Object.fromEntries([2,3,4,5,26,27,28,29,19].map(i=>[(i<10?'0':'1')+'hp'+i,18])))
 const clash=pair(f,'build12','build12')
 assert.equal(clash.clash,1)
 assert.equal(clash['0energy'],100)
 assert.equal(clash['1energy'],100)
 assert.equal(clash['0hp12']+clash['1hp12'],0)
 const h=start()
 patch(h,Object.fromEntries([2,3,4,5,6,7,14,21].map(i=>['0hp'+i,18])))
 assert.equal(h.state()['0visible31'],0)
 const v=pair(h,'scan21','attack')
 assert.equal(v['0visible31'],1)
 assert.equal(v['0enemyQueue'],1)
 assert.equal(v['0enemyEnergy'],83)
 assert.equal(pair(h,'wait','generator')['0enemyEnergy'],33)
}
{
 // B4 to B6 links through the middle road. Destroying B3 cuts both.
 const f=start()
 pair(f,'build2')
 pair(f,'build9')
 assert.equal(f.state()['0canbuild16'],1)
 assert.equal(f.state()['0canbuild17'],0)
 pair(f,'build16')
 assert.equal(f.state()['0linked16'],1)
 const x=model.routes[0].findIndex(([x,y])=>x===2&&y===2)
 patch(f,{'0energy':40,'0hp2':5,['1army'+x]:5,clock:1})
 const s=f('tick')
 assert.equal(s['0hp2'],0)
 assert.equal(s['0raid'+x],3)
 assert.equal(s['1strike'+x],0)
 assert.equal(s['0linked16'],0)
 assert.equal(s['0canbuild17'],0)
 assert.equal(s['0canrepair16'],0)
 const v=pair(f,'build2')
 assert.equal(v['0linked16'],1)
 assert.equal(v['0canbuild17'],1)
}
{
 // Capture a report at the rival core, then deliver it across the fold.
 const f=start()
 patch(f,{'0scout':49})
 assert.equal(f.state()['0contact'],0)
 assert.equal(f.state()['0packet31'],60)
 assert.equal(f.state()['0report31'],0)
 pair(f)
 pair(f,'wait','scan31')
 patch(f,{'0hp2':18,'0hp9':18,'0scout':32})
 const delivered=f.state()
 assert.equal(delivered['0contact'],1)
 assert.equal(delivered['0report31'],60)
 // The upgrade happened after the scout left sampling range.
 assert.equal(delivered['0seenLens31'],0)
 assert(delivered['0stamp31']<delivered.time)
 assert.equal(delivered['0enemyEnergy'],100)
 const snap=f.snapshot(),later=pair(f)
 f.restore(snap)
 assert.deepEqual(pair(f),later)
}
{
 // Different hidden rival actions leave the chooser's next order unchanged.
 for(let i=0;i<8;i++){
   const a=start(i),b=start(i)
   pair(a,'auto','build29');pair(b,'auto','generator')
   for(let j=0;j<3;j++){
     const x=pair(a,'auto'),y=pair(b,'auto')
     for(const key of g.keys.filter(k=>k.startsWith('0')&&!/^0(packet|stored)/.test(k)))assert.equal(x[key],y[key],key)
   }
 }
}
{
 const f=start()
 patch(f,{'0hp0':5,'1hp31':5,'0army47':14,'1army1':14,clock:2})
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
 const mirror=i=>g.sites.length-1-i
 for(let i=0;i<8;i++){
   const a=start(i+8*((i+1)%8)),b=start(i*8+(i+1)%8)
   for(let j=0;j<100;j++){
     const x=a.state(),y=b.state()
     for(const k of ['energy','coreHP','won','queue','scout','rate','cap'])assert.equal(x['0'+k],y['1'+k],k)
     for(const k of ['hp','report','visible','linked','stamp'])for(let t=0;t<g.sites.length;t++)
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
 const s=pair(f,'build2','build29')
 assert.equal(s.canTune,0)
 for(const token of ['difficulty7','complexity0','intelligence0'])assert.deepEqual(f(token),s)
 for(let i=0;i<4;i++)pair(f)
 finish(f)
 const next=f.state()
 assert.deepEqual([next.canTune,next['0energy'],next['1energy'],next['0mineRate'],next['1mineRate']],[1,120,112,6,6])
 assert.deepEqual([next['0baseRate'],next['1baseRate']],[45,35])
 const basic=f('complexity0')
 assert.deepEqual([basic['0mineRate'],basic['1mineRate'],basic['0hp2'],basic['0income']],[0,0,18,45])
 for(const p of [0,1])for(const a of ['scout','generator','battery','scan'+g.core[p]])assert.equal(basic[p+'can'+a],0)
 const rookie=f('intelligence0')
 for(const k of Object.keys(basic))if(k!=='intelligence')assert.equal(rookie[k],basic[k],k)
 assert.equal(f('complexity5')['1mineRate'],6)
 const change=f('difficulty7')
 assert.deepEqual([change['0energy'],change['1energy'],change['0income'],change['1income']],[120,112,39,53])
}
{
 const f=start()
 assert.equal(patch(f,{'0hp12':18})['0mineRate'],0)
 assert.equal(patch(f,{'0hp2':18,'0hp3':18,'0hp4':18,'0hp5':18})['0mineRate'],12)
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
   patch(f,{'0hp2':18,'0hp3':18,'0hp4':18,'0hp5':18,'0hp12':18,['1army'+pos]:14,clock:1})
   const s=f('tick')
   assert.equal(s['0shot12'],pos+1)
   assert.equal(s['0roadSight'+pos],1)
 }
}
{
 const f=start()
 for(let i=0;i<5;i++)pair(f,i===0?'attack':'wait')
 for(let i=0;i<12;i++)f('tick')
 assert.equal(f.state().clock,1)
 assert.equal(f.state().canTune,0)
 assert.equal(f.state()['0energy'],83)
 finish(f)
 assert.equal(f.state().round,2)
 assert.equal(f.state().canTune,1)
 assert.equal(f('tick')['0energy'],120)
}
for(const [preset,odd,even] of [['Easy',43,44],['Normal',40,40],['Hard',37,36],['Extreme',33,33]]){
 const f=start()
 f('difficulty'+g.axes.difficulty.presets[preset])
 for(const grant of [odd,even,odd]){
   const s=f.state()
   assert.deepEqual([s['0baseRate'],s['1baseRate']],[grant,80-grant],preset)
   for(let i=0;i<5;i++)pair(f)
 }
}
console.log('Duel sight, legal orders, delayed reports, economy, simultaneous damage, replay and side swaps passed')
