// Replay the same arenas with one sensory channel disconnected, or with
// scores silenced to isolate the seeded physical tie-breaker.
import {readFileSync} from 'node:fs'
import {duel} from './duel-circuits.mjs'
const {rivals}=JSON.parse(readFileSync(process.env.CIRCUITS??new URL('./duel-circuits.json',import.meta.url)))
const seeds=Array.from({length:48},(_,i)=>1000+i)
for(const name of ['iris','echo','fixedEcho']){
 for(const cut of ['none','all','distance','hp','maxHP','commitment']){
   const genome=structuredClone(rivals[name])
   for(const node of genome){
     if(cut==='all')node.output=0
     for(const edge of node.edges)if(['distance','hp','maxHP','commitment'][edge[0]]===cut)edge[1]=0
   }
   const result=duel(genome,rivals.original,seeds)
   console.log(name,cut,result.wins,result.losses,result.draws,result.open)
 }
}
