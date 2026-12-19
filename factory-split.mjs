import {factory} from './factory.mjs'
import {solve} from './factory-frontier.mjs'
import assert from 'node:assert/strict'
const dominates=(a,b)=>a.every((v,i)=>v>=b[i])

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
