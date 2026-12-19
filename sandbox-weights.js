globalThis.sandboxWeights={
cost(x){
const v0=Math.max(0,0+x.hp*1+x.power*1+x.reach*1+x.rate*1+x.strategic*1+x.speed*1)
return v0
},
valid(x,mobile){
const v0=Math.max(0,1+x.hp*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,x.hp+100*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+x.power*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,x.power+50*-1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,1+x.reach*-1)
const v9=Math.max(0,1+v8*-1)
const v10=Math.max(0,x.reach+15*-1)
const v11=Math.max(0,1+v10*-1)
const v12=Math.max(0,1+x.rate*-1)
const v13=Math.max(0,1+v12*-1)
const v14=Math.max(0,x.rate+20*-1)
const v15=Math.max(0,1+v14*-1)
const v16=Math.max(0,0+x.strategic*-1)
const v17=Math.max(0,1+v16*-1)
const v18=Math.max(0,x.strategic+1*-1)
const v19=Math.max(0,1+v18*-1)
const v20=Math.max(0,mobile+x.speed*-1)
const v21=Math.max(0,1+v20*-1)
const v22=Math.max(0,x.speed+mobile*10*-1)
const v23=Math.max(0,1+v22*-1)
const v24=Math.max(0,-11+v1*1+v3*1+v5*1+v7*1+v9*1+v11*1+v13*1+v15*1+v17*1+v19*1+v21*1+v23*1)
return v24
},
upgrade(x,y,paid){
const v0=Math.max(0,0+y.hp*1+x.hp*-1)
const v1=Math.max(0,0+y.power*1+x.power*-1)
const v2=Math.max(0,0+y.reach*1+x.reach*-1)
const v3=Math.max(0,0+y.rate*1+x.rate*-1)
const v4=Math.max(0,0+y.strategic*1+x.strategic*-1)
const v5=Math.max(0,0+y.speed*1+x.speed*-1)
const v6=Math.max(0,1+v0*-1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,paid.hp+0*-1)
const v9=Math.max(0,1+v8*-1)
const v10=Math.max(0,-1+v7*1+v9*1)
const v11=Math.max(0,1+v1*-1)
const v12=Math.max(0,1+v11*-1)
const v13=Math.max(0,paid.power+0*-1)
const v14=Math.max(0,1+v13*-1)
const v15=Math.max(0,-1+v12*1+v14*1)
const v16=Math.max(0,1+v2*-1)
const v17=Math.max(0,1+v16*-1)
const v18=Math.max(0,paid.reach+0*-1)
const v19=Math.max(0,1+v18*-1)
const v20=Math.max(0,-1+v17*1+v19*1)
const v21=Math.max(0,1+v3*-1)
const v22=Math.max(0,1+v21*-1)
const v23=Math.max(0,paid.rate+0*-1)
const v24=Math.max(0,1+v23*-1)
const v25=Math.max(0,-1+v22*1+v24*1)
const v26=Math.max(0,1+v4*-1)
const v27=Math.max(0,1+v26*-1)
const v28=Math.max(0,paid.strategic+0*-1)
const v29=Math.max(0,1+v28*-1)
const v30=Math.max(0,-1+v27*1+v29*1)
const v31=Math.max(0,1+v5*-1)
const v32=Math.max(0,1+v31*-1)
const v33=Math.max(0,paid.speed+0*-1)
const v34=Math.max(0,1+v33*-1)
const v35=Math.max(0,-1+v32*1+v34*1)
const v36=Math.max(0,x.hp+y.hp*-1)
const v37=Math.max(0,1+v36*-1)
const v38=Math.max(0,x.power+y.power*-1)
const v39=Math.max(0,1+v38*-1)
const v40=Math.max(0,x.reach+y.reach*-1)
const v41=Math.max(0,1+v40*-1)
const v42=Math.max(0,x.rate+y.rate*-1)
const v43=Math.max(0,1+v42*-1)
const v44=Math.max(0,x.strategic+y.strategic*-1)
const v45=Math.max(0,1+v44*-1)
const v46=Math.max(0,x.speed+y.speed*-1)
const v47=Math.max(0,1+v46*-1)
const v48=Math.max(0,-5+v37*1+v39*1+v41*1+v43*1+v45*1+v47*1)
const v49=Math.max(0,0+v10*1+v15*1+v20*1+v25*1+v30*1+v35*1)
const v50=Math.max(0,0+v0*1+v1*1+v2*1+v3*1+v4*1+v5*1+v10*1+v15*1+v20*1+v25*1+v30*1+v35*1)
const v51=Math.max(0,0+paid.hp*1+v10*1)
const v52=Math.max(0,0+paid.power*1+v15*1)
const v53=Math.max(0,0+paid.reach*1+v20*1)
const v54=Math.max(0,0+paid.rate*1+v25*1)
const v55=Math.max(0,0+paid.strategic*1+v30*1)
const v56=Math.max(0,0+paid.speed*1+v35*1)
return {valid:v48,fees:v49,cost:v50,paid:{hp:v51,power:v52,reach:v53,rate:v54,strategic:v55,speed:v56}}
},
source(a){
const v0=Math.max(0,1+a.hp*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,a.queued+0*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,-2+a.spec.strategic*1+v1*1+v3*1)
const v5=Math.max(0,-1000+v4*1001+a.step*1)
return v5
},
release(delay){
const v0=Math.max(0,delay+0*-1)
const v1=Math.max(0,1+v0*-1)
return v1
},
refund(hp,spent){
const v0=Math.max(0,hp+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,0+v1*spent)
return v2
},
delay(i){
const v0=Math.max(0,0+i*10)
return v0
},
guide(a,b,end){
const v0=Math.max(0,end+b.step*-1+a.step*-1)
const v1=Math.max(0,a.step+b.step*1+end*-1)
const v2=Math.max(0,0+b.spec.strategic*1000+v0*-1+v1*-1)
return v2
},
settled(hold,strategic,hp){
const v0=Math.max(0,hp+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,-1+strategic*1+v1*1)
const v3=Math.max(0,0+hold*1+v2*1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,1+v4*-1)
return v5
},
busy(mobile,hold,found){
const v0=Math.max(0,hold+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,-1+mobile*1+v1*1)
const v3=Math.max(0,0+v2*1+found*1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,1+v4*-1)
return v5
},
rank(a,b,d){
const v0=Math.max(0,d+a.radius2*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,0+a.mobile*1+b.mobile*1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,-1+v1*1+v4*1)
const v6=Math.max(0,-400000+v5*500000+b.spec.strategic*200000+b.mobile*100000+d*-1)
return v6
},
step(a,found,arrived,goal){
const v0=Math.max(0,20+a.charge*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,-1+found*1+v1*1)
const v3=Math.max(0,0+a.charge*1+v2*-20+a.spec.rate*1)
const v4=Math.max(0,-20+v3*1+found*-40)
const v5=Math.max(0,0+v3*1+v4*-1)
const v6=Math.max(0,-50+a.spec.power*1+v2*50)
const v7=Math.max(0,0+a.spec.speed*1+arrived*-10+a.hold*-10)
const v8=Math.max(0,a.join+v7*-1)
const v9=Math.max(0,0+v7*1+a.join*-1)
const v10=Math.max(0,goal+a.step*-1)
const v11=Math.max(0,a.step+goal*-1)
const v12=Math.max(0,0+v10*1+v9*-1)
const v13=Math.max(0,0+v11*1+v9*-1)
const v14=Math.max(0,goal+v12*-1+v13*1)
return {hit:v6,charge:v5,step:v14,join:v8}
}
}
