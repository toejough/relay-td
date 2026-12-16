import './weights.js'
import './cell.js'
import assert from 'node:assert/strict'
const send=createCell(model), initial=send('reset')
assert.equal(initial.cash,100)
assert.deepEqual(send('step'),initial)
assert.equal(send('launch').wave,1)
assert.equal(send('launch').wave,1)
assert.equal(send('step').h49,10)
for(let i=0;i<86;i++) send('step')
assert.equal(send('step').lost,1)
assert.deepEqual(send('reset'),initial)
send('Sniper5')
assert.equal(send('Basic6').t6,0)
assert.equal(send('Splash5').kind5,2)
send('reset')

// Seed a controlled board by changing only the test copy's reset biases.
function board(values){
  const fixture=structuredClone(model)
  for(const [key,value] of Object.entries(values)){
    const node=fixture.outputs[fixture.keys.indexOf(key)]
    fixture.rows[node-fixture.keys.length-fixture.tokens.length].splice(-1,1,value)
  }
  return fixture
}
function stepFrom(values){
  const act=createCell(board({clock:2,...values}))
  act('reset')
  return act('step')
}
// Runner slot 50 is at cell 2, one behind the tank.
const pass=createCell(board({clock:2,h50:10,h3:60,tank3:1}))
pass('reset')
let paired=pass('step')
assert.equal(paired.h51,10)
assert.equal(paired.h4,60)
assert.equal(paired.tank4,1)
paired=pass('step')
assert.equal(paired.h52,10)
assert.equal(paired.h5,60)
assert.equal(paired.tank5,1)
assert.equal(paired.tank4,0)
const blast=stepFrom({h51:10,h4:60,tank4:1,h5:25,t6:1,kind6:3})
assert.equal(blast.cash,108)
assert.equal(blast.h52,0)
assert.equal(blast.h5,48)
assert.equal(blast.tank5,1)
assert.equal(blast.h6,13)
assert.equal(blast.tank6,0)
assert.equal(stepFrom({h4:25,t6:1,kind6:2}).cash,112)
assert.equal(stepFrom({h4:60,tank4:1,t6:3,kind6:2}).cash,125)
assert.equal(stepFrom({h48:25,h73:10}).life,4)
assert.equal(stepFrom({h48:25,h73:10,life:1}).lost,1)
// Inspect actual spawn registers for every possible plan. Give the fixture
// extra lives so we can observe late spawns even on an empty board.
for(const [w,wave] of model.waves.entries()){
  for(const [k,plan] of wave.plans.entries()){
    const act=createCell(board({life:50,wave:w+1,clock:1,plan:k}))
    let state=act('reset'), hp=0, pace=0
    const seen=[]
    for(let n=0;n<120&&state.clock;n++){
      state=act('step')
      assert.ok(!(state.h49&&state.h0))
      if(!state.h49&&!state.h0)continue
      const type=state.h49?0:state.tank0?2:1
      seen.push(type)
      const health=state.h49||state.h0
      assert.equal(health,[10,25,60][type])
      hp+=health
      pace+=[2,1,1][type]
    }
    assert.equal(state.clock,0)
    assert.deepEqual(seen,plan.order)
    assert.deepEqual([hp,pace],[plan.hp,plan.pace])
    assert.ok(hp<=wave.health&&pace<=wave.speed)
    assert.equal(state.life,50-seen.length)
    assert.deepEqual([state.memory0,state.memory1,state.memory2],Array(3).fill(w?40:80))
  }
}

// Pad 6 is at (5,3). Targets at distances 1, 3, 5 and 6.
for(const [k,name,cost,power,rate,targets] of [
  [1,'Basic',[50,60,80],10,2,[6]],
  [2,'Sniper',[100,120,160],25,3,[8]],
  [3,'Splash',[85,105,140],12,2,[4,6]]
]){
  const fixture=board({cash:500,h4:100,h6:100,h8:100,h9:100})
  for(let tier=1;tier<=3;tier++){
    let fired
    const act=createCell(fixture,v=>{fired=fixture.shots.filter(([,,n])=>v[n]).map(([,j])=>j)})
    act('reset')
    let s=act(name+'6')
    for(let i=1;i<tier;i++)s=act('Basic6')
    assert.equal(s.kind6,k)
    assert.equal(s.cash,500-cost.slice(0,tier).reduce((a,b)=>a+b))
    if(tier===3)assert.deepEqual(act('Splash6'),s)
    act('launch')
    s=act('step')
    assert.deepEqual(fired.sort(),targets)
    for(const j of [4,6,8,9])assert.equal(s['h'+(j+1)],100-(targets.includes(j)?power*tier:0))
    for(let i=1;i<rate;i++){act('step');assert.deepEqual(fired,[])}
    act('step')
    assert.ok(fired.length)
  }
}
function play(actions){
  const act=createCell(model)
  let s=act('reset')
  for(const action of actions) s=act(action)
  s=act('launch')
  while(s.clock&&!s.lost)s=act('step')
  return s
}
// Same cost, kind, tier and wave. Only placement changes the observed outcomes.
assert.equal(play(['Sniper5']).plan,0)
assert.equal(play(['Sniper12']).plan,1)
assert.equal(play(['Basic5','Basic9']).plan,2)
assert.equal(play(['Basic5']).memory2,80)
let s=send('reset')
const history=[]
const layout=[5,9,7,12,14,10,8,6]
for(let w=0;w<6;w++){
  const k=0
  for(let j=0;j<12;j++){
    const pad=layout.find(i=>s['kind'+i]===k+1&&s['t'+i]<3&&
      model.towers[k].cost[s['t'+i]]<=s.cash)??layout.find(i=>!s['kind'+i])
    if(pad===undefined)break
    const cash=s.cash
    s=send(model.towers[k].name+pad)
    if(s.cash===cash)break
  }
  s=send('launch')
  history.push(s.plan)
  for(let j=0;j<110&&s.clock;j++){
    s=send('step')
    if(s.clock)assert.equal(s.plan,history.at(-1))
  }
  assert.equal(s.clock,0)
  assert.ok(s.life>0)
}
assert.ok(new Set(history).size>1)
assert.equal(s.won,1)
assert.deepEqual(send('launch'),s)
assert.deepEqual(send('reset'),initial)
console.log('Passed tower, enemy, adaptation, budget, economy, win, loss and reset checks')

// Verify that reinforcements are real enemies and the totals match the preview.
for(const [k,roster] of model.extras.entries())for(let extra=1;extra<=roster.length;extra++){
  const f=createCell(board({clock:1,wave:6,life:50,plan:k,extra,armorR:150,armorS:300}))
  const plan=model.waves[5].plans[k]
  let a=f('reset'), hp=0, speed=0
  for(let n=0;n<120&&a.clock;n++){
    a=f('step')
    hp+=a.h49+a.h0
    speed+=2*Number(a.h49>0)+Number(a.h0>0)
  }
  assert.equal(a.clock,0)
  assert.equal(hp,plan.hp+roster.slice(0,extra).reduce((n,t)=>n+(t?300:150),0))
  assert.equal(speed,plan.pace+roster.slice(0,extra).reduce((n,t)=>n+(t?1:2),0))
  assert.equal(a.life,50-plan.order.length-extra)
}
const allowance=s=>[s.plan,s.extra,s.armorR,s.armorS]
const f=createCell(model)
f('reset')
f('Sniper12')
let a=f('launch')
while(a.clock)a=f('step')
assert.equal(a.extra,4)
assert.deepEqual(allowance(f('Sniper7')),allowance(a))
assert.deepEqual(allowance(f('launch')),allowance(a))
assert.deepEqual(allowance(f('reset')),[0,0,0,0])
assert.equal(stepFrom({mode:1,wave:5,clock:60,life:1}).extra,0)
assert.equal(stepFrom({wave:5,clock:60,life:1}).extra,1)
assert.equal(stepFrom({mode:2,wave:5,clock:60,life:1}).extra,2)
assert.equal(stepFrom({wave:5,clock:60,life:2}).extra,2)
assert.equal(stepFrom({wave:5,clock:60,life:6}).extra,4)
console.log('Passed adaptive budget checks')
for(const [k,mode] of model.modes.entries()){
  const act=createCell(model)
  act('reset')
  assert.equal(act(mode).mode,k)
  act('launch')
  assert.equal(act(model.modes[(k+1)%3]).mode,k)
}
for(const [k,t] of model.towers.entries()){
  for(let plan=0;plan<3;plan++){
    const act=createCell(board({wave:4,plan,cash:300}))
    act('reset')
    const built=act(t.name+'1')
    assert.equal(built.cash,300-t.cost[0])
    assert.equal(built.plan,plan)
    assert.equal(act(t.name+'1').cash,300-t.cost[0]-t.cost[1])
    assert.equal(stepFrom({wave:4,plan,h4:100,t6:1,kind6:k+1}).h5,100-t.damage)
  }
}
console.log('Passed difficulty lock and unchanged tower costs and damage')

// Endless uses the same tower cell but no victory transition.
const ongoing=stepFrom({infinite:1,wave:6,clock:100,life:6})
assert.equal(ongoing.clock,0)
assert.equal(ongoing.won,0)
assert.equal(ongoing.scale,7)
assert.equal(stepFrom({wave:6,clock:100}).won,1)
const roll=values=>stepFrom({wave:9,infinite:1,clock:100,...values})
assert.ok(roll({breaches:3}).heat<roll({}).heat)
assert.ok(roll({mode:1}).heat<roll({mode:2}).heat)
const events=new Set(),routes=new Set()
for(let i=0;i<64;i++){
  const a=roll({rng:15*i+7})
  events.add(roll({rng:15*i+7,life:2,breaches:2}).event);events.add(a.event);routes.add(a.route)
  assert.ok(a.rng>=0&&a.rng<1024)
}
assert.equal(events.size,4)
assert.equal(routes.size,3)
for(const [route,cells] of model.routes.entries()){
  assert.deepEqual(cells.at(-1),[15,8])
  for(const [i,[x,y]] of cells.entries()){
    assert.ok(!model.pads.some(([a,b])=>a===x&&b===y))
    if(i)assert.equal(Math.abs(x-cells[i-1][0])+Math.abs(y-cells[i-1][1]),1)
  }
  const exit=stepFrom({route,['h'+(cells.length-1)]:1,['h'+(49+(cells.length-1)/2)]:1})
  assert.equal(exit.life,4)
  assert.ok(model.slots.every((_,i)=>!exit['h'+i]))
}
assert.equal(stepFrom({route:2,h14:25,t9:1,kind9:1}).h15,25)
assert.equal(stepFrom({route:0,h14:25,t9:1,kind9:1}).h15,15)
const phase=stepFrom({event:1,h51:10,shield51:1,t6:1,kind6:1})
assert.equal(phase.h52,10)
assert.equal(phase.shield52,0)
assert.equal(stepFrom({event:1,clock:1,wave:1}).shield49,1)
assert.equal(stepFrom({event:2,h3:18}).h4,21)
assert.equal(stepFrom({event:2,h3:24}).h4,25)
assert.equal(stepFrom({event:2,h3:18,tank3:1}).h4,18)
assert.equal(stepFrom({event:3,h4:10,t6:1,kind6:1}).cash,124)
for(const [cash,life,clock,expected] of [[118,5,0,6],[117,5,0,5],[118,6,0,6],[118,5,1,5]]){
  const act=createCell(board({wave:1,cash,life,clock,infinite:1}))
  act('reset')
  const v=act('repair')
  assert.equal(v.life,expected)
  assert.equal(v.cash,cash-(expected-life)*118)
}
const late=createCell(board({wave:100,infinite:1,units:999,thousands:999,cash:3000}))
late('reset')
assert.equal(late('launch').millions,1)
assert.deepEqual(late('reset').units,999)
console.log('Passed endless routes, events, repair, difficulty and counter checks')
