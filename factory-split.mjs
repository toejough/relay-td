// Compare contingent plans. Both futures share every action until loss of
// access becomes observable. Only the compiled cell determines legality.
import assert from 'node:assert/strict'
import {factory} from './factory.mjs'

const dominates=(a,b)=>a.every((v,i)=>v>=b[i])
function retain(front,candidate){
  if(front.some(p=>dominates(p.score,candidate.score)))return front
  return [...front.filter(p=>!dominates(candidate.score,p.score)),candidate]
}

function solve(model,job,horizon,deadline,cut,split){
  const run=model.cell(),memo=new Map()
  const actions=model.orders.filter(o=>split||!o.mine||!o.make)
  function visit(state,early,access){
    if(state.tick===deadline)early=state.bodies
    const snap=run.snapshot()
    const key=[access,early,...snap.state].join(',')
    if(memo.has(key))return memo.get(key)
    if(state.tick===horizon)return [{score:[early,state.bodies],paths:[[]]}]
    let front=[]
    for(const {token,access:on,mine,make} of actions){
      if(on!==access)continue
      run.restore(snap)
      const next=run(token)
      // Test oracle only. Invalid proposals must never remove a feasible plan.
      assert.equal(next.ok,+(mine+make<=Math.min(3,state.energy)&&mine<=state.stock&&
        make<=state.store&&(access||mine===0)))
      if(!next.ok)continue
      assert.equal(next.store,state.store+mine-make)
      assert.equal(next.stock,state.stock-mine)
      assert.equal(next.energy,state.energy-mine-make)
      assert.equal(next.bodies,state.bodies+Math.floor((state.progress+make)/job))
      assert.equal(next.progress,(state.progress+make)%job)
      let options=visit(next,early,on)
      if(next.tick===cut){
        run.restore(snap)
        run(token)
        const off=visit(next,early,false)
        options=options.flatMap(a=>off.map(b=>({
          score:[...a.score,...b.score],paths:[...a.paths,...b.paths]
        })))
      }
      for(const p of options)front=retain(front,{
        score:p.score,paths:p.paths.map(path=>[token,...path])
      })
    }
    memo.set(key,front)
    return front
  }
  const plans=visit(run('reset'),0,true)
  for(const {score,paths} of plans){
    assert.deepEqual(paths[0].slice(0,cut),paths[1].slice(0,cut))
    const actual=[]
    for(const [branch,path] of paths.entries()){
      const replay=model.cell()
      replay('reset')
      assert.equal(path.length,horizon)
      for(const [i,token] of path.entries()){
        assert.equal(token[0],branch&&i>=cut?'0':'1')
        if(!split)assert.ok(token[2]==='0'||token[4]==='0')
        const s=replay(token)
        assert.equal(s.ok,1)
        assert.equal(s.tick,i+1)
        assert.equal(s.stock+s.store+s.progress+job*s.bodies,6)
        assert.equal(s.energy+6-s.stock+s.progress+job*s.bodies,12)
        assert.ok(s.progress<job)
        if(s.tick===deadline||s.tick===horizon)actual.push(s.bodies)
      }
    }
    assert.deepEqual(actual,score)
  }
  return plans
}

let settings=0,improved=0
for(const horizon of [4,5,6]){
  for(let job=1;job<=6;job++){
    const model=factory({horizon,job})
    const gains=[]
    for(let deadline=2;deadline<horizon;deadline++){
      for(let cut=1;cut<horizon;cut++){
        const [pure,mixed]=[false,true].map(mode=>solve(model,job,horizon,deadline,cut,mode))
        assert.ok(pure.every(p=>mixed.some(m=>dominates(m.score,p.score))))
        const gain=mixed.find(m=>!pure.some(p=>dominates(p.score,m.score)))
        settings++
        if(job===3)assert.equal(gain,undefined)
        if(job===4&&deadline===3&&cut===2){
          assert.deepEqual(pure.map(p=>p.score),[[0,1,0,1]])
          assert.deepEqual(gain.score,[1,1,1,1])
        }
        if(gain){
          improved++
          gains.push([deadline,cut])
          if(process.argv.includes('--details'))console.log(JSON.stringify({horizon,job,deadline,cut,pure:pure.map(p=>p.score),gain}))
        }
      }
    }
    console.log({horizon,job,gains:gains.map(pair=>pair.join('/')).join(' ')})
  }
}
console.log({settings,improved})
