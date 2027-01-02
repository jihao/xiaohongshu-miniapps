const test = require('node:test')
const assert = require('node:assert/strict')
const { Match, roster, directions, maxHp } = require('./web/arcade.js')
// Script both fighters in combat tests without the CPU changing their inputs.
function spar(left, right, emit) {
  const m = new Match(left, right, 'cpu', emit)
  m.ai = () => {}
  return m
}
function advance(m, seconds) {
  for (let i = 0; i < Math.round(120 * seconds); i++) m.tick(1 / 120)
}
test('both fighters start with 180 HP and a full D takes one quarter of the bar', () => {
  const m = spar(0, 1)
  assert.deepEqual(m.p.map((a) => a.hp), [180, 180])
  m.p[0].mp = 200
  m.press(0, 'D')
  advance(m, 2.6)
  assert.equal(m.p[1].hp, 135)
  assert.equal(m.winner, null)
})

test('healing caps at full health and a practice knockout refills the entire bar', () => {
  const m = new Match(4, 1, 'practice')
  const [a, b] = m.p
  a.hp = maxHp - 1
  a.x = b.x - 12
  m.press(0, 'A')
  advance(m, 0.6)
  assert.equal(a.hp, maxHp)
  b.hp = 1
  m.press(0, 'A')
  advance(m, 0.6)
  assert.equal(b.hp, maxHp)
  assert.equal(m.winner, null)
})

test('all ten fighters can play either side, including mirror matches', () => {
  assert.equal(roster.length, 10)
  for (const a of roster)
    for (const b of roster) {
      const m = spar(a.id, b.id)
      assert.deepEqual(
        m.p.map((p) => p.spec),
        [a, b]
      )
      m.dir(0, 'right')
      m.dir(1, 'left')
      advance(m, 0.68)
      assert.ok(m.p[1].x - m.p[0].x >= 11.999)
      m.dir(0, '')
      m.dir(1, '')
      m.press(1, 'A')
      advance(m, 0.38)
      assert.equal(m.p[0].hp, maxHp - b.basics[0].damage[0] * b.basics[0].count)
    }
})
test('40 directional moves work on both sides and holding back mitigates each hit', () => {
  assert.equal(new Set(roster.flatMap((a) => a.moves.map((m) => m.name))).size, 40)
  for (const a of roster)
    for (const side of [0, 1])
      for (const guard of [true, false]) {
        directions.forEach((dir, index) => {
          const m = spar(a.id, a.id)
          // Back against the wall so retreat cannot move the defender out of range.
          m.p[0].x = side ? 0 : 80
          m.p[1].x = side ? 20 : 100
          const move = a.moves[index]
          if (guard) m.dir(1 - side, side ? 'left' : 'right')
          m.dir(side, dir)
          m.press(side, 'A')
          m.dir(side, '')
          assert.equal(m.p[side].action.name, move.name)
          advance(m, 2.1)
          const per = guard ? Math.round(0.35 * move.damage) : move.damage
          assert.equal(m.p[1 - side].hp, maxHp - per * move.count, move.name)
          assert.equal(m.p[side].action, null)
        })
      }
})
test('each super consumes meter, resolves its hits once and only ends the match after launch', () => {
  assert.equal(new Set(roster.flatMap((a) => a.supers)).size, 20)
  for (const a of roster)
    for (const key of ['C', 'D'])
      for (const side of [0, 1]) {
        const events = []
        const m = spar(a.id, a.id, (type) => events.push(type))
        m.p[side].mp = 200
        m.p[1 - side].hp = key === 'C' ? 28 : 45
        m.press(side, key)
        assert.equal(m.p[side].mp, key === 'C' ? 100 : 0)
        advance(m, 1.8)
        assert.equal(m.t, 0)
        assert.equal(m.winner, null)
        assert.equal(m.p[1 - side].hp, 0)
        const total = key === 'C' ? 8 : a.name === '语文' ? 10 : 4
        assert.equal(events.filter((k) => k === 'hit').length, total - 1)
        assert.equal(m.p[side].combo, total)
        assert.equal(events.filter((k) => k === 'smash').length, 1)
        advance(m, 0.81)
        assert.equal(m.winner, side)
        assert.equal(m.cinema, null)
      }
})
test('calligraphy lands eight hits for 草 and ten for 学海无涯 with 2.51 s recovery', () => {
  for (const [key, beats, damage] of [
    ['C', [0.52, 0.66, 0.8, 0.94, 1.08, 1.22, 1.36, 1.64], [2, 2, 2, 2, 2, 2, 2, 14]],
    ['D', [0.36, 0.51, 0.63, 0.75, 0.88, 0.97, 1.06, 1.24, 1.38, 1.58],
      [2, 3, 2, 2, 3, 2, 3, 2, 2, 24]]
  ]) {
    const m = spar(2, 1)
    m.p[0].mp = 200
    m.press(0, key)
    let hp = maxHp
    beats.forEach((beat, i) => {
      m.tick(beat - 0.001 - m.cinema.time)
      assert.equal(m.p[1].hp, hp)
      m.tick(0.002)
      hp -= damage[i]
      assert.equal(m.p[1].hp, hp)
      assert.equal(m.cinema.index, i + 1)
    })
    m.tick(2.509 - m.cinema.time)
    assert.ok(m.cinema)
    m.tick(0.002)
    assert.equal(m.cinema, null)
    assert.equal(m.p[1].hp, hp)
  }
})
test('墨海吞天 keeps standard D damage and defender meter with or without guard', () => {
  for (const guard of [false, true]) {
    const m = spar(2, 1)
    const [a, b] = m.p
    a.mp = 200
    if (guard) m.dir(1, 'right')
    m.press(0, 'D')
    m.tick(1.6)
    const damage = guard ? 17 : 45
    assert.equal(b.hp, maxHp - damage)
    assert.ok(Math.abs(b.mp - (100 + damage * 1.45 + 8)) < 1e-9)
    assert.equal(a.combo, guard ? 0 : 10)
  }
})
test('not enough meter never locks the fight and guarding a super reduces damage', () => {
  const m = spar(1, 2)
  m.press(0, 'D')
  assert.equal(m.cinema, null)
  assert.equal(m.p[0].mp, 100)
  m.dir(1, 'right')
  m.press(0, 'C')
  assert.equal(m.cinema.blocked, true)
  advance(m, 2.7)
  assert.equal(m.p[1].hp, maxHp - 12)
  assert.equal(m.p[1].guard, false)
  assert.ok(m.p[1].x > 75)
  assert.equal(m.p[0].mp, 0)
  m.dir(1, '')
  advance(m, 0.5)
  assert.equal(m.p[1].guard, false)
})
test('a delayed trap can miss, jumping does not cancel a directional command, and the air state clears', () => {
  const m = spar(1, 0)
  m.dir(0, 'down')
  m.press(0, 'A')
  m.dir(1, 'right')
  advance(m, 0.9)
  assert.equal(m.p[1].hp, maxHp)
  m.dir(0, 'up')
  advance(m, 0.25)
  assert.ok(m.p[0].jump > 0)
  m.press(0, 'A')
  assert.equal(m.p[0].action.kind, 'rise')
  advance(m, 1)
  assert.equal(m.p[0].jump, 0)
})
test('training mode allows consecutive D sequences with no timer or meter wait', () => {
  const m = new Match(4, 1, 'practice')
  for (let i = 0; i < 3; i++) {
    m.press(0, 'D')
    advance(m, 2.8)
    assert.equal(m.p[0].mp, 200)
    assert.equal(m.p[1].hp, maxHp)
  }
  advance(m, 61)
  assert.equal(m.winner, null)
})
test('AI opponents attack and can finish a bout without user input', () => {
  for (const a of roster) {
    const m = new Match(0, a.id)
    advance(m, 80)
    assert.equal(m.winner, 1, a.name)
    assert.ok(m.p[1].x - m.p[0].x >= 11.999)
  }
})

test('A punches, B kicks regardless of stick position, with distinct timing and reach', () => {
  for (const side of [0, 1])
    for (const dir of ['', ...directions]) {
      const m = spar(0, 1)
      m.p[0].x = 53
      m.press(side, 'A')
      assert.equal(m.p[side].action.kind, 'punch')
      advance(m, 0.4)
      assert.equal(m.p[1 - side].hp, maxHp)
      m.dir(side, dir)
      m.press(side, 'B')
      m.press(side, 'B', false)
      assert.equal(m.p[side].action.kind, 'kick')
      assert.equal(m.p[side].guard, false)
      advance(m, 0.1)
      assert.equal(m.p[1 - side].hp, maxHp)
      advance(m, 0.1)
      assert.equal(m.p[1 - side].hp, maxHp - 10)
      advance(m, 0.45)
      assert.equal(m.p[side].action, null)
    }
})
test('back walks, braces only for an incoming attack and resumes retreat on both sides', () => {
  for (const side of [0, 1]) {
    const m = spar(0, 1)
    const d = m.p[side],
      a = m.p[1 - side]
    m.dir(side, side ? 'right' : 'left')
    advance(m, 0.18)
    assert.equal(d.guard, false)
    assert.ok((d.x - (side ? 75 : 25)) * d.face < 0)
    a.x = d.x + 16 * d.face
    const before = d.x
    m.press(1 - side, 'B')
    advance(m, 0.1)
    assert.equal(d.guard, true)
    advance(m, 0.12)
    assert.equal(d.hp, maxHp - 4)
    assert.ok(Math.abs(d.x - before) < 2)
    advance(m, 0.3)
    assert.equal(d.guard, false)
    assert.ok((d.x - before) * d.face < 0)
  }
})
test('release back before contact or attack from retreat to drop guard', () => {
  for (const cancel of ['release', 'attack']) {
    const m = spar(1, 2)
    m.p[0].x = 60
    m.dir(0, 'left')
    m.press(1, 'B')
    advance(m, 0.09)
    assert.ok(m.p[0].guard)
    if (cancel === 'release') m.dir(0, '')
    else m.press(0, 'B')
    advance(m, 0.12)
    assert.equal(m.p[0].hp, maxHp - 8)
  }
})
test('both sides double tap toward or away, repeated held input and late taps stay at regular speed', () => {
  for (const side of [0, 1])
    for (const dir of ['left', 'right']) {
      const step = (wait, neutral) => {
        const m = spar(0, 1),
          a = m.p[side]
        m.dir(side, dir)
        advance(m, 0.025)
        if (neutral) m.dir(side, '')
        advance(m, wait)
        const start = a.x
        m.dir(side, dir)
        advance(m, 0.1)
        return Math.abs(a.x - start)
      }
      const forward = dir === (side ? 'left' : 'right')
      const walk = step(0.05, false)
      assert.ok(Math.abs(walk - (forward ? 7.2 : 5.7)) < 0.01)
      assert.ok(Math.abs(step(0.3, true) - walk) < 0.01)
      const dash = step(0.05, true)
      assert.ok(Math.abs(dash - (forward ? 12 : 10.4)) < 0.01)
      assert.ok(dash > walk * 1.6)
    }
})
test('ground steps reverse with travel and settle at neutral or against a wall', () => {
  for (const side of [0, 1]) {
    const m = spar(0, 1)
    const a = m.p[side]
    const forward = side ? 'left' : 'right'
    const back = side ? 'right' : 'left'
    m.dir(side, forward)
    advance(m, 0.1)
    assert.ok(a.stride > 0 && a.stride < 0.5)
    assert.equal(a.stepWeight, 1)
    const phase = a.stride
    m.dir(side, back)
    advance(m, 0.05)
    assert.ok(a.stride < phase)
    m.dir(side, '')
    const stop = a.x
    advance(m, 0.05)
    assert.ok(a.stepWeight > 0 && a.stepWeight < 1)
    advance(m, 0.1)
    assert.equal(a.x, stop)
    assert.equal(a.stepWeight, 0)
    m.dir(side, back)
    advance(m, 0.1)
    assert.ok(a.stride > 0.5)
    advance(m, 1)
    assert.equal(a.walk, 0)
    assert.equal(a.stepWeight, 0)
    assert.equal(a.stride, 0)
  }
})
test('a quick double tap can return to neutral, be interrupted, and never pushes through the opponent', () => {
  const m = spar(0, 1)
  m.dir(0, 'right')
  m.dir(0, '')
  m.dir(0, 'right')
  m.dir(0, '')
  advance(m, 0.1)
  assert.ok(m.p[0].x > 32)
  m.press(0, 'B')
  const x = m.p[0].x
  advance(m, 0.5)
  assert.equal(m.p[0].x, x + 6) // Only the flying kick's own step survives.
  m.dir(0, 'right')
  m.dir(0, '')
  m.dir(0, 'right')
  advance(m, 1)
  assert.equal(m.p[0].x, m.p[1].x - 12)
})

test('a missed attack does not pin a retreating opponent, and a projectile stops retreat at contact', () => {
  const m = spar(0, 2)
  m.p[1].x = 80
  m.dir(0, 'left')
  m.press(1, 'A')
  advance(m, 0.16)
  assert.ok(m.p[0].x < 21)
  assert.equal(m.p[0].guard, false)
  advance(m, 0.2)
  m.dir(1, 'left')
  m.press(1, 'A')
  m.dir(1, '')
  advance(m, 1.3)
  assert.equal(m.p[0].hp, maxHp - 5)
  assert.equal(m.p[0].guard, false)
})
test('pausing or reversing a dash clears momentum and any pending tap', () => {
  const m = spar(1, 1)
  m.dir(0, 'right')
  m.dir(0, '')
  m.dir(0, 'right')
  advance(m, 0.04)
  m.dir(0, 'left')
  assert.equal(m.p[0].dash, 0)
  m.dir(0, '')
  m.dir(0, 'left')
  m.clearInput(0)
  const x = m.p[0].x
  advance(m, 0.25)
  assert.equal(m.p[0].x, x)
  m.dir(0, 'left')
  assert.equal(m.p[0].dash, 0)
})

function pair(id, gap = 12, side = 0) {
  const m = spar(id, id)
  m.p[0].x = 50 - gap / 2
  m.p[1].x = 50 + gap / 2
  const a = m.p[side],
    b = m.p[1 - side]
  function hit(key, delay = 0.85) {
    m.press(side, key)
    advance(m, delay)
  }
  return { m, a, b, hit }
}
test('ink reaches the biology opponent at 51.4, including a marked sweep, on either side', () => {
  for (const side of [0, 1]) {
    for (const mode of ['cpu', 'practice']) {
      const m = new Match(side ? 4 : 2, side ? 2 : 4, mode)
      m.ai = () => {}
      m.p[0].x = 38.6
      m.p[1].x = 90
      const a = m.p[side],
        b = m.p[1 - side]
      m.press(side, 'A')
      advance(m, 0.45)
      assert.equal(b.hp, maxHp - 5)
      assert.equal(a.mark, '墨印')
      m.press(side, 'B')
      advance(m, 0.8)
      assert.equal(b.hp, maxHp - 5 - 8 - 5)
      assert.equal(a.mark, '')
    }
  }
})

test('each basic reaches its listed limit, but misses just beyond it', () => {
  for (const f of roster)
    for (const side of [0, 1])
      for (const [index, skill] of f.basics.entries())
        for (const extra of [0, 0.1]) {
          const gap = skill.range + (skill.leap || 0) + extra
          const { m, b } = pair(f.id, gap, side)
          m.press(side, index ? 'B' : 'A')
          advance(m, skill.wind + 0.02)
          assert.equal(b.hp < maxHp, extra === 0, skill.name + ' at ' + gap)
        }
})

test('the ink sweep checks distance at contact and a back guard stops the mark', () => {
  const { m, b, hit } = pair(2, 51.4)
  m.press(0, 'B')
  advance(m, 0.1)
  b.x = m.p[0].x + 56.1
  advance(m, 0.08)
  assert.equal(b.hp, maxHp)
  b.x = m.p[0].x + 51.4
  advance(m, 0.35)
  assert.equal(b.hp, maxHp)
  m.dir(1, 'right')
  hit('A', 0.16)
  assert.equal(b.hp, maxHp - 2)
  assert.equal(m.p[0].mark, '')
})

test('all 20 normals land from both sides, miss at a distance, and respect back guard', () => {
  assert.equal(new Set(roster.flatMap((f) => f.basics.map((s) => s.name))).size, 20)
  for (const f of roster)
    for (const side of [0, 1])
      for (const key of ['A', 'B']) {
        const { m, a, b, hit } = pair(f.id, 12, side)
        const skill = f.basics[key === 'A' ? 0 : 1]
        hit(key, 1.2)
        assert.ok(b.hp < maxHp, skill.name)
        assert.equal(a.action, null)
        const far = pair(f.id, Math.max(44, skill.range + 1), side)
        far.hit(key, 1.2)
        assert.equal(far.b.hp, maxHp, skill.name)
        const g = pair(f.id, 12, side)
        g.a.hp = maxHp - 20
        g.m.dir(1 - side, side ? 'left' : 'right')
        g.hit(key, 1.2)
        const damage = key === 'A' ? skill.damage[0] : skill.damage
        assert.equal(g.b.hp, maxHp - skill.count * Math.max(1, Math.round(damage * 0.35)), skill.name)
        assert.equal(g.a.hp, maxHp - 20)
        assert.equal(g.a.stacks, 0)
        assert.equal(g.b.root, 0)
        assert.equal(g.a.dx, 0)
        assert.equal(g.b.dx, 0)
      }
})
test('PE launches on the third punch and follows in the air', () => {
  const { a, b, hit } = pair(0)
  hit('A', 0.34)
  hit('A', 0.34)
  hit('A', 0.31)
  assert.equal(a.chain, 3)
  assert.ok(b.jump > 0.25)
  hit('B', 0.25)
  assert.equal(b.hp, maxHp - 29)
})
test('math kick sets up a ruler-tip bonus at both ends of its reach', () => {
  for (const gap of [12, 25]) {
    const { a, b, hit } = pair(1, gap)
    hit('B', 0.58)
    assert.ok(Math.abs(b.x - a.x - 19) < 1)
    hit('A')
    assert.equal(b.hp, maxHp - 18)
  }
})
test('ink, paint and reagent expire, require real hits and are consumed by B', () => {
  for (const [id, damage] of [
    [2, 13],
    [3, 10],
    [7, 15]
  ]) {
    const { a, b, hit, m } = pair(id)
    hit('A', 0.4)
    assert.equal(a.stacks, 1)
    const before = b.hp
    hit('B', 1.2)
    assert.equal(before - b.hp, damage)
    assert.equal(a.stacks, 0)
    a.x = b.x - 12
    hit('A', 0.5)
    advance(m, 3)
    assert.equal(a.stacks, 0)
    const guarded = pair(id)
    guarded.hit('A', 0.45)
    guarded.m.dir(1, 'right')
    guarded.hit('B')
    assert.equal(guarded.a.stacks, 1)
    assert.equal(guarded.b.hp, maxHp - guarded.a.spec.basics[0].damage[0] - 3)
  }
})
test('art mixes three colours into a longer kick and chemistry blast can be guarded separately', () => {
  const art = pair(3)
  for (let i = 0; i < 3; i++) art.hit('A', 0.35)
  assert.equal(art.a.stacks, 3)
  art.b.dx = 0
  art.b.x = art.a.x + 34
  art.hit('B')
  assert.equal(art.b.hp, maxHp - 29)
  const chem = pair(7)
  chem.hit('A', 0.4)
  chem.hit('B', 0.27)
  assert.equal(chem.b.hp, maxHp - 13)
  chem.m.dir(1, 'right')
  advance(chem.m, 0.5)
  assert.equal(chem.b.hp, maxHp - 15)
})
test('biology drains and roots, geography pushes and punishes at the wall, physics pulls then repels', () => {
  const bio = pair(4)
  bio.a.hp = maxHp - 12
  bio.hit('A', 0.45)
  assert.equal(bio.a.hp, maxHp - 10)
  bio.hit('B', 0.34)
  assert.ok(bio.b.root > 0)
  const geo = pair(5, 30)
  geo.hit('B')
  assert.ok(geo.b.x > 82)
  geo.a.x = 84
  geo.b.x = 100
  geo.hit('A')
  assert.equal(geo.b.hp, maxHp - 20)
  const physics = pair(6, 24)
  physics.hit('A', 0.48)
  assert.ok(physics.b.x - physics.a.x <= 16)
  physics.hit('B')
  assert.ok(physics.b.x - physics.a.x > 31)
  assert.equal(physics.b.hp, maxHp - 18)
})
test('music strikes in two and three beats, English recoils away after kicking', () => {
  const music = pair(8)
  music.hit('A', 0.46)
  assert.equal(music.a.combo, 2)
  music.hit('B', 0.9)
  assert.equal(music.a.combo, 5)
  assert.equal(music.b.hp, maxHp - 18)
  const english = pair(9)
  english.hit('B', 0.28)
  assert.ok(english.a.jump > 0)
  advance(english.m, 0.4)
  assert.ok(english.a.x < 34)
})

test('ink and reagent only spend extra recovery on a confirmed first hit', () => {
  for (const id of [2, 7])
    for (const outcome of ['miss', 'guard', 'hit']) {
      const { a, b, m, hit } = pair(id)
      hit('A', 0.4)
      if (outcome === 'miss') {
      a.x = 12
      b.x = a.x + a.spec.basics[1].range + 1
    }
      if (outcome === 'guard') m.dir(1, 'right')
      const kick = a.spec.basics[1]
      hit('B', kick.wind + kick.recovery + 0.055)
      assert.equal(!!a.action, outcome === 'hit')
      assert.equal(a.stacks, outcome === 'hit' ? 0 : 1)
    }
})
test('low kicks can be jumped and cannot hit the ground from the top of a jump', () => {
  for (const id of [2, 4, 5])
    for (const jumper of [0, 1]) {
      const { m, b, hit } = pair(id)
      m.dir(jumper, 'up')
      advance(m, 0.32)
      m.dir(jumper, '')
      hit('B')
      assert.equal(b.hp, maxHp)
    }
})
test('a full paint combo reaches farther on both sides and the next kick loses its colours', () => {
  for (const side of [0, 1]) {
    const { a, b, hit } = pair(3, 12, side)
    for (let i = 0; i < 3; i++) hit('A', 0.34)
    b.dx = 0
    b.x = a.x + a.face * 34
    hit('B')
    assert.equal(b.hp, maxHp - 29)
    b.x = a.x + a.face * 34
    hit('B')
    assert.equal(b.hp, maxHp - 29)
  }
})
test('no reagent blast after an interruption or a super reset', () => {
  for (const key of ['A', 'C']) {
    const { m, a, b, hit } = pair(7)
    hit('A', 0.4)
    hit('B', 0.27)
    m.press(1, key)
    advance(m, 3)
    assert.equal(a.action, null)
    assert.equal(b.hp, maxHp - 13)
    assert.equal(a.stacks, 0)
  }
})
