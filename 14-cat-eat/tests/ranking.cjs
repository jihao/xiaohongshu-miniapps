const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url'), assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch()
 const url=pathToFileURL(require('node:path').join(__dirname,'..','release','今天偷偷吃什么-十店版.html')).href
 const logs=[]
 try{
 for(const mode of ['offline','public','denied']){
 const p=await browser.newPage({viewport:{width:393,height:852},hasTouch:true})
 p.setDefaultTimeout(2500)
 p.on('pageerror',e=>logs.push(e.message))
 await p.clock.install({time:new Date('2026-01-01T12:00:00')})
 await p.clock.pauseAt(new Date('2026-01-01T12:00:01'))
 if(mode!=='offline')await p.addInitScript(m=>{
   window.sends=[]
   let last=0
   window.xhs={launchOptions:{miniToolEnv:{buildVersion:9510123}},miniTool:{
    getStorage:async({key})=>({data:localStorage.getItem(key)}),
    setStorage:async({key,data})=>localStorage.setItem(key,data),
    getMyRank:async()=>last?{status:'EXACT',rank:7,score:last}:{status:'NO_SCORE'},
    getRankList:async()=>{if(m==='denied')throw {errCode:1005};return {data:Array.from({length:last?7:6},(_,i)=>({rank:i+1,score:i===6?last:368-58*i,nickname:['猫掌柜','小厨神','很长很长很长很长很长的名字','胖橘',null,'<img>','喵酱'][i]}))}},
    submitScore:async ({score,board})=>{window.sends.push({score,board});last=score;return {score}}
   }}
 },mode)
 await p.goto(url)
 if(mode!=='offline')await p.addStyleTag({content:':root{--safe-area-inset-top:44px;--safe-area-inset-bottom:21px}'})
 const skip=async ms=>{await p.clock.fastForward(ms);await p.clock.runFor(40)}
 const tap=async id=>p.locator('#'+id).tap()
 const txt=id=>p.locator('#'+id).innerText()
 const snap=async name=>{if(process.env.SCREENSHOTS) await p.screenshot({path:require('node:path').join(process.env.SCREENSHOTS,'work-rank'+name+'.png')})}
 await skip(110)
 await snap(mode)
 assert.equal(await p.locator('.shop:disabled').count(),9)
 await p.locator('.shop').first().tap()
 await p.keyboard.down('KeyA');await skip(500);await p.keyboard.up('KeyA');await skip(30000);await skip(550)
 assert.match(await txt('again'),/解锁/)
 await snap('win'+mode)
 await tap('reportRanks');await skip(80);await snap('list'+mode)
 if(mode==='public'){
  assert.deepEqual(await p.evaluate(()=>window.sends),[])
  await tap('publish');await skip(120)
  assert.deepEqual(await p.evaluate(()=>window.sends),[{score:1,board:1}])
  assert.match(await txt('rankStatus'),/第 7 名/)
  await tap('nextRanks');await snap('sent');await tap('rankToggle');await snap('personal')
 }else{
  assert.equal(await p.locator('#publish').isVisible(),false)
  assert.match(await txt('rankRows'),/早餐店/)
 }
 await tap('closeRanks');await tap('again');assert.equal(await txt('choose'),'炸鸡店')
 await tap('choose');assert.equal(await p.locator('.shop:disabled').count(),8);assert.equal(await txt('sum'),'1')
 await p.reload();await skip(80);assert.equal(await p.locator('.shop:disabled').count(),8)
 await p.setViewportSize({width:320,height:480});await skip(50);await snap('small'+mode)
 await tap('openRanks');await skip(50);await snap('panel'+mode)
 console.log(mode,'passed')
 await p.close()
 }
 assert.deepEqual(logs,[])
 }finally{await browser.close()}
})()
