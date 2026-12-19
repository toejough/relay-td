// Local Workshop A. One inference cell, four presentations of its public state.
const $=id=>document.getElementById(id)
const cell=createCell(model.duel),route=model.routes[0],sites=cell.graph.sites,N=sites.length
const mint='#67f1cc',orange='#ff917a',gold='#ffd065',white='#f0f8ff',sky='#99caff'
const combined=symbols||simple
const demos=simple?plainModes:symbols?iconModes:[['Quiet','Reveal sites on demand'],['Layers','Switch map overlays'],['Context','Act where you tap'],['Motion','See orders in transit']]
let paths=true,mode=0,tool='',focus=null,s,previous,undo=[],speed=1,paused=false,last=0,progress=1,notice=''
const layers={...(combined?{}:{Sites:true}),Sight:true,Radio:true,Mines:true}
const get=(k,i='')=>s['0'+k+i],mobile=()=>cell.graph.mobile.filter(i=>get('hp',i)),pilot=()=>get('pilot')-1
const name=i=>i<N?'Tower '+site(i):'Unit '+(i-N+1)
const site=i=>String.fromCharCode(65+sites[i][0])+sites[i][1]
const road=j=>j===0?'Home':'Road '+(j+1)
const point=([x,y])=>[25+x*50,20+y*50]
const xy=j=>point(route[j])
const press=(id,title,on=false,disabled=false)=>'<button id="'+id+'" aria-pressed="'+on+'" '+(disabled?'disabled':'')+'>'+title+'</button>'
function read(state){
 return Object.fromEntries(Object.entries(state).filter(([k])=>!k.startsWith('1')&&!/^0(cargo|when|data|bank|force)/.test(k)))
}
function step(token){s=read(cell(token))}
function clean(){inspect=null;focus=null;tool='';notice=''}
function fresh(){
 cell('reset');step(cell.graph.validation[1])
 undo=[];previous=null;progress=1;paused=false;clean();render()
}
function plan(token,paid=false){
 if(s.clock||s.ended)return
 undo.push(cell.snapshot())
 step(paid?['0:'+token,'1:auto']:token)
 clean();render()
}
function run(){
 if(s.ended)return $('restart').click()
 if(s.clock){paused=!paused;last=performance.now();render();return}
 if(!get('canwait'))return
 const round=s.round
 clean();undo=[];previous=null
 do step(['0:wait','1:auto'])
 while(s.round===round&&get('canwait')&&!s.ended)
 last=performance.now();progress=1;render()
}
function tick(now){
 if(playing&&!document.hidden){
  progress+=Math.min(75,now-last)/380
  if(progress>=1){
   if(frame<frames.length-1)seekClip(frame+1,true)
   else seekClip(frame)
  }else draw()
 }else if(s.clock&&!paused&&!document.hidden){
  progress+=Math.min(75,now-last)*speed/290
  if(progress>=1){
   previous=s;step('tick');progress=0
   if(!s.clock){progress=1;previous=null;notice=[get('completed')?'Construction complete':'',get('failed')?'Builder lost':'',get('blocked')?'Site blocked · refunded':'',get('lastMine')?'Mined '+get('lastMine')+' ⚡':''].filter(Boolean).join(' · ')}
   render()
  }else draw()
 }
 last=now;requestAnimationFrame(tick)
}
function pickTool(key){
 tool=tool===key?'':key;focus=null;notice=''
 if(!combined&&mode===1&&tool==='build')layers.Sites=true
 render()
}
function showSites(){return !s.clock&&!s.ended&&(tool==='build'||(!combined&&(mode===3||mode===1&&layers.Sites)))}
function visible(key){return (!combined&&mode!==1)||layers[key]}
function orderText(i){
 const j=get('job',i)-1,g=get('goal',i)-1,pos=get('pos',i)-1
 if(j>=0)return 'Build '+site(j)+(g>=0?' → '+road(g):' → hold nearby')
 if(g>=0)return (g===pos?'Holding at ':'Move to ')+road(g)
 return get('source',i)?'Queued at '+name(get('source',i)-1):'On patrol'
}
function render(){
 const fight=s.clock||s.ended,p=pilot(),units=mobile(),has=units.includes(p),g=cell.graph
 const canBuild=sites.some((_,i)=>get('canbuild',i))
 const tower=focus?.site,atTower=tower>=0&&get('hp',tower)
 const origin=atTower?tower:has?p:units.find(i=>get('canfrom',i))
 const job=has&&get('job',p),goal=has&&get('goal',p)
 $('tabs').innerHTML=demos.map(([title,note],i)=>press('tab'+i,'<b>'+String.fromCharCode(65+i)+'</b><span>'+title+'<small>'+note+'</small></span>',i===mode)).join('')
 $('round').textContent='Round '+s.round+' · '+(s.ended?'Over':s.clock?paused?'Paused':'Running':'Plan')
 const count=sites.filter((_,i)=>get('viewHP',i)&&get('inView',i)).length+g.mobile.filter(i=>get('foeHP',i)).length
 $('forces').textContent=get('entities')+' yours · '+count+' rivals seen'
 $('power').textContent=get('energy')+' ⚡'
 $('toolbar').innerHTML=[
  '<b>Quiet map</b>'+(showSites()?'Choose a build site':'Sites hidden until you build'),
  '<b>Layers</b>'+Object.keys(layers).map(k=>press('layer'+k,k,layers[k])).join(''),
  '<b>On-map commands</b>Tap a unit or a destination',
  '<b>Orders in motion</b>'+press('paths',paths===false?'Show routes':'Hide routes',paths!==false)
 ][combined?1:mode]
 $('undo').disabled=!!fight||!undo.length
 const parts=[]
 if(s.ended)parts.push('<h3>'+(s.draw?'Draw':get('won')?'Victory':'Defeat')+'</h3>All units on '+(s.draw?'both sides':get('won')?'the rival side':'your side')+' were destroyed.')
 else if(s.clock)parts.push('<h3>'+ (paused?'Paused':'Orders underway')+'</h3>','<small>Watch the route or switch views. Orders reopen when the round ends.</small>')
 else{
  if(units.length>1)parts.push('<select id="units" aria-label="Selected mobile">'+units.map(i=>'<option value="'+i+'" '+(p===i?'selected':'')+'>'+name(i)+' · '+orderText(i)+'</option>').join('')+'</select>')
  if(has)parts.push('<div class="current">'+(symbols?'<span class="portrait">'+symbolSVG(publicParts(p,false),false,43)+'</span>':'')+'<h3>'+name(p)+(get('construction',p)?get('production',p)?' · Mobile factory':' · Builder':' · Mobile')+'</h3><div class="stats">'+get('hp',p)+' HP · '+get('gun',p)+' damage · '+(get('linked',p)?'Linked':'Offline')+'</div><b>'+orderText(p)+'</b></div>')
  if(focus&&focus.unit===undefined){
   const isRoad=focus.road!==undefined,j=isRoad?focus.road:tower
   const seen=get(isRoad?'roadSight':'inView',j),radio=get(isRoad?'roadRadio':'radioReach',j)
   const mine=!isRoad&&s.mining&&g.mines.includes(j)
   let title=isRoad?road(j):atTower?'Tower '+site(j):'Site '+site(j)
   let action=''
   if(isRoad&&has&&get('canAim',p)){
    const there=get('pos',p)===j+1&&!job
    action=press('confirm',(there?'Hold at ':job?'After building, move to ':'Move to ')+road(j))+
      '<small>'+(!there&&get('gun',p)?'Fire at enemies in range. ':'')+'Hold on arrival.</small>'
   }else if(!isRoad&&!atTower){
    if(get('canbuild',j))action=press('confirm','Build here · '+g.costs.build+' ⚡')+'<small>Builder travels here and stays nearby.</small>'
    else action='<small>'+(get('pending',j)?'Construction ordered':'Unavailable for construction')+'</small>'
   }
   parts.push('<div class="choice"><b>'+title+(mine?' · ◆ Deposit':'')+'</b><span class="stats">'+(seen?'In sight':'In fog')+' · '+(radio?'Radio coverage':'No radio')+(atTower?' · '+atTower+' HP':'')+'</span>'+action+press('dismiss','Cancel')+'</div>')
  }
  parts.push('<div class="pair">'+press('build','Build tower<small>'+g.costs.build+' ⚡ · Site</small>',tool==='build',!canBuild)+press('move','Move<small>Pick road point</small>',tool==='move',!has||!get('canAim',p))+'</div>')
  if(job)parts.push(press('cancelJob','Cancel build · refund '+g.costs.build+' ⚡'))
  if(goal&&goal!==get('pos',p))parts.push(press('clear','Clear destination'))
  if(has&&(get('pos',p)>1||job)&&goal!==1)parts.push(press('home',job?'Return home after build':'Return home'))
  if(origin!==undefined)parts.push(press('queue','Queue mobile · '+g.costs.attack+' ⚡<small>From '+name(origin)+'</small>',false,!get('canfrom',origin)))
  if(get('canrepair',origin))parts.push(press('repair','Repair '+name(origin)+' · '+g.costs.repair+' ⚡'))
 }
 if(simple){
  if(s.clock&&inspect)parts.push(simpleInfo(inspect.i,inspect.enemy))
  if(!fight&&has){
   const at=parts.findIndex(item=>item.includes('class="current"'))
   if(at>=0)parts[at]=simpleInfo(p,false)+'<b>'+orderText(p)+'</b>'
  }
  if(!fight&&inspect&&(inspect.enemy||inspect.i<N))parts.unshift(simpleInfo(inspect.i,inspect.enemy))
 }
 $('deck').innerHTML=parts.join('')
 if($('confirm'))$('confirm').className='primary'
 $('run').innerHTML='<button id="go">'+(s.ended?'Restart match':s.clock?paused?'Resume':'Pause':$('word').value)+'</button><small>'+(fight?'': 'Run queued orders. Units fire when in range.')+'</small>'
 $('tip').textContent=notice||(fight?'':tool==='build'?'Pick a + to preview a tower. Tap Build tower again to cancel.':tool==='move'?'Choose a point on the road. Home is the first point.':symbols?'Build to reveal sites. Gold routes show construction, mint routes show movement.':mode===2?'Tap your factory for actions. Tap a location to inspect it.':mode===3?'Gold routes lead to construction. Mint routes show movement.':mode===1?'Change overlays independently. Select a site to check its signal.':'Choose Build tower or Move to reveal destinations.')
 const keys=combined?[[white,'⌂','Home']]:[[mint,'⬢','Your unit'],[orange,'●','Rival'],[white,'⌂','Home']]
 if(showSites())keys.push([sky,'+','Build site'])
 if(visible('Mines')&&s.mining)keys.push([gold,'◆','Deposit'])
 if(visible('Sight'))keys.push([mint,'◉','Sight'])
 if(visible('Radio'))keys.push([gold,'◌','Radio'])
 $('legend').innerHTML=(symbols?'<span class="icon">'+symbolSVG({drive:1},false,23)+'You</span><span class="icon">'+symbolSVG({},false,23)+'Tower</span><span class="icon">'+symbolSVG({drive:1},true,23)+'Rival</span>':'')+keys.map(([c,m,l])=>'<span><b style="color:'+c+'">'+m+'</b>'+l+'</span>').join('')
 draw()
 const b=$('bubble')
 b.hidden=true
 if(simple){simplePanel();return}
 if(symbols){samplePanel();return}
 if(mode===2&&!focus&&!tool&&!fight&&has&&get('pos',p))focus={unit:p}
 if(mode===2&&focus&&!fight){
  const a=focus.unit!==undefined?xy(get('pos',focus.unit)-1):focus.road!==undefined?xy(focus.road):point(sites[tower])
  b.innerHTML=focus.unit!==undefined?press('quickBuild','Build',false,!canBuild)+press('quickMove','Move'):$('confirm')?press('quickConfirm',$('confirm').textContent):''
  if(b.innerHTML){
   b.hidden=false
   const box=$('surface')
   b.style.left=Math.max(3,Math.min(box.clientWidth-b.offsetWidth-3,a[0]/850*box.clientWidth-b.offsetWidth/2))+'px'
   b.style.top=(a[1]/540*box.clientHeight+(a[1]>380?-b.offsetHeight-18:18))+'px'
  }
 }
}
function draw(){
 const g=cell.graph,sitesOn=showSites(),motion=combined||mode===3
 const out=[]
 const add=x=>out.push(x)
 const dot=(x,y,r,fill,stroke='none',w=2,attr='')=>add('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+attr+'/>')
 const label=(x,y,t,c,size=16)=>add('<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'">'+t+'</text>')
 const path=(pts,c,w,extra='')=>add('<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>')
 const box=(x,y,d,c,fill)=>add('<rect x="'+(x-d)+'" y="'+(y-d)+'" width="'+d*2+'" height="'+d*2+'" rx="6" fill="'+fill+'" stroke="'+c+'" stroke-width="2"/>')
 const unitXY=(i,enemy=false)=>{
  const k='0'+(enemy?'foePos':'pos')+i
  const a=xy(s[k]-1)
  if(!previous?.[k]||!s.clock||Math.abs(s[k]-previous[k])>2)return a
  const b=xy(previous[k]-1)
  return a.map((x,j)=>b[j]+(x-b[j])*progress)
 }
 add('<defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse" y="-5"><path d="M50 0H0V50" stroke="#8aa7bf" opacity=".11" fill="none"/></pattern></defs><rect width="850" height="540" fill="url(#grid)"/>')
 if(simple)add(gradients())
 const lane=route.map(point)
 path(lane,'#42596a',46);path(lane,'#0b1c29',42);path(lane,'#456172',2,'stroke-dasharray="7 10"')
 const owned=[...sites.keys(),...g.mobile].filter(i=>get('hp',i)&&(i<N||get('pos',i)))
 if(visible('Sight')){
  const arcs=owned.map(i=>{
   const [x,y]=i<N?point(sites[i]):unitXY(i),r=get('sight',i)*50
   return 'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0'
  })
  add('<path d="'+arcs.join(' ')+'" fill="#65ebcd" opacity=".13"/>')
 }
 if(visible('Radio')){
  for(const i of owned)if(get('linked',i)){
   dot(...(i<N?point(sites[i]):unitXY(i)),(g.range.radio+get('radio',i))*50,'none','#fbd580',2,'stroke-dasharray="6 6" opacity=".78"')
  }
 }
 for(const [j,[x,y]] of lane.entries()){
  dot(x,y,tool==='move'?10:3,visible('Sight')&&get('roadSight',j)?mint:'#637e95')
  if(tool==='move')dot(x,y,14,'none',sky,2)
  if(j===focus?.road)dot(x,y,20,'#fff2',white,3)
 }
 for(const [i,pt] of sites.entries()){
  const [x,y]=point(pt),mine=s.mining&&visible('Mines')&&g.mines.includes(i)
  const own=get('hp',i),foe=get('inView',i)&&get('viewHP',i)
  if(i===focus?.site){
   if(own||get('canbuild',i))dot(x,y,g.range.fire*50,'#95caff13',sky,2)
   box(x,y,22,white,'#ffffff22')
  }
  if(own||foe){
   if(simple&&mode===2&&own&&previous&&!previous['0hp'+i])dot(x,y,23+progress*16,'none',gold,4,'opacity="'+(1-progress)+'"')
   if(simple)add('<g transform="translate('+x+' '+y+')">'+simpleMarker(i,!own)+'</g>')
   else if(symbols)add('<g transform="translate('+x+' '+y+')">'+glyph(publicParts(i,!own),!own)+'</g>')
   else{box(x,y,16,own?mint:orange,'#0a2031');label(x,y,own||foe,own?mint:orange)}
  }else if(sitesOn&&!get('pending',i)){
   const ok=get('canbuild',i)
   if((combined||mode===1)&&visible('Radio')&&get('radioReach',i))dot(x,y,16,'none',gold,1.7,'stroke-dasharray="4 4"')
   if(ok&&tool==='build')dot(x,y,15,'#243f53',sky,1.5)
   label(x,y+1,'+',ok?sky:'#51697c',ok?25:20)
  }
  if(mine){
   const dx=x+(sitesOn||own||foe?15:0),dy=y-(sitesOn||own||foe?14:0)
   if(motion&&!simple)dot(dx,dy,14,'#ffd16b18',gold,1,'class="pulse"')
   add('<path d="M'+dx+' '+(dy-11)+'l9 11 -9 11 -9 -11Z" fill="'+gold+'" stroke="#423520" stroke-width="2"/>')
  }
 }
 const trace=(a,b,c)=>{
  const pts=lane.slice(Math.min(a,b),Math.max(a,b)+1)
  if(a>b)pts.reverse()
  if(pts.length>1)path(pts,c,5,'stroke-dasharray="11 9" '+(motion?'class="flow"':''))
 }
 if(!s.ended&&(!motion||paths!==false))for(const i of mobile()){
  let j=get('pos',i)-1
  if(j<0)continue
  const job=get('job',i)-1,goal=get('goal',i)-1
  if(job>=0){
   const to=g.approaches[0][job],pt=point(sites[job])
   trace(j,to,gold);path([lane[to],pt],gold,3)
   box(...pt,18,gold,'#433720');label(...pt,'⚒',gold,22);j=to
  }
  if(goal>=0&&goal!==j){trace(j,goal,mint);dot(...lane[goal],14,'#18433e',mint,3);label(...lane[goal],'⚑',mint,18)}
 }
 const [hx,hy]=lane[0]
 label(hx,28,'⌂ HOME',white,20);label(768,511,'RIVAL',orange,18)
 if(!simple&&motion&&paths&&!s.clock&&!s.ended){
  for(const i of mobile()){
   const j=get('pos',i)-1,job=get('job',i)-1,goal=get('goal',i)-1
   if(j<0)continue
   const to=job>=0?g.approaches[0][job]:goal
   const arrow=to<0||j===to?'':to>j?' →':' ←'
   const tag=(job>=0?'BUILD '+site(job):goal>=0&&goal!==j?'MOVE':get('construction',i)?'BUILDER':'UNIT')+arrow
   if(i===pilot()){
    const [x,yy]=lane[j],xt=Math.max(195,Math.min(660,x)),y=yy>350?511:28
    add('<rect x="'+(xt-63)+'" y="'+(y-18)+'" width="126" height="36" fill="#102735" stroke="'+mint+'" rx="10" opacity=".95"/>')
    label(xt,y,tag,mint,17)
   }
  }
 }
 if(s.clock)for(const i of [...sites.keys(),...g.mobile]){
  for(const enemy of [false,true]){
   const j=get(enemy?'incoming':'shot',i)-1
   const pos=(n,r)=>n<N?point(sites[n]):get(r?'foePos':'pos',n)?unitXY(n,r):null
   if(j<0)continue
   const a=pos(i,enemy),b=pos(j,!enemy)
   if(simple&&mode===2&&a&&b){
    const t=paused&&!playing ? .75 : progress
    dot(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,6,white)
    dot(...b,25+10*t,'none',white,2,'opacity="'+(1-.75*t)+'"')
   }
   if(a&&b)path([a,b].map(([x,y])=>[x,y+(enemy?3:-3)]),enemy?orange:mint,4)
  }
 }
 const stacks=new Map()
 for(const enemy of [true,false])for(const i of g.mobile){
  const pos=get(enemy?'foePos':'pos',i)
  if(!pos||!get(enemy?'foeHP':'hp',i))continue
  const [x,y]=unitXY(i,enemy),c=enemy?orange:mint
  const key=enemy+'-'+pos,n=stacks.get(key)||0
  stacks.set(key,n+1)
  if(n){dot(x+18,y-16,11,white);label(x+18,y-16,n+1,'#102332',14);continue}
  if(simple&&mode===2&&previous){
   const lastPos=previous['0'+(enemy?'foePos':'pos')+i]
   if(lastPos&&Math.abs(lastPos-pos)===1){
    const [u,v]=xy(lastPos-1)
    path([[u,v],[x,y]],c,9,'opacity=".32"')
    dot(u,v,5,c)
   }
  }
  add('<g transform="translate('+x+' '+y+')">')
  if(!simple&&!enemy&&i===pilot())dot(0,0,24,'none',white,2,motion?'class="pulse"':'')
  if(simple)add(simpleMarker(i,enemy))
  else if(symbols)add(glyph(publicParts(i,enemy),enemy))
  else if(motion){
   box(0,0,18,c,'#142b36')
   add('<path d="M-14 -12h6v24h-6zm22 0h6v24H8zM-6 -7H6V9H-6z" fill="'+c+'"/>')
   if(get('construction',i)&&!enemy)path([[-5,2],[2,-9],[12,-9],[12,-4]],gold,3)
   else path([[0,0],[enemy?-22:22,0]],c,5)
  }else{
   add('<path d="M-20 0l10 -18h20l10 18 -10 18h-20Z" fill="'+c+'" stroke="#091e2b" stroke-width="3"/>')
   label(0,1,enemy?'◀':get('construction',i)?'⚒':'▶','#102332',21)
  }
  add('</g>')
 }
 $('map').innerHTML=out.join('')
}
$('map').onclick=e=>{
 if((s.clock&&!simple)||s.ended)return
 const box=$('map').getBoundingClientRect(),x=(e.clientX-box.left)*850/box.width,y=(e.clientY-box.top)*540/box.height
 if(simple){
  inspect=simpleSelection(x,y)
  if(clip||s.clock){render();return}
  if(tool)inspect=null
 }
 const near=pt=>Math.max(Math.abs(pt[0]-x),Math.abs(pt[1]-y))<=25
 const j=route.findIndex(pt=>near(point(pt))),i=sites.findIndex(pt=>near(point(pt)))
 notice=''
 if(j>=0){
  const hit=mobile().find(a=>get('pos',a)===j+1)
  if(hit!==undefined&&!tool){
   step('pilot0_'+hit);focus={unit:hit};notice=name(hit)+' selected · '+orderText(hit)
  }else{focus={road:j};tool='move'}
 }else if(i>=0){
  if(!showSites()&&!get('hp',i)&&!get('viewHP',i)&&!cell.graph.mines.includes(i)){notice='Choose Build tower to reveal sites.';focus=null}
  else{focus={site:i};if(get('hp',i))tool=''}
 }else clean()
 render()
}
document.addEventListener('click',e=>{
 const id=e.target.closest('button')?.id
 if(!id)return
 if(id.startsWith('tab')){mode=Number(id.slice(3));if(focus?.unit!==undefined)focus=null;notice='';render();return}
 if(id.startsWith('layer')){
  const k=id.slice(5);layers[k]=!layers[k]
  if(k==='Sites'&&!layers[k])clean()
  render();return
 }
 if(clip)return
 const p=pilot(),i=focus?.site,source=i>=0&&get('hp',i)?i:p
 switch(id){
  case 'build':case 'quickBuild':pickTool('build');break
  case 'move':case 'quickMove':pickTool('move');break
  case 'dismiss':clean();render();break
  case 'confirm':case 'quickConfirm':
   if(i>=0&&get('canbuild',i))plan('build'+i,true)
   else if(focus?.road!==undefined&&get('canAim',p))plan('aim0_'+focus.road)
   break
  case 'queue':if(get('canfrom',source))plan('from'+source,true);break
  case 'repair':if(get('canrepair',source))plan('repair'+source,true);break
  case 'home':plan('aim0_0');break
  case 'cancelJob':plan('clear0');break
  case 'clear':plan('stay0');break
  case 'go':run();break
  case 'speed':speed=speed===1?2:speed===2?4:1;$('speed').textContent='Speed '+speed+'×';break
  case 'paths':paths=paths===false;render();break
  case 'restart':$('reset').returnValue='';$('reset').showModal();break
  case 'undo':if(undo.length){s=read(cell.restore(undo.pop()));clean();render()}break
 }
})
$('reset').onclose=()=>{if($('reset').returnValue==='yes')fresh()}
$('word').onchange=()=>render()
$('deck').onchange=e=>{if(e.target.id==='units'){step('pilot0_'+e.target.value);clean();render()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('reset').open){clean();render()}})
if(simple)setupSimple()
else setupSymbols()
fresh()
requestAnimationFrame(tick)
