import assert from 'node:assert/strict'
import {factory} from './factory.mjs'

function audit(storage,power){
  const {orders,cell}=factory({storage,power})
  const run=cell(),replay=cell()
  const start=run('reset')
  assert.deepEqual(start,replay('reset'))
  const openings=new Map()
  let checks=0
  function visit(before,path,cut){
    if(path.length===4){
      const key=path.slice(0,2).join(' ')
      if(!openings.has(key))openings.set(key,{early:0,open:[],cut:[]})
      const group=openings.get(key)
      group[cut?'cut':'open'].push(before.bodies)
      return
    }
    const snap=run.snapshot()
    for(const {token,access,mine,make} of orders){
      const reachable=!cut||path.length<2
      if(access!==reachable)continue
      run.restore(snap)
      const after=run(token)
      // Independent test oracle, never used for inference.
      const work=mine+make
      const legal=work<=3&&work<=before.energy&&mine<=before.stock&&(access||!mine)
        &&make<=before.store&&before.store+mine-make<=storage
      assert.equal(after.ok,+legal)
      checks++
      replay('reset')
      for(const input of path)replay(input)
      assert.deepEqual(replay(token),after)
      if(!after.ok){
        assert.deepEqual(after,{...before,ok:0})
        continue
      }
      const {stock,store,progress,bodies,energy}=after
      assert.equal(after.tick,path.length+1)
      assert.equal(stock,before.stock-mine)
      assert.equal(store,before.store+mine-make)
      assert.equal(stock+store+progress+3*bodies,6)
      assert.equal(energy,before.energy-work)
      assert.equal(energy+6-stock+progress+3*bodies,power)
      assert.ok(progress>=0&&progress<3&&store<=storage)
      const branch=[...path,token]
      visit(after,branch,cut)
      if(branch.length===2)openings.get(branch.join(' ')).early=bodies
    }
  }
  for(const cut of [false,true]){run('reset');visit(start,[],cut)}
  const stats={}
  for(const [name,groups] of [['all',[...openings.values()]],['early',[...openings.values()].filter(g=>g.early)]]){
    const row=stats[name]={openings:groups.length}
    if(!groups.length)continue
    for(const condition of ['open','cut']){
      const outcomes=groups.flatMap(g=>g[condition])
      row[condition]={paths:outcomes.length,best:Math.max(...outcomes)}
    }
  }
  const best=(key,c)=>Math.max(...openings.get(key)[c])
  if(storage===6&&power===12){
    assert.equal(best('1/3/0 1/0/3','cut'),1)
    assert.equal(best('1/3/0 1/3/0','cut'),2)
    assert.equal(best('1/3/0 1/2/1','cut'),1)
    assert.equal(stats.early.openings,1)
    assert.equal(stats.early.open.best,2)
  }
  const resilient=[...openings.values()].filter(g=>g.cut.includes(2)).length
  assert.equal(resilient,+(storage>=6&&power>=12))
  assert.equal(stats.all.open.best,storage>=3&&power>=12?2:storage>=1&&power>=6?1:0)
  assert.equal(stats.early.openings,+(storage>=3&&power>=6))
  return {storage,power,checks,resilient,...stats}
}
let checks=0
for(let storage=0;storage<=6;storage++){
  for(let power=0;power<=12;power++){
    const result=audit(storage,power)
    checks+=result.checks
    if(power===12||storage===6&&power===11)console.log(JSON.stringify(result))
  }
}
console.log({checks})
