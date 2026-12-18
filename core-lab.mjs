// Matched counterfactuals. All match decisions and prices are compiled.
// Vary one price or investment permission at a time, with steering off. --sweep tests lower purchasing power with live steering.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const validate=process.argv.includes('--validate')
const sweep=validate||process.argv.includes('--sweep')
const variants=validate?{rate40:{CONVERSION:40}}:sweep?Object.fromEntries([25,40,55].map(v=>['rate'+v,{CONVERSION:v}])):{
 baseline:{},cheap:{GENERATOR:30},costly:{GENERATOR:70},
 weaker:{CONVERSION:75},stronger:{CONVERSION:125},
 noIrisInvestment:{INVEST_A:0},noEchoInvestment:{INVEST_D:0}
}
const jobs=[]
for(const variant in variants)for(const role of ['defender','attacker'])
 for(const mode of ['Normal','Hard'])for(let seed=validate?40:32;seed<(validate?48:sweep?36:40);seed++)jobs.push({variant,role,mode,seed})
if(process.argv.includes('--report')){
 const runs=readFileSync(0,'utf8').trim().split('\n').map(JSON.parse)
 assert.equal(runs.length,jobs.length)
 for(const {variant,role,mode,seed} of jobs){
   const matches=runs.filter(g=>g.variant===variant&&g.role===role&&g.mode===mode&&g.seed===seed)
   assert.equal(matches.length,1)
   const [g]=matches
   const v=variants[variant]
   assert.deepEqual(g.prices,{generator:v.GENERATOR??50,conversion:v.CONVERSION??100,
     investA:v.INVEST_A!==0,investD:v.INVEST_D!==0})
   assert.equal(g.custom,role==='attacker')
   assert(g.economy==='energy'&&g.steering===sweep&&g.limit===20&&g.cores.length===g.lives.length)
 }
 console.log('variant,role,games,breaches,breached_by_10,mean_waves,iris_generators,echo_generators,iris_batteries,echo_batteries')
 for(const variant in variants)for(const role of ['defender','attacker']){
   const gs=runs.filter(g=>g.variant===variant&&g.role===role)
   const mean=f=>(gs.reduce((n,g)=>n+f(g,g.cores.at(-1)),0)/gs.length).toFixed(2)
   console.log([variant,role,gs.length,gs.filter(g=>g.lost).length,
     gs.filter(g=>g.lost&&g.cores.length<=10).length,mean(g=>g.cores.length),
     ...['attack','defense'].map(side=>mean((g,c)=>(c[side+'Rate']-40)/10)),
     ...['attack','defense'].map(side=>gs.filter(g=>g.cores.at(-1)[side+'Cap']>120).length)].join())
 }
}else{
 const run=promisify(execFile)
 const workers=Number(process.env.JOBS??4)
 assert(Number.isInteger(workers)&&workers>=1&&workers<=32)
 async function worker(){
   while(jobs.length){
     const {variant,role,mode,seed}=jobs.shift()
     const env={PATH:process.env.PATH,ECONOMY:'energy',DIRECTOR:Number(sweep),CONVERSION:100,ROLE:role,
       LINEUPS:role==='attacker'?'custom':'offers',...variants[variant]}
     const {stdout}=await run(process.execPath,['duel.mjs',String(seed),'20',mode],{env,cwd:import.meta.dirname})
     console.log(JSON.stringify({variant,...JSON.parse(stdout)}))
   }
 }
 await Promise.all(Array.from({length:workers},worker))
}
