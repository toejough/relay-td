// Isolated compiler. All steps, including order rejection, run in createCell.
import './cell.js'

export function factory({storage=6,power=12,job=3,horizon=4}={}){
  for(const n of [storage,power])if(!Number.isInteger(n)||n<0||n>12)throw RangeError('Expected 0–12')
  for(const n of [job,horizon])if(!Number.isInteger(n)||n<1||n>12)throw RangeError('Expected 1–12')
  const orders=[]
  for(const access of [true,false])
    for(let mine=0;mine<=3;mine++)
      for(let make=0;make<=3;make++)
        orders.push({access,mine,make,token:[+access,mine,make].join('/')})
  const tokens=[...orders.map(o=>o.token),'reset']
  const initial={stock:6,energy:power,store:0,progress:0,bodies:0,tick:0,ok:0}
  const keys=Object.keys(initial),rows=[],base=tokens.length+keys.length
  const s=Object.fromEntries(keys.map((k,i)=>[k,tokens.length+i]))
  const r=(bias,...terms)=>base+rows.push([bias,...terms.flat()])-1
  const read=k=>r(0,...orders.map((o,i)=>[i,+o[k]]))
  const x=read('mine'),y=read('make'),link=read('access'),reset=tokens.length-1
  const work=r(0,[x,1],[y,1])
  // Use opening inventory for assembly. Freed storage can receive new stock.
  const errors=[
    r(-3,[work,1]),r(0,[work,1],[s.energy,-1]),r(0,[x,1],[link,-3]),
    r(0,[x,1],[s.stock,-1]),r(0,[y,1],[s.store,-1]),
    r(-storage,[s.store,1],[x,1],[y,-1]),r(1-horizon,[s.tick,1])
  ]
  const ok=r(1,[reset,-1],...errors.map(i=>[i,-1]))
  const gate=i=>r(-3,[ok,3],[i,1])
  const mined=gate(x),built=gate(y)
  const total=r(0,[s.progress,1],[built,1])
  // At most three units of assembly can cross job boundaries this tick.
  const thresholds=[1,2,3].map(n=>r(1,[r(n*job,[total,-1]),-1]))
  const done=r(0,...thresholds.map(i=>[i,1]))
  const next={
    stock:r(0,[s.stock,1],[mined,-1]),
    energy:r(0,[s.energy,1],[mined,-1],[built,-1]),
    store:r(0,[s.store,1],[mined,1],[built,-1]),
    progress:r(0,[total,1],[done,-job]),
    bodies:r(0,[s.bodies,1],[done,1]),
    tick:r(0,[s.tick,1],[ok,1]),ok
  }
  const outputs=keys.map(k=>r(0,[r(0,[next[k],1],[reset,-12]),1],[reset,initial[k]]))
  const graph={tokens,keys,rows,outputs,schema:1,hash:['factory-v2',storage,power,job,horizon].join('-'),
    learning:{outputs:[],opponent:[]}}
  return {orders,graph,cell:()=>createCell(graph)}
}
