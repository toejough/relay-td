const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {join}=require('node:path')
;(async()=>{
 const browser=await chromium.launch()
 try{
 for(const width of [390,320,1280]){
   const mobile=width<500
   const p=await browser.newPage({viewport:{width,height:812},hasTouch:mobile,isMobile:mobile})
   p.setDefaultTimeout(4000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto((process.argv[2]||pathToFileURL(join(__dirname,'index.html')).href)+'#sandbox')
   const loc=s=>p.locator(s),map=loc('#sbMap')
   const tap=s=>mobile?loc(s).tap():loc(s).click()
   const status=async(cash,dest)=>{
     assert.equal(await loc('#sb dialog[open]').count(),0)
     assert.equal(parseInt(await loc('#sbCash').innerText()),cash)
     if(dest)assert.match(await loc('#sbQueue').innerText(),new RegExp('Move to '+dest))
   }
   const point=async x=>{
     const r=await map.boundingBox()
     return {x:r.x+r.width*(x+.5)/15,y:r.y+r.height/6}
   }
   const tile=async x=>{
     const pt=await point(x)
     if(mobile)await p.touchscreen.tap(pt.x,pt.y)
     else await p.mouse.click(pt.x,pt.y)
   }
   async function drag(x,y){
     const from=await point(x),to=await point(y)
     if(mobile){
       const c=await p.context().newCDPSession(p)
       for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]])
         await c.send('Input.dispatchTouchEvent',{type,touchPoints})
       await c.detach()
     }else{
       await p.mouse.move(from.x,from.y);await p.mouse.down()
       await p.mouse.move(to.x,to.y,{steps:6});await p.mouse.up()
     }
   }
   await tap('#sbDeck button:first-child');await tile(1);await status(31,'B2')
   await drag(1,4);await status(31,'E2')
   await tile(4);await tile(3);await status(31,'D2')
   assert.match(await loc('#sbQueue').innerText(),/Queue · 1/)
   await tap('#sbUndo');await status(31,'E2')
   await drag(4,16);await status(31,'E2')
   await tile(2);await status(22,'C2')
   await drag(4,2);await status(22,'E2')
   await tap('#sbUndo');await status(31,'E2')
   await tap('#sbDeck button:nth-child(2)');await status(21)
   await tap('#sbUndo');await status(31,'E2')
   await tap('#sbSpeed');await tap('#sbSpeed');await tap('#sbGo')
   assert(await loc('#sbTools').isHidden())
   await tile(3);await status(31)
   await p.waitForFunction(()=>document.querySelector('#sbRound').innerText==='Wave 2',null,{timeout:45000})
   assert(await loc('#sbUndo').isDisabled())
   await drag(4,2);await status(46,'C2')
   await tap('#sbUndo');await status(46)
   await tile(4);await tap('#sbEdit')
   assert.deepEqual(await loc('#sbParts output').allTextContents(),['1','1','2','1','0','0'])
   await tap('#sbEditor [data-close]')
   await tap('#sbBudget');await loc('#sbInitial').fill('8');await tap('#sbFunds .sbPrimary')
   assert(await loc('#sbDeck button:first-child').isDisabled())
   await tile(1);await status(8)
   assert(await loc('#sbUndo').isDisabled())
   assert.deepEqual(errors,[])
   console.log(width,'placement, corrections, undo, invalid drops, combat, relocation and low funds passed')
   await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
