const $=id=>document.getElementById(id)
const names={armor:'Armor',drive:'Movement',gun:'Weapon',vision:'Sight',radio:'Radio',memory:'Memory',logic:'Neurons',production:'Production',mining:'Mining',construction:'Construction'}
const cost=k=>duel.prices[parts.indexOf(k)],limit=k=>duel.limits[parts.indexOf(k)]
const abilities={
 armor:n=>6+n*4+' HP',drive:n=>['Stationary tower','Move every other tick','Move every tick'][n],
 gun:n=>n?n+' damage per hit · range '+duel.range.fire:'No weapon',
 vision:n=>'See '+(duel.range.sight+n)+' spaces',radio:n=>'Reach '+(duel.range.radio+n)+' spaces by radio',
 memory:n=>n?'Keep one offline report for '+64*n+' steps':'Live observations only',
 logic:n=>['First eligible target','Favor enemies below half HP','Use linked allies’ planned damage'][n],
 production:n=>n?'Launch units while linked':'Cannot launch units',
 mining:n=>n?'Linked miners earn '+duel.yieldPerMine+' energy per deposit per round':'Cannot mine',
 construction:n=>n?'Build at a site when mobile':'Cannot construct towers'
}
const tabs=[['Tree','Follow prerequisites'],['Blueprints','Pick a package'],['Workbench','Tune each part'],['Goals','Start with a problem'],['Research','Discover, then fit']]
const kits=[
 ['Courier','Carry a sighting home after losing radio contact.',{memory:1}],
 ['Surveyor','Spot distant towers and carry a report back.',{vision:1,memory:1}],
 ['Fire control','Share targeting help across the radio network.',{radio:1,logic:2}],
 ['Prospector','Reach deposits faster and extract energy while linked.',{drive:2,mining:1}],
 ['Forward base','Construct nearby towers and launch units while linked.',{drive:1,construction:1,production:1}],
 ['Heavy guard','Survive longer and hit harder.',{armor:4,gun:4}]
]
const goals=[
 ['I lose contact with scouts',[[0,'Bring back a report','Memory stores a sighting until the scout reconnects.',{memory:1}],[1,'Extend the link','A longer radio link can keep the scout connected.',{radio:1}],[2,'Return sooner','Cross one road space every tick. Speed alone cannot preserve a report.',{drive:2}]]],
 ['Too many shots hit one enemy',[[0,'Coordinate fire','Check allied shots before targeting while linked.',{logic:2}],[1,'Share the calculation','Give linked allies access to shot coordination.',{logic:2,radio:1}]]],
 ['My front line collapses',[[0,'Absorb more hits','Raise maximum health to 22.',{armor:4}],[1,'Hit harder','Deal four damage per shot.',{gun:4}],[2,'Send reinforcements','Launch units from this body when connected.',{production:1}]]],
 ['I need more energy',[[0,'Work a deposit','Stay linked within one space of a deposit.',{mining:1}],[1,'Reach farther','Add radio reach and a mining tool.',{mining:1,radio:1}]]]
]
const button=(act,content,attr='')=>'<button type="button" data-act="'+act+'" '+attr+'>'+content+'</button>'
const selected=b=>'aria-pressed="'+!!b+'"'
const startKnown=()=>new Set(levels.filter(l=>base['draft'+l.slice(0,-1)]>=Number(l.at(-1))))
const newView=()=>({snap:opening,known:startKnown(),undo:[],need:null,title:'',goal:0,stage:'learn',message:''})
const views=tabs.map(newView)
let mode=0,v=views[0],d
const count=k=>d['draft'+k]
const known=()=>mode===4?v.known:null
const ask=need=>quote(d,need,known())
const levelName=(k,n)=>names[k]+(limit(k)>1?' '+n:'')
function describe(need){
 return Object.entries(need).map(([k,n])=>levelName(k,n)).join(' + ')
}
function price(need){
 const q=ask(need)
 return q.locked?'Learn first':!q.cost?'Equipped':q.cost+' pts'+(q.short?' · need '+q.short+' more':'')
}
function mark(title){return selected(v.title===title&&v.need)}
function history(){
 v.undo.push({snap:v.snap,known:new Set(v.known)})
}
function pick(need,title){
 v.need=need;v.title=title;v.message=''
}
function release(k){
 if(!d['minus'+k])return
 history();engine.restore(v.snap);engine('less'+k);v.snap=engine.snapshot()
 v.message='Removed one '+names[k]+' level · '+cost(k)+' pts returned.'
}
function linkPath(research){
 const q=ask({})
 const chip=(k,n)=>button((research?'study:':'part:')+k+n,levelName(k,n)+'<small>'+
   (research?v.known.has(k+n)?'Learned':'Learn':count(k)>=n?'Fitted':cost(k)+' pts')+'</small>',
   n===2&&!(research?q.readylogic2:count(k))?'disabled':'')
 const done=research?q.learned:q.sharing
 return '<div class="linkpath"><div>'+chip('radio',1)+chip('logic',2)+'</div><span>→</span><section><b>Shared targeting</b><small>'+(done?research?'Learned. Fit both parts on one unit.':'Ready when linked.':'Requires both parts.')+' A linked processor helps allies avoid redundant shots.</small></section></div>'
}
function tree(research){
 const q=ask({})
 const order=['memory','vision','radio','logic','drive','gun','armor','construction','mining','production']
 return linkPath(research)+'<div class="tree">'+order.map(k=>{
  let nodes=''
  for(let n=1;n<=limit(k);n++){
   const id=k+n,owned=research?v.known.has(id):count(k)>=n
   const ready=research?q['ready'+id]:count(k)>=n-1
   const title=levelName(k,n)
   nodes+=(n>1?'<span class="edge">→</span>':'')+button((research?'study:':'part:')+id,
    '<b>'+ (owned?'✓ ':'')+(limit(k)>1?'L'+n:'On')+'</b><small>'+(owned?research?'Learned':'Fitted':ready?research?'Learn':cost(k)+' pts':'Locked')+'</small>',
    'aria-label="'+title+'" '+mark(title)+(ready?'':' disabled'))
  }
  return '<div class="branch"><div><b>'+names[k]+'</b><small>'+abilities[k](Math.min(limit(k),count(k)+1))+'</small></div><div class="nodes">'+nodes+'</div></div>'
 }).join('')+'</div>'
}
function workbench(){
 return '<div class="workbench">'+['memory','vision','radio','logic','drive','gun','armor','production','mining','construction'].map(k=>{
  const n=count(k),max=limit(k),unlocked=mode!==4||v.known.has(k+(n+1))
  return '<div class="part"><div><b>'+names[k]+'</b> <em>'+cost(k)+' pts '+(max===1?'once':'/ level')+'</em><small>'+abilities[k](n)+'</small></div><div class="stepper">'+
    button('remove:'+k,'−','aria-label="Remove '+names[k]+'" '+(!n?'disabled':''))+
    '<b>'+n+' / '+max+'</b>'+button('part:'+k+(n+1),n===max?'✓':unlocked?'+':'Learn','aria-label="Add '+names[k]+'" '+(n===max?'disabled':''))+'</div></div>'
 }).join('')+'</div>'
}
function studio(){
 const heading=(t,n)=>'<h2>'+t+'</h2><p>'+n+'</p>'
 if(mode===0)return heading('Choose the next level','Each row is a path. Fit levels in order. Paths can combine, as in this example.')+tree(false)
 if(mode===1)return heading('Choose a blueprint','Each package adds only the missing parts. You choose what to take off.')+
  '<div class="cards">'+kits.map(([title,note,need],i)=>button('kit:'+i,'<em>0'+(i+1)+'</em><h3>'+title+'</h3><p>'+note+'</p><b>'+describe(need)+'</b><small>'+price(need)+'</small>',mark(title))).join('')+'</div>'
 if(mode===2)return heading('Tune the loadout','Use + to preview an addition. Minus removes one level and refunds its points. The second number is the current cap.')+workbench()
 if(mode===3)return heading('What needs to improve?','Choose a problem, then compare ways to solve it.')+
  '<div class="goals">'+goals.map(([title],i)=>button('goal:'+i,title,selected(v.goal===i))).join('')+'</div>'+
  '<div class="solutions">'+goals[v.goal][1].map(([i,title,note,need])=>button('solve:'+i,'<h3>'+title+'</h3><p>'+note+'</p><b>'+describe(need)+'</b> · '+price(need),mark(title))).join('')+'</div>'
 const learn=v.stage==='learn'
 return '<div class="stages">'+button('learn','1 · Discover',selected(learn))+button('equip','2 · Fit unit',selected(!learn))+'</div>'+
 (learn?heading('Learn a capability','Practice research is free. Each level unlocks the next. Learning never changes your equipment. Switch to Fit unit to spend points.')+tree(true):
 heading('Fit learned parts','Remove a part and you still know how to fit it again. Choose Learn to return to research.')+workbench())
}
function preview(){
 if(!v.need)return '<div class="empty">Choose an upgrade to preview its effects and cost.</div>'
 const q=ask(v.need)
 const changes=parts.filter(k=>q['add'+k]).map(k=>'<div class="delta"><b>'+names[k]+' '+count(k)+' → '+v.need[k]+'</b><small>'+abilities[k](v.need[k])+'</small></div>').join('')
 return '<div class="preview"><div class="row"><h3>'+v.title+'</h3>'+button('cancel','×','aria-label="Close preview"')+'</div>'+changes+
 (q.locked?'<strong>Discover the missing level first.</strong>'+button('learn','Go to research'):q.cost?'<div class="row"><b>Cost '+q.cost+' pts</b><b>'+(q.short?'Short '+pts(q.short):pts(d.free-q.cost)+' left')+'</b></div>'+
 (q.short?'<p>Remove equipment below to free '+pts(q.short)+'. Nothing is removed automatically.</p>':button('fit','Fit for '+q.cost+' pts','class="primary"')):'Already equipped.')+'</div>'
}
const pts=n=>n+(n===1?' pt':' pts')
function render(){
 v=views[mode];d=engine.restore(v.snap)
 $('tabs').innerHTML=tabs.map(([t,n],i)=>button('tab:'+i,'<em>'+String.fromCharCode(65+i)+'</em><span>'+t+'<small>'+n+'</small></span>',selected(i===mode))).join('')
 $('status').innerHTML='<div><b>'+(d.mobileDesign?'● Mobile':'■ Tower')+'</b><small>'+d.draftHP+' HP · '+d.draftgun+' damage · '+duel.range.fire+' range</small></div><div class="meter"><div class="row"><b>'+pts(d.free)+' free</b><span>'+(duel.budget-d.free)+' / '+duel.budget+' fitted</span></div><progress value="'+(duel.budget-d.free)+'" max="'+duel.budget+'"></progress></div><div><b>'+duel.costs.attack+' ⚡ per body</b><small>'+(d.mobileDesign?duel.maintenance:0)+' ⚡ upkeep / round</small></div>'
 $('studio').innerHTML=studio()
 $('bench').innerHTML='<div class="row"><h2>Your draft</h2>'+button('undo','↶ Undo',v.undo.length?'':'disabled')+'</div><small>Points buy parts for this design. Energy pays to deploy it.</small>'+
 (v.message?'<div role="status">'+v.message+'</div>':'')+preview()+
 '<div class="row"><b>Fitted equipment</b><small>Refund per level</small></div>'+
 parts.filter(k=>count(k)).map(k=>'<div class="fitted"><span><b>'+levelName(k,count(k))+'</b><small>'+abilities[k](count(k))+'</small><small>After removal · '+abilities[k](count(k)-1)+'</small></span>'+button('remove:'+k,'Remove 1<br>+'+cost(k)+' pts','aria-label="Remove one '+names[k]+' level for '+cost(k)+' points"')+'</div>').join('')+
 '<div class="row bottom">'+button('memory','▶ See Memory in action')+button('ideas','Weapon ideas')+'</div>'
}
let trips,timer
function stop(){clearInterval(timer);timer=null;$('play').textContent='Play trip'}
function showTrip(){
 const t=+$('step').value
 $('runs').innerHTML=trips.map((trip,i)=>{
  const x=trip[t]
  return '<section><div class="row"><b>'+(i?'With Memory':'Without Memory')+'</b><span>'+(x.linked?'Linked':'Offline')+'</span></div>'+
   '<svg viewBox="0 0 440 94"><path d="M32 44H405" stroke="#446068" stroke-width="4" stroke-dasharray="5 5"/><circle cx="32" cy="44" r="57" fill="#69edcd16" stroke="#69edcd66" stroke-dasharray="4 3"/><rect x="20" y="32" width="24" height="24" fill="#65e3c3"/><rect x="392" y="32" width="24" height="24" fill="#ff947f"/><g transform="translate('+(36+33*x.pos)+' 44)"><circle r="13" fill="#65e3c3" stroke="#092730" stroke-width="4"/>'+(x.cargo?'<path d="M-9 -26H9V-14H-9Z" fill="#ffda7e"/>':'')+'</g><text x="12" y="85">Team</text><text x="428" y="85" text-anchor="end">Rival · 14 HP</text></svg>'+
   '<div class="row"><span>'+(x.cargo?'Carrying report':x.report?'Delivered':'No stored report')+'</span><b>Team knows '+(x.report?x.report+' HP':'—')+'</b></div></section>'
 }).join('')
 const x=trips[1][t]
 $('phase').textContent=x.report?'Reconnected':x.visible?'Tower spotted':'Returning'
 $('explanation').textContent=x.report?'Only the scout with Memory relayed the sighting. The report describes what it saw earlier.':x.visible?'Both scouts can see the tower, but neither can reach the team. The gold packet marks a stored report.':'The tower is out of sight. Only the scout with Memory still has a report to deliver.'
}
$('step').oninput=()=>{stop();showTrip()}
$('play').onclick=()=>{
 if(timer)return stop()
 if(+$('step').value===8)$('step').value=0
 showTrip();$('play').textContent='Pause'
 timer=setInterval(()=>{$('step').stepUp();showTrip();if(+$('step').value===8)stop()},520)
}
$('lesson').onclose=stop
$('close').onclick=()=>$('lesson').close()
$('reset').onclick=()=>{$('restart').returnValue='';$('restart').showModal()}
$('restart').onclose=()=>{if($('restart').returnValue==='reset'){views[mode]=newView();render()}}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b)return
 const [a,id]=b.dataset.act.split(':')
 let jump=false
 if(a==='tab'){mode=+id}
 if(a==='cancel'){v.need=null;v.title='';v.message=''}
 if(a==='goal'){v.goal=+id;v.need=null;v.title='';v.message=''}
 if(a==='kit'||a==='solve'){
  const [title,need]=a==='kit'?[kits[id][0],kits[id][2]]:[goals[v.goal][1][id][1],goals[v.goal][1][id][3]]
  pick(need,title);jump=true
 }
 if(a==='part'||a==='study'){
  const k=id.slice(0,-1),n=Number(id.at(-1))
  if(a==='study'&&!v.known.has(id)&&ask({})['ready'+id]){
   history();v.known.add(id);v.message='Learned '+levelName(k,n)+'. Your equipment is unchanged.'
   v.need=null;v.title=''
  }else if(a==='part'&&mode===4&&!v.known.has(id)){
   v.stage='learn';v.message='Discover '+levelName(k,n)+' first.';v.need=null;v.title=''
  }else{
   pick({[k]:n},levelName(k,n));jump=true
   if(a==='study')v.stage='equip'
  }
 }
 if(a==='learn'||a==='equip'){v.stage=a;v.need=null;v.title='';v.message=''}
 if(a==='remove')release(id)
 if(a==='fit'&&v.need&&ask(v.need).canFit){
  history();v.snap=fit(v.snap,v.need,known());v.message='Fitted '+v.title+'.';v.need=null;v.title=''
 }
 if(a==='undo'&&v.undo.length){
  Object.assign(v,v.undo.pop());v.need=null;v.title='';v.message='Last change undone.'
 }
 if(a==='memory'){
  trips??=[scoutTrip(0),scoutTrip(1)]
  $('step').value=0;showTrip();$('lesson').showModal();return
 }
 if(a==='ideas'){$('ideas').showModal();return}
 render()
 if(matchMedia('(max-width:780px)').matches){
  if(jump||a==='remove'||a==='fit')$('bench').scrollIntoView({block:'start'})
  else if(a==='equip'||a==='learn'||a==='cancel'||a==='part')$('studio').scrollIntoView({block:'start'})
 }
})
render()
$('sketches').innerHTML=[
 ['Range','Reach a more distant target.','M16 32H140'],
 ['Fork','Split one shot into two branches.','M16 32H64L103 10M64 32L103 54'],
 ['Chain','Jump from one target to the next.','M16 32H62L103 10 103 54'],
 ['Area','Affect nearby targets together.','M16 32H95'],
 ['Cooldown','Change the delay before firing again.','M16 32H42M60 32H86M104 32H130']
].map(([name,note,path],i)=>'<div class="sketch"><svg viewBox="0 0 160 64">'+(i===3?'<circle cx="95" cy="32" r="30" fill="#ffa57533"/>':'')+'<path d="'+path+'" stroke="#7df8db" stroke-width="3" fill="none"/><circle cx="16" cy="32" r="7" fill="#7df8db"/>'+([[[140,32]],[[103,10],[103,54]],[[62,32],[103,10],[103,54]],[[90,30],[104,15],[105,49]],[]][i]).map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="#ff9880"/>').join('')+'</svg><div><b>'+name+'</b><small>'+note+'</small></div></div>').join('')
