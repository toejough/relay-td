const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
c.scale(2,2)
const {pads,rows,towers,shots,slots,routes,modes,discoveries,branches}=model
const mint='#66f4cd',coral='#ff736a',gold='#ffda78'
const inks=['#3df5ff','#ffd36b','#ff3df0'],marks=['◆','✦','✹']
const pace=['A discovery every third wave','A discovery every other wave','A discovery every wave after the first','A warned discovery during each wave']
let s,path,hover=-1,focus=-1,placed=-1,selected=0,paused=false,speed=1,phase=0,last=0,beams=[],showMessage='',token
// Empty attack cycles have no visual pulse. Record only actual shot readouts.
const firedAt=pads.map(()=>-Infinity)
function recharge(i){
 const elapsed=s.clock-firedAt[i]+(s.warn?0:phase)
 return Math.min(1,elapsed/towers[s['kind'+i]-1].rate)
}
let timelineRun=null,liveAttack=null
const attackView=()=>liveAttack||(timelineRun?.attacking?timelineRun:null)
function observeShots(v){
 if(token==='step')beams=shots.filter(([,,j])=>v[j])
}
const predict=createCell(model,observeShots)
const archive=createReplay(model,predict)
let decide
const baseline=createDefender(model,'responsive')
const memoryKey='relay:profiles:v1'
const emptySlot=()=>({weights:blankProfile(model),orders:0,scored:0,hits:0,control:0})
let profiles={A:emptySlot(),B:emptySlot()},active='A',runSeed,personal
function notifyMemory(message){$('memoryNotice').textContent=message}
function saveProfiles(){
 try{
   localStorage.setItem(memoryKey,JSON.stringify({active,profiles}))
 }catch{notifyMemory('Storage unavailable. Changes last until reload.')}
}
try{
 const stored=JSON.parse(localStorage.getItem(memoryKey))
 if(stored){
   for(const key of ['A','B']){
     const saved=stored.profiles[key]
     // Preserve the original discovery, action and site biases.
     if(saved.weights.length===38){
       const migrated=blankProfile(model)
       saved.weights.forEach((v,i)=>{migrated[i]=v})
       migrated[migrated.length-1]=Number(saved.orders>0)
       saved.weights=migrated
     }
     // Older Echo profiles learned the specialization class as a whole.
     if(saved.weights.length===139)saved.weights.splice(138,0,0,0,0,0)
     checkProfile(model,saved.weights)
     for(const metric of ['scored','hits','control']){
       saved[metric]??=0
       if(!Number.isSafeInteger(saved[metric])||saved[metric]<0)throw Error()
     }
     if(!Number.isSafeInteger(saved.orders)||saved.orders<0)throw Error()
   }
   profiles={A:stored.profiles.A,B:stored.profiles.B}
   active=['A','B'].includes(stored.active)?stored.active:''
 }
}catch{notifyMemory('Local memory unavailable or invalid. Starting fresh.')}
function renderMemory(){
 const key=$('slot').value,slot=profiles[key]
 $('memoryTitle').textContent=active?'Iris & Echo · '+profiles[active].orders+' observations':'Iris & Echo · Memory off'
 $('profileStats').textContent=slot?'Profile '+key+' · Discovery preferences':'Fresh defender. No orders saved.'
 $('traitBars').innerHTML=slot?['Armor','Menders','Phase'].map((name,i)=>
   '<span>'+name+'</span><meter min="0" max="6" value="'+slot.weights[i]+'"></meter><span>'+slot.weights[i]+'/6</span>').join(''):''
 $('accuracy').textContent=slot?.scored?'Next move · Echo '+slot.hits+'/'+slot.scored+' correct · Fresh '+slot.control+'/'+slot.scored+' correct. Scored before learning.':''
 $('forkMemory').hidden=$('eraseMemory').hidden=!slot
 $('forkMemory').textContent='Fork '+key+' to '+(key==='A'?'B':'A')
 $('eraseMemory').textContent='Forget '+key
}
$('slot').value=active
$('slot').onchange=()=>{
 renderMemory()
 notifyMemory('Apply to restart with this selection.')
}
$('rematch').onclick=()=>{
 if((s.wave||s.cash!==100)&&!confirm('Restart on the same seed? Current play and replays will be cleared.'))return
 active=$('slot').value
 notifyMemory('')
 saveProfiles()
 $('lab').close()
 restart(runSeed)
}
$('forkMemory').onclick=()=>{
 const key=$('slot').value,target=key==='A'?'B':'A'
 if(target===active){notifyMemory('Switch away from the destination profile before replacing it.');return}
 if(profiles[target].orders&&!confirm('Replace profile '+target+' with a copy of '+key+'?'))return
 profiles[target]={...profiles[key],weights:profiles[key].weights.slice()}
 notifyMemory('Copied to '+target+'. Select it and restart to play the fork.')
 saveProfiles()
}
$('eraseMemory').onclick=()=>{
 const key=$('slot').value
 if(!confirm('Forget profile '+key+'?'+(key===active?' This also restarts the current game.':'')))return
 profiles[key]=emptySlot()
 notifyMemory('')
 if(key===active){
   active=''
   $('lab').close()
   restart(runSeed)
 }
 saveProfiles()
 renderMemory()
}
function useMemory(){
 personal=active?profiles[active].weights:blankProfile(model)
 predict.loadProfile(personal)
 decide=createDefender(model,'echo',personal)
}
let auto=false,nextOrder=0
function setAuto(value){
 if(auto!==value)archive.transfer(value?'echo':'human')
 auto=value
 renderMemory()
 nextOrder=performance.now()+750
 $('auto').textContent=auto?'Take over':'Autoplay · Echo'
 $('auto').setAttribute('aria-pressed',String(auto))
 $('pilotStatus').textContent=auto?'Planning':''
}
$('auto').onclick=()=>setAuto(!auto)
const number=()=>s.millions*1e6+s.thousands*1e3+s.units
const displayedWave=()=>number()+(s.clock||s.lost?0:1)
const title=i=>discoveries[i-1]?.[0]
function action(parent,name,text,handler,disabled=false){
 const button=document.createElement('button')
 button.innerHTML=name+(text?'<span>'+text+'</span>':'')
 button.onclick=handler;button.disabled=!!disabled
 $(parent).append(button)
 return button
}
for(const id of ['gentle','practiceWave'])$(id).onchange=()=>send(id)
$('sitePolicy').onchange=()=>send($('sitePolicy').value)
const levels=modes.map(m=>action('levels',m,'',()=>send(m)))
$('stats').textContent=rows.length.toLocaleString()+' game neurons · '+model.defender.rows.length.toLocaleString()+' defender neurons'
// Read-only views of the actual simulations. Keep only occupied cells for
// the three no-purchase trials. Scores and the choice stay in the model.
const address=key=>model.tokens.length+model.keys.indexOf(key)
const slotHP=slots.map((_,i)=>address('h'+i))
const shields=slots.map((_,i)=>address('shield'+i))
const readout=Object.fromEntries(['cash','life','route','lost','clock','warn','event','signal','minHP','peakHP','shortGap','longGap','maxHP','count','bonusHP','runners','speedCost','gapCost'].map(k=>[k,address(k)]))
let planning=null,movies=[]
function captureTrial(branch,initial,target=movies){
 const k=model.display.holds.indexOf(branch)
 if(k<0)return
 const frames=[],arrivals=[]
 target[k]={frames,arrivals}
 let stopped=false
 function capture(x,first=false){
   if(stopped)return
   const state={}
   for(const key in readout)state[key]=x[readout[key]]
   slotHP.forEach((id,i)=>{if(x[id])state['h'+i]=x[id];if(x[shields[i]])state['shield'+i]=1})
   if(!first&&x[model.display.launch]&&state.clock>frames.at(-1).state.clock)
     arrivals.push({tick:state.clock-2,lane:x[model.display.runner],event:state.event,shield:slots.some(({prev},i)=>prev===null&&state['shield'+i])})
   frames.push({tick:frames.length,action:first?'launch':'step',state,spent:0})
   stopped=!!state.lost||!state.clock
 }
 capture(initial,true)
 return capture
}
function probeFilms(snapshot,holds=model.display.holds){
 const probe=createCell(model),films=[]
 probe.restore(snapshot)
 probe.examine(holds,(branch,x)=>captureTrial(branch,x,films))
 return films
}
const symbols={9:'⬡',10:'+',11:'◯',13:'∞'}
function shortRule(id){
 return ({1:'Tap towers to upgrade',2:'Runners unlocked',5:'Resonance +6',6:'Sell towers',9:'⬡ Armor −3/tick',10:'Menders +2/tick',11:'◯ Phase · 1 block',13:'∞ Pack +4 max'})[id]||title(id)
}
function ruleText(id){
 const icon=symbols[id]
 return (icon?icon+' ':'')+title(id)+' · '+discoveries[id-1][1]
}
function enemyMark(x,y,event,shield){
 c.save()
 c.lineWidth=3.5
 if(event===9){
   c.strokeStyle='#e0eaff'
   c.beginPath()
   for(let i=0;i<6;i++)c.lineTo(x+21*Math.cos(i*Math.PI/3),y+21*Math.sin(i*Math.PI/3))
   c.closePath();c.stroke()
 }
 if(shield){
   c.strokeStyle=inks[0];c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke()
 }
 if(event===10||event===13){
   dot(x+13,y-12,10,'#092232')
   label(x+13,y-12,symbols[event],mint,19)
 }
 c.restore()
}
const hpRange=v=>String(v.minHP)+(v.peakHP!==v.minHP?'–'+v.peakHP:'')
const totalHP=v=>v.maxHP*v.count+v.bonusHP
const pointsFor=v=>totalHP(v)+v.speedCost+v.gapCost
const gapText=v=>v.count===1?'Solo':(v.shortGap===v.longGap?v.shortGap:v.shortGap+'–'+v.longGap)+' tick'+(v.longGap===1?'':'s')+' apart'
function formationStats(v){
 return v.count+' × '+hpRange(v)+' HP<br>'+gapText(v)+'<br>'+(v.runners?v.runners+' at 2× speed':'All at 1× speed')
}
function send(t,byPilot=false,paint=false){
 if(planning)return
 if(liveAttack)return attackInput(t,paint)
 if(!byPilot&&t!=='step'&&auto)setAuto(false)
 token=t
 const before=s
 if(timelineRun){
   if(timelineRun.attacking&&t!=='launch'&&t!=='step')return
   const completed=timelineRun.player.send(t)
   s=timelineRun.player.state
   if(completed)return timelineRun.finish(completed)
   return updateBoard(t,before)
 }
 s=predict(t,captureTrial)
 if(s.pending){
   movies=[]
   if(paint){
     cancelDrag()
     planning={before,it:predict.stages('deal',captureTrial)}
     document.querySelector('main').inert=true
     return
   }
   s=predict('deal',captureTrial)
 }
 finishInput(t,before,byPilot)
}
function finishInput(t,before,byPilot){
 // Only accepted human orders become lessons. Score before writing.
 const paid=s.paidOrder&&t!=='dGenerator'&&t!=='dBattery'
 const launched=t==='launch'&&before&&!before.clock&&s.clock
 let lesson=false
 if(active&&!byPilot&&before&&(paid||launched)){
   const slot=profiles[active]
   const guess=decide(before)
   lesson=!!paid||decide.hasChoice
   if(lesson){
     if(!before.clock&&decide.hasChoice){
       slot.scored++
       slot.hits+=Number(guess===t)
       slot.control+=Number(baseline(before)===t)
     }
     slot.weights=learnProfile(model,personal,t,before)
     slot.orders++
     useMemory()
     saveProfiles()
     renderMemory()
   }
 }
 const completed=archive.record(t,before,s,auto?'echo':'human',s.formation?movies:null,lesson)
 if(t==='reset')movies=[]
 if(completed||t==='reset')$('rules').open=false
 $('auto').disabled=!!s.lost
 if(s.lost&&auto)setAuto(false)
 if(completed&&auto){
   nextOrder=performance.now()+2200
   $('pilotStatus').textContent='Planning'
 }
 const available=archive.records.length&&(!s.clock||s.lost)
 $('observe').disabled=!!s.clock&&!s.lost
 $('observe').textContent=available?'▷ Observatory':'Observatory'
 $('observe').title=available?'Replay and compare wave '+number():'Local memory'
 updateBoard(t,before)
}
function updateBoard(t,before){
 if(t==='reset'||t==='launch')placed=-1
 else if(before&&t!=='step'){
   const built=pads.findIndex((_,i)=>!before['t'+i]&&s['t'+i])
   if(built>=0)placed=built
 }
 if(!s.clock||t==='launch')firedAt.fill(-Infinity)
 else if(t==='step')for(const [i] of beams)firedAt[i]=s.clock
 else if(t.startsWith('sell'))firedAt[Number(t.slice(4))]=-Infinity
 if(t==='reset'||t==='launch'||t==='step'&&(!s.clock||s.warn||before.warn)){phase=0;beams=[]}
 if(t!=='step'||s.notice!==before?.notice||!s.clock||s.lost||s.warn)showMessage=''
 if(s.lost||focus>=0&&!s['t'+focus])focus=-1
 path=routes[s.route]
 refresh()
}
// Put the general unlock beside Impact so new specialties don't move it.
const cardOrder=[branches[0],branches[4],...branches.slice(1,4)]
const offers=(state,i)=>cardOrder.filter(([name])=>state['offer'+name+i])
let lastPanel
function refreshCore(){
 const hide=!!(timelineRun||s.clock||s.lost||!s.coresOn)
 $('energy').hidden=hide
 if(hide)return
 const side=liveAttack?'a':'d', c=model.core
 const stock=liveAttack?s.aStock:s.cash
 $('coreStats').textContent='Core · '+stock+'/'+s[side+'Cap']+' energy · +'+s[side+'Rate']+'/wave'
 $('coreTip').textContent=(s[side+'Built']?'Core upgraded.':'One upgrade per wave.')+
   ' Unspent energy carries over up to capacity.'+(liveAttack?' Lower deployment to free energy.':'')
 $('generator').textContent='Generator · '+(s[side+'Rate']===c.maxRate?'Max':c.generator+' ⚡')
 $('battery').textContent='Battery · '+(s[side+'Cap']===c.maxCap?'Max':c.battery+' ⚡')
 for(const [id,note,flag] of [['generator','+'+c.gain+' per wave','CanGen'],['battery','+'+c.capacity+' capacity','CanStore']]){
   const caption=document.createElement('small')
   caption.textContent=note
   $(id).append(caption)
   $(id).disabled=!s[side+flag]
 }
 $('deployment').hidden=!liveAttack
 $('deployCost').textContent='Deploy '+s.aSpend+' · Save '+(s.aStock-s.aSpend)
 $('lower').disabled=!s.canLower
 $('raise').disabled=!s.canRaise
 const hint=$('deployHint')
 hint.hidden=!liveAttack
 if(liveAttack){
   hint.textContent=!s.canLower&&s.aSpend>c.minimum?'Reduce count or modifiers to deploy less.':
     s.aPoints+' attack pts · '+s.aPoints/s.aSpend+' per energy'
 }
}
for(const [id,token] of [['generator','Generator'],['battery','Battery'],['lower','lessEnergy'],['raise','moreEnergy']]){
 $(id).onclick=()=>{
   if(planning||timelineRun||s.clock||s.lost)return
   if(!liveAttack)return send('d'+token)
   liveAttack.fund(id==='lower'||id==='raise'?token:'a'+token)
 }
}
function refresh(){
 levels.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===s.mode)))
 $('levels').hidden=liveAttack?!!(s.wave||s.clock||s.aBuilt||liveAttack.editing):!!(timelineRun||s.wave||s.dBuilt||pads.some((_,i)=>s['t'+i]))
 $('tuning').hidden=!!liveAttack||$('levels').hidden
 $('moreTime').hidden=s.mode===3
 $('gentle').checked=!!s.gentleMode
 $('practiceWave').checked=!!s.slower
 $('sitePolicy').selectedIndex=s.assistance
 const cadence=s.slower&&s.mode!==3?'A discovery every '+(4-s.mode)+' waves':pace[s.mode]
 $('status').textContent=modes[s.mode]+' · '+cadence
 $('wave').textContent=displayedWave()
 $('waveLabel').textContent=!s.clock&&!s.lost?'NEXT WAVE':'WAVE'
 $('life').textContent=s.life
 $('cashLabel').textContent='ENERGY'
 $('cash').textContent=liveAttack?s.aStock:s.cash
 $('play').textContent=s.lost?'Play again':s.clock?paused?'Resume':'Pause':'Launch wave '+displayedWave()
 const attack=attackView()
 $('attackPanel').hidden=!attack||!!s.lost
 if(attack&&!s.lost){
   $('editAttack').hidden=!!s.clock
   $('attackOptions').hidden=!!s.clock||!!(attack.editing&&s.count===1)
   $('formationEditor').hidden=!!s.clock||!attack.editing
   if(!s.clock)$('play').textContent=attack.player.custom?'Send custom':'Send '+model.formations[s.formation-1]
   for(const button of $('attackOptions').children)button.disabled=!!s.clock
 }
 $('repair').hidden=!s.seen7||s.clock||s.lost||s.life===6
 $('repair').disabled=s.cash<120
 $('repair').textContent='+1 life · 120 ⚡'
 // A discovery date belongs in the log. A runner unlock can precede
 // the first formation that actually spends points on runners.
 const discovery=s.warn?s.intent:s.logWave%1000===displayedWave()%1000?s.notice:0
 const origin=Array.from({length:16},(_,i)=>i).find(i=>s['log'+i]===s.event)
 const source=origin===undefined?'Active rule':'Wave '+s['when'+origin]+' rule'
 $('conditions').textContent=[
   s.event&&s.event!==discovery?source+' · '+ruleText(s.event)+' Active until replaced.':'',
   s.route?'Route · '+model.maps[s.route]:''
 ].filter(Boolean).join(' · ')
 $('conditions').hidden=!$('conditions').textContent
 const labels=[]
 if(discovery)labels.push((s.warn?(s.warn/4).toFixed(2)+'s · ':'New · ')+shortRule(discovery))
 if(s.event&&s.event!==discovery)labels.push(shortRule(s.event))
 if(s.route&&s.event!==12)labels.push(model.maps[s.route])
 $('rules').hidden=!labels.length
 $('rules').classList.toggle('alert',!!s.warn)
 const chips=labels.map(x=>'<span>'+x+'</span>').join('')
 if($('ruleLabels').innerHTML!==chips)$('ruleLabels').innerHTML=chips
 $('notice').hidden=!discovery
 $('notice').classList.toggle('alert',!!s.warn)
 if(discovery){
   const [name,body]=discoveries[discovery-1]
   if(discovery===2){
     const label=s.warn?'Runners unlock in '+(s.warn/4).toFixed(2)+' s':'Runners unlocked'
     const roster='Runners move at double speed.'
     $('notice').innerHTML='<em>Wave '+displayedWave()+'</em> · <strong>'+label+'</strong>'+roster
   }else $('notice').innerHTML='<em>'+(s.warn?'In '+(s.warn/4).toFixed(2)+' s':'Wave '+s.logWave)+'</em> · <strong>'+(symbols[discovery]||'')+' '+name+'</strong>'+body+(discovery>=9&&!s.warn?' Active until replaced.':'')
 }
 $('journal').hidden=!s.known
 $('log').innerHTML=Array.from({length:16},(_,i)=>{
   const item=discoveries[s['log'+i]-1]
   return item?'<li>Wave '+s['when'+i]+' · <strong>'+item[0]+(s['log'+i]===2?' unlocked':'')+'</strong> — '+item[1]+'</li>':''
 }).join('')
 $('resources').hidden=!!(s.clock||s.lost||timelineRun)
 $('budget').textContent=(attack?'Echo · '+s.cash:'Iris · '+s.aPublic)+' energy'
 refreshCore()
 $('expiry').textContent=s.sealed?'Construction closed':s.limit?
   ['Permanent','Site numbers show waves left','Closes after this wave','Closes at launch'][s.mode]:''
 $('banner').hidden=!s.lost
 if(s.lost)$('banner').innerHTML=liveAttack?'<b>Victory</b>Core destroyed on wave '+number():'<b>Core offline</b>Reached wave '+number()+' · '+s.known+' discoveries'
 $('feedback').textContent=showMessage
 const signature=[focus,selected,s.cash,s.sealed,s.lost,s.seen0,s.seen2,s.seen3,s.seen5,s['t'+focus],...branches.map(([name])=>s['offer'+name+focus]),s['linked'+focus],s['sellable'+focus]].join('/')
 if(signature!==lastPanel){panel();lastPanel=signature}
 if(focus>=0&&$('readout')){
   const cd=s['cd'+focus]
   $('readout').textContent=cd?'Ready in '+cd+' tick'+(cd===1?'':'s'):'Ready'
 }
 draw()
}
function panel(){
 $('tools').replaceChildren();$('actions').replaceChildren()
 const detail=$('detail')
 if(s.lost){detail.textContent='Reset to try another seed.';return}
 if(focus<0){
   towers.forEach((t,k)=>{
     if(k&&!s['seen'+(k+1)])return
     const b=action('tools',marks[k]+' '+t.name+' · '+t.cost[0]+' ⚡',t.damage+' dmg · '+t.range+' range · '+t.rate+' ticks',e=>{
       // Pointer release already handled taps, holds and drops.
       if(e.detail)return
       selected=k;placed=-1;showMessage='';refresh()
     })
     b.title='Hold to see all '+t.name+' ranges'
     b.oncontextmenu=e=>e.preventDefault()
     b.onpointerdown=e=>beginDrag(e,k)
     b.setAttribute('aria-pressed',String(selected===k))
   })
   detail.innerHTML=s.sealed?'':!s.wave&&!pads.some((_,i)=>s['t'+i])?'<p>Drag a tower onto +</p>':''
   return
 }
 const i=focus,k=s['kind'+i]-1,t=towers[k],price=s['price'+i]
 const effects=['impact','fork','pierce','flak','mint'].flatMap((key,j)=>s[key+i]?
   [j===0?'Impact · +'+6*s[key+i]+' damage':branches[j].join(' · ')]:[])
 if(s['linked'+i])effects.push('Resonance +6')
 detail.innerHTML='<div class="row"><strong>'+marks[k]+' '+t.name+' · Tier '+s['t'+i]+'</strong><button id="back">Done</button></div>'+
   '<p>'+s['power'+i]+' damage'+(s['flak'+i]?' ('+s['fastPower'+i]+' vs runners)':'')+' · Range '+t.range+' · Fires every '+t.rate+' ticks</p><div id="readout"></div>'+
   (effects.length?'<p>'+effects.join(' · ')+'</p>':'')
 $('back').onclick=()=>{focus=-1;refresh()}
 if(s.seen0&&price){
   const slotsLeft=3-s['t'+i]
   detail.insertAdjacentHTML('beforeend','<details><summary>'+slotsLeft+' upgrade '+(slotsLeft===1?'slot':'slots')+' left</summary>'+
     'Choices stay until used. Groups unlock Fork, excess damage unlocks Piercing and hitting runners unlocks Flak. Any of these events unlocks Harvest. Splash skips Fork and Piercing.</details>')
   for(const [name,text] of offers(s,i)){
     action('actions',name+' · '+price+' ⚡',text,()=>send(name+i),!s.ready||s.cash<price)
   }
 }
 if(s['sellable'+i])action('actions','Sell · +'+s['refund'+i]+' ⚡','Remove this tower',()=>send('sell'+i))
}
function dot(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function label(x,y,str,color,size=14){
  c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)
}
function at([x,y]){return [25+x*50,25+y*50]}
// Offset the two tracks on the canvas. Both use the same range grid.
function trackPoint(pos,lane){
  if(pos<0)return [-20,125+(lane?-14:14)]
  const [x,y]=at(path[pos])
  const [a,b]=path[Math.max(0,pos-1)], [u,v]=path[Math.min(path.length-1,pos+1)]
  const offset=lane?-14:14
  return [x-Math.sign(v-b)*offset,y+Math.sign(u-a)*offset]
}
function enemyPosition(i){
  const {lane,pos,prev}=slots[i]
  const start=prev===null?-1:slots[prev].pos
  // Interpolate each segment separately so fast units follow the bends.
  const t=start+(pos-start)*phase, j=Math.floor(t)
  const [a,b]=trackPoint(j,lane), [x,y]=trackPoint(Math.min(j+1,pos),lane)
  return [a+(x-a)*(t-j),b+(y-b)*(t-j)]
}
function drawRange(i){
  const k=drag?.type??((s['kind'+i]||selected+1)-1), ink=inks[k]
  const [x,y]=at(pads[i]),radius=towers[k].range*50
  c.save()
  if(!drag||drag.holding){
    const glow=c.createRadialGradient(x,y,0,x,y,radius)
    glow.addColorStop(0,ink+'05');glow.addColorStop(1,ink+'20')
    c.beginPath();c.arc(x,y,radius,0,2*Math.PI)
    c.fillStyle=glow;c.fill()
    c.lineWidth=1.6;c.strokeStyle=ink+'af';c.stroke()
  }
  drawCoverage(c,path,model.coverage[s.route][i][k],ink)
  c.restore()
}
function drawCoverage(c,path,positions,ink){
  c.save()
  // Each road cell extends halfway to its neighbors, including at bends.
  c.beginPath()
  for(const pos of positions){
    const [u,v]=at(path[pos])
    const [a,b]=at(path[pos-1]||path[pos])
    const [d,e]=at(path[pos+1]||path[pos])
    c.moveTo((a+u)/2,(b+v)/2);c.lineTo(u,v);c.lineTo((u+d)/2,(v+e)/2)
  }
  c.lineCap='butt';c.lineWidth=52;c.strokeStyle=ink+'40';c.stroke()
  c.lineWidth=3;c.strokeStyle=ink+'cc';c.stroke()
  c.restore()
}
function drawBoard(c,path,entry=true){
  const bg=c.createRadialGradient(425,275,0,425,275,530)
  bg.addColorStop(0,'#193145');bg.addColorStop(1,'#101b2c')
  c.fillStyle=bg;c.fillRect(0,0,850,550)
  for(let x=0;x<850;x+=25)for(let y=0;y<550;y+=25){c.fillStyle='#2b4056';c.beginPath();c.arc(x,y,1,0,Math.PI*2);c.fill()}
  c.lineCap=c.lineJoin='round'
  c.beginPath();if(entry)c.moveTo(-20,125)
  path.forEach(p=>c.lineTo(...at(p)))
  for(const [width,color] of [[60,'#354c62'],[57,'#0d1827'],[2,'#40546a']]){
    c.lineWidth=width;c.strokeStyle=color
    if(width===2)c.setLineDash([4,10])
    c.stroke()
  }
  c.setLineDash([])
}
function draw(){
  drawBoard(c,path)
  label(48,90,'IN',coral)
  label(775,462,'CORE',mint)
  dot(775,425,23,'#1f726d');label(775,425,'◈',mint,34)
  for(let i=2;i<path.length-1;i+=6){
    const dx=path[i+1][0]-path[i][0]
    if(dx)label(...at(path[i]),dx<0?'‹':'›','#8096ad',24)
  }
  if(drag?.holding){
    pads.forEach((_,i)=>{
      if(s['kind'+i]===drag.type+1)drawRange(i)
    })
  }else if(!drag||drag.card===undefined||drag.moved){
    const inspected=drag?preview():focus>=0?focus:hover>=0?hover:placed
    if(inspected>=0&&(s['kind'+inspected]||s['buy'+inspected]))drawRange(inspected)
  }
  pads.forEach((p,i)=>{
    const [x,y]=at(p),tier=s['t'+i],k=(s['kind'+i]||(drag?.type??selected)+1)-1
    if(!tier&&attackView())return
    if(!tier&&!s['buy'+i]){
      dot(x,y,12,'#28384a');label(x,y,'×','#879db2',16);return
    }
    if(!tier&&s.limit){
      c.beginPath();c.arc(x,y,22,-Math.PI/2,Math.PI*(2*s['open'+i]/3-.5))
      c.lineWidth=2;c.strokeStyle=gold;c.stroke()
      label(x+22,y-13,s['open'+i],gold,12)
    }
    if(focus===i||s['linked'+i])dot(x,y,23,'#62f4cd88')
    dot(x,y,19,tier?'#344a5e':hover===i?inks[k]:'#405c75')
    dot(x,y,17,'#152739')
    if(!tier)return label(x,y,'+',hover===i?inks[k]:'#94b0c9',20)
    const filled=recharge(i)
    if(filled>0){
      c.beginPath()
      c.arc(x,y,18,-Math.PI/2,Math.PI*(2*filled-.5))
      c.lineWidth=2;c.strokeStyle=inks[k]+'cc';c.stroke()
    }
    c.shadowBlur=14;c.shadowColor=inks[k]
    label(x,y-2,marks[k],inks[k],15+tier*3)
    c.shadowBlur=0
    for(let j=0;j<tier;j++)dot(x+6*j-3*(tier-1),y+12,2,gold)
    c.globalAlpha=1
  })
  // Keep beams above every build site, with enemy health readable on top.
  // Shot neurons identify the struck cells before the movement step.
  if(phase<0.65&&s.clock){
    c.globalAlpha=1-phase/0.65
    for(const [i,j] of beams){
      const {next,pos,lane}=slots[j]
      const [x,y]=next!==null&&s['h'+next]?enemyPosition(next):trackPoint(pos,lane)
      const ink=inks[s['kind'+i]-1]
      c.beginPath();c.moveTo(...at(pads[i]));c.lineTo(x,y)
      c.strokeStyle=ink;c.lineWidth=2+s['t'+i];c.stroke()
      dot(x,y,6+phase*22,ink+'90')
    }
    c.globalAlpha=1
  }
 slots.forEach(({lane},i)=>{
   const hp=s['h'+i]
   if(!hp)return
   const [x,y]=enemyPosition(i)
   const ink=lane?coral:s.event===10?mint:gold
   dot(x,y,15,ink)
   if(lane)label(x,y-20,'»',coral,17)
   enemyMark(x,y,s.event,s['shield'+i])
   label(x,y,hp,'#091320',hp>=10000?9:hp>=1000?10:hp>=100?12:15)
 })
}
function pick(e){
 const r=canvas.getBoundingClientRect()
 const x=(e.clientX-r.left)*850/r.width,y=(e.clientY-r.top)*550/r.height
 return pads.findIndex(p=>{const [a,b]=at(p);return Math.hypot(x-a,y-b)<25})
}
let drag=null
const ghost=document.createElement('div')
ghost.id='ghost'
ghost.hidden=true
ghost.append(document.createElement('span'))
document.body.append(ghost)
function canDrop(i,k){
 return i>=0&&!s.lost&&s['buy'+i]&&!s['t'+i]&&s.cash>=towers[k].cost[0]
}
function preview(){
 const {x,y,type}=drag
 const valid=canDrop(hover,type)
 const size=towers[type].range*100*canvas.clientWidth/850
 showDragGhost(x,y,size,valid,inks[type])
 return valid?hover:-1
}
function showDragGhost(x,y,size,valid,color){
 ghost.style.width=ghost.style.height=size+'px'
 ghost.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
 ghost.style.color=valid?color:coral
 ghost.style.opacity=valid?'1':'.55'
 ghost.hidden=false
}
function updateCardDrag(g,e){
 const r=g.bounds
 const inside=r&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
 if(!inside&&!g.moved&&Math.hypot(e.clientX-g.x0,e.clientY-g.y0)>8){
   clearTimeout(g.timer)
   g.holding=false
   g.moved=true
 }
}
function track(e){
 if(drag){
   drag.x=e.clientX
   drag.y=e.clientY
   updateCardDrag(drag,e)
 }
 hover=pick(e)
 canvas.style.cursor=drag?'grabbing':hover<0?'default':'pointer'
 draw()
}
function beginDrag(e,card){
 if(attackView()||!e.isPrimary||e.button!==0||s.lost)return
 // A missed release must never block all subsequent primary taps.
 if(drag)cancelDrag()
 if(auto)setAuto(false)
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,start:pick(e),type:card??selected,card,x0:e.clientX,y0:e.clientY}
 // Capture immediately so a drag never waits for the hold timer.
 if(card!==undefined){
   const press=drag
   press.bounds=e.currentTarget.getBoundingClientRect()
   press.timer=setTimeout(()=>{
     if(drag!==press||press.moved)return
     press.holding=true
     draw()
   },350)
 }
 ghost.firstChild.textContent=marks[drag.type]
 track(e)
}
canvas.onpointerdown=e=>beginDrag(e)
// A tap can finish on its button if pointer capture never took effect.
window.addEventListener('pointermove',e=>{
 if(attackView())return
 if(drag?drag.id===e.pointerId:e.target===canvas&&e.isPrimary&&e.pointerType!=='touch')track(e)
},true)
canvas.onpointerleave=()=>{if(!drag){hover=-1;draw()}}
function clearDrag(){
 clearTimeout(drag.timer)
 drag=null
 ghost.hidden=true
 canvas.style.cursor=''
 hover=-1
}
function cancelDrag(){
 if(!drag)return
 clearDrag()
 draw()
}
function interruptPointer(e){
 if(drag?.id===e.pointerId)cancelDrag()
}
window.addEventListener('pointercancel',interruptPointer,true)
canvas.onlostpointercapture=interruptPointer
window.addEventListener('blur',cancelDrag)
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag()})
window.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return
 const i=pick(e),{start,type,card,moved,holding}=drag
 clearDrag()
 if(card!==undefined){
   if(holding){draw();return}
   if(!s.lost&&!moved&&i<0){selected=card;placed=-1;showMessage='';refresh();return}
   if(!canDrop(i,type)){draw();return}
   selected=type
   showMessage=''
   return send(towers[type].name+i)
 }
 if(s.lost||type!==selected||(i!==start&&(i<0||!s['buy'+i]))){draw();return}
 if(i<0){placed=focus=hover=-1;refresh();return}
 showMessage=''
 if(s['t'+i]){placed=-1;focus=i;refresh();return}
 focus=-1
 if(!s['buy'+i])showMessage='This site is closed.'
 else if(towers[selected].cost[0]>s.cash)showMessage='Need '+towers[selected].cost[0]+' energy.'
 else return send(towers[selected].name+i)
 refresh()
},true)
function renderAttack(owner,alternatives,goal,choose){
 let {editing,unit=0}=owner
 function configure(...actions){
   owner.player.configure(...actions)
   s=owner.player.state
   owner.unit=unit=Math.min(unit,s.count-1)
   showAttacks()
   refresh()
 }
 function editor(){
   const e=model.editor
   for(const id of ['editAttack','roster','unitTools','gapTools'])$(id).replaceChildren()
   function control(id,text,onclick,pressed,disabled=false){
     const b=action(id,text,'',onclick,disabled)
     if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed))
     return b
   }
   control('editAttack',editing?'Reset lineup':'Customize',()=>{
     if(editing){owner.editing=false;choose();return}
     editing=owner.editing=true
     owner.unit=unit=s.focusUnit?s.focusUnit-1:Math.min(1,s.count-1)
     showAttacks()
     refresh()
   })
   if(!editing)return
   control('editAttack','−',()=>configure(e.size[0]),undefined,!s.canRemove).ariaLabel='Remove enemy'
   const count=document.createElement('select')
   count.id='attackCount'
   count.ariaLabel='Attacker count'
   e.count.forEach((_,j)=>count.add(new Option(j?j+1+' attackers':'1 attacker',j)))
   count.selectedIndex=s.count-1
   count.onchange=()=>configure(e.count[count.selectedIndex])
   $('editAttack').append(count)
   control('editAttack','+',()=>configure(e.size[1]),undefined,!s.canAdd).ariaLabel='Add enemy'
   $('solo').onclick=()=>configure(e.count[0])
   $('solo').hidden=s.count===1&&!s.runners
   $('roster').classList.toggle('single',s.count===1)
   for(let j=0;j<s.count;j++){
     const fast=s['sprint'+j],hp=s['unitHP'+j]
     const icon=(fast?'»':'●')+(s.focusUnit===j+1?'⁺':'')
     const b=control('roster','<span class="'+(fast?'swift':'')+'">'+icon+'</span>'+hp+'<small>'+(j?'+'+s['delay'+j]+'t':'Start')+'</small>',()=>{owner.unit=unit=j;editor()},unit===j)
     b.ariaLabel='Enemy '+(j+1)+', '+hp+' HP'+(fast?', runner':'')+(j?', gap '+s['delay'+j]+' ticks':'')
   }
   $('unitTools').append('#'+(unit+1))
   control('unitTools','Runner',()=>configure(e.speed[unit]),!!s['sprint'+unit],!s['canRun'+unit])
   if(unit){
     const label=document.createElement('span')
     label.textContent='Gap before #'+(unit+1)
     $('gapTools').append(label)
     model.intervals.forEach((ticks,i)=>{
       const b=control('gapTools',ticks+'<small>'+model.intervalPrices[i]+(model.intervalPrices[i]===1?' pt':' pts')+'</small>',
         ()=>configure(e.delay[(unit-1)*model.intervals.length+i]),s['delay'+unit]===ticks)
       b.ariaLabel=ticks+' ticks before enemy '+(unit+1)+', '+model.intervalPrices[i]+' points'
     })
   }else if(s.count>1)$('gapTools').textContent='First out · Tap another enemy to set its gap'
   if(s.count===1){
     $('unitNote').textContent=s.runners?'Runner costs 3 pts':'Solo · All points in HP'
     return
   }
   const boost=s.focusUnit===unit+1?s.shareHP:0
   for(const [i,label] of ['Even','+HP','++HP'].entries()){
     control('unitTools',label,()=>configure(...(i?[e.focus[unit],e.share[i]]:[e.share[0]])),i?i===boost:!s.shareHP)
   }
   $('unitNote').textContent=(s['canRun'+unit]?'Runner costs 3 pts':'Runner locked')+' · HP comes from the others'
 }
 function showAttacks(){
   $('attackPanel').hidden=false
   $('attackGoal').textContent=goal
   const options=$('attackOptions')
   options.replaceChildren()
   alternatives.forEach(({frames,arrivals},k)=>{
     const v=frames[0].state
     const button=document.createElement('button')
     button.setAttribute('aria-pressed',String(editing?s.shortGap===s.longGap&&s.shortGap===model.spacing[k]:k===s.formation-1))
     button.innerHTML=editing?model.formations[k]+'<span>'+model.spacing[k]+' ticks · all gaps</span>':
       model.formations[k]+'<svg viewBox="0 0 112 14" aria-hidden="true">'+
       arrivals.slice(0,6).map((a,j)=>'<circle cx="'+(6+a.tick*4)+'" cy="7" r="2.8" fill="'+(a.lane?coral:gold)+'"/>').join('')+
       '</svg><span>'+formationStats(v)+'</span>'
     button.onclick=()=>{
       if(editing)return configure(model.editor.gap[k])
       choose(k)
     }
     options.append(button)
   })
   editor()
   $('attackSpend').textContent=(s.overBudget?'Not enough HP · ':'')+pointsFor(s)+' pts · '+totalHP(s)+' HP + '+s.speedCost+' speed + '+s.gapCost+' spacing'
 }
 showAttacks()
}

// The two roles own separate recurrent cells. Switching parks the
// presentation too, so returning to a board never advances its clock.
let parkedDefense,parkedAttack
function parkBoard(){
 return {s,focus,placed,selected,paused,speed,phase,beams,showMessage,token,
   shots:firedAt.slice(),rules:$('rules').open}
}
function resumeBoard(board){
 ;({s,focus,placed,selected,paused,speed,phase,beams,showMessage,token}=board)
 firedAt.splice(0,firedAt.length,...board.shots)
 $('rules').open=board.rules
 $('speed').textContent=speed+'×'
 path=routes[s.route]
 last=performance.now()
 lastPanel=''
 hover=-1
 refresh()
}
function switchRole(attack){
 if(timelineRun||planning||attack===!!liveAttack)return
 cancelDrag()
 if(auto)setAuto(false)
 document.body.classList.toggle('attacking',attack)
 document.body.classList.toggle('offense',attack)
 $('defender').setAttribute('aria-pressed',String(!attack))
 $('attacker').setAttribute('aria-pressed',String(attack))
 canvas.ariaLabel=attack?'Enemy route and defending towers':'Tower defense board. Drag to preview range. Release on a plus to build.'
 if(attack){
   parkedDefense=parkBoard()
   if(parkedAttack){
     liveAttack=parkedAttack.run
     resumeBoard(parkedAttack.board)
     if(!s.lost){liveAttack.render();refresh()}
   }else newAttack(s.mode)
 }else{
   parkedAttack={run:liveAttack,board:parkBoard()}
   liveAttack=null
   resumeBoard(parkedDefense)
 }
 scrollTo(0,0)
}
$('attacker').onclick=()=>switchRole(true)
$('defender').onclick=()=>switchRole(false)
function newAttack(mode){
 const cell=createCell(model,observeShots)
 cell.loadProfile(personal)
 liveAttack={cell}
 paused=false
 focus=placed=hover=-1
 phase=selected=0
 lastPanel=showMessage=''
 beams=[]
 firedAt.fill(-Infinity)
 cell('reset')
 cell('assault')
 cell('cores')
 cell(modes[mode])
 prepareAttack(cell(model.seeds[crypto.getRandomValues(new Uint8Array(1))[0]%model.seeds.length]))
}
// The same private search runs synchronously for setup and in stages
// between waves. Only the chosen orders reach the playable boards.
function* nextAttack(cell){
 const initial=yield* cell.stages('deal')
 const plan=yield* cell.plan()
 return {initial,plan}
}
function prepareAttack(initial,before,plan){
 const run=liveAttack,{cell}=run
 if(!plan){
   const it=cell.plan()
   let step
   do{step=it.next()}while(!step.done)
   plan=step.value
 }
 run.orders=plan.orders
 function cards(){
   const base=cell.snapshot()
   const options=model.attacks.map(action=>{
     cell.restore(base)
     const v=cell(action)
     const arrivals=Array.from({length:v.count},(_,j)=>({lane:v['sprint'+j],tick:v['arrival'+j]}))
     return {frames:[{state:v}],arrivals,board:cell.snapshot()}
   })
   cell.restore(base)
   return options
 }
 let options=cards()
 run.fund=action=>{
   s=cell(action)
   options=cards()
   if(!run.player.custom)s=cell.restore(options[chosen].board)
   run.render()
   refresh()
 }
 let chosen=(initial.formation||2)-1
 const damage=before?run.startLife-initial.life:0
 const goal=!before?'Win in as few waves as possible':
   'Wave '+number()+' · '+(damage?damage+' core damage':'Stopped at tile '+initial.furthest)
 run.render=()=>renderAttack(run,options,goal,choose)
 function choose(k=chosen){
   chosen=k
   s=cell.restore(options[k].board)
   run.editing=false
   run.player={
     custom:false,
     get state(){return cell.state()},
     configure(...actions){
       for(const action of actions)cell(action)
       this.custom=true
     }
   }
   run.render()
   refresh()
 }
 path=routes[initial.route]
 $('rules').open=false
 choose()
 if(before)updateBoard('step',before)
}
function attackInput(t,paint){
 const {cell}=liveAttack
 if(modes.includes(t)&&!s.wave)return newAttack(modes.indexOf(t))
 if(t!=='launch'&&t!=='step')return
 const before=s
 if(t==='launch'&&!s.clock&&!s.lost){
   for(const order of liveAttack.orders)cell(order)
   liveAttack.orders=[]
   liveAttack.startLife=cell.state().life
 }
 token=t
 s=cell(t)
 if(s.pending){
   if(!paint)return prepareAttack(cell('deal'),before)
   planning={before,it:nextAttack(cell)}
   document.querySelector('main').inert=true
   return
 }
 updateBoard(t,before)
}
for(const button of document.querySelectorAll('.roleHelp')){
 button.onclick=e=>{
   e.preventDefault()
   e.stopPropagation()
   $('rolesHelp').showModal()
 }
}
$('closeRoles').onclick=()=>$('rolesHelp').close()

function restart(seed){
 if(timelineRun)return
 if(liveAttack)return newAttack(s.mode)
 runSeed=typeof seed==='string'?seed:model.seeds[crypto.getRandomValues(new Uint8Array(1))[0]%model.seeds.length]
 useMemory()
 $('slot').value=active
 setAuto(false)
 cancelDrag()
 const mode=s?.mode??1, prior=s
 paused=false;selected=0;focus=hover=-1
 send('reset');send('cores');send(modes[mode]);send(runSeed)
 if(prior?.gentleMode)send('gentle')
 if(prior?.slower)send('practiceWave')
 if(prior?.assistance)send(prior.assistance===1?'guidedSites':'randomSites')
}
$('repair').onclick=()=>send('repair')
$('reset').onclick=restart
$('play').onclick=()=>{
 if(s.lost)return restart()
 last=performance.now()
 if(!s.clock)return send('launch')
 paused=!paused;refresh()
}
$('speed').onclick=()=>{speed=speed===1?3:1;$('speed').textContent=speed+'×'}
restart()
// One order per animation boundary. No queued action survives a takeover.
function frame(now){
 if(document.body.matches(".duelling,.frontiering")){last=now;requestAnimationFrame(frame);return}
 if(planning){
   const result=planning.it.next()
   if(result.done){
     const {before}=planning
     planning=null
     document.querySelector('main').inert=false
     if(liveAttack)prepareAttack(result.value.initial,before,result.value.plan)
     else{
       s=result.value
       finishInput('step',before,false)
     }
   }
   requestAnimationFrame(frame)
   return
 }
 if(auto&&!$('rolesHelp').open&&!drag&&!paused&&!s.clock&&!s.lost&&!document.hidden&&!$('lab').open&&now>=nextOrder){
   const action=decide(s)
   if(action){
     const caption=describeOrder(action,s)
     last=now
     send(action,true)
     nextOrder=now+850
     $('pilotStatus').textContent=action==='launch'?'Watching':
       caption
   }else setAuto(false)
 }
 if(!paused&&!$('rolesHelp').open&&s.clock&&!s.lost&&!document.hidden){
   phase+=Math.min(80,Math.max(0,now-last))/(s.warn?250:240/speed)
   last=now
   if(phase>=1){phase-=1;send('step',false,true)}
   else if(!s.warn)draw()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// Only completed waves enter the Observatory. All rendering uses replay
// snapshots, never temporary assignments to the live canvas state.
const cellName=i=>String.fromCharCode(65+i%5)+(1+Math.floor(i/5))
function describeOrder(action){
   const m=/^([A-Za-z]+)(\d+)$/.exec(action)
   if(!m)return ({step:'Tick',launch:'Launch',repair:'Repair',dGenerator:'Generator',dBattery:'Battery'})[action]||action
   const i=Number(m[2])
   return m[1]+' · '+cellName(i)
 }
function setupObservatory(){
 const lab=$('lab'),timeline=$('timeline'),policy=$('policy'),replacement=$('replacement')
 let tape,films,human,other,interval,difference
 function options(state){
   const list=[]
   if(state.dCanGen)list.push('dGenerator')
   if(state.dCanStore)list.push('dBattery')
   pads.forEach((_,i)=>{
     if(state['buy'+i])towers.forEach((t,k)=>{
       if((!k||state['seen'+(k+1)])&&state.cash>=t.cost[0])list.push(t.name+i)
     })
     if(state.ready&&state.seen0&&state['price'+i]&&state.cash>=state['price'+i]){
       for(const [name] of offers(state,i))list.push(name+i)
     }
   })
   return list
 }
 function stop(){
   clearInterval(interval);interval=null
   $('watch').textContent='Replay'
 }
 function replayEnemy(v,i,x,y,lane,r){
   const shape=v.signal?'<path d="M-33 0L-17 -29H17L33 0L17 29H-17Z" stroke="#e0eaff" stroke-width="7" fill="none"/>':
     v['shield'+i]?'<circle r="30" stroke="'+inks[0]+'" stroke-width="7" fill="none"/>':''
   return '<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="'+(lane?coral:gold)+'"/>'+shape+'</g>'
 }
 function board(id,title,frames,index){
   const j=Math.min(index,frames.length-1),{state:v,spent,action}=frames[j]
   const path=routes[v.route]
   let svg='<polyline stroke="#425875" fill="none" stroke-width="44" points="'+path.map(p=>at(p).join(',')).join(' ')+'"/>'
   for(const [i,p] of pads.entries()){
     const [x,y]=at(p),k=v['kind'+i]-1
     if(k>=0)svg+='<circle cx="'+x+'" cy="'+y+'" r="29" fill="'+inks[k]+'"/>'
     if(k>=0||v['buy'+i])svg+='<text x="'+x+'" y="'+(y+10)+'" text-anchor="middle" font-size="31" font-weight="700" fill="'+(k>=0?'#081322':'#91abc4')+'">'+cellName(i)+'</text>'
   }
   slots.forEach(({pos,lane},i)=>{
     if(v['h'+i]&&path[pos]){
       const [x,y]=at(path[pos])
       svg+=replayEnemy(v,i,x,y+(lane?-11:11),lane,16)
     }
   })
   const prior=frames[Math.max(0,j-1)].state
   const rejected=j>0&&!['step','Wait','launch'].includes(action)&&prior.cash===v.cash&&prior.life===v.life
   const caption=index>=frames.length?'Finished':describeOrder(action,prior)+(rejected?' (blocked)':'')
   $(id).innerHTML='<strong>'+title+'</strong><svg viewBox="0 0 850 550" aria-hidden="true">'+svg+'</svg>'+
     v.life+' lives · '+v.cash+' ⚡<br>'+spent+' ⚡ spent<br>'+caption
 }
 function show(){
   const i=Number(timeline.value)
   board('actual','Recorded',human,i)
   board('alternate',labels[policy.value]||'Your fork',other,i)
   $('takeHere').disabled=!human[i]||human[i].sourceIndex>=tape.inputs.length
   const frame=human[i]||other[i]
   $('position').textContent='Tick '+frame.tick+' · '+i+'/'+timeline.max
 }
 const labels={...Object.fromEntries(model.formations.map((name,k)=>['trial'+k,name])),echo:'Echo',shadow:'Shadow',responsive:'Responsive',steady:'Steady'}
 function compareReplay(){
   stop()
   const shadow=!!labels[policy.value]
   const edit=shadow?policy.value:{index:Number(policy.value),action:replacement.value}
   const trial=policy.value.startsWith('trial')?Number(policy.value.slice(5)):-1
   const saved=branchesByWave.get(tape)?.get(policy.value)
   if(saved)other=archive.replay(saved)
   else if(trial>=0){
     const start=recorded[0].state
     other=[recorded[0],...films[trial].frames.map(frame=>({
       ...frame,state:{...start,...frame.state}
     }))]
   }else other=archive.replay(tape,edit)
   Array.from($('futures').children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===trial)))
   human=recorded.slice()
   // Pad shorter planning sequences before launch. During combat, align
   // player orders with idle frames so both clocks advance together.
   const launch=frames=>frames.findIndex(f=>f.action==='launch')
   const wait=(frames,i)=>frames.splice(i,0,{...frames[i-1],action:'Wait'})
   const offset=launch(human)-launch(other)
   for(let j=0;j<Math.abs(offset);j++){
     const shorter=offset>0?other:human
     wait(shorter,launch(shorter))
   }
   for(let i=launch(human)+1;i<human.length&&i<other.length;i++){
     if(human[i].action!=='step'&&other[i].action==='step')wait(other,i)
     else if(human[i].action==='step'&&other[i].action!=='step')wait(human,i)
   }
   difference=human.findIndex((f,i)=>f.action!==other[i]?.action)
   const attacking=saved?.attack!==undefined
   $('againIris').hidden=!attacking
   if(attacking){
     const a=recorded[0].state,b=other[0].state
     if((a.formation||2)!==b.formation||a.count!==b.count||model.editor.speed.some((_,j)=>
       a['delay'+j]!==b['delay'+j]||a['unitHP'+j]!==b['unitHP'+j]||a['sprint'+j]!==b['sprint'+j]))difference=0
   }
   if(trial>=0&&trial+1!==(recorded[0].state.formation||2))difference=1
   $('diverge').disabled=difference<0
   $('assumption').textContent=attacking?
     'Same budget · Recorded orders retried at the same ticks':
     saved?
     (saved.forkAt?'Took over after input '+saved.forkAt:'Played from the start')+' · Same formation.':
     trial>=0?
     'Your recorded wave vs '+model.formations[trial]+' with your starting towers and no new purchases.':
     policy.value==='echo'?
     'Echo uses memory from the start of this wave. Responsive is the fresh baseline.':
     policy.value==='responsive'?
     'Fresh defender · Adjusts priorities using visible wave conditions and available upgrades.':
     policy.value==='steady'?'Same moves, fixed priorities. Neural defenders shop before launch only.':shadow?
     'Shadow repeats your last pre-wave tower type once at the nearest open site, then waits. Without history or energy it holds the board.':
     'Only this order changes. Later orders are retried at the same tick and may become invalid.'
   timeline.max=Math.max(human.length,other.length)-1
   timeline.value=timeline.max
   const a=human.at(-1),b=other.at(-1),delta=a.state.life-b.state.life
   const change=n=>n>0?'+'+n:String(n)
   $('result').textContent=attacking?
     (saved.custom?'Custom':model.formations[saved.attack])+' · '+(delta?Math.abs(delta)+(delta>0?' more':' fewer')+' core HP taken':
       a.state.life===human[launch(human)].state.life&&a.state.furthest!==b.state.furthest?
       (b.state.furthest>a.state.furthest?'Farther':'Shorter')+' · Tile '+b.state.furthest+' vs '+a.state.furthest:
       'Tied the recording'):
     saved?
     labels[policy.value]+' vs recorded · '+change(-delta)+' lives · '+change(b.spent-a.spent)+' ⚡ spent':
     'Final · '+(difference<0?'Identical orders. ':delta===0?'Same lives remaining. ':
     'Recorded wave ended with '+Math.abs(delta)+(delta>0?' more':' fewer')+' '+(Math.abs(delta)===1?'life. ':'lives. '))+
     (a.spent===b.spent?'Both spent '+a.spent+'g.':'Recorded spend '+a.spent+'g vs '+b.spent+'g.')+
     ' One wave cannot measure skill.'
   show()
 }
 function selectOrder(){
   const shadow=!!labels[policy.value]
   $('forkLabel').hidden=shadow
   if(!shadow){
     const i=Number(policy.value),v=recorded[i].state
     replacement.replaceChildren(new Option('Skip purchase',''))
     for(const action of options(v))if(action!==tape.inputs[i])replacement.add(new Option(describeOrder(action,v),action))
   }
   compareReplay()
 }
 function showFutures(v){
   const cards=$('futures')
   cards.replaceChildren()
   films=tape.futures||probeFilms(tape.start)
   const rules=[...new Set(recorded.map(f=>f.state.event).filter(id=>symbols[id]))]
   $('replayRules').textContent=rules.map(ruleText).join(' → ')
   $('futurePanel').hidden=false
   $('futuresTitle').textContent=tape.futures?'Formation cards · Iris’s recorded trials':'Formation cards · What if?'
   $('formationSource').textContent=(tape.futures?
     'Iris considered '+v.searched+' lineups. These three reached the final trials. ':
     'This was a regular wave. These alternatives were simulated here, after play. ')+
     'All three use your starting towers with no new purchases.'
   const road=routes[v.route].map(p=>at(p).join(',')).join(' ')
   films.forEach(({frames},k)=>{
     const name=model.formations[k],chosen=k+1===v.formation
     const button=document.createElement('button')
     const densest=frames.reduce((a,b)=>Object.keys(a.state).length>=Object.keys(b.state).length?a:b)
     let svg='<polyline points="'+road+'" fill="none" stroke="#3b526c" stroke-width="55"/>'
     pads.forEach((p,i)=>{
       if(v['kind'+i])svg+='<circle cx="'+at(p)[0]+'" cy="'+at(p)[1]+'" r="22" fill="'+inks[v['kind'+i]-1]+'"/>'
     })
     slots.forEach(({pos,lane},i)=>{
       if(!densest.state['h'+i])return
       const [x,y]=at(routes[v.route][pos])
       svg+=replayEnemy(densest.state,i,x,y+(lane?-12:12),lane,23)
     })
     button.innerHTML='<b>'+name+'</b><svg viewBox="0 0 850 550" aria-hidden="true">'+svg+'</svg>'+
       '<small>'+formationStats(frames[0].state)+'<br>'+pointsFor(frames[0].state)+' pts · '+frames.at(-1).state.life+' lives left</small><em>'+(chosen?'◆ Iris chose':!v.formation&&k===1?'◆ Scheduled':'▷ Watch')+'</em>'
     button.onclick=()=>{
       policy.value='trial'+k
       selectOrder()
       $('watch').click()
     }
     policy.add(new Option(name+' · Hold board','trial'+k))
     cards.append(button)
   })
   if(v.formation)policy.value='trial'+(v.formation-1)
 }
 function inspectDirector(v){
   $('trials').hidden=!v.formation
   if(!v.formation)return
   // Scores encode survival first, then how far the attackers traveled.
   const lives=score=>score?Math.floor((score-1)/1000):0
   const head=['Formation','HP','Hold','Paths','Rating']
   const table=(labels,rows)=>'<table><thead><tr>'+labels.map(x=>'<th>'+x+'</th>').join('')+
     '</tr></thead><tbody>'+rows.map(([chosen,label,...cells])=>
       '<tr class="'+(chosen?'chosen':'')+'"><th>'+label+'</th>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
   const matrix=model.formations.map((name,k)=>[
     k+1===v.formation,name,hpRange(films[k].frames[0].state),lives(v['trialScore'+5*k]),v['paths'+k],v['rating'+k]
   ])
   const rows=[]
   for(let j=0;j<4;j++){
     const code=v['response'+j]
     if(!code)continue
     const i=code%100-1,tower=towers[Math.floor(code/100)-1]
     const outcomes=model.formations.map((_,k)=>lives(v['trialScore'+(k*5+j+1)]))
     rows.push([false,tower.name+' '+cellName(i)+(v['buy'+i]?'':' *'),...outcomes])
   }
   const prediction=v.echoAction0?'<p>Echo’s predicted order and lives left</p>'+
     table(['Formation','Order','Lives'],model.formations.map((name,k)=>[
       v.formation===k+1,name,describeOrder(model.tokens[v['echoAction'+k]],v),lives(v['echoScore'+k])
     ])):''
   const note=v.fallback?'No candidate passed the safety check. Spaced was the fallback.':
     'Selected '+model.formations[v.formation-1]+' before shopping. Higher ratings favor viable responses and the chosen pressure.'
   $('trialBody').innerHTML='<p>'+note+'</p>'+table(head,matrix)+
     '<p>Hold shows lives left without spending. Paths counts surviving purchase options, counting competing sites once. Zero rating means rejected.</p>'+
     (rows.length?table(['Purchase',...model.formations],rows)+'<p>Lives left after one order. * Alternative site withheld on the committed board. These samples do not guarantee survival.</p>':
     '<p>No sampled purchase was affordable and available.</p>')+prediction
 }
 let recorded
 const branchesByWave=new WeakMap()
 function loadWave(preferred){
   stop()
   tape=archive.records[Number($('historyWave').value)]
   recorded=archive.replay(tape).map((f,sourceIndex)=>({...f,sourceIndex}))
   const first=recorded[0].state
   $('labInfo').textContent=modes[first.mode]+' · '+pointsFor(first)+' pts · '+first.count+' enemies · '+hpRange(first)+' HP · Start '+first.life+' lives / '+first.cash+' ⚡'
   policy.replaceChildren(new Option('Continuation shadow','shadow'),
     new Option('Neural · Responsive','responsive'),new Option('Neural · Steady','steady'))
   policy.add(new Option('Echo · Your player model','echo'))
   showFutures(first)
   inspectDirector(first)
   $('choices').replaceChildren()
   let weights=tape.start.memory
   const comparisons=[]
   for(const i of tape.lessons||[]){
     const v=recorded[i].state,t=tape.inputs[i]
     const echo=createDefender(model,'echo',weights)
     const guess=echo(v)
     if(!v.clock&&echo.hasChoice){
       const actual=describeOrder(t,v)
       comparisons.push(actual+' · Echo '+(guess===t?'✓':describeOrder(guess,v))+
         ' · Fresh '+(baseline(v)===t?'✓':describeOrder(baseline(v),v)))
     }
     weights=learnProfile(model,weights,t,v)
   }
   for(const text of comparisons){
     const line=document.createElement('p')
     line.textContent=text
     $('choices').append(line)
   }
   const note=document.createElement('p')
   note.textContent=tape.previous?'Previous build · '+describeOrder(tape.previous,first):'No earlier build in this run.'
   $('choices').append(note)
   for(const {at,controller} of tape.transfers){
     const handoff=document.createElement('p')
     handoff.textContent='Tick '+recorded[at].tick+' · Before input '+(at+1)+' · '+(controller==='human'?'Human':labels[controller])
     $('choices').append(handoff)
   }
   tape.inputs.forEach((action,i)=>{
     if(action==='step')return
     const {state:v,tick}=recorded[i],next=recorded[i+1].state
     const list=options(v)
     const label='Tick '+tick+' · '+describeOrder(action,v)
     if(next.cash<v.cash)policy.add(new Option('Change '+label,i))
     const p=document.createElement('p')
     const affordable=towers.filter(t=>list.some(a=>a.startsWith(t.name))).map(t=>t.name)
     p.textContent=label+' · '+v.cash+' ⚡ available · '+pads.filter((_,j)=>v['buy'+j]).length+
       ' open sites · '+(affordable.join(', ')||'No affordable build')+' · '+list.filter(a=>branches.some(([name])=>a.startsWith(name))).length+' upgrade choices'
     $('choices').append(p)
   })
   for(const key of branchesByWave.get(tape)?.keys()||[])policy.add(new Option(labels[key],key))
   if(preferred)policy.value=preferred
   selectOrder()
   $('labBody').hidden=false
 }
 function takeOver(at,attackIndex){
   const attacking=attackIndex!==undefined
   const scheduled=(recorded[0].state.formation||2)-1
   const alternatives=films
   const original=recorded.at(-1).state
   const originalLife=original.life
   const breached=originalLife<recorded[recorded.findIndex(f=>f.action==='launch')].state.life
   stop()
   const source=tape,index=Number($('historyWave').value)
   const saved={...parkBoard(),scroll:scrollY}
   lab.close()
   function start(retry=false){
     cancelDrag()
     const player=retry?timelineRun.player:attacking?archive.attack(source,attackIndex,observeShots):archive.fork(source,at,observeShots)
     if(retry)player.retry()
     timelineRun={player,finish,attacking,editing:retry&&timelineRun.editing}
     s=player.state
     path=routes[s.route]
     paused=!!s.clock
     focus=hover=placed=-1
     selected=phase=0
     beams=[]
     firedAt.fill(-Infinity)
     lastPanel=showMessage=''
     $('rules').open=false
     $('sandbox').hidden=false
     $('branchName').textContent=(attacking?'Attacker':'Timeline')+' · Wave '+displayedWave()
     if(attacking){
       document.body.classList.add('attacking')
       const goal=originalLife?'Beat '+model.formations[scheduled]+' · '+(breached?'Leave less than '+originalLife+' core HP':'Get past tile '+original.furthest):
         'Match '+model.formations[scheduled]+' · Break the core'
       renderAttack(timelineRun,alternatives,goal,(k=attackIndex)=>{attackIndex=k;start()})
     }
     document.body.classList.add('playingTimeline')
     refresh()
     scrollTo(0,0)
   }
   function finish(result){
     cancelDrag()
     timelineRun=null
     $('sandbox').hidden=true
     document.body.classList.remove('playingTimeline','attacking')
     $('attackPanel').hidden=true
     for(const id of ['attackOptions','editAttack','roster','unitTools','gapTools'])$(id).replaceChildren()
     $('retry').onclick=$('exitBranch').onclick=null
     resumeBoard(saved)
     scrollTo(0,saved.scroll)
     let key
     if(result){
       const list=branchesByWave.get(source)||new Map()
       const number=1+[...list.values()].filter(v=>v.attack===undefined).length
       if(result.custom){
         const id=1+[...list.values()].filter(v=>v.custom).length
         key='custom'+id
         labels[key]='Custom '+id
       }else{
         key=attacking?'attack'+attackIndex:'timeline'+number
         labels[key]=attacking?'Your attack · '+model.formations[attackIndex]:'Timeline '+number
       }
       list.set(key,result)
       branchesByWave.set(source,list)
     }
     openLab(index,key)
     if(result)$('pair').scrollIntoView({block:'center'})
   }
   $('retry').onclick=()=>start(attacking)
   $('exitBranch').onclick=()=>finish()
   start()
 }
 $('tryIris').onclick=$('againIris').onclick=()=>takeOver(0,(recorded[0].state.formation||2)-1)
 $('tryWave').onclick=()=>takeOver(0)
 $('takeHere').onclick=()=>takeOver(human[Number(timeline.value)].sourceIndex)
 $('observe').onclick=()=>openLab()
 function openLab(index=0,preferred){
   if(auto)setAuto(false)
   const history=$('historyWave')
   history.replaceChildren()
   archive.records.forEach((r,i)=>{
     const v=r.start.state
     const read=k=>v[model.keys.indexOf(k)]
     history.add(new Option('Wave '+(1+read('millions')*1e6+read('thousands')*1e3+read('units'))+(r.futures?' · Iris trials':''),i))
   })
   history.hidden=!archive.records.length
   $('labInfo').hidden=history.hidden
   $('memory').open=history.hidden
   lab.showModal()
   if(!history.hidden){
     history.selectedIndex=index
     loadWave(preferred)
   }
   lab.scrollTop=0
 }
 $('historyWave').onchange=()=>loadWave()
 policy.onchange=selectOrder
 replacement.onchange=compareReplay
 $('closeLab').onclick=()=>lab.close()
 lab.onclose=()=>{
   if(lab.open)return
   stop()
   human=other=recorded=tape=null
   $('labBody').hidden=true
 }
 timeline.oninput=()=>{stop();show()}
 $('diverge').onclick=()=>{stop();timeline.value=difference;show()}
 $('watch').onclick=()=>{
   if(interval)return stop()
   if(timeline.value===timeline.max)timeline.value=0
   show()
   $('watch').textContent='Pause'
   interval=setInterval(()=>{
     timeline.stepUp();show()
     if(timeline.value===timeline.max)stop()
   },170)
 }
}
setupObservatory()

// Duel presents one observer's model outputs. Only the public base split
// crosses the rival boundary. Intelligence comes from our own reports.
;(()=>{
 let graph=model.duel
 const field=$('arena'), ctx=field.getContext('2d')
 const infer=createCell(graph),W=graph.width,N=graph.sites.length
 const aqua='#74fadd',red='#ff907b',amber='#efba70',ink='#071823'
 // The compiler exports exactly the coordinates and reach masks it wired.
 const route=routes[0],points=graph.sites.map(at)
 const X=i=>points[i][0],Y=i=>points[i][1]
 function road(pos,offset=0){
   const t=Math.min(route.length-1,Math.max(0,pos)),j=Math.floor(t)
   const [x,y]=at(route[j]),[u,v]=at(route[Math.min(j+1,route.length-1)])
   return [x+(u-x)*(t-j),y+(v-y)*(t-j)+offset]
 }
 const site=i=>{
   const [x,y]=graph.sites[i]
   return (x===0?'West ':x===16?'East ':String.fromCharCode(64+x))+y
 }
 const state=v=>{
   graph=infer.graph
   return Object.fromEntries(Object.entries(v).filter(([k])=>k==='1baseRate'||!k.startsWith('1')&&!/^0(cargo|when|data|bank|force)/.test(k)))
 }
 let mobileFocus=-1,producer=-1
 const unitName=i=>i<N?site(i):'Unit '+(i-N+1)
 const selectedUnit=()=>mobileFocus>=0?mobileFocus:selectedSite
 let world,prior,older,selectedSite=0,active=false,rate=1,frameTime=0,frameId
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const wrecks=[]
 let progress=1,losses=[],returns=0,received=0,lost=0,avoided=0
 const read=(k,i='')=>world['0'+k+i]
 const can=a=>read('can'+a)
 const show=(id,value)=>$(id).textContent=value
 const designer=$('unitDesign')
 const labels={
   armor:['Armor','Health'],drive:['Movement','Speed'],gun:['Weapon','Damage per hit'],
   vision:['Vision','Sight radius'],radio:['Radio','Link radius'],
   production:['Production','Launch units'],mining:['Mining','Collect gold'],construction:['Construction','Mobile building'],
   memory:['Memory','Report lifetime'],logic:['Neurons','Targeting and retreat']
 }
 for(const k of graph.traits){
   const row=document.createElement('div')
   row.className='trait'
   row.innerHTML='<label>'+labels[k][0]+' · '+graph.prices[graph.traits.indexOf(k)]+'<small id="trait-'+k+'"></small></label><button aria-label="Reduce '+labels[k][0]+'">−</button><b id="points-'+k+'"></b><button aria-label="Increase '+labels[k][0]+'">+</button>'
   const [minus,plus]=row.querySelectorAll('button')
   minus.id='less'+k;plus.id='more'+k
   minus.onclick=plus.onclick=e=>edit(e.currentTarget.id)
   $('unitParts').append(row)
 }
 function edit(token){
   clearPlacement()
   show('unitNotice','')
   world=state(infer(token))
   render()
 }
 $('unitReset').onclick=()=>edit('standard')
 $('useDesign').onclick=()=>{
   designer.open=false
   $('arena').scrollIntoView({block:'start',behavior:'smooth'})
 }
 const favoriteKey='relay.duel.design.'+graph.prices.join('-')
 const equipment=readPart=>graph.equipment.filter(readPart).map(k=>labels[k][0]).join(' · ')
 const allocation=prefix=>graph.traits.map(k=>world[prefix+k])
 function favorite(){
   try{
     let v=JSON.parse(localStorage.getItem(favoriteKey))
     if(!v){
       const legacy=JSON.parse(localStorage.getItem('relay.duel.design.'+graph.prices.slice(0,7).join('-')))
       if(Array.isArray(legacy)&&legacy.length===7)v=[...legacy,0,0,0]
     }
     if(Array.isArray(v)&&v.length===graph.traits.length&&v.every((n,j)=>Number.isInteger(n)&&n>=0&&n<=graph.limits[j]))return v
   }catch{}
 }
 function loadDesign(v){
   if(!v)return
   // Restore through the same edit tokens as a manual draft. No state injection.
   clearPlacement()
   const send=t=>{world=state(infer(t))}
   send('mobileBase')
   for(const sign of [-1,1])graph.traits.forEach((k,j)=>{
     const count=sign*(v[j]-world['draft'+k])
     for(let i=0;i<count;i++)send((sign>0?'more':'less')+k)
   })
   show('unitNotice',allocation('draft').every((x,j)=>x===v[j])?'':'Some parts no longer fit.')
   render()
 }
 $('unitTower').onclick=()=>edit('towerBase')
 $('unitMobile').onclick=()=>edit('mobileBase')
 $('treeBase').onclick=()=>edit('node0')
 $('treeBack').onclick=()=>edit('node'+graph.tree[world.selectedNode].parent)
 const treeButtons=graph.tree.map(({id})=>{
   if(!id)return $('treeBase')
   const b=document.createElement('button')
   const depth=Math.floor(Math.log2(id+1)),span=2**(3-depth)
   b.id='fork'+(id-1)
   b.style.gridColumn=depth
   b.style.gridRow=(1+(id+1-2**depth)*span)+' / span '+span
   b.style.setProperty('--span',span*26+'px')
   b.onclick=()=>edit('node'+id)
   $('techTree').append(b)
   return b
 })
 $('refitTower').onclick=()=>{
   const j=selectedUnit()
   edit('refit0_'+j)
   show('unitNotice',unitName(j)+' refitted · '+read('hp',j)+' HP')
 }
 $('saveUnit').onclick=()=>{
   try{
     localStorage.setItem(favoriteKey,JSON.stringify(allocation('draft')))
     show('unitNotice','Saved on this device for future runs.')
     renderDesign()
   }catch{show('unitNotice','Storage unavailable on this device.')}
 }
 $('loadUnit').onclick=()=>loadDesign(favorite())
 function renderDesign(){
   designer.hidden=world.complexity<graph.unlock.design
   const v=k=>world['draft'+k]
   const result={production:'Queue units here during preparation',construction:'Build from the road with Movement',
     mining:'Earn +'+graph.yieldPerMine+' within 1 space of gold'+(world.mining?'':' · Enable Mining in Settings'),armor:world.draftHP+' HP',drive:['Stationary','Every other tick','Every tick'][v('drive')],
     gun:v('gun')?v('gun')+' damage':'Unarmed',vision:'Sight '+world.draftSight,radio:'Reach '+world.draftRadio,
     memory:world.draftLife?world.draftLife+' steps':'Live only',logic:['First target','Finishes wounded',v('radio')?'Shares targeting over radio':'Avoids wasted linked shots'][v('logic')]}
   show('unitTitle',world.custom?'Tech tree · '+(world.padDesign?'Tower':'Mobile'):'Design a unit · Tech tree')
   for(const k of graph.traits){
     show('points-'+k,v(k))
     show('trait-'+k,result[k])
     $('less'+k).disabled=!world['minus'+k]
     $('more'+k).disabled=!world['plus'+k]
   }
   show('unitSummary',world.draftHP+' HP · '+result.gun+' · '+result.vision+' · Radio '+world.draftRadio+' · '+result.logic+' · '+result.memory+' · '+result.drive+(equipment(v)?' · '+equipment(v):''))
   const path=new Set()
   for(let n=world.selectedNode;n>=0;n=graph.tree[n].parent)path.add(n)
   show('treePoints',world.free+' pts left')
   $('treeBack').disabled=!world.selectedNode
   for(const {id,parent} of graph.tree){
     const b=treeButtons[id]
     b.setAttribute('aria-pressed',String(world.selectedNode===id))
     b.classList.toggle('route',path.has(id))
     if(!id)continue
     const prev=allocation('node'+parent),next=allocation('node'+id)
     const changes=next.map((n,j)=>n-prev[j])
     const label=d=>labels[graph.traits[changes.indexOf(d)]]?.[0]
     b.textContent='+ '+label(1)
     b.classList.toggle('longPart',[label(1),label(-1)].includes('Construction'))
     const detail=document.createElement('small')
     detail.textContent=label(-1)?'− '+label(-1):graph.prices[changes.indexOf(1)]+' pts'
     b.append(detail)
     b.setAttribute('aria-label','Step '+Math.floor(Math.log2(id+1))+', add '+label(1)+(label(-1)?', remove '+label(-1):''))
   }
   const refit=$('refitTower'),j=selectedUnit()
   refit.hidden=!(mobileFocus>=0||inspecting&&roadFocus<0)||!read('hp',j)||!world.custom
   refit.disabled=!read('canRefit',j)
   const identical=graph.traits.every(k=>read(k,j)===v(k))
   refit.textContent=!!read('drive',j)!==!!v('drive')?'Choose a '+(j<N?'tower':'mobile')+' design to refit':identical?'Already fitted at '+unitName(j):
     refit.disabled?'Needs a link and enough armor':'Refit '+unitName(j)+' · Keep damage'
   const saved=favorite()
   $('loadUnit').disabled=!saved
   $('saveUnit').textContent=saved?'Replace favorite':'Save design'
   $('unitReset').disabled=!world.custom
   show('useDesign',world.custom?(world.padDesign?'Use tower design':'Use mobile design'):'Back to quick builds')
 }
 const controls={}
 for(const [key,axis] of Object.entries(graph.axes)){
   const panel=$('duelSettings'),label=document.createElement('label'),input=document.createElement('input')
   const presets=document.createElement('div'),note=document.createElement('small')
   input.type='range'
   input.id=label.htmlFor='duel-'+key
   input.min=0
   input.max=(axis.slider||axis.values).length-1
   const set=value=>{world=state(infer(key+value));render()}
   input.oninput=()=>set((axis.slider||axis.values)[input.value])
   for(const [name,value] of Object.entries(axis.presets)){
     const b=document.createElement('button')
     b.textContent=name
     b.value=value
     b.onclick=()=>set(value)
     presets.append(b)
   }
   panel.append(label,input,presets,note)
   controls[key]={input,label,presets,note}
 }
 function settings(){
   const names=[]
   show('tuneHint',world.canTune?'Adjust until your first purchase.':'Locked until the next round.')
   for(const [key,{input,label,presets,note}] of Object.entries(controls)){
     const axis=graph.axes[key],value=axis.values[world[key]]
     input.value=(axis.slider||axis.values).indexOf(value)
     input.disabled=!world.canTune
     let name=read('baseRate')+' / '+world['1baseRate']
     for(const b of presets.children){
       const selected=+b.value===value
       b.setAttribute('aria-pressed',String(selected))
       b.disabled=input.disabled
       if(selected)name=b.textContent
     }
     names.push(name)
     input.setAttribute('aria-valuetext',name)
     label.textContent=key[0].toUpperCase()+key.slice(1)+' · '+name
     note.textContent=key==='difficulty'?'Base per round · You +'+read('baseRate')+' / Rival +'+world['1baseRate']+(Number.isInteger(value)?'':' · Lead alternates '+(Math.floor(Math.abs(value))*2)+' and '+(Math.ceil(Math.abs(value))*2)):
       key==='intelligence'?['Rival experiments freely','Rival values threats and mines','Rival also uses position reports','Rival follows its estimates more closely'][value]:
       ['Build and deploy','Adds repairs','Adds economy upgrades','Adds custom unit designs','Enables miners · +'+graph.yieldPerMine+' each'][value]+' for both sides'
   }
   show('duelSummary','Settings · '+names.join(' · '))
 }
 function fresh(){
   clearPlacement()
   roadFocus=-1
   mobileFocus=-1
   inspecting=false
   wrecks.length=0
   losses=[];progress=1
   returns=received=lost=avoided=0
   const previous=world
   infer('reset')
   const starts=[...graph.starts,...graph.validation,...graph.audit]
   world=state(infer(starts[crypto.getRandomValues(new Uint32Array(1))[0]%starts.length]))
   if(previous)for(const [key,a] of Object.entries(graph.axes))world=state(infer(key+a.values[previous[key]]))
   prior=older=null
   designer.open=false
   producer=-1
   selectedSite=0
   frameTime=performance.now()
   $('duelInvest').open=false
   $('duelSettings').open=false
   render()
 }
 function switchDuel(on){
   if(timelineRun||planning||active===on)return
   clearPlacement()
   active=on
   cancelDrag()
   document.body.classList.toggle('duelling',on)
   $('duelGame').hidden=!on
   $('duelMode').setAttribute('aria-pressed',String(on))
   $('attacker').setAttribute('aria-pressed',String(!on&&!!liveAttack))
   $('defender').setAttribute('aria-pressed',String(!on&&!liveAttack))
   if(on){
     if(auto)setAuto(false)
     if(!world)fresh()
     frameTime=performance.now()
     render()
     frameId=requestAnimationFrame(animate)
   }else{
     cancelAnimationFrame(frameId)
     last=performance.now()
   }
   scrollTo(0,0)
 }
 $('duelMode').onclick=()=>switchDuel(true)
 for(const id of ['attacker','defender','frontMode'])$(id).addEventListener('click',()=>switchDuel(false),true)
 $('duelGuide').onclick=()=>$('fieldGuide').showModal()
 $('closeGuide').onclick=()=>$('fieldGuide').close()
 $('duelReset').onclick=fresh
 $('duelSpeed').onclick=()=>{rate=rate===1?2:rate===2?4:1;show('duelSpeed',rate+'×')}
 $('passOrder').onclick=()=>{if(world.ended)fresh()}
 $('fightNow').onclick=()=>{
   if(!active||!can('wait'))return
   const round=world.round
   // The model settles planning when both seats pass together.
   do{issue('wait',false)}while(world.round===round&&can('wait'))
   render()
 }
 function issue(action,refresh=true){
   if(!active||!can(action))return
   clearPlacement()
   older=null
   prior=world
   progress=0
   world=state(infer(['0:'+action,'1:auto']))
   if(world.clock||world.round!==prior.round){wrecks.length=0;losses=[];returns=received=lost=avoided=0}
   frameTime=performance.now()
   if(refresh)render()
 }
 function animate(now){
   if(!active)return
   const dt=Math.max(0,Math.min(64,now-frameTime))
   frameTime=now
   if(!document.hidden&&!$('fieldGuide').open){
     const fighting=world.clock&&!world.ended
     const fading=wrecks.length>0
     if(fading)for(let k=wrecks.length-1;k>=0;k--){
       const effect=wrecks[k]
       effect.age+=dt
       if(effect.age>=effect.duration)wrecks.splice(k,1)
     }
     if(progress<1||fighting||fading){
       progress+=dt/(prior?.clock?185/rate:155)
       if(progress>=1&&fighting){
         progress=Math.min(1,progress-1)
         older=prior?.clock?prior:null
         prior=world
         world=state(infer('tick'))
         if(inspecting&&roadFocus<0&&read('hp',selectedSite)&&!prior['0hp'+selectedSite])producer=selectedSite
         returns+=read('returns')
         received+=read('delivered')
         avoided+=read('coordinated')
         lost+=read('lostIntel')
         for(let i=0;i<N+graph.mobile.length;i++){
           if(prior['0hp'+i]&&!read('hp',i)){
             if(i<N)losses.push(i)
             recordLoss(i,false)
           }
           if(read('foeDestroyed',i))recordLoss(i,true)
         }
         render()
       }else{
         progress=Math.min(1,progress)
         paint(progress)
       }
     }
   }
   frameId=requestAnimationFrame(animate)
 }
 // Pointer coordinates and the road use the same continuous canvas space.
 function locate(e){
   const b=field.getBoundingClientRect()
   const x=(e.clientX-b.left)*field.width/b.width,y=(e.clientY-b.top)*field.height/b.height
   let nearest=-1,distance=25.01
   if(x>=0&&x<field.width&&y>=0&&y<field.height){
     for(let i=0;i<N;i++){
       const d=Math.max(Math.abs(x-X(i)),Math.abs(y-Y(i)))
       if(d<distance){nearest=i;distance=d}
     }
     if(nearest<0)for(let j=0;j<W;j++){
       const [u,v]=road(j)
       if(Math.max(Math.abs(x-u),Math.abs(y-v))<=25)return {site:-1,road:j,drop:-1}
     }
   }
   return {site:nearest,drop:nearest>=0&&can('build'+nearest)?nearest:-1}
 }
 let roadFocus=-1,gesture=null,armed=false,inspecting=false
 $('closeSite').onclick=()=>{inspecting=false;clearPlacement();render()}
 function clearPlacement(){
   if(gesture)ghost.hidden=true
   clearTimeout(gesture?.timer)
   gesture=null
   armed=false
   $('duelGame').classList.remove('placing')
 }
 function cancelPlacement(){
   if(!gesture&&!armed)return
   clearPlacement()
   render()
 }
 function place(i){
   if(i<0||!can('build'+i))return cancelPlacement()
   roadFocus=-1
   selectedSite=i
   inspecting=true
   clearPlacement()
   issue('build'+i)
 }
 function wireTower(b){
   b.setAttribute('aria-pressed',String(armed))
   b.oncontextmenu=e=>e.preventDefault()
   b.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0||gesture)return
     b.setPointerCapture(e.pointerId)
     const g=gesture={id:e.pointerId,x0:e.clientX,y0:e.clientY,bounds:b.getBoundingClientRect()}
     g.timer=setTimeout(()=>{
       if(gesture!==g||g.moved)return
       g.holding=true
       show('intel','Your towers · highlighted firing lanes')
       paint(progress)
     },350)
   }
   b.onpointermove=e=>{
     const g=gesture
     if(!g||g.id!==e.pointerId)return
     updateCardDrag(g,e)
     if(!g.moved)return
     g.drop=locate(e).drop
     showMapKey(g.drop)
     ghost.firstChild.textContent=marks[0]
     showDragGhost(e.clientX,e.clientY,graph.range.fire*100*field.clientWidth/850,g.drop>=0,aqua)
     $('duelGame').classList.add('placing')
     show('intel',g.drop<0?'Release to cancel':site(g.drop)+' · Release to build'+(world.mining&&graph.mines.includes(g.drop)?' · Mine +'+graph.yieldPerMine:''))
     paint(progress)
   }
   b.onpointerup=e=>{
     const g=gesture
     if(!g||g.id!==e.pointerId)return
     clearTimeout(g.timer)
     if(g.moved||g.holding){
       b.onclick=null
       if(g.moved)place(locate(e).drop)
       else cancelPlacement()
     }else gesture=null
   }
   b.onpointercancel=b.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)cancelPlacement()}
   b.onclick=()=>{
     if(b.getAttribute('aria-disabled')==='true')return
     if(inspecting&&roadFocus<0&&can('build'+selectedSite))return place(selectedSite)
     armed=!armed
     $('duelGame').classList.toggle('placing',armed)
     render()
   }
 }
 window.addEventListener('blur',cancelPlacement)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPlacement()})
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancelPlacement()})
 field.onclick=e=>{
   const pos=locate(e)
   if(armed)return place(pos.drop)
   roadFocus=pos.road??-1
   inspecting=pos.site>=0||roadFocus>=0
   if(pos.site>=0)inspectSite(pos.site)
   render()
 }
 field.onkeydown=e=>{
   if(e.key==='Enter'&&armed){e.preventDefault();place(selectedSite);return}
   const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-W,ArrowDown:W}[e.key]
   if(!d)return
   e.preventDefault()
   inspecting=true
   roadFocus=-1
   const [dx,dy]=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]
   let best=Infinity,next=selectedSite
   for(let j=0;j<N;j++){
     const x=X(j)-X(selectedSite),y=Y(j)-Y(selectedSite)
     const forward=x*dx+y*dy,score=forward+Math.abs(x*dy-y*dx)*2
     if(forward>0&&score<best){next=j;best=score}
   }
   inspectSite(next)
   render()
 }
 function inspectSite(j){
   selectedSite=j
   // Keep the exact requested origin, including a currently isolated tower.
   if(read('hp',j))producer=j
 }
 function showMapKey(j,road=false){
   const point=j>=0
   const live=point&&read(road?'roadSight':'inView',j)
   const radio=point&&read(road?'roadRadio':'radioReach',j)
   show('mapPoint',!point?'Target':road?'Road '+(j+1):site(j)+(can('build'+j)?' · Build':''))
   show('mapSight',point&&!live?'In fog':'In sight')
   show('mapSignal',point&&!radio?'No radio':'Radio reach')
   $('mapPoint').classList.toggle('off',point&&!road&&!can('build'+j))
   $('mapPoint').classList.toggle('road',road)
   $('mapSight').classList.toggle('off',point&&!live)
   $('mapSignal').classList.toggle('off',point&&!radio)
 }
 function render(){
   settings()
   const i=selectedSite,end=world.ended,battle=world.clock&&!end
   $('duelInspector').hidden=!inspecting||!!end
   $('mapKey').hidden=!!end
   showMapKey(inspecting?(roadFocus>=0?roadFocus:i):-1,roadFocus>=0)
   const visible=read('inView',i),ours=read('hp',i),enemy=read('viewHP',i)
   if(inspecting||battle||end||!read('hp',mobileFocus))mobileFocus=-1
   const producers=[...graph.sites.keys(),...graph.mobile].filter(j=>read('producer',j))
   // Producer choice is independent of pilot selection, inspection and
   // temporary loss of the model's planning actions during combat.
   if(!battle&&!end&&producer<0)producer=producers[0]??-1
   const unavailable=producer>=0&&!read('producer',producer)
   $('duelGame').classList.toggle('finished',!!end)
   $('duelSettings').hidden=!!end
   $('duelResult').hidden=!end
   if(end){
     $('duelResult').className=world.draw?'draw':read('won')?'win':'loss'
     show('resultTitle',world.draw?'Draw':read('won')?'Victory':'Defeat')
     show('resultReason',world.draw?'Both sides lost their last units together.':read('won')?
       'You destroyed every rival tower and mobile unit.':'Your rival destroyed all your towers and mobile units.')
   }
   show('duelPhase',end?'Final board · Round '+world.round:'Round '+world.round+(battle?' · Combat':' · Prepare'))
   show('duelHealth',read('entities')+(read('entities')===1?' unit':' units'))
   show('duelPower',end?'Survivors':read('energy')+' ⚡')
   const spotted=graph.sites.filter((_,j)=>read('inView',j)&&read('viewHP',j)).length+graph.mobile.filter(j=>read('foeHP',j)).length
   show('rivalHealth',end?spotted+(spotted===1?' unit':' units'):spotted+' seen')
   const intel='Destroy every rival unit'
   const link=battle?read('contact')+' mobile linked':''
   show('intel',armed?'Tap a + to build · Tap elsewhere to cancel':[link,intel].filter(Boolean).join(' · '))
   const title=ours?'Your tower':enemy?(visible?'Rival':'Last seen')+' tower':
     read('pending',i)?'Build ordered':visible?'Open site':read('known',i)?'Last seen empty':'Mapped site'
   const report=$('battleReport'),lines=[]
   const add=(message,style)=>{
     const row=document.createElement('div')
     row.className=style
     row.textContent=message
     lines.push(row)
   }
   const messages=[read('failed')?'Builder lost · Construction failed':'',read('blocked')?'Site contested · Energy refunded':'',read('completed')?read('completed')+' built':'',!battle&&read('lastMine')?'Mined +'+read('lastMine')+' ⚡':'',!battle&&read('lastUpkeep')?'Paid '+read('lastUpkeep')+' ⚡ upkeep':'',avoided?avoided+(avoided===1?' covered target skipped':' covered targets skipped'):'',returns?returns+' returned':'',received?received+(received===1?' report received':' reports received'):'',lost?lost+(lost===1?' report lost':' reports lost'):''].filter(Boolean)
   if(messages.length)add(messages.join(' · '),'ours')
   if(losses.length)add('Rival units destroyed '+losses.map(j=>'tower '+site(j)).join(', '),'loss')
   report.replaceChildren(...lines)
   report.hidden=!!end||!lines.length
   show('siteName',site(i)+' · '+title+(world.mining&&graph.mines.includes(i)?' · Mine +'+graph.yieldPerMine+' with Mining':''))
   const age=world.time-read('stamp',i)
   show('siteInfo',ours?ours+' HP · '+(read('linked',i)?read('gun',i)+' dmg · Sight '+read('sight',i)+' · Radio '+(graph.range.radio+read('radio',i))+' · '+read('logic',i)+(read('logic',i)===1?' neuron':' neurons'):'Isolated · Sight '+read('sight',i)):
     visible?(enemy?enemy+' HP':can('build'+i)?'Build here':'Within sight'):
     read('known',i)?(enemy?enemy+' HP · ':'')+age+' steps ago':'Outside sight')
   if(!ours&&!visible&&can('build'+i))$('siteInfo').textContent+=' · Blind build'
   if(inspecting&&roadFocus>=0){
     show('siteName','Road · '+(roadFocus+1))
     show('siteInfo',read('roadSight',roadFocus)?'In sight':'Outside sight')

     for(const [key,name] of [['foe','Rival'],['army','Your']]){
       const hp=read(key,roadFocus)
       if(hp)$('siteInfo').textContent+=' · '+name+' '+hp+' HP'
     }
   }
   for(const id of ['siteOrders','armyOrders','investOrders'])$(id).replaceChildren()
   const button=(id,k,name,note,suffix='')=>{
     if(graph.unlock[k]>world.complexity)return
     const token=k==='attack'?'from'+producer:k+suffix
     const b=action(id,name+' · '+graph.costs[k]+' ⚡',note,()=>issue(token))
     b.dataset.order=k
     if(k==='build'){
       b.setAttribute('aria-disabled',String(!graph.coverage.some((_,j)=>can('build'+j))))
       wireTower(b)
     }else b.disabled=!can(token)
   }
   const service=(panel,j)=>{
     if(world.complexity>=graph.unlock.design)action(panel,'Tech tree','Refit '+unitName(j),()=>{
       if(!world.custom||graph.traits.some(k=>world['draft'+k]!==read(k,j)))loadDesign(graph.traits.map(k=>read(k,j)))
       designer.open=true
       designer.scrollIntoView({block:'start',behavior:'smooth'})
     })
     button(panel,'repair','Repair','+12 HP',j)
   }
   if(!end&&!battle&&roadFocus<0&&ours){
     const parts=equipment(k=>read(k,i))
     if(parts)$('siteInfo').textContent+=' · '+parts
     service('siteOrders',i)
   }
   const panel=$('mobileService')
   panel.hidden=mobileFocus<0
   $('mobileOrders').replaceChildren()
   if(mobileFocus>=0){
     const j=mobileFocus
     show('mobileStats',[unitName(j),read('hp',j)+'/'+read('maxHP',j)+' HP',equipment(k=>read(k,j))].filter(Boolean).join(' · '))
     service('mobileOrders',j)
   }
   show('duelReserve',read('energy')+'/'+read('cap')+' energy · +'+read('gross')+(read('mineRate')?' (mines +'+read('mineRate')+')':''))
   $('duelUpkeep').hidden=!read('queue')
   show('duelUpkeep','If all survive · −'+read('upkeep')+' upkeep · +'+read('income')+' net income')
   const pilot=read('pilot')-1,builder=read('builder')-1
   const job=read('job',pilot),goal=read('goal',pilot),here=read('pos',pilot)
   const destination=x=>x===1?'home':'road '+x
   show('duelForces',read('queue')+' mobile')
   const list=$('unitQueue'),sites=$('launchSites')
   list.hidden=!read('queue')
   sites.hidden=!!(world.onlyHold||!producers.length||producers.length===1&&!unavailable||!world.mobileDesign)
   if(!battle&&!end){
     list.replaceChildren()
     for(const j of graph.mobile){
       if(!read('hp',j))continue
       const tag=document.createElement('button'),origin=read('source',j)-1
       tag.className='queued'
       const name=document.createElement('b')
       const target=read('goal',j),task=read('job',j)
       name.textContent=unitName(j)+(read('construction',j)?' · Builder':'')
       tag.setAttribute('aria-pressed',String(j===pilot))
       tag.onclick=()=>{
         mobileFocus=mobileFocus===j?-1:j
         edit('pilot0_'+j)
       }
       const status=task?'Build '+site(task-1)+(target?' → '+destination(target):' · Stay'):
         target?(read('pos',j)===target?'Hold ':'→ ')+destination(target):
         origin>=0?'':'Patrol'
       tag.append(name,[read('hp',j)+' HP',read('gun',j)+' dmg',origin>=0?'From '+unitName(origin):'',status].filter(Boolean).join(' · '))
       list.append(tag)
     }
     sites.replaceChildren('Launch from')
     for(const j of producers){
       const b=document.createElement('button')
       const waiting=read('waiting',j)
       b.textContent=unitName(j)+(waiting?' · '+waiting+' queued':'')
       b.setAttribute('aria-pressed',String(producer===j))
       b.onclick=()=>{
         clearPlacement()
         producer=j
         inspecting=j<N
         if(inspecting)selectedSite=j
         mobileFocus=inspecting?-1:j
         roadFocus=-1
         render()
       }
       sites.append(b)
     }
   }
   $('duelInvest').hidden=world.complexity<graph.unlock.generator
   $('duelShop').hidden=!!(end||battle)
   if(!battle&&!end)renderDesign()
   const forced=!!world.onlyHold
   $('fightNow').hidden=!!(battle||end)
   $('passOrder').hidden=!end
   $('armyOrders').hidden=forced
   const missions=$('missions')
   missions.replaceChildren()
   const roadSelected=inspecting&&roadFocus>=0
   if(!battle&&!end&&read('hp',pilot)){
     if(roadSelected)action('missions',(job?'Then ':read('gun',pilot)?'Fight to ':'Move to ')+destination(roadFocus+1),
       unitName(pilot)+' · Hold there',()=>edit('aim0_'+roadFocus))
     if(job){
       if(goal)action('missions','Stay after build','Clear next leg',()=>edit('stay0'))
       action('missions','Cancel build','+'+graph.costs.build+' ⚡',()=>edit('clear0'))
     }else if(goal&&goal!==here)action('missions','Clear move',unitName(pilot),()=>edit('clear0'))
     if((job||here>1)&&goal!==1)action('missions','Return home',job?'After construction':unitName(pilot),()=>edit('aim0_0'))
   }
   const selectBuilder=builder>=0&&builder!==pilot&&read('hp',pilot)
   const hint=armed?'Tap a + to assign a builder':roadSelected?'Road '+(roadFocus+1)+' · Select a unit and destination':
     job?'Build '+site(job-1)+' → '+(goal?destination(goal):'stay nearby')+' · Tap road for next stop':
     forced?'Tap the road to direct a unit':selectBuilder&&world.padDesign?'Select '+unitName(builder)+' to build':builder>=0&&world.padDesign?unitName(builder)+' · Tap a + to build or the road to move':
     !world.padDesign?'Queue mobile or choose a tower design':!read('queue')?'Queue a mobile with Construction':'Building needs a free mobile with Construction'
   show('orderHelp',hint)
   $('orderHelp').hidden=!hint
   $('intel').hidden=!!end||forced&&!inspecting
   $('duelMessage').hidden=!!end||forced&&!world.clash
   if(!battle&&!end){
     if(world.padDesign)button('armyOrders','build',inspecting&&roadFocus<0&&can('build'+i)?'Build at '+site(i):'Build tower',builder<0?'No free builder':selectBuilder?'Select '+unitName(builder):unitName(builder)+(world.custom?' · Custom':' · Tower'))
     if(world.mobileDesign){
       const note=producer<0?'Needs Production':unavailable?unitName(producer)+' · '+
         (!read('hp',producer)?'Destroyed':!read('production',producer)?'Needs Production':'Needs radio link'):
         'From '+unitName(producer)+(world.custom?' · '+world.draftHP+' HP':'')
       button('armyOrders','attack','▶ Queue unit',note)
     }
     button('investOrders','generator','Generator','+10 per round')
     button('investOrders','battery','Battery','+80 storage')
   }
   show('duelMessage',end?'':world.clash?'Contested site · Both purchases refunded':battle?'Both sides fire together. Damage persists.':
      producers.length>1?'Choose a launch point above.':'Unspent energy carries over.')
   paint(progress)
 }
 function line(x,y,u,v,color,w=3,dashed=false){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=color
   ctx.setLineDash(dashed?[10,9]:[]);ctx.stroke();ctx.setLineDash([])
 }
 function text(value,x,y,color,size=30){
   ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillText(value,x,y)
 }
 function circle(x,y,r,fill,stroke,width=4){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
   if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
 }
 // Effects use the visible position at the volley. They can outlast
 // the last simulation tick, even at 4× or on the final board.
 function recordLoss(i,rival){
   const tower=i<N
   const pos=prior[(rival?'0foePos':'0pos')+i]
   if(!tower&&!pos)return
   const [x,y]=tower?points[i]:road(pos-1,rival?-10:10)
   wrecks.push({x,y,tower,color:rival?red:aqua,age:0,duration:reducedMotion.matches?260:560})
 }
 function paintLosses(){
   for(const {x,y,tower,color,age,duration} of wrecks){
     const t=age/duration,spread=reducedMotion.matches?0:1-(1-t)**2
     ctx.save()
     ctx.translate(x,y)
     ctx.globalAlpha=(1-t)**1.5
     circle(0,0,16-8*spread,tower?ink:color,color,2)
     if(tower)text(marks[0],0,0,color,19-9*spread)
     if(spread){
       ctx.globalAlpha=1-t
       circle(0,0,16+24*spread,'transparent',color,3*(1-t)+1)
       for(let j=0;j<8;j++){
         ctx.rotate(Math.PI/4)
         const r=13+spread*(j%2?26:39)
         line(r,0,r+13*(1-t),0,j%2?color:'#fff3cb',4-2*t)
       }
     }
     ctx.restore()
   }
 }
 function beam([x,y],[u,v],color,t){
   // Bend to the shooter's right. Reversing the shot reverses the
   // normal, even when the two endpoints are on the same road tile.
   const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)||1
   const bend=24+Math.max(0,56-d)*1.5
   const a=(x+u)/2-dy*bend/d,b=(y+v)/2+dx*bend/d
   ctx.save()
   ctx.lineCap='round'
   ctx.globalAlpha=Math.min(1,3*(1-t))
   ctx.beginPath()
   ctx.moveTo(x,y)
   ctx.quadraticCurveTo(a,b,u,v)
   ctx.strokeStyle='#06111dcc'
   ctx.lineWidth=9
   ctx.stroke()
   ctx.strokeStyle=color
   ctx.lineWidth=5
   ctx.stroke()
   if(!reducedMotion.matches){
     const f=.12+.76*t,g=1-f
     circle(g*g*x+2*f*g*a+f*f*u,g*g*y+2*f*g*b+f*f*v,5,'#fff',color,2)
   }
   circle(u,v,18+(reducedMotion.matches?0:6*t),'transparent',color,2)
   ctx.restore()
 }
 function paint(progress){
   const c=ctx
   drawBoard(c,route,false)
   const preview=gesture?.moved,focus=world.ended?-1:preview?gesture.drop:inspecting&&roadFocus<0?selectedSite:-1
   const highlight=i=>{
     c.save()
     const owned=read('hp',i)
     const gun=owned?read('gun',i):world.custom?world.draftgun:graph.defaults[0][2]
     const radio=owned?graph.range.radio+read('radio',i):world.custom?world.draftRadio:graph.range.radio+graph.defaults[0][4]
     if(gun&&!preview)circle(X(i),Y(i),graph.range.fire*50,'#74fadd10','#74fadd9c',1.6)
     if(!gesture?.holding){
       c.setLineDash([5,6])
       circle(X(i),Y(i),radio*50,'transparent','#ffd274ac',1.6)
       c.setLineDash([])
       if(read('vision',i))circle(X(i),Y(i),read('sight',i)*50,'transparent','#a4bfff96',1.5)
     }
     if(gun)drawCoverage(c,route,graph.coverage[i],aqua)
     c.restore()
   }
   if(!world.ended){
     if(gesture?.holding){
       for(let i=0;i<N;i++)if(read('hp',i))highlight(i)
     }else if(focus>=0&&(read('hp',focus)||can('build'+focus)))highlight(focus)
   }
   if(!world.ended){
     // A single fill keeps overlapping sight circles equally translucent.
     c.save()
     c.beginPath()
     for(let i=0;i<N+graph.mobile.length;i++){
       const radius=read('sight',i)*50
       if(!radius)continue
       const [x,y]=i<N?points[i]:road(pathPosition(i,false)-1)
       c.moveTo(x+radius,y)
       c.arc(x,y,radius,0,2*Math.PI)
     }
     c.fillStyle='#63e8d317'
     c.fill()
     c.restore()
     // Indicate live sight along the route without identifying unseen units.
     for(let j=0;j<W;j++){
       const [x,y]=road(j)
       const color=read('roadSight',j)?'#69e6c8':'#50657b'
       circle(x,y,inspecting&&roadFocus===j?10:4,color)
       if(read('roadRadio',j))circle(x,y,8,'transparent','#ffd274',2)
     }
     for(let i=0;i<N+graph.mobile.length;i++)for(let j=i+1;j<N+graph.mobile.length;j++){
       if(!read('wire'+i+'_',j))continue
       line(...location(i,false),...location(j,false),read('linked',i)?'#64cfb680':'#8c96a4',2,true)
     }
   }
   if(preview&&focus>=0)for(const j of graph.radioLinks[focus]){
     if(read('linked',j))line(X(focus),Y(focus),X(j),Y(j),aqua,2,true)
   }
   for(let i=0;i<N;i++){
     const x=X(i),y=Y(i),own=read('hp',i),hp=own||read('viewHP',i)
     if(world.ended&&!hp)continue
     const old=!own&&!read('inView',i)
     const mine=!world.ended&&world.mining&&graph.mines.includes(i)
     if(i===focus)circle(x,y,24,'#62f4cd55','#fff',3)
     if(!world.ended&&read('radioReach',i))circle(x,y,20,'transparent','#ffd274',3)
     if(hp){
       const hue=own?(world.ended||read('linked',i)?aqua:'#97a6b7'):old?amber:red
       if(old)c.setLineDash([5,5])
       circle(x,y,16,'#152739',hue,2)
       c.setLineDash([])
       c.save()
       c.shadowColor=hue;c.shadowBlur=12
       text(marks[0],x,y,hue,20)
       c.restore()
       if(old&&can('build'+i))text('+',x+15,y+13,'#cedef0',21)
       const last=prior?.['0'+(own?'hp':'viewHP')+i]||hp
       line(x-18,y-25,x+18,y-25,'#081422',5)
       line(x-18,y-25,x-18+36*Math.min(1,(last+(hp-last)*progress)/(own?read('maxHP',i):26)),y-25,hue,4)
       if(own&&prior&&!prior['0hp'+i]&&progress<1){
         c.save();c.globalAlpha=1-progress;circle(x,y,20+20*progress,'transparent',aqua,3);c.restore()
       }

     }else{
       const target=can('build'+i)
       if(!old)circle(x,y,14,'#65dfcf')
       else if(read('known',i))circle(x,y,14,'transparent','#8094ac',2)
       if(target)text('+',x,y,old?'#90a9c3':ink,old?23:25)
       else circle(x,y,old?3:4,old?'#46607c':ink)
     }
     if(mine)text('♦',x+16,y+14,read('extract',i)?aqua:'#ffd274',23)
   }
   if(!world.clock&&!world.ended&&!preview&&!armed){
     if(producer>=0&&producer<N&&world.mobileDesign&&read('producer',producer)){
       const x=X(producer),y=Y(producer)
       const [u,v]=road(graph.entries[0][producer])
       circle(x,y,28,'transparent','#8cbfff',3)
       if(u!==x||v!==y)line(x,y,u,v,'#8cbfff',2,true)
       const entry=graph.entries[0][producer],next=road(entry+1)
       const px=u+(x===u&&y===v?38:0)
       circle(px,v,15,'#102640','#9bcaff',2)
       text(next[0]<u?'◀':next[1]>v?'▼':'▶',px,v,'#9bcaff',18)
     }
     for(let i=0;i<N;i++){
       const n=read('waiting',i)||read('foeWaiting',i)
       if(!n)continue
       const x=X(i)+20,y=Y(i)-16
       circle(x,y,16,read('waiting',i)?aqua:red,ink,3)
       text(n,x,y,ink,20)
     }
   }
   if(!world.ended){
     for(const i of graph.mobile){
       if(!read('hp',i))continue
       const j=read('job',i)-1,goal=read('goal',i)-1
       const source=read('source',i)-1
       let x=read('pos',i)-1
       if(x<0)x=source>=N?read('pos',source)-1:graph.entries[0][source]
       if(!Number.isInteger(x)||x<0)continue
       function trace(to,color){
         while(x!==to){
           const next=x+Math.sign(to-x)
           line(...road(x),...road(next),color,4,true)
           x=next
         }
       }
       if(j>=0){
         trace(graph.approaches[0][j],amber)
         line(...road(x),X(j),Y(j),amber,4,true)
         circle(X(j),Y(j),20,'#382f21',amber,3)
         text('◇',X(j),Y(j),amber,26)
       }
       if(goal>=0&&goal!==x){
         trace(goal,aqua)
         circle(...road(goal),20,'transparent',aqua,3)
       }
     }
   }
   text('YOU',74,26,aqua,16)
   text('RIVAL',776,524,red,16)
   // Interpolate halfway between adjacent visible samples. A one-step
   // move followed by a cooldown now spans both ticks at constant speed.
   // Never interpolate a new contact from behind fog or from a past round.
   function pathPosition(i,rival){
     const k=(rival?'0foePos':'0pos')+i
     const end=world[k]
     if(!prior?.clock||!prior[k]||!end||!world.clock)return end
     const mid=prior[k],start=older?.[k]||mid
     return (start+mid)*(1-progress)/2+(world.ended?end:(mid+end)/2)*progress
   }
   function location(i,rival,source=world){
     if(i<N)return [X(i),Y(i)]
     const k=rival?'0foePos':'0pos',end=source[k+i]
     if(!end)return null
     const point=road((source===world?pathPosition(i,rival):end)-1,rival?-10:10)
     const from=prior?.['0source'+i]-1
     if(source===world&&!rival&&from>=0&&from<N&&!prior.clock&&world.clock)
       return [X(from)+(point[0]-X(from))*progress,Y(from)+(point[1]-Y(from))*progress]
     return point
   }
   if(prior&&progress<1){
     c.save()
     c.globalAlpha=1-progress
     for(let i=0;i<N+graph.mobile.length;i++){
       const damage=prior['0hp'+i]-read('hp',i)
       if(damage>0&&i<N){
         circle(X(i),Y(i),20+12*progress,'#ff725d44',red,3)
         text('−'+damage,X(i),Y(i)-28-18*progress,'#ffb49c',21)
       }
       for(const [key,rival,color] of [['shot',false,'#52ffde'],['incoming',true,'#ff795e']]){
         const target=read(key,i)-1
         if(target<0)continue
         const from=location(i,rival)||location(i,rival,prior)
         const to=location(target,!rival)||location(target,!rival,prior)
         if(!from||!to)continue
         beam(from,to,color,progress)
       }
     }
     c.restore()
   }
   paintLosses()
   for(const rival of [false,true]){
     // Group only after the circles actually meet, not on arrival of
     // a discrete tick that happens to put two units in the same cell.
     const groups=[]
     for(const i of graph.mobile){
       const pos=pathPosition(i,rival)
       if(!pos)continue
       const hp=read(rival?'foeHP':'hp',i)
       const [x,y]=location(i,rival)
       // A tower and its parked builder often share a road entry. Keep
       // the new unit separate while it travels from the actual pad.
       const group=groups.find(g=>Math.hypot(g.x-x,g.y-y)<20)
       if(group)group.hp+=hp
       else groups.push({i,x,y,hp})
     }
     for(const {i,x,y,hp} of groups){
       const hue=rival?red:world.ended||read('linked',i)?aqua:'#aebfd7'
       circle(x,y,17,hue,ink,2)
       text(hp,x,y,ink,hp>99?13:16)
       if(world.clock&&!rival&&read('back',i))text('↩',x,y-24,amber,21)
       if(!world.clock&&!world.ended&&!rival){
         const here=graph.mobile.filter(j=>read('pos',j)===read('pos',i))
         if(here.includes(producer))circle(x,y,22,'transparent','#8cbfff',2)
         const n=here.reduce((sum,j)=>sum+read('waiting',j),0)
         if(n){
           circle(x+19,y-21,15,aqua,ink,3)
           text(n,x+19,y-21,ink,19)
         }
       }
     }
   }
 }
})()

// Frontier is lazy. No extra simulation or graph allocation in the other modes.
;(()=>{
 const board=$('frBoard'),ctx=board.getContext('2d')
 let f,g,s,prior,active=false,watch=false,anim=0,timer=0
 const names={armor:'Armor',drive:'Movement',gun:'Weapon',vision:'Vision',production:'Production',mining:'Mining',construction:'Construction'}
 const details={armor:'4 extra HP',drive:'2 or 3 spaces',gun:'Damage per shot',vision:'Extra sight',production:'Build mobiles here',mining:'Work nearby gold',construction:'Build stationary units'}
 const set=(id,v)=>$(id).textContent=v
 const coord=(x,y)=>String.fromCharCode(65+x)+(y+1)
 const read=(k,i=s.selected,v=s)=>v['0'+k+i]
 const spot=i=>coord(read('x',i),read('y',i))
 const order=i=>read('make',i)?'Build · '+read('cost',i)+' ⚡':read('cost',i)?'→ '+coord(read('destX',i),read('destY',i))+' · '+read('cost',i)+' ⚡':''
 const live=()=>g.slots.filter(i=>read('hp',i))
 function stop(){
   clearTimeout(timer)
   cancelAnimationFrame(anim)
   timer=anim=0
   watch=false
   $('frAuto').setAttribute('aria-pressed','false')
   set('frAuto','Watch self-play')
 }
 function leave(){
   if(!active)return
   stop()
   active=false
   document.body.classList.remove('frontiering')
   $('frontierGame').hidden=true
   $('frontMode').setAttribute('aria-pressed','false')
   $('defender').setAttribute('aria-pressed',String(!liveAttack))
   $('attacker').setAttribute('aria-pressed',String(!!liveAttack))
 }
 for(const id of ['attacker','defender','duelMode'])$(id).addEventListener('click',leave,true)
 $('frontMode').onclick=()=>{
   if(active||planning||timelineRun)return
   if(auto)setAuto(false)
   cancelDrag()
   active=true
   document.body.classList.add('frontiering')
   $('frontierGame').hidden=false
   for(const id of ['attacker','defender','duelMode','frontMode'])$(id).setAttribute('aria-pressed',String(id==='frontMode'))
   if(!s)fresh()
   else render()
   scrollTo(0,0)
 }
 function fresh(){
   stop()
   prior=null
   f=createCell(compileFrontier())
   g=f.graph
   s=f(g.starts[crypto.getRandomValues(new Uint32Array(1))[0]%g.starts.length])
   $('frDesign').open=false
   if(!$('frParts').children.length)for(const [j,k] of g.traits.entries()){
     const row=document.createElement('div')
     row.innerHTML='<label>'+names[k]+' · '+g.prices[j]+'<small>'+details[k]+'</small></label><button aria-label="Reduce '+names[k]+'">−</button><b></b><button aria-label="Increase '+names[k]+'">+</button>'
     row.children[1].onclick=()=>input('less'+k)
     row.children[3].onclick=()=>input('more'+k)
     $('frParts').append(row)
   }
   render()
 }
 function input(token){
   if(anim||watch||s.ended)return
   s=f(token)
   render()
 }
 function advance(){
   if(!active||anim||s.ended)return
   if(document.hidden||$('frGuide').open){
     if(watch)timer=setTimeout(advance,350)
     return
   }
   prior=s
   s=f(watch?'auto':'resolve')
   g=f.graph
   const start=performance.now()
   function frame(now){
     const progress=Math.min(1,(now-start)/960)
     paint(progress)
     if(progress<1){anim=requestAnimationFrame(frame);return}
     anim=0
     if(s.ended)stop()
     render()
     if(watch)timer=setTimeout(advance,500)
   }
   anim=requestAnimationFrame(frame)
   render()
 }
 $('frBuild').onclick=()=>input('build')
 $('frUndo').onclick=()=>input('cancel')
 $('frGo').onclick=advance
 $('frReset').onclick=fresh
 $('frAuto').onclick=()=>{
   if(watch){stop();render();return}
   if(anim||s.ended)return
   watch=true
   $('frAuto').setAttribute('aria-pressed','true')
   set('frAuto','Take over')
   advance()
 }
 $('frHelp').onclick=()=>$('frGuide').showModal()
 $('frClose').onclick=()=>$('frGuide').close()
 board.onclick=e=>{
   if(!s||watch||anim||s.ended)return
   const box=board.getBoundingClientRect()
   const x=Math.floor((e.clientX-box.left)*g.width/box.width),y=Math.floor((e.clientY-box.top)*g.height/box.height)
   if(x<0||x>=g.width||y<0||y>=g.height)return
   const tile=x+g.width*y
   if(s['move'+tile])return input('to'+tile)
   const ids=live().filter(i=>read('x',i)===x&&read('y',i)===y)
   if(ids.length)return input('choose'+ids[(ids.indexOf(s.selected)+1)%ids.length])
   const contacts=g.slots.filter(i=>s['contact'+i]&&s['ex'+i]===x&&s['ey'+i]===y)
   set('frMessage',contacts.length?coord(x,y)+' · Rival · '+contacts.map(i=>s['enemyHP'+i]+' HP / '+s['enemyGun'+i]+' dmg').join(' · '):
     'Select a unit card, then tap a mint dot to move.')
 }
 function render(){
   const locked=!!(watch||anim||s.ended),i=s.selected
   const result=s.draw?'Draw':s.win?'Victory':'Defeat'
   set('frPhase',anim?'Resolving…':s.ended?result+' · Round '+(s.round-1):'Frontier · Round '+s.round)
   set('frBudget',s.available+' ⚡ available')
   set('frCount',s['0count']+' yours')
   set('frEnemy',g.slots.filter(j=>s['contact'+j]).length+' seen')
   set('frYield',s['0income']?'+'+s['0income']+' income · '+s['0harvest']+' mined':'♦ Gold deposits')
   $('frOrders').hidden=!!s.ended
   $('frAuto').disabled=!!(s.ended||anim&&!watch)
   set('frMessage',s.ended?(s.draw?'Both forces were destroyed.':s.win?'You eliminated every rival unit.':'Your last unit fell.') :
     watch?'Iris · teal vs Echo · coral':anim?'Moving, building and exchanging fire…':
     order(i)?'Unit '+(i+1)+' · '+order(i)+' · Resolve to commit.':
     read('drive')?'Tap a mint dot to move. Numbers show energy cost.':read('gun')?'Stationary · Fires automatically in range.':'Stationary · Unarmed')
   const roster=$('frRoster'),offset=roster.scrollLeft
   roster.replaceChildren()
   for(const j of live()){
     const b=document.createElement('button')
     b.setAttribute('aria-pressed',String(i===j))
     b.disabled=locked
     b.innerHTML='#'+(j+1)+' · '+spot(j)+' · '+read('hp',j)+' HP<span>'+(order(j)||[read('drive',j)?'Mobile':'Stationary',read('gun',j)+' dmg'].join(' · '))+'</span>'
     b.onclick=()=>input('choose'+j)
     roster.append(b)
   }
   roster.scrollLeft=offset
   set('frUnit','Unit '+(i+1)+' · '+spot(i))
   set('frStats',[read('gun')+' dmg',...g.traits.slice(4).filter(k=>read(k)).map(k=>names[k])].join(' · '))
   $('frUndo').disabled=locked||!read('cost')
   $('frBuild').disabled=locked||!s.canBuild
   $('frGo').disabled=locked
   set('frBuild','Build here · '+s.price+' ⚡')
   if(!s.canBuild&&!anim){
     const hint=document.createElement('span')
     hint.textContent=!read(s.draftdrive?'production':'construction')?(s.draftdrive?'Needs Production':'Needs Construction'):'Need energy'
     $('frBuild').append(hint)
   }
   const kind=s.draftdrive?'Mobile':'Stationary'
   set('frTitle','Design · '+kind+' · '+s.draftgun+' dmg')
   set('frPoints',s.free+' / '+g.budget+' points left')
   set('frNeeds',(s.draftdrive?'Mobile builds need Production.':'Stationary builds need Construction.')+' Edits apply to your next build.')
   g.traits.forEach((k,j)=>{
     const row=$('frParts').children[j].children
     row[1].disabled=locked||!s['minus'+k]
     row[2].textContent=s['draft'+k]
     row[3].disabled=locked||!s['plus'+k]
   })
   if(!anim)paint(1)
 }
 function paint(t){
   const m='#76f3d1',red='#ff8f80',gold='#ffcf73'
   const point=(x,y)=>[40+80*x,40+80*y]
   const circle=(x,y,r,fill,stroke,w=2)=>{
     ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
     if(fill){ctx.fillStyle=fill;ctx.fill()}
     if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
   }
   const text=(x,y,v,color,size=24)=>{
     ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
     ctx.fillStyle=color;ctx.fillText(v,x,y)
   }
   const line=(a,b,color,w)=>{
     ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
   }
   const moving=t<1&&prior,blend=Math.min(1,t/0.56)
   ctx.fillStyle='#091727';ctx.fillRect(0,0,1040,720)
   for(const j of g.tiles){
     const [x,y]=point(j%g.width,Math.floor(j/g.width)),lit=s['light'+j]
     ctx.fillStyle=lit?'#13313c':'#0d2032';ctx.fillRect(x-39,y-39,78,78)
     circle(x,y,2,lit?'#487882':'#284055')
   }
   for(const tile of g.mines){
     const [x,y]=point(...tile)
     circle(x,y,28,'#ffbe4b13','#f1b96069')
     text(x,y,'♦',gold,42)
   }
   if(!moving&&!watch&&!s.ended){
     if(s.round===1){
       const [x,y]=point(g.width-2,4)
       circle(x,y,26,null,'#ff8f80b0',3)
       text(x,y-51,'RIVAL START',red,21)
       text(x,y,'?',red,32)
     }
     const i=s.selected,a=point(read('x'),read('y'))
     if(read('gun'))circle(...a,240,'#77edce06','#71efc052',3)
     for(const j of g.tiles)if(s['move'+j]){
       const b=point(j%g.width,Math.floor(j/g.width))
       circle(...b,19,'#1b4c51','#75ebc88e')
       text(...b,s['move'+j],m,26)
     }
     for(const j of live())if(read('cost',j)){
       const start=point(read('x',j),read('y',j))
       if(read('make',j))text(start[0]+26,start[1]-27,'+',gold,30)
       else{
         const end=point(read('destX',j),read('destY',j))
         line(start,end,j===i?m:'#75ebc888',4)
         circle(...end,19,'#154644',m,3)
         text(...end,j+1,m)
       }
     }
   }
   const positions=[{},{}],groups=new Map()
   for(const enemy of [0,1])for(const j of g.slots){
     const pos=v=>enemy?point(v['ex'+j],v['ey'+j]):point(read('x',j,v),read('y',j,v))
     const hp=v=>enemy?v['enemyHP'+j]:read('hp',j,v)
     const old=moving&&hp(prior),now=hp(s)
     if(!now&&(!old||t>.8))continue
     const a=old?pos(prior):pos(s),b=now?pos(s):a
     const xy=a.map((v,k)=>v+(b[k]-v)*blend)
     positions[enemy][j]=xy
     const key=xy.map(Math.round).join(',')
     if(!groups.has(key))groups.set(key,[[],[]])
     groups.get(key)[enemy].push({xy,j,hp:moving&&old&&t<.75?old:now})
   }
   for(const group of groups.values())for(const [enemy,units] of group.entries()){
     if(!units.length)continue
     const color=enemy?red:m
     const [x,y]=units[0].xy
     const offset=group[1-enemy].length?(enemy?18:-18):0
     const r=offset?18:25
     if(!enemy&&units.some(u=>u.j===s.selected)&&!watch)circle(x+offset,y,r+7,null,'#e0fff9',3)
     circle(x+offset,y,r,enemy?'#602e39':'#125350',color,3)
     text(x+offset,y,units.reduce((n,u)=>n+u.hp,0),color,offset?18:24)
     if(units.length>1)text(x+offset,y+33,'×'+units.length,'#e2ecf6',20)
     if(g.mines.some(([u,v])=>x===40+u*80&&y===40+v*80))text(x+28,y-25,'♦',gold)
   }
   if(moving&&t>.55&&t<.8)for(const side of [0,1])for(const j of g.slots){
     const to=s[(side?'incoming':'0shot')+j]-1
     const a=positions[side][j],b=positions[1-side][to]
     if(a&&b){line(a,b,side?red:m,5);circle(...b,28,null,side?red:m,4)}
   }
 }
})()

document.querySelector('main').removeAttribute('inert')
$('loading').remove()

// The Observatory reads offline recordings only. Opening a replay never
// submits an order to the active game or loads a second inference graph.
function duelObservatory(){
 const el=k=>$('trace'+k),dialog=el('Lab'),board=el('Board'),ctx=board.getContext('2d')
 const seek=el('Seek'),picker=el('Unit'),match=el('Match'),cut=el('Cut')
 let frames,tape,index=0,key=0,timer,points=[],loading=false
 const label=u=>(u.p?'E':'I')+(u.pos?'M'+(u.i-tape.sites.length+1):'T'+(u.i+1))
 const color=u=>u.p?'#ff9785':'#71f2d1'
 const stop=()=>{clearInterval(timer);timer=null;el('Play').textContent='Play'}
 function choose(){
  stop()
  tape=duelRecording[match.selectedIndex?1:0]
  frames=match.selectedIndex===2?tape.assault:tape.frames
  key=match.selectedIndex===1?frames.findIndex(f=>f.round===55):0
  seek.max=frames.length-1
  focusMoment()
 }
 function focusMoment(){
  stop()
  index=key
  const units=frames[index].units
  const select=units.find(u=>u.targets.some(t=>t.hit!==t.forks[0][1]))||
    units.find(u=>u.pos&&u.pos===u.goal)||units.find(u=>u.pos)||units[0]
  render(label(select))
 }
 function render(id=picker.value){
  const f=frames[index],units=f.units
  seek.value=index
  el('Time').textContent='Round '+f.round+' · Tick '+f.tick
  el('Prev').disabled=!index
  el('Next').disabled=index===frames.length-1
  const u=units.find(a=>label(a)===id)||units.find(a=>a.targets.length)||units[0]
  picker.replaceChildren(...units.map(a=>new Option((a.p?'Echo':'Iris')+' · '+label(a)+' · '+a.hp+' HP',label(a))))
  picker.value=label(u)
  const fork=cut.selectedIndex-1
  const rows=u.targets.map(t=>{
   const other=units.find(a=>a.p!==u.p&&a.i===t.id)
   const [score,hit,n,ally]=fork<0?[t.score,t.hit,t.n,t.ally]:t.forks[fork]
   return {other,score,hit,n,ally,t}
  }).sort((a,b)=>b.score-a.score||b.t.key-a.t.key)
  const chosen=rows.find(x=>x.hit),original=rows.find(x=>x.t.hit)
  paint(units,u,chosen?.other)
  el('Info').textContent=[u.gun+' damage','Sight '+u.sight,u.link?'Linked':'Offline',
   (fork===2?0:u.logic)+' Neurons',u.build?'Builder':'',u.goal&&u.pos===u.goal?'At destination':''].filter(Boolean).join(' · ')
  const report=el('Report')
  if(!chosen){
   const reason=u.work?'Building':u.back?'Returning':u.delay?'Waiting to move or fire':!u.gun?'Unarmed':u.fire?'No target in firing range':'Unable to fire'
   report.textContent=reason+'.'
   if(match.selectedIndex===1&&f.round>=55)report.textContent+=' At round 55, '+tape.orders+' units were parked. Compare the Assault fork to see the same armies given new orders.'
   if(match.selectedIndex===2)report.textContent+=' Starting at round 55, '+tape.orders+' assault orders restarted combat.'
   if(match.selectedIndex)report.textContent+=' Energy '+f.energy[u.p]+' · upkeep '+f.upkeep[u.p]+'.'
   return
  }
  const tied=rows.filter(x=>x.score===chosen.score)
  const why=tied.length===1?(rows.length===1?'only target':'highest score'):
   tied.filter(x=>x.t.key===chosen.t.key).length>1?'equal keys · first in order':'tie · higher key'
  report.innerHTML='<strong>'+label(u)+' → '+label(chosen.other)+'</strong> · '+why+
   (fork<0?'':chosen.other===original.other?' · same target':' · was '+label(original.other))+
   '<table><thead><tr><th>Target</th><th>HP</th><th>Dist</th><th>Ally</th><th>N1 · 2 · 3</th><th>Score</th></tr></thead><tbody>'+
   rows.map(({other,score,hit,n,ally,t})=>'<tr class="'+(hit?'hit':'')+'"><td>'+label(other)+'</td><td>'+other.hp+'</td><td>'+t.d+'</td><td>'+ally+'</td><td>'+n.join(' · ')+'</td><td>'+score+'</td></tr>').join('')+
   '</tbody></table><details><summary>How was this scored?</summary>Each row shows one legal target. Ally is incoming damage reserved by linked allies, as received by the circuit. Muting removes the input’s influence. Range still applies. The three activations are weighted and added to 769. Higher wins. Equal scores use a seeded position and HP key.<br>Weights '+tape.circuits[u.p].map(n=>n.output).join(' · ')+'<br>Keys '+rows.map(x=>label(x.other)+' '+x.t.key).join(' · ')+'</details>'
 }
 function paint(units,u,target){
  const xy=([x,y])=>[25+50*x,50*y],point=a=>xy(a.pos?tape.route[a.pos-1]:tape.sites[a.i])
  ctx.fillStyle='#091725';ctx.fillRect(0,0,850,500)
  ctx.beginPath()
  for(const p of tape.route)ctx.lineTo(...xy(p))
  ctx.lineJoin='round';ctx.lineWidth=34;ctx.strokeStyle='#203348';ctx.stroke()
  const circle=(x,y,r,fill,line)=>{
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill()
   ctx.lineWidth=3;ctx.strokeStyle=line;ctx.stroke()
  }
  const [x,y]=point(u)
  circle(x,y,u.sight*50,color(u)+'0d',color(u)+'90')
  const groups=new Map()
  points=units.map(a=>{
   const [x,y]=point(a),k=[x,y].join()
   if(!groups.has(k))groups.set(k,[])
   const group=groups.get(k)
   group.push(a)
   return {x,y,a,group}
  })
  for(const {x,y,a,group} of points){
   if(group[0]!==a)continue
   circle(x,y,17,color(a),'#081421')
   if(group.some(b=>b.p!==a.p)){
    ctx.beginPath();ctx.arc(x,y,17,-Math.PI/2,Math.PI/2);ctx.fillStyle=color(group.find(b=>b.p!==a.p));ctx.fill()
   }
   if(group.length>1){
    ctx.fillStyle='#081421';ctx.font='bold 21px system-ui';ctx.textAlign='center';ctx.fillText(group.length,x,y+7)
   }
  }
  circle(x,y,24,'transparent','#fff')
  if(target){
   const [tx,ty]=point(target)
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.lineWidth=5;ctx.strokeStyle=gold;ctx.stroke()
   circle(tx,ty,30,'transparent',gold)
  }
 }
 board.onclick=e=>{
  const b=board.getBoundingClientRect(),x=(e.clientX-b.left)*850/b.width,y=(e.clientY-b.top)*500/b.height
  const nearest=points.map(t=>({...t,d:Math.hypot(t.x-x,t.y-y)})).sort((a,b)=>a.d-b.d)[0]
  if(!nearest||nearest.d>40)return
  const g=nearest.group
  stop();render(label(g[(g.findIndex(a=>label(a)===picker.value)+1)%g.length]))
 }
 function move(n){index=Math.max(0,Math.min(frames.length-1,n));render();if(index===frames.length-1)stop()}
 el('Play').onclick=()=>{
  if(timer)return stop()
  if(index===frames.length-1)move(0)
  el('Play').textContent='Pause'
  timer=setInterval(()=>move(index+1),420)
 }
 el('Next').onclick=()=>{stop();move(index+1)}
 el('Prev').onclick=()=>{stop();move(index-1)}
 el('Jump').onclick=focusMoment
 seek.oninput=()=>{stop();move(+seek.value)}
 picker.onchange=cut.onchange=()=>{stop();render()}
 match.onchange=choose
 dialog.onclose=stop
 el('Close').onclick=()=>dialog.close()
 el('Open').onclick=()=>{
  dialog.showModal()
  if(loading||globalThis.duelRecording)return
  loading=true
  const script=document.createElement('script')
  script.src='duel-recording.js?v=1'
  script.onload=()=>{el('Load').hidden=true;el('Panel').hidden=false;choose()}
  script.onerror=()=>{loading=false;el('Load').textContent='Replay unavailable. Close and reopen to retry.'}
  document.head.append(script)
 }
}
duelObservatory()
