const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   let clock=1,queue=[]
   window.requestAnimationFrame=fn=>queue.push(fn)
   window.advance=n=>{
    for(let i=0;i<n;i++){
     clock+=1000/30
     const calls=queue
     queue=[]
     calls.forEach(f=>f(clock))
    }
   }
  })
  await page.goto(process.env.HIKE_URL||'http://127.0.0.1:57433/?v=footing')
  await page.evaluate(()=>{
   start()
   practice=true
   const paint=ring
   window.rings=[]
   ring=(...args)=>{rings.push(args[3]);return paint(...args)}
  })
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,x=0,y=0)=>cdp.send('Input.dispatchTouchEvent',{
   type:'touch'+type,touchPoints:type==='Cancel'?[]:[{x:182+x,y:655+y,id:1}]
  })
  // Start just before a narrow, sloped, wet or gusty section in each scene.
  for(const [level,k] of [8,0,0,12,6,0,3,3,1,10].entries()){
   await page.evaluate(async([i,k])=>{
    enter(i,k)
    await picture(i).decode()
    opening=2.2
    advance(2)
   },[level,k])
   await touch('Start')
   const dir=await page.evaluate(()=>{
    const [x,y]=R.waymarks(s).find(a=>a[2]>s.meters+.16)
    return Math.atan2(y-s.y/4,x-s.x/4)
   })
   const angle=level===1 ? .01 : dir
   await touch('Move',72*Math.cos(angle),72*Math.sin(angle))
   const yellow=await page.evaluate(()=>{
    for(let n=0;n<24;n++){
     rings.length=0
     advance(1)
     if(rings.includes('#ffcf46'))return !s.aim||s.aim.ok&&s.aim.tight
    }
    return false
   })
   assert(yellow,'missing yellow marker on level '+(level+1))
   assert(await page.evaluate(()=>{
    markers.checked=false
    rings.length=0
    draw(0)
    markers.checked=true
    return rings.length===0
   }),'hidden marker was still drawn')
   await touch('Cancel')
  }
  assert.deepEqual(errors,[])
  console.log('Yellow footholds and hidden guides passed on all ten levels.')
 }finally{await browser.close()}
})()
