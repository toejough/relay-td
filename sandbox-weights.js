globalThis.sandboxWeights={
armed(x){
const v0=Math.max(0,1+x.power*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+x.reach*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+x.rate*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,-2+v1*1+v3*1+v5*1)
return v6
},
health(x){
const v0=Math.max(0,1+x.hp*1)
return v0
},
contactRange(x){
const v0=Math.max(0,x.reach+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,x.reach+v1*1)
return v2
},
points(x){
const v0=Math.max(0,0+x.hp*1+x.power*1+x.reach*1+x.rate*1+x.strategic*1+x.speed*1)
return v0
},
equipped(level,bit){
const v0=Math.max(0,0+level*1+bit*1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+v1*-1)
return v2
},
cost(x){
const v0=Math.max(0,0+x.hp*1+(x.hpEquipped??0)*1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+v1*-1)
const v3=Math.max(0,0+x.power*1+(x.powerEquipped??0)*1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,0+x.reach*1+(x.reachEquipped??0)*1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,1+v7*-1)
const v9=Math.max(0,0+x.rate*1+(x.rateEquipped??0)*1)
const v10=Math.max(0,1+v9*-1)
const v11=Math.max(0,1+v10*-1)
const v12=Math.max(0,0+x.strategic*1+(x.strategicEquipped??0)*1)
const v13=Math.max(0,1+v12*-1)
const v14=Math.max(0,1+v13*-1)
const v15=Math.max(0,0+x.speed*1+(x.speedEquipped??0)*1)
const v16=Math.max(0,1+v15*-1)
const v17=Math.max(0,1+v16*-1)
const v18=Math.max(0,0+x.hp*1+v2*1+x.power*1+v5*1+x.reach*1+v8*1+x.rate*1+v11*1+x.strategic*1+v14*1+x.speed*1+v17*1)
return v18
},
adjust(level,bit,delta,remove){
const v0=Math.max(0,0+level*1+bit*1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+v1*-1)
const v3=Math.max(0,remove+0*-1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,level+delta*1+v2*1+1*-1+remove*-101)
const v6=Math.max(0,0+delta*1)
const v7=Math.max(0,0+v2*1+v6*1)
const v8=Math.max(0,1+v7*-1)
const v9=Math.max(0,1+v8*-1)
const v10=Math.max(0,-1+v4*1+v9*1)
return {level:v5,equipped:v10}
},
invoice(old,travel,arrival){
const v0=Math.max(0,arrival+travel*-1)
const v1=Math.max(0,travel+v0*1)
const v2=Math.max(0,v1+old*-1)
const v3=Math.max(0,old+v1*-1)
const v4=Math.max(0,v1+arrival*-1)
return {reserve:v0,total:v1,pay:v2,refund:v3,release:v4}
},
refit(a,x,count,linked,blocked){
const v0=Math.max(0,1+a.hp*1+x.hp*1+a.max*-1)
const v1=Math.max(0,x.strategic+0*-1)
const v2=Math.max(0,1+v1*-1)
const v3=Math.max(0,-1+a.spec.strategic*1+v2*1)
const v4=Math.max(0,count+1*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,-1+v3*1+v5*1)
const v7=Math.max(0,-1+v3*1+linked*1)
const v8=Math.max(0,x.speed+0*-1)
const v9=Math.max(0,1+v8*-1)
const v10=Math.max(0,-2+a.mobile*1+v9*1+blocked*1)
return {hp:v0,last:v6,busy:v7,stranded:v10}
},
valid(x,mobile){
const v0=Math.max(0,0+x.hp*1+(x.hpEquipped??0)*1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+v1*-1)
const v3=Math.max(0,0+x.power*1+(x.powerEquipped??0)*1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,0+x.reach*1+(x.reachEquipped??0)*1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,1+v7*-1)
const v9=Math.max(0,0+x.rate*1+(x.rateEquipped??0)*1)
const v10=Math.max(0,1+v9*-1)
const v11=Math.max(0,1+v10*-1)
const v12=Math.max(0,0+x.strategic*1+(x.strategicEquipped??0)*1)
const v13=Math.max(0,1+v12*-1)
const v14=Math.max(0,1+v13*-1)
const v15=Math.max(0,0+x.speed*1+(x.speedEquipped??0)*1)
const v16=Math.max(0,1+v15*-1)
const v17=Math.max(0,1+v16*-1)
const v18=Math.max(0,0+v2*1+v5*1+v8*1+v11*1+v14*1+v17*1)
const v19=Math.max(0,1+v18*-1)
const v20=Math.max(0,1+v19*-1)
const v21=Math.max(0,0+x.hp*-1)
const v22=Math.max(0,1+v21*-1)
const v23=Math.max(0,x.hp+100*-1)
const v24=Math.max(0,1+v23*-1)
const v25=Math.max(0,0+x.power*-1)
const v26=Math.max(0,1+v25*-1)
const v27=Math.max(0,x.power+50*-1)
const v28=Math.max(0,1+v27*-1)
const v29=Math.max(0,0+x.reach*-1)
const v30=Math.max(0,1+v29*-1)
const v31=Math.max(0,x.reach+15*-1)
const v32=Math.max(0,1+v31*-1)
const v33=Math.max(0,0+x.rate*-1)
const v34=Math.max(0,1+v33*-1)
const v35=Math.max(0,x.rate+20*-1)
const v36=Math.max(0,1+v35*-1)
const v37=Math.max(0,0+x.strategic*-1)
const v38=Math.max(0,1+v37*-1)
const v39=Math.max(0,x.strategic+1*-1)
const v40=Math.max(0,1+v39*-1)
const v41=Math.max(0,mobile+x.speed*-1)
const v42=Math.max(0,1+v41*-1)
const v43=Math.max(0,x.speed+mobile*10*-1)
const v44=Math.max(0,1+v43*-1)
const v45=Math.max(0,-12+v20*1+v22*1+v24*1+v26*1+v28*1+v30*1+v32*1+v34*1+v36*1+v38*1+v40*1+v42*1+v44*1)
return v45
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
seed(goal){
const v0=Math.max(0,0+goal*20000)
return v0
},
edge(score,enemy){
const v0=Math.max(0,-1+score*1+enemy*-136)
return v0
},
obstacle(mobile,hostile){
const v0=Math.max(0,mobile+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,-1+v1*1+hostile*1)
return v2
},
movementGap(x){
const v0=Math.max(0,x.speed+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,0+x.speed*1+(x.speedEquipped??0)*1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,0+v1*2+v4*-1)
return v5
},
towerTravel(x){
const v0=Math.max(0,0)
const v1=Math.max(0,0+x.power*1)
return {power:v0,powerEquipped:0,speed:v1,speedEquipped:1}
},
sameGear(x,y){
const v0=Math.max(0,0+x.hp*1+(x.hpEquipped??0)*1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+v1*-1)
const v3=Math.max(0,0+y.hp*1+(y.hpEquipped??0)*1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,y.hp+x.hp*-1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,x.hp+y.hp*-1)
const v9=Math.max(0,1+v8*-1)
const v10=Math.max(0,v5+v2*-1)
const v11=Math.max(0,1+v10*-1)
const v12=Math.max(0,v2+v5*-1)
const v13=Math.max(0,1+v12*-1)
const v14=Math.max(0,0+x.power*1+(x.powerEquipped??0)*1)
const v15=Math.max(0,1+v14*-1)
const v16=Math.max(0,1+v15*-1)
const v17=Math.max(0,0+y.power*1+(y.powerEquipped??0)*1)
const v18=Math.max(0,1+v17*-1)
const v19=Math.max(0,1+v18*-1)
const v20=Math.max(0,y.power+x.power*-1)
const v21=Math.max(0,1+v20*-1)
const v22=Math.max(0,x.power+y.power*-1)
const v23=Math.max(0,1+v22*-1)
const v24=Math.max(0,v19+v16*-1)
const v25=Math.max(0,1+v24*-1)
const v26=Math.max(0,v16+v19*-1)
const v27=Math.max(0,1+v26*-1)
const v28=Math.max(0,0+x.reach*1+(x.reachEquipped??0)*1)
const v29=Math.max(0,1+v28*-1)
const v30=Math.max(0,1+v29*-1)
const v31=Math.max(0,0+y.reach*1+(y.reachEquipped??0)*1)
const v32=Math.max(0,1+v31*-1)
const v33=Math.max(0,1+v32*-1)
const v34=Math.max(0,y.reach+x.reach*-1)
const v35=Math.max(0,1+v34*-1)
const v36=Math.max(0,x.reach+y.reach*-1)
const v37=Math.max(0,1+v36*-1)
const v38=Math.max(0,v33+v30*-1)
const v39=Math.max(0,1+v38*-1)
const v40=Math.max(0,v30+v33*-1)
const v41=Math.max(0,1+v40*-1)
const v42=Math.max(0,0+x.rate*1+(x.rateEquipped??0)*1)
const v43=Math.max(0,1+v42*-1)
const v44=Math.max(0,1+v43*-1)
const v45=Math.max(0,0+y.rate*1+(y.rateEquipped??0)*1)
const v46=Math.max(0,1+v45*-1)
const v47=Math.max(0,1+v46*-1)
const v48=Math.max(0,y.rate+x.rate*-1)
const v49=Math.max(0,1+v48*-1)
const v50=Math.max(0,x.rate+y.rate*-1)
const v51=Math.max(0,1+v50*-1)
const v52=Math.max(0,v47+v44*-1)
const v53=Math.max(0,1+v52*-1)
const v54=Math.max(0,v44+v47*-1)
const v55=Math.max(0,1+v54*-1)
const v56=Math.max(0,0+x.strategic*1+(x.strategicEquipped??0)*1)
const v57=Math.max(0,1+v56*-1)
const v58=Math.max(0,1+v57*-1)
const v59=Math.max(0,0+y.strategic*1+(y.strategicEquipped??0)*1)
const v60=Math.max(0,1+v59*-1)
const v61=Math.max(0,1+v60*-1)
const v62=Math.max(0,y.strategic+x.strategic*-1)
const v63=Math.max(0,1+v62*-1)
const v64=Math.max(0,x.strategic+y.strategic*-1)
const v65=Math.max(0,1+v64*-1)
const v66=Math.max(0,v61+v58*-1)
const v67=Math.max(0,1+v66*-1)
const v68=Math.max(0,v58+v61*-1)
const v69=Math.max(0,1+v68*-1)
const v70=Math.max(0,0+x.speed*1+(x.speedEquipped??0)*1)
const v71=Math.max(0,1+v70*-1)
const v72=Math.max(0,1+v71*-1)
const v73=Math.max(0,0+y.speed*1+(y.speedEquipped??0)*1)
const v74=Math.max(0,1+v73*-1)
const v75=Math.max(0,1+v74*-1)
const v76=Math.max(0,y.speed+x.speed*-1)
const v77=Math.max(0,1+v76*-1)
const v78=Math.max(0,x.speed+y.speed*-1)
const v79=Math.max(0,1+v78*-1)
const v80=Math.max(0,v75+v72*-1)
const v81=Math.max(0,1+v80*-1)
const v82=Math.max(0,v72+v75*-1)
const v83=Math.max(0,1+v82*-1)
const v84=Math.max(0,-23+v7*1+v9*1+v11*1+v13*1+v21*1+v23*1+v25*1+v27*1+v35*1+v37*1+v39*1+v41*1+v49*1+v51*1+v53*1+v55*1+v63*1+v65*1+v67*1+v69*1+v77*1+v79*1+v81*1+v83*1)
return v84
},
rivalTransfer(x,damage){
const v0=Math.max(0,x.speed+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,0+x.speed*1+(x.speedEquipped??0)*1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,0+v1*2+v4*-1)
const v6=Math.max(0,x.speed+v1*1)
const v7=Math.max(0,x.hp+damage*-1)
const v8=Math.max(0,v5+v7*-1)
const v9=Math.max(0,x.hp+v5*-1+v8*1)
const v10=Math.max(0,0+x.hp*1+(x.hpEquipped??0)*1)
const v11=Math.max(0,1+v10*-1)
const v12=Math.max(0,1+v11*-1)
const v13=Math.max(0,v8+x.power*-1)
const v14=Math.max(0,x.power+v8*-1+v13*1)
const v15=Math.max(0,0+x.power*1+(x.powerEquipped??0)*1)
const v16=Math.max(0,1+v15*-1)
const v17=Math.max(0,1+v16*-1)
const v18=Math.max(0,v13+x.reach*-1)
const v19=Math.max(0,x.reach+v13*-1+v18*1)
const v20=Math.max(0,0+x.reach*1+(x.reachEquipped??0)*1)
const v21=Math.max(0,1+v20*-1)
const v22=Math.max(0,1+v21*-1)
const v23=Math.max(0,v18+x.rate*-1)
const v24=Math.max(0,x.rate+v18*-1+v23*1)
const v25=Math.max(0,0+x.rate*1+(x.rateEquipped??0)*1)
const v26=Math.max(0,1+v25*-1)
const v27=Math.max(0,1+v26*-1)
return {speed:v6,hp:v9,hpEquipped:v12,power:v14,powerEquipped:v17,reach:v19,reachEquipped:v22,rate:v24,rateEquipped:v27}
},
take(value,amount){
const v0=Math.max(0,value+amount*-1)
return v0
},
arrive(tile,before,after){
const v0=Math.max(0,0+tile*1+before*1+after*1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+v1*-1)
return v2
},
contact(state,locked,speed,previous){
const v0=Math.max(0,1+state.hp*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,state.last+0*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,state.busy+0*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,state.stranded+0*-1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,-3+v1*1+v3*1+v5*1+v7*1)
const v9=Math.max(0,1+speed*-1)
const v10=Math.max(0,1+v9*-1)
const v11=Math.max(0,-1+v8*1+v10*1)
const v12=Math.max(0,v8+0*-1)
const v13=Math.max(0,1+v12*-1)
const v14=Math.max(0,-1+v13*1+previous*1)
const v15=Math.max(0,0+v11*1+v14*1)
const v16=Math.max(0,1+v15*-1)
const v17=Math.max(0,1+v16*-1)
const v18=Math.max(0,-1+locked*1+v17*1)
return {apply:v8,pursue:v18}
},
chase(mobile,point,here,locked,inRange,blocked,tick){
const v0=Math.max(0,here+0*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,-1+point*1+v1*1)
const v3=Math.max(0,inRange+0*-1)
const v4=Math.max(0,1+v3*-1)
const v5=Math.max(0,-1+locked*1+v4*1)
const v6=Math.max(0,0+v2*1+v5*1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,1+v7*-1)
const v9=Math.max(0,blocked+0*-1)
const v10=Math.max(0,1+v9*-1)
const v11=Math.max(0,tick+2700*-1)
const v12=Math.max(0,1+v11*-1)
const v13=Math.max(0,-3+mobile*1+v8*1+v10*1+v12*1)
return v13
},
stride(speed,distance,move){
const v0=Math.max(0,speed+distance*-1)
const v1=Math.max(0,speed+v0*-1+move*10+1*-10)
return v1
},
guide(strategic,d){
const v0=Math.max(0,-100000+strategic*200000+d*-1)
return v0
},
rank(a,b,d,lock=0,wall=0){
const v0=Math.max(0,d+a.radius2*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,1+a.spec.power*-1)
const v3=Math.max(0,1+v2*-1)
const v4=Math.max(0,1+a.spec.rate*-1)
const v5=Math.max(0,1+v4*-1)
const v6=Math.max(0,1+a.spec.reach*-1)
const v7=Math.max(0,1+v6*-1)
const v8=Math.max(0,-3+v1*1+v3*1+v5*1+v7*1)
const v9=Math.max(0,-2000000+v8*2200000+lock*400000+wall*800000+b.spec.strategic*100000+d*-1)
return v9
},
range(a,d){
const v0=Math.max(0,d+a.contact2*-1)
const v1=Math.max(0,1+v0*-1)
return v1
},
step(a,found){
const v0=Math.max(0,20+a.charge*-1)
const v1=Math.max(0,1+v0*-1)
const v2=Math.max(0,-1+found*1+v1*1)
const v3=Math.max(0,0+a.charge*1+v2*-20+a.spec.rate*1)
const v4=Math.max(0,-20+v3*1+found*-40)
const v5=Math.max(0,0+v3*1+v4*-1)
const v6=Math.max(0,-50+a.spec.power*1+v2*50)
return {hit:v6,charge:v5}
}
}
