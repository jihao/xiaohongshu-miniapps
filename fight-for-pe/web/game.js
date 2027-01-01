;(function () {
  'use strict'
  const canvas = document.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const status = document.getElementById('status')
  const ink = '#101323',
    ice = '#4ceaff',
    fire = '#ff9022',
    gold = '#ffdf49'
  const art = {},
    hands = new Map()
  let W,
    H,
    w,
    h,
    wide,
    rot = 0,
    left = 0,
    top = 0,
    ratio,
    unit,
    ground,
    size,
    info
  let duel,
    paused = false,
    count = 0,
    after = 0,
    clock = 0,
    events = [],
    buttons = [],
    muted = false,
    audio,
    loaded = false
  let kick = 0,
    flash = 0,
    last = 0,
    acc = 0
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
    if (W >= H) rot = 0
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
    ground = h * (wide ? 0.79 : 0.745)
    size = Math.min(w * (wide ? 0.255 : 0.441), h * (wide ? 0.47 : 0.38))
    if (loaded) draw()
  }
  function rotate(to) {
    rot = to
    clearHands()
    resize()
    if (!choosing && !duel.guide && !duel.result) paused = true
  }
  function logical(x, y) {
    x -= left
    y -= top
    return rot === 1 ? [y, h - x] : rot === -1 ? [w - y, x] : [x, y]
  }
  const faculty = Faculty.teachers
  const schedule = new Faculty.Schedule()
  const sheets = ['ink', 'life', 'lab', 'arts']
  let choice = 0,
    choosing = true
  function teacherFrame(n, pose) {
    if (!n) return [art.math, frames[1][pose], 428]
    const col = [0, 2, 1, 0, 3, 0, 2, 2][pose]
    return [art[sheets[Math.floor((n - 1) / 2)]], [col * 400, ((n - 1) % 2) * 320, 400, 320], 303]
  }
  function day(i) {
    return i < 5 ? '周' + '一二三四五'[i] : '加赛'
  }
  function choose(i) {
    clearHands()
    choosing = true
    paused = false
    count = 0
    choice = i
    draw()
  }
  function roster() {
    const u = unit,
      t = faculty[choice]
    background()
    const shade = ctx.createLinearGradient(0, 0, wide ? w : 0, wide ? 0 : h)
    shade.addColorStop(0, '#0b1a38e6')
    shade.addColorStop(0.45, '#0f1a38aa')
    shade.addColorStop(1, '#081125fa')
    ctx.fillStyle = shade
    ctx.fillRect(-W, -H, Math.max(W, H) * 3, Math.max(W, H) * 3)
    ctx.save()
    const ox = w / 2 - (wide ? 380 : 195) * u,
      oy = h / 2 - (wide ? 200 : 330) * u
    ctx.translate(ox, oy)
    ctx.scale(u, u)
    function type(str, x, y, fs, color) {
      ctx.save()
      ctx.translate(x, y)
      ctx.transform(1, 0, -0.1, 1, 0, 0)
      ctx.font = '900 ' + fs + 'px "PingFang SC",sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = color || 'white'
      ctx.fillText(str, 0, 0)
      ctx.restore()
    }
    const left = wide ? 18 : 21
    type('知识就是力量', left, 26, wide ? 29 : 31, gold)
    type('保住 ' + schedule.saved + ' / 5 节', wide ? 243 : 258, 26, 15)
    const cy = wide ? 153 : 139
    const px = wide ? 260 : 288
    const [img, f, base] = teacherFrame(choice, 0)
    const scale = (wide ? 169 : 157) / base
    const sway = Math.sin(clock * 3) * 1.6
    circle(px, cy, wide ? 81 : 75, t.color + '48', t.color, 1.5)
    ctx.save()
    ctx.translate(px, cy + 80)
    ctx.scale(1, 0.1)
    circle(0, 0, 80, '#070b1d9a')
    ctx.restore()
    ctx.drawImage(
      img,
      ...f,
      px - (f[2] * scale) / 2,
      cy + 83 - f[3] * scale + sway,
      f[2] * scale,
      f[3] * scale
    )
    type(day(choice) + '  /  ' + t.title, left, cy - 56, 17, t.color)
    type(t.name + '老师', left, cy - 15, 38)
    type(t.line, left, cy + 22, 14)
    type(t.skills.map((s) => s.name).join(' · '), left, cy + 59, t.skills.length === 3 ? 12 : 15, gold)
    const note = choice === 3 ? '开场 ' + schedule.suns + ' 条藤蔓，冲刺跨藤，近身追打。' : t.note
    type(note, left, cy + 104, 15)
    const gx = wide ? 375 : 17,
      gy = wide ? 60 : 272
    const tw = wide ? 121 : 116,
      th = wide ? 92 : 85
    if (wide) type('选择对手', gx, 28, 20)
    for (let i = 0; i < faculty.length; i++) {
      const teacher = faculty[i],
        active = choice === i
      const x = gx + (i % 3) * (tw + 4),
        y = gy + Math.floor(i / 3) * (th + 6)
      const result = schedule.results[teacher.id]
      ctx.save()
      ctx.translate(x, y)
      ctx.beginPath()
      ctx.moveTo(8, 0)
      ctx.lineTo(tw, 0)
      ctx.lineTo(tw - 8, th)
      ctx.lineTo(0, th)
      ctx.closePath()
      ctx.fillStyle = active ? gold : '#182b49'
      ctx.fill()
      ctx.strokeStyle = active ? '#fffad5' : '#8192aa'
      ctx.lineWidth = active ? 3 : 1
      ctx.stroke()
      ctx.clip()
      const [pic, frame, normal] = teacherFrame(i, 0)
      const r = (th * 2.22) / normal
      ctx.drawImage(
        pic,
        ...frame,
        tw * 0.76 - (frame[2] * r) / 2,
        -th * 0.03,
        frame[2] * r,
        frame[3] * r
      )
      const color = active ? ink : 'white'
      type(day(i), 14, 16, 12, active ? ink : teacher.color)
      type(teacher.name, 10, th * 0.5, 21, color)
      if (result) {
        ctx.fillStyle = ink
        ctx.fillRect(3, th - 22, 49, 22)
        type(
          { win: '体育', sick: '自习', loss: '失守' }[result],
          11,
          th - 11,
          13,
          result === 'win' ? gold : 'white'
        )
      }
      ctx.restore()
      zone('pick' + i, ox + (x + tw / 2) * u, oy + (y + th / 2) * u, tw * u, th * u)
    }
    type(
      wide ? '冲刺近身  ·  连点出拳  ·  按防减伤' : '右划冲刺   轻点出拳   下划防御   左划撤步',
      left,
      wide ? 306 : 563,
      14,
      '#d7ecff'
    )
    ctx.restore()
    chip(
      'fight',
      '挑战' + t.name + '老师',
      ox + (wide ? 174 : 195) * u,
      oy + (wide ? 358 : 611) * u,
      wide ? 287 * u : 264 * u,
      49 * u,
      gold
    )
    if (W < H)
      chip(
        'rotate',
        rot ? '竖握' : '横握',
        ox + (wide ? 691 : 341) * u,
        oy + (wide ? 370 : 611) * u,
        64 * u,
        32 * u
      )
    chip('arcade', '自由对战', ox + (wide ? 540 : 335) * u, oy + (wide ? 370 : 65) * u, 85 * u, 32 * u)
    chip('teach', '教学', ox + (wide ? 421 : 45) * u, oy + (wide ? 370 : 611) * u, 64 * u, 32 * u)
  }
  function start(teaching, opponent = choice) {
    choosing = false
    choice = opponent
    clearHands()
    duel = new Duel(teaching, impact, faculty[choice].id, schedule.suns)
    after = count = flash = kick = acc = 0
    events = []
    paused = false
  }
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext
    try {
      if (!audio && AC) audio = new AC()
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {})
    } catch (e) {}
  }
  function sound(kind) {
    if (!audio || muted) return
    try {
      const t = audio.currentTime,
        osc = audio.createOscillator(),
        v = audio.createGain()
      const hit = /hit|hurt|rush|spike|power/.test(kind)
      const a = kind === 'catch' ? 620 : hit ? 170 : kind === 'step' ? 145 : 340
      const duration = kind === 'power' ? 0.56 : hit ? 0.2 : 0.12
      osc.type = hit ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(a, t)
      osc.frequency.exponentialRampToValueAtTime(hit ? 39 : kind === 'catch' ? 255 : 70, t + duration)
      v.gain.setValueAtTime(0.001, t)
      v.gain.linearRampToValueAtTime(hit ? 0.32 : 0.11, t + 0.006)
      v.gain.exponentialRampToValueAtTime(0.001, t + duration)
      osc.connect(v)
      v.connect(audio.destination)
      osc.start()
      osc.stop(t + duration)
    } catch (e) {}
  }
  function rushSound(heavy) {
    if (!audio || muted) return
    try {
      const t = audio.currentTime,
        duration = heavy ? 0.45 : 0.23
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain()
      const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * duration), audio.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      source.buffer = buffer
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(heavy ? 3800 : 230, t)
      filter.frequency.exponentialRampToValueAtTime(heavy ? 90 : 2400, t + duration)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(heavy ? 0.62 : 0.23, t + (heavy ? 0.004 : 0.17))
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
      source.connect(filter)
      filter.connect(gain)
      gain.connect(audio.destination)
      source.start()
    } catch (e) {}
  }
  function vibrate(heavy) {
    if (version >= 9500 && sdk && sdk.vibrateShort) {
      try {
        sdk.vibrateShort({ type: heavy ? 'heavy' : 'light', fail: function () {} })
      } catch (e) {}
    }
  }
  function impact(kind, x, n) {
    if (duel.result && kind === duel.result) {
      schedule.record(duel)
      return
    }
    if (kind === 'crash') {
      kick = 6
      rushSound(true)
    }
    if (kind === 'defend') {
      kick = 1
      flash = 0.04
    }
    // Duel settles on release. Defer feedback until the fist actually connects.
    if (kind === 'power') return
    sound(kind)
    if (n || kind === 'catch') {
      kick = kind === 'spike' ? 7 : 3
      flash = n ? 0.14 : 0.07
      vibrate(n >= 16)
    }
    events.push({ kind, x, n, at: clock })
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
  function swipe(x, y, bw, bh, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(bw / 2, bh / 2)
    poly(
      [
        [-1, -0.42],
        [-0.81, -0.57],
        [-0.92, -0.9],
        [0.75, -0.96],
        [1, -1],
        [0.9, -0.63],
        [0.98, -0.39],
        [0.86, 0.48],
        [1, 0.72],
        [0.76, 0.75],
        [0.86, 0.92],
        [-0.7, 0.96],
        [-0.99, 1],
        [-0.9, 0.56],
        [-1, 0.68],
        [-0.88, -0.26]
      ],
      color || ink
    )
    ctx.restore()
  }
  function lane(v) {
    // Keep body centres apart at melee range, without changing simulation distances.
    const gap = duel.y - duel.x
    const mid = (duel.y + duel.x) / 2
    const margin = size * 0.46
    const room = w - 2 * margin
    const distance = Math.min(room, size * 0.56 + (gap * (room - size * 0.56)) / 60)
    const center = Math.max(
      margin + distance / 2,
      Math.min(w - margin - distance / 2, margin + (room * mid) / 100)
    )
    const diff = v - mid
    const extent = Math.min(0.5, Math.abs(diff) / gap)
    return (
      center +
      Math.sign(diff) * (extent * distance + (Math.max(0, Math.abs(diff) - gap / 2) * room) / 85)
    )
  }
  function background(s) {
    const img = wide ? art.school : art.tall
    const factor = Math.max(
      (W + 16) / (rot ? img.height : img.width),
      (H + 16) / (rot ? img.width : img.height)
    )
    const dw = img.width * factor,
      dh = img.height * factor
    const x = rot ? (rot === 1 ? top : H - w - top) : left
    const y = rot ? (rot === 1 ? W - h - left : left) : top
    const dx = ((rot ? H : W) - dw) / 2 - x
    const dy = ((rot ? W : H) - dh) / 2 - y
    const pull = s ? s.pullback * 0.29 : 0
    // Reveal sky above the school as the camera withdraws. The track and feet
    // use the same projection, including any space behind the platform menu.
    const bottom = dy + dh
    const project = (y) => bottom + (y - bottom) * (1 - pull)
    const horizon = project(dy)
    let peak = null
    if (pull > 0) {
      const band = wide ? 0.2 : 0.29
      const cut = project(dy + dh * band)
      ctx.drawImage(img, 0, 0, img.width, img.height * band, dx, dy, dw, cut - dy + 1)
      ctx.drawImage(
        img,
        0,
        img.height * band,
        img.width,
        img.height * (1 - band),
        dx,
        cut,
        dw,
        bottom - cut
      )
      const roof = (x) =>
        horizon +
        dh * (1 - pull) * (wide ? 0.36 - 0.115 * ((x - dx) / dw) : 0.387 - 0.08 * ((x - dx) / dw))
      peak = mountains(s, roof(0), roof(w))
    } else ctx.drawImage(img, dx, dy, dw, dh)
    for (let i = 0; i < 11; i++) {
      const px = (w * (i * 0.379 + clock * 0.038) + Math.sin(clock + i) * 12) % w
      const py = (h * (i * 0.313 + clock * 0.085)) % (h * 0.94)
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(clock * 2 + i)
      ctx.globalAlpha = 0.78
      poly(
        [
          [-5 * unit, 0],
          [unit, -2 * unit],
          [5 * unit, 0],
          [0, unit]
        ],
        i % 2 ? '#ffdc55' : '#ffaf28'
      )
      ctx.restore()
    }
    return { floor: project(ground), peak }
  }
  // Each atlas frame is anchored at the shoes. The last female pose spans the gutter.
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
  const lastPose = { index: 0, up: 0, hp: 100 }
  function fighter(enemy) {
    const d = duel,
      a = d.t - d.begin,
      s = d.t - d.start
    const lean = d.ai === 'flight' && d.shots >= 3 && a >= 0.75 && a < 1.35
    let index = 0,
      up = 0
    if (enemy) {
      if (d.ai === 'cast') {
        index = 2
        if (d.skill.id === 'drop') up = 0.48 * Math.sin((Math.PI * a) / d.skill.warn)
        if (d.skill.id === 'book' && a > 0.42 && a < 0.67) index = 0
      }
      if (['shot', 'strike', 'spike'].includes(d.ai)) index = 1
      if (d.ai === 'repeat') index = 2
      if (d.ai === 'draw') index = a < 0.42 ? 2 : 1
      if (d.ai === 'flight') index = lean ? (a < 1 ? 3 : 6) : 1
      if (d.ai === 'slap') index = a < 0.32 ? 5 : 7
      if (d.ai === 'jump' || d.ai === 'walk') {
        index = 3
        up = 0.08 * Math.sin((a * Math.PI) / (d.stop - d.begin))
      }
      if (d.ai === 'hurt' || d.ai === 'recoil' || d.result === 'win') index = 4
      if (d.ai === 'rest' && d.block > d.t) index = 5
    } else {
      index = { hit: 1, rush: 3, back: 0, hurt: 4, catch: 2, set: 5, spike: 6, power: 1 }[d.move] || 0
      if (d.charging >= 0.25 || d.result === 'win') index = 7
      if (d.guide === 'catch') index = 2
      if (d.defending) index = 2
      if (d.airborne) {
        index = d.move === 'leap' ? 5 : 6
        up = 0.52 * Math.sin((Math.PI * s) / 0.58)
      }
      if (d.move === 'spike') up = 0.33 * Math.sin(Math.min(1, s / 0.48) * Math.PI)
      if (d.move === 'rush' || d.move === 'back') up = 0.065 * Math.sin((s * Math.PI) / 0.32)
      if (d.move === 'rush' && d.vault) up = 0.3 * Math.sin((s * Math.PI) / 0.28)
    }
    if (enemy) {
      lastPose.index = index
      lastPose.up = up
      lastPose.hp = d.enemy
    }
    sprite(enemy, index, lane(enemy ? d.y : d.x), up, 0, !enemy && d.charging >= 0.25)
  }
  function sprite(enemy, index, x, up, turn = 0, lit = false, extension = 1) {
    const [img, f, base] = enemy ? teacherFrame(choice, index) : [art.pe, frames[0][index], 420]
    const factor = size / base
    const breath = index === 0 ? 0.012 * size * Math.sin(clock * 5 + (enemy ? 2 : 0)) : 0
    ctx.save()
    ctx.translate(x, ground)
    ctx.save()
    ctx.globalAlpha *= Math.min(1, Math.max(0.12, 1 - up))
    ctx.scale(1, 0.088)
    const shadow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 0.57)
    shadow.addColorStop(0, '#270912b3')
    shadow.addColorStop(1, '#27091200')
    circle(0, 0, size * 0.57, shadow)
    ctx.restore()
    const width = f[2] * factor,
      height = f[3] * factor
    const offset =
      (!enemy && index === 1
        ? -0.39
        : enemy && (index === 7 || (choice && index === 1))
        ? -0.57
        : -0.5) * width
    if (turn) {
      ctx.translate(0, -size * (up + 0.5))
      ctx.rotate(turn)
      ctx.translate(0, size * 0.5)
      up = 0
    }
    if (lit) {
      const glow = ctx.createRadialGradient(0, -size * 0.4, 1, 0, -size * 0.4, size * 0.69)
      glow.addColorStop(0, '#fff9ae')
      glow.addColorStop(1, '#ff5d0000')
      circle(0, -size * 0.4, size * 0.69, glow)
    }
    if (!enemy && index === 1 && extension < 1) {
      punchArm(offset, -height + factor * 5, factor, extension)
    } else
      ctx.drawImage(
        img,
        f[0],
        f[1],
        f[2],
        f[3],
        offset,
        -height + factor * 5 - size * up + breath,
        width,
        height
      )
    if (lit && index === 7) {
      // Draw sparks in toward the two fists, brighter as the charge fills.
      const full = duel.charged || duel.result === 'sick'
      for (let i = 0; i < 28; i++) {
        const angle = 2.4 * i
        const p = (clock * 1.6 + i * 0.37) % 1
        const r = (1 - p) * size * 0.5
        const dx = Math.cos(angle),
          dy = Math.sin(angle)
        const fx = size * (i % 2 ? -0.13 : 0.29) + r * dx
        const fy = -size * 0.44 + r * dy
        ctx.globalAlpha = p * (full ? 1 : duel.charging)
        poly(
          [
            [fx, fy],
            [fx + dx * size * 0.09, fy + dy * size * 0.09]
          ],
          null,
          i % 3 ? gold : 'white',
          (full ? 3 : 1.5) * unit
        )
      }
    }
    ctx.restore()
  }
  // Streaks converge on the fighter or the fist. Keep the middle clear for the poses.
  function speedLines(x, y, strength) {
    ctx.save()
    ctx.translate(x, y)
    const radius = Math.hypot(w, h)
    for (let i = 0; i < 104; i++) {
      const p = (i * 0.713 + after * 2.3) % 1
      const start = size * (0.64 + p * 1.9)
      ctx.rotate(2.4)
      ctx.globalAlpha = strength * (1 - p) * 0.8
      poly(
        [
          [start, 0],
          [radius, -unit * (3 + (i % 9))],
          [radius, unit * 2]
        ],
        i % 4 === 0 ? gold : i % 3 ? ink : 'white'
      )
    }
    ctx.restore()
  }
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
  // Both halves share this irregular edge until the shock front reaches the peak.
  function mountains(s, roofLeft, roofRight) {
    const mid = w * 0.56
    const base = roofLeft + 0.56 * (roofRight - roofLeft)
    const height = Math.max(h * 0.25, base - 30 * unit)
    const peak = base - s.ridge * height
    const width = Math.max(w * 1.39, height * 2.45)
    const age = after - finisher.mountain
    const opening = s.split * height * 0.19
    const seam = [
      [0, 0],
      [-0.035, 0.082],
      [-0.024, 0.09],
      [-0.061, 0.17],
      [-0.043, 0.166],
      [-0.018, 0.203],
      [-0.027, 0.216],
      [0.027, 0.28],
      [-0.022, 0.39],
      [-0.008, 0.385],
      [-0.034, 0.47],
      [0.03, 0.51],
      [0.012, 0.556],
      [0.028, 0.57],
      [-0.05, 0.734],
      [-0.04, 0.757],
      [-0.067, 0.86],
      [-0.012, 0.895],
      [-0.017, 0.93],
      [0.019, 0.95],
      [0, 1.3]
    ]
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(-w, 2 * roofLeft - roofRight)
    ctx.lineTo(2 * w, 2 * roofRight - roofLeft)
    ctx.lineTo(2 * w, -h)
    ctx.lineTo(-w, -h)
    ctx.clip()
    ctx.translate(mid, peak)
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side * opening, opening * (side < 0 ? 0.33 : 0.67))
      ctx.rotate(side * s.split * 0.08)
      const edge = seam.map(([dx, dy]) => [dx * height, dy * height])
      if (s.split > 0) {
        const wall = edge.map(([x, y]) => [x - side * opening * 0.41, y + opening * 0.56])
        for (let i = 1; i < wall.length; i++) {
          poly(
            [edge[i - 1], edge[i], wall[i], wall[i - 1]],
            edge[i][0] * side > edge[i - 1][0] * side ? '#4d70a4' : '#243b66',
            '#20335c',
            0.7
          )
          poly([edge[i - 1], edge[i], wall[i]], '#b1d4f594')
        }
      }
      ctx.beginPath()
      ctx.moveTo(side * width, 0)
      for (const [dx, dy] of seam) ctx.lineTo(dx * height - side, dy * height)
      ctx.lineTo(side * width, height * 1.3)
      ctx.clip()
      ctx.drawImage(art.ridge, -width * 0.518, -height * 0.046, width, height * 1.35)
      if (age > 0) {
        ctx.globalAlpha = Math.max(0, 1 - age)
        ctx.shadowBlur = 14 * unit
        ctx.shadowColor = fire
        poly(edge, null, fire, 9 * unit)
        poly(edge, null, '#fff8ae', 3 * unit)
      }
      ctx.restore()
    }
    ctx.restore()
    return { x: mid, y: peak }
  }
  function shatter(peak, age) {
    if (age < 0) return
    burst(peak.x, peak.y, age)
    for (let i = 0; i < 65; i++) {
      const t = age - (i % 11) * 0.021
      if (t < 0 || t > 0.84) continue
      const side = i % 2 ? 1 : -1
      const v = 0.14 + (i % 13) * 0.053
      const x = peak.x + side * t * v * w
      const y = peak.y + h * (t * t * 1.13 - t * (i % 7) * 0.089 + (i % 9) * 0.033)
      const r = (1 + (i % 5) * 1.8) * unit * (1 + t)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(i + t * 6 * side)
      ctx.scale(0.5 + 0.5 * Math.abs(Math.sin(t * 12 + i)), 1)
      ctx.globalAlpha = Math.min(1, (0.84 - t) * 3)
      poly(
        [
          [0, -r * 1.6],
          [r, 0],
          [0, r],
          [-r, r]
        ],
        '#335991',
        '#b9edff',
        unit
      )
      poly(
        [
          [0, -r * 1.6],
          [r, 0],
          [0, r * 0.42]
        ],
        '#99dfff'
      )
      poly(
        [
          [0, -r * 1.6],
          [0, r * 0.42],
          [-r, r]
        ],
        '#f4ffff'
      )
      ctx.restore()
    }
  }
  function shockTrail(x, y, peak) {
    const p = (after - 0.84) / (finisher.mountain - 0.84)
    if (p < 0 || p > 1.32) return
    const point = (t) => [x + (peak.x - x) * t + Math.sin(Math.PI * t) * w * 0.24, y + (peak.y - y) * t]
    const head = Math.min(1, p)
    ctx.save()
    ctx.shadowBlur = 12
    ctx.shadowColor = '#ff8900'
    for (let i = 1; i <= 16; i++) {
      const t = head - i * 0.022
      if (t < 0) break
      const line = [point(t), point(t + 0.022)]
      ctx.globalAlpha = (1 - i / 17) * Math.min(1, (1.32 - p) * 4)
      poly(line, null, fire, unit * (22 - i))
      poly(line, null, '#ffffbe', unit * (14 - i * 0.8))
    }
    const pos = point(head)
    circle(pos[0], pos[1], 10 * unit, '#fffdea')
    ctx.restore()
  }
  // Rotate the two arm segments around the shoulder and elbow in atlas coordinates.
  // The original straight punch is restored exactly at extension = 1.
  function punchArm(offset, top, factor, extension) {
    ctx.save()
    ctx.translate(offset, top)
    ctx.scale(factor, factor)
    const bend = 1 - extension
    ctx.save()
    ctx.translate(276, 95)
    ctx.rotate(1.04 * bend)
    ctx.drawImage(art.pe, 693, 83, 76, 75, -5, -34, 76, 75)
    ctx.translate(62, -5)
    ctx.rotate(-2.16 * bend)
    ctx.drawImage(art.pe, 749, 81, 117, 62, -11, -31, 117, 62)
    ctx.restore()
    ctx.drawImage(art.pe, 422, 22, 284, 149, 0, 0, 284, 149)
    ctx.drawImage(art.pe, 422, 171, 444, 260, 0, 149, 444, 260)
    ctx.restore()
  }
  function dust(x, floor, age) {
    if (age < 0 || age > 0.46) return
    const p = age / 0.46
    ctx.save()
    ctx.globalAlpha = (1 - p) * 0.66
    for (let i = 0; i < 22; i++) {
      const dx = (i % 2 ? 1 : -1) * size * (0.12 + (i % 8) * 0.085) * Math.sqrt(p)
      const dy = size * (0.2 + (i % 5) * 0.13) * p * (1 - p)
      circle(x + dx, floor - dy, unit * (1 + (i % 5)) * (1 + p), i % 3 ? '#ffe8af' : '#9f461e')
    }
    ctx.restore()
  }
  function powerStrike(s, target, peak, floor) {
    const age = after - finisher.hit
    const x = target + s.player * size * s.scale
    const enemy = target + s.enemy * w
    const fist = target - 0.023 * size * s.scale
    const y = floor - size * s.scale * 0.75
    if (after < 0.94) {
      const intensity = Math.min(1, after / 0.3, (0.94 - after) / 0.34)
      ctx.fillStyle = 'rgba(16,12,48,' + 0.27 * intensity + ')'
      ctx.fillRect(-W, -H, 3 * Math.max(W, H), 3 * Math.max(W, H))
      speedLines(fist, y, intensity * 0.72)
    }
    dust(x, floor, after - finisher.swing)
    dust(enemy, floor, after - finisher.land)
    if (peak) shockTrail(fist, y, peak)
    ctx.save()
    ctx.translate(target, floor)
    ctx.scale(s.scale, s.scale)
    ctx.translate(0, -ground)
    const opponent =
      after >= finisher.land ? 5 : age >= 0 ? 4 : after < finisher.step ? lastPose.index : 5
    const lift =
      age >= 0
        ? s.lift * (wide ? 0.87 : 1.38) - 0.22 * (1 - Math.cos(s.turn))
        : lastPose.up * Math.max(0, 1 - after / finisher.step)
    sprite(true, opponent, (enemy - target) / s.scale, lift, s.turn)
    if (s.pose === 3) {
      for (let i = 3; i > 0; i--) {
        const trail = finisher(after - i * 0.029, s.gap)
        if (trail.pose !== 3) continue
        ctx.globalAlpha = 0.3 - i * 0.08
        sprite(false, 3, trail.player * size, trail.stride)
      }
      ctx.globalAlpha = 1
    }
    sprite(false, s.pose, s.player * size, s.stride, 0, after < finisher.swing, s.extension)
    ctx.restore()
    if (age >= 0) burst(fist, y, age)
    if (peak) shatter(peak, after - finisher.mountain)
  }
  function ruler(x, y, r, angle, hot) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(r / 100, r / 100)
    const c = hot ? '#ff7c08' : '#0ac2ff'
    ctx.shadowBlur = 13
    ctx.shadowColor = c
    ctx.beginPath()
    ctx.moveTo(-100, 0)
    ctx.lineTo(65, -76)
    ctx.lineTo(40, 66)
    ctx.closePath()
    ctx.moveTo(-38, 1)
    ctx.lineTo(21, 30)
    ctx.lineTo(34, -33)
    ctx.closePath()
    ctx.fillStyle = hot ? '#ffb23c' : '#72eaff'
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
  function shield() {
    const x = lane(duel.x) + size * 0.26,
      y = ground - size * 0.56
    ctx.save()
    ctx.translate(x, y)
    const r = size * 0.26
    ctx.scale(r, r)
    ctx.shadowBlur = 13
    ctx.shadowColor = ice
    poly(
      [
        [-0.58, -0.88],
        [0.06, -1.1],
        [0.72, -0.88],
        [0.64, 0.22],
        [0.1, 1],
        [-0.5, 0.3]
      ],
      '#47dcff58',
      'white',
      0.065
    )
    poly(
      [
        [-0.38, -0.58],
        [0.44, -0.25],
        [-0.3, 0.26]
      ],
      null,
      ice,
      0.12
    )
    ctx.restore()
  }
  function geometry() {
    const d = duel
    if (d.result || d.teaching) return
    const x = lane(d.y) - size * 0.26
    const y = ground - size * 0.49
    if (d.ai === 'draw') {
      ctx.save()
      ctx.translate(x, y)
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, (d.t - d.begin) / 0.7)) * 0.43
      const span = size * 0.67
      for (let i = -3; i <= 3; i++) {
        const v = (i * span) / 3
        poly(
          [
            [-span, v],
            [span, v]
          ],
          null,
          ice,
          unit
        )
        poly(
          [
            [v, -span],
            [v, span]
          ],
          null,
          ice,
          unit
        )
      }
      ctx.restore()
    }
    const block = events.find((e) => e.kind === 'block' && clock - e.at < 0.34)
    if (!block) return
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 1 - (clock - block.at) / 0.34
    const r = size * 0.56
    poly(
      [
        [0, -r],
        [r * 0.27, r],
        [-r * 0.43, r * 0.49]
      ],
      '#2ae7ff66',
      ice,
      4 * unit
    )
    poly(
      [
        [0, -r * 0.69],
        [r * 0.18, r * 0.78],
        [-r * 0.29, r * 0.39]
      ],
      null,
      'white',
      2 * unit
    )
    ctx.restore()
  }
  function orb(id, x, y, r, hot, tint) {
    const color = hot ? fire : tint || duel.teacher.color
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    if (hot) ctx.rotate(0.35)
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
        tint || duel.remaining % 2 ? '#3fffe5' : '#f744db'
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
  function subjectShot() {
    const d = duel,
      b = d.ball
    if (!b || !d.skill) return
    const hot = d.ai !== 'shot'
    const x = lane(b.x),
      y = Math.max(89 * unit, ground - b.h * size)
    const r = size * 0.145
    const dir = hot ? -1 : 1
    ctx.save()
    for (let j = 1; j < 7; j++) {
      ctx.globalAlpha = 0.6 - j * 0.085
      circle(
        x + dir * j * r * 0.36,
        y + Math.sin(j + clock * 9) * r * 0.16,
        r * (0.7 - j * 0.08),
        hot ? gold : d.teacher.color
      )
    }
    ctx.restore()
    orb(d.skill.id, x, y, r, hot)
    if (d.intercept) circle(x, y, r * 1.55, null, gold, 3 * unit)
  }
  function vine(x, length, bud) {
    ctx.save()
    ctx.translate(x, ground)
    const stem = []
    for (let i = 0; i < 14; i++) {
      const y = (-length * i) / 13
      const dx = Math.sin(i * 0.72 + clock * 4) * length * 0.09
      stem.push([dx, y])
      if (i % 3 === 1) {
        const u = length * (i % 2 ? 0.23 : -0.23)
        poly(
          [
            [dx, y],
            [dx + u, y - Math.abs(u)],
            [dx + u, y - 2],
            [dx + u / 2, y + 3]
          ],
          '#6bc944',
          '#1e5326',
          1.5 * unit
        )
      }
    }
    poly(stem, null, '#195930', 7 * unit)
    poly(stem, null, '#a5ea54', 3 * unit)
    if (bud) {
      ctx.translate(...stem[13])
      circle(0, 0, size * 0.13, '#db365c', '#ffdf88', 2 * unit)
      poly(
        [
          [-size * 0.14, 0],
          [size * 0.07, -size * 0.055],
          [size * 0.07, size * 0.055]
        ],
        ink
      )
    }
    ctx.restore()
  }
  function field() {
    const d = duel,
      id = d.teacher.id
    if (d.result) return
    ctx.save()
    if (id === 'art') {
      if (d.paint) {
        const dusk = ctx.createLinearGradient(0, 0, 0, ground)
        dusk.addColorStop(0, '#1c145de0')
        dusk.addColorStop(1, '#31034a22')
        ctx.fillStyle = dusk
        ctx.fillRect(-W, -H, W * 3, H * 3)
        for (let i = 0; i < 37; i++)
          circle(
            (i * 75.25) % w,
            (i * 37.81) % (ground * 0.8),
            unit * (1.6 + Math.cos(clock * 4 + i)),
            gold
          )
      }
      for (let i = 0; i < d.suns; i++)
        orb('sun', w * 0.5 + (i ? 1 : -1) * size * 0.25, ground - size * 1.13, 0.09 * size, false)
      for (let i = 0; i < d.paint; i++) {
        circle(w * i * 0.01, ground + 7 * unit * Math.sin(i), unit * 16, '#ff634bcc')
        circle(w * (1 - i * 0.01), ground + 7 * unit * Math.cos(i), unit * 16, '#6950fabb')
      }
    }
    if (id === 'bio') {
      for (let i = 0; i < d.vines; i++)
        vine(lane(d.x + ((d.y - d.x) * (i + 1)) / (d.vines + 1)), size * 0.43, false)
      if (d.rooted > d.t) vine(lane(d.x), size * 0.35, false)
    }
    const m = d.skill
    if (!m || !['cast', 'strike', 'repeat', 'shot'].includes(d.ai)) {
      ctx.restore()
      return
    }
    const k = m.id,
      cast = d.ai === 'cast',
      age = d.t - d.begin
    const p = Math.min(1, age / (d.stop - d.begin)),
      tx = lane(d.aim),
      ex = lane(d.y)
    if (m.flight) {
      if (k === 'seed') vine(ex - size * 0.37, size * 0.68, true)
      if (cast && k !== 'seed')
        orb(k, ex - size * 0.27, ground - size * (0.68 + p * 0.28), size * (0.06 + p * 0.08), false)
      if (k === 'magnet' && cast) {
        for (let i = 0; i < 4; i++) {
          const x = lane(d.x) + (ex - lane(d.x)) * ((i * 0.25 + age * 1.3) % 1)
          poly(
            [
              [x - 10 * unit, ground - size * 0.48],
              [x, ground - size * 0.38],
              [x - 10 * unit, ground - size * 0.28]
            ],
            null,
            ice,
            4 * unit
          )
        }
      }
      ctx.restore()
      return
    }
    const intensity = cast ? p : 1 - p
    const color = d.teacher.color
    if (cast) {
      ctx.save()
      ctx.translate(tx, ground)
      ctx.scale(1, 0.15)
      circle(0, 0, size * 0.41, '#ef2e2044', '#ff543d', 3 * unit)
      circle(0, 0, size * 0.41 * (1 - p), null, gold, 5 * unit)
      ctx.restore()
    }
    const y = ground - size * 0.48
    if (k === 'sweep') {
      const end = cast ? ex - size * (0.22 + 0.26 * p) : 0
      for (let i = 0; i < 7; i++) {
        const dy = (i - 3) * size * 0.038
        poly(
          [
            [ex, y],
            [ex - size * 0.32, y + dy],
            [end, y + dy * 0.62 + Math.sin(i + age) * 10]
          ],
          null,
          i === 2 ? '#b3322a' : ink,
          (i % 2 ? 4 : 9) * unit
        )
      }
    } else if (k === 'bass') {
      for (let i = 0; i < 5; i++) {
        const dx = cast ? size * (0.1 + i * 0.07 + p * 0.2) : w * (0.52 + p * 0.45 - i * 0.09)
        ctx.beginPath()
        ctx.arc(ex + size * 0.15, y, dx + size * 0.18, Math.PI - 0.58, Math.PI + 0.58)
        ctx.strokeStyle = i % 2 ? color : 'white'
        ctx.lineWidth = (i + 2) * unit
        ctx.stroke()
      }
    } else if (k === 'tide') {
      const line = [[0, ground + 20]]
      for (let i = 0; i <= 80; i++)
        line.push([
          (w * i) / 80,
          ground - size * intensity * (0.23 + 0.1 * Math.sin(i * 0.32 + clock * 10))
        ])
      line.push([w, ground + 20])
      poly(line, '#138effbd', '#bdfbff', 3 * unit)
    } else if (k === 'ridge' || k === 'drop') {
      for (let i = 0; i < 5; i++) {
        const dx = tx + size * (i - 2) * 0.16
        const high = size * (0.12 + 0.31 * intensity) * (k === 'drop' && cast ? 0.16 : (i + 1) * 0.24)
        poly(
          [
            [dx - size * 0.23, ground],
            [dx, ground - high],
            [dx + size * 0.14, ground]
          ],
          '#495774',
          '#c6f5ff',
          2 * unit
        )
        poly(
          [
            [dx, ground - high],
            [dx + size * 0.14, ground],
            [dx + size * 0.025, ground]
          ],
          '#93abc5'
        )
      }
    } else if (k === 'vine' || k === 'bite') vine(tx, size * (0.18 + intensity * 0.65), k === 'bite')
    else if (k === 'book')
      orb(
        k,
        tx,
        ground - size * (cast ? 0.99 + 0.14 * Math.sin(9 * p) - 0.79 * Math.pow(p, 7) : 0.22),
        size * 0.26,
        false
      )
    else if (k === 'blast' || k === 'paint') {
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4 + clock * 2,
          radius = size * (cast ? 0.16 + 0.16 * p : 0.33 + p * 0.58)
        circle(
          tx + Math.cos(a) * radius,
          y + Math.sin(a) * radius,
          size * (0.03 + (i % 4) * 0.015),
          [color, '#ff6458', ice, gold][i % 4]
        )
      }
    }
    if (!cast) burst(tx, y, age)
    ctx.restore()
  }
  function projectile() {
    if (!duel.math) return subjectShot()
    const d = duel,
      b = d.ball,
      a = d.t - d.begin
    const right = lane(d.y),
      R = size * 0.2
    if (d.ai === 'draw') {
      const x = right - size * 0.32,
        y = ground - size * 1.05
      const corners = [
        [x - R, y],
        [x + R * 0.7, y - R * 0.81],
        [x + R * 0.4, y + R * 0.67],
        [x - R, y]
      ]
      const path = [corners[0]]
      for (let i = 0; i < 3; i++) {
        const p = Math.max(0, Math.min(1, (a / 0.7) * 3 - i))
        path.push(corners[i].map((v, j) => v + (corners[i + 1][j] - v) * p))
      }
      poly(path, null, '#0b9fff', 5 * unit)
      poly(path, null, 'white', 2 * unit)
      return
    }
    if (!b) return
    let x = lane(b.x),
      y = ground - b.h * size
    if (d.ai === 'flight' && b.out) {
      const start = Math.max(R, lane(d.x) - size * 0.48)
      if (b.kind === 'return') {
        const p = Math.max(0, Math.min(1, (b.x + 6) / (d.x + 5)))
        x = start + (lane(d.x) - start) * p
      } else x = Math.max(start, x)
    }
    if (d.ai === 'set' || d.ai === 'spike') y = Math.max(y, 65 * unit + R)
    if (d.guide === 'catch') {
      x = lane(d.x) + size * 0.41
      y = ground - size * 0.57
    }
    if (d.ai === 'flight') {
      const tail = lane(d.home) - size * 0.22
      if (!b.out || d.guide) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(tail, ground - size * 0.76)
        ctx.bezierCurveTo(w * 1.08, h * 0.36, w * 0.64, -h * 0.06, x, y)
        ctx.shadowBlur = 10
        ctx.shadowColor = '#00b7ff'
        ctx.strokeStyle = '#31ceff'
        ctx.lineWidth = 3 * unit
        ctx.stroke()
        ctx.strokeStyle = '#f2ffff'
        ctx.lineWidth = unit
        ctx.stroke()
        ctx.restore()
      }
      if (d.shots >= 2 || (d.guide && wide)) {
        ctx.save()
        ctx.setLineDash([7 * unit, 6 * unit])
        const line = ground - size * 0.24
        poly(
          [
            [d.guide ? lane(d.x) + size * 0.28 : Math.max(3, lane(-6)), line],
            [right, line]
          ],
          null,
          '#c3ffff',
          2.5 * unit
        )
        ctx.restore()
        poly(
          [
            [right, line],
            [right - 13 * unit, line - 6 * unit],
            [right - 13 * unit, line + 6 * unit]
          ],
          ice
        )
      }
      if (b.target !== undefined && !b.bashed) {
        const tx = lane(b.target),
          ty = ground + 3
        poly(
          [
            [tx, ty],
            [tx + 20 * unit, ty - 7 * unit],
            [tx + 20 * unit, ty + 7 * unit]
          ],
          '#ff4217'
        )
        poly(
          [
            [tx + 10 * unit, ty],
            [right, ty]
          ],
          null,
          '#ff4217',
          4 * unit
        )
      }
      if (b.out && a < 1.7) ctx.globalAlpha = 0.62
    }
    if (d.intercept && !d.guide) {
      circle(x, y, R * 1.25, null, 'white', unit * 2)
      circle(x, y, R * 1.36, null, gold, unit * 2)
    }
    ruler(x, y, R, d.guide ? -0.16 : clock * 7, d.ai !== 'flight')
    ctx.globalAlpha = 1
  }
  function particles() {
    events = events.filter((e) => clock - e.at < 0.59)
    for (const e of events) {
      const p = (clock - e.at) / 0.59,
        x = lane(e.x)
      const y = ground - size * (e.kind === 'step' ? 0.02 : 0.61)
      const col = e.kind === 'hurt' ? '#ff5844' : e.kind === 'catch' || e.kind === 'defend' ? ice : gold
      ctx.save()
      ctx.globalAlpha = Math.min(1, (1 - p) * 2)
      if (e.n || e.kind === 'catch' || e.kind === 'step') {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4,
            dx = Math.cos(a),
            dy = Math.sin(a)
          const v = (0.18 + (i % 5) * 0.045) * size * Math.sqrt(p * 1.9)
          const u = x + v * dx,
            l = y + v * dy + size * p * p * 0.3
          poly(
            [
              [u, l],
              [u + dx * size * 0.1, l + dy * size * 0.1]
            ],
            null,
            i % 2 ? col : 'white',
            unit * (3 - 2 * p)
          )
        }
      }
      const text = e.n
        ? (e.kind === 'defend' ? '格挡 −' : '−') + e.n
        : { catch: '截住了！', block: '格挡', dodge: '闪避', extra: '一击定胜负' }[e.kind]
      if (text) label(text, x, y - size * (0.37 + p * 0.24), unit * (e.n ? 28 : 17), col, true, true)
      ctx.restore()
    }
  }
  function zone(name, x, y, bw, bh) {
    buttons.push({ name, x, y, bw, bh })
  }
  function bar(enemy) {
    const u = unit,
      b = w * 0.49,
      ht = wide ? 30 * u : 28 * u
    const end = b - 35 * u,
      start = wide ? 73 * u : 56 * u
    const pending = duel.result === 'sick' && after < finisher.hit
    const hp = enemy ? (pending ? lastPose.hp : duel.enemy) : duel.hp
    ctx.save()
    ctx.translate(enemy ? w - 6 * u : 6 * u, 29 * u)
    if (enemy) ctx.scale(-1, 1)
    ctx.transform(1, 0, -0.22, 1, 0, 0)
    ctx.fillStyle = ink
    ctx.fillRect(0, -ht / 2, b, ht)
    ctx.fillStyle = 'white'
    ctx.fillRect(start - 1, -ht * 0.26, end - start + 2, ht * 0.52)
    ctx.fillStyle = '#343444'
    ctx.fillRect(start, -ht * 0.23, end - start, ht * 0.46)
    const g = ctx.createLinearGradient(start, 0, end, 0)
    g.addColorStop(0, enemy ? '#079fc3' : '#ff6707')
    g.addColorStop(1, enemy ? duel.teacher.color : '#ffbc40')
    ctx.fillStyle = g
    ctx.fillRect(start, -ht * 0.23, ((end - start) * hp) / 100, ht * 0.46)
    ctx.restore()
    label(
      enemy ? duel.teacher.name : '体育',
      enemy ? w - start * 0.6 : start * 0.6,
      29 * u,
      (wide ? 21 : 17) * u,
      'white',
      false,
      true
    )
  }
  function chip(key, text, x, y, bw, bh, accent) {
    swipe(x, y, bw, bh, accent || '#101323ed')
    label(text, x, y, bh * 0.45, accent ? ink : 'white', false, true)
    zone(key, x, y, bw, Math.max(bh, 35 * unit))
  }
  function pad(key, text, x, y, col) {
    const u = unit,
      r = 32 * u
    const lit =
      (key === 'catch' && duel.intercept) ||
      duel.guide === key ||
      (key === 'hit' && (duel.ai === 'set' || duel.ready))
    const pressed = Array.from(hands.values()).some((p) => p.key === key)
    if (lit) circle(x, y, r + u * (5 + 2 * Math.sin(clock * 8)), null, gold, 3 * u)
    const g = ctx.createRadialGradient(x, y - r * 0.35, 0, x, y, r * 1.3)
    g.addColorStop(0, col || '#1013238c')
    g.addColorStop(1, key === 'hit' ? '#d24001' : key === 'catch' ? '#026f94' : '#141426cc')
    circle(x, y, r, pressed ? 'white' : g, '#fff7dc', 2 * u)
    circle(x, y, r - 4 * u, null, '#ffffff66', u)
    if (text) label(text, x, y, 31 * u, pressed ? ink : 'white', false, true)
    else {
      const sign = key === 'back' ? -1 : 1
      poly(
        [
          [x - sign * 5 * u, y - 12 * u],
          [x + sign * 7 * u, y],
          [x - sign * 5 * u, y + 12 * u]
        ],
        null,
        pressed ? ink : 'white',
        5 * u
      )
    }
    zone(key, x, y, r * 2.3, r * 2.3)
  }
  function powerCue() {
    const d = duel,
      u = unit,
      x = w / 2,
      y = (wide ? 80 : 116) * u
    let text = wide ? '必杀 · 长按「拳」0.8 秒' : '必杀 · 长按屏幕 0.8 秒'
    if (d.charged) text = '松手放必杀 · 赛后请假'
    else if (d.charging >= 0.25) text = wide ? '蓄力中 · 按 ‹ 取消' : '蓄力中 · 左划取消'
    swipe(x, y, 270 * u, 40 * u, gold)
    label(text, x, y, 18 * u, ink, false, true)
    if (d.hold !== null) {
      ctx.fillStyle = ink
      ctx.fillRect(x - 112 * u, y + 18 * u, 224 * u, 10 * u)
      ctx.fillStyle = d.charged ? gold : fire
      ctx.fillRect(x - 110 * u, y + 20 * u, 220 * u * Math.min(1, d.charging / 0.8), 6 * u)
    }
  }
  function hud() {
    const d = duel,
      u = unit,
      t = w / 2
    bar(false)
    bar(true)
    poly(
      [
        [t - 42 * u, 29 * u],
        [t - 19 * u, 4 * u],
        [t + 39 * u, 4 * u],
        [t + 45 * u, 22 * u],
        [t + 7 * u, 58 * u],
        [t - 15 * u, 52 * u]
      ],
      ink
    )
    label(
      d.extra ? '加赛' : String(Math.ceil(d.time)),
      t,
      26 * u,
      (d.extra ? 16 : 28) * u,
      d.time <= 5 ? gold : 'white',
      false,
      true
    )
    if (d.result === 'sick') return
    chip('pause', 'Ⅱ', 25 * u, 69 * u, 36 * u, 28 * u)
    if (W < H) chip('rotate', rot ? '竖握' : '横握开打', w - 52 * u, 69 * u, 92 * u, 29 * u)
    chip('roster', '课表', 82 * u, 69 * u, 62 * u, 28 * u)
    if (wide) {
      const y = h - 41 * u
      pad('defend', '防', w - 213 * u, y, '#49ccac')
      pad('back', '', 47 * u, y)
      pad('rush', '', 130 * u, y)
      pad('catch', '截', w - 130 * u, y, '#18b9dd')
      pad('hit', '拳', w - 47 * u, y, fire)
    }
    if (d.ready) powerCue()
    if (d.result) return
    const active = ['cast', 'shot', 'repeat', 'strike'].includes(d.ai)
    const rulerMove = d.math && !d.guide && (d.ai === 'draw' || d.ai === 'flight')
    if (!d.ready && (active || rulerMove || (!d.guide && d.t < 0.56))) {
      const text = active
        ? d.skill.name
        : rulerMove
        ? d.teacher.skills[d.ball && d.ball.target !== undefined && !d.ball.bashed ? 1 : 0].name
        : d.teacher.title + ' · ' + d.teacher.name
      const y = (wide ? 79 : 113) * u
      swipe(t, y, 190 * u, 34 * u, ink)
      label(text, t, y, 17 * u, d.teacher.color, false, true)
    }
    let hint = ''
    if (d.guide === 'catch') hint = wide ? '点「截」垫起三角尺' : '↑  上划截击'
    else if (d.defending) hint = '防御中 · 减伤 65%'
    else if (d.airborne) hint = d.move === 'leap' ? '空中出拳！' : '落地重击！'
    else if (d.ai === 'set') hint = wide ? '点「拳」扣回去！' : '轻点扣回去！'
    else if (d.intercept && d.charging < 0.25) hint = wide ? '现在截！' : '↑  上划截击'
    else if (d.ai === 'flight' && d.ball.target !== undefined && !d.ball.bashed)
      hint = wide ? '肩撞！按 ‹ 撤步' : '肩撞！左划撤步'
    else if (d.ai === 'flight' && d.ball.out) hint = '小心回旋！'
    else if (d.ai === 'slap') hint = wide ? '后撤躲尺拍' : '左划躲尺拍'
    else if (d.ready) hint = d.charged ? '' : '用必杀获胜，体育老师会请假'
    else if (d.ai === 'cast' && d.skill.id === 'ridge')
      hint = wide ? '冲刺起跳，空中按拳' : '右划起跳，轻点落地'
    else if (d.rooted > d.t) hint = '被藤蔓缠住了！'
    else if (active) hint = wide ? '按防减伤 · 冲刺贴近' : '下划防御 · 右划冲刺'
    else if (d.shots <= 2) hint = wide ? '靠近后连点出拳' : '下划防御   右划冲刺   轻点出拳'
    if (hint) {
      const big = d.guide && !wide,
        fs = (big ? 28 : wide ? 16 : 17) * u
      const y = wide ? h - 41 * u : h * 0.875
      const cx = wide ? t - 42 * u : t
      swipe(cx, y, Math.min(w * 0.86, fs * (hint.length + 2.3)), fs * 2)
      label(hint, cx, y, fs, d.intercept || d.guide || d.ai === 'set' ? gold : 'white', false, true)
    }
  }
  function overlay() {
    const d = duel,
      u = unit,
      mid = w / 2
    if (count > 0 && !paused) {
      label(String(Math.ceil(count * 2)), mid, h * 0.39, 70 * u, gold, true, true)
      return
    }
    if (!paused && !d.result) return
    if (d.result && after < resultDelay()) return
    buttons = []
    ctx.fillStyle = '#070b1db8'
    ctx.fillRect(-W, -H, 3 * Math.max(W, H), 3 * Math.max(W, H))
    if (paused) {
      const y = h / 2
      label('知识就是力量', mid, y - 134 * u, 35 * u, gold, true, true)
      const tips = wide
        ? [
            '‹ 撤步    › 冲刺    拳 近身连击',
            '按防减伤 65%，点截可反击飞行物',
            '对手体力 ≤25，长按拳 0.8 秒松手放必杀'
          ]
        : [
            '左划撤步    右划冲刺    轻点出拳',
            '下划减伤 65%，上划可截击飞行物',
            '对手体力 ≤25，长按 0.8 秒松手放必杀'
          ]
      tips.forEach((s, i) => label(s, mid, y + (-85 + i * 27) * u, 15 * u, 'white', true))
      chip('roster', '选择老师', mid, y - 18 * u, 136 * u, 30 * u)
      chip('resume', '继续战斗', mid, y + 24 * u, 214 * u, 47 * u, gold)
      chip('retry', '重新开始', mid - 76 * u, y + 82 * u, 146 * u, 40 * u)
      chip('sound', muted ? '音效  关' : '音效  开', mid + 76 * u, y + 82 * u, 146 * u, 40 * u)
      if (W < H) {
        chip(
          'rotate',
          rot ? '切回竖握' : '横握开打',
          mid - (rot ? 76 : 0) * u,
          y + 134 * u,
          146 * u,
          40 * u
        )
        if (rot) chip('flip', '翻转方向', mid + 76 * u, y + 134 * u, 146 * u, 40 * u)
      }
      return
    }
    const sick = d.result === 'sick',
      won = d.result === 'win'
    let x = mid,
      y = h / 2
    if (sick) {
      const sh = wide ? h * 0.93 : Math.min(h * 0.55, w * 1.15),
        sw = sh * 0.8
      ctx.drawImage(
        art.sick,
        wide ? w * 0.24 - sw / 2 : mid - sw / 2,
        wide ? (h - sh) / 2 : h * 0.025,
        sw,
        sh
      )
      if (wide) x = w * 0.71
      else y = h * 0.765
    }
    const reason = {
      out: '去程上划截击',
      return: '回程也能截击',
      shoulder: '看见压肩就撤步',
      slap: '躲开尺拍再冲刺'
    }
    const tip = won
      ? '操场集合！本周保住 ' + schedule.saved + ' 节体育课'
      : sick
      ? '体育老师请假，改上自习'
      : !d.time
      ? '铃响时体力落后'
      : reason[d.lastHit] || (wide ? '按防减少伤害，近身连点出拳' : '下划减少伤害，近身连点出拳')
    label(
      won ? '体育课保住了！' : sick ? '赢了，累趴了…' : d.teacher.name + '老师抢走了课',
      x,
      y - 76 * u,
      34 * u,
      gold,
      true,
      true
    )
    label(wide && tip === '去程上划截击' ? '尺到身前按截' : tip, x, y - 28 * u, 17 * u, 'white', true)
    label('反扣 ' + d.spikes + ' 次     受击 ' + d.hits + ' 次', x, y + 8 * u, 15 * u, 'white', true)
    const next = d.result !== 'loss' && choice !== 4 && choice < 8
    chip(
      next ? 'next' : 'retry',
      next ? '下一场 · ' + faculty[choice + 1].name : '再来一局',
      x,
      y + 61 * u,
      207 * u,
      44 * u,
      gold
    )
    chip('roster', '回到课表', x - 76 * u, y + 109 * u, 143 * u, 35 * u)
    chip(
      next ? 'retry' : 'teach',
      next ? '再来一局' : '练习反扣',
      x + 76 * u,
      y + 109 * u,
      143 * u,
      35 * u
    )
  }
  function resultDelay() {
    return duel.result === 'sick' ? finisher.end : 0.75
  }
  function draw() {
    buttons = []
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.translate(left, top)
    if (rot === 1) {
      ctx.translate(h, 0)
      ctx.rotate(Math.PI / 2)
    }
    if (rot === -1) {
      ctx.translate(0, w)
      ctx.rotate(-Math.PI / 2)
    }
    if (ring.active) return ring.draw({ w, h, u: unit, wide, canTurn: W < H })
    if (choosing) return roster()
    const power = duel.result === 'sick'
    const target = lane(duel.y)
    const gap = (target - lane(duel.x)) / size
    const s = power ? finisher(after, gap) : null
    ctx.save()
    if (s) {
      s.gap = gap
      const age = after - finisher.hit
      const fracture = after - finisher.mountain
      const shock = (t) => (t < 0 ? 0 : Math.max(0, 1 - t / 0.28))
      const shake = unit * (10 * shock(age) + 5 * shock(fracture))
      ctx.translate(shake * Math.sin(111 * age), shake * Math.cos(151 * age))
      // One camera around the actual contact, clamped to the arena edges.
      const z = Math.max(1, s.zoom)
      s.scale = s.zoom / z
      const pan = Math.max(0, Math.min(w * (z - 1), target * z - w * 0.59))
      ctx.translate(-pan, ground * (1 - z))
      ctx.scale(z, z)
    } else ctx.translate(kick * Math.cos(clock * 102), kick * Math.sin(clock * 89))
    const stage = background(s)
    if (s) {
      const origin = target + (w * 0.315 + size * 0.055 - target) * s.pullback
      powerStrike(s, origin, stage.peak, stage.floor)
    } else {
      if (duel.math) geometry()
      else field()
      fighter(true)
      fighter(false)
      if (duel.defending) shield()
      projectile()
      particles()
    }
    ctx.restore()
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,226,163,' + flash + ')'
      ctx.fillRect(0, 0, w, h)
    }
    if (!power || after < 0.9) {
      ctx.save()
      if (power) ctx.globalAlpha = Math.min(1, (0.9 - after) / 0.24)
      hud()
      ctx.restore()
    }
    if (power && after >= finisher.end) {
      ctx.globalAlpha = Math.min(1, (after - finisher.end) / 0.24)
    }
    overlay()
    ctx.globalAlpha = 1
  }
  function clearHands() {
    hands.clear()
    if (duel) {
      duel.release(true)
      duel.lowerGuard(true)
    }
  }
  function pause() {
    if (ring.active) return ring.pause()
    if (choosing || !duel || duel.result) return
    clearHands()
    paused = true
    count = 0
    draw()
  }
  function resume() {
    paused = false
    count = duel.guide ? 0 : 1.5
  }
  function menu(key) {
    if (key.startsWith('pick')) {
      choose(Number(key.slice(4)))
      return true
    }
    switch (key) {
      case 'arcade':
        ring.enter()
        break
      case 'fight':
        start(false)
        break
      case 'next':
        start(false, choice + 1)
        break
      case 'roster':
        choose(choice)
        break
      case 'pause':
        pause()
        break
      case 'resume':
        resume()
        break
      case 'retry':
        start(false)
        break
      case 'teach':
        start(true, 0)
        break
      case 'rotate':
        rotate(rot ? 0 : 1)
        break
      case 'flip':
        rotate(-rot)
        break
      case 'sound':
        muted = !muted
        break
      default:
        return false
    }
    draw()
    return true
  }
  function down(id, x, y) {
    if (!loaded) return
    unlock()
    const p = logical(x, y)
    const zones = ring.active ? [...buttons].reverse() : buttons
    const btn = zones.find((b) => Math.abs(b.x - p[0]) <= b.bw / 2 && Math.abs(b.y - p[1]) <= b.bh / 2)
    if (ring.active) return ring.down(id, p[0], p[1], btn)
    if (btn && menu(btn.name)) return
    if (choosing || paused || count || duel.result || (!btn && wide)) return
    const key = btn ? btn.name : 'gesture'
    if ((key === 'gesture' || key === 'hit') && Array.from(hands.values()).some((o) => o.key === key))
      return
    const hand = { key, x: p[0], y: p[1], done: false }
    hands.set(id, hand)
    if (key === 'hit') duel.press()
    else if (key === 'gesture') hand.tap = !duel.beginCharge()
    else duel.input(key)
  }
  function move(id, x, y) {
    if (ring.active) return ring.move(id, ...logical(x, y))
    const o = hands.get(id)
    if (!o || o.done || o.key !== 'gesture') return
    const p = logical(x, y),
      dx = p[0] - o.x,
      dy = p[1] - o.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return
    o.done = true
    const held = duel.charging
    duel.release(true)
    if (dy > Math.abs(dx)) {
      o.key = 'defend'
      duel.input('defend')
      return
    }
    if (held >= 0.25) return
    if (Math.abs(dx) > Math.abs(dy)) duel.input(dx < 0 ? 'back' : 'rush')
    else if (dy < 0) duel.input('catch')
  }
  function up(id, cancel) {
    if (ring.active) return ring.up(id)
    const o = hands.get(id)
    if (!o) return
    hands.delete(id)
    if (o.key === 'defend' && !Array.from(hands.values()).some((h) => h.key === 'defend'))
      duel.lowerGuard(cancel)
    if (o.done) return
    if (o.key === 'hit' || o.key === 'gesture') {
      if (duel.hold !== null) duel.release(cancel)
      else if (!cancel && o.tap) duel.input('hit')
    }
  }
  if (window.PointerEvent) {
    canvas.onpointerdown = (e) => {
      e.preventDefault()
      down(e.pointerId, e.clientX, e.clientY)
    }
    window.onpointermove = (e) => move(e.pointerId, e.clientX, e.clientY)
    window.onpointerup = (e) => {
      move(e.pointerId, e.clientX, e.clientY)
      up(e.pointerId, false)
    }
    window.onpointercancel = (e) => up(e.pointerId, true)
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
            else up(p.identifier, type === 'touchcancel')
          }
        },
        { passive: false }
      )
    }
  }
  window.onkeydown = (e) => {
    if (!loaded || e.repeat) return
    if (ring.active) {
      if (e.key.startsWith('Arrow') || ['Tab', ' '].includes(e.key)) e.preventDefault()
      unlock()
      return ring.keyboard(e.key, true)
    }
    if (choosing) {
      if (e.key === 'Enter') {
        unlock()
        start(false)
      }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 3, ArrowUp: -3 }[e.key]
      if (step) choose((choice + step + 9) % 9)
      return
    }
    if (e.key === 'Escape') {
      paused ? resume() : pause()
      return
    }
    if (duel.result && e.key === 'Enter') {
      start(false)
      return
    }
    if (paused || count || duel.result) return
    unlock()
    const key = {
      ArrowLeft: 'back',
      ArrowRight: 'rush',
      ArrowUp: 'catch',
      ArrowDown: 'defend',
      k: 'catch',
      j: 'hit',
      ' ': 'hit'
    }[e.key]
    if (key === 'hit') duel.press()
    else if (key) duel.input(key)
  }
  window.onkeyup = (e) => {
    if (ring.active) return ring.keyboard(e.key, false)
    if (!duel || choosing) return
    if (loaded && e.key === 'ArrowDown') duel.lowerGuard()
    if (loaded && (e.key === 'j' || e.key === ' ')) duel.release(false)
  }
  window.addEventListener('resize', () => {
    if (W !== innerWidth || H !== innerHeight) {
      pause()
      resize()
      windowInfo()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    last = 0
  })
  canvas.oncontextmenu = (e) => e.preventDefault()
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.08) : 0
    last = now
    if (ring.active) {
      clock += dt
      ring.tick(dt)
      draw()
      requestAnimationFrame(frame)
      return
    }
    if (choosing) {
      clock += dt
      draw()
    } else if (!paused) {
      clock += dt
      kick = Math.max(0, kick - dt * 41)
      flash = Math.max(0, flash - dt)
      if (count > 0) count = Math.max(0, count - dt)
      else if (duel.result) {
        const previous = after
        after += dt
        if (duel.result === 'sick') {
          if (previous < finisher.step && after >= finisher.step) rushSound(false)
          if (previous < finisher.hit && after >= finisher.hit) {
            sound('power')
            rushSound(true)
            vibrate(true)
          }
          if (previous < finisher.mountain && after >= finisher.mountain) rushSound(true)
        }
      } else {
        acc += dt
        while (acc >= 1 / 120) {
          duel.tick(1 / 120)
          acc -= 1 / 120
        }
      }
    }
    if (!choosing && !paused && (!duel.result || after < resultDelay() + 0.34)) draw()
    requestAnimationFrame(frame)
  }
  const ring = createRing({
    ctx,
    art,
    frame: (id, pose) => (id ? teacherFrame(id - 1, pose) : [art.pe, frames[0][pose], 420]),
    poly,
    circle,
    label,
    orb,
    ruler,
    burst,
    zone,
    sound,
    rushSound,
    vibrate,
    story: () => choose(0),
    rotate: () => rotate(rot ? 0 : 1),
    toggleSound: () => (muted = !muted)
  })
  window.addEventListener('blur', () => {
    if (ring.active) ring.pause()
  })
  resize()
  windowInfo()
  Promise.all(
    ['pe', 'math', 'school', 'tall', 'sick', 'ridge', 'stance', 'basics', ...sheets].map(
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
      choose(0)
      requestAnimationFrame(frame)
    })
    .catch(() => {
      status.textContent = '操场加载失败，请重新打开'
    })
})()
