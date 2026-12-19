import './cell.js'
import {compileDuel} from './duel-network.mjs'
import {readFileSync} from 'node:fs'
const {rivals}=JSON.parse(readFileSync(new URL('./duel-circuits.json',import.meta.url)))
for(const pair of [['iris','echo'],['original','original'],['fixedIris','fixedEcho']]){
 for(const p of [0,1]){
  const circuits=(p?pair.slice().reverse():pair).map(k=>rivals[k])
  const g=compileDuel({circuits})
  for(const seed of [1,19,37,55]){
   const f=createCell(g)
   f('reset')
   let s=f(g.validation[p?8*(seed%8)+Math.floor(seed/8):seed]),ticks=0,last=0,hits=0,deaths=0,late=0
   const tail=[]
   while(!s.ended&&s.round<=60&&ticks<3000){
    const before=s
    s=f(s.clock?'tick':['0:auto','1:auto'])
    if(!before.clock)continue
    ticks++
    for(const side of ['0','1']){
     deaths+=s[side+'casualties']
     for(const i of [...g.sites.keys(),...f.graph.mobile])if(s[side+'shot'+i]){
      hits++
      last=before.round
      if(last>50)late++
     }
    }
    if(!s.clock&&before.round>=58)tail.push([0,1].map(side=>[s[side+'energy'],s[side+'entities'],s[side+'upkeep'],f.graph.mobile.map(i=>s[side+'pos'+i]).filter(Boolean),g.sites.flatMap((xy,i)=>s[side+'hp'+i]?[i]:[])]))
   }
   console.log(JSON.stringify({pair,seed,p,ticks,last,hits,deaths,late,round:s.round,ended:s.ended,tail}))
  }
 }
}
