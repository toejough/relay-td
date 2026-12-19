// Workshop A3. Render only public observations. Rival max HP isn't public.
const simple=new URLSearchParams(location.search).has('simple')
const plainModes=[['Minimal','Flat shapes'],['Dimensional','Spheres and monoliths'],['Behavioral','Flat shapes with activity cues']]
const gradients=()=>'<defs>'+['teal','red'].map((id,j)=>'<radialGradient id="'+id+'" cx="30%" cy="22%" r="78%"><stop stop-color="#fff"/><stop offset=".35" stop-color="'+(j?orange:mint)+'"/><stop offset="1" stop-color="'+(j?'#ab332c':'#117675')+'"/></radialGradient>').join('')+'</defs>'
let playing=false,clip=null,frames=[],frame=40,inspect=null
function simpleMarker(i,enemy){
 const c=enemy?orange:mint, tower=i<N
 const hp=get(enemy?(tower?'viewHP':'foeHP'):'hp',i)
 const fraction=enemy?null:hp/get('maxHP',i)
 const selected=inspect?inspect.i===i&&inspect.enemy===enemy:(!enemy&&!s.clock&&(focus?.site===i||(!get('hp',focus?.site)&&pilot()===i)))
 const ring=tower?'<rect x="-20" y="-20" width="40" height="40" rx="5"':'<circle r="20" transform="rotate(-90)"'
 const core=tower?'<rect x="-14" y="-14" width="28" height="28" rx="2"':'<circle r="14"'
 let art=ring+' fill="#0a1c26" stroke="#425463" stroke-width="4"/>'
 if(!enemy)art+=ring+' fill="none" stroke="'+c+'" stroke-width="4" pathLength="100" stroke-dasharray="'+(100*fraction)+' 100"/>'
 if(mode!==1)art+=core+' fill="'+c+'"/>'
 else if(!tower)art+=core+' fill="url(#'+(enemy?'red':'teal')+')"/>'
 else art+='<path fill="'+c+'" d="M-14 -9L0 -15 14 -9V9L0 15 -14 9Z"/><path fill="#fff" opacity=".56" d="M-14 -9L0 -15 14 -9 0 -3Z"/><path fill="#001734" opacity=".46" d="M0 -3L14 -9V9L0 15Z"/>'
 if(enemy)art+='<text y="1" fill="#271b22" font-size="15">'+hp+'</text>'
 if(selected)art+='<path d="M-8 -32H8L0 -25Z" fill="white"/>'
 return art
}
function simpleInfo(i,enemy){
 const tower=i<N,hp=get(enemy?(tower?'viewHP':'foeHP'):'hp',i)
 if(!hp||enemy&&tower&&!get('inView',i))return ''
 const parts={gun:'Weapon',construction:'Construction',production:'Production',mining:'Mining',radio:'Radio upgrade',vision:'Sight upgrade',memory:'Memory',logic:'Neurons',drive:'Movement',armor:'Armor'}
 return '<div class="current"><h3>'+(enemy?'Rival '+(tower?'tower':'mobile'):name(i)+(tower?'':get('construction',i)?get('production',i)?' · Mobile factory':' · Builder':' · Mobile'))+'</h3><b>'+hp+(enemy?'':' / '+get('maxHP',i))+' HP</b><small>'+(enemy?'Equipment unknown':Object.keys(parts).filter(k=>get(k,i)).map(k=>parts[k]+(get(k,i)>1?' '+get(k,i):'')).join(' · '))+'</small></div>'
}
function simpleSelection(x,y){
 for(const enemy of [false,true])for(const i of [...sites.keys(),...cell.graph.mobile]){
  if(i<N?!(enemy?get('inView',i)&&get('viewHP',i):get('hp',i)):!get(enemy?'foeHP':'hp',i))continue
  const [u,v]=i<N?point(sites[i]):xy(get(enemy?'foePos':'pos',i)-1)
  if(Math.max(Math.abs(x-u),Math.abs(y-v))<=25)return {i,enemy}
 }
 return null
}
// Fixed player input tape, on a separate cell. The model resolves every frame.
function readClip(){
 const f=createCell(model.duel)
 f('reset');f(f.graph.validation[1])
 let state=f(['0:build25','1:auto'])
 for(let round=1;round<=2;round++){
  if(round===2)while(state['0canattack'])state=f(['0:attack','1:auto'])
  while(!state.clock&&!state.ended&&state.round===round)state=f(['0:wait','1:auto'])
  for(let j=0;state.clock&&j<120;j++){
   state=f('tick')
   if(round===2)frames.push(read(state))
  }
 }
}
function toggleClip(){
 playing=false
 if(!clip){
  if(!frames.length)readClip()
  clip={s,previous,paused,focus,tool,progress,notice,inspect}
  inspect=null
  focus=null;tool='';notice='';paused=true
  seekClip(frame)
 }else{
  ;({s,previous,paused,focus,tool,progress,notice,inspect}=clip)
  clip=null;last=performance.now();render()
 }
}
function seekClip(n,advance=false){
 playing=advance
 frame=n;previous=frames[n-1];s=frames[n];progress=playing?0:1
 if(inspect&&!simpleInfo(inspect.i,inspect.enemy))inspect=null
 render()
}
function setupSimple(){
 document.body.classList.add('simple')
 document.title='Relay · Simpler units'
 document.querySelector('h1').textContent='Reading the battlefield'
 document.querySelector('header span').textContent='Design workshop / 03'
 document.querySelector('main>p').textContent='Switch styles during your match, or inspect the same exchange in a replay.'
 document.querySelector('#reset p').textContent='All three views will return to the same opening.'
 $('tabs').insertAdjacentHTML('afterend','<div id="film"><button id="clipToggle">Inspect replay</button><div id="scrub" hidden><button id="playClip">Play</button><button id="prev" aria-label="Previous tick">‹</button><input type="range" min="1" max="47" id="seek" aria-label="Replay tick"><button id="next" aria-label="Next tick">›</button><span id="moment"></span></div></div>')
 $('clipToggle').onclick=toggleClip
 $('playClip').onclick=()=>{
  if(playing){playing=false;render()}
  else{last=performance.now();seekClip(frame===frames.length-1?1:frame,true)}
 }
 $('seek').oninput=e=>seekClip(+e.target.value)
 $('prev').onclick=()=>seekClip(frame-1)
 $('next').onclick=()=>seekClip(frame+1)
}
function simplePanel(){
 $('clipToggle').textContent=clip?'Return to match':'Inspect replay'
 $('scrub').hidden=!clip
 $('restart').disabled=$('speed').disabled=$('word').disabled=!!clip
 if(clip){
  $('playClip').textContent=playing?'Pause':'Play'
  $('seek').max=frames.length-1
  $('seek').value=frame
  $('prev').disabled=frame===1;$('next').disabled=frame===frames.length-1
  $('moment').textContent='Tick '+(frame+1)
  $('round').textContent='Replay · Round 2'
  $('run').innerHTML='<small>Recorded exchange · Your match is paused.</small>'
  $('deck').innerHTML=inspect?simpleInfo(inspect.i,inspect.enemy):'<h3>Inspect a unit</h3><small>Tap a mobile or tower to see its details.</small>'
 }
 $('legend').innerHTML='<span style="color:'+mint+'">● Mobile</span><span style="color:'+mint+'">■ Tower</span><span style="color:'+orange+'">● Rival · HP</span><span>◔ Health</span>'+$('legend').innerHTML
 if(!notice&&!tool)$('tip').textContent=mode===2?'White sparks show hits. Moving units leave a short trail.':'The outline shows remaining health. Tap a unit for details.'
}
