const test = require('node:test')
const assert = require('node:assert/strict')
const Duel = require('./web/duel.js')

function advance(d, t) {
  for (let n = 0; d.t < t && !d.result && !d.guide; n++) {
    assert.ok(n < 8000, 'simulation stopped')
    d.tick(1 / 120)
  }
}
function sequence(commands, shots = 2) {
  const d = new Duel(false)
  d.shots = shots
  for (const [t, k] of commands) {
    advance(d, t)
    d.input(k)
  }
  return d
}
test('tutorial holds twice without spending time', () => {
  const d = new Duel(true)
  d.input('rush')
  advance(d, 6)
  assert.equal(d.guide, 'catch')
  d.input('catch')
  advance(d, 6)
  assert.equal(d.guide, 'hit')
  assert.equal(d.t, 0)
  d.press()
  advance(d, 0.4)
  assert.equal(d.enemy, 82)
  assert.equal(d.spikes, 1)
})
test('rush interrupts drawing then two punches', () => {
  const d = sequence([
    [0.3, 'rush'],
    [0.62, 'hit'],
    [0.82, 'hit']
  ])
  assert.equal(d.enemy, 84)
  assert.equal(d.shots, 2)
})
test('outbound spike cancels shoulder and return', () => {
  const d = sequence([
    [1.18, 'catch'],
    [1.58, 'hit']
  ])
  advance(d, 3)
  assert.deepEqual([d.enemy, d.hp], [82, 100])
})
test('two sidesteps then intercept the return', () => {
  const d = sequence([
    [1.2, 'back'],
    [1.84, 'back'],
    [2.45, 'catch'],
    [2.82, 'hit']
  ])
  advance(d, 3.3)
  assert.deepEqual([d.enemy, d.hp], [70, 100])
})
test('miss, take shoulder, then save the return', () => {
  const d = sequence([
    [2.48, 'catch'],
    [2.93, 'hit']
  ])
  advance(d, 3.4)
  assert.deepEqual([d.enemy, d.hp], [70, 82])
})
test('timeout, overtime, loss and victory', () => {
  const d = new Duel(false)
  d.enemy = 64
  d.t = 44.99
  advance(d, 46)
  assert.equal(d.result, 'win')
  const e = new Duel(false)
  e.t = 44.99
  advance(e, 46)
  assert.equal(e.extra, true)
  assert.equal(e.result, 'loss')
  const f = new Duel(false)
  advance(f, 46)
  assert.equal(f.result, 'loss')
  const g = new Duel(false)
  g.enemy = 4
  g.x = g.y - 11
  g.input('hit')
  assert.equal(g.result, 'win')
})
test('overdraw is optional, cancellable and interruptible', () => {
  for (const mode of ['full', 'cancel', 'interrupted']) {
    const d = new Duel(false)
    d.enemy = 25
    d.press()
    advance(d, mode === 'interrupted' ? 1.4 : 0.83)
    if (mode === 'cancel') d.input('back')
    d.release(false)
    assert.equal(d.result, mode === 'full' ? 'sick' : '')
    assert.equal(d.hold, null)
  }
})
test('a tap punches, but releasing at the start of charging cancels without punching', () => {
  for (const frames of [29, 30]) {
    const d = new Duel(false)
    d.enemy = 25
    d.x = d.y - 11
    d.press()
    for (let i = 0; i < frames; i++) d.tick(1 / 120)
    d.release(false)
    assert.equal(d.enemy, frames === 29 ? 21 : 25)
  }
})
test('a single press during punch recovery counts from contact, including hit stop', () => {
  for (const frames of [95, 96]) {
    const d = new Duel(false)
    d.x = d.y - 11
    d.enemy = 29
    d.press()
    assert.equal(d.enemy, 25)
    assert.ok(d.freeze > 0 && d.t < d.lock)
    d.press()
    for (let i = 0; i < frames; i++) d.tick(1 / 120)
    d.release(false)
    assert.equal(d.result, frames === 96 ? 'sick' : '')
    assert.equal(d.enemy, frames === 96 ? 0 : 25)
    assert.equal(d.hold, null)
  }
})
test('intercepting a ruler clears a held press and reserves the next punch for the spike', () => {
  const d = sequence([[1.18, 'catch']])
  d.enemy = 25
  d.press()
  advance(d, 1.35)
  assert.equal(d.ai, 'set')
  assert.equal(d.hold, null)
  d.press()
  assert.equal(d.ai, 'spike')
  assert.equal(d.hold, null)
})
test('ending on an active projectile clears the attack and its HUD cue', () => {
  for (const ending of ['win', 'sick', 'loss']) {
    const d = new Duel(false)
    d.hp = 10
    d.enemy = 4
    advance(d, 0.77)
    assert.equal(d.ai, 'flight')
    if (ending === 'loss') advance(d, 2)
    else d.deal(4, ending === 'win' ? 'hit' : 'power')
    assert.equal(d.ai, 'over')
    assert.equal(d.result, ending)
    assert.equal(d.ball, null)
    assert.equal(d.intercept, false)
  }
})

test('full bouts reach both wins through player inputs alone', () => {
  for (const usePower of [false, true]) {
    const d = new Duel(true)
    d.input('catch')
    d.input('hit')
    for (let i = 0; !d.result && i < 6000; i++) {
      if (usePower && d.ready) {
        if (d.hold === null) {
          assert.ok(d.t < d.lock, 'press immediately when the fifth spike lands')
          d.press()
          assert.notEqual(d.hold, null, 'start charging without retrying')
        }
        if (d.charging > 0.86) d.release(false)
      } else if (d.ai === 'set' && d.t - d.begin > 0.2) {
        d.input('hit')
      } else if (d.intercept && d.t - d.begin > 0.49) {
        d.input('catch')
      }
      d.tick(1 / 120)
    }
    assert.equal(d.result, usePower ? 'sick' : 'win')
    assert.equal(d.spikes, usePower ? 5 : 6)
    assert.equal(d.hp, 100)
  }
})

test('finisher closes the actual gap, holds contact, then launches the opponent', () => {
  const finish = require('./web/finisher.js')
  for (const gap of [0.56, 1.3, 3.2]) {
    const start = finish(0, gap)
    const dash = finish(finish.swing - 0.04, gap)
    const hit = finish(finish.hit, gap)
    const stop = finish(finish.hit + 0.1, gap)
    const launch = finish(finish.hit + 0.36, gap)
    assert.equal(start.player, -gap)
    assert.equal(dash.pose, 3)
    assert.ok(dash.player < hit.player)
    assert.equal(hit.pose, 1)
    assert.equal(hit.player + 0.62, hit.enemy)
    assert.equal(stop.player, hit.player)
    assert.equal(stop.enemy, hit.enemy)
    assert.equal(stop.lift, 0)
    assert.ok(launch.enemy > hit.enemy && launch.lift > 0)
    assert.ok(launch.turn > 0)
    assert.ok(finish.mountain > finish.hit + 0.36 && finish.end > finish.mountain)
  }
})

test('arena camera and punch move continuously, pause for 120 ms, then reveal the ridge', () => {
  const finish = require('./web/finisher.js')
  const at = (t) => finish(t, 2.4)
  assert.equal(at(0).zoom, 1)
  assert.equal(at(0).pullback, 0)
  assert.ok(at(finish.hit - 0.06).extension > 0 && at(finish.hit - 0.06).extension < 1)
  const contact = at(finish.hit)
  assert.equal(contact.extension, 1)
  assert.deepEqual(at(finish.hit + 0.119), contact)
  assert.ok(at(finish.hit + 0.121).lift > 0)
  assert.ok(at(finish.mountain).zoom < 1)
  assert.ok(at(finish.mountain).ridge > 0.9)
  assert.equal(at(finish.mountain).split, 0)
  assert.ok(at(finish.mountain + 0.45).split > 0)
  assert.equal(at(finish.end).split, 1)
  assert.equal(at(finish.end).lift, 0)
  let prior = at(0)
  for (let ms = 1; ms <= finish.end * 1000; ms++) {
    const current = at(ms / 1000)
    for (const key of [
      'zoom',
      'player',
      'enemy',
      'turn',
      'extension',
      'lift',
      'pullback',
      'ridge',
      'split'
    ])
      assert.ok(Math.abs(current[key] - prior[key]) < 0.025, key + ' jumps at ' + ms)
    prior = current
  }
})

test('all nine opponents can be beaten with movement and normal punches alone', () => {
  const { teachers } = require('./web/teachers.js')
  assert.equal(teachers.length, 9)
  for (const teacher of teachers) {
    const d = new Duel(false, null, teacher.id)
    const attacks = new Set()
    for (let i = 0; i < 6000 && !d.result; i++) {
      if (i % 25 === 0) {
        if (d.y - d.x > 13 && !d.airborne) d.input('rush')
        else {
          d.press()
          d.release(false)
        }
      }
      d.tick(1 / 120)
      if (d.ai === 'shot' || d.ai === 'strike') attacks.add(d.skill.id)
      assert.ok(d.x >= 0 && d.y <= 100 && d.y - d.x >= 9.99, teacher.id)
    }
    assert.equal(d.result, 'win', teacher.id)
    assert.equal(d.spikes, 0)
    if (!d.math) assert.ok(attacks.size >= 2, teacher.id + ' needs a chance to fight back')
  }
})
test('guard cuts special damage, supports a held button, and yields to attacks', () => {
  const d = new Duel(false)
  d.input('defend')
  advance(d, 1.4)
  assert.equal(d.hp, 96)
  assert.equal(d.defending, true)
  d.lowerGuard()
  d.hurt(16, 'return')
  assert.equal(d.hp, 80)
  advance(d, 1.8)
  d.input('defend')
  d.lowerGuard()
  assert.equal(d.defending, true)
  d.input('hit')
  assert.equal(d.defending, false)
  assert.equal(d.move, 'hit')
})
test('the extra teachers use every move, can hurt guard and can be intercepted', () => {
  const { teachers } = require('./web/teachers.js')
  for (const teacher of teachers.slice(1)) {
    const d = new Duel(false, null, teacher.id)
    d.input('defend')
    const seen = new Set()
    for (let i = 0; i < 2400 && !d.result; i++) {
      d.tick(1 / 120)
      if (d.skill && ['shot', 'strike'].includes(d.ai)) seen.add(d.skill.id)
    }
    assert.deepEqual([...seen].sort(), teacher.skills.map((m) => m.id).sort(), teacher.id)
    assert.ok(d.hp < 100 && d.hp > 0, teacher.id)
    const e = new Duel(false, null, teacher.id)
    for (let i = 0; i < 1800 && !e.spikes; i++) {
      if (e.intercept) e.input('catch')
      if (e.ai === 'set') e.input('hit')
      e.tick(1 / 120)
    }
    assert.equal(e.spikes, 1, teacher.id)
    advance(e, e.t + 0.5)
    assert.ok(e.enemy < 100, teacher.id)
  }
})
test('art leaves only uncollected suns for biology and zero means a close start', () => {
  const d = new Duel(false, null, 'art')
  assert.equal(d.suns, 2)
  for (let i = 0; i < 2400 && d.suns; i++) {
    if (d.intercept) d.input('catch')
    if (d.ai === 'set') d.input('hit')
    d.tick(1 / 120)
  }
  assert.equal(d.suns, 0)
  const b = new Duel(false, null, 'bio', d.suns)
  assert.ok(b.y - b.x <= 13)
  assert.equal(new Duel(false, null, 'bio').vines, 1)
  assert.equal(new Duel(false, null, 'bio', 2).vines, 2)
})

test('a single guard reduces every listed special and every math follow-up without needing a counter', () => {
  const { teachers } = require('./web/teachers.js')
  for (const t of teachers) {
    const d = new Duel(false, null, t.id)
    const moves = t.skills.concat(
      t.id === 'math'
        ? [
            { id: 'return', damage: 16 },
            { id: 'slap', damage: 9 }
          ]
        : []
    )
    d.input('defend')
    for (const move of moves) {
      const before = d.hp
      d.hurt(move.damage, move.id)
      assert.equal(before - d.hp, Math.round(move.damage * 0.35), move.id)
      assert.ok(d.defending)
      assert.equal(d.guard, 0)
    }
    d.lowerGuard()
    advance(d, 0.8)
    assert.equal(d.defending, false)
  }
})
test('the geography ramp converts a rush and midair punch into a diving hit', () => {
  const d = new Duel(false, null, 'geo')
  advance(d, 0.77)
  d.input('rush')
  assert.ok(d.airborne)
  advance(d, 1)
  d.press()
  advance(d, 1.45)
  assert.equal(d.enemy, 81)
  assert.equal(d.hp, 100)
})
test('weekly record distinguishes study hall from PE and transfers sunlight only after a win', () => {
  const { Schedule } = require('./web/teachers.js')
  const book = new Schedule()
  const d = new Duel(false, null, 'art')
  d.finish('loss')
  book.record(d)
  assert.equal(book.suns, 1)
  d.finish('sick')
  book.record(d)
  assert.equal(book.suns, 2)
  assert.equal(book.saved, 0)
  d.suns = 0
  d.finish('win')
  book.record(d)
  assert.equal(book.suns, 0)
  assert.equal(book.saved, 1)
  const extra = new Duel(false, null, 'music')
  extra.finish('win')
  book.record(extra)
  assert.equal(book.saved, 1)
})
test('a second vine delays the approach by one rush, and paint constrains both fighters', () => {
  for (const vines of [1, 2]) {
    const d = new Duel(false, null, 'bio', vines)
    d.input('rush')
    advance(d, 0.3)
    assert.equal(d.vines, vines - 1)
    assert.equal(d.enemy, vines === 1 ? 94 : 100)
    if (vines === 2) {
      d.input('rush')
      advance(d, 0.63)
      assert.equal(d.enemy, 94)
    }
  }
  const art = new Duel(false, null, 'art')
  art.paint = 20
  art.x = 83
  art.y = 94
  advance(art, 0.05)
  assert.ok(art.y <= 80 && art.y - art.x >= 10)
})
