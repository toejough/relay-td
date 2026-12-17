export const playerTargets={Easy:90,Normal:50,Hard:10,Extreme:1}
export const liveGrowth=[8,16,24,32]
// Compiler inputs. Match neutral attack points over waves 1–20
// and the final allowance. Live pressure can still change actual spending.
export function schedule(rates,smooth=false){
 if(rates.length!==4||rates.some(x=>!Number.isInteger(x)||x<0||x>64))
   throw Error('Expected four growth rates in 0..64')
 const staged=[0]
 for(let i=0;i<19;i++)staged.push(staged[i]+rates[Math.floor(i/5)])
 if(!smooth)return staged
 const weight=i=>Math.min(14,5+i)
 const total=values=>values.reduce((sum,x,i)=>sum+x*weight(i),0)
 const line=staged.map((_,i)=>i*staged[19]/19)
 const bend=staged.map((_,i)=>i*(i-19))
 const curvature=(total(staged)-total(line))/total(bend)
 // Round a quadratic to whole HP with minimum squared error subject
 // to the same total points as the staged control.
 let paths=new Map([[0,{cost:0,values:[]}]])
 for(const [i,x] of line.entries()){
   const ideal=x+curvature*bend[i],next=new Map()
   for(const [sum,path] of paths)for(const value of new Set([Math.floor(ideal),Math.ceil(ideal)])){
     const key=sum+value*weight(i),cost=path.cost+(value-ideal)**2
     if(cost<(next.get(key)?.cost??Infinity))next.set(key,{cost,values:[...path.values,value]})
   }
   paths=next
 }
 const result=paths.get(total(staged))?.values
 if(!result||result.some((x,i)=>i&&x<result[i-1]))throw Error('No monotone matched schedule')
 return result
}
