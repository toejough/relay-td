// Shared board geometry, tower stats and enemy movement lanes.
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
const enemies=[
  {name:'Runner',hp:10,speed:2,reward:8},
  {name:'Soldier',hp:25,speed:1,reward:12},
  {name:'Tank',hp:60,speed:1,reward:25}
]
// Independent shift registers let fast enemies pass without merging HP.
// Soldiers and tanks never catch each other. A bit travels with tank HP.
const slots=[]
for(const [lane,speed] of [enemies[1].speed,enemies[0].speed].entries()){
  for(let pos=0;pos<path.length;pos+=speed){
    slots.push({lane,pos,prev:pos?slots.length-1:null,next:pos+speed<path.length?slots.length+1:null})
  }
}

export {path, pads, routes, maps, towers, enemies, slots}
