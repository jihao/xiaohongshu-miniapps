const test = require('node:test')
const assert = require('node:assert/strict')
const {Flip}=require('../web/physics.js')
const {Liquid}=require('../web/liquid.js')

function gesture(elapsed,speed=1,height=840,upDelay=0) {
  const trace=[{t:0,y:.6*height}]
  for (let i=0;i<=8;i++) {
    trace.push({y:height*(.6-speed*.016*i),t:elapsed-upDelay-128+16*i})
  }
  trace.push({t:elapsed,y:trace.at(-1).y})
  return Flip.farGesture(trace,height)
}

function attempt(g,drift=0) {
  const b=Flip.launch(g.rise,g.speed,drift,1.1,g.elapsed)
  b.fluid=Liquid.create()
  b.fluid.vy=.75*b.vy
  assert.equal(b.x,0)
  assert.equal(b.vx,0)
  while (!b.done) {
    Flip.tick(b)
    Liquid.update(b.fluid,b,Flip.gravity)
  }
  return b
}

test('远抛用按下至松手的总时间计算距离，包含上甩和最后一帧',()=>{
  for (const height of [568,840,1024]) {
    for (const elapsed of [200,550,1400]) {
      for (const delay of [0,32]) {
        const g=gesture(elapsed,1,height,delay)
        assert.equal(g.elapsed,elapsed)
        assert.ok(Math.abs(g.speed-1)<.001)
      }
    }
  }
})

test('同样的甩法，短按掉进桌缝，停顿适中可立住，长按越过前桌',()=>{
  const short=attempt(gesture(200)), landed=attempt(gesture(560)), long=attempt(gesture(1200))
  assert.ok(short.fell && short.z<Flip.desks.end && !short.contact)
  assert.ok(landed.win && Flip.onTarget(landed.z) && landed.stable>=.5)
  assert.ok(long.fell && long.z>Flip.desks.end && !long.contact)
  assert.ok(Flip.range(200)<Flip.range(560) && Flip.range(560)<Flip.range(1200))
  assert.ok(Number.isFinite(Flip.range(60000)))
})

test('同样的总时长，上甩速度改变圈数，不改变预定投距',()=>{
  for (const speed of [0,1,1.6,2.2]) {
    const g=gesture(560,speed)
    const b=Flip.launch(g.rise,g.speed,.45,1.1,g.elapsed)
    assert.ok(Math.abs(b.z+b.vz*b.airTime-Flip.range(560))<1e-8)
  }
  const one=attempt(gesture(560,1)),two=attempt(gesture(560,2.2)),missed=attempt(gesture(560,1.5))
  assert.ok(one.win && one.turns===1)
  assert.ok(two.win && two.turns===2)
  assert.ok(Flip.onTarget(missed.z) && !missed.win)
  assert.equal(one.airTime,two.airTime)
})

test('按住直接松手也能扔出，缺少上甩就翻不够一圈',()=>{
  const g=Flip.farGesture([{t:115,y:500},{t:675,y:500}],800)
  const b=attempt(g)
  assert.equal(g.elapsed,560)
  assert.ok(b.contact && !b.win && b.turns===0)
})

test('远抛锁定中线，不受横向偏移影响',()=>{
  for (const drift of [-.36,0,.3]) {
    const b=attempt(gesture(600),drift)
    assert.ok(b.win && Flip.onTarget(b.contact.z) && Flip.onTarget(b.z))
  }
})
