const test = require('node:test')
const assert = require('node:assert/strict')
const { Flip } = require('../web/physics.js')
const { Liquid } = require('../web/liquid.js')

function throwBottle(rise,speed,watch) {
  const b=Flip.launch(rise,speed,0,1)
  const f=b.fluid=Liquid.create()
  f.vy=b.vy*.75
  const count=f.drops.length
  while (!b.done) {
    Flip.tick(b)
    Liquid.update(f,b,Flip.gravity)
    assert.equal(f.drops.length,count)
    for (const p of f.drops) {
      assert.ok(p.y>=4 && p.y<=176 && Math.abs(p.x)<=Liquid.width(p.y))
    }
    if (watch) watch(b,f)
  }
  return b
}

test('松手前后瓶盖位置连续，前后抛的落点分开，得分规则一致', () => {
  for (const [rise,speed,score] of [[.20,1,1],[.32,2,3],[.47,3,6]]) {
    for (const sign of [-1,1]) {
      const held=Flip.grip(sign*rise,.1)
      const launch=Flip.launch(sign*rise,speed,.1,1)
      for (const axis of ['x','y','z']) assert.equal(held[axis],launch[axis])
      const b=throwBottle(sign*rise,speed)
      assert.ok(b.z*sign>.4 && b.z*sign<.8)
      assert.equal(b.points,score)
    }
  }
})

test('水团在空中沿瓶壁分开，撞桌后回涌并重新汇入瓶底', () => {
  let split=false, offset=0, neck=false, trough=1, rebound=0
  const b=throwBottle(.2,1,(pose,f)=>{
    const mean=f.drops.reduce((sum,p)=>sum+p.y,0)/(200*f.drops.length)
    if (!pose.contact) {
      if (f.drops.some(p=>p.y>160)) neck=true
      if (Liquid.contours(f).length>1) split=true
    } else {
      offset=Math.max(offset,Math.abs(f.offset))
      if (pose.t-pose.contact.time<.09) trough=Math.min(trough,mean)
      else rebound=Math.max(rebound,mean)
    }
  })
  assert.ok(split && neck && offset>.01)
  // The mean water level must rise again by at least 1% of bottle height.
  assert.ok(rebound>trough+.01)
  for(let i=0;i<150;i++) Liquid.advance(b.fluid,b,Flip.gravity)
  assert.ok(b.fluid.drops.every(p=>p.y<72))
  assert.equal(Liquid.contours(b.fluid).length,1)
})

test('提瓶后急停会产生余波，水不会立即冻结', () => {
  const f=Liquid.create(), b=Flip.ready()
  b.vx=1.4
  for(let i=0;i<12;i++) Liquid.advance(f,b,Flip.gravity)
  b.vx=0
  Liquid.advance(f,b,Flip.gravity)
  const atStop=f.offset
  for(let i=0;i<15;i++) Liquid.advance(f,b,Flip.gravity)
  assert.ok(Math.abs(f.offset-atStop)>.004)
})
