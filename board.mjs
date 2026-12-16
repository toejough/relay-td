// Board geometry, tower stats and enemy movement lanes.
const path=[], pads=[]
for(let y of [2,5,8]){
  for(let x=1;x<=15;x++) path.push([y===5?16-x:x,y])
  if(y<8) path.push([y===2?15:1,y+1],[y===2?15:1,y+2])
}
// Turn earlier on the first leg. Each route ends on the same core.
const routes=[15,13,10].map(turn=>[
  ...path.slice(0,turn),[turn,3],[turn,4],...path.slice(17+15-turn)
])
const maps=['Switchback','Cutoff','Narrows']
for(let y of [1,3,4,6,7,9])
  for(let x of [2,5,8,11,14]) pads.push([x,y])
const towers=[
  {name:'Basic',cost:[50,60,80],damage:10,range:3,rate:2,all:false},
  {name:'Sniper',cost:[100,120,160],damage:25,range:5,rate:3,all:false},
  {name:'Splash',cost:[85,105,140],damage:12,range:3,rate:2,all:true}
]
// Separate normal and runner lanes let fast enemies pass without merging HP.
const slots=[]
for(const [lane,speed] of [1,2].entries()){
  for(let pos=0;pos<path.length;pos+=speed){
    slots.push({lane,pos,prev:pos?slots.length-1:null,next:pos+speed<path.length?slots.length+1:null})
  }
}

export {pads, routes, maps, towers, slots}
