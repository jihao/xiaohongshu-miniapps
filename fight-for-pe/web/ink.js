'use strict'

// The film clock drives both the brush and the waves. Pausing or changing
// orientation needs no particle state, timers or additional canvases.
function createInkArt(c, circle, poly, art) {
  const { clamp } = Arcade
  const black = '#101925',
    paper = '#fff5dc',
    cinnabar = '#cf3025',
    gilt = '#ffce73'
  const ease = (p) => ((p = clamp(p)), p * p * (3 - 2 * p))
  const mix = (x, y, p) => x + (y - x) * p
  const noise = (i) => Math.sin(i * 91.73 + 12.9) * Math.cos(i * 17.38)
  function line(color, width) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function wash(y, bottom, topColor, baseColor) {
    const g = c.createLinearGradient(0, y, 0, bottom)
    g.addColorStop(0, topColor)
    g.addColorStop(1, baseColor)
    return g
  }

  // Each knot is x, y, brush radius. Curves follow the hand through folds
  // and hooks, so the leading edge never reveals a later part of the stroke.
  function stroke(...knots) {
    const points = []
    let length = 0
    let x = knots[0],
      y = knots[1],
      r = knots[2]
    for (let k = 3; k < knots.length; k += 3) {
      const end = k + 3 === knots.length
      const mid = (i) => (end ? knots[i] : (knots[i] + knots[i + 3]) / 2)
      const ex = mid(k),
        ey = mid(k + 1),
        er = mid(k + 2)
      const steps = Math.ceil(Math.hypot(ex - x, ey - y) / 2) + 3
      for (let j = 0; j < steps; j++) {
        const t = j / steps
        const curve = (a, b, d) => a * (1 - t) * (1 - t) + 2 * b * t * (1 - t) + d * t * t
        const px = curve(x, knots[k], ex),
          py = curve(y, knots[k + 1], ey)
        const dx = mix(knots[k] - x, ex - knots[k], t)
        const dy = mix(knots[k + 1] - y, ey - knots[k + 1], t)
        const scale = curve(r, knots[k + 2], er) / (Math.hypot(dx, dy) || 1)
        const prev = points[points.length - 1]
        if (prev) length += Math.hypot(px - prev.x, py - prev.y)
        points.push({ x: px, y: py, nx: -dy * scale, ny: dx * scale, length })
      }
      x = ex
      y = ey
      r = er
    }
    const last = points[points.length - 1]
    length += Math.hypot(x - last.x, y - last.y)
    points.push({ x, y, nx: 0, ny: 0, length })
    const angle = Math.atan2(y - knots[1], x - knots[0])
    return { points, length, angle, full: ribbon(points, points.length - 1) }
  }

  // Cache the solid brush and split hairs. Only the unfinished stroke needs
  // a new contour during a frame.
  function ribbon(points, end) {
    const ink = new Path2D(),
      fibres = new Path2D()
    function edge(path, i, offset) {
      const { x, y, nx, ny } = points[i]
      path.lineTo(x + nx * offset, y + ny * offset)
    }
    for (let i = 0; i <= end; i++) edge(ink, i, 1 + noise(i) * 0.07)
    for (let i = end; i >= 0; i--) edge(ink, i, -1 + noise(i + 8) * 0.09)
    ink.closePath()
    for (const offset of [-0.74, -0.5, 0.68]) {
      const start = Math.floor(points.length * (0.38 + offset * 0.23))
      if (end <= start) continue
      const { x, y, nx, ny } = points[start]
      fibres.moveTo(x + nx * offset, y + ny * offset)
      for (let i = start + 1; i <= end; i++) edge(fibres, i, offset + noise(i) * 0.04)
    }
    return { ink, fibres }
  }

  // 草 has nine strokes. The first horizontal is the wind-up, then one
  // downbeat per remaining stroke, ending on the long descending stroke.
  const grass = [
    stroke(6, 19, 0, 14, 22, 4, 49, 18, 3, 79, 13, 5, 88, 14, 5, 95, 18, 0),
    stroke(23, 3, 0, 32, 7, 6, 32, 14, 4, 35, 29, 3, 37, 32, 0),
    stroke(66, 2, 0, 72, 6, 6, 68, 14, 4, 57, 30, 1, 54, 32, 0),
    stroke(22, 32, 0, 29, 36, 5, 31, 58, 4, 33, 64, 0),
    stroke(27, 38, 0, 42, 36, 3, 70, 31, 4, 76, 34, 6, 73, 40, 5, 67, 61, 4, 64, 63, 0),
    stroke(31, 48, 0, 43, 46, 3, 58, 43, 3.4, 63, 46, 0),
    stroke(30, 59, 0, 39, 58, 4, 63, 55, 3, 71, 58, 0),
    stroke(1, 75, 0, 10, 78, 5, 28, 74, 3, 78, 70, 4, 91, 70, 6, 100, 76, 0),
    stroke(44, 59, 0, 53, 62, 6, 51, 75, 5, 48, 94, 3, 45, 103, 0)
  ]

  const water = [
    stroke(12, 9, 0, 25, 13, 5, 29, 21, 5, 25, 23, 0),
    stroke(2, 34, 0, 15, 36, 5, 21, 45, 4, 16, 45, 0),
    stroke(4, 73, 0, 13, 81, 7, 17, 74, 5, 30, 43, 1, 33, 37, 0)
  ]
  const verse = [
    [
      // 学
      stroke(17, 9, 0, 28, 15, 6, 30, 24, 4, 26, 26, 0),
      stroke(37, 3, 0, 48, 10, 6, 49, 20, 4, 46, 23, 0),
      stroke(72, 1, 0, 77, 7, 7, 67, 17, 4, 55, 26, 0),
      stroke(14, 25, 0, 16, 34, 5, 9, 48, 5, 6, 46, 0),
      stroke(14, 33, 0, 36, 31, 4, 82, 24, 4, 94, 32, 7, 85, 35, 4, 74, 44, 0),
      stroke(25, 46, 0, 32, 48, 4, 64, 41, 4, 69, 44, 5, 60, 50, 3, 46, 58, 0),
      stroke(39, 54, 0, 52, 59, 5, 56, 81, 5, 52, 95, 7, 46, 91, 4, 31, 82, 0),
      stroke(3, 69, 0, 13, 72, 5, 34, 67, 3, 83, 61, 4, 91, 62, 6, 99, 68, 0)
    ],
    [
      // 海
      ...water,
      stroke(46, 3, 0, 53, 9, 6, 44, 23, 4, 30, 35, 0),
      stroke(44, 22, 0, 60, 20, 4, 81, 14, 5, 90, 18, 0),
      stroke(42, 33, 0, 47, 37, 4, 39, 64, 3, 35, 77, 5, 49, 74, 3, 84, 70, 4, 93, 74, 0),
      stroke(
        44,
        37,
        0,
        53,
        36,
        3,
        78,
        30,
        4,
        84,
        34,
        5,
        80,
        46,
        4,
        74,
        85,
        5,
        67,
        95,
        6,
        55,
        83,
        0
      ),
      stroke(54, 40, 0, 64, 44, 5, 65, 51, 0),
      stroke(24, 56, 0, 32, 59, 4, 86, 50, 4, 94, 51, 5, 100, 55, 0),
      stroke(51, 59, 0, 61, 62, 5, 62, 70, 0)
    ],
    [
      // 无
      stroke(17, 19, 0, 26, 22, 5, 45, 18, 3, 70, 11, 5, 82, 16, 0),
      stroke(4, 44, 0, 15, 48, 6, 47, 41, 3, 80, 36, 5, 88, 37, 6, 96, 42, 0),
      stroke(41, 19, 0, 53, 23, 6, 46, 49, 5, 33, 76, 4, 16, 89, 2, 1, 96, 0),
      stroke(47, 46, 0, 55, 51, 5, 48, 80, 4, 55, 87, 6, 83, 86, 6, 94, 82, 7, 90, 75, 4, 89, 59, 0)
    ],
    [
      // 涯
      ...water,
      stroke(39, 20, 0, 48, 21, 4, 80, 11, 4, 88, 10, 5, 96, 15, 0),
      stroke(37, 18, 0, 45, 24, 5, 40, 57, 4, 33, 79, 3, 22, 95, 0),
      stroke(49, 36, 0, 56, 37, 3, 81, 31, 4, 87, 35, 0),
      stroke(61, 21, 0, 70, 24, 5, 67, 48, 3, 65, 51, 0),
      stroke(41, 52, 0, 51, 53, 4, 85, 46, 4, 94, 50, 0),
      stroke(44, 69, 0, 53, 70, 4, 80, 63, 4, 87, 67, 0),
      stroke(58, 54, 0, 69, 57, 5, 65, 84, 4, 63, 89, 0),
      stroke(30, 88, 0, 40, 91, 5, 63, 86, 3, 87, 83, 5, 94, 83, 6, 101, 89, 0)
    ]
  ]

  function paint({ points, length, full }, p, color, fresh) {
    if (p <= 0) return
    const end = p >= 1 ? points.length - 1 : points.findIndex((pt) => pt.length >= length * p)
    const paths = p >= 1 ? full : ribbon(points, end)
    c.fillStyle = color
    c.fill(paths.ink)
    c.strokeStyle = color === paper ? '#14293788' : '#ffebc955'
    c.lineWidth = 0.45
    c.stroke(paths.fibres)
    if (p < 1) {
      const { x, y } = points[end]
      circle(x, y, 4.2, fresh)
      for (let i = 0; i < 5; i++)
        circle(x + noise(i) * 12, y + noise(9 + i) * 13, 0.55 + i * 0.24, color)
    }
  }

  function calligraphy(s, x, y, size, since) {
    c.save()
    c.translate(x, y)
    const scale = (size / 100) * (1 + 0.1 * ease(since / 0.1))
    c.scale(scale, scale)
    c.rotate(-0.075)
    // Dry outer hairs end at different angles around the wet vermilion ring.
    const sweep = ease(s.time / 0.53)
    for (let i = 0; i < 12; i++) {
      const start = -1.45 + i * 0.025
      c.beginPath()
      c.arc(0, 0, 57 + i * 0.85, start, start + sweep * (6.12 - 0.57 * noise(i)))
      line(i < 6 ? '#c72b20d9' : '#bc36258a', i < 6 ? 1.2 : 0.42)
    }
    for (let i = 0; i < 44; i++) {
      const a = i * 2.4,
        r = 63 + noise(i) * 12
      circle(
        Math.cos(a) * r,
        Math.sin(a) * r,
        sweep * (0.3 + (i % 6) * 0.18),
        i % 4 ? cinnabar : black
      )
    }
    c.translate(-50, -50)
    grass.forEach((stroke, i) => {
      const time = s.time - (i ? s.beats[i - 1] : 0.38)
      paint(
        stroke,
        1 + time / (i === 0 || i === 8 ? 0.23 : 0.125),
        time < 0.04 ? cinnabar : black,
        cinnabar
      )
    })
    if (since >= 0) {
      c.translate(s.a.face > 0 ? 5 : 95, 95)
      seal(since)
    }
    c.restore()
  }
  function seal(since) {
    if (since < 0) return
    c.save()
    const fall = ease(since / 0.135)
    c.globalAlpha *= ease(since / 0.06)
    c.translate(0, -18 * (1 - fall))
    c.rotate(0.08 + 0.19 * (1 - fall))
    const stamp = 1 + 0.95 * (1 - fall)
    c.scale(stamp, stamp)
    c.fillStyle = cinnabar
    c.fillRect(-11, -11, 22, 22)
    c.strokeStyle = paper
    c.lineWidth = 0.8
    c.strokeRect(-9, -9, 18, 18)
    // Carved white 文. Keep the impression independent of system fonts.
    c.beginPath()
    c.moveTo(0, -7)
    c.lineTo(0, -4)
    c.moveTo(-7, -4)
    c.lineTo(7, -4)
    c.moveTo(4, -4)
    c.quadraticCurveTo(3, 4, -7, 7)
    c.moveTo(-4, -4)
    c.quadraticCurveTo(-3, 4, 7, 7)
    line(paper, 1.95)
    for (let i = 0; i < 45; i++)
      circle(11 * noise(i), 11 * noise(52 + i), 0.22 + (i % 4) * 0.07, i % 2 ? paper : cinnabar)
    c.restore()
  }

  // Strokes per impact in 学、海、无、涯. Leave the longest beat for the final sweep.
  const strokeGroups = [[4, 4], [3, 3, 4], [2, 2], [5, 3, 3]]
  function inscription(s, w, y, size, since, light) {
    const color = light ? paper : black
    const fresh = light ? gilt : cinnabar
    let beat = 0
    let start = 0.21
    c.save()
    c.translate(w / 2 - size * 0.14, y)
    c.rotate(-0.035)
    c.scale(size / 100, size / 100)
    verse.forEach((rows, i) => {
      let count = 0
      for (const strokes of strokeGroups[i]) {
        const end = s.beats[beat++]
        count += strokes * clamp((s.time - start) / (end - start))
        start = end
      }
      if (!count) return
      const dt = s.time - start
      c.save()
      c.translate((i - 1.5) * 106, i % 2 ? 3 : -3)
      c.rotate([0.016, -0.04, -0.09, 0.02][i])
      const press = 1 + 0.05 * Math.max(0, 1 - Math.abs(dt) * 12)
      c.scale(press, press)
      c.translate(-50, -50)
      rows.forEach((row, j) => paint(row, count - j, count - j < 1 ? fresh : color, fresh))
      c.restore()
    })
    c.translate(231, 28)
    c.scale(1.48, 1.48)
    seal(since - 0.055)
    c.restore()
  }

  // Preserve the aspect ratio of the sun and the surrounding sky. Fit the
  // lower slopes to the available space, fading the upper edge into paper.
  function landscape(left, top, width, height) {
    const img = art.shanshui
    const sky = width / 9
    const cut = img.height / 6
    c.drawImage(img, 0, 0, img.width, cut, left, top, width, sky)
    c.drawImage(
      img,
      0,
      cut,
      img.width,
      img.height - cut,
      left,
      top + sky - 0.5,
      width,
      height - sky + 0.5
    )
    c.fillStyle = wash(top, top + sky * 0.35, '#f9e7d0', '#f9e7d000')
    c.fillRect(left, top, width, sky * 0.35)
  }

  // The blank paper is sampled from the sky of the same painting.
  function backdrop(w, h, ground, sz, t, big) {
    const img = art.shanshui
    c.drawImage(
      img,
      0,
      0,
      Math.min(680, (350 * w) / h),
      350,
      -0.16 * w,
      -0.15 * h,
      1.32 * w,
      1.3 * h
    )
    if (!big) {
      c.save()
      c.globalAlpha *= 0.29
      landscape(-w * 0.12, ground - sz * 1.56, w * 1.24, sz * 2.24)
      c.restore()
    }
    const floor = ground + sz * 0.04
    c.fillStyle = wash(floor - sz * 0.12, floor + sz * 0.62, '#152b4100', '#071529')
    c.fillRect(-w, floor - sz * 0.12, 3 * w, h)
    for (let i = 0; i < 64; i++) {
      const x = w * (0.5 + noise(i) * 0.78)
      const y = floor + sz * (0.1 + 0.85 * (1 + noise(i + 87)))
      c.fillStyle = i % 5 ? '#fff5de47' : '#ffb553ac'
      c.fillRect(x + sz * 0.06 * Math.sin(t * 5 + i), y, sz * (0.16 + noise(i) * 0.13), sz * 0.008)
    }
  }

  // Radial wet edge and satellite drops all expand out of the contact
  // point. The image stays still inside the growing silhouette.
  function bloom({ w, h, wide, tx, ty, since }) {
    const spread = clamp(since / 0.34)
    const radius = Math.hypot(Math.max(tx, w - tx), Math.max(ty, h - ty))
    const r = radius * (1 - (1 - spread) ** 2) * 1.52
    c.save()
    if (spread < 1) {
      c.beginPath()
      for (let i = 0; i < 144; i++) {
        const a = (i * Math.PI) / 72
        const d =
          r * (0.84 + 0.095 * Math.sin(9 * a) + 0.08 * noise(i) + 0.16 * Math.abs(noise(i + 7)))
        const x = tx + d * Math.cos(a),
          y = ty + d * Math.sin(a)
        if (!i) c.moveTo(x, y)
        else c.quadraticCurveTo(x, y, x - r * 0.024 * Math.sin(a), y + r * 0.024 * Math.cos(a))
      }
      c.closePath()
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          d = r * (1 + 0.34 * Math.abs(noise(i)))
        const x = tx + d * Math.cos(a),
          y = ty + d * Math.sin(a)
        const drop = r * (0.01 + 0.06 * Math.abs(noise(i + 4)))
        c.moveTo(x + drop, y)
        c.arc(x, y, drop, 0, Math.PI * 2)
      }
      c.save()
      c.globalAlpha *= 1 - ease(since / 0.12)
      c.fillStyle = black
      c.fill()
      c.restore()
      c.clip()
    }
    c.globalAlpha *= ease(since / 0.115)
    const top = h * (wide ? 0.09 : 0.26)
    const width = wide ? w * 1.12 : Math.max(w * 1.14, Math.min(w * 1.67, h))
    const left = wide ? -w * 0.06 : w * 0.81 - width * 0.845
    landscape(left, top, width, h * 1.05 - top)
    c.fillStyle = wash(top - h * 0.06, top, '#f9e7d000', '#f9e7d0')
    c.fillRect(-w, top - h * 0.06, 3 * w, h * 0.06 + 0.5)
    c.restore()
  }

  const wing = new Path2D(
    'M19 -4 C5 -56 -36 -79 -91 -82 Q-55 -69 -35 -44 L-69 -62 L-28 -30 L-52 -40 L-19 -16 L-34 -19 Q-16 -3 7 5 Z'
  )
  const bird = new Path2D(
    'M57 0 L43 -6 Q36 -20 16 -12 Q-13 -10 -23 -7 Q-53 -9 -99 -32 Q-76 -11 -43 0 Q-87 9 -110 33 Q-65 11 -23 8 Q22 23 41 4 Z'
  )
  function swallow(x, y, r, face, turn, flap) {
    c.save()
    c.translate(x, y)
    c.scale((face * r) / 100, r / 100)
    c.rotate(turn)
    c.lineWidth = 1.1
    c.strokeStyle = gilt
    for (const side of [-1, 1]) {
      c.save()
      c.scale(1, side * (0.79 + 0.21 * flap))
      c.fillStyle = wash(-80, 0, '#334e62', '#070c19')
      c.fill(wing)
      c.stroke(wing)
      c.clip(wing)
      for (let i = 0; i < 9; i++) {
        c.beginPath()
        c.moveTo(8, -5)
        c.quadraticCurveTo(-14, -45 + i * 4, -88, -82 + i * 5)
        line(i % 3 ? '#d7e7e48c' : gilt, i % 3 ? 0.66 : 1.34)
      }
      c.restore()
    }
    c.fillStyle = black
    c.fill(bird)
    c.stroke(bird)
    c.beginPath()
    c.moveTo(-45, 4)
    c.quadraticCurveTo(8, 4, 36, 2)
    c.quadraticCurveTo(19, 19, -45, 4)
    c.fillStyle = paper
    c.fill()
    poly(
      [
        [13, 1],
        [41, 1],
        [23, 11]
      ],
      cinnabar
    )
    circle(34, -6, 2.5, gilt)
    c.restore()
  }

  const breaker = new Path2D(
    'M-1500 0 L-250 -39 C-97 -14 -118 -156 -34 -147 Q-6 -144 2 -115 Q-15 -132 -26 -122 C-66 -94 -42 -32 96 -13 L235 27 L1500 0 L1500 420 L-1500 420 Z'
  )
  function sea(s, tx, ground, sz, w, since) {
    const face = s.a.face
    const age = s.time,
      end = age - since
    const dive = ease((since + 0.33) / 0.33)
    const rise = ease(age / (end - 0.49))
    const crash = ease(since / 0.48)
    const size = Math.max(0.01, rise * (1 - crash * 0.88))
    const x = mix(tx - face * sz * 1.04, tx, 0.42 * rise + 0.58 * dive) + face * sz * crash
    c.save()
    c.translate(x, ground)
    c.globalAlpha *= ease(age / 0.4) * (1 - ease(since / 0.22))
    c.scale((face * sz) / 100, (sz / 100) * size)
    c.fillStyle = wash(-151, 10, '#355c66', '#050e21')
    c.fill(breaker)
    c.save()
    c.clip(breaker)
    for (let j = 0; j < 42; j++) {
      const p = (j / 42 + age * 0.34) % 1
      c.beginPath()
      c.moveTo(-760, -19 + 70 * p)
      c.bezierCurveTo(-76, -12 + 85 * p, -121, -171 + 66 * p, 0, -128 + 30 * p)
      line(j % 6 ? '#c5efe949' : gilt, j % 3 ? 0.48 : 1.62)
      c.beginPath()
      c.moveTo(-21, -127)
      c.bezierCurveTo(-79 - 100 * p, -75, -31 - 146 * p, 24 + 52 * p, 690, 14 + p * 62)
      line(j % 8 ? '#85bcc283' : gilt, j % 5 ? 0.72 : 2.1)
    }
    c.restore()
    for (let j = 0; j < 64; j++) {
      const p = (j / 64 + age * 0.55) % 1
      const dx = -94 + 116 * p
      const dy = -110 - 43 * Math.sin(2.97 * p) + noise(j) * 9
      circle(dx, dy, 0.32 + (j % 7) * 0.31, j % 6 ? black : cinnabar)
    }
    c.restore()
    // Each light hit sends a swallow along one of three approach angles.
    for (let i = 0; i < s.beats.length - 1; i++) {
      const p = (age - s.beats[i]) / 0.38
      if (p < -1 || p > 0.39) continue
      const offset = p > 0 && s.blocked ? -p : p
      const y = ground - sz * (0.56 + Math.abs(p) * (0.8 + 0.44 * Math.sin(i * 4)))
      swallow(tx + face * offset * w * 0.79, y, sz * 0.19, face, 0.34 - (i % 3) * 0.21, Math.sin(p * 11))
    }
    if (since < 0.12) {
      c.save()
      c.globalAlpha *= ease(age / 0.36) * (1 - ease(since / 0.12))
      const flight = ease(age / (end - 0.33))
      const height = mix(0.72, 1.34, flight) + 0.057 * Math.sin(age * 8)
      const bx = tx - face * sz * (1.04 - 0.78 * flight) * (1 - dive)
      const r = sz * (0.18 + 0.59 * flight)
      const turn = -0.47 + flight * 0.41 + dive * 1.06
      // Anchor the beak to the actual point of impact at the end of the dive.
      swallow(
        bx - face * 0.57 * r * Math.cos(turn),
        ground - sz * mix(height, 0.56, dive) - 0.57 * r * Math.sin(turn),
        r,
        face,
        turn,
        Math.cos(age * 14)
      )
      c.restore()
    }
  }

  function impact(s, tx, ty, sz, since) {
    if (!s.index) return
    const final = since >= 0,
      q = s.time - s.beats[s.index - 1]
    const p = clamp(q / (final ? 0.69 : 0.18))
    if (p >= 1) return
    const face = s.a.face,
      big = s.tier === 2
    c.save()
    c.translate(tx, ty)
    c.scale((face * sz) / 100, sz / 100)
    c.globalAlpha *= 1 - p * p
    const color = s.blocked ? '#38eaff' : cinnabar
    if (s.blocked) {
      c.beginPath()
      c.arc(45, 0, 50 + p * 12, 2.03, 4.25)
      line(color, 4 * (1 - p))
      c.clip()
    }
    if (!big || !final) {
      c.save()
      c.rotate(big ? 0.55 - s.index * 0.43 : grass[s.index].angle)
      const r = (final ? 92 : 73) * (0.6 + Math.sqrt(p))
      c.scale(r / 100, final ? 1.16 : 0.84)
      for (let i = 0; i < 10; i++) {
        const y = noise(i) * 5
        poly(
          [
            [-105 + i * 4, y - 5],
            [2, y - 4],
            [103 - i * 6, y + 7],
            [-13, y + 1]
          ],
          i % 4 ? black : color
        )
      }
      poly(
        [
          [-105, -7],
          [-6, -3],
          [111, 8],
          [4, 2]
        ],
        paper
      )
      c.restore()
    }
    const travel = Math.sqrt(p) * (final ? 158 : 61)
    for (let i = 0; i < (final ? 68 : 19); i++) {
      const a = i * 2.4 + s.index,
        d = travel * (0.44 + 0.77 * Math.abs(noise(i)))
      const x = d * Math.cos(a),
        y = d * Math.sin(a) + p * p * (final ? 84 : 22)
      const r = (0.36 + (i % 5) ** 2 * 0.17) * (final ? 1.2 : 0.65) * (1 - 0.85 * p)
      const col = i % 4 === 0 ? color : i % 3 ? black : gilt
      circle(x, y, r, col)
      poly(
        [
          [x - r, y],
          [x * 0.84, y * 0.84],
          [x + r, y]
        ],
        col
      )
    }
    c.rotate(0.24)
    const r = (final ? 69 : 32) * (1 - p) ** 3
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      poly(
        [
          [-r * 0.17, 0],
          [0, -r],
          [r * 0.16, 0]
        ],
        i % 2 ? paper : gilt
      )
    }
    c.restore()
  }

  return function inkArt(s, view, fighters) {
    const { w, h, ground, sz, wide, tx, ty, since, u } = view
    const face = s.a.face
    const big = s.tier === 2
    const space = ground - sz - 64 * u
    const opacity = ease(s.time / 0.18) * (1 - ease((since - 0.56) / 0.33))
    c.save()
    c.globalAlpha = opacity
    backdrop(w, h, ground, sz, s.time, big)
    if (big) {
      if (since < 0.22) sea(s, tx, ground, sz, w, since)
      if (since > 0) bloom(view)
    } else {
      const side = wide || space < sz * 0.64
      const size = side ? Math.min(sz * 0.84, w * 0.236) : Math.min(sz * 0.92, space * 0.66)
      // At the wall the free space can be on the defender's far side.
      const behind = tx - face * sz * 1.69
      const margin = size * 0.82
      const center = behind < margin || behind > w - margin ? tx + face * sz * 1.44 : behind
      const x = side ? clamp(center, margin, w - margin) : w / 2
      const y = side ? ground - sz * 0.75 : ground - sz - space / 2
      calligraphy(s, x, y, size, since)
    }
    c.restore()
    fighters()
    impact(s, tx, ty, sz, since)
    if (big) {
      const below = view.verseBelow
      const size = Math.min(w * 0.201, below ? h * 0.174 : sz * 0.49)
      const y = below ? h * 0.88 : 69 * u + size * 0.62
      c.save()
      c.globalAlpha = opacity
      if (below) {
        c.fillStyle = wash(ground, h * 0.94, '#05122a00', '#05122af5')
        c.fillRect(-w, ground, w * 3, h - ground + 20 * u)
      }
      inscription(s, w, y, size, since, below)
      c.restore()
    }
  }
}
