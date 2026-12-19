// Paired one-volley counterfactuals using the shipped cell. Swap storage
// slots while keeping every physical and observable property unchanged.
import assert from 'node:assert/strict'
import './weights.js'
import './cell.js'

import {compileDuel} from './duel-network.mjs'
import {readFileSync} from 'node:fs'
const name=process.argv[2]
const {rivals}=JSON.parse(readFileSync(process.env.CIRCUITS??new URL('./duel-circuits.json',import.meta.url)))
if(name)assert(Object.hasOwn(rivals,name),'Unknown circuit')
const g=name?compileDuel({circuits:[rivals[name],rivals[name]]}):model.duel
const cell=createCell(g)
const [first,second]=g.mobile
const fields=new Map(g.keys.map((key,i)=>[key,i]))
function volley(p,neurons,farHP,farMax,swap){
 const q=1-p
 cell('reset')
 const snapshot=cell.snapshot()
 function set(key,value){
   assert(fields.has(key),key)
   snapshot.state[fields.get(key)]=value
 }
 function unit(side,id,pos,hp,maxHP,gun=0,logic=0){
   const parts={hp,maxHP,gun,logic,drive:1,armor:(maxHP-6)/4,pos:p?g.width+1-pos:pos}
   for(const k of [...g.traits,'hp','maxHP','pos','goal'])set(side+k+id,parts[k]??0)
 }
 unit(p,first,1,6,6,5,neurons)
 const near=swap?second:first,far=swap?first:second
 unit(q,near,2,5,6)
 unit(q,far,4,farHP,farMax)
 set('clock',1)
 set(p+'queue',0)
 set(q+'queue',0)
 cell.restore(snapshot)
 const before=cell('sense')
 assert.equal(before[p+'foeHP'+near],5)
 assert.equal(before[p+'foeHP'+far],farHP)
 const after=cell('tick')
 const target=after[p+'shot'+first]-1
 assert([near,far].includes(target))
 return {target:target===near?'near':'far',kills:after[q+'casualties']}
}
console.log('Duel',g.hash.slice(0,12))
for(const [hp,max] of [[10,10],[6,14]]){
 for(const p of [0,1])for(const neurons of [0,1,2]){
   const [a,b]=[false,true].map(swap=>volley(p,neurons,hp,max,swap))
   if(rivals[name])assert.deepEqual(a,b,'Storage order changed the physical choice')
   console.log('Far HP',hp+'/'+max,'seat',p,'neurons',neurons,
     'near first',a.target,a.kills,'far first',b.target,b.kills)
 }
}
