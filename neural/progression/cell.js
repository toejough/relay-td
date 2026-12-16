// Sparse recurrent inference. Each instance owns its writable rows.
// A rollout runs the same graph on a private copy and returns one scalar.
globalThis.createCell = (model,observe=()=>{})=>{
  const {tokens,keys,rows,outputs,writes=[],searches=[]}=model
  const bank=rows.slice(), base=tokens.length+keys.length
  const v=new Float32Array(base+rows.length)
  for(const {row} of writes)bank[row]=rows[row].slice()
  function sync(x){
    for(const {row,column,key} of writes)bank[row][column]=x[key]
  }
  function forward(x,t){
    x.fill(0,0,tokens.length)
    x[t]=1
    let i=base
    for(const row of bank){
      let z=row[0]
      for(let j=1;j<row.length;j+=2)z+=x[row[j]]*row[j+1]
      x[i++]=Math.max(0,z)
    }
    for(let j=0;j<outputs.length;j++)x[tokens.length+j]=x[outputs[j]]
    sync(x)
  }
  function infer(token){
    const t=tokens.indexOf(token)
    if(t<0||searches.some(q=>q.branches.includes(t)||q.resolve===t))throw Error('Invalid input')
    infer.trials=[]
    for(const search of searches){
      if(t!==search.action||!search.enable.some(i=>v[i]))continue
      const copy=new Float32Array(v.length)
      for(const [j,branch] of search.branches.entries()){
        if(!v[search.enable[j]])continue
        copy.set(v.subarray(0,base))
        sync(copy)
        forward(copy,branch)
        forward(copy,search.begin)
        for(let n=0;n<search.limit&&copy[search.running];n++)forward(copy,search.advance)
        v[search.results[j]]=copy[search.value]
        infer.trials.push({branch,score:copy[search.value]})
      }
      sync(v)
      if(search.resolve!==undefined)forward(v,search.resolve)
    }
    forward(v,t)
    observe(v)
    return Object.fromEntries(keys.map((key,j)=>[key,v[tokens.length+j]]))
  }
  infer.weights=()=>writes.map(({row,column})=>bank[row][column])
  return infer
}
