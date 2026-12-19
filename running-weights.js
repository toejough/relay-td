globalThis.runningWeights={
legal(cash,cost,occupied){
const v0=Math.max(0,cost*4+cash*4*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+occupied*-1)
const v3=Math.max(0,-1+v1*1+v2*1)
return v3
},
append(current,amount){
const v0=Math.max(0,current+amount*1)
return v0
},
launch(i){
const v0=Math.max(0,0+i*2)
return v0
},
grant(base,offset){
const v0=Math.max(0,base+offset*1)
return v0
},
balance(cash,grant,cost){
const v0=Math.max(0,cash+grant*1+cost*-1)
return v0
},
rank(a,b,distance){
const v0=Math.max(0,1+b.mobile*-1+b.stationary*-1)
const v1=Math.max(0,distance+a.reach*-1)
const v2=Math.max(0,1+v1*-1)
const v3=Math.max(0,0+a.mobile*1+b.mobile*1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,-1+v2*1+v5*1)
const v7=Math.max(0,-1000+v6*1100+v0*200+b.mobile*100+distance*-1)
return v7
},
intent(a,found){
const v0=Math.max(0,1+a.damage*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,a.cd+0*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,-2+found*1+v1*1+v3*1)
const v5=Math.max(0,0+a.mobile*1+found*-1)
const v6=Math.max(0,-100+v4*100+a.damage*1)
const v7=Math.max(0,0+a.cd*1+1*-1+v4*a.rate)
return {move:v5,hit:v6,cd:v7}
},
spacing(i,gap){
const v0=Math.max(0,0+i*gap)
return v0
},
advance(a,arrived,speed){
const v0=Math.max(0,0+a.mobile*speed+arrived*-2)
return v0
},
settle(hp,damage){
const v0=Math.max(0,hp+damage*-1)
return v0
},
clock(delay){
const v0=Math.max(0,-1+delay*1)
return v0
},
status(left,right,moving){
const v0=Math.max(0,left+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,right+0*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+moving*-1+v1*-1+v3*-1)
const v5=Math.max(0,0+v1*1+v3*2+v4*4)
return v5
},
policy(w,s,b){
const v0=Math.max(0,100000+1*w[0]+s.own*w[1]+s.enemy*w[2]+s.queue*w[3]+s.hurt*w[4]+s.enemyHurt*w[5]+s.cash*w[6]+s.round*w[7])
const v1=Math.max(0,100000+1*w[8]+s.own*w[9]+s.enemy*w[10]+s.queue*w[11]+s.hurt*w[12]+s.enemyHurt*w[13]+s.cash*w[14]+s.round*w[15]+b.cover*w[16]+b.depth*w[17]+b.overlap*w[18]+b.bend*w[19])
return [100000,v0,v1]
}
}
