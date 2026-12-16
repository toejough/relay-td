const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
c.scale(2,2)
let path=model.path
const {pads,rows,towers,shots,enemies,slots,waves,extras}=model
const colors=['#ff736a','#ffce62','#b59aff']
const modeTokens=[...model.modes,'scarce']
const labelMode=['Normal','Easy','Hard','Expert']
const levels=[1,0,2,3].map(k=>{
  const button=document.createElement('button')
  button.textContent=model.modes[k]
  button.onclick=()=>send(modeTokens[k])
  $('levels').append(button)
  return {k,button}
})
const number=()=>s.millions*1000000+s.thousands*1000+s.units
$('format').onchange=()=>send($('format').value)
$('repair').onclick=()=>send('repair')
const openPad=i=>!s.forge||[s.site0,s.site1,s.site2].includes(i+1)
function partsAt(i){
  return model.parts.flatMap(({trigger,payload,g},j)=>{
    const n=s['m'+i+'_'+j]/(g?2:1)
    return n?[trigger+' '+payload+(n>1?' ×'+n:'')]:[]
  }).join(' + ')
}
$('reroll').onclick=()=>{message='';send('reroll')}
function showLab(){
  $('reroll').hidden=!s.forge||!!s.clock||s.mode===3||!!s.redrawn||!!s.lost
  $('reroll').disabled=s.cash<s.fee
  $('reroll').textContent=s.fee?'Redraw · '+s.fee+'g':'Free redraw'
  $('lab').hidden=!s.forge
  $('genes').hidden=!s.forge||!(s.plate||s.pack)
  $('genes').textContent=[s.plate?'Plating · blocks '+s.plate+' per volley':'',s.pack?'Pack · recovers up to '+s.pack+' near allies':''].filter(Boolean).join('   /   ')
  const built=pads.flatMap((_,i)=>s['t'+i]?['#'+(i+1)+' '+towers[s['kind'+i]-1].name+' · '+partsAt(i)]:[])
  $('inventory').innerHTML=built.join('<br>')||'No towers installed.'
  $('instructions').innerHTML=s.lost?'Run ended. Reset for a new set of cards.':s.clock?
    '<strong>In combat</strong> · Construction reopens after the wave.':
    ![s.site0,s.site1,s.site2].some((v)=>v&&!s['t'+(v-1)])?'Select a card and tap an existing tower to upgrade.':
    'Select a card. Tap <strong>+</strong> to build or a tower to add the component.'
  choices.forEach((button,k)=>{
    const part=model.parts[s['part'+k]-1]
    const span=button.querySelector('.module')
    button.disabled=!!(s.forge&&(s.clock||s.lost))
    if(!s.forge||!part){span.innerHTML='';return}
    const n=part.g?2:1
    span.innerHTML='<span class="part">'+part.trigger+' '+part.payload+'</span><span>'+
      ['+'+4*n+' damage','+'+10*n+' vs fast','+'+n+'g per volley'][part.p]+'</span><span>'+
      ['Always on','Ally within 3','Below 100g'][part.g]+'</span>'
  })
}
function showPlan(){
  showLab()
  const locked=s.wave>0||s.redrawn||pads.some((_,i)=>s['t'+i])
  path=model.routes[s.route]
  $('format').disabled=locked
  $('format').value=s.forge?'evolution':s.infinite?'endless':'classic'
  $('repair').hidden=!s.infinite||!!s.clock||!!s.lost||s.life>=6
  $('repair').disabled=s.cash<s.price
  $('repair').textContent='+1 life · '+s.price+'g'
  $('event').textContent=s.infinite?[
    'Standard conditions','Phase Runners absorb their first volley.',
    'Menders replace soldiers and recover 3 HP per tick up to '+(25+2*s.scale)+'.',
    'Gold rush · Double rewards for kills.'
  ][s.event]+' · Pressure '+s.heat+'/12':'' 
  for(const {k,button} of levels){
    button.disabled=locked
    button.hidden=k===3&&!s.forge
    button.textContent=s.forge?labelMode[k]:model.modes[k]
    button.setAttribute('aria-pressed',String(s.mode===k))
  }
  $('difficulty').textContent=s.won||s.lost?'Reset to change difficulty':locked?'':s.forge?
    ['One simulated offer · Two random','All three offers tested against this wave','Random offers · Stronger enemies','Random offers · Fewer sites · No redraw'][s.mode]:
    ['Standard · At least one reinforcement after scouting','Relaxed · Lighter armor and more recovery','Expert · At least two reinforcements with heavier armor'][s.mode]
  const index=number()+(s.clock||s.won||s.lost?0:1)
  const wave=waves[Math.min(index,waves.length)-1], plan=wave.plans[s.plan]
  const counts=plan.counts.slice()
  let hp=counts.reduce((total,n,k)=>total+n*s.scale*(k+1),0),pace=0
  for(const type of extras[s.plan].slice(0,s.extra)){
    counts[type]++
    hp+=type===0?s.armorR:s.armorS
    pace+=enemies[type].speed
  }
  const status=s.won||s.lost?'Final':s.clock?'Active':'Next'
  $('focus').textContent=status+' · '+index+' · '+model.maps[s.route]
  $('budget').textContent=(plan.hp+hp)+'/'+(wave.health+hp)+' HP  ·  '+(plan.pace+pace)+'/'+(wave.speed+pace)+' speed'
  $('pressure').textContent=s.extra?
    s.extra+' armored '+(s.extra===1?'reinforcement':'reinforcements')+' · +'+hp+' HP · +'+pace+' speed':
    index>1?'Recovery · No reinforcements':''
  $('foes').innerHTML=enemies.map((e,k)=>
  `<span><b style="color:${color(k)}">${['»','●','■'][k]} ${counts[k]}× ${k===0&&s.event===1?"Phase":k===1&&s.event===2?"Mender":e.name}</b> ${e.hp+s.scale*(k+1)}HP · ${e.speed}× · +${e.reward*(s.event===3?2:1)}g</span>`
).join('')
}
const color=k=>k===0&&s.event===1?'#71ebff':k===1&&s.event===2?'#87ffa0':colors[k]
let selected=0, beams=[], message=''
const inks=['#3df5ff','#ffd36b','#ff3df0'], marks=['◆','✦','✹']
const predict=createCell(model,v=>{
  if(token==='step') beams=shots.filter(([, ,node])=>v[node])
})
const choices=towers.map((t,k)=>{
  const button=document.createElement('button')
  button.style.setProperty('--ink',inks[k])
  button.innerHTML=`<strong>${marks[k]} ${t.name} · ${t.cost[0]}g</strong>
    <span>${t.damage} dmg · Range ${t.range}</span>
    <span>${t.all?'All':'Lead'} · Every ${t.rate} ticks</span><div class="module"></div>`
  button.onclick=()=>{selected=k;message='';hover=-1;draw()}
  $('types').append(button)
  return button
})
const mint='#66f4cd', coral='#ff736a', gold='#ffda78'
let s,hover=-1,paused=false,speed=1,last=0,phase=0,token
$('stats').textContent=rows.length+' ReLUs · '+rows.reduce((n,r)=>n+(r.length+1)/2,0)+' parameters'
function send(t){
  if(t==='launch'||t==='reset'){phase=0;beams=[];message=''}
  token=t
  s=predict(t)
  if(s.forge&&modeTokens.includes(t))token=labelMode[s.mode]
  if(s.pending){
    s=predict('draft')
    $('debug').textContent=predict.trials.length+' simulated waves in this draft'
  }
  $('debug').hidden=!s.forge
  $('mutable').textContent=predict.weights().filter(Boolean).length+' / '+model.writes.length+' synapses active'
  if(t!=='step'||!s.clock||s.lost)showPlan()
  draw()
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
  if(hover>=0){
    const k=(s['kind'+hover]||selected+1)-1
    const [x,y]=at(pads[hover]),r=towers[k].range*50
    c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.closePath()
    c.fillStyle=inks[k]+'15';c.fill()
    c.strokeStyle=inks[k]+'90';c.lineWidth=1;c.stroke()
  }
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
  pads.forEach((p,i)=>{
    const [x,y]=at(p),tier=s['t'+i],k=(s['kind'+i]||selected+1)-1
    if(s.forge&&!tier&&(!openPad(i)||s.clock)){dot(x,y,4,'#345063');return}
    if(s.forge&&!tier){dot(x,y,23,'#51efc922');dot(x,y,20,mint)}
    dot(x,y,19,tier||hover===i?inks[k]:'#405c75')
    dot(x,y,17,'#152739')
    if(!tier)return label(x,y,'+',hover===i?inks[k]:'#94b0c9',20)
    if(s.forge)label(x+26,y-12,i+1,'#bdcede',10)
    c.shadowBlur=18;c.shadowColor=inks[k]
    label(x,y-2,marks[k],inks[k],15+tier*3);c.shadowBlur=0
    for(let j=0;j<tier;j++)dot(x+6*j-3*(tier-1),y+12,2,gold)
  })
  slots.forEach(({lane,pos},i)=>{
    const hp=s['h'+i]
    if(!hp)return
    const [x,y]=enemyPosition(i)
    const type=lane?0:s['tank'+i]?2:1
    c.fillStyle=color(type)
    c.beginPath()
    if(type===0){
      const [u,v]=trackPoint(pos,lane)
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
      c.moveTo(-14,-12);c.lineTo(6,-12);c.lineTo(17,0)
      c.lineTo(6,12);c.lineTo(-14,12);c.closePath()
      c.restore()
    }else if(type===1)c.arc(x,y,13,0,Math.PI*2)
    else c.roundRect(x-16,y-13,32,26,5)
    c.fill()
    if(s['shield'+i]){c.strokeStyle='#71ebff';c.lineWidth=2;c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.stroke()}
    else if(hp>enemies[type].hp+s.scale*(type+1)){c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}
    label(x,y,hp,'#101523',hp>=1000?9:hp>=100?11:15)
  })
  const end=s.won||s.lost
  if(end){
    c.fillStyle='#08101cdd';c.fillRect(0,0,850,550)
    label(425,255,s.won?'CORE SECURED':'CORE OFFLINE',s.won?mint:coral,38)
    label(425,305,'Wave '+number()+(s.infinite?'':' / '+waves.length)+'   ·   '+s.life+' lives left','white',18)
  }
  $('wave').textContent=number()+(s.infinite?' / ∞':'/'+waves.length)
  $('life').textContent=s.life
  $('cash').textContent=s.cash
  choices.forEach((button,k)=>button.setAttribute('aria-pressed',String(k===selected)))
  const spec=towers[(s['kind'+hover]||selected+1)-1],tier=s['t'+hover]||0
  const hint=tier ? spec.name+' · Tier '+tier+(spec.cost[tier]?' · Upgrade '+spec.cost[tier]+'g':' · Max tier')
    :spec.name+' · '+spec.cost[0]+'g · Tap + to build or a tower to upgrade'
  $('hint').textContent=end?'Match complete':s.forge&&s.clock?'Wave in progress':message||(s.forge&&!tier?
    towers[selected].name+' · '+towers[selected].cost[0]+'g · '+(model.parts[s['part'+selected]-1]?.payload||''):hint)
  $('play').textContent=end?'Play again':!s.clock?'Launch wave '+(number()+1):paused?'Resume':'Pause'
  $('trace').textContent='Input '+token+' · Clock '+s.clock
}
function pick(e){
  const r=canvas.getBoundingClientRect()
  const x=(e.clientX-r.left)*850/r.width,y=(e.clientY-r.top)*550/r.height
  return pads.findIndex(p=>{const [a,b]=at(p);return Math.hypot(x-a,y-b)<24})
}
canvas.onpointermove=e=>{
  if(hover!==pick(e)&&e.pointerType==='mouse')message=''
  hover=pick(e);canvas.style.cursor=hover<0?'default':'pointer';draw()
}
canvas.onpointerleave=()=>{hover=-1;draw()}
canvas.onclick=e=>{
  const i=pick(e)
  if(i<0)return
  if(s.forge&&(s.clock||s.lost))return
  if(!openPad(i)&&!s['t'+i]){message='This site is closed for this wave.';draw();return}
  const old=s['t'+i]
  message=''
  send(towers[selected].name+i)
  const spec=towers[(s['kind'+i]||selected+1)-1]
  if(s['t'+i]===old)message=spec.cost[old]?'Need '+spec.cost[old]+' gold for '+spec.name:spec.name+' · Max tier'
  else message=spec.name+' · Tier '+s['t'+i]+(spec.cost[old+1]?' · Next upgrade '+spec.cost[old+1]+'g':' · Max tier')
  if(s.forge&&s['t'+i]>old)message='#'+(i+1)+' '+spec.name+' · '+partsAt(i)+(spec.cost[old+1]?' · Upgrade '+spec.cost[old+1]+'g':'')
  draw()
}
function restart(){
  const mode=s?.mode??0, format=$('format').value
  paused=false
  send('reset')
  send(modeTokens[mode])
  send(model.seeds[crypto.getRandomValues(new Uint8Array(1))[0]%model.seeds.length])
  send(format)
}
$('reset').onclick=restart
$('play').onclick=()=>{
  if(s.won||s.lost)return $('reset').click()
  last=performance.now()
  if(!s.clock)return send('launch')
  paused=!paused;draw()
}
$('speed').onclick=()=>{speed=speed===1?3:1;$('speed').textContent=speed+'×'}
restart()
function frame(now){
  if(!paused&&s.clock&&!s.lost&&!s.won){
    // Preserve fractional progress across speed changes and pauses.
    // Cap background-tab gaps so a player never misses a wave.
    phase+=Math.min(80,Math.max(0,now-last))*speed/240
    last=now
    if(phase>=1){
      phase-=1
      send('step')
    }else draw()
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
