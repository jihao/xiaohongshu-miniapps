const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch({headless:true});try{
const p=await b.newPage({viewport:{width:376,height:812},hasTouch:true,isMobile:true})
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
await p.addInitScript(()=>{let clock=1,id=0,queue=[];window.requestAnimationFrame=fn=>{queue.push(fn);return ++id};window.advance=(count)=>{for(let i=0;i<count;i++){const jobs=queue;queue=[];clock+=50;jobs.forEach(f=>f(clock))}}})
const url=process.env.HIKE_URL||'http://127.0.0.1:57433/?v=shanxing'
const shot=id=>p.screenshot({path:'/private/tmp/sound-'+id+'.png'})
const cp=await p.context().newCDPSession(p)
async function touch(type,x=0,y=0){await cp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:(type==='End'||type==='Cancel')?[]:[{x:x+178,y:y+651,id:1}]})}
const advance=n=>p.evaluate(t=>advance(t),n)
const load=async(i,k=0)=>{await p.evaluate(async([i,k])=>{enter(i,k);await picture(i).decode()},[i,k]);await advance(48)}
// Simulate the host SDK only in this test. No submissions or shares leave the page.
await p.addInitScript(()=>{
 window.played=[];window.calls=[];window.db={}
 const start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){
  window.played.push([this.buffer.duration,this.context.state])
  return start.apply(this,args)
 }
 window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000}},miniTool:{
  async setStorage({key,data}){db[key]=data;return {errMsg:'setStorage:ok'}},
  async getStorage({key}){return {data:db[key]}},
  async submitScore(opts){calls.push(opts);return {score:opts.score}},
  async getRankList(opts){
   calls.push(opts)
   if(opts.period==='day')throw {errCode:1005}
   if(opts.period==='week')return {data:[]}
   if(calls.filter(x=>x.period==='all').length===1)throw {errCode:2002}
   return {data:[{rank:1,nickname:'云里看山',score:-346.82},{rank:2,nickname:null,score:-407.05}]}
  },
  async getMyRank(){return {status:'EXACT',rank:2,score:-407.05}},
  async postNote(opts){window.note=opts},
  async share(opts){calls.push({type:opts.type,png:(opts.image_resource||'').slice(0,22)})}
 }}
})
await p.goto(url)
assert.equal(await p.title(),'山行')
assert.equal(await p.locator('.brand img').getAttribute('alt'),'山行')
await shot('home')
await p.locator('#homeSound').tap()
assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false')
await p.locator('#homeSound').tap()
await p.locator('#homeShare').tap()
await shot('invite')
await p.locator('#switchLine').tap()
await p.locator('#post').tap()
assert(await p.evaluate(()=>note.pageType==='photo_publish'&&note.mediaInfo.image_resources[0].url.startsWith('data:image/jpeg')&&note.title.includes('山顶')))
await p.locator('#closeSheet').tap()
await p.locator('#start').tap()
const tap=id=>p.locator('#'+id).tap({timeout:2500})
const state=()=>p.evaluate(()=>[s.raceMs,s.falls,s.stage])
await load(0)
assert.deepEqual(await state(),[0,0,'walk'])
await touch('Start');await touch('Move',-57,-29)
await p.waitForTimeout(240)
await advance(15);await touch('End');await advance(12)
const initial=await state()
assert(initial[0]>1000)
await tap('pause');await advance(40);assert.deepEqual(await state(),initial)
await tap('invite');await tap('resume')
const logs=await p.evaluate(()=>played)
console.log('decoded and playing',logs)
assert(logs.length>=2&&logs.every(x=>x[1]==='running'))
// Red Maple Ford: only a deliberate release can jump. A cancel never commits.
await load(1)
const feet=()=>p.evaluate(()=>[s.x,s.y,s.steps,s.falls])
const origin=await feet()
await touch('Start');await touch('Move',0,62);await advance(55)
assert.deepEqual(await feet(),origin)
assert(await p.evaluate(()=>s.aim&&!s.aim.ok&&!s.bound))
await touch('Move',58,12);await advance(52)
assert.deepEqual(await feet(),origin)
assert(await p.evaluate(()=>s.aim.ok&&!!s.aim.stream))
await shot('creek')
await touch('Move',8,3);await touch('End');await advance(25)
assert.deepEqual(await feet(),origin)
await touch('Start');await touch('Move',58,12);await advance(6)
await touch('Cancel');await advance(24)
assert.deepEqual(await feet(),origin)
await touch('Start');await touch('Move',58,12);await advance(12)
const target=await p.evaluate(()=>[s.aim.x,s.aim.y,1,0])
await touch('End');await advance(4)
assert(await p.evaluate(()=>!!s.bound&&s.jumpZ>0))
await touch('Start');await touch('Move',58,12);await advance(36);await touch('End');await advance(40)
assert.deepEqual(await feet(),target)
await load(1,9)
await touch('Start');await touch('Move',54,11);await advance(60)
assert(await p.evaluate(()=>s.aim.ok&&!s.aim.stream&&s.stage==='walk'&&s.x===255*4))
await touch('End');await advance(25)
assert(await p.evaluate(()=>s.cp===10&&s.stage==='walk'&&!s.bound&&s.falls===0))
// Traverse the complete stream through the same touch handlers players use.
await load(1)
let crossings=0,leaps=0,waypoint=1
while(crossings<35){
 const next=await p.evaluate(i=>{
  const x=s.x/4,y=s.y/4,path=s.l.path
  const edge=R.atLip(s)
  while(i<path.length-1&&(path[i][3]<=s.meters+.16||Math.hypot(path[i][0]-x,path[i][1]-y)<4))i++
  if(edge)i=edge.index+1
  if(s.leap)i=Math.max(i,s.leap.index+2)
  const a=Math.atan2(path[i][1]-y,path[i][0]-x)
  const r=edge?30+50*(Math.hypot(edge.b[0]-x,edge.b[1]-y)/edge.distance-.61)/.8:59
  return {x:Math.cos(a)*r,y:Math.sin(a)*r,i,leap:!!edge}
 },waypoint)
 waypoint=next.i
 await touch('Start');await touch('Move',next.x,next.y);await advance(14)
 assert(await p.evaluate(()=>!!s.aim&&s.aim.ok),'bad aim at '+waypoint)
 if(next.leap)leaps++
 await touch('End');crossings++
 await advance(35)
 const status=await p.evaluate(()=>[s.level,s.stage,s.falls,!!crossing])
 assert.equal(status[2],0)
 if(status[0]===2||status[3])break
 assert.equal(status[1],'walk')
}
assert(crossings<35&&leaps===1)
console.log('Stream complete:',crossings,'touch releases including',leaps,'long jump.')
// The annotated 64.6 m checkpoint. Same pressure, two different sides.
await load(2,4)
await touch('Start');await touch('Move',-34,-48);await advance(53)
await shot('inner')
await touch('Move',-58,-10);await advance(28);await touch('End');await advance(12)
assert(await p.evaluate(()=>s.stage==='walk'&&s.falls===0&&s.meters>66))
await shot('ledge')
await load(2,4)
await touch('Start');await touch('Move',-56,-18);await advance(45);await touch('End')
assert(await p.evaluate(()=>s.stage==='lost'&&s.falls===1))
// Continuous steering on each main route and both forks. No direct position
// changes during a run. Stop at wind gusts and release at the jump lips.
async function walkLevel(level,fork=false){
 await load(level)
 const route=await p.evaluate(alt=>{
  const path=s.l.path.slice()
  if(alt){
   const [a,b]=s.l.fork
   path.splice(a,b-a+1,...s.l.routes[1])
  }
  return path
 },fork)
 await touch('Start')
 let dest=1,jumps=0
 for(let n=0;n<450;n++){
  const st=await p.evaluate(()=>({
   x:s.x/4,y:s.y/4,stage:s.stage,meters:s.meters,wind:s.wind,lip:R.atLip(s),
   after:s.leap&&s.leap.index,done:!!crossing||s.stage==='clear'||s.stage==='done',
   falls:s.falls,expected:s.l.jumps.length
  }))
  if(st.done){
   await touch('End')
   assert.equal(st.falls,0);assert.equal(jumps,st.expected)
   console.log('Passed',level+1,fork?'fork':'main',st.meters,'m',jumps,'jumps')
   return
  }
  assert.equal(st.stage,'walk',JSON.stringify({level,dest,st}))
  const {x,y,lip}=st
  if(Math.hypot(route[dest][0]-x,route[dest][1]-y)<4&&dest<route.length-1)dest++
  if(lip)dest=lip.index+1
  if(st.after!==undefined)dest=Math.max(dest,st.after+2)
  const a=Math.atan2(route[dest][1]-y,route[dest][0]-x)
  const power=lip?30+50*(Math.hypot(lip.b[0]-x,lip.b[1]-y)/lip.distance-.61)/.8:st.wind>.45?0:59
  await touch('Move',power*Math.cos(a),power*Math.sin(a));await advance(4)
  if(lip){
   assert(await p.evaluate(()=>s.aim&&s.aim.ok))
   await touch('End');await advance(23);await touch('Start')
   jumps++
  }
 }
 assert.fail('Stalled at '+[level,dest])
}
await p.evaluate(()=>{practice=true})
for(const level of [0,2,3,4,5,6,7,8,9]){
 await walkLevel(level)
 if(level===0||level===7)await walkLevel(level,true)
}
await p.evaluate(()=>{practice=false})
await load(8,8)
await touch('Start');await touch('Move',45,-8);await advance(8);await touch('End')
await advance(48)
let failed=await state()
assert.deepEqual(failed.slice(1),[1,'lost'])
assert(await p.evaluate(()=>played.some(([t])=>t>2.3)))
await shot('lost')
await tap('retry')
assert.deepEqual(await state(),[failed[0],1,'walk'])
await advance(10);assert((await state())[0]>failed[0])
await tap('pause');await tap('sound');await tap('resume')
const before=await p.evaluate(()=>played.length)
await touch('Start');await touch('Move',51,20);await advance(12);await touch('End');await advance(24)
assert.equal(await p.evaluate(()=>played.length),before)
await load(9)
await p.evaluate(()=>{Object.assign(s,{stage:'done',meters:320,steps:1481,falls:2,raceMs:407050});finish()})
await shot('peak')
await tap('report');await shot('poster')
require('node:fs').writeFileSync('/private/tmp/sound-export.png',Buffer.from(await p.evaluate(()=>el('card').toDataURL().split(',')[1]),'base64'))
await tap('post');assert(await p.evaluate(()=>note.content.includes('#山行')&&note.content.includes('06:47.05')&&note.title.includes('2 次')))
await tap('sendImage');await tap('closeSheet')
await tap('submit')
await p.waitForSelector('#ranking li',{timeout:3000})
await shot('board')
const calls=await p.evaluate(()=>calls)
assert.equal(calls[0].type,'card');assert.equal(calls[1].png,'data:image/png;base64,')
assert.deepEqual(calls[2],{board:1,score:-407.05})
assert.equal(await p.locator('#ranking li').count(),2)
await p.locator('[data-period="week"]').tap()
assert.match(await p.locator('#mine').textContent(),/还没有人/)
await p.locator('[data-period="day"]').tap()
assert(await p.locator('#tabs').isHidden())
await tap('closeBoard')
await tap('results');assert.match(await p.locator('#ranking').textContent(),/06:47.05/);await tap('closeBoard')
await tap('toHome');assert.deepEqual(await state(),[0,0,'walk'])
await tap('homeScores');assert.equal(await p.locator('#ranking li').count(),1);await tap('closeBoard')
await tap('start');await advance(4);await touch('Start');await touch('Move',-57,-29);await advance(11);await touch('End')
await tap('pause');await tap('menuHome');const held=await state()
await advance(30);assert.deepEqual(await state(),held)
assert.match(await p.locator('#start').textContent(),/继续/)
await tap('chooseStage');await p.locator('#list button').nth(3).tap()
assert(await p.evaluate(()=>practice&&s.level===3))
await p.evaluate(()=>{practice=true;Object.assign(s,{stage:'clear',raceMs:25000});finish()})
assert(await p.locator('#submit').isHidden())
// Reproduce the practice retry card with a long clock and checkpoint label.
for(const [width,height] of [[320,568],[376,812],[1217,1002]]){
 await p.setViewportSize({width,height})
 await p.evaluate(()=>resize())
 await load(3,14)
 await p.evaluate(()=>{
  Object.assign(s,{stage:'lost',meters:105.7,steps:247,raceMs:104660,falls:7,reason:'没踩到实处，下一次试着收短步幅'})
  finish()
 })
 assert.match(await p.locator('#retry').textContent(),/103\.8/)
 const [retry,report,results,back]=await Promise.all(['retry','report','results','back'].map(id=>p.locator('#'+id).boundingBox()))
 assert(retry.width>report.width*2&&retry.y+retry.height<=report.y)
 assert(report.y===results.y&&Math.abs(report.width-results.width)<1&&report.height===results.height)
 assert(back.y>=results.y+results.height&&back.y+back.height<=height)
 await tap('results');await tap('closeBoard');await tap('report');await tap('closeSheet')
 await tap('retry')
 assert(await p.evaluate(()=>s.cp===14&&s.stage==='walk'&&s.falls===7&&s.steps===247))
}
assert.deepEqual(errors,[])
console.log('Clock, fall + retry, audio, mute, invitation, poster, ranking, practice passed.')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
