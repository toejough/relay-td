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
const predict=createCell(model,v=>{
 if(token==='step')beams=shots.filter(([,,j])=>v[j])
})
const archive=createReplay(model,predict)
let decide=createDefender(model)
const memoryKey='relay:profiles:v1'
const emptySlot=()=>({weights:blankProfile(model),orders:0})
let profiles={A:emptySlot(),B:emptySlot()},active='',runSeed,frozen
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
     checkProfile(model,saved.weights)
     if(!Number.isSafeInteger(saved.orders)||saved.orders<0)throw Error()
   }
   profiles={A:stored.profiles.A,B:stored.profiles.B}
   if(['A','B'].includes(stored.active))active=stored.active
 }
}catch{notifyMemory('Local memory unavailable or invalid. Starting fresh.')}
function renderMemory(){
 const key=$('slot').value,slot=profiles[key]
 $('memoryTitle').textContent='Local memory · '+(active?'Profile '+active:'Off')
 $('profileStats').textContent=slot?
   slot.orders+' human orders · Opponent weights '+slot.weights.slice(0,3).join(' / ')+
   ' (Armor, Menders, Phase) · '+slot.weights.slice(3).filter(Boolean).length+' active apprentice weights':
   'Fresh runs use the original model and save no new observations.'
 $('forkMemory').hidden=$('eraseMemory').hidden=!slot
 $('forkMemory').textContent='Fork '+key+' to '+(key==='A'?'B':'A')
 $('eraseMemory').textContent='Forget '+key
 $('pilotType').disabled= !active||auto
}
$('slot').value=active
$('slot').onchange=()=>{
 renderMemory()
 notifyMemory('Restart same seed to use this selection. Current run unchanged.')
}
$('rematch').onclick=()=>{
 if((s.wave||s.cash!==100)&&!confirm('Restart on the same seed? Current play and replays will be cleared.'))return
 active=$('slot').value
 notifyMemory('')
 saveProfiles()
 restart(runSeed)
}
$('forkMemory').onclick=()=>{
 const key=$('slot').value,target=key==='A'?'B':'A'
 if(target===active){notifyMemory('Switch away from the destination profile before replacing it.');return}
 if(profiles[target].orders&&!confirm('Replace profile '+target+' with a copy of '+key+'?'))return
 profiles[target]={orders:profiles[key].orders,weights:profiles[key].weights.slice()}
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
   restart(runSeed)
 }
 saveProfiles()
 renderMemory()
}
function selectPilot(){
 decide=createDefender(model,$('pilotType').value,frozen)
}
$('pilotType').onchange=selectPilot
let auto=false,nextOrder=0
function setAuto(value){
 if(auto!==value)archive.transfer(value?$('pilotType').value:'human')
 auto=value
 renderMemory()
 nextOrder=performance.now()+750
 $('auto').textContent=auto?'Take over':'Autoplay'
 $('auto').setAttribute('aria-pressed',String(auto))
 $('pilotStatus').textContent=auto?'Tap board to take over':''
}
$('auto').onclick=()=>setAuto(!auto)
const number=()=>s.millions*1e6+s.thousands*1e3+s.units
const displayedWave=()=>number()+(s.clock||s.lost?0:1)
const runnerCount=()=>s.runners+(s.runners===1?' runner':' runners')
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
const readout=Object.fromEntries(['cash','life','route','lost','clock','warn','event','signal','maxHP','count','bonusHP','runners','speedCost','gapCost'].map(k=>[k,address(k)]))
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let planning=null,movies=[],previewStart=null,previewTime=0,lastPaint=0
const decisions=[0,0,0]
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
const previewKey='relay:preview:v1'
let previewEnabled=true
try{previewEnabled=localStorage.getItem(previewKey)!=='off'}catch{}
function setRoadPreview(on){
 previewStart=on?performance.now():null
 previewTime=0
 $('previewRoad').setAttribute('aria-pressed',String(on))
 $('previewRoad').textContent='Preview '+(on?'on':'off')
}
$('previewRoad').onclick=()=>{
 previewEnabled=!previewEnabled
 try{localStorage.setItem(previewKey,previewEnabled?'on':'off')}catch{}
 setRoadPreview(previewEnabled)
 draw()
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
function drawArrival(){
 if(previewStart===null||s.clock||drag)return
 const k=(s.formation||2)-1,arrivals=movies[k]?.arrivals
 if(!arrivals?.length)return
 const period=arrivals.at(-1).tick+model.spacing[k]
 const time=(reducedMotion.matches?9:previewTime+6)%period
 c.save()
 for(const {tick,lane,event,shield} of arrivals){
   // Loop the recorded entrance stream. No predicted shots or casualties.
   const pos=((time-tick+period)%period)*(lane?2:1)
   if(pos>=12)continue
   const j=Math.floor(pos), [a,b]=trackPoint(j,lane),[u,v]=trackPoint(j+1,lane)
   const x=a+(u-a)*(pos-j),y=b+(v-b)*(pos-j)
   c.globalAlpha=Math.min(1,(12-pos)/2)
   const color=lane?coral:gold
   dot(x,y,14,'#102339')
   c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();c.arc(x,y,14,0,Math.PI*2);c.stroke()
   label(x,y,lane?'»':'›',color,19)
   enemyMark(x,y,event,shield)
 }
 c.restore()
}
const hpRange=v=>String(v.maxHP)+(v.bonusHP?'–'+(v.maxHP+1):'')
const totalHP=v=>v.maxHP*v.count+v.bonusHP
const pointsFor=v=>totalHP(v)+v.speedCost+v.gapCost
function formationStats(v,k){
 return v.count+' × '+hpRange(v)+' HP<br>'+model.spacing[k]+' ticks apart<br>'+(v.runners?v.runners+' at 2× speed':'All at 1× speed')
}
function showDirector(completed,count){
 if(completed&&s.formation)decisions[s.formation-1]++
 $('director').hidden=!archive.records.length||!!s.lost
 if($('director').hidden)return
 // Freeze the comparison at the planning boundary, before any orders.
 const previous=archive.records[0].start.state
 const read=key=>previous[model.keys.indexOf(key)]
 const lastWave=Object.fromEntries(Object.keys(readout).map(key=>[key,read(key)]))
 const k=s.formation-1,prior=(read('formation')||2)-1
 const gap=model.spacing[k],oldGap=model.spacing[prior]
 const direction=gap===oldGap?'Same spacing':gap<oldGap?'Closer together':'Farther apart'
 const change=(a,b)=>a===b?String(b):a+' → '+b
 $('directorName').textContent='Iris · '+model.formations[k]
 const stream=$('stream')
 stream.style.setProperty('--gap',(gap*3-4)+'px')
 stream.innerHTML=movies[k].arrivals.slice(0,6).map(a=>a.lane?'<i class="fast"></i>':'<i></i>').join('')
 $('portrait').open=false
 $('waveBudget').textContent='Wave budget · '+change(pointsFor(lastWave),pointsFor(s))+' pts'
 $('previewRoad').hidden=!!s.clock
 $('verdict').textContent=direction+' · '+change(oldGap,gap)+' ticks apart'
 $('rationale').textContent=change(read('count'),s.count)+' enemies · '+change(hpRange(lastWave),hpRange(s))+' HP each'+(s.seen1||s.runners?' · '+runnerCount():'')
 const start=movies[k].frames[0].state.life
 const losses=movies.map(m=>start-m.frames.at(-1).state.life)
 $('layoutTest').textContent='Test vs your last layout · '+(s.fallback?'No safe option. Widest gap.':
   losses.every(x=>!x)?'All 3 formations stopped':losses[k]===start?'Core falls without changes':
   losses[k]?losses[k]+' of '+s.count+' get through':'All '+s.count+' stopped')
 $('evidence').innerHTML=model.formations.map((name,i)=>{
   const v=movies[i].frames[0].state
   return '<div'+(i===k?' class="picked"':'')+'><b>'+(i===k?'◆ ':'')+name+'</b><br>'+formationStats(v,i)+
     '<hr>'+totalHP(v)+' HP total<br>'+v.speedCost+' speed pts<br>'+v.gapCost+' gap pts<hr><b>'+pointsFor(v)+' pts</b><br>'+losses[i]+(losses[i]===1?' life':' lives')+' lost</div>'
 }).join('')
 $('trialNote').textContent='Lives lost with no purchases · '+count+' trials including builds.'
 $('trackRecord').textContent='This run · '+model.formations.map((name,i)=>name+' '+decisions[i]).join(' · ')
 $('traitBars').innerHTML=active?['Armor','Menders','Phase'].map((name,i)=>
   '<span>'+name+'</span><meter min="0" max="6" value="'+frozen[i]+'"></meter><span>'+frozen[i]+'/6</span>').join(''):''
 $('memoryLink').textContent=active?'Profile '+active+' · Starting discovery biases. Your new purchases affect the next run.':'Local memory is off. Iris starts fresh each run.'
}

let trialCount=0
function send(t,byPilot=false,paint=false){
 if(planning)return
 if(!byPilot&&t!=='step'&&auto)setAuto(false)
 token=t
 const before=s
 s=predict(t)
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
 if(active&&!byPilot&&before&&s.cash<before.cash&&/^(Basic|Sniper|Splash|A|B)\d+$/.test(t)){
   const slot=profiles[active]
   slot.weights=learnProfile(model,slot.weights,t)
   slot.orders++
   saveProfiles()
   renderMemory()
 }
 const completed=archive.record(t,before,s,auto?$('pilotType').value:'human',s.formation?movies:null)
 if(t==='reset'){decisions.fill(0);movies=[];trialCount=0}
 if(completed)trialCount=predict.trials.length
 if(completed||t==='reset'||t==='launch')setRoadPreview(!!completed&&!s.lost&&previewEnabled)
 if(completed||t==='reset')$('rules').open=false
 if(completed||t==='launch'||t==='reset')showDirector(completed,trialCount)
 $('auto').disabled=!!s.lost
 if(s.lost&&auto)setAuto(false)
 if(completed&&auto){
   nextOrder=performance.now()+2200
   $('pilotStatus').textContent='Wave complete · Shopping soon'
 }
 const available=archive.records.length&&(!s.clock||s.lost)
 $('observe').disabled=!available
 $('observe').textContent=available?'▷ Observatory':'Observatory'
 $('observe').title=available?'Replay and compare wave '+number():'Finish a wave to replay'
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
let lastPanel
function matches(i){
 return towers[s['kind'+i]-1].range>=Number($('range').value)&&s['power'+i]>=Number($('damage').value)
}
function compare(){
 const built=pads.map((_,i)=>i).filter(i=>s['t'+i])
 $('compare').hidden=!built.length
 if(!built.length)$('compare').open=false
 for(const id of ['range','damage']){
   const el=$(id),old=Number(el.value)
   const values=[...new Set(built.map(i=>id==='range'?towers[s['kind'+i]-1].range:s['power'+i]))].sort((a,b)=>a-b)
   if(el.dataset.list!==values.join()){
     el.dataset.list=values.join()
     el.replaceChildren(new Option('Any','0'),...values.map(v=>new Option(v+'+',v)))
     el.value=values.includes(old)?old:0
   }
 }
 $('matches').textContent='Tower filters'+($('compare').open||$('range').value!=='0'||$('damage').value!=='0'?' · '+built.filter(matches).length+' of '+built.length:'')
}
$('compare').ontoggle=compare
$('range').onchange=$('damage').onchange=()=>{compare();draw()}
$('clear').onclick=()=>{$('range').value=$('damage').value=0;compare();draw()}
function refresh(){
 levels.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===s.mode)))
 $('levels').hidden=!!(s.wave||pads.some((_,i)=>s['t'+i]))
 $('tuning').hidden=$('levels').hidden
 $('moreTime').hidden=s.mode===3
 $('gentle').checked=!!s.gentleMode
 $('practiceWave').checked=!!s.slower
 $('sitePolicy').selectedIndex=s.assistance
 const cadence=s.slower&&s.mode!==3?'A discovery every '+(4-s.mode)+' waves':pace[s.mode]
 $('status').textContent=modes[s.mode]+' · '+cadence
 $('wave').textContent=displayedWave()
 $('waveLabel').textContent=!s.clock&&!s.lost?'NEXT WAVE':'WAVE'
 $('life').textContent=s.life
 $('cash').textContent=s.cash
 $('play').textContent=s.lost?'Play again':s.clock?paused?'Resume':'Pause':'Launch wave '+displayedWave()
 $('repair').hidden=!s.seen7||s.clock||s.lost||s.life===6
 $('repair').disabled=s.cash<120
 $('repair').textContent='+1 life · 120g'
 // A discovery date belongs in the log. A runner unlock can precede
 // the first formation that actually spends points on runners.
 const discovery=s.warn?s.intent:s.logWave%1000===displayedWave()%1000?s.notice:0
 const incoming=s.mode===3&&!s.clock&&s.wave&&s.limit&&!s.lost
 const origin=Array.from({length:16},(_,i)=>i).find(i=>s['log'+i]===s.event)
 const source=origin===undefined?'Active rule':'Wave '+s['when'+origin]+' rule'
 $('conditions').textContent=[
   s.event&&s.event!==discovery?source+' · '+ruleText(s.event)+' Active until replaced.':'',
   incoming?'During this wave · '+(s.intent===2?'Runners unlock · '+runnerCount()+' scheduled':ruleText(s.intent)):'',
   s.route?'Route · '+model.maps[s.route]:''
 ].filter(Boolean).join(' · ')
 $('conditions').hidden=!$('conditions').textContent
 const labels=[]
 if(discovery)labels.push((s.warn?(s.warn/4).toFixed(2)+'s · ':'New · ')+shortRule(discovery))
 if(s.event&&s.event!==discovery)labels.push(shortRule(s.event))
 if(incoming)labels.push('Soon · '+title(s.intent))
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
     const roster=s.runners?runnerCount()+' at double speed.':'No runners in this formation.'
     $('notice').innerHTML='<em>Wave '+displayedWave()+'</em> · <strong>'+label+'</strong>'+roster
   }else $('notice').innerHTML='<em>'+(s.warn?'In '+(s.warn/4).toFixed(2)+' s':'Wave '+s.logWave)+'</em> · <strong>'+(symbols[discovery]||'')+' '+name+'</strong>'+body+(discovery>=9&&!s.warn?' Active until replaced.':'')
 }
 $('journal').hidden=!s.known
 $('log').innerHTML=Array.from({length:16},(_,i)=>{
   const item=discoveries[s['log'+i]-1]
   return item?'<li>Wave '+s['when'+i]+' · <strong>'+item[0]+(s['log'+i]===2?' unlocked':'')+'</strong> — '+item[1]+'</li>':''
 }).join('')
 $('forecast').textContent=s.count+' enemies · '+hpRange(s)+' HP'+(s.seen1||s.runners?' · '+runnerCount():'')
 $('expiry').textContent=s.sealed?'Construction closed':s.limit?
   ['Permanent','Site numbers show waves left','Closes after this wave','Closes at launch'][s.mode]:''
 $('banner').hidden=!s.lost
 if(s.lost)$('banner').innerHTML='<b>Core offline</b>Reached wave '+number()+' · '+s.known+' discoveries'
 $('feedback').textContent=showMessage
 const signature=[focus,selected,s.cash,s.sealed,s.lost,s.seen0,s.seen2,s.seen3,s.seen5,s['t'+focus],s['branch'+focus],s['linked'+focus],s['sellable'+focus]].join('/')
 compare()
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
     const b=action('tools',marks[k]+' '+t.name+' · '+t.cost[0]+'g',t.damage+' dmg · '+t.range+' range · '+t.rate+' ticks',()=>{
       selected=k;placed=-1;showMessage='';refresh()
     },s.sealed)
     b.onpointerdown=e=>beginDrag(e,k)
     b.setAttribute('aria-pressed',String(selected===k))
   })
   detail.innerHTML=s.sealed?'':!s.wave&&!pads.some((_,i)=>s['t'+i])?'<p>Drag a tower onto +</p>':''
   return
 }
 const i=focus,k=s['kind'+i]-1,t=towers[k],price=s['price'+i],branch=s['branch'+i]
 const effects=['impact','fork','pierce','flak','mint'].flatMap((key,j)=>s[key+i]?
   [j===0?'Impact · +'+6*s[key+i]+' damage':branches[j].join(' · ')]:[])
 if(s['linked'+i])effects.push('Resonance +6')
 detail.innerHTML='<div class="row"><strong>'+marks[k]+' '+t.name+' · Tier '+s['t'+i]+'</strong><button id="back">Done</button></div>'+
   '<p>'+s['power'+i]+' damage'+(s['flak'+i]?' ('+s['fastPower'+i]+' vs runners)':'')+' · Range '+t.range+' · Fires every '+t.rate+' ticks</p><div id="readout"></div>'+
   (effects.length?'<p>'+effects.join(' · ')+'</p>':'')
 $('back').onclick=()=>{focus=-1;refresh()}
 if(s.seen0&&price){
   const reason=['','','Groups in range · '+s['crowd'+i],'Overkill hits · '+s['over'+i],'Runner hits · '+s['fast'+i],'Combat experience'][branch]
   if(reason)detail.insertAdjacentHTML('beforeend','<details><summary>Why this upgrade?</summary>'+reason+'</details>')
   for(const j of [1,branch].filter(Boolean)){
     const [name,text]=branches[j-1]
     action('actions',name+' · '+price+'g',text,()=>send((j===1?'A':'B')+i),!s.ready||s.cash<price)
   }
 }
 if(s['sellable'+i])action('actions','Sell · +'+s['refund'+i]+'g','Remove this tower',()=>send('sell'+i))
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
  if(!drag){
    const glow=c.createRadialGradient(x,y,0,x,y,radius)
    glow.addColorStop(0,ink+'05');glow.addColorStop(1,ink+'20')
    c.beginPath();c.arc(x,y,radius,0,2*Math.PI)
    c.fillStyle=glow;c.fill()
    c.lineWidth=1.6;c.strokeStyle=ink+'af';c.stroke()
  }
  // Each road cell extends halfway to its neighbors, including at bends.
  c.beginPath()
  for(const pos of model.coverage[s.route][i][k]){
    const [u,v]=at(path[pos])
    const [a,b]=at(path[pos-1]||path[pos])
    const [d,e]=at(path[pos+1]||path[pos])
    c.moveTo((a+u)/2,(b+v)/2);c.lineTo(u,v);c.lineTo((u+d)/2,(v+e)/2)
  }
  c.lineCap='butt';c.lineWidth=52;c.strokeStyle=ink+'40';c.stroke()
  c.lineWidth=3;c.strokeStyle=ink+'cc';c.stroke()
  c.restore()
}
function draw(){
  const bg=c.createRadialGradient(425,275,0,425,275,530)
  bg.addColorStop(0,'#193145');bg.addColorStop(1,'#101b2c')
  c.fillStyle=bg;c.fillRect(0,0,850,550)
  for(let x=0;x<850;x+=25)for(let y=0;y<550;y+=25)dot(x,y,1,'#2b4056')
  c.lineCap=c.lineJoin='round'
  c.beginPath();c.moveTo(-20,125)
  path.forEach(p=>c.lineTo(...at(p)))
  for(const [width,color] of [[60,'#354c62'],[57,'#0d1827'],[2,'#40546a']]){
    c.lineWidth=width;c.strokeStyle=color
    if(width===2)c.setLineDash([4,10])
    c.stroke()
  }
  c.setLineDash([])
  label(48,90,'IN',coral)
  label(775,462,'CORE',mint)
  dot(775,425,23,'#1f726d');label(775,425,'◈',mint,34)
  for(let i=2;i<path.length-1;i+=6){
    const dx=path[i+1][0]-path[i][0]
    if(dx)label(...at(path[i]),dx<0?'‹':'›','#8096ad',24)
  }
  const inspected=drag?preview():focus>=0?focus:hover>=0?hover:placed
  if(inspected>=0&&(s['kind'+inspected]||s['buy'+inspected]))drawRange(inspected)
  pads.forEach((p,i)=>{
    const [x,y]=at(p),tier=s['t'+i],k=(s['kind'+i]||(drag?.type??selected)+1)-1
    if(!tier&&!s['buy'+i]){
      dot(x,y,12,'#28384a');label(x,y,'×','#879db2',16);return
    }
    if(!tier&&s.limit){
      c.beginPath();c.arc(x,y,22,-Math.PI/2,Math.PI*(2*s['open'+i]/3-.5))
      c.lineWidth=2;c.strokeStyle=gold;c.stroke()
      label(x+22,y-13,s['open'+i],gold,12)
    }
    if(tier&&!matches(i))c.globalAlpha=.28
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
  drawArrival()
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
   label(x,y,hp,'#091320',hp>=1000?10:hp>=100?12:15)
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
 ghost.style.width=ghost.style.height=size+'px'
 ghost.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
 ghost.style.color=valid?inks[type]:coral
 ghost.style.opacity=valid?'1':'.55'
 ghost.hidden=false
 return valid?hover:-1
}
function track(e){
 if(drag){
   drag.x=e.clientX
   drag.y=e.clientY
   if(Math.hypot(drag.x-drag.x0,drag.y-drag.y0)>6)drag.moved=true
 }
 hover=pick(e)
 canvas.style.cursor=drag?'grabbing':hover<0?'default':'pointer'
 draw()
}
function beginDrag(e,card){
 if(drag||!e.isPrimary||e.button!==0||s.lost)return
 if(auto)setAuto(false)
 canvas.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,start:pick(e),type:card??selected,card,x0:e.clientX,y0:e.clientY}
 ghost.firstChild.textContent=marks[drag.type]
 track(e)
}
canvas.onpointerdown=e=>beginDrag(e)
canvas.onpointermove=e=>{
 if(drag?drag.id===e.pointerId:e.isPrimary&&e.pointerType!=='touch')track(e)
}
canvas.onpointerleave=()=>{if(!drag){hover=-1;draw()}}
function clearDrag(){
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
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(drag?.id===e.pointerId)cancelDrag()
}
window.addEventListener('blur',cancelDrag)
canvas.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const i=pick(e),{start,type,card,moved}=drag
 clearDrag()
 if(card!==undefined){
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
 else if(towers[selected].cost[0]>s.cash)showMessage='Need '+towers[selected].cost[0]+' gold.'
 else return send(towers[selected].name+i)
 refresh()
}
function restart(seed){
 runSeed=typeof seed==='string'?seed:model.seeds[crypto.getRandomValues(new Uint8Array(1))[0]%model.seeds.length]
 frozen=active?profiles[active].weights.slice():blankProfile(model)
 predict.loadProfile(frozen)
 if(!active)$('pilotType').value='responsive'
 selectPilot()
 $('slot').value=active
 setAuto(false)
 cancelDrag()
 const mode=s?.mode??1, prior=s
 paused=false;selected=0;focus=hover=-1
 send('reset');send(modes[mode]);send(runSeed)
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
 if(planning){
   const result=planning.it.next()
   if(result.done){
     const {before}=planning
     planning=null
     s=result.value
     document.querySelector('main').inert=false
     finishInput('step',before,false)
   }
   requestAnimationFrame(frame)
   return
 }
 if(previewStart!==null&&!reducedMotion.matches&&!document.hidden&&now-lastPaint>32){
   lastPaint=now
   previewTime=(now-previewStart)/160
   if(!drag)draw()
 }
 if(auto&&!drag&&!paused&&!s.clock&&!s.lost&&!document.hidden&&!$('lab').open&&now>=nextOrder){
   const action=decide(s)
   if(action){
     const caption=describeOrder(action,s)
     last=now
     send(action,true)
     nextOrder=now+850
     $('pilotStatus').textContent=action==='launch'?'Neural defender · Watching the wave':
       'Neural defender · '+caption
   }else setAuto(false)
 }
 if(!paused&&s.clock&&!s.lost&&!document.hidden){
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
function describeOrder(action,state){
   const m=/^(Basic|Sniper|Splash|A|B|sell)(\d+)$/.exec(action)
   if(!m)return ({step:'Tick',launch:'Launch',repair:'Repair'})[action]||action
   const i=Number(m[2])
   const name=m[1]==='A'?branches[0][0]:m[1]==='B'?branches[state['branch'+i]-1]?.[0]||'Branch':m[1]
   return name+' · '+cellName(i)
 }
function setupObservatory(){
 const lab=$('lab'),timeline=$('timeline'),policy=$('policy'),replacement=$('replacement')
 let tape,films,human,other,interval,difference
 function options(state){
   const list=[]
   pads.forEach((_,i)=>{
     if(state['buy'+i])towers.forEach((t,k)=>{
       if((!k||state['seen'+(k+1)])&&state.cash>=t.cost[0])list.push(t.name+i)
     })
     if(state.ready&&state.seen0&&state['price'+i]&&state.cash>=state['price'+i]){
       list.push('A'+i)
       if(state['branch'+i])list.push('B'+i)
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
     v.life+' lives · '+v.cash+'g<br>'+spent+'g spent<br>'+caption
 }
 function show(){
   const i=Number(timeline.value)
   board('actual','Recorded',human,i)
   board('alternate',labels[policy.value]||'Your fork',other,i)
   const frame=human[i]||other[i]
   $('position').textContent='Tick '+frame.tick+' · '+i+'/'+timeline.max
 }
 const labels={...Object.fromEntries(model.formations.map((name,k)=>['trial'+k,name])),apprentice:'Apprentice',shadow:'Shadow',responsive:'Responsive',steady:'Steady'}
 function compareReplay(){
   stop()
   const shadow=!!labels[policy.value]
   const edit=shadow?policy.value:{index:Number(policy.value),action:replacement.value}
   const trial=policy.value.startsWith('trial')?Number(policy.value.slice(5)):-1
   if(trial>=0){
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
   if(trial>=0&&trial+1!==(recorded[0].state.formation||2))difference=1
   $('diverge').disabled=difference<0
   $('assumption').textContent=trial>=0?
     'Your recorded wave vs '+model.formations[trial]+' with your starting towers and no new purchases.':
     policy.value==='apprentice'?
     'Uses this run’s starting preferences for sites, towers and upgrades. Compare with Steady for the same policy without memory.':
     policy.value==='responsive'?
     'Autoplay policy · Adjusts priorities using visible wave conditions and available upgrades.':
     policy.value==='steady'?'Same moves, fixed priorities. Neural defenders shop before launch only.':shadow?
     'Shadow repeats your last pre-wave tower type once at the nearest open site, then waits. Without history or gold it holds the board.':
     'Only this order changes. Later orders are retried at the same tick and may become invalid.'
   timeline.max=Math.max(human.length,other.length)-1
   timeline.value=timeline.max
   const a=human.at(-1),b=other.at(-1),delta=a.state.life-b.state.life
   $('result').textContent='Final · '+(difference<0?'Identical orders. ':delta===0?'Same lives remaining. ':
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
     'Iris tested these before you shopped. ':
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
       '<small>'+formationStats(frames[0].state,k)+'<br>'+pointsFor(frames[0].state)+' pts · '+frames.at(-1).state.life+' lives left</small><em>'+(chosen?'◆ Iris chose':!v.formation&&k===1?'◆ Scheduled':'▷ Watch')+'</em>'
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
   const note=v.fallback?'No candidate passed the safety check. Spaced was the fallback.':
     'Selected '+model.formations[v.formation-1]+' before shopping. Higher ratings favor viable responses and the chosen pressure.'
   $('trialBody').innerHTML='<p>'+note+'</p>'+table(head,matrix)+
     '<p>Hold shows lives left without spending. Paths counts surviving purchase options, counting competing sites once. Zero rating means rejected.</p>'+
     (rows.length?table(['Purchase',...model.formations],rows)+'<p>Lives left after one purchase. * Alternative site withheld on the committed board. These samples do not guarantee survival.</p>':
     '<p>No sampled purchase was affordable and available.</p>')
 }
 let recorded
 function loadWave(){
   stop()
   tape=archive.records[Number($('historyWave').value)]
   recorded=archive.replay(tape)
   const first=recorded[0].state
   $('labInfo').textContent=modes[first.mode]+' · '+pointsFor(first)+' pts · '+first.count+' enemies · '+hpRange(first)+' HP · Start '+first.life+' lives / '+first.cash+'g'
   policy.replaceChildren(new Option('Continuation shadow','shadow'),
     new Option('Neural · Responsive','responsive'),new Option('Neural · Steady','steady'))
   if(active)policy.add(new Option('Neural · Apprentice','apprentice'))
   showFutures(first)
   inspectDirector(first)
   $('choices').replaceChildren()
   if(active){
     const trained=createDefender(model,'apprentice',tape.start.memory)
     const fresh=createDefender(model,'steady')
     let count=0,hits=0,control=0,owner
     tape.inputs.forEach((token,i)=>{
       for(const transfer of tape.transfers)if(transfer.at===i)owner=transfer.controller
       const v=recorded[i].state
       if(owner!=='human'||v.clock||!options(v).includes(token))return
       count++
       if(trained(v)===token)hits++
       if(fresh(v)===token)control++
     })
     const summary=document.createElement('p')
     summary.textContent=count?'Exact planning purchases predicted · Apprentice '+hits+'/'+count+' · Fresh '+control+'/'+count:'No human planning purchases to score.'
     $('choices').append(summary)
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
     p.textContent=label+' · '+v.cash+'g available · '+pads.filter((_,j)=>v['buy'+j]).length+
       ' open sites · '+(affordable.join(', ')||'No affordable build')+' · '+list.filter(a=>/^[AB]\d/.test(a)).length+' upgrade choices'
     $('choices').append(p)
   })
   selectOrder()
   $('labBody').hidden=false
 }
 $('observe').onclick=()=>{
   if(auto)setAuto(false)
   const history=$('historyWave')
   history.replaceChildren()
   archive.records.forEach((r,i)=>{
     const v=r.start.state
     const read=k=>v[model.keys.indexOf(k)]
     history.add(new Option('Wave '+(1+read('millions')*1e6+read('thousands')*1e3+read('units'))+(r.futures?' · Iris trials':''),i))
   })
   lab.showModal()
   loadWave()
   lab.scrollTop=0
 }
 $('historyWave').onchange=loadWave
 policy.onchange=selectOrder
 replacement.onchange=compareReplay
 $('closeLab').onclick=()=>lab.close()
 lab.onclose=()=>{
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
