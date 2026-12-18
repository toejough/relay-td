// Only the auto token is supplied. Observations below never enter a match.
import './weights.js'
import './cell.js'
import assert from 'node:assert/strict'
const root=compileFrontier(),limit=Number(process.argv[2]||30)
const results=[]
for(const [seed,start] of root.starts.entries()){
 const f=createCell(root)
 let s=f(start)
 const teams=[0,1].map(()=>({made:0,moved:0,harvest:0,remote:0,stationary:0,producers:0,miners:0,peak:1,designs:{},sites:{}}))
 while(!s.ended&&s.round<=limit){
   const old=s
   s=f('auto')
   for(const [p,t] of teams.entries()){
     t.moved+=s[p+'moves']
     t.harvest+=s[p+'harvest']
     t.peak=Math.max(t.peak,s[p+'count'])
     for(const i of f.graph.slots){
       if(!s[p+'born'+i])continue
       const v=root.traits.map(k=>s[p+k+i])
       const x=s[p+'x'+i],y=s[p+'y'+i]
       assert(v.reduce((a,b,j)=>a+b*root.prices[j],0)<=root.budget)
       assert(f.graph.slots.some(j=>old[p+'hp'+j]&&old[p+'x'+j]===x&&old[p+'y'+j]===y&&old[p+(v[1]?'production':'construction')+j]))
       t.made++
       const tile=String.fromCharCode(65+(p?root.width-1-x:x))+(1+(p?root.height-1-y:y))
       t.sites[tile]=(t.sites[tile]||0)+1
       t.designs[v]=(t.designs[v]||0)+1
       if(x!==1||y!==4)t.remote++
       if(!v[1])t.stationary++
       if(v[4])t.producers++
       if(v[5])t.miners++
     }
   }
 }
 const row={seed,rounds:s.round-1,result:s.draw?'draw':s.win?'iris':s.ended?'echo':'open',teams}
 results.push(row)
 console.log(JSON.stringify(row))
}
for(const a of results){
 const b=results[8*(a.seed%8)+Math.floor(a.seed/8)]
 const {sites:left,...iris}=a.teams[0],{sites:right,...echo}=b.teams[1]
 assert.deepEqual(iris,echo)
 for(const tile in left){
   const mirror=String.fromCharCode(65+root.width-1-(tile.charCodeAt(0)-65))+(root.height+1-Number(tile.slice(1)))
   assert.equal(left[tile],right[mirror])
 }
 assert.equal(a.rounds,b.rounds)
 assert.equal(a.result,({iris:'echo',echo:'iris'})[b.result]||b.result)
}
console.error('Mirrored Frontier league passed')
