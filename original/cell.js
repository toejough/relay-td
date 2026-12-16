globalThis.createCell = ({tokens,keys,rows,outputs},observe=()=>{})=>{
  const v=new Float32Array(tokens.length+keys.length+rows.length)
  return token=>{
    v.fill(0,0,tokens.length)
    v[tokens.indexOf(token)]=1
    let i=tokens.length+keys.length
    for(const row of rows){
      let z=row[0]
      for(let j=1;j<row.length;j+=2) z+=v[row[j]]*row[j+1]
      v[i++]=Math.max(0,z)
    }
    observe(v)
    return Object.fromEntries(keys.map((k,j)=>[k,v[tokens.length+j]=v[outputs[j]]]))
  }
}
