;(function () {
  'use strict'
  const canvas = document.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const status = document.getElementById('status')
  const ink = '#101323',
    fire = '#ff9022',
    gold = '#ffdf49'
  const sfx = createFightAudio()
  const art = {}
  let W,
    H,
    w,
    h,
    wide,
    rot = false,
    left = 0,
    top = 0,
    ratio,
    unit,
    size,
    info
  let clock = 0,
    last = 0,
    buttons = [],
    loaded = false
  const sdk = window.xhs && window.xhs.miniTool
  let version = 0
  async function windowInfo() {
    if (!sdk) return
    try {
      const launch = window.xhs.launchOptions || (await sdk.getLaunchOptions())
      version = Math.floor(Number(launch.miniToolEnv.buildVersion) / 1000)
      if (version >= 9490 && sdk.getWindowInfo) {
        info = await sdk.getWindowInfo()
        resize()
      }
    } catch (e) {}
  }
  function resize() {
    W = innerWidth
    H = innerHeight
    if (W >= H) rot = false
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2400000 / (W * H)))
    const sw = Math.round(W * ratio),
      sh = Math.round(H * ratio)
    if (canvas.width !== sw || canvas.height !== sh) {
      canvas.width = sw
      canvas.height = sh
    }
    const css = getComputedStyle(document.getElementById('insets'))
    const pad = (n) => parseFloat(css['padding' + n]) || 0
    let r = pad('Right'),
      b = pad('Bottom')
    left = pad('Left')
    top = pad('Top') + (sdk ? 44 : 0)
    if (info && Math.abs(info.windowWidth - W) < 4 && Math.abs(info.windowHeight - H) < 4) {
      const safe = info.safeArea || {},
        menu = info.menuButtons || {}
      top = Math.max(
        pad('Top'),
        safe.top || 0,
        ...Object.keys(menu).map((k) => (menu[k] && menu[k].bottom) || 0)
      )
      left = Math.max(left, safe.left || 0, (info.gestureArea || {}).right || 0)
      r = Math.max(r, W - (safe.right || W))
      b = Math.max(b, H - (safe.bottom || H))
    }
    w = rot ? H - top - b : W - left - r
    h = rot ? W - left - r : H - top - b
    wide = w > h
    unit = wide ? Math.min(h / 400, w / 760) : Math.min(w / 390, h / 660)
    size = Math.min(w * (wide ? 0.255 : 0.441), h * (wide ? 0.47 : 0.38))
    if (loaded) draw()
  }
  function rotate() {
    rot = !rot
    resize()
  }
  function logical(x, y) {
    x -= left
    y -= top
    return rot ? [y, h - x] : [x, y]
  }
  const sheets = ['ink', 'life', 'lab', 'arts']
  function teacherFrame(n, pose) {
    if (!n) return [art.math, frames[1][pose], 428]
    const col = [0, 2, 1, 0, 3, 0, 2, 2][pose]
    return [art[sheets[Math.floor((n - 1) / 2)]], [col * 400, ((n - 1) % 2) * 320, 400, 320], 303]
  }
  function vibrate(heavy) {
    if (version >= 9500 && sdk && sdk.vibrateShort) {
      try {
        sdk.vibrateShort({ type: heavy ? 'heavy' : 'light', fail: function () {} })
      } catch (e) {}
    }
  }
  function poly(points, fill, stroke, width) {
    ctx.beginPath()
    points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])))
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.lineWidth = width
      ctx.strokeStyle = stroke
      ctx.stroke()
    }
  }
  function circle(x, y, r, color, line, border) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    if (color) {
      ctx.fillStyle = color
      ctx.fill()
    }
    if (line) {
      ctx.strokeStyle = line
      ctx.lineWidth = border
      ctx.stroke()
    }
  }
  function label(str, x, y, fs, color, outline, slant) {
    ctx.save()
    ctx.translate(x, y)
    if (slant) ctx.transform(1, 0, -0.14, 1, 0, 0)
    ctx.font = '900 ' + fs + 'px "PingFang SC","Microsoft YaHei",Arial,sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (outline) {
      ctx.lineJoin = 'round'
      ctx.strokeStyle = ink
      ctx.lineWidth = fs * 0.16
      ctx.strokeText(str, 0, 0)
    }
    ctx.fillStyle = color || 'white'
    ctx.fillText(str, 0, fs * 0.05)
    if (fs > 17) {
      ctx.strokeStyle = ctx.fillStyle
      ctx.lineWidth = fs * 0.026
      ctx.strokeText(str, 0, fs * 0.05)
    }
    ctx.restore()
  }
  const frames = [
    [
      [24, 8, 360, 427],
      [422, 22, 444, 409],
      [875, 46, 449, 384],
      [1330, 27, 410, 408],
      [60, 474, 330, 406],
      [480, 437, 389, 424],
      [883, 451, 392, 417],
      [1322, 485, 431, 396]
    ],
    [
      [18, 0, 405, 442],
      [451, 0, 418, 440],
      [910, 0, 406, 443],
      [1374, 20, 383, 419],
      [6, 450, 418, 430],
      [450, 446, 427, 435],
      [878, 460, 437, 418],
      [1316, 445, 458, 439]
    ]
  ]
  function burst(x, y, age) {
    if (age >= 0.48) return
    const p = Math.min(1, age / 0.48)
    const r = size * (0.08 + Math.sqrt(p) * 1.18)
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 1 - p
    for (let i = 0; i < 46; i++) {
      ctx.rotate(2.4)
      const far = r * (0.64 + (i % 7) * 0.17)
      const near = far * (0.06 + 0.8 * p)
      const width = size * (i % 3 ? 0.012 : 0.049) * (1 - p)
      poly(
        [
          [near, 0],
          [far * 0.55, -width],
          [far, 0],
          [far * 0.6, width * 0.3]
        ],
        i % 3 ? 'white' : fire
      )
    }
    ctx.restore()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.14)
    ctx.globalAlpha = 1 - p
    ctx.scale(0.45, 1)
    circle(r * 0.7, 0, r, null, '#fff7b3', size * 0.04 * (1 - p))
    if (age < 0.18) {
      const core = (1 - age / 0.18) * size
      ctx.scale(core * 2.22, core)
      const star = [
        [-0.68, 0],
        [-0.12, -0.06],
        [-0.23, -0.28],
        [0, -0.13],
        [0.25, -0.51],
        [0.13, -0.13],
        [0.67, -0.28],
        [0.22, -0.03],
        [1.1, 0],
        [0.17, 0.07],
        [0.42, 0.31],
        [0.08, 0.15],
        [-0.09, 0.44],
        [-0.1, 0.08]
      ]
      poly(star, fire)
      ctx.scale(0.79, 0.74)
      poly(star, gold)
      ctx.scale(0.76, 0.75)
      poly(star, '#fffef4')
    }
    ctx.restore()
  }
  function ruler(x, y, r, angle) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(r / 100, r / 100)
    ctx.shadowBlur = 13
    ctx.shadowColor = '#0ac2ff'
    ctx.beginPath()
    ctx.moveTo(-100, 0)
    ctx.lineTo(65, -76)
    ctx.lineTo(40, 66)
    ctx.closePath()
    ctx.moveTo(-38, 1)
    ctx.lineTo(21, 30)
    ctx.lineTo(34, -33)
    ctx.closePath()
    ctx.fillStyle = '#72eaff'
    ctx.fill()
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.shadowBlur = 0
    for (let i = 0; i < 17; i++)
      poly(
        [
          [-85 + i * 8.6, -1 - i * 4],
          [-82 + i * 8.6, (i % 4 ? 7 : 13) - i * 4]
        ],
        null,
        '#125077',
        2
      )
    ctx.restore()
  }
  function orb(id, x, y, r, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    ctx.shadowBlur = 9 * unit
    ctx.shadowColor = color
    if (id === 'swallow') {
      const wing = Math.cos(clock * 22) * 0.52
      poly(
        [
          [-1.3, 0],
          [-0.54, -0.27],
          [0.65, -1.25 + wing],
          [0.24, -0.17],
          [1.46, -0.38],
          [0.81, 0],
          [1.27, 0.48],
          [0.17, 0.22],
          [0.55, 1 - wing]
        ],
        ink,
        '#ffe5da',
        0.05
      )
      circle(-0.65, -0.04, 0.1, gold)
    } else if (id === 'sun') {
      ctx.rotate(clock * 1.7)
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6)
        poly(
          [
            [0.53, -0.2],
            [1.19, 0],
            [0.55, 0.22]
          ],
          gold
        )
      }
      circle(0, 0, 0.7, '#ff8100', '#fff4a2', 0.08)
      circle(-0.18, -0.2, 0.28, '#ffdd43')
    } else if (id === 'seed') {
      ctx.rotate(clock * 6)
      poly(
        [
          [-0.06, -0.26],
          [0.38, -1.14],
          [0.69, -0.8],
          [0.22, -0.13],
          [1.06, -0.59],
          [0.94, -0.18],
          [0.13, 0.04]
        ],
        '#73f552',
        '#174d2c',
        0.06
      )
      circle(0, 0.21, 0.55, '#ae591c', '#ffec95', 0.11)
    } else if (id === 'flask') {
      ctx.rotate(clock * 7)
      poly(
        [
          [-0.21, -0.94],
          [0.21, -0.94],
          [0.21, -0.34],
          [0.85, 0.58],
          [0.66, 0.82],
          [-0.67, 0.82],
          [-0.84, 0.55],
          [-0.21, -0.34]
        ],
        '#162442',
        'white',
        0.1
      )
      poly(
        [
          [-0.37, 0],
          [0.42, 0],
          [0.7, 0.59],
          [-0.67, 0.59]
        ],
        '#3fffe5'
      )
      circle(0.18, 0.28, 0.12, 'white')
    } else if (id === 'page' || id === 'book') {
      if (id === 'page') ctx.rotate(0.35 * Math.sin(clock * 10))
      ctx.fillStyle = '#a83121'
      ctx.fillRect(-0.87, -0.95, 1.74, 1.9)
      ctx.fillStyle = '#fff1c7'
      ctx.fillRect(-0.64, -0.84, 1.41, 1.68)
      label(id === 'book' ? 'ABC' : 'A', 0.06, 0, id === 'book' ? 0.58 : 1.2, ink, false, true)
    } else if (id === 'note') {
      circle(0, 0, 0.91, '#5d163d', color, 0.08)
      label('♪', 0, -0.08, 1.55, 'white')
    } else if (id === 'magnet') {
      ctx.rotate(clock * 5)
      circle(0, 0, 0.79, '#a8edff', '#203263', 0.13)
      poly(
        [
          [0.36, -1],
          [-0.65, 0.18],
          [-0.02, 0.18],
          [-0.3, 1],
          [0.7, -0.21],
          [0.1, -0.21]
        ],
        '#f34826',
        ink,
        0.05
      )
    } else {
      ctx.rotate(clock * 3)
      poly(
        [
          [-1, -0.25],
          [-0.31, -1],
          [0.7, -0.6],
          [1, 0.38],
          [0.05, 0.92],
          [-0.59, 0.72]
        ],
        '#465277',
        '#c4efff',
        0.08
      )
      poly(
        [
          [-1, -0.25],
          [-0.31, -1],
          [0.7, -0.6],
          [0.13, 0.12]
        ],
        'white'
      )
    }
    ctx.restore()
  }
  function zone(name, x, y, bw, bh) {
    buttons.push({ name, x, y, bw, bh })
  }
  function draw() {
    buttons = []
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.translate(left, top)
    if (rot) {
      ctx.translate(h, 0)
      ctx.rotate(Math.PI / 2)
    }
    ring.draw({ w, h, u: unit, wide, canTurn: W < H })
  }
  function down(id, x, y) {
    if (!loaded) return
    sfx.unlock()
    const p = logical(x, y)
    const btn = [...buttons].reverse().find(
      (b) => Math.abs(b.x - p[0]) <= b.bw / 2 && Math.abs(b.y - p[1]) <= b.bh / 2
    )
    ring.down(id, p[0], p[1], btn)
  }
  function move(id, x, y) {
    ring.move(id, ...logical(x, y))
  }
  if (window.PointerEvent) {
    canvas.onpointerdown = (e) => {
      e.preventDefault()
      down(e.pointerId, e.clientX, e.clientY)
    }
    window.onpointermove = (e) => move(e.pointerId, e.clientX, e.clientY)
    window.onpointerup = (e) => {
      move(e.pointerId, e.clientX, e.clientY)
      ring.up(e.pointerId)
    }
    window.onpointercancel = (e) => ring.up(e.pointerId)
  } else {
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      canvas.addEventListener(
        type,
        (e) => {
          e.preventDefault()
          for (let i = 0; i < e.changedTouches.length; i++) {
            const p = e.changedTouches[i]
            if (type === 'touchstart') down(p.identifier, p.clientX, p.clientY)
            else if (type === 'touchmove') move(p.identifier, p.clientX, p.clientY)
            else ring.up(p.identifier)
          }
        },
        { passive: false }
      )
    }
  }
  window.onkeydown = (e) => {
    if (!loaded || e.repeat) return
    if (e.key.startsWith('Arrow') || ['Tab', ' '].includes(e.key)) e.preventDefault()
    sfx.unlock()
    ring.keyboard(e.key, true)
  }
  window.onkeyup = (e) => ring.keyboard(e.key, false)
  window.addEventListener('resize', () => {
    if (W !== innerWidth || H !== innerHeight) {
      ring.pause()
      resize()
      windowInfo()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      ring.pause()
      sfx.stop()
    }
    last = 0
  })
  canvas.oncontextmenu = (e) => e.preventDefault()
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.08) : 0
    last = now
    clock += dt
    ring.tick(dt)
    draw()
    requestAnimationFrame(frame)
  }
  const ring = createRing({
    ctx,
    art,
    inkArt: createInkArt(ctx, circle, poly, art),
    frame: (id, pose) => (id ? teacherFrame(id - 1, pose) : [art.pe, frames[0][pose], 420]),
    poly,
    circle,
    label,
    orb,
    ruler,
    burst,
    zone,
    sfx,
    vibrate,
    rotate
  })
  window.addEventListener('blur', ring.pause)
  resize()
  windowInfo()
  Promise.all(
    ['pe', 'math', 'school', 'tall', 'ridge', 'shanshui', 'stance', 'basics', ...sheets].map(
      (name) =>
        new Promise((ok, no) => {
          const img = (art[name] = new Image())
          img.onload = ok
          img.onerror = no
          img.src = './' + name + '.webp'
        })
    )
  )
    .then(() => {
      if (!ctx) throw Error('canvas')
      loaded = true
      status.style.display = 'none'
      requestAnimationFrame(frame)
    })
    .catch(() => {
      status.textContent = '操场加载失败，请重新打开'
    })
})()
