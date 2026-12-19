;(()=>{
 const S=Sandbox,$=id=>document.getElementById('sb'+id)
 const map=$('Map'),ctx=map.getContext('2d'),mint='#74efd1',red='#ff9385',gold='#ffda78'
 const labels={hp:'Armor',power:'Attack power',reach:'Reach',rate:'Shots / sec',strategic:'Strategic',speed:'Movement'}
 const storage='relay.sandbox.blueprints.v1'
 const basics=[{name:'Tower',spec:S.tower},{name:'Mob',spec:S.mob},{name:'Core',spec:S.core}]
 const points=n=>n+(n===1?' point':' points')
 const buildCost=x=>S.cost(S.travel(x))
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
 for(const k of [...S.keys,'equipment','cost']){
   const row=node('tr','')
   for(const t of [labels[k]||(k==='cost'?'Send ⚡':'Equipped ⚡'),...[S.mob,S.tower,S.core].map(x=>k==='cost'?buildCost(x):k==='equipment'?S.cost(x):x[k])])
     row.append(node('td',t))
   $('Stats').append(row)
   if(k==='equipment')continue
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
 const value=(b,k)=>k==='cost'?buildCost(b.spec):b.spec[k]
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
     item.append(node('strong',b.name+' · '+buildCost(b.spec)+' ⚡'),node('p',describe(b.spec)),actions)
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
   $('Note').textContent=unit?'Saving is free and stores the applied stats only.':'Save for free. Each copy pays for its equipment.'
   $('Title').textContent=unit?source.name+' · '+unit.hp+' HP':source.name||'New blueprint'
   $('Info').textContent='Equip = 1 unlock + 1 point. Further points cost 1 each. Unequip returns both points and unlock.'
   $('Apply').hidden=!unit
   $('Direct').hidden=$('Advance').hidden=!unit
   $('Direct').textContent=unit?orderName(unit.order)+' · Retarget':''
   $('Direct').onclick=()=>{modal.close();selected=unit;render()}
   $('Advance').onclick=()=>{modal.close();plan(unit)}
   const launch=$('EditFrom')
   $('Reassign').hidden=!unit?.queued
   if(unit?.queued)launch.replaceChildren(...S.sources(player()).map(t=>new Option(sourceName(t),t.id,false,t===unit.source)))
   const selectedSource=()=>unit?.queued?S.sources(player()).find(t=>t.id===+launch.value):undefined
   launch.onchange=update
   const rows=[]
   $('Parts').replaceChildren()
   for(const k of S.keys){
     const line=node('div',''),caption=node('div',labels[k]),fee=node('small','')
     const base=S.basic[k]
     const minus=button('−',()=>{x[k]--;update()}),plus=button('+',()=>{x[k]++;update()}),out=node('output','')
     const remove=button('',()=>{x[k]=base;update()})
     remove.className='sbRemove'
     if(k==='strategic')line.className='sbStrategic'
     minus.ariaLabel='Decrease '+labels[k]
     plus.ariaLabel='Increase '+labels[k]
     remove.ariaLabel='Unequip '+labels[k]
     caption.append(fee)
     line.append(caption,minus,out,plus,remove)
     $('Parts').append(line)
     rows.push(()=>{
       const locked=x[k]===base,next={...x,[k]:x[k]+1}
       line.classList.toggle('sbLocked',locked)
       out.textContent=x[k]
       minus.hidden=remove.hidden=locked
       out.hidden=locked
       plus.disabled=!S.valid(next)
       const value=S.cost(x)-S.cost({...x,[k]:base})
       remove.textContent='Unequip · +'+value+' ⚡'
       plus.textContent=locked?'Equip · '+(S.cost(next)-S.cost(x))+' ⚡':'+'
       fee.textContent=locked?(base?'Base '+base+' · ':'')+'Locked':points(value-1)+' + 1 unlock'
       minus.title='Return '+(value===2?2:1)+' ⚡'
       plus.title=locked?'1 unlock + 1 point':'Add 1 point for 1 energy'
     })
   }
   function update(){
     for(const refresh of rows)refresh()
     const q=unit&&S.quote(g,unit,x,unit.order,selectedSource())
     const move=x.speed?(unit?.queued?'From '+sourceName(selectedSource()):unit?'Ready for orders':'Launches from a Strategic unit'):(unit?'Stays in place':'Travels before settling')
     $('Behavior').textContent=q?.reason|| (q?.reset?'Replaces current order with Hold. ':'')+move+(x.strategic?' · Strategic spawn point':'')
     const bill=$('Bill')
     bill.replaceChildren()
     if(unit){
       const after=player().cash-q.cost
       bill.append(node('strong',player().cash+' ⚡ available'+(q.reason||!q.changed?'':after<0?' · Short '+(-after)+' ⚡':' → '+after+' ⚡ left')))
       const details=[]
       for(const k of S.keys){
         const diff=x[k]-unit.spec[k]
         if(!diff)continue
         const price=Math.abs(S.cost(x)-S.cost({...x,[k]:unit.spec[k]}))
         const unlock=price>Math.abs(diff)
         details.push(labels[k]+' '+(diff>0?'−':'+')+price+' ⚡'+(unlock?' ('+points(Math.abs(diff))+' + 1 unlock)':''))
       }
       const reserve=q.reserve-(unit.spent-S.cost(unit.spec))
       if(reserve)details.push('Settlement reserve '+(reserve>0?'−':'+')+Math.abs(reserve)+' ⚡')
       if(!q.reason&&details.length)bill.append(node('small',details.join(' · ')))
     }else{
       bill.append(node('strong','Build cost '+buildCost(x)+' ⚡'))
       const fees=S.cost(x)-S.points(x),travel=buildCost(x)-S.cost(x)
       bill.append(node('small',points(S.points(x))+(fees?' + '+fees+(fees===1?' unlock':' unlocks'):'')+(travel?' + '+travel+' for travel':'')))
     }
     $('Copy').hidden=!existing
     $('Save').textContent=existing?'Save changes':'Save blueprint'
     $('Save').disabled=!!q?.changed
     if(unit){
       $('Advance').disabled=$('Direct').disabled=q.changed
       $('Apply').disabled=!q.ok
       $('Apply').textContent=!q.changed?'No changes':q.reason?'Check changes':q.refund?'Apply · Return '+q.refund+' ⚡':q.pay?'Apply · Spend '+q.pay+' ⚡':'Apply · No charge'
       $('Note').textContent=q.changed?'Apply changes before saving.':'Saving is free. Copies cost '+buildCost(x)+' ⚡ each.'
     }
   }
   $('Apply').onclick=()=>{
     if(S.edit(g,unit,x)){
       $('Title').textContent=unit.name+' · '+unit.hp+' HP'
       render();update()
       $('Direct').textContent=orderName(unit.order)+' · Retarget'
       $('Note').textContent='Applied. Save a copy for free. Each build costs '+buildCost(x)+' ⚡.'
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
     $('Hint').textContent=storageError?'Device storage unavailable. Saved for this tab only.':'Saved '+name+' · '+buildCost(x)+' ⚡ per build'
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
 const tileName=i=>String.fromCharCode(65+i%15)+(1+Math.floor(i/15))
 const orderName=o=>o.target?(o.target.side?'Attack ':'Follow ')+sourceName(o.target):
   o.cell!=null?(o.kind==='settle'?'Settle ':'Hold ')+tileName(o.cell):o.kind==='advance'?'Advance':'Hold'
 function site(p){
   const x=Math.round(p.x),y=Math.round(p.y)
   return x>=0&&x<15&&y>=0&&y<9?S.cell(x,y):null
 }
 function at(p){
   return g.players.flatMap(team=>team.units).filter(a=>!a.queued&&Math.hypot(p.x-a.x/S.hz,p.y-a.y/S.hz)<.62)
 }
 function plan(b,p){
   const a=b.id&&player().units.includes(b)?b:null
   const cell=p?site(p):null
   const pace=$('SpeedChoice'),launch=$('From'),sources=S.sources(player())
   $('Launch').hidden=!!a||sources.length<2
   $('Pace').hidden=!a
   launch.replaceChildren(...sources.map(t=>new Option(sourceName(t),t.id,false,t===origin)))
   const min=b.spec.speed||1
   pace.replaceChildren(...Array.from({length:11-min},(_,i)=>new Option((i+min)+' tiles/s',i+min)))
   if(p&&cell===null)return
   const targets=p?at(p).filter(t=>t!==a):[]
   const modal=$('Orders'),kind=$('Kind'),loan=$('Loan')

   const options=targets.map(target=>({kind:'track',target}))
   if(p){
     const point={kind:'point',cell},settle={kind:'settle',cell}
     options.push(...(b.spec.speed||a?[point,settle]:[settle,point]))
   }
   options.push({kind:'advance'})
   kind.replaceChildren(...options.map((o,i)=>new Option(orderName(o),i)))
   const loans=a||b.spec.speed?[]:S.loans(b.spec)
   $('Borrow').hidden=!loans.length
   loan.replaceChildren(...loans.map(k=>new Option('−1 '+labels[k],k)))
   let split
   function init(){
     split={[loan.value||'reach']:+pace.value}
     refresh()
   }
   function refresh(){
     const option=options[+kind.value],settle=option.kind==='settle'
     const o=settle?{...option,split:{...split}}:option
     const from=a?.source||a||sources.find(t=>t.id===+launch.value)
     $('Heading').textContent=(a?sourceName(a):b.name)+(from!==a?' from #'+from.id:'')
     const x=a?{...a.spec,speed:+pace.value}:S.travel(b.spec,loan.value)
     const q=a?S.quote(g,a,x,o):S.invoice(x,o),cost=q?.cost??0
     const left=x.speed-Object.values(split).reduce((n,v)=>n+v,0)
     const alloc=$('Allocation')
     alloc.replaceChildren()
     if(settle){
       alloc.append(node('strong','On arrival · '+left+' Movement left to assign'))
       for(const k of S.stats){
         const row=node('div',''),n=split[k]||0
         const minus=button('−',()=>{split[k]=n-1;refresh()})
         const plus=button('+',()=>{split[k]=n+1;refresh()})
         minus.disabled=!n;plus.disabled=!left||!S.valid({...x,[k]:x[k]+n+1})
         minus.ariaLabel='Remove '+labels[k];plus.ariaLabel='Assign '+labels[k]
         row.append(node('span',labels[k]),minus,node('output','+'+n),plus)
         alloc.append(row)
       }
     }
     const goal=o.target?.cell??o.cell??g.players[1].units.find(t=>t.spec.strategic)?.cell
     const path=S.route(g,from,goal)
     const pen=$('Route').getContext('2d')
     draw(performance.now())
     pen.drawImage(map,0,0)
     trace(pen,from,path)
     const end=S.result(x,o),legal=S.legalOrder(g,0,a,x,o)
     const note=o.kind==='advance'?'Seek enemy objectives.':o.target?'Stay in range. Hold if the target falls.':settle?'Stop and transfer Movement once.':'Stay here on arrival. Keep Movement.'
     const extra=a&&x.speed>a.spec.speed?'Movement +'+(x.speed-a.spec.speed)+(a.spec.speed?'':' and 1 unlock')+'. ':!a&&!b.spec.speed&&!loan.value?'Buy extra Movement and unlock for 2 ⚡. ':''
     const reserve=q?.reserve?' Includes '+q.reserve+' ⚡ reserved for settlement.':''
     const back=q?.release?' Returns '+q.release+' ⚡ on arrival.':''
     $('Explain').textContent=extra+note+' Travel at '+x.speed+' tiles/s.'+reserve+back
     if(end)$('Explain').textContent+=' '+player().cash+' ⚡ available → '+(cost>player().cash?'insufficient energy':(player().cash-cost)+' ⚡ left.')
     $('Final').textContent=end?describe(end):'Use − and + to distribute all Movement within stat limits.'
     const ok=$('Confirm')
     ok.disabled=!legal||cost>player().cash
     ok.textContent=!end?'Check allocation':!legal?'Site already claimed':cost>player().cash?'Short '+(cost-player().cash)+' ⚡':orderName(o)+' · '+(cost<0?'Return '+(-cost):cost)+' ⚡'
     ok.onclick=()=>{
       if(a?S.command(g,a,o,x.speed):S.buy(g,0,b.spec,b.name,-1,from,o,loan.value||undefined)){
         modal.close();selected=null;render()
         $('Hint').textContent=b.name+' · '+orderName(o)+' · '+(cost<0?'Return '+(-cost):cost)+' ⚡'
       }
     }
   }
   launch.onchange=refresh
   kind.onchange=loan.onchange=pace.onchange=init
   init();modal.showModal();modal.scrollTop=0
 }
 function trace(pen,from,path){
   pen.save();pen.strokeStyle=gold;pen.lineWidth=7;pen.setLineDash([14,10])
   pen.beginPath();pen.moveTo(...xy(from))
   for(const i of path)pen.lineTo(...xy(S.board[i]))
   pen.stroke();pen.setLineDash([])
   pen.beginPath();pen.arc(...xy(S.board[path.at(-1)]),28,0,2*Math.PI);pen.stroke();pen.restore()
 }
 function tile(b){
   const mobile=b.spec.speed>0
   const el=button((b.spec.strategic?'◉ ':mobile?'● ':'▲ ')+b.name,e=>{
     if(e.detail===0)choose()
   })
   el.title=describe(b.spec)
   el.append(node('span',S.cost(S.travel(b.spec))+' ⚡ · '+(mobile?'Queue':'Send')))
   el.disabled=g.status!==4||!S.canBuy(g,0,b.spec,-1,origin)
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
     plan(b,point(e))
   }
   return el
 }
 map.onpointerdown=e=>{
   if(!e.isPrimary||g.status!==4||e.button!==0)return
   map.setPointerCapture(e.pointerId)
   drag={b:selected||at(point(e)).find(t=>!t.side),x:e.clientX,y:e.clientY}
 }
 map.onpointermove=e=>{
   if(e.isPrimary&&drag?.b&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)preview=point(e)
 }
 map.onpointercancel=()=>{drag=preview=null}
 map.onpointerup=e=>{
   if(!drag||!e.isPrimary)return
   const {b}=drag,p=point(e),moved=preview
   drag=preview=null
   if(selected||moved&&b){selected=null;render();return plan(b,p)}
   if(b)return editor(b)
   if(!moved)plan(basics[0],p)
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
   $('Hint').textContent=done?['','Your last Strategic unit fell.','All rival Strategic units fell.','Both sides lost their last Strategic unit.'][g.status]:!planning?'Gold rings mark Strategic units. Protect at least one.':selected?'Choose a tile or unit for '+selected.name+'.':'Drag a card or unit to a target. Tap a unit to edit.'
   $('Deck').replaceChildren(...[...basics,...books.filter(b=>b.pin)].map(tile))
   const queue=$('Queue')
   queue.replaceChildren()
   if(planning){
     const units=player().units.filter(a=>a.queued)
     if(units.length)queue.append(node('small','Queue · '+units.length))
     for(const [i,a] of units.entries()){
       const order=button((i+1)+' · '+(a.spec.strategic?'◉ ':'')+a.name,()=>editor(a))
       order.append(node('span','From '+sourceName(a.source)),node('small',orderName(a.order)))
       queue.append(order)
     }
     queue.scrollLeft=queue.scrollWidth
     // Stacked survivors can share the same coordinates.
     for(const a of player().units.filter(a=>!a.queued&&player().units.length>1))
       queue.append(button(sourceName(a)+' · '+orderName(a.order),()=>editor(a)))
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
   for(const [i,t] of S.board.entries()){
     const [x,y]=xy(t)
     ctx.fillStyle=i%2?'#152b40':'#14293d'
     ctx.fillRect(x-39,y-39,78,78)
     circle(x,y,selected?5:3,selected?mint:'#486178')
   }
   for(const [x,y,u] of [[0,240,960],[240,480,1200]]){
     line(x,y,u,y,'#071523',18);line(x,y,u,y,'#7393aa',4)
   }
   if(g.status===4)for(const a of player().units){
     if(a.order.cell!=null)circle(...xy(S.board[a.order.cell]),24,gold+'18',gold+'aa')
   }
   if(preview&&drag?.b){
     const b=drag.b,i=site(preview),c=i===null?red:mint
     if(i!==null){
       const from=b.source||(player().units.includes(b)?b:origin)
       trace(ctx,from,S.route(g,from,i))
     }
     circle(px(preview.x),px(preview.y),b.spec.reach*80,c+'18',c+'aa')
     icon(px(preview.x),px(preview.y),b.spec.speed,c,b.spec.strategic)
   }
   const stacks=new Map()
   for(const p of g.players)for(const a of p.units){
     if(!a.hp||a.delay||a.queued)continue
     let [x,y]=xy(a)
     if(a.mobile&&previous.has(a)){
       const before=previous.get(a)
       x=px((before.x+(a.x-before.x)*acc)/S.hz)
       y=px((before.y+(a.y-before.y)*acc)/S.hz)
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
       if(a===origin)circle(x,y,42,null,mint,5)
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
       for(const p of g.players)for(const a of p.units)if(a.mobile&&!a.queued)previous.set(a,{x:a.x,y:a.y})
       S.tick(g,(a,b)=>fx.push({at:xy(a),to:xy(b),time:now,life:170,color:color(a)}),
         a=>fx.push({at:xy(a),time:now,life:500,color:color(a),size:a.spec.strategic?125:48}),
         a=>previous.set(a,{x:a.x,y:a.y}))
       acc--
       if(g.status){
         previous.clear()
         render()
       }else{
         scores()
         funds()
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
