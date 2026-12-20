const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {join}=require('node:path')
;(async()=>{
 const browser=await chromium.launch()
 try{
 for(const width of [390,1280,320]){
   const mobile=width<500
   const p=await browser.newPage({viewport:{width,height:mobile?812:960},hasTouch:mobile,isMobile:mobile})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(5000)
   await p.goto((process.argv[2]||pathToFileURL(join(__dirname,'index.html')).href)+'#sandbox')
   const loc=s=>p.locator(s),map=loc('#sbMap')
   const tap=async s=>mobile?loc(s).tap():loc(s).click()
   const tile=async x=>{
     const r=await map.boundingBox()
     const position={x:(x+.5)*r.width/15,y:r.height/6}
     if(mobile)await map.tap({position})
     else await map.click({position})
   }
   const save=async name=>{
     await loc('#sbName').fill(name)
     await tap('#sbSave')
   }
   const next=()=>tap('#sbConfirm')
   const wave=async()=>{
     await tap('#sbSpeed');await tap('#sbSpeed');await tap('#sbGo')
     await p.waitForFunction(()=>document.querySelector('#sbRound').innerText==='Wave 2',null,{timeout:18000})
   }
   const check=async()=>{
     assert.match(await loc('#sbConfirm').innerText(),/Next/)
     // Editing a saved transit stage must not overwrite saved arrival Reach.
     await tap('[aria-label="In transit increase Reach"]')
     await next()
     assert.equal(await loc('#sbAllocation .change:visible').count(),2)
     await tap('#sbBack')
     await tap('[aria-label="In transit decrease Reach"]')
     await next()
     assert.match(await loc('#sbConfirm').innerText(),/Spend 10/)
     assert.match(await loc('#sbAllocation').innerText(),/−1 equip · −1 power/)
     await next()
   }
   await tap('#sbCustomize');await tap('#sbDeck button:first-child');await tile(1)
   await tap('[aria-label="In transit equip Movement"]')
   await tap('[aria-label="In transit increase Movement"]')
   await tap('[aria-label="In transit decrease Reach"]')
   await next()
   assert.equal(await loc('#sbAllocation .change:visible').count(),0)
   await tap('[aria-label="On arrival unequip Movement"]')
   await tap('[aria-label="On arrival increase Reach"]')
   await tap('[aria-label="On arrival increase Shots / sec"]')
   assert.match(await loc('#sbConfirm').innerText(),/Spend 10/)
   await next()
   await tap('#sbQueue button:first-of-type');await save('Queued')
   await wave()
   await tile(1);await tap('#sbEdit');await save('Settled')
   const designs=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.sandbox.blueprints.v1')))
   const [first,second]=await designs()
   assert.deepEqual(first.spec,second.spec)
   assert.deepEqual(first.arrival,second.arrival)
   assert.deepEqual([first.spec.speed,first.spec.reach,first.spec.rate],[1,1,1])
   assert.deepEqual([first.arrival.speed,first.arrival.reach,first.arrival.rate],[0,2,2])
   await p.reload()
   await tap('#sbCustomize');await tap('#sbDeck button:nth-child(4)');await tile(2);await check()
   const card=loc('#sbDeck button:nth-child(5)')
   await card.scrollIntoViewIfNeeded()
   const r=await map.boundingBox(),a=await card.boundingBox()
   const from={x:a.x+20,y:a.y+16},to={x:r.x+3.5*r.width/15,y:r.y+r.height/6}
   if(mobile){
     const c=await p.context().newCDPSession(p)
     for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]])
       await c.send('Input.dispatchTouchEvent',{type,touchPoints})
     await c.detach()
   }else{
     await p.mouse.move(from.x,from.y);await p.mouse.down()
     await p.mouse.move(to.x,to.y,{steps:8});await p.mouse.up()
   }
   assert(await loc('#sbOrders').isHidden())
   assert.equal(parseInt(await loc('#sbCash').innerText()),20)
   await tap('#sbBooks');await loc('#sbSearch').fill('Settled')
   await tap('#sbList button:nth-child(2)')
   assert.equal(await loc('#sbTransitTab').getAttribute('aria-selected'),'true')
   assert.match(await loc('#sbArrivalTab').innerText(),/On arrival · 10/)
   await tap('#sbArrivalTab')
   await tap('[aria-label="Increase Reach"]')
   assert.match(await loc('#sbBill').innerText(),/Build cost 11/)
   assert.match(await loc('#sbArrivalTab').innerText(),/On arrival · 11/)
   await tap('#sbTransitTab')
   assert.equal(await loc('#sbParts output').nth(2).innerText(),'1')
   await tap('#sbArrivalTab')
   assert.equal(await loc('#sbParts output').nth(2).innerText(),'3')
   await loc('#sbName').fill('Longer');await tap('#sbCopy')
   await tap('#sbLibrary [data-close]')
   await wave()
   for(const x of [2,3]){
     await tile(x);await tap('#sbEdit')
     assert.deepEqual(await loc('#sbParts output').allTextContents(),['1','1','2','2','0','0'])
     await save('Copy '+x)
   }
   const stored=await designs()
   assert.equal(stored[2].arrival.reach,3)
   for(const i of [1,3,4]){
     assert.deepEqual(stored[i].spec,first.spec)
     assert.deepEqual(stored[i].arrival,first.arrival)
   }
   assert.deepEqual(errors,[])
   console.log(width,'queued and settled blueprint reload, tap, drag, copy and actual arrival passed')
   await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
