import './running-lab.mjs'
import './running-config.js'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const {c,offsets,rival}=runningConfig
const hash=createHash('sha256')
const record=x=>hash.update(JSON.stringify(x)+'\n')
const state=a=>[a.kind,a.index,a.x,a.y,a.hp,a.cd,a.delay,a.step]
for(const delta of new Set(offsets))for(let site=-1;site<12;site++){
 const g=Running.setup({...c,B:22,E:1},delta)
 while(g.round<=3&&g.status===4){
   const d=Running.draft(g,0),bot=Running.plan(g,1,rival)
   if(site>=0)Running.buy(g,d,site)
   while(Running.buy(g,d,-1)){}
   record([d.orders,bot.orders])
   Running.commit(g,[d,bot])
   while(!g.status){
     assert(g.tick<2000)
     Running.tick(g,(a,b,m)=>record([a.side,a.kind,a.index,b.kind,b.index,m]))
     record([g.tick,g.status,g.players.map(p=>[p.cash,state(p.core),p.units.map(state)])])
   }
 }
}
// Captured before recipe extraction on the public 22-armor configuration.
assert.equal(hash.digest('hex'),'d72b69f0a5e4687e37a718738465fa498a0b64dd299cf2f8bcd53f84c1848cb5')

// Same label for every actor. Only the components should affect combat.
for(const speed of [1,2]){
 const types=Running.recipes(c)
 for(const t of Object.values(types))t.kind='tower'
 Object.assign(types.mob,{speed,cost:9})
 const g=Running.setup(c,0,types)
 const orders=g.players.map(p=>Running.draft(g,p.side))
 assert(Running.buy(g,orders[0],0))
 assert(Running.buy(g,orders[0],-1))
 assert.equal(orders[0].cash,c.X-c.Z-9)
 assert(!Running.buy(g,orders[0],-1))
 Running.commit(g,orders)
 const [site,runner]=g.players[0].units
 Running.tick(g)
 assert.equal(site.step,0)
 assert.equal(runner.step,speed)
 assert.equal(runner.x,Running.route[speed].x)
 while(!g.status){
   assert(g.tick<2000)
   Running.tick(g)
 }
 assert.equal(g.players[1].core.hp,c.A-c.F)
}
console.log('Published Duel tick traces and independent recipe attributes passed')
