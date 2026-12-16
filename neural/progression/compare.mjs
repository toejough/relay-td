import {play} from './play.mjs'
for(const mode of ['Easy','Normal','Hard','Extreme']){
  for(const policy of ['fixed','adapt']){
    const results=[19,43].map(seed=>{
      const {s}=play(mode,seed,32,false,policy)
      return {wave:s.units,lives:s.life}
    })
    console.log(mode,policy,results)
  }
}
