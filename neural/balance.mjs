import './weights.js'
import './cell.js'
const layouts=[[5,9,7,12,14,10,8,6],[7,6,8,12,13,11,9],[0,1,2,3,4,5,6,7],[9,10,5,14,8,11,6],[12,7,8,13,6,11,14],[5,10,15,20,25,9,14]]
// Optional reproducible holdout layouts, separate from the tuning set.
if(process.argv.includes('--holdout')){
  let seed=71283
  layouts.length=0
  for(let n=0;n<12;n++){
    const pool=model.pads.map((_,i)=>i)
    layouts.push(Array.from({length:8},()=>{
      seed=seed*16807%2147483647
      return pool.splice(seed%pool.length,1)[0]
    }))
  }
}
// Estimate damage per gold from visible ranges and enemy counts.
// Only the benchmark uses this heuristic. It never simulates future ticks.
function shop(s,layout,counts){
  let best=0,action
  for(const i of layout)for(const [k,t] of model.towers.entries()){
    const tier=s['t'+i]
    if(tier===3||(tier&&s['kind'+i]!==k+1)||s.cash<t.cost[tier])continue
    const [x,y]=model.pads[i]
    const steps=model.path.map(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<=t.range)
    const slow=steps.filter(Boolean).length
    const fast=steps.filter((ok,j)=>ok&&j%2===0).length
    const [r,b,h]=counts
    const hits=(r*fast+(b+h)*slow)/t.rate
    const crowd=t.all&&b>r+h?4:1
    const score=hits*crowd*t.damage/t.cost[tier]
    if(score>best){best=score;action=t.name+i}
  }
  return action
}
for(const mode of model.modes){
  for(const strategy of ['fixed','cycle','blind','adapt']){
    let wins=0,life=0
    const results=[]
    for(const first of [0,1,2]){
      let trace=''
      for(const layout of layouts){
        const send=createCell(model)
        send('reset')
        let s=send(mode)
        for(let w=0;w<6&&!s.lost;w++){
          for(let j=0;j<12;j++){
            if(w&&(strategy==='blind'||strategy==='adapt')){
              const mix=model.waves[w].plans[s.plan].counts.slice()
              for(const type of model.extras[s.plan].slice(0,s.extra))mix[type]++
              const action=shop(s,layout,strategy==='blind'?[4,2,1]:mix)
              if(!action)break
              s=send(action)
              continue
            }
            const k=strategy==='cycle'?(first+w)%3:first
            const cash=s.cash
            const candidates=layout.filter(i=>s['kind'+i]===k+1&&s['t'+i]<3)
            const pad=candidates.find(i=>model.towers[k].cost[s['t'+i]]<=cash)??layout.find(i=>!s['kind'+i])
            if(pad===undefined)break
            s=send(model.towers[k].name+pad)
            if(s.cash===cash)break
          }
          s=send('launch')
          for(let t=0;t<110&&s.clock&&!s.lost;t++)s=send('step')
        }
        wins+=s.won
        life+=s.life
        trace+=s.life
      }
      results.push(trace)
    }
    console.log(mode,strategy,wins,life,results.join(' '))
  }
}
