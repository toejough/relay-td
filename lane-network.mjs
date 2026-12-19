// AOT sparse ReLU layers. Compile to straight-line multiply/adds to avoid
// interpreting a graph for every pair of entities on every simulation tick.
export function compiler(){
 const layers={}
 function network(name,args,build){
   const rows=[]
   const r=(b,...terms)=>{
     const id='v'+rows.length
     rows.push('const '+id+'=Math.max(0,'+[b,...terms.map(([x,w=1])=>x+'*'+w)].join('+')+')')
     return id
   }
   const ge=(x,y)=>r(1,[r(y,[x,-1]),-1])
   const and=(...xs)=>r(1-xs.length,...xs.map(x=>[x]))
   const out=build(r,ge,and)
   layers[name]=name+'('+args+'){\n'+rows.join('\n')+'\nreturn '+out+'\n}'
 }
 return {network,source:name=>'globalThis.'+name+'={\n'+Object.values(layers).join(',\n')+'\n}\n'}
}
export function laneSource(running=false){
 const {network,source}=compiler()
 network('legal','cash,cost,occupied',(r,ge,and)=>and(ge('cash*4','cost*4'),r(1,['occupied',-1])))
 network('append','current,amount',r=>r('current',['amount']))
 network('launch','i',r=>r(0,['i',2]))
 network('grant','base,offset',r=>r('base',['offset']))
 network('balance','cash,grant,cost',r=>r('cash',['grant'],['cost',-1]))
 network('rank','a,b,distance',(r,ge,and)=>{
   // Mobile before tower before core. Within class use distance then
   // canonical entity order for ties. Eligibility uses the binary gate.
   const eligible=and(ge('a.reach','distance'),ge(r(0,['b.mobile'],['a.stationary',-1],['1']),1))
   return r(-1000,[eligible,1100],['b.mobile',100],['b.stationary',50],['distance',-1])
 })
 network('intent','a,found',(r,ge,and)=>{
   const fire=and("found",ge('a.damage',1),ge(0,'a.cd'))
   const move=r(0,['a.mobile'],['found',-1])
   return '{move:'+move+',hit:'+r(-100,[fire,100],['a.damage'])+',cd:'+r(0,['a.cd'],['1',-1],[fire,'a.rate'])+'}'
 })
 if(running){
   network('spacing','i,gap',r=>r(0,['i','gap']))
   network('rank','a,b,distance',(r,ge,and)=>{
     const eligible=and(ge('a.reach','distance'),ge(r(0,['a.mobile'],['b.mobile']),1))
     return r(-1000,[eligible,1100],['b.objective',200],['b.mobile',100],['distance',-1])
   })
   network('advance','a,arrived',r=>r(0,['a.speed'],['arrived',-2]))
 }
 network('settle','hp,damage',r=>r('hp',['damage',-1]))
 network('clock','delay',r=>r(-1,['delay']))
 network('status','left,right,moving',(r,ge)=>{
   const l=ge(0,'left'),h=ge(0,'right')
   return r(0,[l],[h,2],[r(1,['moving',-1],[l,-1],[h,-1]),4])
 })
 network('policy','w,s,b',(r)=>{
   // b describes a candidate site. Separate signed scores.
   const f=['1','s.own','s.enemy','s.queue','s.hurt','s.enemyHurt','s.cash','s.round',
     'b.cover','b.depth','b.overlap','b.bend']
   const linear=(from,x)=>r(100000,...x.map((k,i)=>[k,'w['+(from+i)+']']))
   return '[100000,'+linear(0,f.slice(0,8))+','+linear(8,f)+']'
 })
 return source(running?'runningWeights':'laneWeights')
}
