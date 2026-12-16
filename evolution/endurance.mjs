import './weights.js'
import './cell.js'
import assert from 'node:assert/strict'
for(const mode of model.modes){
  const runs=[]
  for(let seed=0;seed<8;seed++){
    const send=createCell(model)
    send('reset');send(mode);send('endless')
    let s=send('seed'+seed)
    while(!s.lost&&s.units<120){
      if(s.life<=3&&s.cash>=s.price+90)s=send('repair')
      for(let j=0;j<20;j++){
        let best=0,move
        for(const [i,[x,y]] of model.pads.entries())for(const [k,t] of model.towers.entries()){
          const tier=s['t'+i]
          if(tier===3||(tier&&s['kind'+i]!==k+1)||s.cash<t.cost[tier])continue
          const cells=model.routes[s.route].filter(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<=t.range).length
          const value=cells*t.damage*(s.plan===1&&t.all?3:1)/t.rate/t.cost[tier]
          if(value>best){best=value;move=t.name+i}
        }
        if(!move)break
        s=send(move)
      }
      s=send('launch')
      for(let t=0;t<120&&s.clock&&!s.lost;t++)s=send('step')
      assert.ok(!s.clock||s.lost)
      assert.ok(!s.won&&s.cash<=3000)
    }
    runs.push(s.units)
  }
  console.log(mode,runs)
}
