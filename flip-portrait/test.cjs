// Run with Playwright available in the local Node environment.
const assert=require('node:assert/strict')
const { chromium }=require('playwright')
const { pathToFileURL }=require('node:url')
const path=require('node:path')
const url=pathToFileURL(path.join(__dirname,'web/index.html')).href
const errors=[]
const recast=[8,13,14,19,21,22]
async function check() {
  const browser=await chromium.launch({channel:'chrome'})
  try {
    await checkFaces(browser)
    const page=await browser.newPage({viewport:{width:1060,height:760},hasTouch:true})
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    page.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url())})
    await page.goto(url)
    await page.waitForSelector('#mix:enabled')
    assert.equal(await page.title(),'美女摇一摇')
    assert.equal(await page.locator('main').getAttribute('aria-label'),'美女摇一摇')
    await page.evaluate(()=>{
      window.played=0
      for(const audio of document.querySelectorAll('audio')){
        audio.addEventListener('playing',()=>window.played++)
      }
    })
    const capture=async name=>{
      if(process.env.SHOTS) {
        await page.waitForTimeout(300)
        await page.screenshot({path:path.join(process.env.SHOTS,'flip-'+name+'.png'),fullPage:true})
      }
    }
    const parts=async()=> (await page.locator('#portrait').getAttribute('aria-label')).split(' · ')
    const base=await parts()
    assert.equal(base.length,4)
    await capture('desktop')
    const result=await page.evaluate(()=>{
      const ids=new Set(), {names,serial}=Studio
      for(let h=0;h<names[0].length;h++)
        for(let f=0;f<names[1].length;f++)
          for(let b=0;b<names[2].length;b++)
            for(let c=0;c<names[3].length;c++) ids.add(serial([h,f,b,c]))
      return [names.map(x=>x.length),ids.size,Math.min(...ids),Math.max(...ids)]
    })
    assert.deepEqual(result,[[10,22,6,39],51480,1,51480])
    assert.equal(await page.evaluate(()=>Studio.serial([9,11,5,38])),28080)
    assert.equal(await page.evaluate(()=>Studio.serial([0,12,0,0])),28081)
    assert.equal(await page.evaluate(()=>Studio.serial([2,2,2,12])),2863)
    assert.equal(await page.evaluate(()=>Studio.serial([5,11,3,11])),11232)
    assert.equal(await page.evaluate(()=>Studio.serial([0,0,4,0])),11233)
    assert.equal(await page.evaluate(()=>Studio.serial([5,11,5,38])),16848)
    assert.equal(await page.evaluate(()=>Studio.serial([6,0,0,0])),16849)
    // Measure the rendered silhouette on the mint dress and the separately drawn tee.
    // Local file canvases cannot be sampled directly. Capture a single row per look.
    await page.evaluate(()=>{
      const sample=document.createElement('canvas')
      sample.id='sample'
      sample.width=600
      sample.height=12
      sample.style='position:fixed;top:0;left:0;width:600px;height:12px;z-index:999'
      document.body.append(sample)
      // Measure geometry against a solid reference before the rim light is added.
      const strip=sample.getContext('2d')
      strip.fillStyle='#00ff00'
      strip.fillRect(0,0,600,12)
      const c=document.createElement('canvas')
      c.width=600
      c.height=800
      for(const [i,outfit] of [1,38].entries()){
        for(let shape=0;shape<6;shape++){
          Studio.drawSubject(c,[2,2,shape,outfit])
          strip.drawImage(c,0,435,600,1,0,i*6+shape,600,1)
        }
      }
    })
    const pixels=await page.locator('#sample').screenshot()
    const shoulders=await page.evaluate(async png=>{
      const img=new Image()
      img.src='data:image/png;base64,'+png
      await img.decode()
      const sample=document.querySelector('#sample')
      sample.remove()
      const ctx=document.createElement('canvas').getContext('2d')
      ctx.canvas.width=600
      ctx.drawImage(img,0,0)
      return [0,6].map(offset=>[0,1,2,3,4,5].map(shape=>{
        const row=ctx.getImageData(0,offset+shape,600,1).data
        const background=x=>row[x*4+1]-row[x*4]>90
        let left=0,right=599
        while(left<300 && background(left)) left++
        while(right>300 && background(right)) right--
        return right-left+1
      }))
    },pixels.toString('base64'))
    console.log('Shoulder widths at 600px',shoulders)
    for(const [slim,athletic,fitted,full,pear,hourglass] of shoulders){
      assert.equal(pear,fitted)
      assert.equal(hourglass,fitted)
      assert.ok(slim>300 && slim<fitted && fitted<athletic)
      assert.ok(Math.max(full,athletic)<=fitted*1.05)
    }
    // The fitted and hourglass cuts must share arm outlines, even below the bust.
    const armsMatch=await page.evaluate(()=>{
      const canvas=document.createElement('canvas')
      canvas.width=600
      canvas.height=800
      const context=canvas.getContext('2d')
      const draw=context.drawImage.bind(context)
      let outer=[]
      context.drawImage=(...args)=>{
        const [,sx,sy,sw,sh,x,y,w,h]=args
        if(h===1 && y>=458 && y<800 && x<80) outer.push([sx,sy,sw,sh,x,y,w])
        draw(...args)
      }
      for(const outfit of [1,9,15,38]){
        outer=[]
        Studio.draw(canvas,[2,2,2,outfit])
        const reference=outer
        outer=[]
        Studio.draw(canvas,[2,2,5,outfit])
        if(reference.length<300||JSON.stringify(reference)!==JSON.stringify(outer))return false
      }
      return true
    })
    assert.ok(armsMatch)
    for (const [i,zone] of (await page.locator('.zone').all()).entries()) {
      const {x,y,width,height}=await zone.boundingBox()
      await page.mouse.move(x+width*.67,y+height*.5)
      await page.mouse.down()
      await page.mouse.move(x+width*.2,y+height*.5,{steps:5})
      await page.mouse.up()
      const changed=await parts()
      assert.deepEqual(changed.map((v,j)=>v!==base[j]),base.map((_,j)=>i===j))
      await zone.locator('button').first().click()
      assert.deepEqual(await parts(),base)
    }
    assert.deepEqual((await page.locator('footer button').allTextContents()).map(x=>x.trim()),['摇一摇','保存','发笔记'])
    assert.equal(await page.locator('.zone button').count(),8)
    for(const [width,height] of [[320,568],[375,667],[430,932],[844,390],[390,844]]) {
      await page.setViewportSize({width,height})
      await page.waitForFunction(()=>Math.abs(document.querySelector('#zones').lastChild.getBoundingClientRect().bottom-document.querySelector('figure').getBoundingClientRect().bottom)<1)
      const metrics=await page.evaluate(()=>{
        const rect=q=>document.querySelector(q).getBoundingClientRect()
        return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,
          rect('#portrait').width,rect('#portrait').height,rect('#mix').bottom,
          rect('.zone:last-child button').bottom,rect('#mix').top]
      })
      assert.deepEqual(metrics.slice(0,3),[width,height,width])
      assert.ok(metrics[3]>height*.85 && metrics[4]<=height && metrics[5]<metrics[6])
      if(width===320)await capture('small')
      if(width===844)await capture('landscape')
    }
    await page.waitForSelector('#zones.idle',{timeout:5000})
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.zone button')).opacity==='0')
    await capture('mobile')
    await page.tap('#note')
    assert.ok(await page.locator('#draft').isVisible())
    assert.ok(await page.locator('#continueNote').isHidden())
    assert.ok((await page.inputValue('#copy')).includes(base[3]))
    await capture('note-offline')
    await page.tap('#dismiss')
    await page.waitForSelector('#zones.idle',{timeout:5000})
    await page.mouse.move(200,320)
    await page.mouse.down()
    await page.mouse.move(120,320,{steps:4})
    await page.mouse.up()
    assert.notEqual((await parts())[1],base[1])
    assert.equal(await page.locator('#zones.idle').count(),1)
    await page.touchscreen.tap(30,285)
    await page.waitForSelector('#zones:not(.idle)')
    assert.notEqual((await parts())[1],base[1])
    await page.locator('.zone').nth(1).locator('button').first().tap()
    assert.deepEqual(await parts(),base)
    const names=await page.evaluate(()=>Studio.names)
    const badge=page.locator('#rank b')
    const initialTier=await badge.innerText()
    const tiers=new Set()
    for(const [i,zone] of (await page.locator('.zone').all()).entries()){
      const next=zone.locator('button').last()
      const previous=zone.locator('button').first()
      const visited=new Set()
      for(let j=0;j<names[i].length;j++){
        await next.tap()
        const index=(names[i].indexOf(base[i])+j+1)%names[i].length
        const expected=base.slice()
        expected[i]=names[i][index]
        assert.deepEqual(await parts(),expected)
        assert.equal(await page.locator('#status.quiet').count(),1)
        assert.equal(await page.locator('#zones').innerText(),'')
        visited.add(expected[i])
        tiers.add(await badge.innerText())
        if(i===0 && index===6) await capture('seventh')
        if(i===1 && index===12) await capture('kface')
      }
      assert.equal(visited.size,names[i].length)
      await previous.tap()
      await next.tap()
      assert.deepEqual(await parts(),base)
      assert.equal(await badge.innerText(),initialTier)
    }
    assert.deepEqual([...tiers].sort(),['A','S','SS','SSS'])
    assert.equal(await page.evaluate(()=>window.played),0)
    await page.tap('#mix')
    await page.waitForFunction(()=>window.played===1 &&
      Array.from(document.querySelectorAll('audio')).some(a=>a.ended),null,{timeout:4500})
    assert.ok(await page.evaluate(()=>document.querySelector('#shakeSound').duration<.6))
    console.log('PASS: silent manual changes, local shake audio played to completion on tap')
    assert.ok((await parts()).every((v,i)=>v!==base[i]))
    await page.tap('#save')
    await page.waitForSelector('#photo:not([hidden])',{timeout:2000})
    await page.tap('#close')
    await page.addInitScript(()=>{
      window.xhs={miniTool:{getWindowInfo:async()=>({
        windowWidth:390,windowHeight:844,safeArea:{top:47,left:0,right:390,bottom:810},
        menuButtons:{capsule:{width:90,height:32,bottom:86}}
      })}}
    })
    await page.reload()
    await page.waitForSelector('#mix:enabled')
    assert.equal((await page.locator('#zones').boundingBox()).y,86)
    const mix=await page.locator('#mix').boundingBox()
    assert.ok(mix.y+mix.height<=810)
    await capture('safe')
    await page.waitForSelector('#zones.idle',{timeout:5000})
    const touch=await page.context().newCDPSession(page)
    for(const [i,zone] of (await page.locator('.zone').all()).entries()){
      const {y,height}=await zone.boundingBox()
      const slide=async(type,x)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:y+height/2}]:[]})
      const before=await parts()
      await slide('touchStart',145)
      await slide('touchMove',230)
      await slide('touchEnd')
      assert.equal(await page.locator('#zones.idle').count(),1)
      const after=await parts()
      assert.deepEqual(after.map((v,j)=>v!==before[j]),before.map((_,j)=>i===j))
    }
    await checkNative(browser)
    if(process.env.SHOTS) {
      const layouts={
        recastHair:[10,6,112,60],
        korean:[5,2,222,10],kFit:[10,10,108,100],
        seventhFit:[4,3,210,12],newHair:[4,1,294,4],hairStyles:[5,2,228,10],hairFit:[8,6,142,48],
        fitted:[2,1,495,2],shapes:[3,2,276,6],shoulders:[6,3,192,18],
        summer:[4,3,222,12],summerFit:[6,12,117,72],wardrobe:[6,7,144,39],
        cast:[6,2,200,12],fit:[13,18,90,234],collection:[5,4,192,20],
        four:[4,1,285,4],heads:[4,3,265,12]
      }
      for(const [key,[cols,rows,w,n]] of Object.entries(layouts)) {
        await page.setViewportSize({width:cols*w,height:Math.ceil(rows*w*4/3)})
        await page.evaluate(({key,cols,w,n,recast})=>{
          document.body.innerHTML=''
          document.body.style='display:grid;margin:0;padding:0;background:#0d1422;grid-template-columns:repeat('+cols+','+w+'px);align-content:start'
          for(let k=0;k<n;k++){
            const c=document.createElement('canvas')
            c.width=300;c.height=400;c.style.width='100%';c.style.height='auto';document.body.append(c)
            if(key==='recastHair'){
              Studio.draw(c,[k%10,recast[Math.floor(k/10)]-1,2,1])
              continue
            }
            if(key==='kFit'){
              Studio.draw(c,[k%10,12+Math.floor(k/10),2,1])
              continue
            }
            if(key==='four'||key==='heads'||key==='korean'){
              const face=key==='korean'?k+12:key==='four'?[2,8,9,11][k]:k
              c.width=450;c.height=600
              Studio.draw(c,[1,face,2,32])
              const pen=c.getContext('2d')
              pen.setTransform(1,0,0,1,0,0)
              pen.fillStyle='#142138'
              pen.font="500 25px system-ui"
              pen.fillText(String(face+1).padStart(2,'0'),20,39)
              continue
            }
            if(key==='seventhFit'){
              c.width=450;c.height=600
              Studio.draw(c,[6,k,2,1])
            }
            else if(key==='newHair'||key==='hairStyles'||key==='hairFit'){
              c.width=450;c.height=600
              Studio.draw(c,[key==='hairStyles'?k:6+k%4,key==='hairFit'?Math.floor(k/4):2,2,1])
            }
            else if(key==='fitted'){
              c.width=750;c.height=1000
              Studio.draw(c,[2,2,k===0?2:5,1])
            }
            else if(key==='shapes') Studio.draw(c,[2,2,k,1])
            else if(key==='shoulders') Studio.draw(c,[1,4,k%6,[38,15,9][Math.floor(k/6)]])
            else if(key==='summerFit') Studio.draw(c,[1,2,Math.floor(k/12),k%12])
            else if(key==='summer') Studio.draw(c,[[2,3,1,5,3,2,1,3,2,5,1,3][k],(k+2)%12,(k+2)%6,k])
            else if(key==='collection') Studio.draw(c,[(k+2)%6,(k+2)%12,(k+2)%6,k+12])
            else if(key==='cast') Studio.draw(c,[1,k,2,38])
            else Studio.draw(c,[k%6,k%12,key==='fit'?Math.floor(k/39):k%6,k%39])
          }
        },{key,cols,w,n,recast})
        await capture(key)
      }
    }
    await page.goto(pathToFileURL(path.join(__dirname,'docs/study.html')).href)
    await page.waitForSelector('#mix:enabled')
    assert.equal(page.url(),url)
    assert.deepEqual(errors,[])
    console.log('PASS: 51480 unique IDs, 22 faces, stable tiers, 10 hairstyles, four independent touch and mouse swipes, 39 outfits, all arrows, shuffle, safe areas, preview entry')
  }finally{await browser.close()}
}
async function checkFaces(browser){
  const page=await browser.newPage({viewport:{width:1120,height:2110},deviceScaleFactor:1.5})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.join(__dirname,'docs/select.html')).href)
  await page.waitForSelector('main button:nth-child(22)')
  const cards=page.locator('main button')
  assert.deepEqual(await cards.allTextContents(),Array.from({length:22},(_,i)=>String(i+1).padStart(2,'0')))
  if(process.env.SHOTS){
    await page.addStyleTag({content:'footer{visibility:hidden}main{padding:10px 12px}'})
    await page.locator('main').screenshot({path:path.join(process.env.SHOTS,'flip-all-faces.png')})
    await page.locator('main').screenshot({scale:'css',path:path.join(process.env.SHOTS,'flip-list.png')})
    for(const n of recast)await cards.nth(n-1).click()
    await page.click('#filter')
    const style=await page.addStyleTag({content:'main button{width:calc((100% - 16px)/3)}main button:before,main button:after{display:none}'})
    await page.locator('main').screenshot({scale:'css',path:path.join(process.env.SHOTS,'flip-recast.png')})
    await style.evaluate(el=>el.remove())
    await page.evaluate(()=>document.querySelector('#reset').click())
    await page.addStyleTag({content:'footer{visibility:visible}main{padding-bottom:138px}'})
  }
  await page.setViewportSize({width:390,height:844})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await cards.last().click()
  await cards.first().click()
  await page.click('#filter')
  assert.deepEqual(await page.locator('main button:visible').allTextContents(),['01','22'])
  assert.equal(await page.locator('output').innerText(),'01、22')
  await page.click('#reset')
  assert.equal(await page.locator('main button:visible').count(),22)
  await page.close()
  console.log('PASS: face contact sheet, filter, reset and mobile width')
}
async function checkNative(browser){
  // A same-origin in-memory host permits a real JPEG export, unlike file: URLs.
  const test=await browser.newPage({viewport:{width:393,height:852}})
  test.on('pageerror',e=>errors.push(e.message))
  await test.route('**/*',route=>route.fulfill({path:path.join(__dirname,'web',new URL(route.request().url()).pathname)}))
  await test.addInitScript(()=>{
    const state=window.testState={log:[],saves:0}
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560001}},miniTool:{
      onGyroscopeChange(fn){state.sample=fn;state.log.push('listen')},
      offGyroscopeChange(fn){if(state.sample===fn)state.sample=null;state.log.push('unlisten')},
      async startGyroscope(options){state.log.push(options.interval)},
      async stopGyroscope(){state.log.push('stop')},
      async postNote(options){
        state.note=options
        state.calls=(state.calls||0)+1
        if(state.cancel)throw Error('cancelled')
      },
      async saveImageToPhotosAlbum({filePath}){
        state.saves++
        if(state.reject)throw new Error('permission denied')
        const image=new Image()
        image.src=filePath
        await image.decode()
        state.lastImage=filePath
        state.saved=[image.width,image.height,filePath.slice(0,23)]
      }
    }}
  })
  await test.goto('https://example.test/index.html')
  await test.waitForSelector('#mix:enabled')
  // Studio light should follow a change of look without leaving an old outline.
  assert.ok(await test.evaluate(()=>{
    const c=document.createElement('canvas')
    c.width=600;c.height=800
    // Avoid switching from GPU to software rendering mid-comparison on readback.
    const ctx=c.getContext('2d',{willReadFrequently:true})
    const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data)
    Studio.drawSubject(c,Studio.first)
    const points=[[220,100],[249,230],[132,390],[205,548]]
    const unlit=points.map(([x,y])=>pixel(x,y))
    Studio.draw(c,Studio.first)
    // The original studio backdrop is blue-grey and symmetric, including
    // the former star positions. The light should change the subject only.
    for(const [x,y] of [[74,155],[140,232],[134,119],[121,285]]){
      const left=pixel(x,y),right=pixel(599-x,y)
      if(left[2]-left[0]<20 || left.some((v,k)=>Math.abs(v-right[k])>2))return false
    }
    if(!points.every(([x,y],i)=>pixel(x,y).some((v,k)=>k<3 && Math.abs(v-unlit[i][k])>3)))return false
    const reference=c.toDataURL()
    Studio.draw(c,[4,12,1,15])
    Studio.draw(c,Studio.first)
    return c.toDataURL()===reference
  }))
  await test.evaluate(()=>{
    testState.sounds=[]
    for(const audio of document.querySelectorAll('audio')){
      const play=audio.play.bind(audio)
      audio.play=()=>{
        testState.sounds.push(audio.id)
        return play()
      }
    }
  })
  // Enumerate all four-slot outcomes, including all partial secret matches.
  const rolls=await test.evaluate(()=>{
    const {names,first,roll,count}=Studio
    let hits=0,misses=0
    for(let code=0;code<count;code++){
      let index=code
      const choices=names.map(({length})=>{
        const v=index%length
        index=Math.floor(index/length)
        return (v+.5)/length
      })
      const result=roll(first,()=>choices.length?choices.shift():.999999)
      if(result.guest){
        if(code!==count-1)throw Error('partial guest')
        hits++
      }else{
        if(result.parts.some((v,i)=>v===first[i] || !names[i][v]))throw Error('invalid ordinary look')
        misses++
      }
    }
    return [hits,misses]
  })
  assert.deepEqual(rolls,[1,51479])
  // Force just the next four choices, never the rating itself.
  const target=tier=>test.evaluate(tier=>{
    const {names,serial}=Studio
    const previous=document.querySelector('#portrait').getAttribute('aria-label').split(' · ').map((s,i)=>names[i].indexOf(s))
    const next=previous.map((v,i)=>(v+1)%names[i].length)
    for(let c=0;c<names[3].length;c++){
      if(c===previous[3])continue
      next[3]=c
      const r=(Math.imul(serial(next),0x9e3779b1)>>>0)/4294967296
      if((r<.4?'A':r<.75?'S':r<.95?'SS':'SSS')!==tier)continue
      const values=next.map((v,i)=>((v-previous[i]+names[i].length)%names[i].length-.5)/names[i].length)
      const original=Math.random
      Math.random=()=>{
        if(values.length===1)Math.random=original
        return values.shift()
      }
      return
    }
    throw Error('unable to find '+tier)
  },tier)
  const look=()=>test.locator('#portrait').getAttribute('aria-label')
  const motion=async values=>test.evaluate(async values=>{
    for(const x of values){
      window.testState.sample({x,y:0,z:0})
      await new Promise(resolve=>setTimeout(resolve,92))
    }
  },values)
  assert.deepEqual(await test.evaluate(()=>testState.log),['listen','ui'])
  const original=await look()
  await motion([0.4,-0.6,3.1,3.3,0])
  assert.equal(await look(),original)
  assert.deepEqual(await test.evaluate(()=>testState.sounds),[])
  await target('SSS')
  await motion([-3,3.4])
  assert.deepEqual(await test.locator('#flip div').evaluateAll(rows=>rows.map(row=>row.children.length)),[5,6,7,8])
  assert.ok(await test.locator('#flip canvas').evaluateAll(panels=>panels.every(panel=>
    panel.getAnimations()[0].effect.getKeyframes().every(frame=>
      frame.transform.includes('rotateY') && frame.transform.includes('translateX')))))
  const changed=await look()
  assert.notEqual(changed,original)
  await motion([3,-3,3])
  assert.equal(await look(),changed)
  await test.waitForSelector('#flip',{state:'detached'})
  assert.equal(await test.getAttribute('#celebration','data-tier'),'SSS')
  assert.deepEqual(await test.evaluate(()=>testState.sounds),['rewardSound'])
  await test.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await test.waitForFunction(()=>!testState.sample)
  await test.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await test.waitForFunction(()=>!!testState.sample)
  assert.deepEqual(await test.evaluate(()=>testState.log),['listen','ui','stop','unlisten','listen','ui'])
  await test.click('#save')
  await test.waitForFunction(()=>testState.saved)
  assert.deepEqual(await test.evaluate(()=>testState.saved),[1080,1440,'data:image/jpeg;base64,'])
  assert.equal(await look(),changed)
  await test.evaluate(()=>testState.reject=true)
  await test.click('#save')
  await test.waitForSelector('#photo img')
  assert.equal(await test.evaluate(()=>testState.saves),2)
  await test.click('#close')
  await test.waitForFunction(()=>!!testState.sample)
  assert.deepEqual(await test.evaluate(()=>testState.sounds),['rewardSound'])
  const colors=new Set()
  for(const tier of ['A','S','SS','SSS']){
    await target(tier)
    await test.click('#mix')
    assert.equal(await test.innerText('#rank b'),tier)
    assert.equal(await test.evaluate(()=>testState.sounds.at(-1)),tier.length>1?'rewardSound':'shakeSound')
    assert.ok(await test.evaluate(()=>Array.from(document.querySelectorAll('audio')).filter(a=>!a.paused).length<=1))
    colors.add(await test.locator('#rank stop').nth(1).evaluate(el=>getComputedStyle(el).stopColor))
    if(process.env.SHOTS && tier==='A'){
      await test.waitForTimeout(240)
      await test.screenshot({path:path.join(process.env.SHOTS,'flip-animation.png')})
      await test.waitForTimeout(535)
      await test.screenshot({path:path.join(process.env.SHOTS,'flip-landing.png')})
    }
    await test.waitForSelector('#flip',{state:'detached'})
    assert.equal(await test.getAttribute('#celebration','data-tier'),tier.length>1?tier:null)
    assert.equal(await test.locator('#celebration strong').count(),tier.length>1?1:0)
    if(process.env.SHOTS){
      await test.waitForTimeout(330)
      await test.screenshot({path:path.join(process.env.SHOTS,'flip-tier-'+tier+'.png')})
    }
    if(tier==='SS'){
      await test.click('.zone:first-child button:last-child')
      assert.equal(await test.locator('#celebration i').count(),0)
      assert.ok(await test.evaluate(()=>document.querySelector('#rewardSound').paused))
    }
  }
  await test.waitForFunction(()=>document.querySelector('#rewardSound').ended,null,{timeout:4000})
  assert.deepEqual(await test.evaluate(()=>testState.sounds),['rewardSound','shakeSound','shakeSound','rewardSound','rewardSound'])
  assert.equal(colors.size,4)
  await test.waitForSelector('#celebration:empty',{state:'attached',timeout:3000})
  const forceSlots=values=>test.evaluate(values=>{
    const original=Math.random
    Math.random=()=>{
      // roll retains the sampler for ordinary replacements after a partial hit.
      if(!values.length)return original()
      if(values.length===1)Math.random=original
      return values.shift()
    }
  },values)
  const all=[.999,.999,.999,.999]
  await forceSlots(all)
  await motion([3.3,-3.1,3.2])
  assert.equal(await test.innerText('#rank b'),'UR')
  assert.equal(await test.evaluate(()=>testState.sounds.at(-1)),'guestSound')
  await test.waitForSelector('#flip',{state:'detached'})
  assert.equal(await test.innerText('#celebration strong'),'UR')
  console.log('PASS: shake on A/S, cheering on SS/SSS, guest laughter, no overlapping audio, silent manual changes')
  assert.equal(await look(),'隐藏款 · 如花')
  if(process.env.SHOTS){
    await test.waitForTimeout(365)
    await test.screenshot({path:path.join(process.env.SHOTS,'flip-guest.png')})
  }
  await test.setViewportSize({width:320,height:568})
  await test.evaluate(()=>{testState.reject=false;testState.saved=null})
  await test.click('#save')
  await test.waitForFunction(()=>testState.saved)
  assert.equal(await test.evaluate(()=>{
    const image=document.createElement('canvas')
    image.width=1080;image.height=1440
    Studio.draw(image,Studio.first,0,true)
    return testState.lastImage===image.toDataURL('image/jpeg',.95)
  }),true)
  assert.equal(await test.innerText('#rank b'),'UR')
  await test.click('#note')
  await test.waitForFunction(()=>!testState.sample)
  assert.equal(await test.evaluate(()=>testState.calls),undefined)
  assert.ok((await test.inputValue('#copy')).includes('如花'))
  assert.ok((await test.inputValue('#headline')).includes('UR'))
  async function inspectPoster(name){
    assert.deepEqual(await test.locator('#poster').evaluate(c=>[c.width,c.height]),[1080,1440])
    await test.click('#previewPoster')
    assert.equal(await test.getAttribute('#previewPoster','aria-expanded'),'true')
    const url=await test.locator('#poster').evaluate(c=>testState.poster=c.toDataURL('image/jpeg',.95))
    if(process.env.SHOTS){
      require('node:fs').writeFileSync(path.join(process.env.SHOTS,'flip-poster-'+name+'.jpg'),Buffer.from(url.split(',')[1],'base64'))
      await test.screenshot({path:path.join(process.env.SHOTS,'flip-zoom-'+name+'.png')})
    }
    if(name==='guest')await test.click('#poster')
    else await test.keyboard.press('Escape')
    assert.equal(await test.getAttribute('#previewPoster','aria-expanded'),'false')
  }
  await inspectPoster('guest')
  assert.ok(await test.evaluate(()=>{
    const other=document.createElement('canvas')
    other.width=1080;other.height=1440
    drawPoster(other,Studio.first,'UR')
    return testState.poster===other.toDataURL('image/jpeg',.95)
  }))
  const versions=new Set()
  for(let i=0;i<3;i++){
    versions.add(await test.inputValue('#copy'))
    await test.click('#rewrite')
  }
  assert.equal(versions.size,3)
  if(process.env.SHOTS)await test.screenshot({path:path.join(process.env.SHOTS,'flip-note-guest.png')})
  await test.fill('#headline','这朵花我认识')
  await test.fill('#copy','谁把如花摇来了？🌸')
  await test.evaluate(()=>testState.cancel=true)
  await test.click('#continueNote')
  assert.ok(await test.isVisible('#draft'))
  assert.equal(await test.inputValue('#copy'),'谁把如花摇来了？🌸')
  await test.evaluate(()=>testState.cancel=false)
  await test.click('#continueNote')
  await test.waitForFunction(()=>!!testState.sample)
  assert.ok(await test.isHidden('#draft'))
  assert.deepEqual(await test.evaluate(()=>{
    const {title,content,pageType,mediaInfo}=testState.note
    const url=mediaInfo.image_resources[0].url
    return [testState.calls,title,content,pageType,mediaInfo.image_resources.length,url===testState.lastImage,url===testState.poster]
  }),[2,'这朵花我认识','谁把如花摇来了？🌸','photo_publish',1,false,true])
  assert.equal(await test.evaluate(()=>{
    for(const tier of ['A','S','SS','SSS','UR']){
      for(let h=0;h<10;h++)for(let c=0;c<39;c++){
        const titles=new Set()
        for(let i=0;i<3;i++){
          const {title,content}=portraitNote([h,0,0,c],tier,i)
          if(!title || title.length>20 || !content.includes('#美女摇一摇') || content.length>1000 || content.includes('undefined'))return false
          titles.add(title)
        }
        if(titles.size!==3)return false
      }
    }
    return true
  }),true)
  console.log('PASS: note draft variants, paused motion, manual edits, cancelled composer and exact JPEG payload')
  await test.click('#portrait',{position:{x:150,y:130},force:true})
  await test.click('.zone:nth-child(2) button:last-child')
  assert.notEqual(await test.innerText('#rank b'),'UR')
  assert.equal((await look()).split(' · ').length,4)
  await forceSlots(all)
  await test.click('#mix')
  assert.equal(await test.innerText('#rank b'),'UR')
  for(let i=0;i<4;i++){
    await forceSlots(all.map((v,j)=>j===i?0:v))
    await test.click('#mix')
    assert.notEqual(await test.innerText('#rank b'),'UR')
    assert.equal((await look()).split(' · ').length,4)
  }
  console.log('PASS: 1 in 51480, guest by button and sensor, no partials, exit and exact JPEG')
  await test.setViewportSize({width:390,height:844})
  await target('SSS')
  await test.click('#mix')
  await test.click('#note')
  assert.equal(await test.locator('#flip').count(),0)
  await inspectPoster('normal')
  assert.equal(await test.isVisible('#continueNote'),true)
  assert.ok((await test.inputValue('#headline')).includes('SSS'))
  assert.ok((await test.inputValue('#copy')).includes((await look()).split(' · ')[3]))
  if(process.env.SHOTS){
    await test.waitForSelector('.previous',{state:'detached'})
    await test.screenshot({path:path.join(process.env.SHOTS,'flip-note-normal.png')})
  }
  await test.click('#dismiss')
  assert.equal(await test.evaluate(()=>testState.calls),2)
  await test.click('#mix')
  await test.mouse.move(250,140)
  await test.mouse.down()
  await test.mouse.move(90,140,{steps:3})
  await test.mouse.up()
  assert.equal(await test.locator('#flip').count(),0)
  await test.emulateMedia({reducedMotion:'reduce'})
  await target('SSS')
  await test.click('#mix')
  assert.equal(await test.innerText('#rank b'),'SSS')
  assert.equal(await test.locator('#celebration i').count(),0)
  assert.equal(await test.locator('#flip').count(),0)
  console.log('PASS: four metal colors, shake and tap effects, interruption, cleanup and reduced motion')
  await test.close()
  console.log('PASS: hidden arrows, shake threshold and cooldown, background pause, JPEG export and permission fallback')
}
check().catch(err=>{console.error(err);process.exitCode=1})
