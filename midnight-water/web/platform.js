const NightHost = (function () {
  const xhs = window.xhs || {},
    api = xhs.miniTool || {}
  const key = 'midnight-water.nights.v1'
  let version = 0,
    writable = false,
    saved = [],
    pending = Promise.resolve()
  function versionOf(opts) {
    const v = opts && opts.miniToolEnv && opts.miniToolEnv.buildVersion
    return /^[1-9]\d{6,}$/.test(String(v)) && Number.isSafeInteger(Number(v))
      ? Math.floor(Number(v) / 1000)
      : 0
  }
  async function insets() {
    if (version < 9490 || typeof api.getWindowInfo !== 'function') return
    try {
      const info = await api.getWindowInfo(),
        safe = info.safeArea || {},
        menu = info.menuButtons || {}
      const visible = (r) => r && r.width > 0 && r.height > 0 && Number.isFinite(r.bottom)
      const buttons = visible(menu.capsule)
        ? [menu.capsule]
        : [menu.back, menu.me, menu.share].filter(visible)
      const top = Math.max(safe.top || 0, ...buttons.map((r) => r.bottom))
      const bottom = Math.max(0, info.windowHeight - (safe.bottom || info.windowHeight))
      if (top < innerHeight / 2) document.body.style.setProperty('--top', top + 'px')
      if (bottom < innerHeight / 2) document.body.style.setProperty('--bottom', bottom + 'px')
      fit()
    } catch (_) {
      /* CSS insets remain available. */
    }
  }
  async function init() {
    version = versionOf(xhs.launchOptions)
    if (!version && typeof api.getLaunchOptions === 'function') {
      version = versionOf(await api.getLaunchOptions())
    }
    insets()
    if (version < 9460 || typeof api.getStorage !== 'function' || typeof api.setStorage !== 'function')
      return []
    const result = await api.getStorage({ key })
    if (!result || (result.errMsg && result.errMsg !== 'getStorage:ok')) throw Error('read')
    if (result.data != null && result.data !== '') {
      saved = Rewards.restore(Rooms, JSON.parse(result.data))
    }
    writable = true
    return saved.slice()
  }
  function save(best) {
    const snapshot = best.slice()
    pending = pending
      .then(async () => {
        if (!writable) return false
        const next = Rewards.merge(saved, snapshot)
        if (next.length === saved.length && next.every((n, i) => saved[i] === n)) return true
        const res = await api.setStorage({ key, data: JSON.stringify({ done: next.length, best: next }) })
        if (!res || res.errMsg !== 'setStorage:ok') return false
        saved = next
        return true
      })
      .catch(() => false)
    return pending
  }
  const has = (name, min) => version >= min && typeof api[name] === 'function'
  function can(action) {
    if (action === 'save') return has('saveMediaToPhotosAlbum', 9560) || has('saveImageToPhotosAlbum', 9420)
    if (action === 'share') return has('share', 9530)
    return action === 'note' && has('postNote', 0)
  }
  let active = false
  function bindPoster(buttons, canvas, notice, title) {
    for (const button of buttons) {
      const action = button.dataset.export
      if (!can(action)) continue
      button.addEventListener('click', async (event) => {
        if (!event.isTrusted || button.disabled) return
        if (active) {
          notice.textContent = '上一次操作还没结束'
          return
        }
        active = true
        for (const b of buttons) b.disabled = true
        let filePath
        try {
          // Invoke the host directly in the user's click, before any async work.
          filePath = canvas.toDataURL('image/jpeg', 0.92)
          if (!filePath.startsWith('data:image/')) throw Error('invalid image')
          if (action === 'share') {
            await api.share({ type: 'image', image_resource: filePath })
            notice.textContent = '站内私信使用原图，站外由平台截图'
          } else if (action === 'note') {
            await api.postNote({ title, mediaInfo: { image_resources: [{ url: filePath }] } })
            notice.textContent = '请在笔记编辑页确认是否发布'
          } else if (action === 'save') {
            if (has('saveMediaToPhotosAlbum', 9560)) {
              const result = await api.saveMediaToPhotosAlbum({ items: [{ type: 'image', filePath }] })
              const item = result && result.results && result.results[0]
              if (!item || item.errCode !== 0) throw item
            } else {
              const result = await api.saveImageToPhotosAlbum({ filePath })
              if (!result || result.errMsg !== 'saveImageToPhotosAlbum:ok') throw result
            }
            notice.textContent = '海报已保存到相册'
          }
        } catch (err) {
          const code = Number(err && err.errCode)
          if (!filePath || !filePath.startsWith('data:image/')) notice.textContent = '无法导出原图，请截图保存'
          else if (code === 20001) notice.textContent = '未获相册权限，可以截图保存'
          else if (code === 15503) notice.textContent = '今天分享次数已用完，可保存到相册'
          else if (code === 15502) notice.textContent = '请在小红书全屏中分享，或保存到相册'
          else notice.textContent = '本次操作未完成，可重试或截图保存'
        } finally {
          active = false
          for (const b of buttons) b.disabled = false
        }
      })
      button.disabled = false
    }
  }
  return { init, save, insets, can, bindPoster }
})()
