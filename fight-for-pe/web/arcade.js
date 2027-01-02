'use strict'

// Positions are in arena units. Both sides use the same moves, timing and collision rules.
const Arcade = (() => {
  const directions = ['up', 'down', 'left', 'right']
  const arrows = ['↑', '↓', '←', '→']
  const stages = ['落日操场', '霓虹天台', '雪山之巅', '暴雨夜校']
  // Each row is a move name, trajectory, strength per hit, and number of hits.
  const data = [
    [
      '体育',
      '热血主将',
      '#ff962f',
      'ball',
      '疾风连扣',
      '一拳裂雪山',
      ['腾空扣杀', 'dive', 17],
      ['震地踏步', 'wave', 12],
      ['后仰发球', 'retreat', 12],
      ['百米冲拳', 'dash', 15]
    ],
    [
      '数学',
      '几何高手',
      '#40e5ff',
      'ruler',
      '坐标八连斩',
      '无限分割线',
      ['锐角升龙', 'rise', 16],
      ['坐标封锁', 'trap', 16],
      ['回旋三角尺', 'return', 8, 2],
      ['压肩突进', 'dash', 14]
    ],
    [
      '语文',
      '笔走龙蛇',
      '#ff7972',
      'swallow',
      '狂草千锋',
      '墨海吞天',
      ['飞白挑笔', 'rise', 16],
      ['一字横扫', 'wave', 14],
      ['墨燕穿云', 'retreat', 13],
      ['疾书三连', 'rush', 6, 3]
    ],
    [
      '美术',
      '追光画家',
      '#ffc13a',
      'sun',
      '流彩万花镜',
      '双日焚空',
      ['双日临空', 'arc', 8, 2],
      ['泼彩星夜', 'trap', 17],
      ['褪色残影', 'retreat', 12],
      ['光谱贯穿', 'beam', 13]
    ],
    [
      '生物',
      '温室园丁',
      '#85f75d',
      'seed',
      '荆棘绞杀',
      '巨木破土',
      ['捕蝇草突袭', 'rise', 17],
      ['荆棘缠绕', 'root', 12],
      ['花苞连射', 'shot', 6, 3],
      ['藤鞭回拉', 'pull', 12]
    ],
    [
      '地理',
      '山海行者',
      '#67bfff',
      'rock',
      '断层连震',
      '天外陨星',
      ['飞岩坠落', 'arc', 16],
      ['地脊隆起', 'trap', 18],
      ['回卷浪潮', 'pull', 12],
      ['滑坡冲撞', 'dash', 15]
    ],
    [
      '物理',
      '力场先锋',
      '#6fffff',
      'magnet',
      '超导电弧',
      '重力奇点',
      ['重力坠击', 'dive', 19],
      ['磁极牵引', 'pull', 12],
      ['反向脉冲', 'retreat', 11],
      ['电磁轨道炮', 'beam', 14]
    ],
    [
      '化学',
      '反应专家',
      '#d28bff',
      'flask',
      '连锁爆破',
      '超临界反应',
      ['双剂飞瓶', 'arc', 9, 2],
      ['延时爆燃', 'trap', 19],
      ['气化闪避', 'retreat', 12],
      ['催化喷射', 'shot', 7, 2]
    ],
    [
      '音乐',
      '节奏指挥',
      '#ff7ac2',
      'note',
      '狂想连奏',
      '终曲大回响',
      ['高音升调', 'rise', 14],
      ['低音震场', 'wave', 15],
      ['三连音', 'shot', 6, 3],
      ['变奏突袭', 'rush', 5, 3]
    ],
    [
      '英语',
      '速读达人',
      '#ffe176',
      'page',
      '字母风暴',
      '终极大词典',
      ['词典重压', 'dive', 18],
      ['断句停顿', 'root', 13],
      ['飞页速读', 'shot', 7, 2],
      ['连读冲刺', 'rush', 6, 3]
    ]
  ]
  const timing = {
    // anticipation, recovery, range
    rise: [0.17, 0.48, 27],
    dive: [0.42, 0.28, 17],
    dash: [0.23, 0.31, 22],
    rush: [0.2, 0.31, 22],
    shot: [0.22, 0.32, 100],
    retreat: [0.24, 0.29, 100],
    arc: [0.28, 0.34, 100],
    return: [0.24, 0.43, 100],
    wave: [0.31, 0.43, 62],
    pull: [0.32, 0.4, 57],
    beam: [0.39, 0.39, 88],
    trap: [0.55, 0.26, 13],
    root: [0.44, 0.31, 14]
  }
  function move([name, kind, damage, count = 1]) {
    const [wind, recovery, range] = timing[kind]
    return {
      name,
      kind,
      damage,
      count,
      wind,
      range,
      interval: 0.115,
      duration: wind + recovery + (count - 1) * 0.115
    }
  }
  // A and B have their own contact times, reach and recovery. Counts describe
  // actual strikes per press, independent of the three-press A chain.
  function normal(name, note, damage, wind, recovery, range, traits = {}) {
    return Object.assign(
      { name, note, damage, wind, recovery, range, count: 1, interval: 0.115 },
      traits
    )
  }
  const basics = [
    [
      normal('垫球勾拳', '第三拳挑空对手', [5, 6, 8], 0.07, 0.18, 19, { launcher: true }),
      normal('腾空飞踹', '前跃 6 格，可追击浮空', 10, 0.15, 0.28, 25, {
        leap: 6,
        high: true,
        push: 78
      })
    ],
    [
      normal('尺尖刺拳', '相距 17–21 格时伤害 +3', [5, 5, 7], 0.085, 0.18, 21, { tip: true }),
      normal('黄金分割踢', '把对手调到尺尖距离', 10, 0.15, 0.28, 25, { space: true })
    ],
    [
      normal('点墨拳', '笔锋 52 格，命中留墨印', [5, 5, 7], 0.085, 0.19, 52, { mark: '墨印' }),
      normal('横折扫腿', '低扫 56 格，墨印追加一撇', 8, 0.16, 0.26, 56, {
        consume: '墨印',
        extra: 5,
        interval: 0.15,
        low: true
      })
    ],
    [
      normal('蘸彩拳', '每拳叠一色，最多三色', [4, 5, 6], 0.08, 0.17, 19, {
        mark: '颜料',
        limit: 3
      }),
      normal('泼彩旋踢', '每色加 4 格距离、2 伤害', 8, 0.16, 0.29, 23, {
        consume: '颜料',
        paint: true
      })
    ],
    [
      normal('汲取掌', '命中回复 2 点体力', [4, 4, 6], 0.1, 0.2, 20, { drain: 2 }),
      normal('盘根腿', '藤蔓定身半秒', 8, 0.145, 0.3, 25, { bind: 0.5, low: true, push: 0 })
    ],
    [
      normal('断层锤拳', '对手距墙 6 格内伤害 +4', [6, 7, 9], 0.135, 0.23, 18, { wall: true }),
      normal('震地跺脚', '地裂远推，可跳过', 10, 0.205, 0.32, 34, { low: true, push: 142 })
    ],
    [
      normal('磁极掌', '吸到近身距离', [5, 5, 6], 0.115, 0.21, 24, { push: -92 }),
      normal('斥力蹬腿', '16 格内伤害 +4 并弹飞', 9, 0.17, 0.32, 24, { repel: true, push: 165 })
    ],
    [
      normal('试剂拳', '给对手挂上试剂', [5, 5, 7], 0.09, 0.19, 19, { mark: '试剂' }),
      normal('引燃踢', '踢中试剂后延时爆炸', 8, 0.14, 0.27, 25, {
        consume: '试剂',
        extra: 7,
        interval: 0.32,
        detonate: true
      })
    ],
    [
      normal('切分拍', '一次出拳，两拍连击', [3, 3, 4], 0.065, 0.16, 21, {
        count: 2,
        interval: 0.105
      }),
      normal('三拍回旋', '三段音浪，末拍击退', 4, 0.115, 0.22, 26, {
        count: 3,
        interval: 0.14,
        push: 94,
        high: true
      })
    ],
    [
      normal('速读刺拳', '起手快，收拳也快', [4, 4, 6], 0.05, 0.145, 17, { push: 4 }),
      normal('句号踢', '踢中后借力后跳', 9, 0.12, 0.26, 23, { rebound: true, push: 36 })
    ]
  ]
  const maxHp = 180
  const markLife = 3
  function basicRange(a, skill) {
    return skill.range + (skill.paint ? 4 * a.stacks : 0)
  }
  function bonusDamage(skill, gap, target) {
    if (skill.tip && gap >= 17) return 3
    if (skill.wall && (target.side ? 100 - target.x : target.x) <= 6) return 4
    if (skill.repel && gap <= 16) return 4
    if (skill.paint) return 2 * (skill.stacks || 0)
    return 0
  }
  function basicMove(a, punch) {
    const skill = a.spec.basics[punch ? 0 : 1]
    // Lock in the mark at input. Extend recovery only once the kick connects.
    return Object.assign({}, skill, {
      kind: punch ? 'punch' : 'kick',
      basic: true,
      stacks: skill.consume === a.mark ? a.stacks : 0,
      damage: punch ? skill.damage[a.chain - 1] : skill.damage,
      range: basicRange(a, skill),
      duration: skill.wind + skill.recovery + (skill.count - 1) * skill.interval
    })
  }
  function clearMark(a) {
    a.mark = ''
    a.stacks = a.expires = 0
  }
  const roster = data.map(([name, title, color, icon, c, d, ...moves], id) => ({
    id,
    name,
    title,
    color,
    icon,
    supers: [c, d],
    basics: basics[id],
    moves: moves.map(move)
  }))
  const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x))
  function fighter(id, side) {
    return {
      spec: roster[id],
      side,
      face: side ? -1 : 1,
      x: side ? 75 : 25,
      hp: maxHp,
      mp: 100,
      dir: '',
      jump: 0,
      vy: 0,
      up: 0,
      crouch: false,
      guard: false,
      tap: 0,
      tapTime: -1,
      dash: 0,
      dashUntil: 0,
      stride: 0,
      stepWeight: 0,
      lean: 0,
      stepLength: 34,
      block: 0,
      stun: 0,
      root: 0,
      action: null,
      queue: null,
      chain: 0,
      mark: '',
      stacks: 0,
      expires: 0,
      combo: 0,
      last: -1,
      inv: 0,
      walk: 0,
      dx: 0,
      hit: 0,
      tip: '',
      until: 0
    }
  }
  const horizontal = (dir) => (dir === 'left' ? -1 : dir === 'right' ? 1 : 0)
  // Back is relative to the fighter, while the four A commands stay screen-relative.
  function defending(a) {
    return !a.action && !a.stun && !a.jump && (a.dash || horizontal(a.dir)) === -a.face
  }
  function stopFootwork(a) {
    a.dash = a.tap = a.walk = 0
    resetStride(a)
    a.guard = false
    a.block = 0
  }
  function resetStride(a) {
    a.stride = a.stepWeight = a.lean = 0
  }
  // A signed cycle keeps the same foot planted through a mid-step reversal.
  function groundStep(a, travel, dt) {
    if (a.jump || a.crouch) return resetStride(a)
    if (!travel) {
      a.stepWeight = Math.max(0, a.stepWeight - dt / 0.1)
      if (!a.stepWeight) resetStride(a)
      return
    }
    a.stepLength = a.dash ? 44 : 34
    a.stride = (1 + a.stride + travel * a.face / a.stepLength) % 1
    a.stepWeight = Math.min(1, a.stepWeight + dt / 0.075)
    a.lean += (Math.sign(travel) * a.face - a.lean) * Math.min(1, dt * 24)
  }
  const hits = {
    beats: [0.52, 0.66, 0.8, 0.94, 1.08, 1.22, 1.36, 1.64],
    damage: [2, 2, 2, 2, 2, 2, 2, 14]
  }
  const slam = { beats: [0.88, 1.06, 1.24, 1.58], damage: [5, 5, 5, 30] }
  // 学 / 海 / 无 / 涯. Accents finish each character, the last stroke launches.
  const inkSlam = {
    beats: [0.36, 0.51, 0.63, 0.75, 0.88, 0.97, 1.06, 1.24, 1.38, 1.58],
    damage: [2, 3, 2, 2, 3, 2, 3, 2, 2, 24]
  }
  class Match {
    constructor(left = 0, right = 1, mode = 'cpu', emit = () => {}) {
      this.p = [fighter(left, 0), fighter(right, 1)]
      this.practice = mode === 'practice'
      this.emit = emit
      this.t = this.freeze = this.roundOver = this.cpuStep = 0
      this.next = 0.85
      this.winner = null
      this.cinema = null
      this.shots = []
      if (this.practice) this.p[0].mp = 200
    }
    dir(i, dir) {
      const a = this.p[i]
      if (this.winner !== null) dir = ''
      if (dir === a.dir) return
      const step = horizontal(dir)
      if (dir) {
        if (step !== a.dash) a.dash = 0
        if (step && !a.dir && !this.cinema && !a.action && !a.stun && !a.jump && !a.root) {
          if (step === a.tap && this.t - a.tapTime <= 0.26) {
            a.dash = step
            a.dashUntil = this.t + 0.2
            this.emit('step', a)
            a.tap = 0
          } else {
            a.tap = step
            a.tapTime = this.t
          }
        } else a.tap = 0
      }
      a.up = dir === 'up' ? 0.12 : 0
      a.dir = dir
      if (!defending(a)) a.guard = false
    }
    clearInput(i) {
      const a = this.p[i]
      a.dir = ''
      a.up = 0
      a.queue = null
      stopFootwork(a)
    }
    // Anticipate contact only within the incoming attack's reach. Damage uses
    // the actual held direction at impact, including hits between two steps.
    threatened(a) {
      const b = this.p[1 - a.side],
        m = b.action
      if (m && m.fired < m.count && m.wind + m.fired * m.interval - m.elapsed <= 0.14) {
        if (m.detonate && m.fired) return Math.abs(a.x - m.origin) <= 11
        const target = m.kind === 'trap' || m.kind === 'root'
        const ranged = ['arc', 'return', 'shot', 'retreat'].includes(m.kind)
        const range = ranged ? 17 : m.range + (m.leap || 0) * (1 - Math.min(1, m.elapsed / m.wind))
        if (Math.abs(a.x - (target ? m.target : b.x)) <= range) return true
      }
      return this.shots.some((s) => {
        if (s.a === a || s.struck) return false
        const ahead = (a.x - s.x) * s.a.face * (s.back ? -1 : 1)
        return ahead >= -6 && ahead < 20 && s.y < 0.9
      })
    }
    press(i, key, down = true) {
      const a = this.p[i]
      if (!down || this.cinema || this.winner !== null) return
      a.up = 0
      const cmd = { key, dir: a.dir, expires: this.t + 0.17 }
      if (a.action || a.stun > 0 || this.freeze > 0) {
        a.queue = cmd
        return
      }
      this.execute(a, cmd)
    }
    execute(a, { key, dir }) {
      const b = this.p[1 - a.side]
      a.queue = null
      if (key === 'C' || key === 'D') {
        const tier = key === 'C' ? 1 : 2
        if (a.mp < 100 * tier) {
          a.tip = '还需 ' + Math.ceil(100 * tier - a.mp) + ' 能量'
          a.until = this.t + 0.85
          return
        }
        a.mp -= tier * 100
        const sequence = tier === 1 ? hits : a.spec.icon === 'swallow' ? inkSlam : slam
        this.cinema = {
          a,
          b,
          tier,
          time: 0,
          index: 0,
          beats: sequence.beats,
          damage: sequence.damage,
          blocked: defending(b),
          name: a.spec.supers[tier - 1],
          ax: a.x,
          bx: b.x,
          aj: a.jump,
          bj: b.jump
        }
        this.shots = []
        for (const p of this.p) {
          p.action = p.queue = null
          p.dx = p.up = p.stun = p.root = p.inv = p.jump = p.hit = 0
          stopFootwork(p)
          clearMark(p)
          p.vy = p.combo = 0
          p.crouch = false
        }
        this.emit('super', a)
        return
      }
      stopFootwork(a)
      const index = key === 'A' ? directions.indexOf(dir) : -1
      const punch = key === 'A' && index < 0
      a.chain = punch ? (this.t - a.last < 0.5 ? (a.chain % 3) + 1 : 1) : 0
      const skill = index < 0 ? basicMove(a, punch) : a.spec.moves[index]
      a.last = this.t
      if (skill.kind === 'rise' || skill.kind === 'dive') a.vy = 0
      a.crouch = false
      a.action = Object.assign({}, skill, {
        elapsed: 0,
        fired: 0,
        from: a.x,
        target: b.x,
        initial: a.jump,
        index
      })
      if (skill.kind === 'retreat') a.inv = 0.16
      this.emit('swing', a)
    }
    shift(a, x) {
      const b = this.p[1 - a.side]
      a.x = a.side ? clamp(x, b.x + 12, 100) : clamp(x, 0, b.x - 12)
    }
    end(winner) {
      this.winner = winner
      this.shots = []
      for (const a of this.p) {
        a.action = a.queue = null
        stopFootwork(a)
      }
      this.emit('end', this.p[winner])
    }
    damage(a, n, kind, final = false) {
      const b = this.p[1 - a.side],
        film = this.cinema
      if (!film && b.inv > 0) return
      const blocked = film ? film.blocked : defending(b)
      if (!film) {
        stopFootwork(b)
        b.guard = blocked
        if (blocked) b.block = 0.14
      }
      const amount = blocked ? Math.max(1, Math.round(n * 0.35)) : n
      b.hp = Math.max(0, b.hp - amount)
      if (!film) a.mp = Math.min(200, a.mp + amount * 1.85 + 3)
      // Split the same eight points of D contact meter across all its hits.
      const contact = film && film.tier === 2 ? 8 / film.beats.length : 2
      b.mp = Math.min(200, b.mp + amount * 1.45 + contact)
      b.hit = blocked ? 0 : 0.14
      if (!blocked) {
        a.combo = this.t - a.comboTime < 0.72 ? a.combo + 1 : 1
        a.comboTime = this.t
        if (!film) {
          b.action = null
          b.stun = kind === 'punch' ? 0.15 : 0.2
          b.dx =
            kind === 'pull'
              ? -a.face * 120
              : a.face * (kind === 'wave' ? 130 : kind === 'punch' && a.chain < 3 ? 13 : 54)
          if (kind === 'root') b.root = 0.82
        }
      }
      if (!film) this.freeze = blocked ? 0.028 : kind === 'punch' ? 0.05 : 0.073
      this.emit(blocked ? 'block' : final ? 'smash' : 'hit', b, amount, kind)
      if (!film && !b.hp) {
        if (this.practice) {
          b.hp = maxHp
          clearMark(a)
        } else this.end(a.side)
        return false
      }
      return !blocked
    }
    film(dt) {
      const s = this.cinema
      s.time += dt
      while (s.index < s.beats.length && s.time >= s.beats[s.index]) {
        s.index++
        const final = s.index === s.beats.length
        this.damage(s.a, s.damage[s.index - 1], 'super', final)
      }
      if (s.time < 2.51) return
      this.cinema = null
      this.koFilm = !s.b.hp && !this.practice
      if (!s.blocked) this.shift(s.b, s.b.x + s.a.face * 26)
      this.shift(s.a, s.bx - s.a.face * 14)
      for (const a of this.p) {
        a.hit = 0
        a.guard = false
        a.block = 0
      }
      if (!s.b.hp && !this.practice) this.end(s.a.side)
      if (this.practice) {
        s.a.mp = 200
        this.p[1].hp = maxHp
      }
    }
    basicHit(a, b, m) {
      const gap = Math.abs(a.x - b.x)
      const follow = m.fired > 1 && m.extra
      const blast = follow && m.detonate
      if (blast) {
        this.emit('blast', a, 0, m.kind)
        if (Math.abs(m.origin - b.x) > 11 || b.jump > 0.48) return
      } else {
        // Store the actual contact plane per strike. A fading trail must not
        // follow a retreating opponent, or chase one after a miss.
        m.contactX = b.x
        m.inRange = gap <= m.range
        if (!m.inRange) return
        const reach = m.high ? 0.82 : m.kind === 'kick' ? 0.34 : 0.48
        if (m.low ? Math.max(a.jump, b.jump) > 0.22 : Math.abs(a.jump - b.jump) > reach) return
      }

      const n = follow ? m.extra : m.damage
      const bonus = defending(b) ? 0 : bonusDamage(m, gap, b)
      if (!this.damage(a, n + bonus, m.kind)) return
      m.bonus = bonus
      if (m.mark) {
        a.mark = m.mark
        a.stacks = Math.min(a.stacks + 1, m.limit || 1)
        a.expires = this.t + markLife
      }
      if (m.stacks && m.fired === 1) {
        if (m.extra) {
          m.count++
          m.duration += m.interval
          m.origin = b.x
        }
        clearMark(a)
      }
      if (m.drain) {
        const heal = Math.min(maxHp - a.hp, m.drain)
        a.hp += heal
        if (heal) this.emit('heal', a, heal, m.kind)
      }
      if (m.bind) b.root = m.bind
      if (m.launcher && a.chain === 3) {
        b.jump = 0.01
        b.vy = 3.35
        b.stun = 0.32
        b.dx = a.face * 34
      }
      if (m.space) {
        // Exponentially damped velocity under the fixed 120 Hz simulation.
        b.dx = a.face * (19 - gap) * 7.21
      }
      if (m.push !== undefined) b.dx = a.face * m.push
      if (m.fired < m.count) b.dx = 0
      if (m.rebound) {
        a.dx = -a.face * 91
        a.jump = 0.01
        a.vy = 2.2
      }
    }
    attack(a, dt) {
      const m = a.action,
        b = this.p[1 - a.side],
        k = m.kind
      m.elapsed += dt
      const p = clamp(m.elapsed / m.wind)
      if (m.leap && !a.root && !m.fired) this.shift(a, m.from + a.face * m.leap * p)
      if (['dash', 'rush', 'rise', 'dive', 'retreat'].includes(k)) {
        const dist =
          k === 'retreat'
            ? -21
            : k === 'rise'
              ? 13
              : k === 'dive'
                ? Math.min(56, Math.abs(m.target - m.from) - 12)
                : 38
        this.shift(a, m.from + a.face * dist * p * p * (3 - 2 * p))
        if (k === 'rise' || k === 'dive')
          a.jump = clamp(
            m.initial * (1 - p) +
              Math.sin(Math.PI * clamp(m.elapsed / (k === 'rise' ? 0.57 : 0.44))) *
                (k === 'rise' ? 0.54 : 0.77)
          )
      }
      if (m.elapsed >= m.wind + m.fired * m.interval && m.fired < m.count) {
        m.fired++
        if (m.basic) this.basicHit(a, b, m)
        else if (['arc', 'return', 'shot', 'retreat'].includes(k)) {
          if (k !== 'return' || m.fired === 1)
            this.shots.push({
              a,
              x: a.x,
              y: a.jump + 0.48,
              base: a.jump + 0.48,
              age: 0,
              k,
              n: m.damage,
              struck: false,
              back: false
            })
        } else {
          const dist = Math.abs(a.x - b.x)
          const grounded = k === 'wave' || k === 'trap' || k === 'root'
          const targeted = k === 'trap' || k === 'root'
          const close = (targeted ? Math.abs(m.target - b.x) : dist) <= m.range
          if (
            close &&
            (grounded ? b.jump < 0.25 : k === 'rise' || Math.abs(a.jump - b.jump) < 0.48)
          )
            this.damage(a, m.damage, k)
        }
      }
      if (m.elapsed >= m.duration) {
        if (k === 'rise' || k === 'dive') a.jump = 0
        a.action = null
      }
    }
    projectile(s, dt) {
      const a = s.a,
        b = this.p[1 - a.side]
      s.age += dt
      const speed = s.k === 'arc' ? 93 : 116
      if (s.k === 'return' && !s.back && (s.x < 0 || s.x > 100 || s.age > 0.83)) {
        s.back = true
        s.struck = false
      }
      s.x += speed * dt * a.face * (s.back ? -1 : 1)
      if (s.k === 'arc') s.y = s.base + 0.32 * Math.abs(Math.sin(s.age * 6))
      if (
        !s.struck &&
        Math.abs(s.x - b.x) < 6 &&
        Math.abs(s.y - b.jump - (b.crouch ? 0.24 : 0.49)) < 0.37
      ) {
        s.struck = true
        this.damage(a, s.n, s.k)
        if (s.k !== 'return') return false
      }
      return s.x >= -3 && s.x <= 103 && (!s.back || (s.x - a.x) * a.face > 0)
    }
    ai() {
      const [b, a] = this.p
      if (this.t < this.next) return
      const gap = a.x - b.x
      const step = this.cpuStep++
      const [punch, kick] = a.spec.basics
      this.next = this.t + 0.49 + (step % 3) * 0.09
      this.dir(1, '')
      if (a.mp >= 200 || (a.mp >= 100 && step % 9 === 7)) this.press(1, a.mp >= 200 ? 'D' : 'C')
      else if (step % 5 === 3) this.dir(1, 'right')
      else if (a.stacks && gap <= basicRange(a, kick)) this.press(1, 'B')
      else if (gap <= punch.range && bonusDamage(punch, gap, b)) this.press(1, 'A')
      else if (kick.repel && bonusDamage(kick, gap, b)) this.press(1, 'B')
      else if (step % 3 === 1 && gap > kick.range + (kick.leap || 0)) this.dir(1, 'left')
      else if (step % 3 === 1)
        this.press(1, gap > punch.range || (!punch.mark && step % 2) ? 'B' : 'A')
      else {
        this.dir(1, directions[(step + a.spec.id * 3) % 4])
        this.press(1, 'A')
        this.dir(1, '')
      }
    }
    tick(dt) {
      if (this.winner !== null) {
        this.roundOver += dt
        return
      }
      if (this.cinema) {
        this.film(dt)
        return
      }
      if (this.freeze > 0) {
        this.freeze = Math.max(0, this.freeze - dt)
        return
      }
      this.t += dt
      if (!this.practice && this.t >= 60 && this.p[0].hp !== this.p[1].hp)
        return this.end(this.p[0].hp > this.p[1].hp ? 0 : 1)
      for (const a of this.p)
        if (a.mark && this.t >= a.expires) {
          clearMark(a)
        }
      if (!this.practice) this.ai()
      if (this.cinema) return
      for (const a of this.p) {
        for (const key of ['block', 'hit', 'inv', 'stun', 'root']) a[key] = Math.max(0, a[key] - dt)
        a.dx *= Math.exp(-dt * 7)
        if (Math.abs(a.dx) > 0.1) this.shift(a, a.x + a.dx * dt)
        a.walk = 0
        if (a.jump > 0 && !['rise', 'dive'].includes(a.action && a.action.kind)) {
          a.vy -= dt * 14
          a.jump = Math.max(0, a.jump + dt * a.vy)
          if (!a.jump) this.emit('land', a)
        }
        if (a.action) {
          this.attack(a, dt)
          if (this.winner !== null || this.freeze) return
          continue
        }
        if (a.stun > 0) continue
        if (a.queue) {
          if (this.t <= a.queue.expires) this.execute(a, a.queue)
          a.queue = null
          if (this.cinema) return
          if (a.action) continue
        }
        // A quick double tap completes its initial step even if released.
        // Holding the second input keeps the pace until a turn, attack or impact.
        if (a.dash && this.t >= a.dashUntil && !a.dir) a.dash = 0
        a.guard = defending(a) && (a.block > 0 || this.threatened(a))
        a.crouch = a.dir === 'down' && !a.guard && !a.jump
        if (a.guard || a.root) {
          resetStride(a)
          continue
        }
        if (a.up > 0 && (a.up -= dt) <= 0 && !a.jump) {
          a.jump = 0.01
          a.vy = 4.4
          this.emit('jump', a)
        }
        a.walk = a.dash || horizontal(a.dir)
        const forward = a.walk === a.face
        const speed = a.dash ? (forward ? 120 : 104) : forward ? 72 : 57
        const start = a.x
        this.shift(a, a.x + a.walk * dt * speed)
        groundStep(a, a.x - start, dt)
        if (a.x === start) a.walk = 0
      }
      for (let i = this.shots.length - 1; i >= 0; i--) {
        if (!this.projectile(this.shots[i], dt)) this.shots.splice(i, 1)
        if (this.winner !== null) return
      }
    }
  }
  return { roster, directions, arrows, stages, Match, clamp, basicRange, bonusDamage, markLife, maxHp }
})()
if (typeof module !== 'undefined') module.exports = Arcade
