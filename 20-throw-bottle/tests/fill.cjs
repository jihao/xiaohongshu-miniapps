const test = require('node:test')
const assert = require('node:assert/strict')
const { Flip } = require('../web/physics.js')
const { Liquid } = require('../web/liquid.js')

const gestures = [
  // 水量，单圈速度，远抛按压总时长，远抛双圈速度
  ['classic', 1, 560, 2.1],
  ['half', 1.2, 670, 2.4],
  ['full', 1.45, 850, 2.88]
]

test('原版为默认水量，同一手势下加水会缩短飞行距离，减少转角', () => {
  const launch=fill=>Flip.launch(.2,1,0,1,560,fill)
  assert.deepEqual(launch(),launch('classic'))
  let last
  for (const [fill] of gestures) {
    const b=launch(fill)
    assert.equal(Flip.ready(fill).y,b.com)
    assert.equal(Flip.grip(.2,0,fill).y,b.y)
    if (last) {
      assert.ok(b.com>last.com && b.vy<last.vy)
      assert.ok(b.vz*b.airTime<last.vz*last.airTime)
      assert.ok(b.rate*b.airTime<last.rate*last.airTime)
    }
    last=b
  }
})

test('两档自由液面随水量升高，满瓶质量分布固定，没有自由液面', () => {
  let level=0
  for (const [fill] of gestures) {
    const b=Flip.launch(.2,1,0,1,560,fill)
    const fluid=Liquid.create(b.water)
    const initial=b.com
    const top=Math.max(...fluid.drops.map(p=>p.y))
    while (b.vy>0) {
      Flip.tick(b)
      Liquid.update(fluid,b,Flip.gravity)
    }
    if (fill==='full') {
      assert.ok(fluid.full && fluid.offset===0)
      assert.equal(b.com,initial)
      assert.equal(b.w,b.rate)
    } else {
      assert.ok(top>level && b.com>initial)
      assert.ok(Number.isFinite(fluid.offset))
      level=top
    }
  }
})

test('三种水量均能在单桌和前桌立住，远抛可达成两圈星', () => {
  for (const [fill,speed,ms,double] of gestures) {
    for (const [v,elapsed,turns] of [[speed,undefined,1],[speed,ms,1],[double,ms,2]]) {
      const b=Flip.launch(.2,v,0,1,elapsed,fill)
      b.fluid=Liquid.create(b.water)
      b.fluid.vy=b.vy*.75
      while (!b.done) {
        Flip.tick(b)
        Liquid.update(b.fluid,b,Flip.gravity)
      }
      assert.ok(b.win && b.stable>=.5,fill+' '+v+' '+elapsed)
      assert.equal(b.turns,turns)
      if (elapsed) assert.ok(Flip.onTarget(b.z))
    }
  }
})
