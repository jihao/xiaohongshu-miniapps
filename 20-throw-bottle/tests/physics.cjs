const test = require('node:test')
const assert = require('node:assert/strict')
const { launch, tick, wrap } = require('../web/physics.js').Flip

function play(distance, speed, drift=0, width=1) {
  const b = launch(distance, speed, drift, width)
  while (!b.done && b.t<9) tick(b)
  assert.ok(b.done)
  return b
}

test('同一手势可复现，一、二、三圈分别计 1、3、6 分', () => {
  for (const [distance, speed, turns, points] of [[.2,1,1,1],[.32,2,2,3],[.47,3,3,6]]) {
    const b = play(distance, speed)
    assert.equal(b.turns, turns)
    assert.equal(b.points, points)
    assert.ok(b.stable >= .5)
    assert.deepEqual(play(distance, speed), b)
  }
})

test('上升和下降过程中转速逐渐变慢，触桌后会回弹和摇摆', () => {
  const b = launch(.2,1,0,1)
  const initialSpeed = b.w
  while (b.vy>0) tick(b)
  const peakSpeed = b.w
  while (!b.contact) tick(b)
  assert.ok(initialSpeed>peakSpeed && peakSpeed>b.w)
  assert.ok(b.vy>0 && b.sound>0)
  const turns = b.turns
  let rocking = false
  while (!b.done) {
    tick(b)
    if (wrap(b.a)*b.contact.angle<0) rocking = true
    assert.equal(b.turns, turns)
    if (b.t-b.contact.time<.5) assert.equal(b.done,false)
  }
  assert.ok(rocking && b.win)
})

test('没翻够一圈即使站稳也不得分，侧躺和飞出桌面同样不得分', () => {
  const short = play(.14,1.1)
  assert.ok(short.stable>=.5 && short.turns===0 && short.points===0)
  const side = play(.30,1.2)
  assert.ok(Math.abs(wrap(side.a))>1.4 && !side.win)
  for (const drift of [-.45,.45]) {
    const fall = play(.24,.77,drift)
    assert.ok(fall.fell && fall.points===0)
  }
})

test('斜抛可在桌面两侧站稳，宽窄屏均可完成结算', () => {
  for (const drift of [-.18,.18]) {
    const b = play(.21,.9,drift)
    assert.ok(b.win && b.x*drift>0)
  }
  for (const edge of [.97,1.16]) {
    for (let d=.06;d<.51;d+=.025) {
      for (let speed=.3;speed<3.2;speed+=.18) {
        for (const drift of [-.36,0,.4]) {
          const b = play(d,speed,drift,edge)
          assert.ok(Number.isFinite(b.a+b.x+b.y))
          if (!b.fell && b.stable<.5) assert.ok(Math.abs(Math.cos(b.a))<.14 && b.quiet>=.38)
          if (b.win) assert.ok(!b.fell && Math.abs(b.x)<=edge && b.turns>=1)
        }
      }
    }
  }
})

test('短暂摇停时不结算，滚倒后侧躺静止才结束，允许超过四秒',()=>{
  let longest=0
  for (const [k,fill] of [[11,'classic'],[12,'half'],[522,'full']]) {
    const b=launch(.06+(k%83)/180,(k%57)*.06,((k%7)-3)*.075,1.05,undefined,fill)
    while (!b.done && b.t<9) tick(b,()=>.5)
    assert.ok(b.done && !b.win && !b.fell)
    assert.ok(Math.abs(Math.cos(b.a))<.14 && b.quiet>=.38)
    assert.ok(Math.abs(b.w)<.12 && Math.abs(b.vx)<.06 && Math.abs(b.vy)<.085)
    longest=Math.max(longest,b.t)
  }
  assert.ok(longest>4)
})

test('慢慢滚出近桌的半瓶水要等瓶子落出画面再结算',()=>{
  const b=launch(.06+13/180,13*.06,3*.075,1.05,undefined,'half')
  while (!b.done && b.t<9) tick(b,()=>.5)
  assert.ok(b.done && b.fell && b.t>4 && b.y < -2.2)
})
