// Transfer to the full game, keeping macro policy, prices and terrain fixed.
import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {rivals}=JSON.parse(readFileSync(process.env.CIRCUITS??new URL('./duel-circuits.json',import.meta.url)))
const [a='iris',b='echo',horizon='6']=process.argv.slice(2)
const limit=Number(horizon)
assert(Object.hasOwn(rivals,a)&&Object.hasOwn(rivals,b)&&Number.isInteger(limit)&&limit>0)
for(const p of [0,1]){
 const circuits=p?[rivals[b],rivals[a]]:[rivals[a],rivals[b]]
 const g=compileDuel({circuits})
 for(const seed of [1,19,37,55]){
   const f=createCell(g)
   f('reset')
   const index=p?8*(seed%8)+Math.floor(seed/8):seed
   let s=f(g.validation[index]),ticks=0,shots=0
   while(!s.ended&&s.round<=limit&&ticks<3000){
     if(s.clock)ticks++
     s=f(s.clock?'tick':['0:auto','1:auto'])
     for(const k of [...g.sites.keys(),...f.graph.mobile])if(s[p+'shot'+k])shots++
   }
   const result=s.draw?'draw':s[p+'won']?a:s[1-p+'won']?b:'open'
   console.log(JSON.stringify({a,b,seed,p,hash:g.hash,limit,result,ticks,shots,rounds:Math.min(s.round,limit)}))
 }
}
