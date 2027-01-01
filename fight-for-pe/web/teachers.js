'use strict'

const Faculty = (() => {
  // Telegraph duration, damage per hit, projectile travel time (zero for field attacks).
  function skill(id, name, warn, damage, flight = 0, count = 1) {
    return { id, name, warn, damage, flight, count }
  }
  const teachers = [
    {
      id: 'math',
      name: '数学',
      title: '几何高手',
      color: '#4ceaff',
      line: '最后一节，再讲一道题。',
      note: '三角尺会回旋，肩撞会把人推回去。',
      skills: [skill('ruler', '回旋三角尺', 0.7, 10, 0.6), skill('shoulder', '压肩突进', 0.5, 8)]
    },
    {
      id: 'ink',
      name: '语文',
      title: '笔走龙蛇',
      color: '#ff9391',
      line: '这一笔，写个「赢」字。',
      note: '顿笔放墨燕，横扫能扫过整条跑道。',
      skills: [skill('swallow', '墨燕穿云', 0.62, 13, 0.64), skill('sweep', '一字横扫', 0.95, 18)]
    },
    {
      id: 'art',
      name: '美术',
      title: '追光画家',
      color: '#ffbc36',
      line: '别动，借点阳光调个色。',
      note: '颜料挤窄跑道，摘下太阳能减少藤蔓。',
      skills: [skill('sun', '双日临空', 0.7, 9, 0.67, 2), skill('paint', '泼彩星夜', 0.86, 14)]
    },
    {
      id: 'bio',
      name: '生物',
      title: '温室园丁',
      color: '#87f567',
      line: '听，种子发芽了。',
      note: '花苞吐籽，藤蔓缠脚。冲刺能跨藤。',
      skills: [
        skill('seed', '花苞连射', 0.6, 9, 0.55, 2),
        skill('vine', '荆棘缠绕', 0.78, 14),
        skill('bite', '捕蝇草突袭', 0.8, 16)
      ]
    },
    {
      id: 'geo',
      name: '地理',
      title: '山海行者',
      color: '#68ccff',
      line: '站稳了，脚下可是板块。',
      note: '迎坡冲刺能起跳，空中出拳可砸落。',
      skills: [
        skill('ridge', '地脊隆起', 1, 16),
        skill('tide', '回卷浪潮', 0.86, 14),
        skill('rock', '飞岩坠落', 0.61, 15, 0.73)
      ]
    },
    {
      id: 'physics',
      name: '物理',
      title: '力场先锋',
      color: '#5be4ff',
      line: '试试重力加速度。',
      note: '磁力把你吸近，腾空后会砸向落点。',
      skills: [skill('magnet', '磁极牵引', 0.72, 12, 0.62), skill('drop', '重力坠击', 0.95, 21)]
    },
    {
      id: 'chem',
      name: '化学',
      title: '反应专家',
      color: '#e597ff',
      line: '这次实验，保持距离。',
      note: '两瓶试剂接连飞来，脚下出现反应圈。',
      skills: [skill('flask', '双剂飞瓶', 0.62, 9, 0.68, 2), skill('blast', '延时爆燃', 1.04, 20)]
    },
    {
      id: 'music',
      name: '音乐',
      title: '节奏指挥',
      color: '#ff9dcd',
      line: '跟上节拍，三、二、一！',
      note: '三连音逐拍袭来，重拍会把人推远。',
      skills: [skill('note', '三连音', 0.6, 7, 0.48, 3), skill('bass', '低音震场', 0.85, 17)]
    },
    {
      id: 'english',
      name: '英语',
      title: '速读达人',
      color: '#ffdf72',
      line: 'Just one more word!',
      note: '翻书会虚晃一次，落下的词典才有伤害。',
      skills: [skill('page', '飞页速读', 0.52, 11, 0.49), skill('book', '词典重压', 1.18, 20)]
    }
  ]
  class Schedule {
    constructor() {
      this.results = {}
      this.suns = 1
    }
    record(d) {
      if (!d.result) return
      this.results[d.teacher.id] = d.result
      if (d.teacher.id === 'art' && d.result !== 'loss') this.suns = d.suns
    }
    get saved() {
      return teachers.slice(0, 5).filter((t) => this.results[t.id] === 'win').length
    }
  }
  function prepare(d) {
    const list = d.teacher.skills
    d.reply = d.ai === 'recoil'
    d.skill = list[d.round++ % list.length]
    d.remaining = d.skill.count
    d.aim = d.x
    d.phase('cast', d.skill.warn)
    d.emit('warn', d.y)
  }
  function fire(d) {
    d.remaining--
    d.shots++
    d.aim = d.x
    d.phase('shot', d.skill.flight)
    d.ball = { x: d.y - 5, h: 0.7 }
    d.emit('swing', d.y)
  }
  function projectile(d, p) {
    const id = d.skill.id
    const b = d.ball
    b.x = d.home - 5 - (d.home - d.aim - 10) * p
    const arc = id === 'flask' || id === 'rock' || id === 'sun' ? 0.57 : id === 'note' ? 0.08 : 0.23
    b.h = 0.63 + arc * Math.sin(Math.PI * p) + (id === 'swallow' ? 0.1 * Math.sin(p * 9) : 0)
    if (b.x > d.x + 5 && p < 1) return
    if (b.x <= d.x + 6 && d.guard >= d.t) {
      if (id === 'sun') d.suns = Math.max(0, d.suns - 1)
      return d.receive(false)
    }
    if (b.x <= d.x + 6 || d.evade > d.t) d.hurt(d.skill.damage, id)
    if (d.result) return
    d.ball = null
    if (d.remaining > 0) d.phase('repeat', id === 'note' ? 0.13 : 0.24)
    else d.phase('rest', 0.64)
  }
  function strike(d) {
    const id = d.skill.id
    const distance = Math.abs(d.x - d.aim)
    const targeted = ['drop', 'vine', 'blast', 'book', 'bite', 'ridge'].includes(id)
    if (id === 'paint') d.paint = Math.min(20, d.paint + 7)
    if (!d.airborne && (!targeted || distance < 9)) {
      const hit = d.hurt(d.skill.damage, id)
      if (hit && !d.result) {
        if (id === 'vine') d.rooted = d.t + 0.85
        if (id === 'bass') d.x = Math.max(0, d.x - 17)
        if (id === 'tide') d.pullUntil = d.t + 0.55
      }
    }
    if (!d.result) {
      d.phase('strike', 0.35)
      d.emit('crash', d.aim)
    }
  }
  function tick(d, dt) {
    const age = d.t - d.begin
    const id = d.skill && d.skill.id
    if (d.ai === 'cast' && id === 'drop') {
      const progress = Math.min(1, age / d.skill.warn)
      const landing = Math.min(100, d.aim + 10)
      d.y = Math.max(d.x + 10, d.home + (landing - d.home) * progress * progress)
    }
    if (d.ai === 'cast' && id === 'magnet' && !d.defending && d.move !== 'back')
      d.x = Math.min(d.y - 10, d.x + dt * 19)
    if (d.t < d.pullUntil && !d.defending && d.move !== 'back') d.x = Math.min(d.y - 10, d.x + dt * 31)
    if (d.paint) {
      d.x = Math.min(90 - d.paint, Math.max(d.paint, d.x))
      d.y = Math.max(d.x + 10, Math.min(d.y, 100 - d.paint))
    }
    if (d.ai === 'shot') {
      projectile(d, Math.min(1, age / d.skill.flight))
      return true
    }
    if (d.ai === 'cast' && d.t >= d.stop) {
      if (d.skill.flight) fire(d)
      else strike(d)
      return true
    }
    if (d.t < d.stop) return false
    if (d.ai === 'repeat') {
      fire(d)
      return true
    }
    if (d.ai === 'strike') {
      d.phase('rest', 0.52)
      return true
    }
    if (d.ai === 'set' || d.ai === 'spike' || d.ai === 'jump') return false
    if (d.ai === 'hurt' && d.y - d.x < 19 && d.y <= 87) d.phase('jump', 0.42)
    else prepare(d)
    return true
  }
  return { teachers, Schedule, tick, prepare }
})()
if (typeof module !== 'undefined') module.exports = Faculty
