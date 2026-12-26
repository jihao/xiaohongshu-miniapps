const Platform = (function () {
  let version = 0,
    pending = Promise.resolve()
  const key = 'gifts.chapter1.v1'
  const api = () => window.xhs && window.xhs.miniTool
  const has = (name, min) => version >= min && api() && typeof api()[name] === 'function'
  function read(options) {
    const v = options && options.miniToolEnv && options.miniToolEnv.buildVersion
    return (typeof v === 'string' || typeof v === 'number') &&
      /^[1-9]\d{6,}$/.test(String(v)) &&
      Number.isSafeInteger(Number(v))
      ? Math.floor(Number(v) / 1000)
      : 0
  }
  async function insets() {
    if (!has('getWindowInfo', 9490)) return
    try {
      const info = await api().getWindowInfo()
      const buttons = info.menuButtons || {}
      const rects =
        buttons.capsule && buttons.capsule.height > 0
          ? [buttons.capsule]
          : [buttons.back, buttons.me, buttons.share]
      let top = (info.safeArea && info.safeArea.top) || 0
      rects.forEach((rect) => {
        if (rect && rect.width > 0 && rect.height > 0) top = Math.max(top, rect.bottom)
      })
      if (top > 0 && top < window.innerHeight / 3)
        document.getElementById('game').style.paddingTop = top + 'px'
    } catch (e) {
      /* CSS 安全区仍然生效 */
    }
  }
  async function init() {
    version = read(window.xhs && window.xhs.launchOptions)
    try {
      if (!version && has('getLaunchOptions', 0)) version = read(await api().getLaunchOptions())
      insets()
      window.addEventListener('resize', insets)
      if (has('getStorage', 9460)) {
        const saved = await api().getStorage({ key })
        if (saved && saved.data) return JSON.parse(saved.data)
      }
    } catch (e) {
      return null
    }
    return null
  }
  function save(state) {
    const data = JSON.stringify(state)
    pending = pending
      .then(async () => {
        if (!has('setStorage', 9460)) return false
        const res = await api().setStorage({ key, data })
        return !!res && res.errMsg === 'setStorage:ok'
      })
      .catch(() => false)
    return pending
  }
  async function exportCard(canvas, post, title) {
    const method = post ? 'postNote' : 'saveImageToPhotosAlbum'
    if (!has(method, post ? 0 : 9420)) return false
    const url = canvas.toDataURL('image/jpeg', 0.9)
    const result = post
      ? await api().postNote({ title, mediaInfo: { image_resources: [{ url }] } })
      : await api().saveImageToPhotosAlbum({ filePath: url })
    return !!result && result.errMsg === method + ':ok'
  }
  return { init, save, exportCard }
})()
