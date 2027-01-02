'use strict'

function createRing({
  ctx: c,
  art,
  inkArt,
  frame,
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
}) {
  const { roster, stages, clamp, arrows, directions, Match, basicRange, bonusDamage, markLife } =
    Arcade
  const gold = '#ffdd39',
    cyan = '#47edff',
    red = '#ff5167',
    ink = '#080e21',
    white = '#fff',
    soft = '#b7cbea'
  const tau = Math.PI * 2
  const selected = [0, 1],
    pads = new Map(),
    held = new Map(),
    keys = []
  const modes = { cpu: '人机对战', practice: '自由练习' }
  const handNames = ['A', 'B', 'C', 'D']
  let edit = 0,
    mode = 'cpu',
    stage = 0,
    match = null,
    open = '',
    paused = false,
    showSide = 0
  let w,
    h,
    u,
    wide,
    canTurn,
    t = 0,
    sz,
    ground,
    stick,
    fx = [],
    shake = 0,
    acc = 0
  const lerp = (a, b, p) => a + (b - a) * p
  const ease = (p) => ((p = clamp(p)), p * p * (3 - 2 * p))
  function rect(x, y, b, d, color) {
    c.fillStyle = color
    c.fillRect(x, y, b, d)
  }
  function gradient(x, y, end, ...colors) {
    const g = c.createLinearGradient(x, y, x, end)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function plate(x, y, b, d, color, border, slant = 0.12) {
    const k = d * slant
    poly(
      [
        [x - b / 2 + k, y - d / 2],
        [x + b / 2, y - d / 2],
        [x + b / 2 - k, y + d / 2],
        [x - b / 2, y + d / 2],
        [x - b / 2 + k, y - d / 2]
      ],
      color,
      border,
      1.4
    )
  }
  function btn(id, text, x, y, b, d, on = false, fs = 14) {
    plate(x, y, b, d, on ? gold : '#152440ee', on ? '#fff290' : '#506185')
    label(text, x, y, fs, on ? ink : white, false, true)
    zone(id, x * u + ox, y * u + oy, b * u, d * u)
  }
  let ox, oy
  function layout() {
    ox = (w - u * (wide ? 760 : 390)) / 2
    oy = (h - u * (wide ? 400 : 660)) / 2
    c.save()
    c.translate(ox, oy)
    c.scale(u, u)
  }
  function actor(id, pose, x, y, height, face, turn = 0) {
    // The shared close-combat sheet faces right. Each row is one fighter,
    // with a planted-foot anchor shared by the knee and the extended kick.
    if (typeof pose === 'string') {
      const normal = { handReady: 0, hand: 1, legReady: 2, leg: 3 }[pose]
      const col = normal === undefined ? { knee: 0, kick: 1, brace: 2, punch: 3 }[pose] : normal
      const scale = height / 234
      c.save()
      c.translate(x, y)
      c.scale(face, 1)
      c.drawImage(
        normal === undefined ? art.stance : art.basics,
        320 * col,
        256 * id,
        320,
        256,
        -160 * scale,
        -250 * scale,
        320 * scale,
        256 * scale
      )
      c.restore()
      return
    }
    const [img, f, base] = frame(id, pose)
    const r = height / base
    c.save()
    c.translate(x, y - height * 0.5)
    c.rotate(turn)
    c.scale(face * (id ? -1 : 1), 1)
    const offset = pose === 1 ? (id ? -0.58 : -0.39) : -0.5
    c.drawImage(img, ...f, f[2] * r * offset, height * 0.5 - (f[3] - 4) * r, f[2] * r, f[3] * r)
    c.restore()
  }
  function tile(id, x, y, b, d, side, large) {
    const p = roster[id],
      col = side === 0 ? cyan : red
    const border = side < 0 ? '#546586' : col
    c.save()
    plate(
      x,
      y,
      b,
      d,
      gradient(x, y - d / 2, y + d / 2, p.color + (large ? 'a8' : '73'), ink),
      border,
      large ? 0.065 : 0.07
    )
    c.clip()
    for (let j = 0; j < 14; j++)
      poly(
        [
          [x - b + (j * b) / 6, y + d / 2],
          [x - b + (j * b) / 6 + d * 0.6, y - d / 2]
        ],
        null,
        '#fff1',
        2
      )
    actor(
      id,
      0,
      x + (large ? 0 : b * 0.045),
      y + d * (large ? 0.58 : 1.22) + Math.sin(t * 3) * Number(large),
      d * (large ? 1.04 : 1.69),
      large && side === 1 ? -1 : 1
    )
    rect(
      x - b / 2,
      y + d * 0.08,
      b,
      d * 0.42,
      gradient(0, y + d * 0.08, y + d * 0.5, '#07122a00', '#040c1bfe')
    )
    label(p.name, x, y + d * 0.34, large ? 24 : 14, white, true, true)
    c.restore()
    if (large || side >= 0) {
      plate(x - b / 2 + 22, y - d / 2 + 11, 42, 22, col)
      label(side ? 'CPU' : '1P', x - b / 2 + 22, y - d / 2 + 11, 13, ink, false, true)
    }
  }
  function lobby() {
    const mid = wide ? 380 : 195
    const x = wide ? 189 : 195
    scenery(stage, w, h, h * 0.72)
    rect(-w, -h, w * 3, h * 3, '#040c22d9')
    layout()
    const gy = wide ? 95 : 296,
      gx = wide ? 416 : 50
    const top = wide ? 141 : 139
    label('知识就是力量', x, 17, wide ? 29 : 26, gold, true, true)
    label('第一次见老师打架，居然全是知识点。', x, 44, 14, white, true)
    const menuY = wide ? 25 : 18
    if (canTurn) btn('turn', wide ? '竖握' : '横握', wide ? 697 : 332, menuY, 88, 31)
    for (let i = 0; i < 2; i++) {
      const px = x + (i ? 1 : -1) * 95
      tile(selected[i], px, top, 167, 160, i, true)
      if (edit === i) plate(px, top, 171, 164, null, gold, 0.065)
      zone('side' + i, ox + px * u, oy + top * u, 170 * u, 166 * u)
    }
    label('VS', x, top, 36, gold, true, true)
    label(
      edit ? '选对手  /  CPU' : '选角色  /  1P',
      wide ? 445 : 80,
      wide ? 28 : 242,
      15,
      edit ? red : cyan,
      true,
      true
    )
    btn('swap', '⇄  交换', wide ? 237 : 249, wide ? 253 : 242, 85, 29)
    btn('list', '出招表', wide ? 324 : 334, wide ? 253 : 242, 78, 29)
    for (let i = 0; i < 10; i++) {
      const cx = gx + (i % 5) * 72,
        cy = gy + Math.floor(i / 5) * 75
      tile(i, cx, cy, 70, 69, selected.indexOf(i), false)
      if (selected[0] === i && selected[1] === i) label('CPU', cx + 20, cy - 22, 11, red, true)
      zone('role' + i, ox + cx * u, oy + cy * u, 72 * u, 74 * u)
    }
    const sx = wide ? 421 : 58,
      sy = wide ? 260 : 460
    for (let i = 0; i < 4; i++) {
      const cx = sx + i * 91
      c.save()
      plate(cx, sy, 86, 62, ink)
      c.clip()
      c.translate(cx - 43, sy - 31)
      scenery(i, 86, 62, 47, true)
      rect(0, 27, 86, 35, gradient(0, 27, 62, '#0000', ink))
      c.restore()
      plate(cx, sy, 86, 62, null, i === stage ? gold : '#536386')
      label(stages[i], cx, sy + 17, 13, i === stage ? gold : white, true)
      if (i === stage) rect(cx - 35, sy + 31, 71, 3, gold)
      zone('stage' + i, ox + cx * u, oy + sy * u, 91 * u, 64 * u)
    }
    const my = wide ? 311 : 532
    btn('cpu', modes.cpu, x - 90, my, 172, 42, mode === 'cpu', 17)
    btn('practice', modes.practice, x + 90, my, 172, 42, mode === 'practice', 17)
    const [punch, kick] = roster[selected[0]].basics
    label(
      '1P    A  ' + punch.name + '     B  ' + kick.name,
      x,
      wide ? 350 : 565,
      16,
      white,
      true,
      true
    )
    label(
      mode === 'practice'
        ? '能量无限  ·  对手静止  ·  不限时'
        : '后拉防御  ·  双拨快移  ·  方向 + A 特殊技',
      x,
      wide ? 375 : 584,
      13,
      soft
    )
    btn(
      'go',
      mode === 'practice' ? '开 始 练 习    ▶' : '开 始 对 战    ▶',
      wide ? 560 : mid,
      wide ? 351 : 625,
      wide ? 335 : 352,
      52,
      true,
      23
    )
    c.restore()
  }
  // Four locations keep the feet on the same world plane, even on tall screens.
  function scenery(index, b, d, f, mini = false, split = 0) {
    const extra = mini ? 0 : d * 0.4
    if (index === 0 || index === 3) {
      const img = b / d > 1 ? art.school : art.tall
      const r = Math.max((b + 6) / img.width, f / img.height / (b > d ? 0.78 : 0.745))
      const dw = img.width * r,
        dh = img.height * r,
        dy = f - dh * (b > d ? 0.78 : 0.745)
      rect(-extra, -extra, b + 2 * extra, d + extra * 2, '#283653')
      c.drawImage(img, (b - dw) / 2, dy, dw, dh)
      rect(
        -extra,
        dy + dh - 1,
        b + extra * 2,
        d + extra,
        gradient(0, dy + dh - 1, d + extra, '#5e302a', '#0a1027')
      )
      if (index === 3) {
        rect(-extra, -extra, b + 2 * extra, d + extra * 2, '#0b1f52ad')
        if (!mini) {
          const pulse = clamp(1 - (t % 6) * 6)
          if (pulse) {
            c.save()
            c.globalAlpha = pulse * 0.38
            rect(0, 0, b, d, '#a6f3ff')
            c.restore()
          }
          for (let i = 0; i < 105; i++) {
            const y = ((i * 0.827 + t * 1.1) % 1) * d,
              x = ((i * 0.387 + t * 0.52) % 1) * b
            poly(
              [
                [x, y],
                [x + 7 * u, y + 19 * u]
              ],
              null,
              '#a4ddff85',
              u
            )
          }
        }
      }
      return
    }
    const snow = index === 2
    rect(
      -extra,
      -extra,
      b + 2 * extra,
      d * 2 + extra,
      gradient(
        0,
        0,
        f,
        ...(snow ? ['#2867b2', '#beeaff', '#fff4e9'] : ['#100c3f', '#622a8d', '#ff685d'])
      )
    )
    const horizon = f * 0.88
    if (snow) {
      for (let i = -1; i <= 1; i++) {
        c.save()
        c.translate(b * (0.5 + i * 0.63), horizon)
        if (i === 0 && split) {
          for (const face of [-1, 1]) {
            c.save()
            c.translate(face * split * b * 0.06, split * f * 0.12)
            c.rotate(face * split * 0.16)
            poly(
              [
                [0, 0],
                [0, -f],
                [face * b, -f],
                [face * b, 0]
              ],
              '#0000'
            )
            c.clip()
            c.drawImage(art.ridge, -b * 0.59, -f * 0.79, b * 1.18, f * 0.84)
            c.restore()
          }
        } else
          c.drawImage(art.ridge, -b * 0.59, -f * (i ? 0.55 : 0.79), b * 1.18, f * (i ? 0.6 : 0.84))
        c.restore()
      }
      if (!mini)
        for (let i = 0; i < 88; i++)
          circle(
            ((i * 0.338 + t * 0.06) % 1) * b,
            ((i * 0.781 + t * 0.17) % 1) * d,
            (1 + (i % 3)) * u,
            '#fff9'
          )
    } else {
      const r = Math.min(f * 0.29, b * 0.26)
      circle(
        b * 0.62,
        horizon - r * 1.32,
        r,
        gradient(0, horizon - r * 2.4, horizon, '#fff6bd', '#ff4487')
      )
      for (let j = 0; j < 9; j++)
        rect(b * 0.62 - r, horizon - r * (0.6 + j * 0.14), 2 * r, r * 0.024, '#7c2c7d99')
      for (let j = 0; j < 2; j++)
        for (let i = -6; i < 27; i++) {
          const x = (b * (i + 0.37 * j)) / 19,
            y = horizon - f * (0.18 + 0.15 * Math.sin(i * 91 + j * 3) + 0.11 * (1 - j))
          const bw = b * 0.056
          rect(x, y, bw, horizon - y, j ? '#0e1432' : '#392865')
          rect(x, y, bw, d * 0.005, j ? '#44dcfd' : '#fd63ac')
          if (!mini)
            for (let k = 0; k < 12; k++)
              if ((k + i) % 3 !== 0 && y + f * (k + 1) * 0.026 < horizon)
                rect(
                  x + bw * 0.13,
                  y + f * (k + 1) * 0.026,
                  bw * (k % 2 ? 0.28 : 0.62),
                  f * 0.007,
                  k % 2 ? '#ee6ab2a0' : '#5dcdebaa'
                )
        }
      rect(-extra, horizon - f * 0.12, b + extra * 2, f * 0.014, '#070f2c')
      for (let i = 0; i < 12; i++) rect((b * i) / 11, horizon - f * 0.12, b * 0.006, f * 0.13, ink)
    }
    rect(
      -extra,
      horizon,
      b + extra * 2,
      d + extra,
      gradient(0, horizon, d, snow ? '#edfaff' : '#733e91', snow ? '#6997cc' : ink)
    )
    for (let i = -9; i < 10; i++)
      poly(
        [
          [b * 0.5 + (b * i) / 12, horizon],
          [b * 0.5 + (b * i) / 3, d]
        ],
        null,
        snow ? '#ffffff69' : '#92e8ff90',
        Math.max(0.4, b * 0.0017)
      )
    for (let i = 0; i < 9; i++)
      rect(
        -extra,
        horizon + d * i * i * 0.008,
        b + extra * 2,
        d * 0.003,
        snow ? '#fff9' : '#a39eff'
      )
  }
  function panel() {
    rect(-w, -h, w * 3, h * 3, '#03081ede')
    layout()
    const x = wide ? 380 : 195,
      cy = wide ? 200 : 330
    const finished = match && match.winner !== null
    if (open === 'list') {
      const f = roster[selected[showSide]]
      btn('tab0', '1P  ' + roster[selected[0]].name, x - 86, cy - 155, 164, 37, !showSide, 17)
      btn('tab1', 'CPU  ' + roster[selected[1]].name, x + 86, cy - 155, 164, 37, !!showSide, 17)
      f.basics.forEach((skill, i) => {
        const y = cy - 113 + i * 29
        plate(x - 98, y, 134, 25, i ? '#195eab' : '#ad303c')
        label((i ? 'B  ' : 'A  ') + skill.name, x - 98, y, 15, white, false, true)
        label(skill.note, x + 70, y, 14, white)
      })
      f.moves.forEach((m, i) =>
        label(
          arrows[i] + ' A  ' + m.name,
          x + (i % 2 ? 87 : -87),
          cy - 47 + Math.floor(i / 2) * 29,
          16,
          f.color,
          true
        )
      )
      f.supers.forEach((s, i) =>
        label((i ? 'D    ◆◆' : 'C      ◆') + '    ' + s, x, cy + 13 + i * 28, 17, gold, true, true)
      )
      label('前进 · 后退遇袭格挡 · 双拨快走 / 快退', x, cy + 75, 14, soft)
      label('1P   方向键  +  J K U I', x, cy + 100, 14, white)
      label('摇杆上跳、下蹲，方向 + A 放特殊技', x, cy + 121, 14, soft)
      btn('close', '返 回', x, cy + 159, 236, 39, true, 17)
    } else {
      label(
        finished
          ? (match.winner ? 'CPU' : '1P') + '  ' + match.p[match.winner].spec.name + ' 胜利'
          : '对战暂停',
        x,
        cy - 119,
        35,
        gold,
        true,
        true
      )
      label(stages[stage] + '   /   ' + modes[mode], x, cy - 67, 15, soft)
      btn(
        finished ? 'go' : 'resume',
        finished ? '再战一局' : '继续对战',
        x,
        cy - 14,
        276,
        48,
        true,
        20
      )
      btn('list', '出招表', x - 71, cy + 42, 134, 40)
      btn('home', '重新选人', x + 71, cy + 42, 134, 40)
      btn('mute', sfx.muted ? '开启音效' : '关闭音效', x - 71, cy + 93, 134, 40)
      btn('go', '重新开始', x + 71, cy + 93, 134, 40)
      if (canTurn) btn('turn', wide ? '竖握' : '横握', x, cy + 144, 275, 38)
    }
    c.restore()
  }
  function signal(type, a, n, kind) {
    const power = type === 'smash'
    if (type === 'super') {
      sfx.play(match.cinema.tier === 1 ? 'super' : 'charge', a.x, a.spec.icon)
      fx = []
      return
    }
    if (type === 'swing') {
      const m = a.action
      sfx.play(!m.basic ? 'cast' : m.kind === 'kick' ? 'leg' : 'swing', a.x, a.spec.icon)
      return
    }
    if (type === 'heal') fx.push({ a, n, heal: true, age: 0 })
    if (type !== 'hit' && type !== 'block' && !power) {
      sfx.play(type, a.x)
      return
    }
    const guard = type === 'block'
    shake = guard ? 2 : power ? 12 : 5
    const source = match.p[1 - a.side]
    const m = source.action
    const basic = m && m.basic && kind === m.kind
    if (!match.cinema)
      fx.push({
        a,
        n,
        guard,
        kind,
        age: 0,
        scale: basic ? 0.235 : 0.43,
        height: basic ? strikeHeight(m) : 0.58
      })
    // Use the actual contact event. A projectile can land after its owner
    // has already started another move, and a block overrides every accent.
    const film = match.cinema
    let cue = 'special'
    if (guard) cue = 'block'
    else if (power) cue = film.tier === 1 ? 'finish' : 'smash'
    else if (film || (basic && m.count > 1 && m.fired < m.count && !m.extra)) cue = 'flurry'
    else if (basic) cue = kind === 'punch' ? 'hit' : 'kick'
    const beat = film
      ? film.index
      : basic && m.count > 1
      ? m.fired
      : kind === 'punch'
      ? source.chain
      : 1
    sfx.play(cue, a.x, source.spec.icon, beat)
    if (power || (!guard && !match.cinema)) vibrate(power)
  }
  function gem(a, x, y, r) {
    const icon = a.spec.icon
    if (icon === 'ball') {
      c.save()
      c.translate(x, y)
      c.rotate(t * 9)
      circle(0, 0, r, '#ffe161', ink, r * 0.09)
      for (let j = 0; j < 3; j++) {
        c.rotate(tau / 3)
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(0.45 * r, 0, r * 0.7, r * 0.7)
        c.strokeStyle = '#1b4481'
        c.lineWidth = r * 0.25
        c.stroke()
      }
      c.restore()
    } else if (icon === 'ruler') ruler(x, y, r, t * 8)
    else {
      c.save()
      c.translate(x, y)
      c.scale(-a.face, 1)
      orb(icon, 0, 0, r, a.spec.color)
      c.restore()
    }
  }
  function stanceGap() {
    return sz * (wide ? 0.57 : 0.76)
  }
  // Interpolate projectiles in the same coordinates as their owners.
  function point(v, left = match.p[0].x, right = match.p[1].x) {
    const room = w - sz * 0.89,
      gap = right - left
    // Leave room for both stances and a visible miss on a narrow screen.
    const reach = stanceGap()
    const distance = reach + ((room - reach) * gap) / 100
    const mid = (left + right) / 2
    const center = w / 2 + ((mid - 50) * (room - reach)) / 100
    const offset = v - mid
    return (
      center +
      clamp(offset / gap, -0.5, 0.5) * distance +
      (Math.sign(offset) * Math.max(0, Math.abs(offset) - gap * 0.5) * room) / 100
    )
  }
  function ring(x, y, r, color, l, squash = 1, spin = 0) {
    c.save()
    c.translate(x, y)
    c.rotate(spin)
    c.scale(1, squash)
    circle(0, 0, r, null, color, l)
    c.restore()
  }
  function bolt(x, y, tx, ty, color, r) {
    const points = [[x, y]]
    for (let i = 1; i < 11; i++) {
      const bend = Math.sin(i * 47 + Math.floor(t * 24)) * r
      points.push([lerp(x, tx, i / 11) + bend, lerp(y, ty, i / 11) + bend])
    }
    points.push([tx, ty])
    poly(points, null, color, r * 0.55)
    poly(points, null, white, r * 0.17)
  }
  function shadow(x) {
    c.save()
    c.translate(x, ground)
    c.scale(1, 0.1)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, sz * 0.56)
    g.addColorStop(0, '#100720cf')
    g.addColorStop(1, '#120a2400')
    circle(0, 0, sz * 0.56, g)
    c.restore()
  }
  function body(a, x, lift, pose, turn = 0, ghost = false) {
    const y = ground - lift * sz
    if (!ghost) shadow(x)
    c.save()
    if (a.side && selected[0] === selected[1]) c.filter = 'hue-rotate(155deg)'
    if (ghost) {
      c.globalAlpha *= 0.25
      c.shadowBlur = 9 * u
      c.shadowColor = a.spec.color
    }
    if (pose === 'step') {
      const unitWidth = (w - sz * 0.89 - stanceGap()) / 100
      Footwork.draw(c, a, frame, x, y, sz, unitWidth)
    } else actor(a.spec.id, pose, x, y, sz * (a.crouch ? 0.79 : 1), a.face, turn)
    c.restore()
  }
  function special(a, x, y) {
    const m = a.action,
      k = m.kind,
      col = a.spec.color
    const p = clamp(m.elapsed / m.wind),
      q = clamp((m.elapsed - m.wind) / (m.duration - m.wind)),
      dir = a.face
    if (k === 'trap' || k === 'root') {
      const target = point(m.target)
      ring(target, ground, sz * (0.52 - 0.22 * p), col, 3 * u, 0.23)
      if (q > 0) {
        const len = Math.sin(q * Math.PI) * sz * 1.2
        for (let i = -2; i <= 2; i++) {
          const px = target + i * sz * 0.12
          poly(
            [
              [px - sz * 0.11, ground],
              [px + i * sz * 0.12, ground - len * (1 - 0.18 * Math.abs(i))],
              [px + sz * 0.07, ground]
            ],
            col + 'cd',
            white,
            u
          )
        }
        gem(a, target, ground - len, sz * 0.14)
      }
    } else if (k === 'beam' || k === 'pull' || k === 'wave') {
      const tx = point(clamp(a.x + dir * m.range, 0, 100))
      const sy = k === 'wave' ? ground - sz * 0.1 : y
      if (q > 0) {
        c.save()
        c.globalAlpha = 1 - q
        const r = sz * (k === 'wave' ? 0.25 : 0.13) * (1 - q)
        poly(
          [
            [x, sy - r],
            [tx, sy - r * 0.75],
            [tx, sy + r * 0.75],
            [x, sy + r]
          ],
          col + '99'
        )
        bolt(x, sy, tx, sy, col, sz * 0.09)
        gem(a, lerp(x, tx, k === 'pull' ? 1 - q : q), sy, sz * 0.19)
        c.restore()
      }
    } else if (['dash', 'dive', 'rush', 'rise'].includes(k)) {
      const sweep = m.elapsed / m.duration
      c.save()
      c.translate(x, y)
      c.scale(dir, 1)
      c.globalAlpha = Math.sin(sweep * Math.PI)
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.arc(0, 0, sz * (0.39 + i * 0.045), -2 + sweep * 1.9, -0.6 + sweep * 2.1)
        c.strokeStyle = i === 1 ? white : col
        c.lineWidth = (i === 1 ? 4 : 2) * u
        c.stroke()
      }
      c.restore()
    }
    if (p < 1) gem(a, x + dir * sz * 0.3, y, sz * (0.04 + 0.11 * p))
  }
  // Keep the contact flash and the weapon trail on the same line.
  function strikeHeight(m) {
    if (m.low) return m.bind ? 0.26 : 0.14
    if (m.detonate && m.fired === 2) return 0.36
    if (m.kind === 'punch') return 0.73
    return m.high && !m.leap ? 0.8 : m.leap ? 0.34 : 0.62
  }
  // Draw in local, right-facing coordinates. Multi-hit normals retrace the
  // attack path at each contact, with the fighter's own prop as the origin.
  function trace(a, m, x, y, hit, tip) {
    const id = a.spec.id,
      col = a.spec.color,
      kick = m.kind === 'kick'
    const p = clamp((hit + 0.06) / 0.27)
    if (p === 0 || p === 1) return
    c.save()
    c.translate(x, y)
    c.scale(a.face, 1)
    c.globalAlpha = Math.min(1, 4 * p) * (1 - p * p)
    const d = sz,
      r = d * (0.16 + p * 0.28),
      start = d * 0.1,
      end = (tip - x) * a.face,
      dx = lerp(start, end, ease(1 + hit / 0.06))
    const colors = ['#ff3d79', '#ffcd30', '#42dcff']
    if (id === 0) {
      // Wind curls along the jumping shoe or rises with the uppercut.
      c.translate(dx - 0.12 * d, 0)
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.arc(-d * 0.2, d * 0.18, d * (0.24 + j * 0.044), -0.85 - p * 2, 0.9 - p * 2)
        c.strokeStyle = j === 1 ? white : col
        c.lineWidth = (j === 1 ? 2 : 4) * u
        c.stroke()
      }
      if (kick)
        for (let i = 0; i < 5; i++)
          rect(-d * 0.69, (i - 2) * d * 0.05, d * (0.54 - 0.07 * (i % 3)), 1.5 * u, col)
    } else if (id === 1) {
      const height = d * 0.13
      poly(
        [
          [start, height],
          [dx, height],
          [dx, -height],
          [start, height]
        ],
        col + '48',
        cyan,
        2 * u
      )
      for (let j = 0; j <= 9; j++) {
        const px = lerp(start, dx, j / 9)
        rect(px, height - (j % 3 ? 6 : 13) * u, u, (j % 3 ? 6 : 13) * u, white)
      }
      ring(dx, 0, r * 0.5, white, 1.5 * u)
      rect(dx - r * 0.72, 0, 1.44 * r, u, cyan)
      rect(dx, -r * 0.72, u, 1.44 * r, cyan)
    } else if (id === 2) {
      c.translate(start, 0)
      // The painted tip, rather than the droplets, is the damaging edge.
      const length = dx - start
      const bend = m.fired === 2 ? 0.35 : kick ? 0.1 : -0.08
      c.beginPath()
      c.moveTo(0, d * bend)
      c.quadraticCurveTo(length * 0.38, d * bend * 0.5 - r * 0.5, length, 0)
      c.quadraticCurveTo(length * 0.45, d * bend * 0.5 - r * 0.09, 0, d * bend)
      c.fillStyle = '#080b14'
      c.fill()
      c.strokeStyle = '#f6e6ce'
      c.lineWidth = u
      c.stroke()
      for (let i = 0; i < 13; i++)
        circle(
          length - (1 + Math.sin(i * 24)) * r * 0.5,
          Math.cos(i * 8) * r * 0.55,
          d * (0.009 + 0.007 * (i % 4)),
          i % 4 ? ink : red
        )
    } else if (id === 3) {
      const n = kick ? Math.max(1, m.stacks) : 1
      for (let j = 0; j < n; j++) {
        const color = kick ? (m.stacks ? colors[j] : col) : colors[(a.chain - 1) % 3]
        const offset = (j - (n - 1) * 0.5) * d * 0.082
        c.beginPath()
        c.moveTo(start, offset + d * 0.18)
        c.quadraticCurveTo(dx * 0.48, offset + d * 0.18, dx, offset - d * 0.1)
        c.strokeStyle = color
        c.lineWidth = d * 0.07
        c.stroke()
        for (let i = 0; i < 6; i++)
          circle(
            dx - (1 + Math.sin(i * 7 + j)) * r * 0.38,
            offset + Math.cos(i * 12 + j) * r * 0.6,
            d * (0.012 + i * 0.004),
            color
          )
      }
    } else if (id === 4) {
      for (let j = 0; j < 2; j++) {
        const path = []
        for (let i = 0; i < 22; i++) {
          const v = i / 21
          const px = dx * v,
            py = Math.sin(v * 9 + j * 3.14 + p * 5) * d * 0.07
          path.push([px, py])
          if (i % 6 === 3)
            poly(
              [
                [px, py],
                [px - d * 0.05, py - d * 0.11],
                [px + d * 0.035, py - d * 0.05]
              ],
              col,
              '#24551d',
              u
            )
        }
        poly(path, null, j ? '#408134' : col, 3 * u)
      }
      if (!kick)
        for (let j = 0; j < 4; j++)
          circle(dx * (1 - p), d * 0.08 * Math.sin(5 * j + 8 * p), 3 * u, '#d8ff53')
    } else if (id === 5) {
      if (kick)
        poly(
          [
            [start, d * 0.09],
            [dx, d * 0.09]
          ],
          null,
          gold,
          3 * u
        )
      for (let j = 0; j < 7; j++) {
        const v = (j + 1) / 7
        const h = d * (0.06 + 0.08 * (j % 3)) * clamp(4 * p - v)
        const px = dx * v
        poly(
          [
            [px - d * 0.07, d * 0.08],
            [px + h * 0.27, -h],
            [px + d * 0.08, d * 0.08]
          ],
          '#324569',
          '#dbf5ff',
          1.4 * u
        )
        poly(
          [
            [px - d * 0.07, d * 0.08],
            [px + h * 0.27, -h],
            [px - h * 0.08, 0]
          ],
          '#91abcb'
        )
      }
    } else if (id === 6) {
      const color = kick ? '#ff582f' : cyan
      for (let i = 0; i < 3; i++) {
        const v = (p + i / 3) % 1
        ring(dx * (kick ? v : 1 - v), 0, d * (0.095 + v * 0.16), color, 2 * u, 0.42, Math.PI / 2)
      }
      bolt(start, 0, dx, 0, color, d * 0.061)
    } else if (id === 7) {
      for (let j = 0; j < 10; j++) {
        const v = (p * 1.4 + j * 0.34) % 1
        const rr = d * (0.016 + 0.012 * (j % 4))
        circle(
          dx * v,
          Math.cos(j * 7) * d * 0.14 - v * d * 0.07,
          rr,
          j % 2 ? '#ea38feab' : '#38fcebab',
          white,
          u
        )
      }
    } else if (id === 8) {
      for (let j = 0; j < 3; j++) {
        const px = lerp(start, dx, (p + j * 0.3) % 1)
        ring(px, 0, r * (0.33 + j * 0.21), j === 1 ? white : col, 2 * u, 0.32, Math.PI / 2)
      }
      c.translate(dx * 0.65, -r * 0.91)
      c.scale(a.face, 1)
      label(m.fired % 2 ? '♫' : '♪', 0, 0, d * 0.21, white, true, true)
    } else {
      // A, B, C with each punch. Stamp a full stop before bouncing back.
      c.translate(dx * 0.68, -r * 0.56)
      c.scale(a.face, 1)
      c.rotate((1 - p) * -0.22)
      if (kick) {
        ring(0, 0, r * 0.57, gold, 3 * u)
        circle(0, 0, r * 0.27, white, ink, 2 * u)
      } else {
        label('ABC'[a.chain - 1], 0, 0, d * (0.17 + 0.12 * p), gold, true, true)
      }
    }
    c.restore()
  }
  function basicAttack(a, x) {
    const m = a.action,
      kick = m.kind === 'kick'
    const i = m.detonate
      ? 0
      : clamp(Math.floor((m.elapsed - m.wind + 0.04) / m.interval), 0, m.count - 1)
    const hit = m.elapsed - m.wind - i * m.interval
    const thrust = ease(m.elapsed / m.wind) * (1 - ease((hit - 0.04) / (m.recovery - 0.04)))
    // Project the same reach used by basicHit into this camera. Body and
    // weapon share that distance instead of adding two independent lunges.
    const opponent = match.p[1 - a.side]
    const resolved = m.fired > i
    const target = resolved ? m.contactX : opponent.x
    const gap = Math.abs(target - a.x)
    const within = resolved ? m.inRange : gap <= m.range
    const limit = a.x + a.face * Math.min(gap, m.range)
    const front = (point(limit) - x) * a.face
    const inset = within ? 0.14 : m.low ? 0.44 : 0.32
    const reach = Math.max(sz * 0.4, front - sz * inset)
    const lunge = clamp(reach / sz - (kick ? 0.6 : 0.56), 0, m.low ? 0.26 : kick ? 0.47 : 0.42)
    const px = x + a.face * sz * lunge * thrust
    const tip = x + a.face * reach
    const air = m.leap ? 0.225 * Math.sin(Math.PI * clamp(m.elapsed / m.duration)) : 0
    const lift = a.jump + air
    const winding = hit < -0.033
    const relax = hit > (kick ? 0.113 : 0.09)
    let pose
    if (kick) pose = winding ? 'legReady' : relax ? 'knee' : 'leg'
    else pose = winding ? 'handReady' : relax ? 'brace' : a.chain === 2 ? 'punch' : 'hand'
    if (m.launcher && a.chain < 3) pose = winding || relax ? 'brace' : 'punch'
    if (m.elapsed > m.duration - 0.04) pose = 0
    // The extra chemical hit belongs to the marked ground, not a second kick.
    if (m.detonate && m.fired && m.elapsed > m.wind + 0.13) pose = 0
    body(a, px, lift, pose)
    return { a, m, px, lift, pose, hit, tip }
  }
  function basicEffects({ a, m, px, lift, pose, hit, tip }) {
    trace(a, m, px, ground - sz * (strikeHeight(m) + lift), hit, tip)
    if (m.launcher && a.chain === 3 && pose === 'hand')
      gem(a, px + a.face * sz * 0.48, ground - sz * (0.99 + lift), sz * 0.095)
    if (m.detonate && m.count === 2) {
      const v = clamp((m.elapsed - m.wind) / m.interval)
      const cx = point(m.origin)
      if (v < 1) {
        ring(cx, ground, sz * (0.5 - 0.3 * v), '#ff4d7b', 3 * u, 0.27)
        circle(cx, ground - sz * 0.14, sz * (0.085 + 0.075 * v), '#ff499044', white, 2 * u)
      } else {
        const q = clamp((hit - m.interval) / 0.24)
        c.save()
        c.globalAlpha = 1 - q
        for (let j = 0; j < 10; j++) {
          const r = sz * (0.29 + 0.35 * q)
          circle(
            cx + Math.cos(j * 9) * r * 0.56,
            ground - sz * 0.34 + Math.sin(j * 9) * r,
            r * 0.31,
            j % 2 ? '#ffea5e' : '#fe5086',
            white,
            1.5 * u
          )
        }
        c.restore()
      }
    }
  }
  function regular(a) {
    const m = a.action,
      x = point(a.x),
      col = a.spec.color
    const lift = a.jump
    const y = ground - sz * (lift + 0.52)
    const pose =
      a.hit && !a.guard
        ? 4
        : a.guard
        ? 'brace'
        : m
        ? m.fired
          ? 1
          : 7
        : a.jump
        ? 3
        : a.stepWeight && !a.stun
        ? 'step'
        : 0
    if (match.winner === 1 - a.side) {
      const p = ease(match.roundOver / 0.42)
      body(a, x, -p * 0.36, 4, -a.face * 1.44 * p)
      return
    }
    if (m && m.basic) return basicAttack(a, x)
    if (pose === 'step' && a.dash && a.walk) {
      for (let i = 1; i <= 2; i++)
        body(a, x - a.walk * sz * i * 0.115, lift, pose, 0, true)
      for (let i = 0; i < 7; i++) {
        const dust = (2 + a.stride * a.walk * a.face * 2 + i * 0.39) % 1
        const dx = x - a.walk * sz * (0.17 + dust * 0.51)
        const dy = ground - sz * (0.015 + (i % 4) * 0.031 * dust)
        poly(
          [
            [dx, dy],
            [dx - a.walk * sz * 0.17, dy + u]
          ],
          null,
          i % 2 ? '#ffffffa0' : '#ffc461ad',
          2 * u
        )
      }
    }
    if (m && ['rush', 'dash', 'dive', 'rise'].includes(m.kind))
      for (let j = 3; j > 0; j--)
        body(a, lerp(x, point(m.from), j * 0.15), lift * 0.87, pose, 0, true)
    const reach = m ? Math.sin(Math.PI * clamp(m.elapsed / m.duration)) : 0
    body(
      a,
      x + a.face * sz * 0.065 * reach,
      lift + (pose === 0 ? 0.009 * Math.sin(t * 5 + a.side) : 0),
      pose,
      a.face * (a.hit && !a.guard ? -0.21 : reach * 0.12)
    )
    if (m) special(a, x, y)
    if (a.guard) {
      c.save()
      c.translate(x + a.face * sz * 0.26, y)
      c.scale(0.54, 1)
      circle(0, 0, sz * 0.47, '#20cfff4d', cyan, 4 * u)
      circle(0, 0, sz * 0.43, null, white, 1.5 * u)
      c.restore()
    }
    if (a.root) {
      const plant = match.p[1 - a.side].spec.icon === 'seed'
      for (let i = 0; i < 3; i++) {
        const y = ground - i * sz * 0.09
        ring(x, y, sz * 0.34, plant ? '#79f845' : gold, 3 * u, 0.19)
        if (plant) {
          const dir = i % 2 ? 1 : -1
          poly(
            [
              [x + dir * sz * 0.24, y],
              [x + dir * sz * 0.39, y - sz * 0.12],
              [x + dir * sz * 0.36, y]
            ],
            '#a6f157',
            '#1e692c',
            u
          )
        }
      }
    }
    const text = a.guard ? '防御  65%' : m && m.index >= 0 ? m.name : ''
    if (text)
      label(text, x, Math.max(99 * u, y - sz * 0.64), 14 * u, a.guard ? cyan : col, true, true)
  }
  function effects() {
    for (const e of fx) {
      if (e.heal) {
        label(
          '+' + e.n,
          point(e.a.x) - e.a.face * sz * 0.24,
          ground - sz * (e.a.jump + 0.9 + e.age),
          19 * u,
          '#8eff80',
          true,
          true
        )
        continue
      }
      const x = point(e.a.x) + e.a.face * sz * 0.14,
        y = ground - sz * (e.height + e.a.jump)
      c.save()
      c.translate(x, y)
      c.scale(e.scale, e.scale)
      burst(0, 0, e.age)
      c.restore()
      label(
        (e.guard ? '挡 ' : '') + '−' + e.n,
        x,
        y - sz * (0.32 + e.age * 1.35),
        18 * u,
        e.guard ? cyan : gold,
        true,
        true
      )
    }
  }
  function crest(a, x, y, r, phase) {
    const col = a.spec.color,
      id = a.spec.id
    c.save()
    c.translate(x, y)
    c.rotate(phase)
    for (let i = 0; i < 2; i++) ring(0, 0, r * (1 + i * 0.08), i ? col : white, (i ? 3 : 1) * u)
    for (let i = 0; i < 48; i++) {
      c.rotate(tau / 48)
      rect(r * 0.92, -u, r * (i % 4 ? 0.04 : 0.22), u * 2, col)
    }
    const n = [5, 3, 7, 8, 6, 5, 3, 6, 8, 4][id]
    for (let i = 0; i < n; i++) {
      c.rotate(tau / n)
      poly(
        [
          [r, 0],
          [-r * 0.52, -r * 0.25],
          [-r * 0.52, r * 0.25],
          [r, 0]
        ],
        null,
        col + 'bf',
        u * 1.3
      )
      gem(a, r, 0, r * 0.145)
    }
    c.restore()
  }
  function ultimate(a, x, y, tx, ty, r, p) {
    const id = a.spec.id,
      col = a.spec.color
    c.save()
    c.translate(x, y)
    const spin = p * tau
    if (id === 1) {
      for (let i = -5; i <= 5; i++) {
        const x = i * r * 0.6
        rect(x, -h, 1, 2 * h, '#94f9ff53')
        rect(-w, x, 2 * w, 1, '#94f9ff53')
      }
      for (let j = 0; j < 3; j++) {
        c.rotate(tau / 3)
        ruler(0, -r * 0.86, r * 0.98, spin)
      }
    } else if (id === 3) {
      for (const k of [-1, 1])
        gem(a, k * r * Math.cos(spin), k * 0.6 * r * Math.sin(spin), r * 0.85)
    } else if (id === 4) {
      c.translate(0, ground - y)
      for (let i = -3; i <= 3; i++) {
        const h = sz * p * (1.35 - 0.14 * Math.abs(i))
        const dx = i * sz * 0.16
        c.beginPath()
        c.moveTo(dx, 0)
        c.bezierCurveTo(dx * 2, -h * 0.4, -dx, -h * 0.64, dx, -h)
        c.lineWidth = r * 0.2
        c.strokeStyle = '#1c7c39'
        c.stroke()
        c.lineWidth = r * 0.07
        c.strokeStyle = col
        c.stroke()
        gem(a, dx, -h, r * 0.4)
      }
    } else if (id === 5 || id === 7) {
      for (let i = 0; i < 8; i++) {
        const q = (i * 0.19 + 1.8 * p) % 1
        const dx = Math.sin(i * 12) * r * 2,
          dy = -h * (1 - q)
        poly(
          [
            [dx - r * 0.21, dy],
            [dx, dy - sz],
            [dx + r * 0.21, dy]
          ],
          i % 2 ? col + 'aa' : '#ff704799'
        )
        gem(a, dx, dy, r * 0.4)
      }
      gem(a, 0, 0, r)
    } else if (id === 6) {
      for (let i = 0; i < 6; i++)
        ring(0, 0, r * (0.9 + 0.2 * i), i % 2 ? col : white, 2 * u, 0.36, spin + i * 0.13)
      circle(0, 0, r, ink, col, 5 * u)
      for (let i = 0; i < 5; i++) {
        c.rotate(tau / 5)
        bolt(0, 0, 0, -sz * (0.6 + 0.6 * Math.sin(t * 17 + i)), col, r * 0.18)
      }
    } else if (id === 8) {
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8)
        const length = r * (1 + 0.52 * Math.cos(i * 5 + t * 17))
        rect(-r * 0.11, 0, r * 0.22, length, col)
        gem(a, 0, length, r * 0.32)
      }
      gem(a, 0, 0, r * 0.92)
    } else if (id === 9) {
      c.rotate((1 - p) * 0.86)
      orb('book', 0, 0, r * 1.3, col)
      for (let j = 0; j < 6; j++)
        label(
          'ABCXYZ'[j],
          Math.cos(j + spin) * r * 1.74,
          Math.sin(j + spin) * r * 1.43,
          r * 0.4,
          col,
          true,
          true
        )
    } else {
      for (let i = 0; i < 7; i++)
        gem(a, Math.cos(i + spin) * r * 1.47, Math.sin(i + spin) * r * 0.78, r * 0.24)
      gem(a, 0, 0, r)
    }
    c.restore()
    if (p > 0.41) bolt(x, y, tx, ty, col, sz * 0.15)
  }
  // Subject-specific paths inside the two cinematics. The impact point stays in stage space.
  function signature(a, x, y, q, r, big) {
    const id = a.spec.id,
      col = a.spec.color
    c.save()
    c.translate(x, y)
    c.scale(a.face, 1)
    c.globalAlpha = clamp((1 - q) * 1.9)
    for (let i = 0; i < 6; i++) {
      const angle = (i * tau) / 6 + t * 1.1
      const dx = Math.cos(angle) * r,
        dy = Math.sin(angle) * r
      if (id === 0 || id === 8) {
        ring(
          0,
          0,
          r * (0.2 + ((q + i / 6) % 1)),
          i % 2 ? col : white,
          (big ? 4 : 2) * u,
          id === 8 ? 0.6 : 1,
          i * 0.6
        )
      } else if (id === 1) {
        c.rotate(tau / 6)
        poly(
          [
            [0, -r],
            [r * 0.86, r * 0.5],
            [-r * 0.86, r * 0.5],
            [0, -r]
          ],
          null,
          i % 2 ? white : col,
          2 * u
        )
        c.rotate(q * 0.5)
      } else if (id === 3) {
        c.rotate(1.047)
        const color = ['#ff2a83', gold, cyan][i % 3]
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(r * 0.85, r * 0.6, r, 0)
        c.quadraticCurveTo(r * 0.88, r * 0.85, 0, 0)
        c.fillStyle = color
        c.fill()
        c.strokeStyle = white
        c.stroke()
        circle(r * 0.78, -r * 0.08, r * 0.04, color)
      } else if (id === 4) {
        c.beginPath()
        c.moveTo(dx, r)
        c.bezierCurveTo(dx * 2, 0, -dx, 0.3 * r, dx, dy)
        c.strokeStyle = col
        c.lineWidth = 6 * u
        c.stroke()
        poly(
          [
            [dx, dy],
            [dx + r * 0.13, dy - r * 0.14],
            [dx + r * 0.1, dy]
          ],
          '#fff889'
        )
      } else if (id === 5) {
        gem(a, dx, dy, r * (0.09 + i * 0.02))
      } else if (id === 6) bolt(0, 0, dx, dy, col, r * 0.12)
      else if (id === 7) ring(0, 0, r, i % 2 ? cyan : col, 2 * u, 0.27, angle)
      else label('ABCXYZ'[i], dx, dy, r * 0.3, col, true, true)
    }
    c.restore()
  }
  function cinematic(s) {
    const { a, b, index, tier, beats, blocked } = s,
      age = s.time,
      col = a.spec.color,
      face = a.face
    const big = tier === 2,
      end = beats[beats.length - 1],
      since = age - end
    const q = index ? age - beats[index - 1] : 99
    const finish = since >= 0,
      launch = ease((since - 0.12) / 0.57),
      settle = ease((since - 0.58) / 0.31)
    const x0 = point(s.ax),
      target = point(s.bx)
    const start = big ? 0.94 : 0.26
    const brush = a.spec.icon === 'swallow'
    const verseBelow = brush && big && (wide || ground < sz * 2.14 + 58 * u)
    const close = target - face * sz * (brush ? 0.86 : 0.61)
    const step = ease((age - start) / (end - start - (big ? 0 : 1.12)))
    const reach = finish ? 0 : Math.sin(q * 23) * 0.055 * sz
    const orig = lerp(x0, close, step) + face * (index ? reach : 0)
    const landing = clamp(s.bx + (blocked ? 0 : face * 26), 0, 100)
    const recovery = clamp(s.bx - face * 14, 0, 100)
    const pair = face === 1 ? [recovery, landing] : [landing, recovery]
    const bound = point(landing, ...pair)
    const bx = lerp(target, bound, launch)
    const ax = lerp(orig, point(recovery, ...pair), settle)
    const wind = clamp(age / (big && brush ? beats[0] : big ? 0.87 : 0.5))
    // Let the defender settle before the next ink strike, even on short beats.
    const recoil = big && brush && index && !finish ? beats[index] - beats[index - 1] : 0.2
    const lift =
      big && !brush
        ? (wide ? 0.32 : 0.64) * Math.sin(Math.PI * clamp((age - 0.29) / 1.29))
        : 0.07 * Math.sin(step * Math.PI)
    const by = blocked
      ? 0
      : finish
      ? (wide ? 0.38 : 0.64) * Math.sin(launch * Math.PI)
      : index
      ? (big ? 0.12 : 0.05) * (recoil / 0.2) * Math.sin(clamp(q / recoil) * Math.PI)
      : s.bj * (1 - wind)
    const ay = lift + s.aj * (1 - wind)
    const tx = target - face * sz * 0.14,
      ty = ground - sz * 0.56
    const cx = lerp(x0, tx, ease((age - 0.16) / 0.42))
    const zoom = brush
      ? 1
      : 1 +
        (big ? (wide ? 0.055 : 0.18) : 0.18) * ease(age / 0.29) * (1 - ease((since - 0.12) / 0.45))
    function fighters() {
      if (!brush && !finish && step > 0) {
        for (let j = 5; j > 0; j--) {
          const drift = face * j * sz * (big ? 0.11 : 0.08)
          body(a, ax - drift, ay + (big ? j * 0.055 : 0), j % 2 ? 1 : 3, face * 0.14, true)
        }
      }
      const pose = finish ? (since < 0.5 ? 1 : 0) : index ? (q < 0.093 ? 1 : 7) : step > 0 ? 3 : 7
      body(
        b,
        bx,
        by,
        blocked ? 'brace' : index ? 4 : 0,
        blocked ? 0 : face * (finish ? 1.57 * Math.sin(launch * Math.PI) : index ? 0.16 : 0)
      )
      if (brush) {
        const overhead = !finish && (big || !index || q > 0.09)
        const stroke = !index ? 0 : Math.sin(index * 2.6) * 0.18
        body(a, ax, ay, overhead ? 2 : pose, face * (overhead ? -0.07 : finish ? 0 : stroke))
        return
      }
      body(a, ax, ay, pose, face * (pose === 1 ? 0.15 : pose === 7 ? -0.13 : 0))
    }
    if (brush) {
      inkArt(s, { w, h, ground, sz, wide, tx, ty, since, u, verseBelow }, fighters)
    } else {
      const dark = clamp(age * 8) * clamp((2.33 - age) * 2.5)
      const radius = Math.max(w, h)
      c.save()
      c.translate(-clamp(cx * zoom - w * 0.5, 0, w * (zoom - 1)), ground * (1 - zoom))
      c.scale(zoom, zoom)
      c.save()
      c.globalAlpha = dark
      rect(
        -w,
        -h,
        w * 3,
        h * 3,
        gradient(0, 0, ground, '#020219ed', big ? '#101135db' : '#1b0929d9', '#100e22ae')
      )
      const glow = c.createRadialGradient(cx, ty, 0, cx, ty, sz * 1.6)
      glow.addColorStop(0, col + 'aa')
      glow.addColorStop(1, col + '00')
      rect(0, 0, w, h, glow)
      c.translate(cx, ty)
      for (let i = 0; i < 65; i++) {
        const p = (i * 0.73 + age * (finish ? 2.6 : 1.5)) % 1
        const d = sz * (0.45 + (finish ? p : 1 - p) * 1.36)
        c.rotate(2.4)
        poly(
          [
            [d, 0],
            [radius * 1.7, -((i % 8) + 2) * u],
            [radius * 1.4, u]
          ],
          i % 3 ? col + '88' : '#ffffffbb'
        )
      }
      c.restore()
      if (!finish) {
        c.save()
        c.globalAlpha = clamp(age * 6) * clamp((end - age) * 3)
        crest(
          a,
          lerp(ax, tx, big ? ease(age) : 0.82),
          ground - sz * (0.6 + ay * 0.49),
          sz * (big ? 0.68 : 0.53) * (0.5 + wind * 0.5),
          age * (big ? 2 : 4)
        )
        c.restore()
      }
      if (age < 0.55) {
        for (let i = 0; i < 32; i++) {
          const p = (age * 2 + i * 0.33) % 1
          const r = sz * (1 - p),
            dx = Math.cos(i * 34),
            dy = Math.sin(i * 34)
          poly(
            [
              [ax + dx * r, ty + dy * r],
              [ax + dx * r * 0.62, ty + dy * r * 0.62]
            ],
            null,
            i % 2 ? white : col,
            2 * u
          )
        }
      }
      if (big && age > 0.36 && age < end) {
        const p = clamp((age - 0.36) / 1.22)
        const y = lerp(ground - sz * (wide ? 0.99 : 1.22), ty, p ** 5)
        const r = sz * (0.12 + 0.24 * p)
        ultimate(a, tx, y, tx, ty, r, p)
      }
      fighters()
      if (index && !finish) {
        const p = clamp(q / (big ? 0.23 : 0.15))
        signature(a, tx, ty, p, sz * (0.19 + p * 0.63), false)
        c.save()
        c.translate(tx, ty)
        c.rotate(index * 2.4)
        poly(
          [
            [-w, -1],
            [-sz * 0.25, -sz * 0.045],
            [w, 0],
            [sz * 0.21, sz * 0.04]
          ],
          col
        )
        rect(-w, -u, w * 2, 2 * u, white)
        c.restore()
        if (!big) gem(a, tx, ty, sz * 0.14)
      }
      if (finish && since < 0.8) {
        const p = clamp(since / 0.8)
        signature(a, tx, ty, p, sz * (0.3 + 1.35 * Math.sqrt(p)), true)
        burst(tx, ty, since)
        c.save()
        c.translate(tx, ty)
        for (let i = 0; i < 57; i++) {
          const angle = i * 2.4,
            dist = Math.sqrt(p) * sz * (0.45 + (i % 11) * 0.17)
          const dx = dist * Math.cos(angle),
            dy = dist * Math.sin(angle) + p * p * sz
          c.globalAlpha = 1 - p
          poly(
            [
              [dx, dy],
              [dx + 14 * u, dy - 6 * u],
              [dx + dx * 0.18, dy + dy * 0.2]
            ],
            i % 2 ? col : white
          )
        }
        c.restore()
        if (since < 0.09) rect(0, 0, w, h, '#fff7')
      }
      c.restore()
    }
    const titleEnd = brush && big ? 0.56 : 0.86
    if (age < titleEnd) {
      c.save()
      const p = ease(age / 0.19) * ease((titleEnd - age) / 0.18)
      const y = verseBelow ? 97 * u : wide || brush ? h * 0.883 : h * 0.209
      c.globalAlpha = p
      c.translate(-face * (1 - p) * w * 0.33, y)
      plate(w * 0.5, 0, w * 1.25, 55 * u, ink + 'ed', col)
      label((big ? '◆◆  ' : '◆  ') + s.name, w * 0.5, 0, 31 * u, col, true, true)
      c.restore()
    }
    if (index && since < 0.38) {
      const side = a.side ? w - 76 * u : 76 * u
      label(
        blocked ? 'GUARD' : index + ' HITS',
        side,
        brush ? (wide ? h * 0.86 : h * 0.74) : wide ? 112 * u : h * 0.32,
        25 * u,
        blocked ? cyan : gold,
        true,
        true
      )
    }
    if (finish && !b.hp && since > 0.13 && !match.practice) {
      const p = ease((since - 0.13) / 0.19)
      c.save()
      c.translate(w * 0.5, h * 0.415)
      c.rotate(-0.11)
      c.globalAlpha = p
      plate(0, 0, w * 2 * p, 93 * u, '#250715c4', col)
      for (let i = 0; i < 12; i++)
        rect((i % 2 ? -1 : 1) * w * (1 - p) - w, (((i * 37) % 108) - 54) * u, w * 2, u, '#ffab527a')
      label('K.O.', 0, -8 * u, u * (68 + 42 * (1 - p)), gold, true, true)
      label('超 必 杀 终 结', 0, 33 * u, 14 * u, white, true, true)
      c.restore()
    }
  }
  function opening(a, b) {
    const gap = Math.abs(b.x - a.x)
    const [punch, kick] = a.spec.basics
    if (a.stun || a.action || a.jump || b.jump) return ''
    if (gap <= punch.range && bonusDamage(punch, gap, b))
      return punch.tip ? '尺尖  › A +3' : '墙角  › A +4'
    if (kick.repel && bonusDamage(kick, gap, b)) return '贴身  › B +4'
    return ''
  }
  function hud() {
    const mid = w / 2,
      b = mid - 49 * u,
      y = 34 * u
    rect(-w, -h, 3 * w, h + 86 * u, gradient(0, 0, 86 * u, '#070d24e8', '#0b163900'))
    match.p.forEach((a, i) => {
      const x = i ? w - 12 * u - b / 2 : 12 * u + b / 2,
        col = i ? red : cyan
      plate(x, y, b, 16 * u, ink, white)
      const fraction = a.hp / Arcade.maxHp
      const life = (b - 5 * u) * fraction
      if (life > 0)
        plate(
          x + (b - 5 * u - life) * (i ? 0.5 : -0.5),
          y,
          life,
          11 * u,
          gradient(0, y - 6 * u, y + 6 * u, '#fff9b2', fraction <= 0.25 ? red : '#ff9626')
        )
      const title = (i ? 'CPU' : '1P') + '  ' + a.spec.name
      label(title, x, y - 20 * u, 15 * u, col, true, true)
      for (let j = 0; j < 2; j++) {
        const bx = x + (i ? 1 : -1) * (b / 2 - ((j + 0.5) * b) / 2)
        const val = clamp(a.mp / 100 - j)
        plate(bx, y + 15 * u, b / 2 - 2 * u, 8 * u, ink, '#8b9ab8')
        if (val)
          plate(
            bx + (1 - val) * (i ? 1 : -1) * (b / 4 - 2 * u),
            y + 15 * u,
            val * (b / 2 - 4 * u),
            6 * u,
            val === 1 ? gold : col
          )
      }
      if (!match.cinema && match.winner === null) {
        const m = a.action
        const combo = a.combo > 1 && match.t - a.comboTime < 0.7
        const name =
          m && m.basic
            ? (m.kind === 'punch' ? 'A  ' : 'B  ') + m.name + (m.bonus ? '  +' + m.bonus : '')
            : ''
        const tag = a.mark ? a.mark + (a.stacks > 1 ? ' ×' + a.stacks : '') + '  › B' : ''
        const msg = name || tag || opening(a, match.p[1 - i])
        const px = i ? w - 82 * u : 82 * u
        if (msg) {
          plate(px, 104 * u, 141 * u, 23 * u, ink + 'c9')
          label(msg, px, 104 * u, 14 * u, a.spec.color, false, true)
          if (tag)
            rect(
              px - 62 * u,
              116 * u,
              124 * u * clamp((a.expires - match.t) / markLife),
              2 * u,
              a.spec.color
            )
        }
        if (combo) label(a.combo + ' HITS', px, (msg ? 130 : 104) * u, 18 * u, gold, true, true)
      }
    })
    plate(mid, 29 * u, 64 * u, 51 * u, ink, gold)
    label(
      match.practice ? '∞' : String(Math.max(0, Math.ceil(60 - match.t))),
      mid,
      29 * u,
      29 * u,
      white,
      false,
      true
    )
    if (match.cinema || match.winner !== null || paused) return
    if (match.practice) {
      const gap = match.p[1].x - match.p[0].x
      plate(mid, 74 * u, 78 * u, 24 * u, ink + 'c9')
      label(gap.toFixed(1) + ' 格', mid, 74 * u, 14 * u, white)
    }
    for (const [id, x, text] of [
      ['home', 40, '选人'],
      ['list', 110, '出招表'],
      ['pause', w / u - 32, 'Ⅱ']
    ]) {
      plate(x * u, 74 * u, 60 * u, 27 * u, '#09162ad9')
      label(text, x * u, 74 * u, 14 * u, white)
      zone(id, x * u, 74 * u, 64 * u, 36 * u)
    }
  }
  function controls() {
    const cy = h - (wide ? 87 : 107) * u,
      r = wide ? 55 : 65
    const center = w - (wide ? 102 : 101) * u
    stick = { x: (wide ? 90 : 87) * u, y: cy, r: r * u }
    const a = match.p[0],
      dir = directions.indexOf(a.dir)
    const axes = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0]
    ]
    const [dx, dy] = axes[dir] || [0, 0]
    const { x, y } = stick
    c.save()
    c.translate(x, y)
    c.scale(u, u)
    circle(0, 0, r + 5, '#07132f9f', '#ffffff9c', 2)
    circle(0, 0, r - 5, '#142b48a6', '#829ec2', 1)
    axes.forEach(([x, y], i) =>
      label(arrows[i], x * r * 0.74, y * r * 0.74, 19, dir === i ? gold : white, true)
    )
    const px = dx * r * 0.46,
      py = dy * r * 0.46
    circle(px, py + 4, r * 0.43, ink)
    circle(
      px,
      py,
      r * 0.43,
      gradient(0, py - r * 0.46, py + r * 0.46, '#e9f8ff', '#6f93c1', '#1b3364'),
      white,
      2
    )
    circle(px, py, r * 0.31, null, '#27385286', 1)
    c.restore()
    const space = wide ? 45 : 48
    const colors = ['#f64745', '#289ee9', '#ed9b19', '#9054f1']
    pads.clear()
    for (const [i, dx, dy] of [
      [0, -1, 0],
      [1, 0, 1],
      [2, 0, -1],
      [3, 1, 0]
    ]) {
      const x = center + space * u * dx,
        y = cy + space * u * dy,
        key = handNames[i]
      const down = [...held.values()].includes(key)
      const ready = i === 1 ? a.stacks > 0 : i > 1 && a.mp >= (i - 1) * 100
      const rr = (down ? 25 : i === 0 ? 32 : 29) * u
      pads.set(key, { x, y, r: 35 * u })
      circle(x, y + 4 * u, rr + 2 * u, '#050d22d9')
      circle(x, y, rr + 2 * u, '#101529de', ready ? gold : '#ffffffcc', ready ? 3 * u : u)
      circle(
        x,
        y,
        rr - 2 * u,
        gradient(0, y - rr, y + rr, colors[i], colors[i] + 'ee', '#170b24cc'),
        colors[i],
        u
      )
      label(key, x, y - 5 * u, 23 * u, white, true, true)
      label(
        ['拳', a.stacks ? '追击' : '腿', '必杀Ⅰ', '必杀Ⅱ'][i],
        x,
        y + 13 * u,
        10 * u,
        ready ? gold : white,
        true
      )
    }
    const [punch, kick] = a.spec.basics
    const distance = a.action && a.action.kind === 'kick' ? a.action.range : basicRange(a, kick)
    const practice = 'A ' + punch.range + ' 格   B ' + (distance + (kick.leap || 0)) + ' 格'
    const hint =
      a.until > match.t
        ? a.tip
        : a.dash && a.walk
        ? a.walk === a.face
          ? '快走'
          : '快退'
        : dir < 0
        ? match.practice
          ? practice
          : '后拉防御 · 双拨快移'
        : arrows[dir] + ' A  ' + a.spec.moves[dir].name
    label(hint, x, y - (r + 23) * u, 14 * u, gold, true, true)
  }
  function draw(view) {
    ;({ w, h, u, wide, canTurn } = view)
    if (!match) {
      lobby()
      if (open) panel()
      return
    }
    sz = Math.min(w * (wide ? 0.24 : 0.442), h * (wide ? 0.44 : 0.32))
    ground = wide ? h * 0.755 : Math.min(h * 0.63, h - 222 * u)
    const s = match.cinema
    c.save()
    c.translate(shake * u * Math.cos(t * 137), shake * u * Math.sin(t * 173))
    const split =
      s && s.tier === 2 && s.a.spec.id === 0
        ? ease((s.time - 1.58) / 0.48) * (1 - ease((s.time - 2.15) / 0.36))
        : 0
    scenery(stage, w, h, ground, false, split)
    if (split && stage !== 2) {
      c.save()
      c.globalAlpha = split
      for (const i of [-1, 1]) {
        c.save()
        c.translate(w * 0.5 + i * split * w * 0.04, h * 0.42)
        c.rotate(i * split * 0.12)
        poly(
          [
            [0, 0],
            [0, -h],
            [i * w, -h],
            [i * w, 0]
          ],
          '#0000'
        )
        c.clip()
        c.drawImage(art.ridge, -w * 0.54, -h * 0.34, w * 1.08, h * 0.4)
        c.restore()
      }
      c.restore()
    }
    if (s) cinematic(s)
    else {
      const left = regular(match.p[0])
      const right = regular(match.p[1])
      if (left) basicEffects(left)
      if (right) basicEffects(right)
      for (const a of match.p)
        if (a.mark && match.winner === null) {
          const b = match.p[1 - a.side]
          const cx = point(b.x) - b.face * sz * 0.31,
            cy = ground - (b.jump + 1.01) * sz
          const r = sz * (0.09 + 0.009 * Math.cos(t * 11))
          if (a.mark === '颜料') {
            for (let i = 0; i < a.stacks; i++)
              circle(
                cx + (i - (a.stacks - 1) / 2) * r * 1.3,
                cy,
                r * 0.76,
                ['#ff367e', '#ffdd32', '#2ae1ff'][i],
                white,
                u
              )
          } else if (a.mark === '试剂') gem(a, cx, cy, r * 1.45)
          else {
            circle(cx, cy, r, ink, '#ffa089', u * 1.5)
            label('墨', cx, cy, r * 1.35, white)
          }
        }
      for (const shot of match.shots) {
        const x = point(shot.x),
          y = ground - shot.y * sz
        poly(
          [
            [x, y - 8 * u],
            [x - shot.a.face * (shot.back ? -1 : 1) * sz * 0.38, y],
            [x, y + 8 * u]
          ],
          shot.a.spec.color + '99'
        )
        gem(shot.a, x, y, 0.13 * sz)
      }
      effects()
    }
    c.restore()
    hud()
    if (!s && match.winner === null && !paused) {
      if (!wide)
        rect(
          -w,
          h - 233 * u,
          3 * w,
          350 * u,
          gradient(0, h - 233 * u, h, '#080c2000', '#0a0f24ef', '#070c1c')
        )
      controls()
    }
    if (match.winner !== null && match.roundOver < 1 && !match.koFilm) {
      const p = ease(match.roundOver / 0.21)
      c.save()
      c.translate(w * 0.5, h * 0.42)
      c.rotate(-0.085)
      c.globalAlpha = p
      plate(0, 0, 2 * w * p, 84 * u, '#230415ac', '#ff6937')
      label(match.t >= 60 ? 'TIME UP' : 'K.O.', 0, 0, (67 + 40 * (1 - p)) * u, gold, true, true)
      c.restore()
    } else if (paused || (match.winner !== null && match.roundOver >= (match.koFilm ? 0.48 : 1)))
      panel()
  }
  function reset() {
    held.clear()
    keys.length = 0
    if (match) {
      match.clearInput(0)
      match.clearInput(1)
    }
  }
  function pause() {
    if (!match || match.winner !== null) return
    reset()
    paused = true
    sfx.stop()
  }
  function menu(id) {
    if (!id) return
    if (open) {
      if (id === 'close') {
        open = ''
        return
      }
      if (id.startsWith('tab')) showSide = Number(id.slice(-1))
      return
    }
    const n = Number(id.slice(-1))
    if (id.startsWith('side')) edit = n
    else if (id.startsWith('role')) {
      selected[edit] = n
      sfx.play('select', 50, roster[n].icon)
      edit = 1 - edit
    } else if (id.startsWith('stage') || id === 'cpu' || id === 'practice') {
      if (id.startsWith('stage')) stage = n
      else mode = id
      sfx.play('select')
    } else if (id === 'swap') selected.reverse()
    else if (id === 'turn') {
      reset()
      rotate()
    } else if (id === 'home') {
      sfx.stop()
      reset()
      match = null
      paused = false
      edit = 0
    } else if (id === 'pause') pause()
    else if (id === 'mute') sfx.toggle()
    else if (id === 'resume') paused = false
    else if (id === 'list') {
      pause()
      open = 'list'
      showSide = 0
    } else if (id === 'go') {
      reset()
      match = new Match(...selected, mode, signal)
      paused = false
      shake = acc = 0
      fx = []
      sfx.play('start')
    }
  }
  function move(id, x, y) {
    if (held.get(id) !== 'stick' || !match) return
    const dx = x - stick.x,
      dy = y - stick.y
    const dir =
      Math.hypot(dx, dy) < (match.p[0].dir ? 0.19 : 0.3) * stick.r
        ? ''
        : Math.abs(dx) > Math.abs(dy)
        ? dx < 0
          ? 'left'
          : 'right'
        : dy < 0
        ? 'up'
        : 'down'
    match.dir(0, dir)
  }
  function down(id, x, y, btn) {
    if (btn) {
      menu(btn.name)
      return
    }
    if (!match || paused || match.cinema || match.winner !== null || !stick) return
    if (Math.hypot(x - stick.x, y - stick.y) < stick.r * 1.45) {
      if ([...held.values()].includes('stick')) return
      held.set(id, 'stick')
      move(id, x, y)
      return
    }
    for (const [key, p] of pads) {
      if (Math.hypot(x - p.x, y - p.y) > p.r) continue
      held.set(id, key)
      match.press(0, key)
      return
    }
  }
  function up(id) {
    const key = held.get(id)
    held.delete(id)
    if (!match) return
    if (key === 'stick') match.dir(0, '')
  }
  function keyboard(raw, down) {
    const key = raw.toLowerCase()
    if (key === 'escape' && down) {
      if (open) open = ''
      else if (!match || match.winner !== null) menu('home')
      else if (paused) paused = false
      else pause()
      return
    }
    if (open) return
    if (!match || match.winner !== null || paused) {
      if (!down) return
      if (key === 'enter') menu(paused ? 'resume' : 'go')
      else if (!match) {
        const step = { arrowleft: -1, arrowright: 1, arrowup: -5, arrowdown: 5 }[key]
        if (step) {
          selected[edit] = (selected[edit] + step + 10) % 10
          sfx.play('select', 50, roster[selected[edit]].icon)
        }
        if (key === 'tab') edit = 1 - edit
      }
      return
    }
    const dir = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' }[key]
    if (dir) {
      const index = keys.indexOf(dir)
      if (index >= 0) keys.splice(index, 1)
      if (down) keys.push(dir)
      match.dir(0, keys[keys.length - 1] || '')
    } else {
      const btn = { j: 'A', k: 'B', u: 'C', i: 'D', a: 'A', b: 'B', c: 'C', d: 'D', ' ': 'A' }[key]
      if (btn) {
        const id = 'key' + key
        if (down) held.set(id, btn)
        else held.delete(id)
        match.press(0, btn, down)
      }
    }
  }
  function tick(dt) {
    if (paused || open) return
    t += dt
    if (!match) return
    acc += dt
    while (acc >= 1 / 120) {
      match.tick(1 / 120)
      acc -= 1 / 120
    }
    shake = Math.max(0, shake - dt * 44)
    for (const e of fx) e.age += dt
    fx = fx.filter((e) => e.age < 0.43)
  }
  return {
    draw,
    tick,
    down,
    move,
    up,
    keyboard,
    pause
  }
}
