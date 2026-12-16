import './weights.js'
import './cell.js'
import assert from 'node:assert/strict'
function fresh(seed,mode){
  const f=createCell(model)
  f('reset');f(mode);f('seed'+seed)
  const init=f('evolution')
  assert.equal(init.pending,1)
  assert.equal(f('launch').clock,0)
  return f
}
const draft=s=>[s.site0,s.site1,s.site2,s.part0,s.part1,s.part2]
for(const mode of model.modes){
 const runs=[]
 for(let seed=0;seed<8;seed++){
  const f=fresh(seed,mode)
  let s=f('draft')
  assert.deepEqual(draft(s),draft(fresh(seed,mode)('draft')))
  assert.equal(s.cash,100)
  assert.equal(s.life,6)
  const sites=draft(s).slice(0,3)
  assert.equal(new Set(sites).size,3)
  assert.equal(f('Basic'+model.pads.findIndex((_,j)=>!sites.includes(j+1))).cash,100)
  assert.ok(f.weights().every(x=>x===0))
  while(!s.lost&&s.units<10){
    if(s.pending)s=f('draft')
    const before=draft(s)
    for(let j=0;j<4;j++){
      const places=before.slice(0,3).map(x=>x-1).filter(i=>i>=0&&!s['t'+i])
      const id=places.sort((i,j)=>Math.abs(model.pads[i][1]-5)-Math.abs(model.pads[j][1]-5))[0]
      if(id===undefined||s.cash<50)break
      const k=s.cash>=100?1:s.cash>=85?2:0
      s=f(model.towers[k].name+id)
      assert.equal(s['kind'+id],k+1)
      assert.deepEqual(draft(s),before)
    }
    assert.ok(f.weights().some(x=>x>0))
    s=f('launch')
    assert.ok(s.clock)
    const cash=s.cash
    assert.equal(f('Basic5').cash,cash)
    for(let i=0;i<120&&s.clock&&!s.lost;i++)s=f('step')
    assert.ok(s.pending||s.lost)
    assert.ok(s.plate<=4&&s.pack<=3)
  }
  runs.push(s.units)
  f('reset')
  assert.ok(f.weights().every(x=>x===0))
 }
 console.log(mode,runs)
}

// Each Easy forecast must equal the result of buying the winner and
// playing out the committed formation with no further interventions.
for(const seed of [0,7,11,21]){
  for(let k=0;k<3;k++){
    const f=fresh(seed,'Relaxed')
    const s=f('draft')
    assert.equal(f.trials.length,9)
    const expected=Math.max(...f.trials.slice(k*3,k*3+3).map(t=>t.score))
    f(model.towers[k].name+(s['site'+k]-1))
    let v=f('launch')
    for(let n=0;n<120&&v.clock&&!v.lost;n++)v=f('step')
    assert.equal(v.fitness,expected)
  }
}
for(const [mode,cost,trials] of [['Relaxed',0,9],['Standard',20,3],['Expert',40,0],['scarce',0,0]]){
  const f=fresh(37,mode)
  const s=f('draft')
  assert.equal(f.trials.length,trials)
  assert.ok(Object.values(s).every(Number.isFinite))
  assert.equal(draft(s).slice(0,3).filter(Boolean).length,mode==='scarce'?2:3)
  const v=f('reroll')
  assert.equal(v.cash,100-cost)
  assert.equal(v.pending,Number(mode!=='scarce'))
  const next=f('draft')
  assert.equal(next.rng,s.rng)
  assert.equal(f('reroll').cash,next.cash)
  assert.equal(next.plate,s.plate)
  assert.equal(next.pack,s.pack)
}
// Give a fixture sufficient gold to test stacking without playing a wave.
function fixture(values){
  const copy=structuredClone(model)
  for(const [key,value] of Object.entries(values)){
    copy.rows[copy.outputs[copy.keys.indexOf(key)]-copy.keys.length-copy.tokens.length].splice(-1,1,value)
  }
  const f=createCell(copy)
  f('reset')
  return f
}
const splice=fixture({forge:1,infinite:1,part0:1,part1:2,part2:3,site0:7,cash:500})
splice('Basic6')
splice('Sniper6')
const final=splice('Splash6')
assert.equal(final.kind6,1)
assert.equal(final.t6,3)
assert.equal(final.cash,310)
assert.equal(final.m6_0+final.m6_1+final.m6_2,3)
assert.equal(splice.weights().filter(Boolean).length,3)
const battle={wave:1,infinite:1,forge:1,clock:2,h51:100,t6:1,kind6:1}
function hit(mods){return fixture({...battle,...mods})('step')}
assert.equal(hit({m6_0:1}).h52,86)
assert.equal(hit({m6_1:1}).h52,80)
assert.equal(hit({m6_2:1}).cash,101)
assert.equal(hit({m6_3:2}).h52,90)
assert.equal(hit({m6_3:2,t5:1,kind5:1,cd5:1}).h52,82)
assert.equal(hit({m6_6:2,cash:99}).h52,82)
assert.equal(hit({plate:3}).h52,93)
assert.equal(hit({pack:2,h3:25}).h52,92)
assert.equal(hit({}).h52,90)
console.log('Forecast replay, redraw limits, isolation, modules and adaptive defenses passed')

const full=fixture({forge:1,infinite:1,pending:1,mode:1,cash:200,
  ...Object.fromEntries(model.pads.flatMap((_,i)=>[['t'+i,1],['kind'+i,1]]))})
full('step') // Evaluate the injected board before asking for a search.
const offers=full('draft')
assert.deepEqual(draft(offers).slice(0,3),[0,0,0])
assert.equal(full.trials.length,9)
assert.equal(full('Splash29').t29,2)
console.log('Full-board upgrades passed')
