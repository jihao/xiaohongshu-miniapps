'use strict'
;(function () {
  const el = id => document.getElementById(id)
  const api = () => (window.xhs && window.xhs.miniTool) || {}
  const frame = new Image()
  frame.src = window.awardFrame
  const entries = []
  const buttons = []
  let draft, currentId, cropBox, drag, lastScreen, scrollPosition, timer
  const surface = el('crop')
  const poster = el('poster')
  function size() {
    const unit = Math.min(innerWidth / 39, innerWidth <= 480 ? 12.31 : Math.max(9.3, innerHeight / 84), 12.31)
    document.documentElement.style.fontSize = unit + 'px'
  }
  size()
  window.addEventListener('resize', size)
  async function safeTop() {
    const client = api()
    if (typeof client.getWindowInfo !== 'function') return
    try {
      let options = window.xhs.launchOptions
      if (!options && typeof client.getLaunchOptions === 'function') options = await client.getLaunchOptions({})
      const version = options && options.miniToolEnv && Number(options.miniToolEnv.buildVersion)
      if (version && Math.floor(version / 1000) < 9490) return
      const info = await client.getWindowInfo({})
      const menu = info.menuButtons || {}
      let top = (info.safeArea && info.safeArea.top) || 0
      Object.keys(menu).forEach(k => { if (menu[k]) top = Math.max(top, menu[k].bottom || 0) })
      document.documentElement.style.setProperty('--top', top + 'px')
    } catch (e) { /* CSS safe-area fallback */ }
  }
  safeTop()
  window.addEventListener('orientationchange', safeTop)
  function toast(text) {
    clearTimeout(timer)
    el('toast').textContent = text
    el('toast').hidden = false
    timer = setTimeout(() => { el('toast').hidden = true }, 2200)
  }
  function screen(id, y) {
    ;['home','edit','show'].forEach(key => { el(key).hidden = key !== id })
    el('toast').hidden = true
    window.scrollTo(0, y || 0)
  }
  function selected(id) { return entries.find(e => e.id === id) }
  function refresh() {
    buttons.forEach((btn, i) => {
      const entry = selected(i)
      const name = Awards.choices[i][0]
      const custom = entry && entry.name !== name.replace('\n','')
      btn.classList.toggle('picked', !!entry)
      btn.classList.toggle('long', !!custom && entry.name.length > 6)
      btn.querySelector('span').textContent = custom ? entry.name : name
      btn.querySelector('i').textContent = entry ? '✓' : '+'
      btn.setAttribute('aria-label', (entry ? '编辑' + entry.name : '选择' + name.replace('\n','')))
      const thumb = btn.querySelector('img')
      thumb.hidden = !entry
      if (entry) thumb.src = entry.image.src
      else thumb.removeAttribute('src')
    })
    el('count').textContent = entries.length + '/3'
    el('guide').textContent = entries.length ? '点已选照片可修改，准备好就开始颁奖' : '选 1–3 张照片，办一场自己的颁奖礼'
  }
  function pick() {
    el('file').value = ''
    el('file').click()
  }
  function begin(id, origin) {
    if (loading) return toast('正在处理照片')
    if (entries.length >= 3 && !selected(id)) return toast('最多颁 3 个奖，点已选照片可移除')
    currentId = id
    lastScreen = origin
    scrollPosition = window.pageYOffset
    const existing = selected(id)
    draft = existing ? Object.assign({}, existing) : null
    if (draft) editor()
    else pick()
  }
  Awards.choices.forEach((choice, i) => {
    const btn = document.createElement('button')
    btn.className = 'ticket'
    btn.innerHTML = '<img alt="" hidden><span></span><i aria-hidden="true"></i>'
    btn.addEventListener('click', () => begin(i, 'home'))
    buttons.push(btn)
    el('tickets').appendChild(btn)
  })
  refresh()
  function readImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }
  let loading = false
  el('file').addEventListener('change', async function () {
    const file = this.files[0]
    this.value = ''
    if (!file || loading) return
    if (file.type && file.type.indexOf('image/') !== 0) return toast('请选择一张照片')
    if (file.size > 32 * 1024 * 1024) return toast('照片超过 32 MB，请换一张较小的照片')
    loading = true
    const origin = draft
    const id = currentId
    let url
    try {
      url = URL.createObjectURL(file)
      const raw = await readImage(url)
      if (origin !== draft || id !== currentId) return
      const scale = Math.min(1, 1600 / Math.max(raw.width, raw.height))
      // Reuse the editor's ordinary DOM canvas to keep just one reduced photo per slot.
      surface.width = Math.max(1, Math.round(raw.width * scale))
      surface.height = Math.max(1, Math.round(raw.height * scale))
      const ctx = surface.getContext('2d')
      ctx.fillStyle = '#fff6df'
      ctx.fillRect(0, 0, surface.width, surface.height)
      ctx.drawImage(raw, 0, 0, surface.width, surface.height)
      const image = await readImage(surface.toDataURL('image/jpeg', .93))
      if (origin !== draft || id !== currentId) return
      draft = { id, image, zoom:1, x:.5, y:.5,
        name: origin ? el('name').value : Awards.choices[id][0].replace('\n',''),
        line: origin ? el('line').value : '' }
      editor()
    } catch (e) {
      if (origin && origin === draft) drawCrop()
      toast('这张图片无法读取，请换一张 JPG 或 PNG 照片')
    } finally {
      if (url) URL.revokeObjectURL(url)
      loading = false
    }
  })
  function editor() {
    const index = entries.indexOf(selected(draft.id))
    const count = index < 0 ? entries.length + 1 : entries.length
    cropBox = Awards.layouts[count][index < 0 ? count - 1 : index]
    el('remove').hidden = index < 0
    el('done').textContent = index < 0 ? '确认提名' : '保存修改'
    el('prompt').textContent = Awards.choices[draft.id][1]
    el('name').value = draft.name
    el('line').value = draft.line
    el('line').placeholder = Awards.choices[draft.id][2]
    el('zoom').value = draft.zoom
    screen('edit')
    drawCrop()
  }
  function drawCrop() {
    const w = cropBox[2], h = cropBox[3]
    if (surface.width !== w) surface.width = w
    if (surface.height !== h) surface.height = h
    surface.getContext('2d').drawImage(draft.image, ...Awards.crop(draft,w,h), 0,0,w,h)
  }
  el('zoom').oninput = function () { draft.zoom = Number(this.value); drawCrop() }
  function startDrag(e) {
    const box = surface.getBoundingClientRect()
    const source = Awards.crop(draft, surface.width, surface.height)
    drag = { px:e.clientX, py:e.clientY, x:draft.x, y:draft.y,
      dx:box.width * (draft.image.width / source[2] - 1),
      dy:box.height * (draft.image.height / source[3] - 1) }
  }
  function move(e) {
    if (!drag) return
    if (drag.dx > .1) draft.x = Awards.clamp(drag.x - (e.clientX - drag.px) / drag.dx)
    if (drag.dy > .1) draft.y = Awards.clamp(drag.y - (e.clientY - drag.py) / drag.dy)
    drawCrop()
  }
  function stop() { drag = null }
  if (window.PointerEvent) {
    surface.onpointerdown = e => { surface.setPointerCapture(e.pointerId); startDrag(e) }
    surface.onpointermove = move
    surface.onpointercancel = surface.onpointerup = stop
  } else {
    surface.ontouchstart = e => startDrag(e.touches[0])
    surface.ontouchmove = e => { e.preventDefault(); move(e.touches[0]) }
    surface.ontouchend = surface.ontouchcancel = stop
  }
  function closeEditor() {
    draft = null
    el('name').value = el('line').value = ''
    surface.width = surface.height = 1
    stop()
    refresh()
    if (lastScreen === 'show' && entries.length) reveal(false)
    else {
      if (lastScreen === 'show') clearPreview()
      screen('home', scrollPosition)
    }
  }
  el('replace').onclick = pick
  el('cancel').onclick = closeEditor
  el('remove').onclick = () => {
    const index = entries.indexOf(selected(draft.id))
    if (index >= 0) entries.splice(index, 1)
    closeEditor()
  }
  el('done').onclick = () => {
    if (loading) return toast('正在处理照片')
    draft.name = el('name').value.trim()
    draft.line = el('line').value.trim()
    if (!draft.name) return toast('请写下奖项名称')
    const old = selected(draft.id)
    if (old) entries[entries.indexOf(old)] = draft
    else entries.push(draft)
    closeEditor()
  }
  function paint(ctx) {
    const serif = '"Songti SC","STSong","SimSun",serif'
    function label(value, x, y, size, width, color) {
      ctx.fillStyle = color || '#801016'
      ctx.font = 'bold ' + size + 'px ' + serif
      ctx.fillText(value, x, y, width)
    }
    ctx.fillStyle = '#fff1d4'
    ctx.fillRect(0,0,1080,1440)
    if (frame.naturalWidth) ctx.drawImage(frame,0,0,1080,1440)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    label('给我的2026颁个奖',540,152,77,785)
    entries.forEach((entry,i) => {
      const [x,y,w,h] = Awards.layouts[entries.length][i]
      const small = w < 500
      const single = entries.length === 1
      ctx.strokeStyle = '#bb822e'
      ctx.lineWidth = 3
      ctx.strokeRect(x-8,y-8,w+16,h+16)
      ctx.drawImage(entry.image, ...Awards.crop(entry,w,h), x,y,w,h)
      const baseline = y + h + (single ? (entry.line ? 84 : 107) : (entry.line ? 52 : 67))
      label('✦  ' + entry.name + '  ✦',x+w/2,baseline,single ? 68 : (small ? 40 : 47), w-4)
      if (entry.line) {
        const parts = Array.from(entry.line)
        const split = small && parts.length > 12 ? Math.ceil(parts.length/2) : parts.length
        label(parts.slice(0,split).join(''),x+w/2,baseline+(single ? 75 : 49),single ? 41 : 32,w-10,'#60341d')
        if (split < parts.length) label(parts.slice(split).join(''),x+w/2,baseline+86,32,w-10,'#60341d')
      }
    })
  }
  const curtains = el('curtains')
  for (let i=0; i<26; i++) {
    const bit = document.createElement('b')
    bit.style.left = (Math.random()*100) + '%'
    bit.style.animationDelay = (.5 + Math.random()*.8) + 's'
    bit.style.background = ['#ffcb45','#c91a13','#feb132'][i%3]
    curtains.appendChild(bit)
  }
  function reveal(animate) {
    if (!entries.length) return toast('先点一张奖券，选出你的获奖照片')
    if (!frame.complete) return toast('海报正在准备，请稍后重试')
    try {
      poster.hidden = false
      el('output').hidden = true
      paint(poster.getContext('2d'))
      const data = poster.toDataURL('image/jpeg', .94)
      if (data.indexOf('data:image/') !== 0) throw new Error('Export failed')
      el('output').src = data
      el('output').hidden = false
      poster.hidden = true
    } catch (e) {
      screen('home')
      toast('生成失败，照片仍在，请换张照片重试')
      return
    }
    screen('show')
    curtains.className = animate ? 'reveal' : ''
    clearZones()
    const adjust = el('adjust')
    adjust.textContent = ''
    entries.forEach((entry, index) => {
      const button = document.createElement('button')
      button.className = index ? '' : 'lead'
      button.textContent = index ? '设图 ' + (index+1) + ' 为主图' : '编辑主图'
      button.onclick = () => {
        if (!index) return begin(entry.id, 'show')
        entries.unshift(entries.splice(index,1)[0])
        reveal(false)
      }
      adjust.appendChild(button)
      const zone = document.createElement('button')
      zone.className = 'zone'
      zone.setAttribute('aria-label','调整' + entry.name)
      const [x,y,w,h] = Awards.layouts[entries.length][index]
      zone.style.cssText = 'left:'+x/10.8+'%;top:'+y/14.4+'%;width:'+w/10.8+'%;height:'+h/14.4+'%'
      zone.onclick = () => begin(entry.id, 'show')
      el('scene').appendChild(zone)
    })
    el('directions').textContent = '点照片调整裁切或修改颁奖词'
  }
  function clearZones() {
    const zones = el('scene').querySelectorAll('.zone')
    for (let i=0;i<zones.length;i++) zones[i].remove()
  }
  el('start').onclick = () => {
    if (loading) return toast('正在处理照片')
    scrollPosition = window.pageYOffset
    reveal(true)
  }
  function clearPreview() {
    clearZones()
    curtains.className = ''
    el('output').removeAttribute('src')
    poster.width = poster.width
  }
  el('back').onclick = () => {
    clearPreview()
    screen('home', scrollPosition)
  }
  async function deliver(post) {
    const client = api()
    const canSave = typeof client.saveMediaToPhotosAlbum === 'function' || typeof client.saveImageToPhotosAlbum === 'function'
    if (post && typeof client.postNote !== 'function') return toast('请在小红书内打开工具后发笔记')
    if (!post && !canSave) {
      el('directions').textContent = '长按或右键海报图片保存'
      clearZones()
      return toast('长按或右键海报保存，返回选奖可继续编辑')
    }
    const buttons = [el('post'),el('save')]
    buttons.forEach(btn => { btn.disabled = true })
    try {
      const url = el('output').src
      if (post) await client.postNote(Awards.note(entries,url))
      else {
        await Awards.save(client,url)
        toast('海报已存入相册')
      }
    } catch (e) {
      if (post) toast('未完成发布，海报已保留')
      else toast(Number(e && e.errCode) === 20001 ? '未获得相册权限，请允许后重试' : '未能保存，请检查相册权限或稍后重试')
    } finally { buttons.forEach(btn => { btn.disabled = false }) }
  }
  el('post').onclick = () => deliver(true)
  el('save').onclick = () => deliver(false)
})()
