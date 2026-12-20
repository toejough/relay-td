;(()=>{
 const S=Sandbox,$=id=>document.getElementById('sb'+id)
 const map=$('Map'),ctx=map.getContext('2d'),mint='#74efd1',red='#ff9385',gold='#ffda78'
 const labels={hp:'Armor',power:'Attack power',reach:'Reach',rate:'Shots / sec',strategic:'Strategic',speed:'Movement'}
 const storage='relay.sandbox.blueprints.v1'
 const basics=[{name:'Tower',spec:S.towerTravel,arrival:S.tower},{name:'Mob',spec:S.mob},{name:'Core',spec:S.core}]
 const points=n=>n+(n===1?' point':' points')
 const buildCost=x=>S.valid(x)?S.cost(x):0
 const price=b=>S.invoice(b.spec,b)?.total??0
 const priceLabel=b=>{
   const q=S.invoice(b.spec,b)
   return q.total+' ⚡'+(q.release?' · +'+q.release+' on arrival':'')
 }
 const summary=b=>b.arrival?'In transit · '+describe(b.spec)+' → On arrival · '+describe(b.arrival):describe(b.spec)
 function energyChange(slot,diff){
   const signed=n=>(n>0?'+':'−')+Math.abs(n)
   return [slot?signed(slot)+' equip':'',diff?signed(diff)+' power':''].filter(Boolean).join(' · ')+' ⚡'
 }
 const weapon=x=>S.armed(x)?'Armed':'Unarmed · needs '+['power','reach','rate'].filter(k=>!x[k]).map(k=>labels[k]).join(', ')
 const describe=x=>S.keys.filter(k=>S.equipped(x,k)).map(k=>labels[k]+' '+(x[k]||'inactive')).join(' · ')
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
     typeof b.id==='string'&&S.valid(b.spec)&&(!('arrival' in b)||(b.spec.speed>0&&S.valid(b.arrival))))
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
 let customize=false,lastUnit=null
 const history=[]
 function clearSelection(){
   selected=preview=drag=null
   customize=false
 }
 function change(apply){
   if(g.status!==4)return
   // Clone the whole graph together so references to sources and targets survive Undo.
   const before=structuredClone({g,origin,lastUnit})
   const unit=apply()
   if(!unit)return
   history.push(before)
   lastUnit=unit
   clearSelection()
   render()
   return unit
 }
 $('Undo').onclick=()=>{
   if(g.status!==4||!history.length)return
   const prior=history.pop()
   g=prior.g;origin=prior.origin;lastUnit=prior.lastUnit
   previous.clear();fx=[]
   clearSelection();render()
 }
 $('Customize').onclick=()=>{customize=!customize;render()}
 $('Cancel').onclick=()=>{clearSelection();render()}
 $('Edit').onclick=()=>{
   const a=selected||lastUnit
   if(!player().units.includes(a))return
   clearSelection();render();editor(a)
 }
 function reset(){
   g=S.setup(...budget)
   origin=null
   clearSelection();history.length=0;lastUnit=null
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
   clearSelection();history.length=0;lastUnit=null
   S.start(g)
   lastTime=performance.now();acc=0
   render()
 }
 for(const k of [...S.keys,'equipment','cost']){
   const row=node('tr','')
   for(const t of [labels[k]||(k==='cost'?'Blueprint ⚡':'Movement needed ⚡'),...[S.mob,S.tower,S.core].map(x=>k==='cost'?buildCost(x):k==='equipment'?S.movementGap(x):x[k])])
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
 const value=(b,k)=>k==='cost'?price(b):(b.arrival??b.spec)[k]
 function list(){
   const dest=$('List'),q=$('Search').value.toLowerCase().trim(),k=$('Filter').value
   const limit=$('Limit').valueAsNumber,sort=$('Sort').value
   dest.replaceChildren()
   const results=books.filter(b=>{
     const v=value(b,k)
     const op=$('Compare').value
     const matches=Number.isNaN(limit)||(op==='≥'?v>=limit:op==='≤'?v<=limit:v===limit)
     return matches&&(b.name+' '+(b.spec.speed?'mob speed ':'tower ')+summary(b)).toLowerCase().includes(q)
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
     item.append(node('strong',b.name+' · '+priceLabel(b)),node('p',summary(b)),actions)
     dest.append(item)
   }
 }
 $('Books').onclick=()=>{list();$('Library').showModal()}
 $('New').onclick=()=>editor(null,{spec:S.empty})
 function editor(unit,source=unit,duplicate=false){
   const modal=$('Editor'),draft={spec:{...source.spec}}
   if(!unit&&source.arrival)draft.arrival={...source.arrival}
   let x=draft.spec
   const tabs=[$('TransitTab'),$('ArrivalTab')]
   const parts=$('Parts')
   $('Configuration').textContent=unit?'Current equipment':'Single configuration'
   $('AddArrival').hidden=!!unit
   $('AddArrival').onclick=()=>{
     draft.arrival={...draft.spec}
     selectStage(S.movementGap(draft.spec)?0:1)
   }
   function selectStage(i){
     x=i?draft.arrival:draft.spec
     update()
     tabs[i].focus({preventScroll:true})
   }
   tabs.forEach((tab,i)=>{
     tab.onclick=()=>selectStage(i)
     tab.onkeydown=e=>{
       if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
       e.preventDefault()
       selectStage(e.key==='Home'?0:e.key==='End'?1:1-i)
     }
   })
   function showStages(){
     $('Single').hidden=!!draft.arrival
     $('StageTabs').hidden=!draft.arrival
     if(!draft.arrival){
       parts.removeAttribute('role')
       parts.removeAttribute('aria-labelledby')
       return
     }
     parts.setAttribute('role','tabpanel')
     tabs.forEach((tab,i)=>{
       const spec=i?draft.arrival:draft.spec
       tab.textContent=(i?'On arrival':'In transit')+' · '+S.cost(spec)+' ⚡'
       tab.setAttribute('aria-selected',String(x===spec))
       tab.tabIndex=x===spec?0:-1
       if(x===spec)parts.setAttribute('aria-labelledby',tab.id)
     })
   }
   const existing=!unit&&source.id&&!duplicate?source:null
   $('Name').value=duplicate?source.name.slice(0,31)+' copy':existing?source.name:''
   $('Name').setCustomValidity('')
   $('Name').oninput=()=>$('Name').setCustomValidity('')
   $('Title').textContent=unit?source.name+' · '+unit.hp+' HP':source.name||'New blueprint'
   $('Info').textContent='Equip for 1 ⚡, then + to power. Each point costs 1 ⚡. Yellow means equipped but inactive.'
   $('Apply').hidden=!unit
   $('Journey').hidden=!unit?.order.arrival
   $('Journey').onclick=()=>{modal.close();plan(unit,null,true)}
   $('Direct').hidden=$('Advance').hidden=!unit
   $('Direct').textContent=unit?orderName(unit.order)+' · Retarget':''
   $('Direct').onclick=()=>{modal.close();selected=unit;customize=true;render()}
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
     const adjust=delta=>{Object.assign(x,S.adjust(x,k,delta));update()}
     const minus=button('−',()=>adjust(-1)),plus=button('+',()=>adjust(1)),out=node('output','')
     const remove=button('',()=>adjust(0))
     remove.className='sbRemove'
     if(k==='strategic')line.className='sbStrategic'
     minus.ariaLabel='Decrease '+labels[k]
     plus.ariaLabel='Increase '+labels[k]
     remove.ariaLabel='Unequip '+labels[k]
     caption.append(fee)
     line.append(caption,minus,out,plus,remove)
     $('Parts').append(line)
     rows.push(()=>{
       const locked=!S.equipped(x,k),next=S.adjust(x,k,1)
       line.classList.toggle('inactive',!locked&&!x[k])
       minus.disabled=!x[k]
       line.classList.toggle('sbLocked',locked)
       out.textContent=x[k]
       minus.hidden=remove.hidden=locked
       out.hidden=locked
       plus.disabled=!S.valid(next)
       const value=S.cost(x)-S.cost(S.adjust(x,k,0))
       remove.textContent='Unequip · +'+value+' ⚡'
       plus.textContent=locked?'Equip · '+(S.cost(next)-S.cost(x))+' ⚡':'+'
       fee.textContent=locked?'Unequipped':!x[k]?'Inactive · + to power':points(value-1)+' + 1 slot'
       minus.title='Return 1 ⚡'
       plus.title=locked?'Equip unpowered for 1 energy':'Add 1 point for 1 energy'
     })
   }
   function update(){
     showStages()
     for(const refresh of rows)refresh()
     const q=unit&&S.quote(g,unit,x,unit.order,selectedSource())
     const valid=S.valid(x)
     const ready=!draft.arrival||(S.valid(draft.spec,true)&&S.valid(draft.arrival))
     const move=draft.arrival?(x===draft.spec?'In transit':x.speed?'Arrives mobile':'Stops and blocks'):x.speed?(unit?.queued?'From '+sourceName(selectedSource()):unit?'Ready for orders':'Launches from a Strategic unit'):(unit?'Stays in place':'Travels from a Strategic unit')
     $('Behavior').textContent=q?.reason|| (unit?.order.arrival&&!q?.reset?'Editing travel only. ':'')+ (q?.reset?'Cancels the current destination. ':'')+move+(x.strategic?' · Strategic spawn point':'')
     if(!valid)$('Behavior').textContent='Equip at least one capability.'
     else if(!q?.reason)$('Behavior').textContent+=' · '+(unit?q.hp:S.health(x))+' HP · '+weapon(x)
     const bill=$('Bill')
     bill.replaceChildren()
     if(unit){
       const after=player().cash-q.cost
       bill.append(node('strong',player().cash+' ⚡ available'+(q.reason||!q.changed?'':after<0?' · Short '+(-after)+' ⚡':' → '+after+' ⚡ left')))
       const details=[]
       for(const k of S.keys){
         const diff=x[k]-unit.spec[k]
         const slot=S.equipped(x,k)-S.equipped(unit.spec,k)
         if(!diff&&!slot)continue
         details.push(labels[k]+' '+energyChange(slot,diff))
       }
       const reserve=(q.reserve??0)-(unit.spent-S.cost(unit.spec))
       if(reserve)details.push('Arrival reserve '+(reserve>0?'+':'−')+Math.abs(reserve)+' ⚡')
       if(!q.reason&&details.length)bill.append(node('small',details.join(' · ')))
     }else if(draft.arrival){
       bill.append(node('strong',ready?'Build cost '+priceLabel(draft):
         !S.valid(draft.spec,true)?'Power Movement in transit.':'Equip a capability on arrival.'))
     }else{
       bill.append(node('strong','Build cost '+buildCost(x)+' ⚡'))
       const fees=S.cost(x)-S.points(x),gap=valid?S.movementGap(x):0
       bill.append(node('small',points(S.points(x))+(fees?' + '+fees+(fees===1?' slot':' slots'):'')+(gap?' · Movement needs '+gap+' ⚡':'')))
     }
     $('Copy').hidden=!existing
     if(!unit)$('Note').textContent=draft.arrival?'Choose a destination when deploying.':'Save for free. Each copy pays for its equipment.'
     $('Save').textContent=draft.arrival?'Save both stages':existing?'Save changes':'Save blueprint'
     $('Save').disabled=!ready||!valid||!!q?.changed
     $('Copy').disabled=!ready||!valid
     if(unit){
       $('Journey').hidden=!unit.order.arrival
       $('Journey').disabled=$('Advance').disabled=$('Direct').disabled=q.changed
       $('Apply').disabled=!q.ok
       $('Apply').textContent=!q.changed?'No changes':q.reason?'Check changes':q.refund?'Apply · Return '+q.refund+' ⚡':q.pay?'Apply · Spend '+q.pay+' ⚡':'Apply · No charge'
       const design=S.blueprint(unit)
       $('Note').textContent=q.changed?'Apply changes before saving.':(design.arrival?'Saves transit and arrival. ':'Saving is free. ')+'Each copy costs '+priceLabel(design)+'.'
     }
   }
   $('Apply').onclick=()=>{
     if(change(()=>S.edit(g,unit,x,unit.order,selectedSource())&&unit)){
       $('Title').textContent=unit.name+' · '+unit.hp+' HP'
       update()
       $('Direct').textContent=orderName(unit.order)+' · Retarget'
       modal.querySelector('[data-close]').textContent='Done'
     }
   }
   function save(copy){
     const input=$('Name'),name=input.value.trim()
     input.setCustomValidity(!name?'Enter a name':books.some(b=>(copy||b!==existing)&&b.name.toLowerCase()===name.toLowerCase())?'Choose a different name':'')
     if(!input.reportValidity()||$('Save').disabled)return
     const design=unit?S.blueprint(unit):draft
     if(existing&&!copy)Object.assign(existing,{name,...design})
     else books.push({id:id(),name,...design,pin:true})
     selected=null
     $('Search').value=$('Limit').value=''
     modal.close()
     persist()
     $('Hint').textContent=storageError?'Device storage unavailable. Saved for this tab only.':'Saved '+name+' · '+priceLabel(design)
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
 function commit(a,b,spec,order,from=origin){
   return change(()=>a?(S.command(g,a,order,spec)&&a):S.buy(g,0,spec,b.name,-1,from,order))
 }
 function destination(p){
   const cell=site(p)
   return player().units.find(a=>a.order.cell===cell)
 }
 function quickOrder(b,p){
   const a=player().units.includes(b)?b:null
   const design=a?S.relocation(a):b
   const arrival=design.arrival??design.spec
   const targets=at(p).filter(t=>t!==a)
   const target=targets.length===1&&(arrival.speed||targets[0].side)?targets[0]:null
   const order=target?{kind:'track',target,arrival}:{kind:'point',cell:site(p),arrival}
   return {a,design,order}
 }
 function drop(b,p){
   if(g.status!==4||site(p)===null)return
   const {a,design,order}=quickOrder(b,p)
   if(customize||S.movementGap(design.spec)){
     // Manual design starts with the stationary Tower so the player can
     // choose any funding source instead of inheriting the quick preset.
     clearSelection();render()
     return plan(b===basics[0]?{name:b.name,spec:S.tower}:b,p)
   }
   if(!commit(a,b,design.spec,order)){
     render()
     $('Hint').textContent='Cannot place here. Choose another tile.'
     return
   }
   $('Hint').textContent=b.name+' · '+orderName(order)+(order.target?'':' · Drag marker to move.')
 }
 function point(e){
   const r=map.getBoundingClientRect()
   return {x:15*(e.clientX-r.left)/r.width-.5,y:9*(e.clientY-r.top)/r.height-.5}
 }
 const tileName=i=>String.fromCharCode(65+i%15)+(1+Math.floor(i/15))
 const orderName=o=>o.target?(o.target.side?'Attack ':'Follow ')+sourceName(o.target):
   o.cell!=null?'Move to '+tileName(o.cell):o.kind==='advance'?'Advance':'No destination'
 function site(p){
   const x=Math.round(p.x),y=Math.round(p.y)
   return x>=0&&x<15&&y>=0&&y<9?S.cell(x,y):null
 }
 function at(p){
   return g.players.flatMap(team=>team.units).filter(a=>!a.queued&&Math.hypot(p.x-a.x/S.hz,p.y-a.y/S.hz)<.62)
 }
 function plan(b,p,resume=false){
   const a=player().units.includes(b)?b:null
   const cell=p?site(p):null
   if(p&&cell===null)return
   const launch=$('From'),sources=S.sources(player())
   $('Launch').hidden=!!a||sources.length<2
   launch.replaceChildren(...sources.map(t=>new Option(sourceName(t),t.id,false,t===origin)))
   const modal=$('Orders'),kind=$('Kind')
   const options=resume?[a.order]:p?at(p).filter(t=>t!==a).map(target=>({kind:'track',target})):[]
   if(p)options.push({kind:'point',cell})
   options.push({kind:'advance'})
   kind.replaceChildren(...options.map((o,i)=>new Option(orderName(o),i)))
   const start=b.spec
   const x={...start}
   let arrival=false
   // Existing plans own both stages. New plans inherit transit per capability
   // until the player edits that capability on the arrival screen.
   const planned=resume?a.order.arrival:a?.order.arrival??b.arrival
   const end={...(planned??x)}
   const overrides=new Set()
   const grid=$('Allocation'),rows=[]
   grid.replaceChildren()
   const head=node('div','')
   const before=node('strong',''),phase=node('strong','')
   head.append(node('small','Equipment'),before,phase)
   grid.append(head)
   for(const k of ['speed','hp','power','reach','rate','strategic']){
     const row=node('div',''),caption=node('span',labels[k])
     const reference=node('span','')
     row.append(caption,reference)
     rows.push(()=>{
       const prior=arrival?x:start
       reference.textContent=S.equipped(prior,k)?prior[k]||'Inactive':'—'
       reference.className='baseline'+(S.equipped(prior,k)&&!prior[k]?' inactive':'')
     })
     for(const spec of [x,end]){
       const group=node('div',''),movement=spec===x&&k==='speed'
       const stage=spec===x?'In transit':'On arrival'
       const adjust=delta=>{
         Object.assign(spec,S.adjust(spec,k,delta))
         if(spec===end)overrides.add(k)
         else if(!planned&&!overrides.has(k)){
           end[k]=x[k]
           end[k+'Equipped']=x[k+'Equipped']
         }
         refresh()
       }
       const minus=button('−',()=>adjust(-1)),plus=button('+',()=>adjust(1))
       const value=node('output',''),delta=node('span','')
       const remove=button('',()=>adjust(0))
       remove.className='sbStrip'
       minus.ariaLabel=stage+' decrease '+labels[k]
       plus.ariaLabel=stage+' increase '+labels[k]
       remove.ariaLabel=stage+' unequip '+labels[k]
       const requirement=node('small','')
       requirement.className='sbNeed'
       group.append(requirement,minus,value,plus,delta,remove)
       row.append(group)
       rows.push(()=>{
         group.hidden=(spec===end)!==arrival
         if(group.hidden)return
         const locked=!S.equipped(spec,k)
         group.classList.toggle('inactive',!movement&&!locked&&!spec[k])
         group.classList.toggle('locked',locked)
         minus.hidden=value.hidden=remove.hidden=locked
         const gap=movement?S.movementGap(spec):0
         requirement.hidden=!gap
         requirement.textContent=gap===2?'Required · Equip 1 + Power 1 ⚡':'Required · Power 1 ⚡'
         value.classList.toggle('needed',gap===1)
         plus.classList.toggle('needed',!!gap)
         minus.disabled=!spec[k]
         value.textContent=spec[k]
         remove.textContent='Unequip +'+(S.cost(spec)-S.cost(S.adjust(spec,k,0)))+' ⚡'
         plus.disabled=!S.valid(S.adjust(spec,k,1))
         plus.textContent=locked?'Equip · 1 ⚡':'+'
         plus.ariaLabel=stage+(locked?' equip ':' increase ')+labels[k]
         {
           const prior=arrival?x:start
           const diff=spec[k]-prior[k],slot=S.equipped(spec,k)-S.equipped(prior,k)
           delta.hidden=!diff&&!slot
           delta.className='change '+((diff||slot)>0?'gain':'loss')
           delta.textContent=energyChange(slot,diff)
           delta.ariaLabel=labels[k]+' change '+delta.textContent
         }
       })
     }
     grid.append(row)
   }
   const total=node('div',''),during=node('strong',''),after=node('strong','')
   total.append(node('span','Value'),during,after)
   grid.append(total)
   function refresh(){
     const option=options[+kind.value],auto=option.kind==='advance'
     const o=auto?option:{...option,arrival:{...end}}
     const from=a?.source||a||sources.find(t=>t.id===+launch.value)
     $('Heading').textContent=(a?sourceName(a):b.name)+(from!==a?' from #'+from.id:'')
     if(auto)arrival=false
     before.textContent=arrival?'In transit':'Start'
     phase.textContent=arrival?'On arrival':'In transit'
     $('Back').hidden=!arrival
     $('Back').onclick=()=>{arrival=false;refresh();modal.scrollTop=0}
     for(const refreshRow of rows)refreshRow()
     const gap=S.movementGap(x)
     // A stationary draft is an incomplete journey, not an idle refit.
     const q=(a&&!gap?S.quote(g,a,x,o):S.invoice(x,o,a?.spent??0))||{}
     if(!auto&&!S.valid(end))q.reason='Equip at least one capability on arrival.'
     const legal=S.legalOrder(g,0,a,x,o)
     during.textContent=S.cost(arrival?x:start)+' ⚡'
     after.textContent=S.cost(arrival?end:x)+' ⚡'
     const goal=o.target?.cell??o.cell??g.players[1].units.find(t=>t.spec.strategic)?.cell
     const pen=$('Route').getContext('2d')
     draw(performance.now())
     pen.drawImage(map,0,0)
     if(goal!=null)trace(pen,from,S.route(g,from,goal))
     const report=spec=>(S.health(spec)-(a?a.max-a.hp:0))+' HP · '+weapon(spec)
     $('Readiness').textContent=auto||report(x)===report(end)?report(x):'Travel · '+report(x)+' / Arrival · '+report(end)
     const action=auto?'Seek enemy objectives.':o.target?
       'Within '+S.contactRange(x)+(S.contactRange(x)===1?' tile, ':' tiles, ')+(end.speed?'refit once and keep following.':'refit once and stop pursuing.'):
       'At '+tileName(o.cell)+', '+(end.speed?'stop without blocking. Set Movement to 0 to block.':'stop and block the tile.')
     const note=gap?'Fund Movement from your bank or release energy from other equipment.':q.reason||(!legal?'Another unit claims this tile.':action)
     const explanation=$('Explain')
     explanation.textContent=note
     // Keep the consequence next to the arrival controls on small screens.
     if(arrival)grid.before(explanation)
     else grid.after(explanation)
     const due=q.reserve?' · '+q.reserve+' reserved':q.release?' · +'+q.release+' on arrival':''
     const purchase=a?'':'Blueprint '+price(b)+' ⚡ · '
     const bank=player().cash
     const balance=q.pay>bank?' · Short '+(q.pay-bank)+' ⚡':q.cost==null?'':' → '+(bank-q.cost)+' ⚡ left'
     $('Final').textContent=purchase+bank+' ⚡'+balance+due
     const ok=$('Confirm')
     if(gap){
       ok.disabled=true
       ok.textContent='Movement needs '+gap+' ⚡'
       ok.onclick=null
       return
     }
     ok.disabled=!legal||!!q.reason||q.pay>player().cash
     ok.textContent=!legal||q.reason?'Check equipment':q.pay>player().cash?'Short '+(q.pay-player().cash)+' ⚡':
       orderName(o)+' · '+(q.refund?'Return '+q.refund:q.pay?'Spend '+q.pay:'No charge')+(q.cost?' ⚡':'')
     if(!arrival&&!auto){
       ok.disabled=false
       ok.textContent='Next · On arrival →'
       ok.onclick=()=>{arrival=true;refresh();modal.scrollTop=0}
       return
     }
     ok.onclick=()=>{
       if(commit(a,b,x,o,from)){
         modal.close()
         $('Hint').textContent=b.name+' · '+ok.textContent
       }
     }
   }
   launch.onchange=refresh
   kind.onchange=()=>{arrival=false;refresh()}
   refresh();modal.showModal();modal.scrollTop=0
 }
 function trace(pen,from,path){
   pen.save();pen.strokeStyle=gold;pen.lineWidth=7;pen.setLineDash([14,10])
   pen.beginPath();pen.moveTo(...xy(from))
   for(const i of path)pen.lineTo(...xy(S.board[i]))
   pen.stroke();pen.setLineDash([])
   pen.beginPath();pen.arc(...xy(S.board[path.at(-1)]),28,0,2*Math.PI);pen.stroke();pen.restore()
 }
 function tile(b){
   const mobile=b.spec.speed>0&&!b.arrival
   const el=button((b.spec.strategic?'◉ ':mobile?'● ':'▲ ')+b.name,e=>{
     if(e.detail===0)choose()
   })
   el.title=summary(b)
   el.append(node('span',priceLabel(b)+' · '+(mobile?'Queue':'Send')))
   el.disabled=g.status!==4||!S.canBuy(g,0,b.spec,-1,origin,b.arrival)
   el.setAttribute('aria-pressed',b===selected)
   el.oncontextmenu=e=>e.preventDefault()
   function choose(){
     if(mobile&&!customize)return commit(null,b,b.spec,{kind:'advance'})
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
     drop(b,point(e))
   }
   return el
 }
 map.onpointerdown=e=>{
   if(!e.isPrimary||g.status!==4||e.button!==0)return
   map.setPointerCapture(e.pointerId)
   const p=point(e)
   drag={b:selected||destination(p)||at(p).find(t=>!t.side),x:e.clientX,y:e.clientY}
 }
 map.onpointermove=e=>{
   if(e.isPrimary&&drag?.b&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)preview=point(e)
 }
 map.onpointercancel=()=>{drag=preview=null}
 map.onpointerup=e=>{
   if(!drag||!e.isPrimary)return
   const {b}=drag,p=point(e),moved=preview||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7
   drag=preview=null
   if(g.status!==4||site(p)===null)return
   if(!moved&&selected&&player().units.includes(selected)&&
     (destination(p)===selected||at(p).includes(selected))){
     clearSelection();render();return editor(b)
   }
   if(selected||moved&&b)return drop(b,p)
   if(b){selected=b;render();return}
   if(!moved&&!at(p).length)drop(basics[0],p)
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
   const editTarget=selected||lastUnit
   $('Tools').hidden=!planning
   $('Undo').disabled=!history.length
   $('Edit').hidden=!player().units.includes(editTarget)
   $('Cancel').hidden=!selected&&!customize
   $('Customize').setAttribute('aria-pressed',String(customize))
   if(planning&&!selected)$('Hint').textContent=customize?'Choose a destination to customize your next order.':'Drag to place or move. Tap a unit to select it.'
   if(planning&&selected&&player().units.includes(selected))$('Hint').textContent=sourceName(selected)+' · Choose a destination or edit.'
   $('Deck').replaceChildren(...[...basics,...books.filter(b=>b.pin)].map(tile))
   const queue=$('Queue')
   queue.replaceChildren()
   if(planning){
     const notices=player().units.filter(a=>a.notice)
     if(notices.length)$('Hint').textContent=notices.map(a=>sourceName(a)+' · '+a.notice+'. Kept travel equipment.').join(' ')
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
 // Match Duel's diagonal shading under the placement grid.
 const boardShade=ctx.createLinearGradient(0,0,map.width,map.height)
 boardShade.addColorStop(0,'#10333e')
 boardShade.addColorStop(.52,'#112338')
 boardShade.addColorStop(1,'#312331')
 function draw(now){
   ctx.fillStyle=boardShade;ctx.fillRect(0,0,map.width,map.height)
   ctx.lineJoin=ctx.lineCap='round'
   for(const [i,t] of S.board.entries()){
     const [x,y]=xy(t)
     ctx.fillStyle=i%2?'#91c7ed10':'#91c7ed08'
     ctx.fillRect(x-39,y-39,78,78)
     circle(x,y,selected?5:3,selected?mint:'#486178')
   }
   for(const [x,y,u] of [[0,240,960],[240,480,1200]]){
     line(x,y,u,y,'#071523',18);line(x,y,u,y,'#7393aa',4)
   }
   if(g.status===4)for(const a of player().units){
     if(a===selected&&!a.queued)circle(...xy(a),32,null,gold,4)
     if(a.order.cell!=null){
       const [x,y]=xy(S.board[a.order.cell]),end=a.order.arrival??a.spec
       circle(x,y,30,'#122539',gold,3)
       icon(x,y,end.speed,gold+'bc',end.strategic)
       if(a===selected)circle(x,y,36,null,mint,4)
     }
   }
   if(preview&&drag?.b){
     const b=drag.b,i=site(preview)
     const {a,design,order}=quickOrder(b,preview),end=order.arrival
     const blocked=i===null||(!customize&&!S.movementGap(design.spec)&&!S.legalOrder(g,0,a,design.spec,order))
     const c=blocked?red:mint
     if(i!==null){
       const from=b.source||(player().units.includes(b)?b:origin)
       trace(ctx,from,S.route(g,from,i))
       circle(...xy(S.board[i]),35,c+'30',c,5)
     }
     circle(px(preview.x),px(preview.y),end.reach*80,c+'18',c+'aa')
     icon(px(preview.x),px(preview.y),end.speed,c,end.strategic)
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
