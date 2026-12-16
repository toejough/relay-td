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
 assert.equal(f('A5').t5,1)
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
assert.equal(f('step').branch6,3)
assert.equal(f('B6').pierce6,1)
assert.equal(f('A6').t6,2)
f=fixture({...basic,h4:10,h5:10,max5:10})
assert.equal(f('step').branch6,2)
assert.equal(f('B6').fork6,1)
f=fixture({...basic,t6:2,fork6:1,h4:20,h5:20})
assert.equal(f('step').h5,15)
f=fixture({...basic,t6:2,pierce6:1,h4:20,h5:6})
assert.equal(f('step').h5,16)
f=fixture({...basic,t6:2,impact6:1,h4:20})
assert.equal(f('step').h5,4)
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
