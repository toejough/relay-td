// Workshop A2. Icons are presentation only. Never read the other seat's equipment.
const symbols=new URLSearchParams(location.search).has('symbols')
const iconModes=[['Geometry','Shape + one mark'],['Industrial','Recognizable machinery'],['Modular','Parts change the body'],['Tactical','Role + capability badges']]
const capabilities={drive:'Movement',construction:'Construction',gun:'Weapon',production:'Production',mining:'Mining',radio:'Radio'}
const sampleUnits=[
 ['drive','construction','gun','production'],
 ['gun','radio'],
 ['drive','mining','radio'],
 ['production','mining'],
 ['drive','gun'],
 ['drive','construction','radio']
].map(parts=>Object.fromEntries(parts.map(k=>[k,1])))
let sample=0,reveal=false,side=false,compact=false
function publicParts(i,enemy){
 if(enemy)return {drive:i>=N}
 return Object.fromEntries(Object.keys(capabilities).map(k=>[k,get(k,i)]))
}
function glyph(t,enemy=false,style=mode){
 const body=enemy?orange:mint,ink='#0a1a26',bright='#f3f9ff',accent='#ffda74'
 const path=(d,fill=body,stroke=ink,w=1.7)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'
 const line=(d,c=ink,w=3)=>path(d,'none',c,w)
 const disk=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const roles=['construction','mining','production','gun','radio'].filter(k=>t[k])
 const primary=roles[0]
 const marks={
  construction:'M-8 8L4 -4M-4 -8L9 3M-6 -5L-1 -10',
  mining:'M0 -10L9 0 0 10 -9 0Z',
  production:'M-9 8V-3L-3 1V-4L3 0V-8H9V8Z',
  gun:'M-9 0H9M2 -7L9 0 2 7',
  radio:'M-3 -4Q2 0 -3 4M2 -9Q12 0 2 9M-7 0H-6'
 }
 const tracks=path('M-17 6H16L20 10 16 16H-16L-20 11Z')+line('M-14 11H13',ink,5)+[-11,-4,4,11].map(x=>disk(x,11,1.65,bright)).join('')
 const base=path('M-14 5H14V10H19V16H-19V10H-14Z')+line('M-12 11H12',ink,2)
 const crane=path('M-15 5L-8 -16H-3L15 -12V-8H-2L-5 5Z')+line('M12 -8V0Q12 5 7 2',accent,2.8)
 const radio=line('M-10 -3V-13',bright,2.4)+disk(-10,-14,2.7,accent)+line('M-15 -18Q-19 -14 -15 -10M-5 -18Q-1 -14 -5 -10',accent,2)
 let art=''
 if(style===0){
  art=path(t.drive?'M-21 0L-11 -18H9L21 0 9 18H-11Z':'M-17 -17H17V17H-17Z')
  if(primary)art+=line(marks[primary],ink,3.8)
  else art+=disk(0,0,6,ink)
 }else if(style===1){
  art=t.drive?tracks:base
  if(primary==='construction')art+=crane+path('M-17 6V-3H-4L1 1V6Z')
  else if(primary==='production')art+=path('M-16 7V-8L-6 -2V-9L4 -3V-17H13V7Z')+line('M-10 2H-7M0 2H3')
  else if(primary==='mining')art+=path('M-17 7V-11H-5L1 -2V7Z')+path('M0 -7L21 -1 0 5Z',accent)+line('M4 -5V3M10 -3V1',ink,2)
  else if(primary==='gun')art+=path('M-14 6L-10 -8H-3L16 -17 19 -11 3 -2 9 6Z')+disk(-5,0,3,ink)
  else if(primary==='radio')art+=path('M-14 6L-10 -6 0 6Z')+radio
  else art+=path('M-15 6L-10 -6H10L15 6Z')
 }else if(style===2){
  art=t.drive?tracks:base
  art+=path('M-14 7V-4L-8 -9H5L12 -4V7Z')
  if(t.construction)art+=path('M-3 -7L1 -18H17V-14H6L4 -7Z',accent)+line('M15 -14V-9H12',accent,2)
  if(t.production)art+=path('M-10 7V-3H0V7Z',ink)+line('M-8 0H-2M-8 4H-2',bright,1.6)
  if(t.gun)art+=path('M4 -4L20 -7V-2L5 1Z',bright)
  if(t.mining)art+=path('M5 1H12L21 5 12 9H5Z',accent)+line('M10 2V8',ink,2)
  if(t.radio)art+=radio
 }else{
  art=path(t.drive?'M-20 9L0 -18 20 9Z':'M-17 9V-15H17V9Z',ink,body,3)
  if(primary)art+='<g transform="translate(0 -1) scale(.68)">'+line(marks[primary],bright,4.5)+'</g>'
  else art+=disk(0,-1,3,body)
  roles.forEach((k,j)=>{
   art+='<g transform="translate('+((j-(roles.length-1)/2)*Math.min(14,43/roles.length))+' 15) scale('+(roles.length>3?.37:.52)+')">'+disk(0,0,13,accent)+line(marks[k],ink,4)+'</g>'
  })
 }
 // Direction also communicates allegiance for symmetric silhouettes.
 return '<g transform="scale('+(enemy?-1:1)+' 1)">'+art+path('M-23 -6L-19 0 -23 6Z',body,body,1)+'</g>'
}
function symbolSVG(t,enemy,size,style=mode){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="-26 -26 52 52">'+glyph(t,enemy,style)+'</svg>'
}
function samplePanel(){
 if(!symbols)return
 const t=sampleUnits[sample]
 const names=Object.keys(capabilities).filter(k=>t[k]).map(k=>capabilities[k])
 $('samples').innerHTML='<div class="split"><b>Sample lineup</b><div>'+press('phone','Phone scale',compact)+' '+press('flip','Rival colors',side)+'</div></div>'+
 '<small>Practice pieces only · Pick one, guess its abilities, then reveal.</small>'+
 '<div class="lineup">'+sampleUnits.map((u,i)=>press('sample'+i,symbolSVG(u,side,compact?21:46)+'<span>'+(i+1)+'</span>',i===sample)).join('')+'</div>'+
 '<div class="split"><b>Sample '+(sample+1)+'</b>'+press('reveal',reveal?'Hide details':'Reveal parts',reveal)+'</div>'+
 (reveal?'<p>'+(t.drive?'Mobile':'Tower')+' · '+names.join(' · ')+'</p><div class="compare">'+iconModes.map(([title],i)=>press('style'+i,symbolSVG(t,side,56,i)+title,i===mode)).join('')+'</div>':'')
}
function setupSymbols(){
 if(!symbols)return
 document.title='Relay · Unit symbols'
 document.querySelector('h1').textContent='Unit symbols'
 document.querySelector('header span').textContent='Design workshop / 02'
 document.querySelector('main>p').textContent='Four visual languages, one match. Try the sample lineup or switch styles while playing.'
 $('tabs').setAttribute('aria-label','Symbol style')
 document.querySelector('aside').insertAdjacentHTML('beforeend','<section id="samples"></section>')
 $('samples').onclick=e=>{
  const id=e.target.closest('button')?.id
  if(!id)return
  if(id.startsWith('style')){mode=Number(id.slice(5));render();return}
  if(id.startsWith('sample')){sample=Number(id.slice(6));reveal=false}
  if(id==='reveal')reveal=!reveal
  if(id==='phone')compact=!compact
  if(id==='flip')side=!side
  samplePanel()
 }
}
