import {play} from './play.mjs'
if(!process.argv.includes('--matched'))for(const mode of ['Easy','Normal','Hard','Extreme']){
  for(const policy of ['fixed','adapt']){
    const results=[19,43].map(seed=>{
      const {s}=play(mode,seed,32,false,policy)
      return {wave:s.units,lives:s.life}
    })
    console.log(mode,policy,results)
  }
}

// Both compiled heads have the same action space and see the same board.
// Each plays its own subsequent waves, so these are paired starts, not
// controlled single-purchase interventions.
export function neuralRun(mode,seed,policy,limit=32){
  const decide=createDefender(model,policy),game=createCell(model)
  game('reset');game(mode)
  let s=game('seed'+seed)
  for(let i=0;i<limit&&!s.lost;i++){
    let orders=0
    while(!s.clock){
      const action=decide(s)
      if(!action||++orders>128)throw Error('Defender failed to launch')
      s=game(action)
    }
    while(s.clock&&!s.lost)s=game('step')
    if(s.pending)s=game('deal')
  }
  return {wave:s.units,lives:s.life}
}
if(!process.argv.includes('--matched'))for(const mode of model.modes)for(const policy of ['steady','responsive']){
  console.log(mode,policy,[19,43].map(seed=>neuralRun(mode,seed,policy)))
}

// Diagnostic on the Hard run where the policies lost different numbers of
// lives. At each decision both forks inherit the exact responsive board.
if(process.argv.includes('--matched')){
  const game=createCell(model),lab=createReplay(model,game)
  game('reset');game('Hard');game('seed19')
  let differing=0
  for(let wave=1;wave<=32;wave++){
    const tape={start:game.snapshot()}
    const [a,b]=['responsive','steady'].map(policy=>lab.replay(tape,policy))
    if(a.map(f=>f.action).join()!==b.map(f=>f.action).join())differing++
    if(a.at(-1).state.life!==b.at(-1).state.life)
      console.log('Different lives',wave,[a,b].map(x=>[x.at(-1).state.life,x.at(-1).spent]))
    for(const {action} of a.slice(1))if(game(action).pending)game('deal')
    if(game.state().lost)break
  }
  console.log('Matched Hard seed 19, different order sequences',differing)
}
