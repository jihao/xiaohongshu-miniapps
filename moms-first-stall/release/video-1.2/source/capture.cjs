const fs=require('node:fs'), {pathToFileURL}=require('node:url'), assert=require('node:assert')
const {chromium}=require(process.env.HOME+'/.npm/_npx/e41f203b7505f1fb/node_modules/playwright')
;(async()=>{
const b=await chromium.launch({headless:true})
try {
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,offline:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(3000)
 p.on('pageerror',console.error)
 await p.goto(pathToFileURL(process.cwd()+'/demo/index.html').href)
 const loc=a=>p.locator('button[data-act="'+a+'"]')
 const click=async a=>loc(a).click()
 const frames={}
 async function clip(id,action,details) {
   if(action)await loc(action).waitFor({state:'visible'})
   if(details)await p.waitForFunction(x=>document.body.innerText.includes(x),details)
   await p.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(e=>e.decode().catch(()=>{})))})
   let modal=await p.locator('#dialog').boundingBox()
   const rect=action?await loc(action).boundingBox():null
   frames[id]={modal,rect}
   console.log(id,JSON.stringify(frames[id]),(await p.locator(modal?'#dialog':'#stats').innerText()).replace(/\n/g,' ').slice(0,150))
   await p.screenshot({path:'stills/'+id+'.png',animations:'disabled'})
 }
 await p.locator('button.close').click(); await click('startList'); await click('start:1')
 await clip('shop','buy:1','¥500')
 await click('buy:1')
 await click('qty:1:8'); await click('qty:1:7')
 await clip('purchase','confirm:1:7','¥147')
 await click('confirm:1:7')
 await p.locator('#toast').waitFor({state:'hidden'})
 await clip('bag','next','¥353')
 await click('next'); await clip('go','go:2','文化宫夜市')
 await click('go:2');await p.locator('#toast').waitFor({state:'hidden'})
 await clip('market','sell:1','¥341')
 await click('sell:1');await click('qty:1:7')
 await clip('sale','confirm:1:7','¥287')
 await click('confirm:1:7')
 await p.locator('#toast').waitFor({state:'hidden'})
 await clip('profit','next','¥628')
 for(let i=0;i<3;i++){await click('next');await click('go:0')}
 await clip('choice','decide:0','报名学珠算')
 await click('decide:0')
 await clip('answer',null,'我自己的名字')
 fs.writeFileSync('stills/coords.json',JSON.stringify(frames))
} finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
