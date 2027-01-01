'use strict'

// One clock for the two fighters, the lens and the shock wave. All coordinates
// remain relative to the same track. Only particles move during contact.
function finisher(t, gap) {
  const ramp = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)))
  const ease = (a, b) => {
    const p = ramp(a, b)
    return p * p * (3 - 2 * p)
  }
  const wind = ease(0, finisher.step)
  const dash = ease(finisher.step, finisher.hit)
  const reach = 0.62
  const pull = Math.max(0.08, reach + 0.16 - gap)
  const player = t < finisher.hit ? -gap - pull * wind + (gap + pull - reach) * dash : -reach
  const flight = ramp(finisher.hit + 0.12, finisher.land)
  const bounce = ramp(finisher.land, finisher.land + 0.26)
  const pullback = ease(finisher.hit + 0.12, finisher.mountain)
  return {
    player,
    pose: t < finisher.step ? 7 : t < finisher.swing ? 3 : t < 1.58 ? 1 : 0,
    stride: 0.075 * Math.sin(Math.PI * ramp(finisher.step, finisher.swing)),
    extension: ease(finisher.swing, finisher.hit) * (1 - ease(1.02, 1.58)),
    enemy: 0.45 * flight + 0.025 * bounce,
    lift: 3.1 * flight * (1 - flight) + 0.34 * bounce * (1 - bounce),
    turn: 1.1 * Math.sin(Math.PI * flight),
    zoom: 1 + 0.23 * ease(0, finisher.hit) - 0.58 * pullback,
    pullback,
    ridge: ease(0.66, finisher.mountain - 0.06),
    split: ease(finisher.mountain, finisher.mountain + 0.65)
  }
}
finisher.step = 0.11
finisher.swing = 0.32
finisher.hit = 0.48
finisher.mountain = 1.48
finisher.land = 1.63
finisher.end = 2.53

if (typeof module !== 'undefined') module.exports = finisher
