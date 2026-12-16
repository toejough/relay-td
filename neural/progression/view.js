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
const predict=createCell(model,v=>{if(token==='step')beams=shots.filter(([,,j])=>v[j])})
const number=()=>s.millions*1e6+s.thousands*1e3+s.units
const title=i=>discoveries[i-1]?.[0]
function action(parent,name,text,handler,disabled=false){
 const button=document.createElement('button')
 button.innerHTML=name+(text?'<span>'+text+'</span>':'')
 button.onclick=handler;button.disabled=!!disabled
 $(parent).append(button)
 return button
}
const levels=modes.map(m=>action('levels',m,'',()=>send(m)))
$('stats').textContent=rows.length.toLocaleString()+' neurons · local simulation'
function send(t){
 token=t
 const before=s
 s=predict(t)
 if(s.pending)s=predict('deal')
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
 $('matches').textContent='Compare towers · '+built.filter(matches).length+' of '+built.length
}
$('range').onchange=$('damage').onchange=()=>{compare();draw()}
$('clear').onclick=()=>{$('range').value=$('damage').value=0;compare();draw()}
function refresh(){
 levels.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===s.mode)))
 $('levels').hidden=!!(s.wave||pads.some((_,i)=>s['t'+i]))
 $('status').textContent=modes[s.mode]+' · '+pace[s.mode]
 $('wave').textContent=number()||1
 $('life').textContent=s.life
 $('cash').textContent=s.cash
 $('play').textContent=s.lost?'Play again':s.clock?paused?'Resume':'Pause':'Launch wave '+(number()+1)
 $('repair').hidden=!s.seen7||s.clock||s.lost||s.life===6
 $('repair').disabled=s.cash<120
 $('repair').textContent='+1 life · 120g'
 const discovery=s.warn?s.intent:s.notice
 const incoming=s.mode===3&&!s.clock&&s.wave&&s.limit&&!s.lost
 $('conditions').textContent=[
   s.event&&s.event!==discovery?title(s.event)+' active':'',
   incoming?'During this wave · '+title(s.intent)+' — '+discoveries[s.intent-1][1]:'',
   s.route?'Route · '+model.maps[s.route]:''
 ].filter(Boolean).join(' · ')
 $('conditions').hidden=!$('conditions').textContent
 $('notice').hidden=!discovery
 $('notice').classList.toggle('alert',!!s.warn)
 if(discovery){
   const [name,body]=discoveries[discovery-1]
   $('notice').innerHTML='<em>'+(s.warn?'In '+(s.warn/4).toFixed(2)+' s':'Wave '+s.logWave)+'</em> · <strong>'+name+'</strong>'+body
 }
 $('journal').hidden=!s.known
 $('log').innerHTML=Array.from({length:16},(_,i)=>{
   const item=discoveries[s['log'+i]-1]
   return item?'<li>Wave '+s['when'+i]+' · <strong>'+item[0]+'</strong> — '+item[1]+'</li>':''
 }).join('')
 $('forecast').textContent=(s.clock?'Active':'Next')+' · '+s.count+' enemies · '+s.maxHP+' HP each'
 $('expiry').textContent=s.sealed?'Construction closed':s.limit?
   ['Permanent','Site numbers show waves left','Closes after this wave','Closes at launch'][s.mode]:s.seen1?'Runners move twice as fast':'Build on any +'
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
     const b=action('tools',marks[k]+' '+t.name+' · '+t.cost[0]+'g',t.damage+' damage · Range '+t.range+' · '+t.rate+' ticks',()=>{
       selected=k;placed=-1;showMessage='';refresh()
     },s.sealed)
     b.onpointerdown=e=>beginDrag(e,k)
     b.setAttribute('aria-pressed',String(selected===k))
   })
   const t=towers[selected]
   detail.innerHTML='<p>'+(s.sealed?'Construction reopens after the wave.':'Drag a tower onto + to build. Red cancels. '+
     (t.all?'Hits all enemies':'Hits the leader')+' every '+t.rate+' ticks.'+(s.seen0?' Tap a tower to upgrade.':''))+'</p>'
   return
 }
 const i=focus,k=s['kind'+i]-1,t=towers[k],price=s['price'+i],branch=s['branch'+i]
 const effects=['impact','fork','pierce','flak','mint'].flatMap((key,j)=>s[key+i]?
   [j===0?'Impact · +'+6*s[key+i]+' damage':branches[j].join(' · ')]:[])
 if(s['linked'+i])effects.push('Resonance +6')
 detail.innerHTML='<div class="row"><strong>'+marks[k]+' '+t.name+' · Tier '+s['t'+i]+'</strong><button id="back">Done</button></div>'+
   '<p>'+s['power'+i]+' damage'+(s['flak'+i]?' ('+s['fastPower'+i]+' vs runners)':'')+' · Range '+t.range+' · Fires every '+t.rate+' ticks</p><p>Highlighted road shows firing coverage.</p><div id="readout"></div>'+
   (effects.length?'<p>'+effects.join(' · ')+'</p>':'')
 $('back').onclick=()=>{focus=-1;refresh()}
 if(s.seen0&&price){
   const reason=['','','Groups in range · '+s['crowd'+i],'Overkill hits · '+s['over'+i],'Runner hits · '+s['fast'+i],'Combat experience'][branch]
   if(reason)detail.insertAdjacentHTML('beforeend','<p>'+reason+'</p>')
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
   if(s['shield'+i]||s.signal){
     c.strokeStyle=s.signal?'#c2cbd4':inks[0];c.lineWidth=3
     c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke()
   }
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
function restart(){
 cancelDrag()
 const mode=s?.mode??1
 paused=false;selected=0;focus=hover=-1
 send('reset');send(modes[mode]);send(model.seeds[crypto.getRandomValues(new Uint8Array(1))[0]%model.seeds.length])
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
function frame(now){
 if(!paused&&s.clock&&!s.lost&&!document.hidden){
   phase+=Math.min(80,Math.max(0,now-last))/(s.warn?250:240/speed)
   last=now
   if(phase>=1){phase-=1;send('step')}
   else if(!s.warn)draw()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
