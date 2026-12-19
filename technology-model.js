// The shipped Duel cell owns the draft and every equipment edit. Compile
// a small extra ReLU cell for lab-only offer quotes and discovery gates.
const duel=model.duel,parts=duel.traits,engine=createCell(duel)
engine('reset')
engine(duel.validation[1])
const base=engine('mobileBase'),opening=engine.snapshot()
const levels=parts.flatMap((k,i)=>Array.from({length:duel.limits[i]},(_,n)=>k+(n+1)))
function compileQuotes(){
 const tokens=['quote'],keys=['free',...parts,...parts.map(k=>'need'+k),...levels.map(l=>'known'+l)]
 keys.push(...parts.map(k=>'add'+k),...levels.map(l=>'ready'+l),'cost','short','locked','canFit','sharing','learned')
 const rows=[],out={},id=k=>keys.indexOf(k)+1
 const r=(b,...terms)=>keys.length+rows.push([b,...terms.flat()])
 const not=i=>r(1,[i,-1]),ge=(i,n)=>not(r(n,[i,-1]))
 const charges=[],levelsMissing=[]
 for(const [i,k] of parts.entries()){
  const delta=out['add'+k]=r(0,[id('need'+k),1],[id(k),-1])
  charges.push([delta,duel.prices[i]])
  for(let n=1;n<=duel.limits[i];n++){
   const l=k+n,known=id('known'+l)
   out['ready'+l]=n===1?r(1):r(0,[id('known'+k+(n-1)),1])
   levelsMissing.push([r(0,[ge(id('need'+k),n),1],[known,-1]),1])
  }
 }
 out.cost=r(0,...charges)
 out.short=r(0,[out.cost,1],[id('free'),-1])
 out.locked=r(0,...levelsMissing)
 out.canFit=r(0,[ge(out.cost,1),1],[out.short,-1],[out.locked,-1])
 out.sharing=r(-1,[ge(id('logic'),2),1],[ge(id('radio'),1),1])
 out.learned=r(-1,[id('knownlogic2'),1],[id('knownradio1'),1])
 return createCell({tokens,keys,rows,outputs:keys.map(k=>out[k]??id(k)),schema:1,hash:'workshop-quotes-1',learning:{outputs:[],opponent:[]}})
}
const calculator=compileQuotes()
function quote(draft,need,known){
 const state=[draft.free,...parts.map(k=>draft['draft'+k]),...parts.map(k=>need[k]||0),...levels.map(l=>Number(!known||known.has(l)))]
 const snap=calculator.snapshot()
 snap.state.splice(0,state.length,...state)
 calculator.restore(snap)
 return calculator('quote')
}
function fit(snapshot,need,known){
 let d=engine.restore(snapshot)
 const q=quote(d,need,known)
 if(!q.canFit)return snapshot
 for(const k of parts)for(let n=0;n<q['add'+k];n++){
  if(!d['plus'+k])throw Error('Duel rejected the draft')
  d=engine('more'+k)
 }
 return engine.snapshot()
}
// Fixed fixture. Both runs differ in one Memory atom. All observation,
// movement, retention and radio delivery come from Duel's recurrent outputs.
function scoutTrip(memory){
 const f=createCell(duel)
 f('reset');f(duel.validation[1])
 const snap=f.snapshot(),i=duel.mobile[0],j=duel.sites.findIndex(([x,y])=>x===11&&y===1)
 const set=(k,v)=>{const n=duel.keys.indexOf(k);if(n<0)throw Error(k);snap.state[n]=v}
 for(const k of duel.keys)if(/^[01](hp|maxHP|gun|pos|goal|drive|construction|logic|production|queue)\d*$/.test(k))set(k,0)
 for(const [k,v] of Object.entries({clock:1,'0hp1':18,'0maxHP1':18,['1hp'+j]:14,['1maxHP'+j]:14,['0pos'+i]:10,['0hp'+i]:18,['0maxHP'+i]:18,['0drive'+i]:2,['0goal'+i]:1,['0memory'+i]:memory}))set(k,v)
 f.restore(snap);f('sense')
 return Array.from({length:9},()=>{
  const s=f('tick')
  return {pos:s['0pos'+i],linked:s['0linked'+i],cargo:s['0cargo'+i],report:s['0report'+j],visible:s['0inView'+j]}
 })
}
