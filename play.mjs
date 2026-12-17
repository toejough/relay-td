import './weights.js'
import './cell.js'
export function play(mode,seed=0,n=20,verbose=true,policy='adapt'){
 const f=createCell(model)
 f('reset');f('seed'+seed)
 let s=f(mode),last=0,trace=[]
 for(let w=1;w<=n&&!s.lost;w++){
   if(s.pending)s=f('deal')
   if(s.seen7&&s.life<=2&&s.cash>210)s=f('repair')
   for(let a=0;a<10;a++){
     let best=0,m
     model.pads.forEach(([x,y],i)=>{
       const tier=s['t'+i]
       for(const [k,t] of model.towers.entries()){
         if((policy==='fixed'&&k!==0)||tier||!s['buy'+i]||s.cash<t.cost[0]||(k&&!s['seen'+(k+1)]))continue
         const hits=model.routes[s.route].filter(([u,v])=>Math.abs(u-x)+Math.abs(v-y)<=t.range).length
         const value=hits*t.damage/t.rate/t.cost[0]*(k===2?2:1)
         if(value>best){best=value;m=t.name+i}
       }
       if(policy!=='fixed'&&s.seen0&&tier&&tier<3&&s.cash>=s['price'+i]&&best<0.52){best=.52;m=model.branches[(s['preferred'+i]||1)-1][0]+i}
     })
     if(!m)break
     s=f(m)
   }
   s=f('launch')
   for(let t=0;t<130&&s.clock&&!s.lost;t++)s=f('step')
   if(s.clock&&!s.lost)throw Error('stuck')
   if(s.known!==last){trace.push([w,s.logWave,s.notice]);last=s.known}
   if(verbose)console.log(mode,w,s.life,s.cash,s.maxHP,s.count,model.discoveries[s.notice-1]?.[0],s.route,s.limit)
 }
 return {s,trace}
}
