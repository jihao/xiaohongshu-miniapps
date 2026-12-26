(function () {
  const $=selector=>document.querySelector(selector)
  const {labels,names,first,draw}=Studio
  const portrait=$('#portrait'),zones=$('#zones'),status=$('#status'),mix=$('#mix')
  const save=$('#save'),photo=$('#photo'),rank=$('#rank')
  const note=$('#note'),draft=$('#draft'),next=$('#continueNote')
  const headline=$('#headline'),copy=$('#copy'),hint=$('#noteHint')
  const editing=()=>!photo.hidden || !draft.hidden
  let variant=0,posting=false
  const poster=$('#poster'),previewPoster=$('#previewPoster')
  const shakeSound=$('#shakeSound'),rewardSound=$('#rewardSound'),guestSound=$('#guestSound')
  let flip=null
  function stopFlip(){
    if(flip)flip.cancel()
    flip=null
  }
  const isRare=tier=>tier==='SS' || tier==='SSS' || tier==='UR'
  let soundHintShown=false
  let look=first.slice(),guest=false,ready=false,preview=false,headroom=0
  let idleTimer,messageTimer,saving=false,pressed=false,dragged=false
  const wrap=(value,size)=>(value+size)%size
  const reduced=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)')
  // Collectible tiers depend only on the full look's stable ID.
  function rating(parts){
    const roll=(Math.imul(Studio.serial(parts),0x9e3779b1)>>>0)/4294967296
    return roll<.4?'A':roll<.75?'S':roll<.95?'SS':'SSS'
  }
  function render(){
    if(!preview)return
    draw(portrait,look,headroom,guest)
    const tier=guest?'UR':rating(look)
    rank.hidden=false
    rank.dataset.tier=tier
    rank.querySelector('b').textContent=tier
    portrait.setAttribute('aria-label',guest?'隐藏款 · 如花':look.map((k,i)=>names[i][k]).join(' · '))
  }

  // Match the four target areas to the visible portrait, not the whole device.
  function layout(){
    stopFlip()
    const w=portrait.clientWidth,h=portrait.clientHeight
    if(!w || !h)return
    const density=Math.min(window.devicePixelRatio||1,2,1800/Math.max(w,h))
    const safe=parseFloat(getComputedStyle(zones).top)||0
    const top=Math.min(h*.36,Math.max(safe,h-w*1.86))
    const cuts=[0,.19,.415,.68,1]
    Array.from(zones.children).forEach((element,i)=>{
      const start=i===0?safe:top+(h-top)*cuts[i]
      element.style.top=(start-safe)+'px'
      element.style.height=(top+(h-top)*cuts[i+1]-start)+'px'
    })
    portrait.width=2*Math.round(w*density/2)
    portrait.height=Math.round(h*density)
    headroom=Math.round(top*portrait.height/h)
    render()
  }
  let revision=0
  async function fitWindow(){
    const version=++revision
    const api=window.xhs && window.xhs.miniTool
    layout()
    if(!api || typeof api.getWindowInfo!=='function')return
    try{
      const info=await api.getWindowInfo()
      if(version!==revision || !info.safeArea || !info.windowHeight)return
      const safe=info.safeArea,buttons=info.menuButtons||{}
      const visible=rect=>rect && rect.width>0 && rect.height>0
      const controls=visible(buttons.capsule)?[buttons.capsule]:
        [buttons.back,buttons.me,buttons.share].filter(visible)
      const style=document.documentElement.style
      const corner=controls.filter(b=>b.left<(safe.left||0)+116)
      style.setProperty('--badge-top',corner.reduce((v,b)=>Math.max(v,b.bottom+3),safe.top+5)+'px')
      style.setProperty('--top',controls.reduce((v,b)=>Math.max(v,b.bottom),safe.top)+'px')
      style.setProperty('--bottom',Math.max(0,info.windowHeight-safe.bottom)+'px')
      style.setProperty('--left',Math.max(safe.left||0,(info.gestureArea||{}).width||0)+'px')
      style.setProperty('--right',Math.max(0,info.windowWidth-safe.right)+'px')
      layout()
    }catch(_){ /* CSS safe areas remain available without host measurements. */ }
  }
  window.addEventListener('resize',fitWindow)
  fitWindow()

  function showArrows(){
    clearTimeout(idleTimer)
    zones.classList.remove('idle')
    idleTimer=setTimeout(()=>zones.classList.add('idle'),3000)
  }
  function message(text){
    clearTimeout(messageTimer)
    status.textContent=text
    status.classList.remove('quiet')
    messageTimer=setTimeout(()=>status.classList.add('quiet'),1800)
  }
  const celebration=$('#celebration')
  let celebrationTimer,bounce
  function clearCelebration(){
    clearTimeout(celebrationTimer)
    celebration.removeAttribute('data-tier')
    celebration.textContent=''
    if(bounce)bounce.cancel()
  }
  function celebrate(tier){
    if(reduced && reduced.matches)return
    if(rank.animate){
      bounce=rank.animate([{transform:'scale(.9)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:300})
    }
    if(!isRare(tier))return
    const deluxe=tier!=='SS'
    celebration.dataset.tier=tier
    const pieces=document.createDocumentFragment()
    // Keep the central 54% of the portrait clear, even on narrow screens.
    for(let i=0;i<(deluxe?44:20);i++){
      const piece=document.createElement('i')
      const ribbon=i>=(tier==='UR'?20:30),star=!ribbon && i%3!==1
      piece.className=ribbon?'ribbon':star?'star':''
      piece.style[i%2?'right':'left']=(3+Math.random()*17)+'%'
      piece.style.top=(ribbon?Math.random()*46:12+(i*37)%80)+'%'
      piece.style.setProperty('--size',((star?4:ribbon?5:2)+Math.random()*3)+'px')
      piece.style.setProperty('--delay',Math.floor(Math.random()*300)+'ms')
      pieces.appendChild(piece)
    }
    const medal=document.createElement('strong')
    medal.textContent=tier
    pieces.appendChild(medal)
    celebration.appendChild(pieces)
    celebrationTimer=setTimeout(clearCelebration,deluxe?1950:1500)
  }
  function stopSound(){
    shakeSound.pause()
    rewardSound.pause()
    guestSound.pause()
  }
  async function playShake(tier){
    // Prejoined clip keeps the cheer inside the initiating tap's playback.
    const sound=tier==='UR'?guestSound:isRare(tier)?rewardSound:shakeSound
    try{
      sound.currentTime=0
      await sound.play()
    }catch(error){
      // Some WebViews require a direct tap before sensor events can play sound.
      if(error.name==='NotAllowedError' && !soundHintShown && !document.hidden){
        soundHintShown=true
        message('轻点「摇一摇」开启音效')
      }
    }
  }
  function change({parts,guest:nextGuest=false},randomized=false){
    if(!ready || saving || editing())return
    stopFlip()
    stopSound()
    clearCelebration()
    const old=$('.previous')
    if(old)old.remove()
    const animate=portrait.animate && !(reduced && reduced.matches)
    if(randomized && animate){
      flip=startFlip(portrait,zones)
    }else if(!guest && animate){
      const cover=document.createElement('canvas')
      cover.width=portrait.width
      cover.height=portrait.height
      cover.className='previous'
      cover.setAttribute('aria-hidden','true')
      zones.parentNode.insertBefore(cover,zones)
      cover.getContext('2d').drawImage(portrait,0,0)
      cover.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease-out',fill:'forwards'}).onfinish=()=>cover.remove()
    }
    look=parts
    guest=nextGuest
    variant=0
    render()
    if(randomized){
      const tier=rank.dataset.tier
      playShake(tier)
      if(flip)flip.reveal(look,headroom,tier,()=>{stopFlip();celebrate(tier)})
      else celebrate(tier)
    }
    clearTimeout(messageTimer)
    status.classList.add('quiet')
    if(!zones.classList.contains('idle'))showArrows()
  }
  function shuffle(){
    change(Studio.roll(look),true)
  }
  function step(i,dir){
    const parts=look.slice()
    parts[i]=wrap(parts[i]+dir,names[i].length)
    change({parts})
  }
  function swipe(zone,i){
    let origin=null
    zone.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || e.target.closest('button'))return
      origin=e
      if(zone.setPointerCapture)zone.setPointerCapture(e.pointerId)
    })
    zone.addEventListener('pointercancel',()=>{origin=null})
    zone.addEventListener('pointerup',e=>{
      if(!origin || origin.pointerId!==e.pointerId)return
      const dx=e.clientX-origin.clientX,dy=e.clientY-origin.clientY
      origin=null
      dragged=Math.hypot(dx,dy)>=10
      if(Math.abs(dx)>22 && Math.abs(dx)>Math.abs(dy))step(i,dx<0?1:-1)
    })
  }
  const api=window.xhs && window.xhs.miniTool
  function version(options){
    const build=options && options.miniToolEnv && options.miniToolEnv.buildVersion
    return /^[1-9]\d{6,}$/.test(String(build))?Math.floor(Number(build)/1000):0
  }
  async function clientVersion(){
    const current=version(window.xhs && window.xhs.launchOptions)
    if(current || !api || typeof api.getLaunchOptions!=='function')return current
    try{return version(await api.getLaunchOptions())}catch(_){return 0}
  }
  const client=clientVersion()

  // A deliberate wrist shake reverses direction twice on the same axis.
  // A steady tilt or a single turn to landscape should not change the look.
  let axis='',sign=0,firstPeak=0,lastPeak=0,reversals=0,blockedUntil=0
  let running=false,leaving=false,sequence=Promise.resolve()
  const wantsMotion=()=>ready && !document.hidden && !leaving && !editing() && !saving
  function pauseShake(ms){
    axis=''
    blockedUntil=Math.max(blockedUntil,performance.now()+ms)
  }
  function sample(frame){
    const now=performance.now()
    if(!running || !wantsMotion() || pressed || flip || now<blockedUntil || !frame)return
    if(!axis || now-firstPeak>780 || now-lastPeak>410){
      axis=''
      let peak=2.4
      for(const key of ['x','y','z']){
        const speed=Math.abs(frame[key])
        if(Number.isFinite(speed) && speed>=peak){axis=key;peak=speed}
      }
      if(!axis)return
      firstPeak=lastPeak=now
      sign=Math.sign(frame[axis])
      reversals=0
      return
    }
    if(!Number.isFinite(frame[axis]) || frame[axis]*sign> -2.1 || now-lastPeak<65)return
    sign=-sign
    lastPeak=now
    if(++reversals===2){
      pauseShake(1500)
      shuffle()
    }
  }
  function syncMotion(){
    if(!api || !['startGyroscope','stopGyroscope','onGyroscopeChange','offGyroscopeChange']
        .every(key=>typeof api[key]==='function'))return
    sequence=sequence.then(async()=>{
      const build=await client
      if(build && build<9500)return
      if(wantsMotion()===running)return
      axis=''
      if(!running){
        api.onGyroscopeChange(sample)
        try{
          await api.startGyroscope({interval:'ui'})
          running=true
        }catch(_){api.offGyroscopeChange(sample)}
      }else{
        running=false
        try{await api.stopGyroscope()}finally{api.offGyroscopeChange(sample)}
      }
    }).catch(()=>{ running=false })
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stopFlip();stopSound();clearCelebration()}
    syncMotion()
  })
  window.addEventListener('pagehide',()=>{leaving=true;stopFlip();stopSound();clearCelebration();syncMotion()})
  window.addEventListener('pageshow',()=>{leaving=false;syncMotion()})
  document.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    pressed=true
    dragged=false
    pauseShake(300)
    clearTimeout(idleTimer)
  },true)
  function release(e){
    if(!e.isPrimary)return
    pressed=false
    pauseShake(350)
    if(!zones.classList.contains('idle'))showArrows()
  }
  document.addEventListener('pointerup',release,true)
  document.addEventListener('pointercancel',release,true)
  // Reveal only after click is dispatched, so a tap on a hidden arrow cannot
  // be retargeted to the newly revealed control on touch screens.
  $('main').addEventListener('click',e=>{
    if(ready && !dragged && !editing() && !e.target.closest('button,#photo,#draft'))showArrows()
  })

  // Reuse the visible canvas synchronously. The exported image has the full
  // garment width, independent of the device crop, and no interface overlay.
  function exportPhoto(){
    const width=portrait.width,height=portrait.height
    try{
      portrait.width=1080
      portrait.height=1440
      draw(portrait,look,0,guest)
      return portrait.toDataURL('image/jpeg',.95)
    }finally{
      portrait.width=width
      portrait.height=height
      render()
    }
  }
  async function savePhoto(){
    if(saving || !ready || editing())return
    stopFlip()
    saving=save.disabled=mix.disabled=note.disabled=true
    pauseShake(1000)
    let data
    try{
      data=exportPhoto()
      const build=await client
      if(!api || typeof api.saveImageToPhotosAlbum!=='function' || (build && build<9420)){
        showPhoto(data,'长按图片或截屏保存')
        return
      }
      await api.saveImageToPhotosAlbum({filePath:data})
      message('已保存到相册')
    }catch(_){
      if(data)showPhoto(data,'未写入相册，可长按图片或截屏保存')
      else showPhoto(null,'当前环境无法直接保存，可截屏留存')
    }finally{
      saving=save.disabled=mix.disabled=note.disabled=false
      pauseShake(650)
    }
  }
  function showPhoto(data,text){
    const img=photo.querySelector('img')
    img.hidden=!data
    if(data)img.src=data
    photo.querySelector('p').textContent=text
    photo.hidden=false
    if(!data){
      // A file: preview can display local artwork but disallow pixel export.
      const proof=document.createElement('canvas')
      proof.width=1080
      proof.height=1440
      photo.insertBefore(proof,img)
      draw(proof,look,0,guest)
    }
    syncMotion()
    $('#close').focus()
  }
  function closePhoto(){
    photo.hidden=true
    const proof=photo.querySelector('canvas')
    if(proof)proof.remove()
    photo.querySelector('img').removeAttribute('src')
    pauseShake(600)
    save.focus()
    syncMotion()
  }
  $('#close').onclick=closePhoto
  function writeDraft(){
    const text=portraitNote(look,rank.dataset.tier,variant++)
    headline.value=text.title
    copy.value=text.content
    copy.scrollTop=0
  }
  function openDraft(){
    if(saving || !ready || editing())return
    stopFlip()
    stopSound()
    clearCelebration()
    draft.hidden=false
    syncMotion()
    $('figure').inert=$('footer').inert=true
    poster.width=1080
    poster.height=1440
    drawPoster(poster,look,rank.dataset.tier)
    if(!variant)writeDraft()
    next.hidden=!api || typeof api.postNote!=='function'
    hint.textContent=next.hidden?'点图放大海报，长按可选取文案。当前仅支持预览。':'点图放大海报。进入小红书后可继续编辑或取消。'
    $('#dismiss').focus()
  }
  function zoomPoster(zoom){
    draft.classList.toggle('zoom',zoom)
    previewPoster.setAttribute('aria-expanded',String(zoom))
    previewPoster.setAttribute('aria-label',zoom?'返回笔记预览':'放大分享海报')
    for(const el of draft.querySelectorAll('header,.note-lead div,#copy,#continueNote'))el.inert=zoom
  }
  previewPoster.onclick=()=>zoomPoster(!draft.classList.contains('zoom'))
  function closeDraft(){
    if(posting)return
    zoomPoster(false)
    draft.hidden=true
    poster.width=poster.height=1
    $('figure').inert=$('footer').inert=false
    pauseShake(500)
    syncMotion()
    note.focus()
  }
  async function openComposer(){
    if(posting || draft.hidden || next.hidden)return
    posting=next.disabled=$('#rewrite').disabled=$('#dismiss').disabled=true
    headline.readOnly=copy.readOnly=true
    hint.textContent='正在打开小红书笔记编辑页…'
    let done=false
    try{
      const url=poster.toDataURL('image/jpeg',.95)
      await api.postNote({
        title:headline.value.trim(),content:copy.value.trim(),pageType:'photo_publish',
        mediaInfo:{image_resources:[{url}]}
      })
      done=true
    }catch(_){
      hint.textContent='未完成分享，文案已保留。可以重试或返回保存图片。'
    }finally{
      posting=next.disabled=$('#rewrite').disabled=$('#dismiss').disabled=false
      headline.readOnly=copy.readOnly=false
      if(done)closeDraft()
    }
  }
  $('#dismiss').onclick=closeDraft
  $('#rewrite').onclick=writeDraft
  next.onclick=openComposer
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(draft.classList.contains('zoom'))zoomPoster(false)
    else if(!draft.hidden)closeDraft()
    else if(!photo.hidden)closePhoto()
  })
  function setup(){
    labels.forEach((label,i)=>{
      const zone=document.createElement('div')
      zone.className='zone'
      zone.setAttribute('role','group')
      zone.setAttribute('aria-label',label+'，左右滑动切换')
      zones.appendChild(zone)
      for(const dir of [-1,1]){
        const button=document.createElement('button')
        button.type='button'
        button.setAttribute('aria-label',(dir<0?'上一款':'下一款')+label)
        button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
        button.addEventListener('focus',showArrows)
        button.onclick=()=>step(i,dir)
        zone.appendChild(button)
      }
      swipe(zone,i)
    })
    layout()
    status.classList.add('quiet')
    showArrows()
    mix.onclick=shuffle
    save.onclick=savePhoto
    note.onclick=openDraft
    mix.disabled=save.disabled=note.disabled=false
    ready=true
    syncMotion()
  }
  Studio.load(()=>{
    preview=true
    render()
    status.textContent='正在打开衣橱…'
  }).then(setup).catch(err=>{
    status.textContent='造型加载失败，请重新打开美女摇一摇'
    console.error(err)
  })
})()
