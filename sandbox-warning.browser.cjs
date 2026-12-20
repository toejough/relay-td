const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {join}=require('node:path')
;(async()=>{
 const browser=await chromium.launch()
 try{
   for(const width of [320,390,1280]){
     const mobile=width<500
     const p=await browser.newPage({viewport:{width,height:812},hasTouch:mobile,isMobile:mobile})
     p.setDefaultTimeout(5000)
     await p.goto((process.argv[2]||pathToFileURL(join(__dirname,'index.html')).href)+'#sandbox')
     const tap=async el=>mobile?el.tap():el.click()
     const map=p.locator('#sbMap')
     async function tile(row){
       const position={x:10,y:(row+.5)*(await map.boundingBox()).height/9}
       if(mobile)await map.tap({position})
       else await map.click({position})
     }
     await tile(1)
     await tap(p.locator('#sbEdit'))
     await tap(p.locator('#sbDirect'))
     await tile(2)
     const group=p.locator('#sbAllocation .sbNeed').first().locator('..')
     const change=op=>tap(p.getByLabel('In transit '+op+' Movement',{exact:true}))
     const check=async gap=>{
       const result=await group.evaluate(el=>{
         const style=e=>getComputedStyle(e)
         const button=el.querySelector('button.needed')
         const box=button?.getBoundingClientRect()
         const dialog=el.closest('dialog')
         return {background:style(el).backgroundColor,warning:button&&style(button).backgroundColor,
           zero:style(el.querySelector('output')).color,area:box?box.width*box.height:0,
           overflow:dialog.scrollWidth-dialog.clientWidth}
       })
       assert.equal(result.overflow,0)
       assert.equal(result.background,'rgb(24, 47, 69)')
       assert.equal(result.zero==='rgb(255, 227, 154)',gap===1)
       assert.equal(result.warning,gap?'rgb(80, 62, 24)':null)
       assert.equal(await p.locator('#sbConfirm').isDisabled(),!!gap)
       return result.area
     }
     for(const scale of [1,1.25]){
       if(scale>1)await p.addStyleTag({content:'#sb #sbOrders,#sb #sbOrders #sbAllocation small,#sb #sbOrders #sbAllocation button,#sb #sbOrders #sbAllocation span,#sb #sbOrders small{font-size:18px!important}'})
       const full=await check(2)
       await change('equip')
       const remaining=await check(1)
       assert(full>remaining&&remaining>0)
       await change('increase')
       assert.equal(await check(0),0)
       await change('decrease')
       assert.equal(await check(1),remaining)
       await change('unequip')
       assert.equal(await check(2),full)
       console.log(width,scale,full,remaining,0)
     }
     const next=()=>tap(p.locator('#sbConfirm'))
     const back=()=>tap(p.locator('#sbBack'))
     const balance=()=>p.locator('#sbFinal').innerText()
     await change('equip')
     await change('increase')
     assert.equal(await balance(),'40 ⚡ → 38 ⚡ left')
     await next()
     assert.equal(await balance(),'40 ⚡ → 38 ⚡ left')
     assert.equal(await p.locator('#sbAllocation .change:visible').count(),0)
     await back()
     for(let i=0;i<2;i++)await tap(p.getByLabel('In transit decrease Armor',{exact:true}))
     await next()
     assert.equal(await balance(),'40 ⚡ → 40 ⚡ left')
     assert.equal(await p.locator('#sbAllocation .change:visible').count(),0)
     await tap(p.getByLabel('On arrival unequip Movement',{exact:true}))
     assert.match(await balance(),/\+2 on arrival/)
     await back()
     await change('increase')
     await next()
     assert.match(await balance(),/\+3 on arrival/)
     assert.match(await p.locator('#sbExplain').innerText(),/stop and block/)
     await p.close()
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
