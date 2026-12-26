// 窗口信息使用容器逻辑坐标，顶部安全区与按钮避让只取较大者。
(function () {
  'use strict'
  const xhs=window.xhs, api=xhs && xhs.miniTool
  const root=document.documentElement
  function layout(info) {
    if(!info) return
    const buttons=info.menuButtons||{}
    const valid=r=>r && r.width>0 && r.height>0
    const rects=valid(buttons.capsule)?[buttons.capsule]:[buttons.back,buttons.me,buttons.share].filter(valid)
    const top=rects.reduce((t,r)=>Math.max(t,r.bottom),(info.safeArea||{}).top||0)
    if(Number.isFinite(top)) {
      root.style.setProperty('--content-top',top+'px')
      root.classList.toggle('compact',window.innerHeight-top < 795)
    }
  }
  async function update() {
    if(!api) return
    try {
      let env=(xhs.launchOptions||{}).miniToolEnv||{}
      if(!env.buildVersion && typeof api.getLaunchOptions==='function') {
        env=(await api.getLaunchOptions()).miniToolEnv||{}
      }
      if(Math.floor(Number(env.buildVersion)/1000)>=9490) {
        layout(env.windowInfo)
        if(typeof api.getWindowInfo==='function') layout(await api.getWindowInfo())
      }
    } catch (_) { /* 旧客户端由 CSS 安全区处理。 */ }
  }
  update()
  window.addEventListener('resize',update)
})()
