'use strict'

// Landmarks on the neutral frames, in source pixels. The PE sheet alone
// faces right. Each leg has its own knee height, ankle height and shoe pivot.
const Footwork = (() => {
  // split, hip line, left leg, right leg
  const joints = [
    [177, 259, [293, 361, 61], [287, 360, 282]],
    [200, 264, [312, 384, 58], [327, 397, 337]],
    [202, 193, [220, 282, 91], [229, 285, 308]],
    [165, 202, [221, 263, 93], [234, 271, 302]],
    [203, 201, [224, 264, 94], [235, 270, 304]],
    [203, 210, [231, 267, 92], [236, 279, 303]],
    [205, 201, [222, 269, 96], [237, 273, 310]],
    [202, 195, [223, 253, 96], [236, 267, 306]],
    [213, 185, [213, 281, 103], [220, 281, 297]],
    [228, 198, [224, 280, 107], [236, 282, 301]]
  ]

  // The stance foot cancels the travel of the hips. The other foot pushes
  // off, passes the body and touches down at the same ground speed.
  function foot(phase, span, height) {
    const p = phase * 2
    if (p >= 1) return { x: (1.5 - p) * span, lift: 0, pitch: 0 }
    const arc = Math.sin(Math.PI * p)
    return {
      x: (2 * p * p * (3 - 2 * p) - p - 0.5) * span,
      lift: height * arc * arc,
      pitch: Math.sin(2 * Math.PI * p) * 0.09
    }
  }

  function draw(c, a, frame, x, ground, size, unitWidth) {
    const id = a.spec.id
    const [img, [sx, sy, w, h], base] = frame(id, 0)
    const [split, hip, left, right] = joints[id]
    const facing = id ? -1 : 1
    const weight = a.stepWeight
    const scale = size / base
    const fast = !!a.dash
    const span = Math.min(unitWidth * a.stepLength / (2 * size), fast ? 0.24 : 0.19)
    const rise = fast ? 0.09 : 0.062
    const phase = a.stride
    const wave = Math.sin(phase * 2 * Math.PI)
    const hipY = (0.014 - wave * wave * (fast ? 0.039 : 0.028)) * base * weight
    const hipX = (0.012 * a.lean - wave * 0.012) * facing * base * weight
    const lean = (a.lean * (fast ? 0.14 : 0.067) + wave * 0.025) * facing * weight

    c.save()
    c.translate(x, ground)
    c.scale(a.face * facing * scale, scale)
    c.translate(-w / 2, 4 - h)

    // Keep the edges of consecutive segments coincident as the knee bends.
    function segment(l, r, top, bottom, dx, dy, endX, endY) {
      const length = bottom - top
      c.save()
      c.translate(l + dx, top + dy)
      c.transform(1, 0, (endX - dx) / length, 1 + (endY - dy) / length, 0, 0)
      c.drawImage(img, sx + l, sy + top, r - l, length + 1, 0, 0, r - l, length + 1)
      c.restore()
    }
    function leg(side, l, r, [knee, ankle, pivot]) {
      const front = side === facing
      const step = foot(front ? phase : (phase + 0.5) % 1, span, rise)
      const lift = step.lift * base * weight
      const dx = (facing * step.x - side * span * 0.31) * base * weight
      const kneeX = hipX * 0.36 + dx * 0.64 + facing * lift * (front ? 0.58 : 0.32)
      const kneeY = hipY * 0.55 - lift * 0.73
      segment(l, r, hip, knee, hipX, hipY, kneeX, kneeY)
      segment(l, r, knee, ankle, kneeX, kneeY, dx, -lift)
      c.save()
      c.translate(pivot + dx, ankle - lift)
      c.rotate(step.pitch * weight * facing)
      c.drawImage(img, sx + l, sy + ankle - 3, r - l, h - ankle + 3,
        l - pivot, -3, r - l, h - ankle + 3)
      c.restore()
    }
    leg(-1, 0, split, left)
    leg(1, split, w, right)
    // Carry the guard over the hips without tipping the planted shoe.
    segment(0, w, 0, hip, hipX + hip * lean, hipY, hipX, hipY)
    c.restore()
  }
  return { draw, foot }
})()
if (typeof module !== 'undefined') module.exports = Footwork
