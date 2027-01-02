const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const Arcade = require('./web/arcade.js')

// Exercise real keyboard input and combat events without a canvas or speakers.
function fight(id, mode = 'practice') {
  const events = []
  let match
  class TestMatch extends Arcade.Match {
    constructor(...args) {
      super(...args)
      match = this
    }
  }
  const env = { Arcade: { ...Arcade, Match: TestMatch } }
  vm.runInNewContext(fs.readFileSync(require.resolve('./web/ring.js'), 'utf8'), env)
  const ring = env.createRing({
    sfx: { play: (...args) => events.push(args), stop() {} },
    vibrate() {}
  })
  const key = (k, down = true) => ring.keyboard(k, down)
  for (let i = 0; i < id; i++) key('ArrowRight')
  ring.down(1, 0, 0, { name: mode })
  key('Enter')
  events.length = 0
  function approach() {
    key('ArrowRight')
    ring.tick(1)
    key('ArrowRight', false)
  }
  return { key, approach, events, match, tick: ring.tick, cues: () => events.map((e) => e[0]) }
}

test('up still jumps and only the player responds to the action keys in both modes', () => {
  for (const mode of ['cpu', 'practice']) {
    const { key, match, tick, cues } = fight(0, mode)
    assert.equal(match.practice, mode === 'practice')
    for (const k of 'wsfgrt') key(k)
    key('ArrowUp')
    tick(0.2)
    assert.deepEqual(cues(), ['jump'])
    assert.ok(match.p[0].jump > 0)
    assert.equal(match.p[1].dir, '')
    key('ArrowUp', false)
    tick(0.58)
    key('a')
    assert.equal(match.p[0].action.kind, 'punch')
    assert.equal(match.p[1].action, null)
    tick(0.12)
    assert.equal(match.p[1].action === null, mode === 'practice')
  }
})

test('each teacher has a contact sound, whiffs and guards never play it', () => {
  for (const f of Arcade.roster) {
    const duel = fight(f.id)
    duel.match.p[1].x = 82
    duel.key('j')
    duel.tick(0.7)
    assert.deepEqual(duel.cues(), ['swing'])
    duel.approach()
    duel.match.dir(1, 'right')
    duel.key('k')
    duel.tick(1)
    assert.ok(duel.cues().includes('block'))
    assert.ok(duel.cues().every((cue) => ['swing', 'leg', 'block'].includes(cue)))
    duel.match.dir(1, '')
    duel.approach()
    duel.key('j')
    duel.tick(0.45)
    const hit = duel.events.find((e) => e[0] === 'hit')
    assert.equal(hit[2], f.icon)
  }
})
test('the five music contacts follow each simulation beat, not a timer started on press', () => {
  const duel = fight(8)
  duel.approach()
  duel.key('j')
  duel.tick(0.11)
  assert.deepEqual(duel.cues(), ['swing', 'flurry'])
  duel.tick(0.36)
  duel.key('k')
  duel.tick(1)
  assert.deepEqual(duel.cues(), ['swing', 'flurry', 'hit', 'leg', 'flurry', 'flurry', 'kick'])
  assert.deepEqual(duel.events.map((e) => e[3]).filter(Boolean), [1, 2, 1, 2, 3])
})
test('only a confirmed reagent reaction produces the delayed blast', () => {
  for (const guard of [false, true]) {
    const duel = fight(7)
    duel.approach()
    duel.key('j')
    duel.tick(0.42)
    if (guard) duel.match.dir(1, 'right')
    duel.key('k')
    duel.tick(0.27)
    assert.ok(!duel.cues().includes('blast'))
    duel.tick(0.7)
    assert.equal(duel.cues().filter((k) => k === 'blast').length, guard ? 0 : 1)
  }
})
test('supers use different charge and finish sounds, blocked hits stay blocked', () => {
  for (const [id, key, intro, finish, n] of [
    [0, 'u', 'super', 'finish', 7],
    [0, 'i', 'charge', 'smash', 3],
    [2, 'i', 'charge', 'smash', 9]
  ]) {
    const duel = fight(id)
    duel.key(key)
    duel.tick(3)
    assert.deepEqual(duel.cues(), [intro, ...Array(n).fill('flurry'), finish])
  }
  const blocked = fight(1)
  blocked.match.dir(1, 'right')
  blocked.key('u')
  blocked.tick(3)
  assert.deepEqual(blocked.cues(), ['super', ...Array(8).fill('block')])
})

test('mute stops pending voices and WAV tails, then resumes without reloading', () => {
  let starts = 0
  const elements = []
  const active = new Set()
  class Audio {
    constructor(path) {
      const wav = fs.readFileSync(require.resolve('./web/' + path))
      assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
      elements.push(this)
      this.paused = true
      this.readyState = 4
    }
    play() {
      this.paused = false
    }
    pause() {
      this.paused = true
    }
  }
  const param = {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}
  }
  class AudioContext {
    constructor() {
      this.state = 'running'
      this.sampleRate = 44100
      this.currentTime = 1
    }
    createGain() {
      return { gain: { ...param }, connect() {} }
    }
    createDynamicsCompressor() {
      return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {} }
    }
    createBuffer() {
      return { getChannelData: () => new Float32Array(128) }
    }
    createBiquadFilter() {
      return { frequency: param, Q: {}, connect() {} }
    }
    createMediaElementSource() {
      return { connect() {} }
    }
    createBufferSource() {
      return this.createOscillator()
    }
    createOscillator() {
      return {
        frequency: param,
        connect() {},
        start() {
          starts++
          active.add(this)
        },
        stop(t) {
          if (t === undefined) active.delete(this)
        }
      }
    }
  }
  const env = { Audio, window: { AudioContext }, document: { hidden: false } }
  vm.runInNewContext(fs.readFileSync(require.resolve('./web/audio.js'), 'utf8'), env)
  const sfx = env.createFightAudio()
  sfx.unlock()
  sfx.play('smash', 25, 'rock')
  assert.ok(elements.some((e) => !e.paused))
  assert.ok(active.size > 0)
  sfx.toggle()
  assert.equal(sfx.muted, true)
  assert.equal(active.size, 0)
  const count = starts
  sfx.play('swing')
  assert.equal(starts, count)
  assert.ok(elements.every((e) => e.paused))
  sfx.toggle()
  assert.equal(sfx.muted, false)
  sfx.play('leg')
  assert.ok(starts > count && elements.some((e) => !e.paused))
  const loaded = elements.length
  sfx.unlock()
  assert.equal(elements.length, loaded)
})
