'use strict'

const school = typeof module !== 'undefined' ? require('./teachers.js') : Faculty

// Fixed-step simulation. Lane positions run from 0 to 100, independent of the camera.
class Duel {
  constructor(teaching, emit, subject = 'math', suns = 1) {
    this.teacher = school.teachers.find((t) => t.id === subject)
    this.math = subject === 'math'
    teaching = teaching && this.math
    this.round = 0
    this.reply = false
    this.staggerHits = 0
    this.skill = null
    this.paint = this.rooted = this.pullUntil = this.shield = 0
    this.bracing = false
    this.vines = subject === 'bio' ? suns : 0
    this.suns = subject === 'art' ? 2 : 0
    this.emit = emit || function () {}
    this.t = 0
    this.hp = this.enemy = 100
    this.x = 30
    this.y = 72
    this.result = ''
    this.teaching = teaching
    this.guide = ''
    this.extra = false
    this.shots = this.hits = this.spikes = 0
    this.freeze = this.lock = this.evade = this.guard = this.nextBack = 0
    this.chain = this.until = this.block = 0
    this.move = ''
    this.start = 0
    this.hold = null
    this.ball = null
    this.phase(this.math ? 'draw' : 'intro', this.math ? 0.7 : 0.56)
    if (subject === 'bio' && !this.vines) this.y = this.x + 12
    if (teaching) {
      // Open directly on the first save. Do not spend match time before the first input.
      this.shots = 1
      this.phase('flight', 3)
      this.guide = 'catch'
      this.ball = { kind: 'out', x: this.x + 9, h: 0.57 }
    }
  }
  phase(name, duration) {
    this.ai = name
    this.begin = this.t
    this.stop = this.t + duration
    this.home = this.y
  }
  action(name, duration) {
    this.move = name
    this.start = this.t
    this.lock = this.t + duration
    this.from = this.x
  }
  get time() {
    return Math.max(0, 45 - this.t)
  }
  get charging() {
    // Round only when reading so fixed-step drift cannot move the 250/800 ms cutoffs.
    return Math.round((this.hold || 0) * 1000) / 1000
  }
  get charged() {
    return this.charging >= 0.8
  }
  get airborne() {
    return this.move === 'leap' || this.move === 'dive'
  }
  get defending() {
    return !this.result && (this.bracing || this.shield > this.t)
  }
  lowerGuard(cancel = false) {
    this.bracing = false
    if (cancel) this.shield = 0
  }
  get intercept() {
    if (this.ai === 'shot' && this.t >= this.lock) {
      const speed = (this.home - this.aim - 10) / this.skill.flight
      return this.ball.x - this.x - 5 <= 0.23 * speed
    }
    if (this.guide === 'catch') return true
    if (this.ai !== 'flight' || this.t < this.lock) return false
    const age = this.t - this.begin
    if (!this.ball.out) {
      const speed = (this.home - this.aim - 10) / 0.6
      return this.ball.x - this.x - 5 <= 0.24 * speed
    }
    const arrival = Math.max(1.85, 1.67 + (this.x + 5) / 83.333)
    return arrival - age <= 0.24
  }
  get ready() {
    return this.enemy <= 25 && !this.extra && !this.result && !this.guide && this.ai !== 'set'
  }
  beginCharge() {
    if (!this.ready || this.airborne) return false
    this.lowerGuard(true)
    // A long press may start during recovery. Short taps still obey the action lock.
    if (this.hold === null) this.hold = 0
    return true
  }
  press() {
    if (!this.beginCharge()) this.input('hit')
  }
  release(cancel) {
    if (this.hold === null) return
    const held = this.charging,
      full = this.charged
    this.hold = null
    if (cancel || this.result) return
    if (full) {
      this.action('power', 0.4)
      this.deal(25, 'power')
    } else if (held < 0.25) this.input('hit')
  }
  input(key) {
    if (this.result || (this.teaching && key !== this.guide)) return
    if (this.ai === 'set') {
      if (key !== 'hit') return
      this.guide = ''
      this.teaching = false
      this.spikes++
      this.action('spike', 0.48)
      this.phase('spike', 0.29)
      this.ball = { x: this.x + 5, h: 1.36, kind: 'spike' }
      this.emit('swing', this.x)
      return
    }
    if (this.move === 'leap' && key === 'hit') {
      this.move = 'dive'
      return
    }
    if (this.hold !== null) {
      if (key !== 'back' && key !== 'defend') return
      this.release(true)
    }
    if (key === 'defend') {
      if (this.airborne || this.move === 'rush') return
      this.bracing = true
      this.shield = this.t + 0.78
      this.guard = 0
      return
    }
    this.lowerGuard(true)
    if (this.t < this.lock || (key === 'back' && this.t < this.nextBack)) return
    if (key === 'catch') {
      this.guard = this.t + 0.24
      this.action('catch', 0.6)
      if (this.guide) this.receive(false)
    } else if (key === 'back') {
      this.evade = this.t + 0.18
      this.nextBack = this.t + 0.5
      this.action('back', 0.32)
      this.emit('step', this.x)
    } else if (key === 'rush') {
      if (this.ai === 'cast' && this.skill.id === 'ridge') {
        this.action('leap', 0.58)
      } else {
        this.action('rush', 0.28)
        this.stride = this.t < this.rooted || this.vines > 1 ? 20 : 32
        this.vault = this.vines > 0
        if (this.vines > 0) this.vines--
      }
      this.emit('step', this.x)
    } else if (key === 'hit') {
      this.chain = this.t <= this.until ? (this.chain % 3) + 1 : 1
      const close = this.y - this.x <= 13
      this.action('hit', this.chain === 3 ? 0.45 : 0.15)
      this.until = this.t + 0.31
      if (close) {
        this.deal([0, 4, 6, 8][this.chain], 'hit')
        if (this.chain === 3) this.y = Math.min(100 - this.paint, this.y + 18)
      } else this.emit('swing', this.x)
    }
  }
  finish(which) {
    this.lowerGuard(true)
    this.phase('over', 0)
    this.result = which
    this.ball = null
    this.hold = null
    this.emit(which, this.x)
  }
  deal(n, kind) {
    this.enemy = Math.max(0, this.enemy - n)
    this.freeze = 0.06
    this.emit(kind, this.y, n)
    if (!this.enemy || this.extra) return this.finish(kind === 'power' ? 'sick' : 'win')
    // Three hits in one stagger guarantee a telegraphed response. Repeated
    // jabs count too, even if they are too slow for the three-punch combo.
    if (!this.math) {
      if (this.ai === 'recoil' || (this.reply && (this.ai === 'cast' || this.ai === 'repeat'))) return
      this.staggerHits = this.ai === 'hurt' ? this.staggerHits + 1 : 1
      if (this.staggerHits >= 3 || (kind === 'hit' && this.chain === 3 && this.ai !== 'shot')) {
        this.phase('recoil', 0.18)
        return
      }
    }
    if (this.ai !== 'flight' && this.ai !== 'shot') this.phase('hurt', kind === 'spike' ? 0.76 : 0.38)
  }
  hurt(n, kind) {
    if (this.evade > this.t) {
      this.evade = 0
      this.emit('dodge', this.x)
      return
    }
    const protectedHit = this.defending
    if (protectedHit) n = Math.max(1, Math.round(n * 0.35))
    this.hp = Math.max(0, this.hp - n)
    this.hold = null
    this.guard = 0
    this.hits++
    this.lastHit = kind
    this.action(protectedHit ? 'brace' : 'hurt', protectedHit ? 0.08 : kind === 'shoulder' ? 0.28 : 0.24)
    this.freeze = 0.06
    this.emit(protectedHit ? 'defend' : 'hurt', this.x, n)
    if (!protectedHit && kind === 'shoulder') this.x = Math.max(0, this.x - 10)
    if (!this.hp || this.extra) this.finish('loss')
    return !protectedHit
  }
  receive(returning) {
    this.release(true)
    this.returning = returning
    this.guard = 0
    this.action('set', 0.55)
    this.phase('set', 0.55)
    this.ball = { kind: 'set', x: this.x + 5, h: this.teaching ? 1.36 : 0.6 }
    this.guide = this.teaching ? 'hit' : ''
    this.emit('catch', this.x)
  }
  // The ruler can collide once on each pass. Its turn behind the player is harmless.
  flight() {
    const a = this.t - this.begin
    const b = this.ball
    if (!b.out) {
      b.x = this.home - 5 - ((this.home - 5 - this.aim - 5) * a) / 0.6
      b.h = 0.65 + 0.29 * Math.sin((Math.PI * a) / 0.6)
      if (b.x <= this.x + 5 || a >= 0.6) {
        if (this.guard >= this.t) return this.receive(false)
        b.out = true
        b.turn = b.x
        b.when = a
        if (b.x <= this.x + 6 || this.evade > this.t) this.hurt(10, 'out')
        if (this.result) return
      }
    } else if (a < 1.7) {
      const p = (a - b.when) / (1.7 - b.when)
      b.x = b.turn + (-6 - b.turn) * p
      b.h = 0.65 - 0.49 * p + 0.46 * Math.sin(p * Math.PI)
    } else {
      b.kind = 'return'
      b.h = 0.24
      b.x = -6 + Math.max(0, a - 1.67) * 83.333
      if (b.x >= this.x - 1 && a >= 1.85) {
        if (this.guard >= this.t) return this.receive(true)
        this.hurt(16, 'return')
        this.ball = null
        if (!this.result) this.phase('rest', 0.65)
        return
      }
    }
    if (this.shots >= 3 && a >= 0.75 && !b.bashed) {
      if (b.target === undefined) b.target = this.x
      const p = Math.min(1, Math.max(0, (a - 1) / 0.25))
      this.y = Math.max(this.x + 10, this.home + (b.target + 10 - this.home) * p)
      if (a >= 1.25) {
        b.bashed = true
        if (Math.abs(this.x - b.target) < 8) this.hurt(8, 'shoulder')
        else this.emit('dodge', this.x)
      }
    }
  }
  tick(dt) {
    if (this.result || this.guide) return
    // Hit stop freezes the fighters, but the player is still holding the button.
    if (this.hold !== null) this.hold += dt
    if (this.freeze > 0) {
      this.freeze -= dt
      return
    }
    this.t += dt
    if (!this.time && !this.extra) {
      if (this.hp !== this.enemy) return this.finish(this.hp > this.enemy ? 'win' : 'loss')
      this.extra = true
      this.release(true)
      this.emit('extra', 50)
    }
    const s = this.t - this.start
    if (this.airborne) {
      const p = Math.min(1, s / 0.58)
      this.x = Math.min(this.y - 10, this.from + 54 * p)
      if (p >= 1) {
        const dive = this.move === 'dive'
        this.move = ''
        if (this.y - this.x <= 13) this.deal(dive ? 19 : 6, dive ? 'spike' : 'rush')
      }
    } else if (this.move === 'rush') {
      this.x = Math.max(0, Math.min(this.y - 10, this.from + this.stride * Math.min(1, s / 0.28)))
      if (s >= 0.28) {
        this.move = ''
        if (this.y - this.x <= 12) {
          if (this.t < this.block && this.ai !== 'draw' && this.ai !== 'cast') {
            this.x = Math.max(0, this.x - 12)
            this.action('hurt', 0.24)
            this.emit('block', this.y)
          } else {
            this.block = this.t + 1.2
            this.deal(6, 'rush')
          }
        }
      }
    } else if (this.move === 'back') this.x = Math.max(0, this.from - 10 * Math.min(1, s / 0.24))
    if (this.result) return
    if (this.t >= this.lock) this.move = ''
    const a = this.t - this.begin
    if (!this.math && school.tick(this, dt)) return
    if (this.ai === 'flight') return this.flight()
    if (this.ai === 'set') this.ball.h = 0.6 + 0.82 * Math.sin((a / 0.55) * Math.PI)
    if (this.ai === 'spike') {
      this.ball.x = this.x + 5 + ((this.y - this.x - 5) * a) / 0.29
      this.ball.h = 1.36 - (0.85 * a) / 0.29
    }
    if (this.ai === 'jump') this.y = Math.min(100 - this.paint, this.home + (34 * a) / 0.42)
    if (!this.math && this.ai === 'jump' && this.t >= this.stop) return school.prepare(this)
    if (this.ai === 'walk') this.y = Math.max(this.x + 11, this.home - (24 * a) / 0.48)
    if (this.t < this.stop) return
    switch (this.ai) {
      case 'draw':
        this.shots++
        this.aim = this.x
        this.phase('flight', 3)
        this.ball = { kind: 'out', x: this.y - 5, h: 0.65 }
        this.emit('swing', this.y)
        break
      case 'set':
        this.ball = null
        this.phase('rest', 0.45)
        break
      case 'spike':
        this.ball = null
        this.deal(this.returning ? 30 : 18, 'spike')
        break
      case 'slap':
        if (this.y - this.x <= 15) this.hurt(9, 'slap')
        if (!this.result) this.phase('jump', 0.42)
        break
      default:
        if (this.y - this.x < 21) {
          // Regain space at the track boundary instead of jumping in place forever.
          if (this.y > 90 && this.ai === 'jump') this.x = Math.max(0, this.x - 23)
          if (this.y - this.x < 21) this.phase('slap', 0.45)
          else this.phase('draw', 0.7)
        } else if (this.y - this.x > 64) this.phase('walk', 0.48)
        else this.phase('draw', 0.7)
    }
  }
}
if (typeof module !== 'undefined') module.exports = Duel
