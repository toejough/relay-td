;(()=>{
 const S=Sandbox,$=id=>document.getElementById('sb'+id)
 const map=$('Map'),ctx=map.getContext('2d'),mint='#74efd1',red='#ff9385',gold='#ffda78'
 const labels={hp:'Armor',power:'Attack power',reach:'Reach',rate:'Shots / sec',strategic:'Strategic',speed:'Movement'}
 const storage='relay.sandbox.blueprints.v1'
 const basics=[{name:'Tower',spec:S.tower},{name:'Mob',spec:S.mob},{name:'Core',spec:S.core}]
 const describe=x=>S.keys.filter(k=>x[k]).map(k=>labels[k]+' '+x[k]).join(' · ')
 function node(tag,text){
   const a=document.createElement(tag)
   a.textContent=text
   return a
 }
 function button(text,click){
   const b=node('button',text)
   b.type='button'
   b.onclick=click
   return b
 }
 let books=[],storageError=false
 try{
   books=JSON.parse(localStorage.getItem(storage)||'[]').map(b=>({...b,spec:{strategic:0,...b.spec}})).filter(b=>typeof b.name==='string'&&
     typeof b.id==='string'&&S.valid(b.spec,b.spec?.speed>0))
 }catch{storageError=true}
 const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
 function persist(){
   try{localStorage.setItem(storage,JSON.stringify(books));storageError=false}
   catch{storageError=true}
   list()
   render()
 }
 const player=()=>g.players[0]
 let g,origin,active=false,selected,drag,preview,fx=[],previous=new Map(),rate=1,acc=0,lastTime=0,frameId
 let budget=[40,15]
 function reset(){
   g=S.setup(...budget)
   origin=null
   selected=preview=drag=null
   fx=[];previous.clear();acc=0
   render()
 }
 for(const b of document.querySelectorAll('#sb [data-close]'))b.onclick=()=>b.closest('dialog').close()
 $('Budget').onclick=()=>{
   $('Initial').value=budget[0];$('Income').value=budget[1]
   $('Settings').showModal()
 }
 $('Funds').onsubmit=e=>{
   e.preventDefault()
   budget=[$('Initial').valueAsNumber,$('Income').valueAsNumber]
   $('Settings').close()
   reset()
 }
 $('Reset').onclick=reset
 $('Speed').onclick=()=>{
   rate=rate===1?3:rate===3?10:1
   $('Speed').textContent=rate+'×'
 }
 $('Go').onclick=()=>{
   if(g.status!==4)return reset()
   selected=preview=drag=null
   S.start(g)
   lastTime=performance.now();acc=0
   render()
 }
 for(const k of [...S.keys,'cost']){
   const row=node('tr','')
   for(const t of [labels[k]||'Total',...[S.mob,S.tower,S.core].map(x=>k==='cost'?S.cost(x):x[k])])
     row.append(node('td',t))
   $('Stats').append(row)
   for(const key of ['Sort','Filter'])$(key).add(new Option(labels[k]||'Cost',k))
 }
 $('Sort').add(new Option('Name','name'),0)
 $('Sort').value='name'
 $('Filter').value='cost'
 let order=1
 $('Dir').onclick=()=>{
   order=-order
   $('Dir').textContent=order===1?'Ascending ↑':'Descending ↓'
   list()
 }
 for(const k of ['Sort','Search','Filter','Compare','Limit'])$(k).oninput=list
 const value=(b,k)=>k==='cost'?S.cost(b.spec):b.spec[k]
 function list(){
   const dest=$('List'),q=$('Search').value.toLowerCase().trim(),k=$('Filter').value
   const limit=$('Limit').valueAsNumber,sort=$('Sort').value
   dest.replaceChildren()
   const results=books.filter(b=>{
     const v=value(b,k)
     const op=$('Compare').value
     const matches=Number.isNaN(limit)||(op==='≥'?v>=limit:op==='≤'?v<=limit:v===limit)
     return matches&&(b.name+' '+(b.spec.speed?'mob speed ':'tower ')+describe(b.spec)).toLowerCase().includes(q)
   }).sort((a,b)=>order*(sort==='name'?a.name.localeCompare(b.name):value(a,sort)-value(b,sort)))
   if(storageError)dest.append(node('p','Storage unavailable. Changes last only in this tab.'))
   if(!results.length)dest.append(node('p',books.length?'No matching designs.':'Create a design here or save one from the board. Pinned designs appear in your deck.'))
   for(const b of results){
     const item=node('article',''),actions=node('div','')
     actions.className='row'
     actions.append(button(b.pin?'Unpin':'Pin',()=>{b.pin=!b.pin;persist()}),
       button('Edit',()=>editor(null,b)),button('Duplicate',()=>editor(null,b,true)),
       button('Delete',()=>{
         if(confirm('Delete “'+b.name+'” from this device?')){
           books=books.filter(x=>x!==b)
           persist()
         }
       }))
     item.append(node('strong',b.name+' · '+S.cost(b.spec)+' ⚡'),node('p',describe(b.spec)),actions)
     dest.append(item)
   }
 }
 $('Books').onclick=()=>{list();$('Library').showModal()}
 $('New').onclick=()=>editor(null,{spec:S.basic})
 function editor(unit,source=unit,duplicate=false){
   const modal=$('Editor'),x={...source.spec}
   const existing=!unit&&source.id&&!duplicate?source:null
   $('Name').value=duplicate?source.name.slice(0,31)+' copy':existing?source.name:''
   $('Name').setCustomValidity('')
   $('Name').oninput=()=>$('Name').setCustomValidity('')
   $('Note').textContent=unit?'Saving is free and stores the applied stats only.':'Design for free. Each build costs the sum of its stats.'
   $('Title').textContent=unit?source.name+' · '+unit.hp+' HP':source.name||'New blueprint'
   $('Info').textContent=unit?'First change to each stat costs 1 extra on this unit.':'Each point costs 1 energy when you build.'
   $('Apply').hidden=!unit
   const rows=[]
   $('Parts').replaceChildren()
   for(const k of S.keys){
     const line=node('div',''),caption=node('div',labels[k]),fee=node('small','')
     const minus=button('−',()=>{x[k]--;update()}),plus=button('+',()=>{x[k]++;update()}),out=node('output','')
     if(k==='strategic')line.className='sbStrategic'
     minus.ariaLabel='Decrease '+labels[k]
     plus.ariaLabel='Increase '+labels[k]
     caption.append(fee)
     line.append(caption,minus,out,plus)
     $('Parts').append(line)
     rows.push(()=>{
       out.textContent=x[k]
       minus.disabled=unit?x[k]<=unit.spec[k]:!S.valid({...x,[k]:x[k]-1})
       const next={...x,[k]:x[k]+1}
       plus.disabled=!S.valid(next)
       fee.textContent=k==='strategic'&&x[k]?'Counts for survival':plus.disabled?'Maximum':unit?'Next +'+(S.quote(g,unit,next).cost-S.quote(g,unit,x).cost)+' ⚡':'+1 ⚡'
     })
   }
   function update(){
     for(const refresh of rows)refresh()
     const q=unit&&S.quote(g,unit,x)
     const move=x.speed?(unit?.queued?'From '+sourceName(unit.source):unit?'Moves from here':'Launches from a Strategic unit'):(unit?'Stays in place':'Place on a +')
     $('Behavior').textContent=move+' · '+(x.strategic?'Spawn point when deployed':'Lose your last Strategic unit and you lose.')
     $('Bill').textContent='Build cost '+S.cost(x)+' ⚡'+(unit?' · Available '+player().cash+' ⚡':'')
     $('Copy').hidden=!existing
     $('Save').textContent=existing?'Save changes':'Save blueprint'
     $('Save').disabled=!!q?.cost
     if(unit){
       $('Apply').disabled=!q.ok
       $('Apply').textContent=q.cost?'Apply · '+q.cost+' ⚡'+(q.cost>player().cash?' · Short '+(q.cost-player().cash):''):'No changes'
       $('Note').textContent=q.cost?'Apply changes before saving.':'Free to save. Copies start with fresh modification fees.'
     }
   }
   $('Apply').onclick=()=>{
     if(S.edit(g,unit,x)){
       $('Title').textContent=unit.name+' · '+unit.hp+' HP'
       render();update()
       $('Note').textContent='Applied. Name this design to save it for free.'
       modal.querySelector('[data-close]').textContent='Done'
     }
   }
   function save(copy){
     const input=$('Name'),name=input.value.trim()
     input.setCustomValidity(!name?'Enter a name':books.some(b=>(copy||b!==existing)&&b.name.toLowerCase()===name.toLowerCase())?'Choose a different name':'')
     if(!input.reportValidity()||$('Save').disabled)return
     if(existing&&!copy)Object.assign(existing,{name,spec:{...x}})
     else books.push({id:id(),name,spec:{...x},pin:true})
     selected=null
     $('Search').value=$('Limit').value=''
     modal.close()
     persist()
     $('Hint').textContent=storageError?'Device storage unavailable. Saved for this tab only.':'Saved '+name+' · '+S.cost(x)+' ⚡ per build'
   }
   $('SaveForm').onsubmit=e=>{e.preventDefault();save(false)}
   $('Copy').onclick=()=>save(true)
   modal.querySelector('[data-close]').textContent='Cancel'
   update()
   modal.showModal()
   modal.scrollTop=0
 }
 const sourceName=a=>'#'+a.id+' '+a.name
 $('Source').onchange=()=>{
   origin=S.sources(player()).find(a=>a.id===Number($('Source').value))
   selected=null
   render()
 }
 function sourceAt(p){
   let nearest=null,distance=.72
   for(const a of S.sources(player())){
     const d=Math.hypot(p.x-a.x/S.hz,p.y-a.y/S.hz)
     if(d<distance||d===distance&&a===origin){nearest=a;distance=d}
   }
   return nearest
 }
 function deploy(b,index,source=origin){
   const a=S.buy(g,0,b.spec,b.name,index,source)
   selected=preview=null
   render()
   if(a)$('Hint').textContent=a.mobile?'Queued '+a.name+' from '+sourceName(a.source):'Placed '+a.name+' · Tap it on the board to edit.'
 }
 function point(e){
   const r=map.getBoundingClientRect()
   return {x:15*(e.clientX-r.left)/r.width-.5,y:9*(e.clientY-r.top)/r.height-.5}
 }
 function site(p){
   return Lane.sites[0].findIndex(t=>Math.hypot(t.x-p.x,t.y-p.y)<.62)
 }
 function destination(b,p){
   if(b.spec.speed)return sourceAt(p)
   const i=site(p)
   return i>=0&&S.canBuy(g,0,b.spec,i)?i:null
 }
 function tile(b){
   const mobile=b.spec.speed>0
   const el=button((b.spec.strategic?'◉ ':mobile?'● ':'▲ ')+b.name,e=>{
     if(e.detail===0)choose()
   })
   el.title=describe(b.spec)
   el.append(node('span',S.cost(b.spec)+' ⚡ · '+(mobile?'Queue':'Place')))
   el.disabled=g.status!==4||!(mobile?S.canBuy(g,0,b.spec,-1,origin):Lane.sites[0].some((_,i)=>S.canBuy(g,0,b.spec,i)))
   el.setAttribute('aria-pressed',b===selected)
   el.oncontextmenu=e=>e.preventDefault()
   function choose(){
     if(mobile)return deploy(b,-1)
     selected=selected===b?null:b
     render()
   }
   el.onpointerdown=e=>{
     if(e.button!==0||!e.isPrimary)return
     el.setPointerCapture(e.pointerId)
     drag={x:e.clientX,y:e.clientY,b}
   }
   el.onpointermove=e=>{
     if(!drag||drag.b!==b||!e.isPrimary)return
     if(preview||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)preview=point(e)
   }
   el.onpointercancel=()=>{drag=preview=null}
   el.onpointerup=e=>{
     if(!drag||drag.b!==b||!e.isPrimary)return
     const moved=preview||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7
     drag=preview=null
     if(!moved)return choose()
     const i=destination(b,point(e))
     if(i===null)return
     if(mobile)deploy(b,-1,i)
     else deploy(b,i)
   }
   return el
 }
 map.onclick=e=>{
   if(g.status!==4)return
   const p=point(e),i=site(p)
   const a=player().units.find(t=>!t.queued&&Math.hypot(p.x-t.x/S.hz,p.y-t.y/S.hz)<.57)
   if(a){selected=null;render();return editor(a)}
   if(selected&&i>=0)return deploy(selected,i)
   if(i>=0&&S.canBuy(g,0,S.tower,i))return deploy(basics[0],i)
   selected=null;render()
 }
 function scores(){
   for(const p of g.players){
     const count=S.objectives(p)
     const hp=p.units.reduce((n,a)=>n+a.spec.strategic*a.hp,0)
     $(p.side?'Other':'Own').textContent=(p.side?'Rival':'You')+' ◉ '+count+' · '+hp+' HP'
   }
 }
 function funds(){
   $('Cash').textContent=player().cash+' ⚡ (+'+budget[1]+')'
   $('Refund').hidden=!player().refund
   $('Refund').textContent='Spawn point lost · '+player().refund+' ⚡ refunded for canceled orders'
 }
 function render(){
   const planning=g.status===4,done=g.status>0&&!planning
   $('Round').textContent=done?['','Defeat','Victory','Draw'][g.status]:'Wave '+g.round
   scores()
   funds()
   $('Origin').hidden=!planning
   if(planning){
     const choices=S.sources(player())
     if(!choices.includes(origin))origin=choices[0]
     $('Source').replaceChildren(...choices.map(a=>new Option(sourceName(a),a.id,false,a===origin)))
     $('Source').disabled=choices.length===1
   }
   $('Go').disabled=!g.status
   $('Go').textContent=done?'Play again':planning?'Start wave':'In motion'
   $('Books').disabled=!g.status
   $('Hint').textContent=done?['','Your last Strategic unit fell.','All rival Strategic units fell.','Both sides lost their last Strategic unit.'][g.status]:!planning?'Gold rings mark Strategic units. Protect at least one.':selected?'Tap a + to place '+selected.name+'.':'Tap a unit to edit. Drag a mobile card to a gold ring to spawn there.'
   $('Deck').replaceChildren(...[...basics,...books.filter(b=>b.pin)].map(tile))
   const queue=$('Queue')
   queue.replaceChildren()
   if(planning){
     const units=player().units.filter(a=>a.queued)
     if(units.length)queue.append(node('small','Queue · '+units.length))
     for(const [i,a] of units.entries()){
       const order=button((i+1)+' · '+(a.spec.strategic?'◉ ':'')+a.name,()=>editor(a))
       order.append(node('span','From '+sourceName(a.source)))
       queue.append(order)
     }
     queue.scrollLeft=queue.scrollWidth
     // Stacked survivors can share the same coordinates.
     for(const a of player().units.filter(a=>a.mobile&&!a.queued))
       queue.append(button('Edit '+a.name,()=>editor(a)))
   }
 }
 const px=v=>40+v*80, color=a=>a.side?red:mint
 function circle(x,y,r,fill,stroke,width=3){
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
 }
 function line(x,y,u,v,c,w){
   ctx.strokeStyle=c;ctx.lineWidth=w
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 }
 const xy=a=>[px(a.x/S.hz),px(a.y/S.hz)]
 function icon(x,y,mobile,c,objective=false){
   ctx.fillStyle=c
   if(mobile&&!objective)return circle(x,y,17,c,'#0a1b2a',4)
   ctx.beginPath()
   ctx.moveTo(x,y-25)
   if(objective){
     ctx.lineTo(x+25,y);ctx.lineTo(x,y+25);ctx.lineTo(x-25,y)
   }else{
     ctx.lineTo(x+22,y+17);ctx.lineTo(x-22,y+17)
   }
   ctx.closePath();ctx.fill()
 }
 function draw(now){
   ctx.fillStyle='#0e1e30';ctx.fillRect(0,0,1200,720)
   ctx.lineJoin=ctx.lineCap='round'
   ctx.beginPath()
   for(const p of Lane.route)ctx.lineTo(px(p.x),px(p.y))
   ctx.strokeStyle='#274157';ctx.lineWidth=62;ctx.stroke()
   ctx.strokeStyle='#0a1725';ctx.lineWidth=56;ctx.stroke()
   ctx.strokeStyle='#547088';ctx.lineWidth=2;ctx.setLineDash([7,16]);ctx.stroke();ctx.setLineDash([])
   for(const [i,t] of Lane.sites[0].entries()){
     if(player().units.some(a=>a.join&&a.index===i))continue
     const x=px(t.x),y=px(t.y),c=selected?mint:'#75a7b9'
     circle(x,y,24,'#163248',c,2)
     line(x-10,y,x+10,y,c,4);line(x,y-10,x,y+10,c,4)
   }
   const hover=preview&&drag?destination(drag.b,preview):null
   if(preview&&drag){
     const x=px(preview.x),y=px(preview.y),b=drag.b,c=hover===null?red:mint
     circle(x,y,b.spec.reach*80,c+'18',c+'aa')
     icon(x,y,b.spec.speed,c,b.spec.strategic)
   }
   const stacks=new Map()
   for(const p of g.players)for(const a of p.units){
     if(!a.hp||a.delay||a.queued)continue
     let [x,y]=xy(a)
     if(a.mobile&&previous.has(a)){
       const before=previous.get(a)
       const t=before.step+(a.step-before.step)*acc
       const join=before.join+(a.join-before.join)*acc
       ;[x,y]=xy(S.location(a,t,join))
     }
     const key=x+','+y
     const count=stacks.get(key)||0
     stacks.set(key,count+1)
     x+=Math.min(count,4)*9
     const c=color(a)
     if(!g.status&&!a.mobile&&a.charge<S.hz){
       ctx.beginPath()
       ctx.arc(x,y,a.spec.strategic?39:28,-Math.PI/2,2*Math.PI*a.charge/S.hz-Math.PI/2)
       ctx.strokeStyle=c+'aa';ctx.lineWidth=3;ctx.stroke()
     }
     if(a.spec.strategic)circle(x,y,34,'#102538',gold,5)
     icon(x,y,a.mobile,c,a.spec.strategic)
     if(g.status===4&&!a.side&&a.spec.strategic){
       if(a===(preview&&drag?.b.spec.speed?hover:origin))circle(x,y,42,null,mint,5)
       const label=String(a.id)
       ctx.font='bold 32px system-ui'
       const w=Math.max(40,ctx.measureText(label).width+12)
       ctx.fillStyle=gold
       ctx.beginPath();ctx.roundRect(x-w/2,y+21,w,36,10);ctx.fill()
       ctx.fillStyle='#102538';ctx.textAlign='center';ctx.fillText(label,x,y+51)
     }
     if(a.max>1){
       const top=y-(a.spec.strategic?46:34)
       line(x-19,top,x+19,top,'#30485a',6)
       line(x-19,top,x-19+38*a.hp/a.max,top,c,6)
     }
   }
   fx=fx.filter(f=>now-f.time<f.life)
   for(const f of fx){
     const t=(now-f.time)/f.life
     ctx.globalAlpha=1-t
     if(f.to){
       line(...f.at,...f.to,f.color,8);line(...f.at,...f.to,'#fff',2)
     }else circle(...f.at,(.25+t)*f.size,null,f.color,7)
   }
   ctx.globalAlpha=1
 }
 function frame(now){
   const delta=Math.max(0,Math.min(100,now-lastTime))
   lastTime=now
   if(!g.status&&!$('Settings').open){
     acc+=delta*rate*S.hz/1000
     while(acc>=1&&!g.status){
       previous.clear()
       for(const p of g.players)for(const a of p.units)if(a.mobile&&!a.queued)previous.set(a,{step:a.step,join:a.join})
       S.tick(g,(a,b)=>fx.push({at:xy(a),to:xy(b),time:now,life:170,color:color(a)}),
         a=>fx.push({at:xy(a),time:now,life:500,color:color(a),size:a.spec.strategic?125:48}),
         a=>previous.set(a,{step:a.step,join:a.join}))
       acc--
       if(g.status){
         previous.clear()
         render()
       }else{
         scores()
         if(player().refund)funds()
       }
     }
   }
   draw(now)
   frameId=requestAnimationFrame(frame)
 }
 function open(on){
   if(on===active||planning||timelineRun)return
   active=on
   document.body.classList.toggle('sandboxing',on)
   document.getElementById('sb').hidden=!on
   $('Mode').setAttribute('aria-pressed',on)
   if(on){
     if(auto)setAuto(false)
     cancelDrag()
     for(const k of ['attacker','defender'])document.getElementById(k).setAttribute('aria-pressed',false)
     if(!g)reset()
     lastTime=performance.now()
     frameId=requestAnimationFrame(frame)
     scrollTo(0,0)
   }else{
     cancelAnimationFrame(frameId)
     drag=preview=null
     document.getElementById(liveAttack?'attacker':'defender').setAttribute('aria-pressed',true)
   }
 }
 $('Mode').onclick=()=>open(true)
 for(const k of ['attacker','defender','duelMode','frontMode'])document.getElementById(k).addEventListener('click',()=>open(false),true)
 if(location.hash==='#sandbox')open(true)
})()
