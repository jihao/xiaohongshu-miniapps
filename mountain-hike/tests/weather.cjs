const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({headless:true})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   let clock=1,queue=[]
   window.requestAnimationFrame=fn=>queue.push(fn)
   window.advance=n=>{for(let i=0;i<n;i++){
    clock+=1000/30
    const jobs=queue;queue=[]
    for(const fn of jobs)fn(clock)
   }}
  })
  const url=process.env.HIKE_URL||'http://127.0.0.1:57433/?v=weather'
  await p.goto(url)
  await p.evaluate(()=>{start();practice=true})
  const counts=await p.evaluate(async()=>{
   enter(2,7);await picture(2).decode();opening=3
   const paint=weather.paint
   let counts
   weather.paint=(ctx,part,...args)=>{
    counts[part]++
    paint(ctx,part,...args)
   }
   function observe(hz){
    counts={terrain:0,lighting:0,ripples:0,wake:0}
    for(let i=0;i<hz;i++)draw(1/hz)
    return counts
   }
   const normal=observe(60)
   observe(30)
   const slow=observe(30)
   for(let i=0;i<3;i++)observe(60)
   const restored=observe(60)
   enter(1,9);await picture(1).decode();opening=3
   observe(60)
   const still=terrain.node.toDataURL()
   // Budget actual texture and path submissions, including the low-FPS pass.
   const ctx=lighting.ctx,source=picture(1)
   const drawImage=ctx.drawImage,gradient=ctx.createRadialGradient,stroke=ctx.stroke
   let strips=0,lights=0,paths=0
   ctx.drawImage=function(img,...args){
    if(img===source)strips++
    return drawImage.call(this,img,...args)
   }
   ctx.stroke=function(...args){paths++;return stroke.apply(this,args)}
   ctx.createRadialGradient=function(...args){
    lights++
    return gradient.apply(this,args)
   }
   function fordSample(hz){
    strips=paths=0
    const sample=observe(hz)
    return {...sample,strips,paths}
   }
   const ford=fordSample(60)
   observe(30)
   const fordSlow=fordSample(30)
   for(let i=0;i<3;i++)observe(60)
   const fordRestored=fordSample(60)
   ctx.stroke=stroke
   ctx.drawImage=drawImage
   ctx.createRadialGradient=gradient
   const unchanged=terrain.node.toDataURL()===still
   weather.paint=paint
   return {normal,slow,restored,ford,fordSlow,fordRestored,unchanged,lights,density:lighting.density}
  })
  for(const key of ['normal','restored']){
   assert(Math.abs(counts[key].terrain-24)<=1)
   assert(Math.abs(counts[key].lighting-10)<=1)
   assert.equal(counts[key].wake,60)
  }
  assert(Math.abs(counts.slow.terrain-20)<=1)
  assert(Math.abs(counts.slow.lighting-8)<=1)
  assert.equal(counts.slow.wake,30)
  assert(counts.unchanged)
  assert.equal(counts.lights,0)
  for(const [sample,hz,fps] of [[counts.ford,15,60],[counts.fordSlow,10,30],[counts.fordRestored,15,60]]){
   assert.equal(sample.terrain,0)
   assert.equal(sample.lighting,0)
   assert(sample.strips<=sample.ripples*22,'too many ford texture reads')
   if(fps===60)assert(sample.strips>0,'missing flowing water texture')
   else assert.equal(sample.strips,0)
   assert(sample.paths>0&&sample.paths<=sample.ripples*4)
   assert.equal(sample.wake,fps)
   assert(Math.abs(sample.ripples-hz)<=1)
  }
  assert(counts.density<=.8)
  console.log('Layer updates per second',counts)
  // Exercise all the transitions and the compositor between layer updates.
  for(let i=0;i<9;i++){
   const ok=await p.evaluate(async i=>{
    enter(i,0)
    await Promise.all([picture(i).decode(),picture(i+1).decode()])
    opening=3
    crossing={level:i,time:0,next:R.levels[i+1].name,color:s.l.color}
    advance(49)
    if(crossing||s.level!==i+1)return false
    for(let j=0;j<20;j++){
     draw(1/60)
     for(const layer of [terrain,lighting]){
      if(layer.scene!==s)return false
      const m=new DOMMatrix(layer.node.style.transform==='none'?undefined:layer.node.style.transform)
      const x=m.a*(layer.x+layer.pad+s.x*layer.scale)+m.e-layer.pad
      const y=m.d*(layer.y+layer.pad+s.y*layer.scale)+m.f-layer.pad
      if(Math.hypot(x-ox-s.x*scale,y-oy-s.y*scale)>.03)return false
     }
    }
    return true
   },i)
   assert(ok,'layer alignment after level '+(i+1))
  }
  for(const [level,cp] of [[0,0],[1,0],[1,9],[1,10],[1,19],[2,0],[2,7],[3,9],[4,16],[5,3],[6,6],[7,14],[8,8],[9,21]]){
   const result=await p.evaluate(async([level,cp])=>{
    enter(level,cp);await picture(level).decode();opening=2;advance(3)
    const state=()=>[s.x,s.y,s.raceMs,s.falls,s.steps]
    const before=state()
    const canvas=document.createElement('canvas')
    canvas.width=390;canvas.height=844
    const ctx=canvas.getContext('2d'),draw=mountainWeather()
    // Inspect the actual stencil at the centre of every physics cell.
    const original=ctx.clip.bind(ctx)
    let stencil
    ctx.clip=(...args)=>{if(args[0] instanceof Path2D)stencil=args[0];original(...args)}
    const paint=()=>{
     ctx.clearRect(0,0,W,H)
     draw.advance(s,1/30)
     for(const part of level===1?['ripples']:['terrain','lighting'])draw.paint(ctx,part,picture(level),ox,oy,scale,W,H)
    }
    const read=()=>ctx.getImageData(0,0,W,H).data
    paint()
    let wet=0
    if(stencil){
     canvas.width=s.l.width*2;canvas.height=s.l.height*2
     ctx.setTransform(2,0,0,2,.5,.5);ctx.fill(stencil)
     const mask=ctx.getImageData(0,0,canvas.width,canvas.height).data
     for(let i=0;i<mask.length/4;i++)if(mask[4*i+3]>128){
      if(s.l.at(2*(i%canvas.width),2*Math.floor(i/canvas.width))>=0)throw Error('wet rock '+level+' '+i)
      wet++
     }
     canvas.width=W;canvas.height=H;paint()
    }
    const a=read()
    for(let i=0;i<19;i++)paint()
    const b=read()
    let changed=0
    for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+3]-b[i+3])>4||Math.abs(a[i]-b[i])>8)changed++
    if(level===1){
     // A normal stone hop still gets an immediate wake in reduced quality.
     const state={...s,bound:true}
     draw.advance(state,1/30)
     state.bound=null
     draw.advance(state,1/30)
     draw.advance(state,.18)
     const riverStencil=stencil
     ctx.clearRect(0,0,W,H)
     draw.paint(ctx,'wake',picture(level),ox,oy,scale,W,H)
     if(!stencil||stencil===riverStencil)throw Error('missing local landing mask')
     const wake=read()
     if(cp===10&&!wake.some((v,i)=>i%4===3&&v>0))throw Error('missing wake')
     ctx.setTransform(1,0,0,1,0,0)
     for(let y=152;y<240;y+=.5)for(let x=s.x/4-22;x<=s.x/4+22;x+=.5){
      if(ctx.isPointInPath(stencil,x,y)&&!ctx.isPointInPath(riverStencil,x,y))throw Error('wake on dry rock')
     }
    }
    const after=state()
    return {changed,wet,stable:before.join()===after.join()}
   },[level,cp])
   console.log(level+1,cp,result)
   assert(result.changed>100&&result.stable)
   if([1,2,3].includes(level))assert(result.wet>1000)
  }
  // Force a short jump in the stream and a late plunge from a cave ledge.
  // Both must enter open water, and the splash tail must not run the clock.
  for(const [level,cp,dx,dy] of [[1,9,43,18],[2,7,0,59]]){
   await p.evaluate(async([level,cp])=>{
    enter(level,cp);await picture(level).decode();opening=2;advance(3)
   },[level,cp])
   await p.mouse.move(170,590)
   await p.mouse.down()
   await p.mouse.move(170+dx,590+dy)
   await p.evaluate(()=>advance(16))
   await p.mouse.up()
   const entry=await p.evaluate(()=>{
    let first,ms,tail=0
    for(let i=0;i<120&&el('end').hidden;i++){
     advance(1)
     if(rig.entry&&!first){
      const {x,y}=rig.entry
      first={air:s.air,dry:s.l.at(4*x,4*y)>=0,x,y}
     }
     if(s.stage==='lost'){
      if(ms===undefined)ms=s.raceMs
      else if(s.raceMs!==ms)throw Error('splash tail counted against player')
      tail++
     }
    }
    return {first,tail,done:!el('end').hidden,falls:s.falls}
   })
   assert(entry.first&&!entry.first.dry&&entry.done&&entry.falls===1,JSON.stringify(entry))
   if(level===2)assert(entry.first.y>160&&entry.first.air>.5&&entry.tail>2)
   await p.locator('#retry').tap()
   assert(await p.evaluate(()=>!rig.entry&&s.falls===1&&s.stage==='walk'))
  }
  await p.evaluate(()=>book(true))
  const paused=await p.evaluate(()=>[cv,terrain.node,lighting.node].map(node=>node.toDataURL()))
  await p.evaluate(()=>advance(60))
  assert(await p.evaluate(data=>[cv,terrain.node,lighting.node].every((node,i)=>node.toDataURL()===data[i]),paused))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload()
  assert(await p.evaluate(async()=>{
   start();enter(1,9);await picture(1).decode();advance(5)
   const snapshot=()=>[cv,terrain.node,lighting.node].map(node=>node.toDataURL()).join()
   const a=snapshot()
   advance(30)
   return reduced&&a===snapshot()
  }))
  assert.deepEqual(errors,[])
  console.log('All weather layers, dry footholds, pause and reduced motion passed.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
