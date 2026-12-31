const test=require('node:test')
const assert=require('node:assert/strict')
const {Flip}=require('../web/physics.js')
const {Liquid}=require('../web/liquid.js')
const {Campaign}=require('../web/campaign.js')

function play(speed,roll,elapsed) {
  const b=Flip.launch(.2,speed,0,1,elapsed)
  b.fluid=Liquid.create(b.water)
  b.fluid.vy=b.vy*.75
  let draws=0
  const random=()=>{draws++;return roll}
  while (!b.done) {
    Flip.tick(b,random)
    Liquid.update(b.fluid,b,Flip.gravity)
  }
  return {b,draws}
}

test('瓶盖接近竖直时只在首次碰撞抽一次，抓稳后必须实际平衡半秒',()=>{
  const caught=play(2.07,.1), slipped=play(2.07,.99)
  assert.equal(caught.draws,1)
  assert.equal(slipped.draws,1)
  assert.deepEqual(caught.b.contact,slipped.b.contact)
  assert.ok(caught.b.win && caught.b.inverted && caught.b.stable>=.5)
  assert.ok(Math.abs(Flip.wrap(caught.b.a-Math.PI))<Math.PI/30)
  assert.equal(caught.b.points,1)
  assert.ok(!slipped.b.win && !slipped.b.inverted)
  assert.ok(Math.abs(Math.cos(slipped.b.a))<.1)
})

test('偏角过大不触发倒立，普通正立不使用随机数',()=>{
  const tilted=play(2.11,0), upright=play(1,0)
  assert.equal(tilted.draws,0)
  assert.ok(!tilted.b.win)
  assert.ok(upright.b.win && !upright.b.inverted)
  assert.equal(upright.draws,0)
})

test('远抛瓶盖倒立按完整圈数计分，闯关仍需落在目标内',()=>{
  const {b}=play(2.7,.1,560)
  assert.ok(b.win && b.inverted && Flip.onTarget(b.z))
  assert.equal(b.turns,2)
  assert.equal(b.points,3)
  const center=Campaign.start(7), left=Campaign.start(9)
  assert.ok(Campaign.score(center,b))
  assert.equal(center.award,7)
  assert.ok(!Campaign.score(left,b))
  assert.equal(left.step,0)
  assert.ok(!play(2.7,0,190).b.win)
})

test('没翻满一圈的瓶盖着地不送分',()=>{
  const b=Flip.launch(.2,1,0,1)
  b.rate=.52*2*Math.PI/b.airTime
  while (!b.done) Flip.tick(b,()=>assert.fail('不足一圈不能触发瓶盖抓地'))
  assert.ok(Math.cos(b.contact.angle)<-.95)
  assert.equal(b.turns,0)
  assert.equal(b.points,0)
})
