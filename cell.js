function evaluateRows(bank,x,offset){
    let i=offset
    for(const row of bank){
      let z=row[0]
      for(let j=1;j<row.length;j+=2)z+=x[row[j]]*row[j+1]
      x[i++]=Math.max(0,z)
    }
}

// Profile data can only populate the compiler's designated bias rows.
globalThis.blankProfile=model=>model.learning.outputs.map(()=>0)
function checkProfile(model,values){
  if(!Array.isArray(values)||values.length!==model.learning.outputs.length||
      !values.every(x=>Number.isInteger(x)&&x>=0&&x<=model.learning.limit))
    throw Error('Invalid memory profile')
}
function writeBias(bank,rows,values,offset=0){
  rows.forEach((i,j)=>{bank[i]=[values[offset+j]]})
}
globalThis.learnProfile=(model,values,action,state)=>{
  checkProfile(model,values)
  const {tokens,keys,learning}=model
  const bank=learning.rows.slice(),base=tokens.length+keys.length
  const x=new Float32Array(base+bank.length)
  const index=tokens.indexOf(action)
  if(index<0)throw Error('Unknown observation')
  if(state)keys.forEach((key,i)=>{x[tokens.length+i]=state[key]})
  x[index]=1
  writeBias(bank,learning.bias,values)
  evaluateRows(bank,x,base)
  return learning.outputs.map(i=>x[i])
}

globalThis.createDefender=(model,policy='responsive',values=blankProfile(model))=>{
  checkProfile(model,values)
  const {tokens,keys,defender}=model
  const bank=defender.rows.slice()
  writeBias(bank,defender.bias,values,model.learning.opponent.length)
  const index=defender.decisions[policy]
  if(!Number.isInteger(index))throw Error('Unknown policy')
  const base=tokens.length+keys.length
  const x=new Float32Array(base+defender.rows.length)
  function decide(state){
    for(let i=0;i<keys.length;i++)x[tokens.length+i]=state[keys[i]]
    evaluateRows(bank,x,base)
    decide.hasChoice=!!x[defender.choice]
    return x[index]?tokens[x[index]]:null
  }
  return decide
}

// Sparse calls reuse a single private scratch vector per kernel. Recurrent
// outputs remain in the calling lane, never in the shared scratch space.
function kernelRunner(model){
  const work=model.kernels.map(k=>new Float32Array(k.arity+k.bank.length))
  return (rows,x,base)=>{
    let output=base
    for(const page of rows)for(let cursor=0;cursor<page.length;){
      const code=page[cursor++]
      if(code>=0){
        let z=page[cursor++]
        const end=cursor+code*2
        while(cursor<end)z+=x[page[cursor++]]*page[cursor++]
        x[output++]=Math.max(0,z)
        continue
      }
      const id=-1-code,k=model.kernels[id],v=work[id]
      for(let j=0;j<k.arity;j++)v[j]=x[page[cursor++]]
      for(let n=0;n<k.repeat;n++){
        evaluateRows(k.bank,v,k.arity)
        if(n+1===k.repeat)break
        // Recurrent kernels feed their output prefix back into their inputs.
        // The remaining inputs stay fixed throughout the iteration.
        let stable=true
        for(let j=0;j<k.outputs.length;j++){
          const value=v[k.outputs[j]]
          if(v[j]!==value)stable=false
          v[j]=value
        }
        if(stable)break
      }
      for(const index of k.outputs)x[output++]=v[index]
    }
  }
}

// The graph requests more lanes. Move named registers without taking an
// extra simulation step. A larger snapshot can resume in a fresh instance.
function elasticCell(root,observe){
  let graph=root,cell=createCell(root,observe,true)
  function change(next){
    graph=next
    cell=createCell(next,observe,true)
  }
  function expand(state){
    if(!state[graph.elastic.when])return state
    const next=root.reshape(Math.ceil(graph.elastic.size*1.5))
    const snapshot=cell.snapshot()
    snapshot.state=next.keys.map(k=>k===graph.elastic.when?0:state[k]??0)
    change(next)
    return cell.restore(snapshot)
  }
  function infer(token){
    const state=expand(cell(token))
    return state
  }
  infer.stages=function*(token){return infer(token)}
  infer.state=()=>cell.state()
  infer.snapshot=()=>({...cell.snapshot(),size:graph.elastic.size})
  infer.restore=s=>{
    if(s.hash!==root.hash||!Number.isSafeInteger(s.size)||s.size<root.elastic.size||s.size>s.state.length)
      throw Error('Incompatible replay dimensions')
    if(graph.elastic.size!==s.size)change(s.size===root.elastic.size?root:root.reshape(s.size))
    return expand(cell.restore(s))
  }
  Object.defineProperty(infer,'graph',{get:()=>graph})
  return infer
}

// Sparse recurrent inference. Each instance owns its writable rows.
// A rollout runs the same graph on a private copy and returns one scalar.
globalThis.createCell = (model,observe=()=>{},fixed=false)=>{
  if(model.elastic&&!fixed)return elasticCell(model,observe)
  const run=model.kernels?kernelRunner(model):evaluateRows
  const {tokens,keys,rows,outputs,writes=[],searches=[]}=model
  const bank=rows.slice(), base=tokens.length+keys.length
  const v=new Float32Array(base+(model.rowCount??rows.length))
  for(const {row} of writes)bank[row]=rows[row].slice()
  function sync(x){
    for(const {row,column,key} of writes)bank[row][column]=x[key]
  }
  function forward(x,t){
    x.fill(0,0,tokens.length)
    if(Array.isArray(t)){for(const i of t)x[i]=1}
    else x[t]=1
    run(bank,x,base)
    for(let j=0;j<outputs.length;j++)x[tokens.length+j]=x[outputs[j]]
    sync(x)
  }
  function rollout(copy,search,branch,trace){
    copy.set(v.subarray(0,base))
    sync(copy)
    forward(copy,branch)
    let action=search.begin
    if(search.policy){
      const policy=createDefender(model,search.policy,memory)
      for(let j=0;j<(search.orders??1);j++){
        const order=policy(Object.fromEntries(keys.map((key,i)=>[key,copy[tokens.length+i]])))
        action=tokens.indexOf(order)
        if(action<0)throw Error('Missing trial decision')
        if(action===search.begin)break
        forward(copy,action)
        if(j+1===search.orders)throw Error('Incomplete trial orders')
      }
    }
    forward(copy,search.begin)
    const observeTrial=trace?.(branch,copy)
    for(let n=0;n<search.limit&&copy[search.running];n++){
      forward(copy,search.advance)
      observeTrial?.(copy)
    }
    return action
  }
  // Run model-defined policies on private state, then replay each order
  // sequence against the same branches. Only the compiled selector ranks
  // outcomes. Restore writable rows before yielding to the browser.
  infer.plan=function* (){
    const graph=model.defender.shopping
    const x=new Float32Array(graph.offset+graph.rows.length)
    x.set(v.subarray(0,base))
    evaluateRows(graph.rows,x,graph.offset)
    const copy=new Float32Array(v.length),plans=[]
    function restore(){
      copy.set(v.subarray(0,base))
      sync(copy)
    }
    for(const [k,policy] of graph.policies.entries()){
      if(!x[graph.enabled[k]])continue
      const decide=createDefender(model,policy,memory)
      const orders=[]
      try{
        restore()
        for(;;){
          const state=Object.fromEntries(keys.map((key,i)=>[key,copy[tokens.length+i]]))
          const t=tokens.indexOf(decide(state))
          if(t===graph.begin)break
          if(t<0||orders.length>=graph.maxOrders)throw Error('Invalid plan')
          orders.push(t)
          forward(copy,t)
        }
      }finally{sync(v)}
      plans[k]=orders.map(t=>tokens[t])
      yield* simulate(graph.trials[k],orders)
    }
    function* simulate(trials,orders){
      for(const trial of trials){
        try{
          restore()
          forward(copy,trial.action)
          for(const t of orders)forward(copy,t)
          if(trial.after!==undefined)forward(copy,trial.after)
          forward(copy,graph.begin)
          for(let i=0;i<graph.limit&&copy[graph.running]&&!copy[graph.terminal];i++)
            forward(copy,graph.advance)
          if(copy[graph.running]&&!copy[graph.terminal])throw Error('Incomplete planning trial')
          for(const [from,to] of trial.read)x[to]=copy[from]
        }finally{sync(v)}
        yield trial.action
      }
    }
    evaluateRows(graph.rows,x,graph.offset)
    const winner=x[graph.winner]-1
    // Parallel proposals start from the same snapshot without any orders.
    if(graph.reply?.trials.length){
      yield* simulate(graph.reply.trials,[])
      evaluateRows(graph.rows,x,graph.offset)
    }
    const result={orders:plans[winner],winner,plans,scores:plans.map((_,i)=>x[graph.scores[i]])}
    if(graph.reply){
      const index=x[graph.reply.choice]-1
      const trial=graph.reply.trials[index]
      result.reply={index,scores:graph.reply.scores.map(i=>x[i]),
        action:tokens[trial.action],after:tokens[trial.after]}
    }
    return result
  }
  // Read-only probes for the Observatory. Never resolve or commit a search.
  infer.examine=(branches,trace)=>{
    const copy=new Float32Array(v.length)
    try{
      for(const branch of branches){
        const search=searches.find(q=>q.branches.includes(branch))
        if(!search||!model.display.holds.includes(branch))throw Error('Invalid probe')
        rollout(copy,search,branch,trace)
      }
    }finally{sync(v)}
  }
  function* stages(token,trace){
    // Simultaneous inputs use disjoint one-hot groups declared by the model.
    const groups=model.inputGroups
    const t=Array.isArray(token)?token.map(a=>tokens.indexOf(a)):tokens.indexOf(token)
    if(Array.isArray(t)){
      if(!groups||groups.length!==t.length||groups.some((g,i)=>!g.includes(t[i])))throw Error('Invalid input group')
    }else if(groups?.some(g=>g.includes(t)))throw Error('Incomplete input group')
    if((!Array.isArray(t)&&t<0)||searches.some(q=>q.branches.includes(t)||q.resolve===t))throw Error('Invalid input')
    infer.trials=[]
    // Probe eligibility on the committed inputs, including after restore.
    // Internal activations from the preceding pass describe an older board.
    let probe
    for(const search of searches){
      if(t!==search.action)continue
      if(!probe){
        probe=new Float32Array(v.length)
        probe.set(v.subarray(tokens.length,base),tokens.length)
        evaluateRows(bank,probe,base)
      }
      if(!search.enable.some(i=>probe[i]))continue
      const copy=new Float32Array(v.length)
      for(const [j,branch] of search.branches.entries()){
        if(!probe[search.enable[j]])continue
        let action
        try{action=rollout(copy,search,branch,trace)}finally{sync(v)}
        if(search.actions)v[search.actions[j]]=action
        v[search.results[j]]=copy[search.value]
        infer.trials.push({branch,score:copy[search.value]})
        yield branch
      }
      sync(v)
      if(search.resolve!==undefined)forward(v,search.resolve)
    }
    forward(v,t)
    for(const next of model.follow||[])if(v[next.when])return yield* stages(tokens[next.action],trace)
    observe(v)
    return infer.state()
  }
  // Headless callers drain synchronously. The interactive view may paint
  // after each trial, without changing its order or consuming a game tick.
  function infer(token,trace){
    const it=stages(token,trace)
    let step=it.next()
    while(!step.done)step=it.next()
    return step.value
  }
  infer.stages=stages
  let memory=blankProfile(model)
  infer.loadProfile=values=>{
    checkProfile(model,values)
    memory=values.slice()
    writeBias(bank,model.learning.opponent,memory)
    if(model.learning.trained!==undefined)bank[model.learning.trained]=[memory.at(-1)]
  }
  infer.weights=()=>writes.map(({row,column})=>bank[row][column])
  // Only recurrent state crosses an inference boundary. Writable coefficients
  // are exact projections of state keys, including after a planning search.
  infer.state=()=>Object.fromEntries(keys.map((key,j)=>[key,v[tokens.length+j]]))
  infer.snapshot=()=>({schema:2,hash:model.hash,memory:memory.slice(),state:Array.from(v.subarray(tokens.length,base))})
  infer.restore=snapshot=>{
    if(model.schema!==1||!model.hash||snapshot.schema!==2||snapshot.hash!==model.hash)
      throw Error('Incompatible replay model')
    if(!Array.isArray(snapshot.state)||snapshot.state.length!==keys.length||
       !snapshot.state.every(x=>Number.isFinite(x)&&Math.fround(x)===x))
      throw Error('Invalid replay state')
    infer.loadProfile(snapshot.memory)
    v.fill(0)
    v.set(snapshot.state,tokens.length)
    sync(v)
    infer.trials=[]
    return infer.state()
  }
  return infer
}

// An ordered input tape preserves decisions between clock pulses. Private
// replay cells never invoke the live observer or use its mutable rows.
globalThis.createReplay=(model,live)=>{
  const records=[]
  const edits=Object.values(model.editor).flat()
  const setup=new Set(['reset','deal',...model.attacks,...edits,...model.modes,...model.controls,...model.seeds])
  let current,previous,seed
  const placement=token=>model.towers.find(t=>token.startsWith(t.name))
  function transfer(controller){
    if(current)current.transfers.push({at:current.inputs.length,controller})
  }
  function record(token,before,after,controller='human',futures,lesson=false){
    if(token==='reset'){
      records.length=0
      current=previous=seed=null
      return
    }
    if(model.seeds.includes(token))seed=token
    if(!seed)return
    if(model.seeds.includes(token)||model.modes.includes(token)||model.controls.includes(token)){
      current={start:live.snapshot(),inputs:[],previous,seed,futures,transfers:[{at:0,controller}]}
      return
    }
    if(lesson)(current.lessons??=[]).push(current.inputs.length)
    current.inputs.push(token)
    if(placement(token)&&after.cash<before.cash)previous=token
    if(token==='step'&&(after.lost||!after.clock)){
      const end=live.snapshot()
      records.unshift({...current,end})
      if(records.length>8)records.pop()
      current={start:end,inputs:[],previous,seed,futures,transfers:[{at:0,controller}]}
      return true
    }
  }

  // A deliberately limited proxy. Repeat the last pre-wave tower once on
  // the nearest available site. With no history or budget, keep the board.
  function continuation(start,last){
    if(!last)return null
    const tower=placement(last)
    const [x,y]=model.pads[Number(last.slice(tower.name.length))]
    let distance=Infinity,choice=null
    model.pads.forEach(([u,v],i)=>{
      const d=(x-u)**2+(y-v)**2
      if(start['buy'+i]&&tower.cost[0]<=start.cash&&d<distance){
        distance=d
        choice=tower.name+i
      }
    })
    return choice
  }

  function advance(cell,before,action,lesson){
    let state=cell(action)
    if(lesson)cell.loadProfile(learnProfile(model,cell.snapshot().memory,action,before))
    if(state.pending)state=cell('deal')
    return state
  }

  // Copy the history through the selected frame. New orders never teach
  // the profile. The finished tape goes through the usual replay verifier.
  function fork(tape,at=0,observe){
    if(!Number.isInteger(at)||at<0||at>=tape.inputs.length)throw RangeError('Choose an unfinished frame')
    const branch={start:tape.start,seed:tape.seed,previous:tape.previous,forkAt:at,
      inputs:tape.inputs.slice(0,at),lessons:(tape.lessons||[]).filter(i=>i<at),
      transfers:[...tape.transfers.filter(t=>t.at<at),{at,controller:'human'}]}
    let ready=false
    const cell=createCell(model,v=>{if(ready)observe?.(v)})
    let state=cell.restore(branch.start)
    branch.inputs.forEach((action,i)=>{
      state=advance(cell,state,action,branch.lessons.includes(i))
    })
    ready=true
    return {
      get state(){return state},
      send(action){
        if(branch.end)throw Error('Timeline finished')
        if(setup.has(action))
          throw Error('Cannot change timeline setup')
        state=advance(cell,state,action,false)
        branch.inputs.push(action)
        if(action==='step'&&(state.lost||!state.clock)){
          branch.end=cell.snapshot()
          return branch
        }
      }
    }
  }

  // Reissue the recorded defense at the same input boundaries. A longer
  // attack runs on without extra orders, a shorter one ends immediately.
  function attack(tape,k,observe){
    if(!Number.isInteger(k)||!model.attacks[k])throw RangeError('Unknown formation')
    const cell=createCell(model)
    cell.restore(tape.start)
    let plan=cell(model.attacks[k])
    let cursor=tape.inputs.indexOf('launch')
    if(cursor<0)throw Error('Missing launch')
    const prepare=()=>fork({...tape,start:cell.snapshot(),lessons:[]},cursor,observe)
    let player=prepare(),custom=false
    return {
      get state(){return player.state},
      get custom(){return custom},
      configure(...actions){
        if(player.state.clock||actions.some(a=>!edits.includes(a)))throw Error('Invalid formation edit')
        for(const action of actions)plan=cell(action)
        custom=true
        player=prepare()
      },
      retry(){
        cursor=tape.inputs.indexOf('launch')
        player=prepare()
      },
      send(action){
        if(action==='launch'&&cursor===tape.inputs.indexOf('launch')){
          cursor++
          return player.send(action)
        }
        if(action!=='step'||!player.state.clock)throw Error('Recorded defense only')
        while(cursor<tape.inputs.length&&tape.inputs[cursor]!=='step')
          player.send(tape.inputs[cursor++])
        cursor++
        const result=player.send('step')
        if(result)return {...result,attack:plan.formation-1,custom,transfers:tape.transfers.filter(t=>t.at<result.inputs.length)}
      }
    }
  }

  function replay(tape,edit){
    const cell=createCell(model)
    let state=cell.restore(tape.start)
    const frames=[{state,tick:0,action:'Start',spent:0}]
    let tick=0,spent=0
    const proxy=edit==='shadow'
    const proposed=proxy&&continuation(state,tape.previous)
    function apply(action,lesson=false){
      const before=state
      if(action)state=advance(cell,state,action,lesson)
      if(action==='step')tick++
      else spent+=Math.max(0,before.cash-state.cash)
      frames.push({state,tick,spent,action:action||'Wait'})
    }
    if(Object.hasOwn(model.defender.decisions,edit)){
      const decide=createDefender(model,edit,tape.start.memory)
      while(!state.clock){
        const action=decide(state)
        if(!action||frames.length>128)throw Error('Invalid defender plan')
        apply(action)
      }
    }else{
      // Preserve alignment by input index. The shadow ignores human orders.
      // Its own planning decision is made before launch even on an empty tape.
      for(const [i,input] of tape.inputs.entries()){
        if(state.lost||(tick&&!state.clock))break
        if(input==='step'||input==='launch'){
          if(proxy&&i===0&&proposed)apply(proposed)
          apply(input,!edit&&tape.lessons?.includes(i))
        }else if(proxy)apply(i===0?proposed:null)
        else apply(edit?.index===i?edit.action:input,!edit&&tape.lessons?.includes(i))
      }
    }
    // A changed defense may need additional pulses to finish the same wave.
    if(edit)while(state.clock&&!state.lost&&tick<256)apply('step')
    if(state.clock&&!state.lost)throw Error('Replay did not finish')
    if(!edit&&JSON.stringify(cell.snapshot())!==JSON.stringify(tape.end))
      throw Error('Replay failed to match recorded state')
    return frames
  }
  return {record,records,replay,transfer,fork,attack}
}
