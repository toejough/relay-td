// Offline imitation of one optimal contingent plan per training scenario.
// Score each legal one-step forecast with a shared dense ReLU network.
import assert from 'node:assert/strict'
import {factory} from './factory.mjs'
import {solve} from './factory-frontier.mjs'

const sum=a=>a.reduce((x,y)=>x+y,0)
const width=16,epochs=32,seeds=[11,23,47]
function scenarios(){
  const cases=[]
  for(const horizon of [4,5,6])for(let deadline=2;deadline<horizon;deadline++)
    for(let cut=1;cut<horizon;cut++)for(let job=1;job<=6;job++){
      const model=factory({job,horizon})
      const plans=[false,true].map(split=>solve(model,job,horizon,deadline,cut,split)
        .sort((a,b)=>sum(b.score)-sum(a.score)))
      cases.push({job,horizon,deadline,cut,model,plans,
        test:(horizon+2*deadline+cut)%3===0})
    }
  return cases
}

// Only the present access bit enters forecasts. Neither future is an input.
function candidates(c,run,access,mode){
  const snap=run.snapshot(),list=[]
  for(const {mine,make,token,access:on} of c.model.orders){
    if(on!==access||(!mode&&mine&&make))continue
    run.restore(snap)
    const s=run(token)
    if(!s.ok)continue
    const x=[1,mine/3,make/3,c.job/6,(c.deadline-s.tick)/6,(c.cut-s.tick)/6,
      (c.horizon-s.tick)/6,+access,s.energy/12,s.store/6,s.stock/6,
      s.progress/6,s.bodies/6]
    list.push({token,x})
  }
  run.restore(snap)
  return list
}
function play(c,mode,score,examples){
  const paths=[],result=[]
  for(let branch=0;branch<2;branch++){
    const run=c.model.cell(),path=[]
    run('reset')
    for(let t=0;t<c.horizon;t++){
      const options=candidates(c,run,!branch||t<c.cut,mode)
      let token
      if(examples){
        token=c.plans[mode][0].paths[branch][t]
        const label=options.findIndex(o=>o.token===token)
        assert.ok(label>=0)
        examples.push({xs:options.map(o=>o.x),label})
      }else{
        const scores=options.map(o=>score(o.x))
        token=options[scores.indexOf(Math.max(...scores))].token
      }
      const s=run(token)
      assert.equal(s.ok,1)
      path.push(token)
      if(s.tick===c.deadline||s.tick===c.horizon)result.push(s.bodies)
    }
    paths.push(path)
  }
  assert.deepEqual(paths[0].slice(0,c.cut),paths[1].slice(0,c.cut))
  assert.ok(c.plans[mode].some(p=>p.score.every((v,i)=>v>=result[i])))
  return {result,paths}
}

function dot(w,x){
  let z=0
  for(let i=0;i<w.length;i++)z+=w[i]*x[i]
  return z
}
function train(data,seed){
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  const weights=n=>Float64Array.from({length:n},()=>random()-.5)
  const w=Array.from({length:width},()=>weights(data[0].xs[0].length)),v=weights(width)
  const hidden=x=>w.map(row=>Math.max(0,dot(row,x)))
  const order=data.slice()
  for(let epoch=0;epoch<epochs;epoch++){
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1))
      const item=order[i]
      order[i]=order[j]
      order[j]=item
    }
    const rate=.055/(1+epoch/10)
    for(const {xs,label} of order){
      if(xs.length===1)continue
      const h=xs.map(hidden),z=h.map(a=>dot(v,a)),max=Math.max(...z)
      const exp=z.map(n=>Math.exp(n-max)),den=sum(exp)
      for(let j=0;j<width;j++){
        let delta=0
        for(let a=0;a<xs.length;a++){
          if(!h[a][j])continue
          const grad=rate*(Number(a===label)-exp[a]/den)
          delta+=grad*h[a][j]
          const row=w[j],x=xs[a],scale=grad*v[j]
          for(let k=0;k<x.length;k++)row[k]+=scale*x[k]
        }
        v[j]+=delta
      }
    }
  }
  return x=>dot(v,hidden(x))
}

const cases=scenarios(),test=cases.filter(c=>c.test)
console.log('train/test',cases.length-test.length,test.length)
for(const mode of [0,1]){
  const data=[]
  for(const c of cases)if(!c.test)play(c,mode,null,data)
  const choices=data.filter(d=>d.xs.length>1)
  const waits=choices.filter(({xs,label})=>!xs[label][1]&&!xs[label][2]).length
  const mixedLabels=choices.filter(({xs,label})=>xs[label][1]&&xs[label][2]).length
  console.log({choices:choices.length,waits,mixedLabels})
  const total=()=>[0,0,0,0]
  const add=(a,b)=>b.forEach((n,i)=>a[i]+=n)
  const best=total()
  for(const c of test)add(best,c.plans[mode][0].score)
  console.log({mode,examples:data.length,best,sum:sum(best)})
  // Two fixed linear rankings, then identical seeded optimization budgets.
  const policies=[['mine',x=>4*x[1]+x[2]],['make',x=>4*x[2]+x[1]],
    ...seeds.map(seed=>[seed,train(data,seed)])]
  for(const [name,policy] of policies){
    const counts=total()
    let optimal=0,strict=0,splits=0
    const samples={}
    for(const c of test){
      const {result,paths}=play(c,mode,policy)
      const pure=c.plans[0],target=c.plans[mode][0].score
      const win=!pure.some(p=>p.score.every((v,i)=>v>=result[i]))
      const hit=sum(result)===sum(target)
      const split=paths.flat().some(t=>t[2]!=='0'&&t[4]!=='0')
      add(counts,result)
      optimal+=hit
      strict+=win
      splits+=split
      const {job,horizon,deadline,cut}=c
      const kind=win&&hit?'success':!hit&&split?'miss':null
      if(kind&&!samples[kind]){
        assert.deepEqual(play(c,mode,policy),{result,paths})
        samples[kind]={job,horizon,deadline,cut,result,paths,target,pure:pure.map(p=>p.score)}
      }
    }
    console.log(name,counts,sum(counts),{optimal,strict,splits})
    if(process.argv.includes('--details'))console.log(JSON.stringify(samples))
  }
}
