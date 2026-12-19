// node breach-study.mjs --frames | node breach-replay.mjs > ../Bend.html
import {readFileSync} from 'node:fs'
const {cases,layouts,hz}=JSON.parse(readFileSync(0,'utf8'))
if(!cases.sealed.frames)throw Error('Generate with --frames')
console.log(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Relay · The bend</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#09131f;color:#eaf4ff;font:16px system-ui}
main{max-width:830px;margin:4vh auto;padding:0 16px}
header,nav,footer{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
small{font:600 12px monospace;letter-spacing:2px;color:#73ecd1}h1{font-size:26px;margin:6px 0}
button,select{background:#162b40;color:inherit;padding:10px;border:1px solid #375670;border-radius:10px;font:600 14px system-ui;cursor:pointer}
#play{background:#73ecd1;color:#102331;min-width:80px}
canvas{display:block;width:100%;background:#102336;border-radius:16px;margin:12px 0}
input{width:100%;accent-color:#73ecd1;height:30px;margin:5px 0}
p{color:#abc3d8;line-height:1.5;font-size:14px}b{color:#73ecd1}strong{color:#ff9887}output{font-variant-numeric:tabular-nums;color:#ffda78;font-weight:600}
footer{border-top:1px solid #2c4055;padding-top:12px;font-size:14px;color:#b9cfe0}
</style>
<main><header><div><small>RELAY / OFFLINE LAB</small><h1>The bend</h1></div>
<select id="layout" aria-label="Defense layout">
<option value="sealed">Sealed bend</option><option value="inner">Inner gap</option><option value="middle">Middle gap</option><option value="outer">Outer gap</option><option value="straight">Sealed straight</option><option value="overlook">Single defender</option><option value="open">Open route</option>
</select></header>
<p><b>● 12 attackers</b> &nbsp; <strong id="def"></strong> &nbsp; Each costs 5. Settling trades movement for reach.</p>
<canvas width="1200" height="600" aria-label="Two parallel runs joined by a three-tile bend"></canvas>
<nav><button id="play">Play</button><button id="start">Build</button><button id="wave">Attack</button><button id="jump">Breach</button><button id="speed">2×</button></nav>
<input type="range" min="0" id="seek" aria-label="Simulation step">
<footer><output id="clock"></output><span id="score"></span></footer>
<p id="note"></p><p>The thin wall blocks movement. Weapons can fire across it. Dashed rings show the reach of settled defenders. Each recording uses the middle starting lane.</p></main>
<script>
const data=${JSON.stringify({cases,layouts,hz})};
(${viewer.toString()})(data)
</script></html>`)
function viewer({cases,layouts,hz}){
 const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
 const mint='#73ecd1',pink='#ff9887',gold='#ffda78'
 let c,sites,ids,t=0,playing=false,speed=2,last=0
 const p=x=>x*100+50
 function circle(x,y,r,fill,edge){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(edge){ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke()}
 }
 function line(x,y,u,v,color,w){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
   ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
 }
 function draw(){
   const i=Math.floor(t),frame=c.frames[Math.min(i,c.frames.length-1)]
   const recent=c.events.filter(e=>i>=e[0]&&i-e[0]<6)
   ctx.fillStyle='#102336';ctx.fillRect(0,0,1200,600)
   for(let x=0;x<12;x++)for(let y=0;y<6;y++){
     ctx.fillStyle=(x+y)%2?'#142c40':'#152e44'
     ctx.fillRect(x*100+1,y*100+1,98,98)
     circle(p(x),p(y),3,'#486277')
   }
   line(0,300,900,300,'#bfd4e9',6)
   for(const [x,y] of sites)circle(p(x),p(y),31,null,'#ff988766')
   ctx.setLineDash([9,9])
   for(const a of frame.slice(2,2+sites.length))if(a&&!a[3])circle(p(a[0]/hz),p(a[1]/hz),200,'#ff988710','#ff98875a')
   ctx.setLineDash([])
   frame.forEach((a,j)=>{
     if(!a||i===c.frames.length&&recent.some(e=>e[0]===i&&e[1]==='death'&&ids[e[2]]===j))return
     const x=p(a[0]/hz),y=p(a[1]/hz),color=j===0||j>=sites.length+2?mint:pink
     if(j<2){
       circle(x,y,37,'#102336',gold)
       ctx.fillStyle=color;ctx.font='bold 30px system-ui';ctx.textAlign='center';ctx.fillText(a[2],x,y+10)
     }else if(a[3])circle(x,y,17,color,'#102336')
     else{ctx.fillStyle=color;ctx.fillRect(x-21,y-21,42,42)}
   })
   for(const [tick,kind,from,to] of recent){
     const prev=c.frames[tick-1],a=prev?.[ids[from]]
     if(!a)continue
     const x=p(a[0]/hz),y=p(a[1]/hz)
     if(kind==='shot'){
       const b=prev[ids[to]]
       if(b)line(x,y,p(b[0]/hz),p(b[1]/hz),gold,6)
     }
     if(kind==='death')circle(x,y,18+6*(i-tick),null,gold)
   }
   $('clock').textContent=(i<c.prep?'Build ':'Attack ')+((i<c.prep?i:i-c.prep)/hz).toFixed(2)+' s'
   $('seek').value=i
   $('score').textContent='Rival core · '+(i===c.frames.length?10-c.summary.damage:frame[1][2])+' / 10 HP'
 }
 function pause(){playing=false;$('play').textContent='Play'}
 function seek(v){pause();t=v;draw()}
 function change(){
   const key=$('layout').value
   c=cases[key];sites=layouts[key];ids={attack:0,defense:1}
   sites.forEach((_,j)=>ids['D'+j]=2+j)
   for(let j=0;j<12;j++)ids['A'+j]=sites.length+2+j
   $('def').textContent='■ '+sites.length+' defender'+(sites.length===1?'':'s')
   $('seek').max=c.frames.length
   $('start').disabled=!c.prep
   $('jump').disabled=!c.summary.firstBreach
   $('note').textContent='Final result · '+c.summary.damage+' core damage. '+(c.summary.firstBreach?'First defender fell at '+c.summary.firstBreach+' s. ':'')+(key==='sealed'?'Six attackers entered a previously blocked tile.':key==='overlook'?'One defender fired across the wall and again after the turn.':'')
   seek(c.prep)
 }
 $('layout').onchange=change
 $('play').onclick=()=>{
   if(playing)return pause()
   if(t>=c.frames.length)t=0
   playing=true;last=performance.now();$('play').textContent='Pause'
 }
 $('seek').oninput=e=>seek(+e.target.value)
 $('start').onclick=()=>seek(0)
 $('wave').onclick=()=>seek(c.prep)
 $('jump').onclick=()=>seek(c.prep+Math.round(c.summary.firstBreach*hz))
 $('speed').onclick=()=>{speed=speed===2?5:speed===5?0.5:speed===0.5?1:2;$('speed').textContent=speed+'×'}
 function frame(now){
   if(playing){
     t=Math.min(c.frames.length,t+(now-last)*hz*speed/1000)
     last=now;draw()
     if(t===c.frames.length)pause()
   }
   requestAnimationFrame(frame)
 }
 change()
 $('jump').click()
 requestAnimationFrame(frame)
}
