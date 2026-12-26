// 只在用户打开留影时绘制，导出与原生调用都等用户主动点按。
const StallPoster=(function(){
  'use strict'
  function draw(canvas,s,o,scene) {
    const c=canvas.getContext('2d'), ink='#063f39', cream='#fff5d9', gold='#ffcf59', red='#b13724'
    const block=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
    function text(t,x,y,size,color,width,align='left') {
      c.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
      c.textAlign=align
      c.fillStyle=color
      c.fillText(t,x,y,width)
    }
    block(0,0,900,1200,ink)
    block(18,18,864,1164,cream)
    for(let i=0;i<20;i++) {
      block(44+i*41,43,26,12,ink)
      block(44+i*41,1147,26,12,ink)
    }
    text('我妈去拿货了',52,126,54,ink,440)
    text('榕江  /  1998.07.'+String(s.day).padStart(2,'0'),846,122,33,ink,375,'right')
    block(46,158,808,406,ink)
    if(scene && scene.complete && scene.naturalWidth) {
      const w=scene.naturalWidth,h=scene.naturalHeight
      const sw=Math.min(w,h*800/398),sh=Math.min(h,w*398/800)
      c.imageSmoothingEnabled=false
      c.drawImage(scene,(w-sw)/2,(h-sh)/2,sw,sh,50,162,800,398)
    } else {
      text('那一年，妈妈二十四岁',450,350,62,gold,740,'center')
      text('我在她的旧账本里，读到了这个七月。',450,430,34,cream,730,'center')
    }
    block(50,497,260,63,gold)
    text('出摊第 '+s.day+' 天',180,542,36,ink,244,'center')
    text(o.title,52,655,68,ink,624)
    c.save()
    c.translate(768,673)
    c.rotate(-0.14)
    c.strokeStyle=red
    c.lineWidth=6
    c.strokeRect(-72,-72,144,144)
    c.lineWidth=2
    c.strokeRect(-62,-62,124,124)
    text('七月',0,-7,48,red,110,'center')
    text('留影',0,47,48,red,110,'center')
    c.restore()
    text(s.shortfall?'停业缺口':o.profit>=0?'净赚':'净亏',55,752,42,ink,186)
    text('¥'+Math.abs(s.shortfall||o.profit).toLocaleString('en-US'),s.shortfall?261:170,758,84,red,s.shortfall?390:470)
    const badges=o.titles.slice(0,3)
    let x=54
    for(const t of badges) {
      const width=t.length*35+48
      block(x,797,width,64,ink)
      text(t,x+width/2,842,34,cream,width-16,'center')
      x+=width+14
    }
    for(let i=54;i<838;i+=24) block(i,899,14,4,ink)
    text('妈在账本里写',54,960,34,red,360)
    text('「'+o.quote+'」',48,1030,43,ink,803)
    text('带着 500 元回到 1998，你会怎么过这 30 天？',450,1112,32,ink,800,'center')
  }
  function connect(xhs) {
    const api=xhs && xhs.miniTool
    let version=0, pending=false
    const build=o=>Math.floor(Number(o && o.miniToolEnv && o.miniToolEnv.buildVersion)/1000)||0
    async function init() {
      if(!api) return
      version=build(xhs.launchOptions)
      if(!version && typeof api.getLaunchOptions==='function') {
        try { version=build(await api.getLaunchOptions()) } catch(_) { /* 可截图 */ }
      }
    }
    const ready=init()
    function supports(action) {
      if(!api) return false
      if(action==='save') return version>=9420 && typeof api.saveImageToPhotosAlbum==='function'
      if(action==='share') return version>=9530 && typeof api.share==='function'
      return action==='note' && typeof api.postNote==='function'
    }
    function bind(button,action,canvas,o,done,fail) {
      if(!supports(action)) return
      // 每一项原生操作都在对应按钮的真实点击事件内同步发起。
      button.addEventListener('click',async function(event) {
        event.stopPropagation()
        if(!event.isTrusted || pending || !button.isConnected || !canvas.isConnected) return
        pending=true
        try {
          const url=canvas.toDataURL('image/png')
          if(!url.startsWith('data:image/png;base64,')) throw new Error('image')
          if(action==='save') {
            await api.saveImageToPhotosAlbum({filePath:url})
          } else if(action==='share') {
            await api.share({type:'image',image_resource:url})
          } else if(action==='note') {
            await api.postNote({title:'我妈去拿货了｜'+o.title,content:'拿着 500 元回到 1998 年，我陪妈妈过了一个不一样的七月。'+o.story,
              pageType:'photo_publish',mediaInfo:{image_resources:[{url}]}})
          }
          done(action)
        } catch(e) { fail(e) } finally { pending=false }
      })
    }
    return {ready,supports,bind}
  }
  function message(e) {
    const code=Number(e && e.errCode)
    if(code===15503) return '今日分享次数已达上限，可以截图或保存到相册。'
    if(code===15502) return '请在小红书全屏中分享，也可以截图。'
    if(code===20001) return '未获得相册权限，可以截图保存。'
    return '操作未完成，可以截图保存这张海报。'
  }
  return {draw,connect,message}
})()
if(typeof module!=='undefined') module.exports=StallPoster
