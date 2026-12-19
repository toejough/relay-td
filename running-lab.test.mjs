import {setup,wave} from './running-lab.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {c,curve,metrics}=JSON.parse(readFileSync(new URL('running-balance.json',import.meta.url)))
const {draft,buy}=Lane
function issue(g,side,n,site=-1){
 const d=draft(g,side)
 if(site>=0)assert.ok(buy(g,d,site))
 for(let i=0;i<n;i++)assert.ok(buy(g,d,-1))
 return d
}
const armor=[]
for(let n=1;n<=4;n++){
 const g=setup(c)
 wave(g,[issue(g,0,n),issue(g,1,0)],(a,b,move)=>{
   if(a.mobile){
     assert.equal(b.kind,'core')
     assert.equal(a.step,40)
     assert.equal(move,0)
   }
 })
 armor.push(g.players[1].core.hp)
}
assert.deepEqual(armor,[33,26,12,0])
// A legal repeating combat state despite a growing unspent balance.
const g=setup(c)
const first=[]
for(let i=0;i<40;i++){
 const orders=[0,1].map(side=>issue(g,side,1,i?-1:2))
 const trace=[]
 wave(g,orders,(a,b,move,tick)=>{
   trace.push([tick,a.kind,a.side,b.kind,b.side,a.step,move])
   if(a.mobile&&b.kind!=='core')assert.equal(move,c.speed)
 })
 if(!i)first.push(...trace)
 else assert.deepEqual(trace,first)
 assert.equal(g.status,4)
 for(const p of g.players){
   assert.equal(p.core.hp,c.A)
   assert.equal(p.units.length,1)
   assert.equal(p.units[0].hp,c.B)
   assert.equal(p.cash,c.X+(i+1)*(c.X-c.Y)-c.Z)
 }
}
assert.ok(first.some(e=>e[1]==='tower'))
const unique=new Map(curve.map(r=>[r.d,r]))
for(const r of curve){
 assert.equal(r.loss+r.win+r.open+r.tie,1920)
 assert.equal(r.loss,unique.get(-r.d).win)
}
for(const key of ['open','cycles'])assert.equal([...unique.values()].reduce((s,r)=>s+r[key],0),metrics[key])
console.log('Breach, running fire, repeated combat, banks and mirrored curve passed')
