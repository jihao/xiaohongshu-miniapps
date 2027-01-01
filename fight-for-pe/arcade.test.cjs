const test = require('node:test')
const assert = require('node:assert/strict')
const { Match, roster, directions } = require('./web/arcade.js')
function advance(m, seconds) {
  for (let i = 0; i < Math.round(120 * seconds); i++) m.tick(1 / 120)
}
test('all ten fighters can play either side, including mirror matches', () => {
  assert.equal(roster.length, 10)
  for (const a of roster)
    for (const b of roster) {
      const m = new Match(a.id, b.id, 1)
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
      assert.equal(m.p[0].hp, 100 - b.basics[0].damage[0] * b.basics[0].count)
    }
})
test('40 directional moves work on both sides and holding back mitigates each hit', () => {
  assert.equal(new Set(roster.flatMap((a) => a.moves.map((m) => m.name))).size, 40)
  for (const a of roster)
    for (const side of [0, 1])
      for (const guard of [true, false]) {
        directions.forEach((dir, index) => {
          const m = new Match(a.id, a.id, 1)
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
          assert.equal(m.p[1 - side].hp, 100 - per * move.count, move.name)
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
        const m = new Match(a.id, a.id, 1, (type) => events.push(type))
        m.p[side].mp = 200
        m.p[1 - side].hp = key === 'C' ? 28 : 45
        m.press(side, key)
        assert.equal(m.p[side].mp, key === 'C' ? 100 : 0)
        advance(m, 1.8)
        assert.equal(m.t, 0)
        assert.equal(m.winner, null)
        assert.equal(m.p[1 - side].hp, 0)
        assert.equal(events.filter((k) => k === 'hit').length, key === 'C' ? 7 : 3)
        assert.equal(events.filter((k) => k === 'smash').length, 1)
        advance(m, 0.81)
        assert.equal(m.winner, side)
        assert.equal(m.cinema, null)
      }
})
test('not enough meter never locks the fight and guarding a super reduces damage', () => {
  const m = new Match(1, 2, 1)
  m.press(0, 'D')
  assert.equal(m.cinema, null)
  assert.equal(m.p[0].mp, 100)
  m.dir(1, 'right')
  m.press(0, 'C')
  assert.equal(m.cinema.blocked, true)
  advance(m, 2.7)
  assert.equal(m.p[1].hp, 88)
  assert.equal(m.p[1].guard, false)
  assert.ok(m.p[1].x > 75)
  assert.equal(m.p[0].mp, 0)
  m.dir(1, '')
  advance(m, 0.5)
  assert.equal(m.p[1].guard, false)
})
test('a delayed trap can miss, jumping does not cancel a directional command, and the air state clears', () => {
  const m = new Match(1, 0, 1)
  m.dir(0, 'down')
  m.press(0, 'A')
  m.dir(1, 'right')
  advance(m, 0.9)
  assert.equal(m.p[1].hp, 100)
  m.dir(0, 'up')
  advance(m, 0.25)
  assert.ok(m.p[0].jump > 0)
  m.press(0, 'A')
  assert.equal(m.p[0].action.kind, 'rise')
  advance(m, 1)
  assert.equal(m.p[0].jump, 0)
})
test('training mode allows consecutive D sequences with no timer or meter wait', () => {
  const m = new Match(4, 1, 2)
  for (let i = 0; i < 3; i++) {
    m.press(0, 'D')
    advance(m, 2.8)
    assert.equal(m.p[0].mp, 200)
    assert.equal(m.p[1].hp, 100)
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
      const m = new Match(0, 1, 1)
      m.p[0].x = 53
      m.press(side, 'A')
      assert.equal(m.p[side].action.kind, 'punch')
      advance(m, 0.4)
      assert.equal(m.p[1 - side].hp, 100)
      m.dir(side, dir)
      m.press(side, 'B')
      m.press(side, 'B', false)
      assert.equal(m.p[side].action.kind, 'kick')
      assert.equal(m.p[side].guard, false)
      advance(m, 0.1)
      assert.equal(m.p[1 - side].hp, 100)
      advance(m, 0.1)
      assert.equal(m.p[1 - side].hp, 90)
      advance(m, 0.45)
      assert.equal(m.p[side].action, null)
    }
})
test('back walks, braces only for an incoming attack and resumes retreat on both sides', () => {
  for (const side of [0, 1]) {
    const m = new Match(0, 1, 1)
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
    assert.equal(d.hp, 96)
    assert.ok(Math.abs(d.x - before) < 2)
    advance(m, 0.3)
    assert.equal(d.guard, false)
    assert.ok((d.x - before) * d.face < 0)
  }
})
test('release back before contact or attack from retreat to drop guard', () => {
  for (const cancel of ['release', 'attack']) {
    const m = new Match(1, 2, 1)
    m.p[0].x = 60
    m.dir(0, 'left')
    m.press(1, 'B')
    advance(m, 0.09)
    assert.ok(m.p[0].guard)
    if (cancel === 'release') m.dir(0, '')
    else m.press(0, 'B')
    advance(m, 0.12)
    assert.equal(m.p[0].hp, 92)
  }
})
test('both sides double tap toward or away, repeated held input and late taps stay at regular speed', () => {
  for (const side of [0, 1])
    for (const dir of ['left', 'right']) {
      const step = (wait, neutral) => {
        const m = new Match(0, 1, 1),
          a = m.p[side]
        m.dir(side, dir)
        advance(m, 0.025)
        if (neutral) m.dir(side, '')
        advance(m, wait)
        const start = a.x
        m.dir(side, dir)
        advance(m, 0.11)
        return Math.abs(a.x - start)
      }
      const walk = step(0.05, false)
      assert.ok(Math.abs(step(0.3, true) - walk) < 0.01)
      assert.ok(step(0.05, true) > walk * 1.6)
    }
})
test('a quick double tap can return to neutral, be interrupted, and never pushes through the opponent', () => {
  const m = new Match(0, 1, 1)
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
  const m = new Match(0, 2, 1)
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
  assert.equal(m.p[0].hp, 95)
  assert.equal(m.p[0].guard, false)
})
test('pausing or reversing a dash clears momentum and any pending tap', () => {
  const m = new Match(1, 1, 1)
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
  const m = new Match(id, id, 1)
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
test('all 20 normals land from both sides, miss at a distance, and respect back guard', () => {
  assert.equal(new Set(roster.flatMap((f) => f.basics.map((s) => s.name))).size, 20)
  for (const f of roster)
    for (const side of [0, 1])
      for (const key of ['A', 'B']) {
        const { m, a, b, hit } = pair(f.id, 12, side)
        const skill = f.basics[key === 'A' ? 0 : 1]
        hit(key, 1.2)
        assert.ok(b.hp < 100, skill.name)
        assert.equal(a.action, null)
        const far = pair(f.id, 44, side)
        far.hit(key, 1.2)
        assert.equal(far.b.hp, 100, skill.name)
        const g = pair(f.id, 12, side)
        g.a.hp = 80
        g.m.dir(1 - side, side ? 'left' : 'right')
        g.hit(key, 1.2)
        const damage = key === 'A' ? skill.damage[0] : skill.damage
        assert.equal(g.b.hp, 100 - skill.count * Math.max(1, Math.round(damage * 0.35)), skill.name)
        assert.equal(g.a.hp, 80)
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
  assert.equal(b.hp, 71)
})
test('math kick sets up a ruler-tip bonus at both ends of its reach', () => {
  for (const gap of [12, 25]) {
    const { a, b, hit } = pair(1, gap)
    hit('B', 0.58)
    assert.ok(Math.abs(b.x - a.x - 19) < 1)
    hit('A')
    assert.equal(b.hp, 82)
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
    assert.equal(guarded.b.hp, 100 - guarded.a.spec.basics[0].damage[0] - 3)
  }
})
test('art mixes three colours into a longer kick and chemistry blast can be guarded separately', () => {
  const art = pair(3)
  for (let i = 0; i < 3; i++) art.hit('A', 0.35)
  assert.equal(art.a.stacks, 3)
  art.b.dx = 0
  art.b.x = art.a.x + 34
  art.hit('B')
  assert.equal(art.b.hp, 71)
  const chem = pair(7)
  chem.hit('A', 0.4)
  chem.hit('B', 0.27)
  assert.equal(chem.b.hp, 87)
  chem.m.dir(1, 'right')
  advance(chem.m, 0.5)
  assert.equal(chem.b.hp, 85)
})
test('biology drains and roots, geography pushes and punishes at the wall, physics pulls then repels', () => {
  const bio = pair(4)
  bio.a.hp = 88
  bio.hit('A', 0.45)
  assert.equal(bio.a.hp, 90)
  bio.hit('B', 0.34)
  assert.ok(bio.b.root > 0)
  const geo = pair(5, 30)
  geo.hit('B')
  assert.ok(geo.b.x > 82)
  geo.a.x = 84
  geo.b.x = 100
  geo.hit('A')
  assert.equal(geo.b.hp, 80)
  const physics = pair(6, 24)
  physics.hit('A', 0.48)
  assert.ok(physics.b.x - physics.a.x <= 16)
  physics.hit('B')
  assert.ok(physics.b.x - physics.a.x > 31)
  assert.equal(physics.b.hp, 82)
})
test('music strikes in two and three beats, English recoils away after kicking', () => {
  const music = pair(8)
  music.hit('A', 0.46)
  assert.equal(music.a.combo, 2)
  music.hit('B', 0.9)
  assert.equal(music.a.combo, 5)
  assert.equal(music.b.hp, 82)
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
      if (outcome === 'miss') b.x = a.x + 35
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
      assert.equal(b.hp, 100)
    }
})
test('a full paint combo reaches farther on both sides and the next kick loses its colours', () => {
  for (const side of [0, 1]) {
    const { a, b, hit } = pair(3, 12, side)
    for (let i = 0; i < 3; i++) hit('A', 0.34)
    b.dx = 0
    b.x = a.x + a.face * 34
    hit('B')
    assert.equal(b.hp, 71)
    b.x = a.x + a.face * 34
    hit('B')
    assert.equal(b.hp, 71)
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
    assert.equal(b.hp, 87)
    assert.equal(a.stacks, 0)
  }
})
