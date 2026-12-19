// Offline ReLU systems for the folded-corridor experiment.
// The map supplies the sparse adjacency. Scores propagate one edge per layer.
import {compiler} from './lane-network.mjs'
import {runInNewContext} from 'node:vm'
export function breachNetwork(cells){
 const {network:n,source}=compiler()
 // One obstruction costs more than any simple open path.
 const toll=cells+1, peak=toll*toll
 n('seed','goal',r=>r(0,['goal',peak]))
 n('edge','score,enemy',r=>r(-1,['score'],['enemy',-toll]))
 n('advance','free,atObjective,mobile',(r,ge,and)=>and('free',ge(0,'atObjective'),'mobile'))
 // Keep this archived experiment's mobile-only engagements reproducible.
 n('rank','a,b,d',(r,ge,and)=>{
   const eligible=and(ge('a.radius2','d'),ge(r(0,['a.mobile'],['b.mobile']),1))
   return r(-400000,[eligible,500000],['b.spec.strategic',200000],['b.mobile',100000],['d',-1])
 })
 n('fireRank','rank,obstacle',(r,ge)=>r(0,['rank'],[ge('rank',1),'obstacle*1000000']))
 n('block','mobile,hostile',(r,ge,and)=>and(ge(0,'mobile'),'hostile'))
 n('arrive','hp,atGoal,speed,occupied',(r,ge,and)=>{
   const convert=and(ge('hp',1),'atGoal',ge('speed',1),ge(0,'occupied'))
   return convert
 })
 n('transfer','spec,convert',r=>
   '{speed:'+r('spec.speed',['convert',-1])+',reach:'+r('spec.reach',['convert'])+'}')
 n('stride','u,direction',r=>r('u',['direction']))
 n('max','a,b',r=>r('a',[r('b',['a',-1])]))
 const scope={}
 runInNewContext(source('breach'),scope)
 return scope.breach
}
