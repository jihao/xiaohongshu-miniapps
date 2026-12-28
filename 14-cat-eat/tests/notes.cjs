const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(path.join(__dirname,'..','release','今天偷偷吃什么-十店版.html')).href
;(async()=>{
 const browser=await chromium.launch()
 const errors=[]
 try {
  for(const mode of ['native','cancel','offline']){
   const p=await browser.newPage({viewport:{width:393,height:852},hasTouch:true})
   p.setDefaultTimeout(3500)
   p.on('pageerror',e=>errors.push(e.message))
   await p.clock.install({time:new Date('2026-01-01T12:00:00')})
   await p.clock.pauseAt(new Date('2026-01-01T12:00:01'))
   await p.addInitScript(()=>{
     window.AudioContext=class extends AudioContext {
       constructor(){super();window.audioContext=this}
       // Chromium has no native interruption switch. Keep the real graph suspended until resume.
       get state(){return this.interrupted?'interrupted':super.state}
       resume(){this.interrupted=false;return super.resume()}
     }
     window.starts=[]
     for(const type of [AudioBufferSourceNode,OscillatorNode]){
       const start=type.prototype.start
       type.prototype.start=function(...args){
         start.apply(this,args)
         if(this.context.state==='running')starts.push([type.name,args[1]])
       }
     }
   })
   if(mode!=='offline')await p.addInitScript(m=>{
     window.drafts=[]
     window.xhs={launchOptions:{miniToolEnv:{buildVersion:9510123}},miniTool:{
       getStorage:async()=>({data:''}),setStorage:async()=>{},
       writeTempFile:async({data})=>{window.jpg=data;return {filePath:'draft.jpg'}},
       postNote:async payload=>{window.drafts.push(payload);if(m==='cancel')throw Error('cancel')}
     }}
   },mode)
   await p.goto(url)
   if(mode!=='offline')await p.addStyleTag({content:':root{--safe-area-inset-top:44px;--safe-area-inset-bottom:21px}'})
   const skip=async ms=>{await p.clock.fastForward(ms);await p.clock.runFor(40)}
   const tap=id=>p.locator('#'+id).tap()
   const snap=async name=>{if(process.env.SCREENSHOTS)await p.screenshot({path:path.join(process.env.SCREENSHOTS,'work-'+name+'.png')})}
   const exportCover=async name=>{
     const img=p.locator('#noteImage')
     await img.evaluate(el=>el.decode())
     assert.deepEqual(await img.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1080,1440])
     if (process.env.SCREENSHOTS) fs.writeFileSync(path.join(process.env.SCREENSHOTS,'note-'+name+'.jpg'),Buffer.from((await img.getAttribute('src')).split(',')[1],'base64'))
   }
   await skip(110)
   await p.locator('.shop').first().tap()
   await p.keyboard.down('KeyA');await skip(500);await p.keyboard.up('KeyA');await skip(30000);await skip(550)
   await snap('result'+mode)
   if(mode!=='offline')assert.equal(await p.evaluate(()=>drafts.length),0)
   await p.evaluate(()=>{document.getElementById('makeNote').click();document.getElementById('makeNote').click()})
   await skip(100)
   if(mode!=='offline'){
     const drafts=await p.evaluate(()=>window.drafts)
     assert.equal(drafts.length,1)
     assert.deepEqual(drafts[0].mediaInfo,{image_resources:[{url:'draft.jpg'}]})
     assert.match(drafts[0].content,/煎蛋1口/)
     assert.equal(drafts[0].content.split('[话题]#').length-1,6)
     assert.equal(await p.evaluate(()=>window.jpg.startsWith('data:image/jpeg;base64,')),true)
     if(mode==='native')await tap('peekNote')
   }
   await p.locator('#notePanel').waitFor({state:'visible'})
   if(mode!=='offline')assert.equal(await p.evaluate(()=>document.getElementById('noteCopy').value===drafts[0].title+'\n\n'+drafts[0].content),true)
   await exportCover('feast')
   assert.match(await p.locator('#noteCopy').inputValue(),/早餐店/)
   if(mode!=='offline')assert.equal(await p.evaluate(()=>window.jpg===document.getElementById('noteImage').src),true)
   await snap('preview'+mode)
   if(mode==='offline'){
     await p.setViewportSize({width:320,height:480});await skip(100);await snap('smallpreview')
     await p.keyboard.press('Escape')
     await tap('retry')
     await p.evaluate(()=>{
       const advance=Shift.advance
       Shift.advance=(s,ms)=>{
         if (!ms) return
         Shift.advance=advance
         Object.assign(s,{bites:[4,14],lastDish:1,lastPoints:3,size:3,score:46,time:30000,result:'off',checks:5})
       }
     })
     await p.keyboard.down('KeyD');await skip(100);await p.keyboard.up('KeyD');await skip(600)
     await tap('makeNote')
     await exportCover('stuffed')
     await snap('smallstuffed')
   }
   await tap('closeNote')
   await tap('again')
   assert.equal(await p.locator('#choose').innerText(),'炸鸡店')
   await p.keyboard.down('KeyD');await skip(5500);await p.keyboard.up('KeyD')
   await skip(180);await snap('startled'+mode)
   await skip(500);await snap('swipe'+mode)
   await skip(2220)
   if(mode!=='offline'){
     await tap('peekNote');await exportCover('caught')
     await snap('caught'+mode)
     assert.equal(await p.evaluate(()=>drafts.length),1)
     await tap('openNote')
     assert.equal(await p.evaluate(()=>drafts.length),2)
   }else await tap('makeNote')
   assert.equal(await p.locator('#again').innerText(),'再来一局')
   await p.evaluate(async m=>{
     if(m==='cancel')await audioContext.close()
     else {
       await audioContext.suspend()
       audioContext.interrupted=m==='native'
     }
     starts.length=0
   },mode)
   await tap('closeNote')
   await tap('again')
   assert.equal(await p.locator('#choose').innerText(),'炸鸡店')
   // AudioContext.resume() resolves asynchronously, even after the tap handler returns.
   await p.waitForFunction(()=>starts.some(([type,offset])=>type==='AudioBufferSourceNode' && offset===.18),null,{polling:20})
   assert.equal(await p.evaluate(()=>audioContext.state),'running',mode+' replay')
   await p.keyboard.down('KeyA');await skip(500);await p.keyboard.up('KeyA')
   assert.ok(await p.evaluate(()=>starts.some(([type])=>type==='OscillatorNode')),mode+' bite')
   await tap('sound');await tap('pause')
   await p.evaluate(()=>{starts.length=0})
   await tap('retry')
   await p.keyboard.down('KeyA');await skip(500);await p.keyboard.up('KeyA')
   assert.deepEqual(await p.evaluate(()=>starts),[])
   await p.close()
   console.log(mode,'passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
