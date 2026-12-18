import './frontier.test.mjs'
import {play} from './play.mjs'
import assert from 'node:assert/strict'
const {pads,modes}=model
function fixture(fields){
 const rows=model.rows.slice()
 for(const [key,value] of Object.entries(fields)){
   const row=model.outputs[model.keys.indexOf(key)]-model.keys.length-model.tokens.length
   rows[row]=rows[row].slice()
   rows[row][rows[row].length-1]=value
 }
 const f=createCell({...model,rows})
 f('reset')
 return f
}
for(const [mode,every] of modes.map((m,i)=>[m,[3,2,1,1][i]])){
 const f=createCell(model)
 f('reset')
 const init=f(mode)
 assert.equal(init.count,4)
 assert.ok(pads.every((_,i)=>init['buy'+i]))
 for(const key of ['Sniper5','Splash6','repair','sell5'])assert.equal(f(key).cash,100)
 f('Basic5')
 assert.equal(f('Impact5').t5,1)
 f('launch')
 assert.equal(f('Basic9').t9,1)
 if(mode==='Extreme'){
   let a=f('step')
   while(!a.warn)a=f('step')
   for(let i=12;i>0;i--){
     assert.equal(a.warn,i)
     assert.equal(a.clock,5)
     assert.equal(a.known,0)
     a=f('step')
   }
   assert.equal(a.known,1)
 }
 const {trace,s}=play(mode,1,12,false)
 assert.equal(s.units,12)
 assert.equal(trace.length,Math.floor(12/every))
 trace.forEach(([end,when],i)=>{
   assert.equal(end,(i+1)*every)
   assert.equal(when,end+(mode==='Extreme'?0:1))
 })
 console.log(mode,trace.map(x=>x[1]).join(','))
}
const basic={kind6:1,t6:1,seen0:1,clock:2,h4:7,max4:7}
let f=fixture(basic)
assert.equal(f('step').offerPiercing6,1)
assert.equal(f('Piercing6').pierce6,1)
assert.equal(f('Impact6').t6,2)
f=fixture({...basic,h4:10,h5:10,max5:10})
assert.equal(f('step').offerFork6,1)
assert.equal(f('Fork6').fork6,1)
f=fixture({...basic,t6:2,fork6:1,h4:20,h5:20})
assert.equal(f('step').h5,15)
f=fixture({...basic,t6:2,pierce6:1,h4:20,h5:6})
assert.equal(f('step').h5,16)
f=fixture({...basic,t6:2,impact6:1,h4:20})
assert.equal(f('step').h5,4)
// The same volley can unlock multiple upgrades. Purchase by exact name.
{
 const tower=fixture({...basic,cash:55,h4:10,h5:10,max5:10})
 assert.equal(tower('Harvest6').paidOrder,0)
 let v=tower('step')
 assert.equal(v.offerHarvest6,1)
 assert.equal(v.offerFork6,1)
 assert.equal(v.offerPiercing6,0)
 assert.equal(v.cash,62)
 assert.equal(tower('Harvest6').mint6,1)
 assert.equal(tower('Harvest6').paidOrder,0)
}
{
 const tower=fixture({kind6:1,t6:1,seen0:1,seen5:1,crowd6:1,fast6:1,over6:1,cash:250})
 const v=tower('step')
 for(const [name] of model.branches)assert.equal(v['offer'+name+6],1)
 const bought=tower('Harvest6')
 assert.equal(bought.cash,190)
 assert.equal(bought.offerHarvest6,0)
 assert.equal(bought.offerFlak6,1)
 assert.equal(tower('Harvest6').cash,190)
 const maxed=tower('Flak6')
 assert.equal(maxed.cash,110)
 assert.equal(maxed.mint6,1)
 assert.equal(maxed.flak6,1)
 for(const [name] of model.branches)assert.equal(maxed['offer'+name+6],0)
 assert.equal(tower('Impact6').cash,110)
 tower('sell6')
 const rebuilt=tower('Basic6')
 assert.equal(rebuilt.offerHarvest6,0)
 assert.equal(rebuilt.mint6,0)
 assert.equal(rebuilt.offerImpact6,1)
}
{
 const tower=fixture({kind6:3,t6:1,seen0:1,crowd6:1,fast6:1,over6:1,cash:250})
 const v=tower('step')
 assert.equal(v.offerHarvest6,1)
 assert.equal(v.offerFlak6,1)
 assert.equal(v.offerFork6+v.offerPiercing6,0)
 assert.equal(tower('Fork6').cash,250)
 assert.equal(tower('Impact6').impact6,1)
 assert.equal(tower('Impact6').impact6,2)
}
for(const [mode,price] of [50,37,25,12].entries()){
 f=fixture({mode,life:5,cash:120,seen7:1,seen5:1,kind6:1,t6:1})
 const a=f('repair')
 assert.equal(a.life,6)
 assert.equal(a.refund6,price)
 assert.equal(f('sell6').cash,price)
}
for(const mode of [1,2,3]){
 f=fixture({mode,wave:8,limit:1,seen6:1,pending:1,kind0:1,t0:1})
 f('step')
 const a=f('deal')
 assert.equal(a.t0,1)
 assert.equal(pads.filter((_,i)=>a['buy'+i]).length,mode===3?3:6)
 assert.equal(f.trials.length,mode===1?12:0)
 const open=pads.findIndex((_,i)=>a['buy'+i])
 assert.equal(a['open'+open],mode===1?3:1)
 const closed=pads.findIndex((_,i)=>i&&!a['buy'+i])
 assert.equal(f('Basic'+closed).cash,100)
 f('launch')
 assert.equal(f('Basic'+open)['t'+open],mode===3?0:1)
}
assert.deepEqual(play('Easy',1,6,false).trace,play('Easy',1,6,false).trace)
const histories=new Set([1,3,5,7].map(seed=>JSON.stringify(play('Hard',seed,7,false).trace)))
assert.ok(histories.size>1)
console.log('Passed unlocks, warning, history, branches, refunds, site rules and seeded replay')
const check=fixture({clock:2,kind6:2,t6:3,impact6:1,flak6:1,kind5:1,t5:1,seen4:1,seen3:1})
const stats=check('step')
assert.equal(stats.power6,37)
assert.equal(stats.fastPower6,52)
assert.equal(stats.cd6,2)
assert.equal(check('step').cd6,1)
assert.equal(check('step').cd6,0)
console.log('Passed cooldown and strength readouts')

// Record at the same boundary as the browser, including planning inference.
// A second, unobserved cell is the control for every live input.
{
 const live=createCell(model),control=createCell(model)
 const archive=createReplay(model,live)
 let state
 function send(token){
   const before=state
   state=live(token)
   let baseline=control(token)
   if(state.pending)state=live('deal')
   if(baseline.pending)baseline=control('deal')
   archive.record(token,before,state)
   assert.deepEqual(state,baseline)
   assert.deepEqual(live.weights(),control.weights())
 }
 for(const token of ['reset','Normal','seed3','Basic12','Basic7'])send(token)
 const saved=JSON.parse(JSON.stringify(live.snapshot()))
 const clone=createCell(model)
 assert.throws(()=>clone.restore({...saved,hash:'other'}),/Incompatible/)
 assert.throws(()=>clone.restore({...saved,state:[]}),/Invalid/)
 assert.deepEqual(clone.restore(saved),state)
 assert.deepEqual(clone.weights(),live.weights())
 let wrote=false
 for(let wave=0;wave<10&&!state.lost;wave++){
   if(state.seen0&&state.cash>=state.price12&&state.price12)send('Impact12')
   if(state.cash>=50&&state.buy11)send('Basic11')
   send('launch')
   let n=0
   while(state.clock&&!state.lost){
     if(++n>140)throw Error('Replay test wave timed out')
     send('step')
     if(n===2&&state.clock&&state.cash>=50&&state.buy8)send('Basic8')
   }
   const record=JSON.parse(JSON.stringify(archive.records[0]))
   const frames=archive.replay(record)
   const fork=createCell(model)
   fork.restore(record.start)
   for(const [i,input] of record.inputs.entries()){
     let v=fork(input)
     if(v.pending)v=fork('deal')
     assert.deepEqual(frames[i+1].state,v)
     const restored=createCell(model)
     restored.restore(fork.snapshot())
     assert.deepEqual(restored.weights(),fork.weights())
     wrote ||= !!v.impact12
   }
   const shadow=archive.replay(record,'shadow')
   assert.deepEqual(shadow[0].state,frames[0].state)
   assert.deepEqual(archive.replay(record,'shadow').at(-1),shadow.at(-1))
   if(!wave){
     assert.equal(shadow.at(-1).spent,0)
     const alternative=archive.replay(record,{index:0,action:'Basic5'})
     assert.equal(alternative[1].state.t5,1)
     assert.equal(alternative[1].state.t12,0)
     assert.equal(alternative.at(-1).spent,frames.at(-1).spent)
     assert.equal(archive.replay(record,{index:0,action:''}).at(-1).spent,50)
   }
   assert.deepEqual(live.snapshot(),control.snapshot())
   assert.deepEqual(live.weights(),control.weights())
 }
 assert.ok(wrote)
 assert.ok(archive.records.length<=8)
 send('reset')
 assert.equal(archive.records.length,0)
 console.log('Replay snapshots, writable rows, shadow isolation and purchase forks passed')
}

// Each opening search is private. All finalists replay from a single seed,
// and the chosen one must reproduce every forecasted spawn before shopping.
{
 const variety=new Set(),depths=[]
 for(const [i,mode] of modes.entries()){
   const game=createCell(model)
   game('reset')
   game(mode)
   const trace=[]
   const start=game('seed3',(branch,x)=>{
     const k=model.display.holds.indexOf(branch)
     if(k<0)return
     const read=key=>x[model.tokens.length+model.keys.indexOf(key)]
     trace[k]=Object.fromEntries(model.keys.map(key=>[key,read(key)]))
   })
   const expected=[3,6,9,12][i]
   depths.push(start.searched)
   assert.equal(start.searched,expected)
   assert.equal(game.trials.filter(t=>model.tokens[t.branch].startsWith('survey')).length,i?expected:0)
   assert.equal(start.wave,0)
   assert.equal(start.cash,100)
   assert.equal(start.known,0)
   assert.equal(start.life,6)
   assert.equal(start.ready,1)
   assert.equal(start.pending,0)
   assert.equal(trace.length,3)
   const fields=v=>Array.from({length:v.count},(_,j)=>[v['arrival'+j],v['unitHP'+j],v['sprint'+j]])
   const snap=game.snapshot()
   for(const [k,trial] of trace.entries()){
     const units=fields(trial)
     assert.equal(trial.runners,0)
     assert.ok(units.every(([,hp])=>hp>0))
     assert.equal(units.reduce((total,[,hp])=>total+hp,trial.gapCost),40)
     assert.deepEqual(fields(game(model.attacks[k])),units)
     if(k+1===start.formation)assert.deepEqual(fields(start),units)
     variety.add(JSON.stringify(units))
     game.restore(snap)
   }
   const replay=createCell(model)
   replay('reset')
   replay(mode)
   assert.deepEqual(replay('seed3'),start)
   assert.deepEqual(replay.snapshot().memory,blankProfile(model))
   let state=game('launch'),j=0
   const first=model.slots.findIndex(slot=>!slot.lane&&slot.prev===null)
   while(state.clock&&!state.lost){
     const clock=state.clock
     state=game('step')
     if(state.clock>clock&&state['h'+first]){
       assert.equal(clock-1,start['arrival'+j])
       assert.equal(state['h'+first],start['unitHP'+j])
       j++
     }
   }
   assert.ok(j>0)
   if(!state.lost)assert.equal(j,start.count)
 }
 assert.ok(variety.size>3)
 console.log('Opening search, 40-point rosters and arrival parity passed',depths)
}

// A discovery unlocks runners for Iris. Only the committed roster
// predicts arrivals. Normal seed 0 unlocks and sends runners on 3.
{
 const game=createCell(model),decide=createDefender(model)
 const entrance=model.slots.findIndex(slot=>slot.lane&&slot.prev===null)
 game('reset');game('Normal')
 let v=game('seed0')
 for(let wave=1;wave<=4;wave++){
   if(wave>=3){
     assert.equal(v.logWave,3)
     assert.equal(v.notice,2)
     assert.equal(v.seen1,1)
   }
   const expected=v.runners
   assert.equal(expected,[0,0,4,6][wave-1])
   while(!v.clock)v=game(decide(v))
   assert.equal(v.units,wave)
   let arrived=0
   while(v.clock&&!v.lost){
     v=game('step')
     if(v['h'+entrance])arrived++
   }
   assert.equal(arrived,expected)
   assert.ok(!v.lost)
   v=game('deal')
 }
}

// Same seed, opening spend, health budget and perfect defense.
// Changing only the site changes the projected progress and chosen lineup.
for(const [site,choice] of [[12,1],[9,2]]){
 const game=createCell(model)
 for(const t of ['reset','Normal','seed3','Basic'+site])game(t)
 let v=game('launch')
 for(let wave=1;wave<=3;wave++){
   while(v.clock&&!v.lost)v=game('step')
   assert.equal(v.pending,1)
   v=game('deal')
   assert.ok(v.formation&&game.trials.length>=3)
   if(wave===1){
     assert.equal(v.life,6)
     assert.equal(v.hp1,site===12?11:14)
     assert.equal(v.formation,choice)
     assert.equal(v.trialScore0,site===12?6914:6910)
   }
   if(wave<3){
     const decide=createDefender(model)
     while(!v.clock)v=game(decide(v))
   }
 }
}

// Matched-spending case study. Change only the fifth wave's placement.
{
 const f=createCell(model),lab=createReplay(model,f)
 let state
 function act(action){
   const old=state
   state=f(action)
   if(state.pending)state=f('deal')
   lab.record(action,old,state)
 }
 for(const token of ['reset','Normal','seed3','Basic12'])act(token)
 for(let w=1;w<=5;w++){
   if(w>=3)act('Basic'+(w+1))
   act('launch')
   while(state.clock&&!state.lost)act('step')
 }
 const tape=lab.records[0]
 const finals=[undefined,{index:0,action:'Basic14'},{index:0,action:'Basic16'}]
   .map(edit=>lab.replay(tape,edit).at(-1))
 assert.deepEqual(finals.map(f=>f.spent),[50,50,50])
 assert.deepEqual(finals.map(f=>f.state.life),[6,5,5])
 console.log('Matched wave 5, 50 gold each: B2 6 lives, E3 5 lives, B4 5 lives')
}

// Both policy heads use visible inputs, issue ordinary tokens and share
// neither scratch activations nor mutable game rows with replay instances.
{
 const game=createCell(model),lab=createReplay(model,game)
 const choose=createDefender(model)
 let state,owner='human'
 function act(token){
   const before=state
   state=game(token)
   if(state.pending)state=game('deal')
   lab.record(token,before,state,owner)
 }
 act('reset');act('Normal');act('seed19')
 assert.equal(choose(state),choose({...state,rng:999,intent:99,pressure:9,result0:234}))
 assert.equal(choose({...state,clock:1}),null)
 assert.equal(choose({...state,lost:1}),null)
 assert.equal(choose({...state,cash:0}),'launch')
 const cheap={...state,cash:120,seen2:1,seen3:1,count:12,event:13}
 assert.notEqual(choose(cheap),createDefender(model,'steady')(cheap))
 for(let wave=0;wave<6&&!state.lost;wave++){
   lab.transfer(owner='responsive')
   const first=choose(state)
   act(first)
   if(wave===0){
     lab.transfer(owner='human')
     act('Basic12')
     lab.transfer(owner='responsive')
   }
   let count=0
   while(!state.clock){
     assert.ok(++count<128)
     const prior=state.cash
     act(choose(state))
     assert.ok(state.clock||state.cash<prior)
   }
   while(state.clock&&!state.lost)act('step')
   const tape=lab.records[0],before=game.snapshot()
   const recorded=lab.replay(tape),responsive=lab.replay(tape,'responsive')
   if(!wave){
     assert.deepEqual(tape.transfers.map(x=>x.at),[0,0,1,2])
     assert.deepEqual(tape.inputs.slice(0,3),[first,'Basic12','launch'])
     assert.equal(recorded[2].spent,100)
   }else assert.deepEqual(responsive,recorded)
   assert.deepEqual(lab.replay(tape,'steady')[0],recorded[0])
   assert.deepEqual(game.snapshot(),before)
 }
 console.log('Defender decisions, shadow parity, takeover and replay isolation passed')
}

// Cross-run biases are separate from mutable combat synapses. Reproduce
// one changed discovery and one imitated site on the same starting state.
{
 const fresh=blankProfile(model)
 let learned=fresh
 for(let i=0;i<3;i++)learned=learnProfile(model,learned,'Basic12')
 assert.deepEqual(learned.slice(0,3),[6,0,0])
 assert.deepEqual(fresh,blankProfile(model))
 assert.deepEqual(learnProfile(model,learned,'step'),learned)
 assert.throws(()=>createCell(model).loadProfile(learned.map(()=>7)),/Invalid/)
 const start=createCell(model)('reset')
 assert.equal(createDefender(model,'echo',learned)(start),'Basic12')
 assert.equal(createDefender(model,'echo',fresh)(start),createDefender(model,'responsive')(start))
 assert.equal(createDefender(model,'responsive',learned)(start),createDefender(model)(start))
 function trace(values){
   const f=createCell(model),archive=createReplay(model,f)
   f.loadProfile(values)
   let s
   function act(t){
     const old=s
     s=f(t)
     if(s.pending)s=f('deal')
     archive.record(t,old,s)
   }
   for(const t of ['reset','Hard','seed0','Basic9','Basic14'])act(t)
   const notices=[]
   for(let i=0;i<3;i++){
     act('launch')
     while(s.clock&&!s.lost)act('step')
     notices.push(s.notice)
   }
   const record=JSON.parse(JSON.stringify(archive.records[0]))
   f.loadProfile(fresh)
   assert.deepEqual(archive.replay(record).at(-1).state,s)
   assert.deepEqual(record.start.memory,values)
   assert.deepEqual(f.snapshot().memory,fresh)
   return notices
 }
 assert.deepEqual(trace(fresh),[1,2,4])
 assert.deepEqual(trace(learned),[1,2,9])
 assert.deepEqual(trace(blankProfile(model)),[1,2,4])
 console.log('Fresh and learned discoveries, Echo imitation and snapshot isolation passed')
}

// Measure the actual entrants, including uneven HP splits, runner unlocks
// during Extreme's warning, and the largest reachable budget.
for(const [count,maxHP,mode,seen1,intent] of [[4,10,0,0,1],[7,23,1,1,1],[9,41,3,0,2],[14,3600,2,1,1]]){
 const f=fixture({count,maxHP,mode,seen1,intent})
 const read=(x,key)=>x[model.tokens.length+model.keys.indexOf(key)]
 const starts=model.slots.map((slot,i)=>slot.prev===null?i:-1).filter(i=>i>=0)
 const sizes=[],speeds=[]
 f.examine(model.display.holds,(branch,x)=>{
   const k=model.display.holds.indexOf(branch),size=read(x,'count')
   sizes.push(size)
   speeds.push(read(x,'runners'))
   assert.equal(read(x,'gapCost'),k===1?0:size-1)
   assert.equal(read(x,'speedCost'),speeds[k]*3)
   assert.ok(read(x,'bonusHP')<size&&read(x,'maxHP')>=1)
   let total=0,fast=0,arrived=0,last=1
   return v=>{
     const clock=read(v,'clock')
     if(clock>last&&v[model.display.launch]){
       const lane=v[model.display.runner]
       total+=read(v,'h'+starts[lane])
       fast+=lane
       arrived++
     }
     last=clock
     if(!clock||read(v,'lost')){
       assert.equal(arrived,size)
       assert.equal(fast,speeds[k])
       assert.equal(total+3*fast+(k===1?0:size-1),count*maxHP)
     }
   }
 })
 assert.deepEqual(sizes,[count-2,count,count+2])
 if(seen1||intent===2)assert.ok(speeds[0]===0&&speeds[1]>0&&speeds[2]>speeds[1])
 else assert.deepEqual(speeds,[0,0,0])
}
console.log('Equal budgets verified against spawned HP, runners and timing')

// Early-wave Observatory probes must neither commit an order nor change
// plastic weights. Regular must reproduce the real no-purchase wave.
{
 const f=fixture({budgetCount:6,budgetHP:30,event:9,signal:3,t12:1,kind12:1})
 f('attackRegular')
 const before=f.snapshot(),writes=f.weights(),hp=[],life=[]
 const read=(x,key)=>x[model.tokens.length+model.keys.indexOf(key)]
 f.examine(model.display.holds,(branch,x)=>{
   hp.push(read(x,'maxHP'))
   return v=>{life[model.display.holds.indexOf(branch)]=read(v,'life')}
 })
 assert.deepEqual(hp,[44,30,21])
 assert.deepEqual(f.snapshot(),before)
 assert.deepEqual(f.weights(),writes)
 assert.throws(()=>f.examine([0]),/Invalid probe/)
 let v=f('launch')
 while(v.clock&&!v.lost)v=f('step')
 assert.equal(life[1],v.life)
}


// Every offered response in the winning column must reproduce its private
// forecast when played for real. Shopping cannot revise a committed wave.
for(const mode of [0,1,2,3]){
 const f=fixture({mode,wave:6,limit:mode?1:0,seen6:mode?1:0,forecast:1,pending:1,
   count:8,maxHP:38,cash:130,lastType:2,seen2:1,seen3:1,t12:1,kind12:1,t5:1,kind5:2})
 const saved=f.snapshot(),s=f('deal')
 assert.ok(s.formation>=1&&s.formation<=3)
 assert.equal(s.cash,130)
 const iris=createCell(model)
 iris.restore(f.snapshot())
 for(const action of [...model.attacks,...model.attacks]){
   const v=iris(action)
   assert.equal(v.count*v.maxHP+v.bonusHP+v.speedCost+v.gapCost,8*38)
   assert.equal(v.maxHP,s['hp'+model.attacks.indexOf(action)])
   assert.equal(v.t12,s.t12)
 }
 assert.equal(s.maxHP,s['hp'+(s.formation-1)])
 assert.equal(s.count*s.maxHP+s.bonusHP+s.speedCost+s.gapCost,8*38)
 assert.equal(f.trials.length,(s.response2?15:12)+[0,6,9,12][mode])
 assert.equal(!!s.response2,mode<2)
 const restored=createCell(model)
 restored.restore(saved)
 assert.deepEqual(restored('deal'),s)
 // The browser yields between branches. The observer must see exactly the
 // three no-purchase trajectories, without affecting inference or writes.
 const staged=createCell(model)
 staged.restore(saved)
 const finals=[],counts=[]
 const it=staged.stages('deal',(branch,x)=>{
   const k=model.display.holds.indexOf(branch)
   if(k<0)return
   counts[k]=0
   return values=>{
     counts[k]++
     finals[k]=values[model.tokens.length+model.keys.indexOf('life')]
   }
 })
 let step=it.next(),branches=0
 while(!step.done){branches++;step=it.next()}
 assert.equal(branches,f.trials.length)
 assert.deepEqual(step.value,s)
 assert.deepEqual(staged.weights(),f.weights())
 assert.equal(counts.length,3)
 for(let k=0;k<3;k++){
   assert.ok(counts[k]>0)
   assert.equal(finals[k],Math.max(0,Math.floor((s['trialScore'+5*k]-1)/1000)))
 }
 const start=f.snapshot()
 for(let j=0;j<5;j++){
   const code=s['response'+(j-1)]
   if(j&&(!code||!s['buy'+(code%100-1)]))continue
   const branch=createCell(model)
   branch.restore(start)
   if(j){
     const tower=model.towers[Math.floor(code/100)-1]
     const purchased=branch(tower.name+(code%100-1))
     assert.equal(purchased.cash,s.cash-tower.cost[0])
     for(const key of ['count','maxHP','bonusHP','runners','speedCost','gapCost'])assert.equal(purchased[key],s[key])
     assert.equal(purchased.formation,s.formation)
   }
   let v=branch('launch')
   while(v.clock&&!v.lost)v=branch('step')
   assert.equal(v.projection,s['trialScore'+(5*(s.formation-1)+j)])
 }
 assert.deepEqual(f.snapshot(),start)
}
{
 const f=fixture({mode:2,wave:7,forecast:1,pending:1,count:16,life:1,maxHP:200,cash:0})
 const s=f('deal')
 assert.equal(f.trials.length,12)
 assert.equal(s.fallback,1)
 assert.equal(s.formation,1)
 assert.equal(s.response0,0)
 const g=createCell(model)
 g('reset');g('Hard');g('gentle');g('guidedSites');g('practiceWave');g('Basic9')
 assert.equal(g('randomSites').assistance,1)
 assert.equal(g('gentle').gentleMode,1)
 let v=g('launch')
 while(v.clock&&!v.lost)v=g('step')
 assert.equal(v.known,0)
}
console.log('Director counterfactual parity, eligibility, fallback, controls and commitment passed')

// Same planning snapshot, same discovery biases, only the remembered site
// differs. Re-run the committed prediction manually to verify trial parity.
{
 const game=createCell(model)
 const opening=game('reset')
 for(const t of ['Hard','seed3','Basic0','launch'])game(t)
 let v
 do{v=game('step')}while(v.clock)
 const saved=game.snapshot()
 for(const [site,expected] of [[11,3],[12,1]]){
   let memory=blankProfile(model)
   for(let i=0;i<3;i++)memory=learnProfile(model,memory,'Basic'+site,opening)
   game.restore(saved)
   game.loadProfile(memory)
   const s=game('deal')
   assert.equal(s.formation,expected)
   assert.ok(game.trials.length>=15)
   for(let i=0;i<3;i++)assert.equal(model.tokens[s['echoAction'+i]],'Basic'+site)
   const action=createDefender(model,'echo',memory)(s)
   assert.equal(action,'Basic'+site)
   assert.equal(game(action).paidOrder,1)
   assert.equal(game(action).paidOrder,0)
   let end=game('launch')
   while(end.clock&&!end.lost)end=game('step')
   assert.equal(end.projection,s['echoScore'+(expected-1)])
   assert.deepEqual(game.snapshot().memory,memory)
 }
 console.log('Same Hard board, remembered B3 selects Rush, C3 selects Spaced. Echo trial parity passed')
}

// A replay reproduces human updates in input order. Private Echo orders
// cannot teach the real profile or use lessons from later in the wave.
{
 const f=createCell(model),archive=createReplay(model,f)
 let state,weights=blankProfile(model)
 function issue(t,lesson=false){
   const before=state
   state=f(t)
   if(lesson){
     assert.equal(state.paidOrder,1)
     weights=learnProfile(model,weights,t,before)
     f.loadProfile(weights)
   }
   if(state.pending)state=f('deal')
   archive.record(t,before,state,'human',null,lesson)
 }
 issue('reset');issue('Normal');issue('seed0')
 issue('Basic12',true);issue('launch');issue('Basic7',true)
 while(state.clock&&!state.lost)issue('step')
 const tape=archive.records[0],end=f.snapshot()
 assert.deepEqual(tape.lessons,[0,2])
 assert.deepEqual(archive.replay(tape).at(-1).state,state)
 assert.equal(archive.replay(tape,'echo')[1].action,'Basic9')
 assert.throws(()=>archive.fork(tape,tape.inputs.length),RangeError)
 for(const at of [0,2,4]){
   const player=archive.fork(tape,at)
   assert.deepEqual(player.state,archive.replay(tape)[at].state)
   assert.throws(()=>player.send('reset'))
   if(!at){player.send('Basic7');player.send('launch')}
   let result
   while(!result)result=player.send('step')
   assert.deepEqual(result.lessons,tape.lessons.filter(i=>i<at))
   assert.deepEqual(archive.replay(result).at(-1).state,player.state)
   if(at===4)assert.deepEqual(result.end,end)
   else assert.notDeepEqual(result.end,end)
   assert.throws(()=>player.send('step'))
 }
 for(const k of [0,1,2]){
   const attacker=archive.attack(tape,k)
   const v=attacker.state
   assert.equal(v.formation,k+1)
   assert.equal(v.count*v.maxHP+v.bonusHP+v.speedCost+v.gapCost,40)
   assert.equal(v.t12,1)
   assert.throws(()=>attacker.send('Basic7'))
   attacker.send('launch')
   let result
   while(!result)result=attacker.send('step')
   assert.deepEqual(result.inputs.slice(0,4),['Basic12','launch','Basic7','step'])
   assert.deepEqual(archive.replay(result).at(-1).state,attacker.state)
   assert.ok(attacker.state.furthest>0)
   if(k+1===archive.replay(tape)[0].state.formation){
     assert.equal(attacker.state.life,state.life)
     assert.equal(attacker.state.furthest,state.furthest)
   }
 }
 assert.deepEqual(archive.records,[tape])
 assert.equal(createDefender(model,'echo',weights)(createCell(model)('reset')),'Basic12')
 assert.deepEqual(f.snapshot(),end)
 console.log('Human lesson replay, persistent opening and private Echo isolation passed')
}

// Control every input except the last revealed formation. Matching the last action
// alone cannot reproduce these two different predictions.
{
 const board={...createCell(model)('reset'),wave:5,t1:1,kind1:1,buy1:0,seen2:1,seen3:1,cash:100}
 const spaced={...board,lastFormation:1},rush={...board,lastFormation:3}
 const fresh=createDefender(model,'responsive')
 assert.equal(fresh(spaced),fresh(rush))
 let weights=learnProfile(model,blankProfile(model),'Basic9',spaced)
 weights=learnProfile(model,weights,'Splash9',rush)
 const echo=createDefender(model,'echo',weights)
 assert.equal(echo(spaced),'Basic9')
 assert.equal(echo({...spaced,formation:3,count:16,maxHP:999,runners:16}),'Basic9')
 assert.equal(echo(rush),'Splash9')
 assert.notEqual(echo({...rush,buy9:0}),'Splash9')
 assert.equal(echo({...rush,cash:0}),'launch')
 assert.equal(echo.hasChoice,false)
 console.log('Context-dependent prediction and legal action masking passed')
}

// Save across waves. New Flak research must leave Harvest for sale,
// and an alternate replay must purchase the specific replacement.
{
 const f=createCell(model),lab=createReplay(model,f)
 let s
 function act(t){
   const before=s
   s=f(t)
   if(s.pending)s=f('deal')
   lab.record(t,before,s)
 }
 function wave(){
   act('launch')
   while(s.clock&&!s.lost)act('step')
 }
 for(const t of ['reset','Hard','seed0','Basic12','Basic13'])act(t)
 wave();wave()
 act('Impact13')
 assert.equal(s.offerHarvest12,1)
 assert.equal(s.offerFlak12,0)
 assert.ok(s.cash<s.price12)
 act('Harvest12')
 assert.equal(s.paidOrder,0)
 wave()
 assert.equal(s.offerFlak12,1)
 assert.equal(s.offerHarvest12,1)
 const before=s
 act('Harvest12')
 assert.equal(s.mint12,1)
 assert.equal(s.cash,before.cash-before.price12)
 wave()
 const tape=lab.records[0]
 assert.equal(lab.replay(tape)[1].state.mint12,1)
 const fork=lab.replay(tape,{index:0,action:'Flak12'})[1].state
 assert.equal(fork.flak12,1)
 assert.equal(fork.mint12,0)
 console.log('Harvest survives saving and Flak discovery. Named upgrade replay and fork passed')
}

// Every generated roster can be reproduced in the editor. Compare real
// spawns, not only the HUD, including the 50,400-point upper bound.
{
 const e=model.editor,indices=Array.from({length:16},(_,j)=>j)
 const entrants=model.slots.flatMap((slot,i)=>slot.prev===null?[i]:[])
 const roster=v=>indices.slice(0,v.count).map(j=>[v['unitHP'+j],v['sprint'+j]])
 const diversity=new Set()
 for(const [count,maxHP,rng,mode,seen1,intent] of [[8,38,737,2,1,1],[14,3600,81,3,0,2],[9,29,99,1,0,1]]){
   const f=fixture({count,maxHP,rng,mode,seen1,intent,life:30,wave:7,pending:1,forecast:1})
   const live=f('deal'),snap=f.snapshot()
   for(const [k,action] of model.attacks.entries()){
     const v=f(action)
     diversity.add(v.count-count)
     assert.equal(v.maxHP,live['hp'+k])
     if(k+1===live.formation)assert.deepEqual(roster(v),roster(live))
     const expected=roster(v)
     let edited=f(e.gap[(k+1)%3])
     edited=f(e.size[edited.canAdd?1:0])
     edited=f(e.gap[k])
     edited=f(e.size[edited.count<v.count?1:0])
     assert.equal(edited.count,v.count)
     for(let i=1;i<v.count;i++)edited=f(e.delay[(i-1)*5+v['delay'+i]-1])
     for(let i=0;i<v.count;i++)if(edited['sprint'+i]!==v['sprint'+i])edited=f(e.speed[i])
     if(v.focusUnit)f(e.focus[v.focusUnit-1])
     edited=f(e.share[v.shareHP])
     assert.deepEqual(roster(edited),expected)
     for(const direction of [0,1]){
       for(let i=0;i<16;i++)edited=f(e.size[direction])
       assert.equal(edited.count,direction?16:1)
       assert.equal(edited[direction?'canAdd':'canRemove'],0)
     }
     for(let i=0;i<edited.count;i++){
       if(!edited['sprint'+i])edited=f(e.speed[i])
       assert.equal(edited['sprint'+i],Number(!!seen1||intent===2&&edited['arrival'+i]>=4))
     }
     f(e.focus[2])
     edited=f(e.share[2])
     const units=roster(edited)
     assert.equal(edited.peakHP,units[2][0])
     assert.equal(edited.minHP,Math.min(...units.map(([hp])=>hp)))
     assert.ok(edited.minHP>0)
     assert.equal(units.reduce((sum,[hp,fast])=>sum+hp+3*fast,edited.gapCost),count*maxHP)
     let state=f('launch')
     const actual=[]
     while(state.clock){
       const prior=state.clock
       state=f('step')
       if(state.clock<=prior)continue
       entrants.forEach((id,lane)=>{if(state['h'+id]){
         assert.equal(prior,edited['arrival'+actual.length]+1)
         actual.push([state['h'+id],lane])
       }})
     }
     assert.deepEqual(actual,units)
     f.restore(snap)
   }
 }
 assert.ok(diversity.size>=3)
 console.log('Generated and edited rosters, runner gates, HP allocation and actual arrivals passed')
}

// Roles share one wave allowance. A setup token cannot
// change roles during play. Each lineup gets the same points after Echo
// commits to its orders, and a fresh reset must restore defense rules.
{
 const totals=[]
 for(const mode of modes){
   const f=createCell(model),echo=createDefender(model,'echo')
   f('reset')
   f('assault')
   f(mode)
   const start=f('seed0')
   assert.equal(start.invading,1)
   let v=start
   while(!v.clock)v=f(echo(v))
   assert.ok(v.cash<start.cash)
   while(v.clock&&!v.lost)v=f('step')
   assert.equal(v.pending,1)
   v=f('deal')
   const budget=v.budgetCount*v.budgetHP
   totals.push(v.budgetHP)
   for(const attack of model.attacks){
     v=f(attack)
     assert.equal(v.count*v.maxHP+v.bonusHP+v.speedCost+v.gapCost,budget)
   }
   assert.equal(f('reset').invading,0)
   f('launch')
   assert.equal(f('assault').invading,0)
 }
 assert.deepEqual(totals,[15,15,15,15])
 console.log('Attacker difficulty, Echo purchases, equal budgets and role reset passed')
}

// The entire budget must survive a solo spawn, a silent interval and
// movement through the HP state gates. The first spawn has no gap.
{
 const f=fixture({wave:7,life:6,mode:2,pending:1,forecast:1,count:14,maxHP:3600,seen1:1})
 f('deal')
 const solo=f('countTo1')
 assert.deepEqual([solo.count,solo.unitHP0,solo.speedCost,solo.gapCost],[1,50400,0,0])
 assert.equal(f('removeUnit').count,1)
 let v=f('launch')
 while(v.clock){
   v=f('step')
   if(v.clock)assert.equal(Math.max(...model.slots.map((_,j)=>v['h'+j])),50400)
 }
 assert.equal(v.life,5)
}
{
 const f=createCell(model)
 f('reset')
 f('attackRegular')
 f('delay1by1')
 f('delay2by5')
 const v=f('delay3by2')
 assert.deepEqual([v.arrival0,v.arrival1,v.arrival2,v.arrival3],[0,1,6,8])
 assert.equal(v.gapCost,5)
 assert.equal(v.count*v.maxHP+v.bonusHP,35)
 assert.equal(f('gapRegular').gapCost,0)
 f('countTo16')
 f('gapRush')
 for(let j=1;j<=9;j++)f('delay'+j+'by1')
 const rejected=f('delay10by1')
 assert.equal(rejected.overBudget,1)
 assert.equal(rejected.delay10,2)
 assert.equal(rejected.minHP,1)
 assert.equal(rejected.gapCost,24)
}
console.log('Solo 50,400 HP, independent spacing and minimum HP checks passed')

// The smallest search pool alone must be able to generate every count.
// The solo case also checks the opening is actually selected by Iris.
{
 const counts=new Set(),gaps=new Set(),f=createCell(model)
 for(const i of [0,1,2,3,4,5,8,10,11,15,28,38]){
   f('reset')
   const v=f('seed'+i)
   if(i===15)assert.deepEqual([v.count,v.unitHP0],[1,40])
   for(const action of model.attacks){
     const option=f(action)
     counts.add(option.count)
     for(let j=1;j<option.count;j++)gaps.add(option['delay'+j])
   }
 }
 assert.equal(counts.size,16)
 assert.equal(gaps.size,5)
 console.log('Wave one offers all 16 headcounts and all five intervals across seeds')
}

// Echo compares the same three hypothetical attacks per enabled shopping policy.
function shopping(mode,fields={}){
 const f=createCell(model)
 for(const token of ['reset','assault',mode,'seed0'])f(token)
 const snap=f.snapshot()
 for(const [key,value] of Object.entries(fields)){
   assert.ok(model.keys.includes(key),key)
   snap.state[model.keys.indexOf(key)]=value
 }
 f.restore(snap)
 const before=f.snapshot(),weights=f.weights(),it=f.plan()
 let step,n=0
 while(!(step=it.next()).done){
   assert.deepEqual(f.weights(),weights)
   n++
 }
 assert.deepEqual(f.snapshot(),before)
 const {plans,orders,winner,scores}=step.value
 assert.equal(plans.length,modes.indexOf(mode)+1)
 assert.equal(n,3*plans.length)
 assert.equal(winner,scores.indexOf(Math.max(...scores)))
 assert.deepEqual(orders,plans[winner])
 for(const token of model.attacks){
   f.restore(before)
   f(token)
   for(const order of orders)assert.equal(f(order).paidOrder,1,order)
 }
 return step.value
}
const openers=modes.map(mode=>shopping(mode))
assert.notDeepEqual(openers[0].orders,openers[1].orders)
function shoppingBoard(cash,hp,rng){
 const fields={cash,life:6,wave:4,budgetCount:8,count:8,maxHP:hp,budgetHP:hp,rng,seen0:1}
 for(const i of [9,14])Object.assign(fields,{['kind'+i]:1,['t'+i]:1,['buy'+i]:0,['offerImpact'+i]:1,['price'+i]:60})
 return fields
}
assert.deepEqual(shopping('Extreme',shoppingBoard(60,20,11)).orders,['Impact9'])
for(const [cash,hp,rng,k] of [[85,50,172,1],[110,80,448,2],[100,65,310,3]]){
 const board={...shoppingBoard(cash,hp,rng),...(k===1?{lastCount:8,lastFormation:2}:{}),seen1:1,seen2:1,seen3:1,offerFlak9:1,offerFlak14:1}
 const {winner,scores}=shopping('Extreme',board)
 assert.equal(winner,k)
 assert.ok(scores[k]>Math.max(...scores.slice(0,k))+300)
}
