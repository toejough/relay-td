import './cell.js'
import assert from 'node:assert/strict'
import {compileDuel} from './duel-network.mjs'
import {readFileSync} from 'node:fs'
const layout=[[2,3],[14,7]]
const step=Array(18).fill(0)
step[0]=1
step[9]=4
const g=compileDuel({layout,redeploy:[step,step]})
const i=g.mobile[0]
function launch(tokens,patch={},graph=g){
 const f=createCell(graph)
 f('reset')
 f(graph.validation[1])
 const snap=f.snapshot()
 for(const [key,n] of Object.entries({'0energy':0,'1energy':0,...patch})){
  const index=graph.keys.indexOf(key)
  assert(index>=0,key)
  snap.state[index]=n
 }
 f.restore(snap)
 return f(tokens)
}
const auto=['0:auto','1:auto']
const a=launch(auto)
assert.equal(a.clock,1)
assert.equal(a['0goal'+i],5)
assert.equal(a['1goal'+i],g.width-4)
assert.equal(a['0pos'+i],1)
const human=launch(['0:wait','1:auto'])
assert.equal(human['0goal'+i],1)
assert.equal(human['1goal'+i],g.width-4)
assert.equal(launch(auto,{['0goal'+i]:10})['0goal'+i],10)
assert.equal(launch(auto,{['0job'+i]:1})['0goal'+i],1)
assert.equal(launch(auto,{['0back'+i]:1})['0goal'+i],1)
assert.equal(launch(auto,{['0goal'+i]:g.width-1,['0pos'+i]:g.width-1})['0goal'+i],g.width)
assert.equal(launch(auto,{},g.reshape(8))['0goal'+i],5)
assert.deepEqual(launch(['0:wait','1:wait']),launch(['0:wait','1:wait'],{},compileDuel({layout})))
assert.throws(()=>compileDuel({layout,redeploy:[[1]]}),/redeployment/)
const {validation}=JSON.parse(readFileSync(new URL('./duel-orders.json',import.meta.url)))
for(const group of Object.values(validation)){
 assert.equal(group.length,8)
 for(let k=0;k<8;k+=2)assert.deepEqual({...group[k],mirror:1},group[k+1])
}
console.log('Parked orders, independent manual side, work, return, existing destinations, bounds, expansion and seat parity passed')
