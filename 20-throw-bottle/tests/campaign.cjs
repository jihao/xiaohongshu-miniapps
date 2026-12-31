const test=require('node:test')
const assert=require('node:assert/strict')
const {Campaign:C}=require('../web/campaign.js')
const {Flip}=require('../web/physics.js')
const {Liquid}=require('../web/liquid.js')

// Lateral displacement in lanes, then depth direction. These inputs describe
// the intended route independently of the level definitions in the game.
const routes=[
  [[0,0]], [[0,0],[0,0]], [[0,0],[0,0]], [[-1,0]],
  [[1,0],[1,0]], [[-2,0],[2,0]], [[0,1]], [[0,1],[0,-1]],
  [[-1,1],[2,-1]], [[-1,0],[2,1],[-2,0],[1,-1]]
]
function toss(run,dx,dz,edge=1.1,ms=560,speed=1,fill='classic') {
  const p=C.plan(run)
  assert.equal(p.dz,dz)
  const rise=(dz<0?-1:1)*(speed>=2&&!dz?.32:.20)
  const b=C.launch(p,rise,speed,dx*.16,edge,ms,fill)
  b.fluid=Liquid.create(b.water)
  b.fluid.vy=.75*b.vy
  while (!b.done) {
    Flip.tick(b)
    Liquid.update(b.fluid,b,Flip.gravity)
  }
  return b
}

test('十关按顺序解锁，手机宽窄屏都能完成全部落点，最后一关后才开放水量',()=>{
  for (const edge of [1,1.44]) {
    const stars=C.restore()
    for (let i=0;i<routes.length;i++) {
      const run=C.start(i+1)
      assert.ok(C.unlocked(stars,i+1))
      assert.ok(!C.unlocked(stars,i+2))
      for (const [dx,dz] of routes[i]) {
        const b=toss(run,dx,dz,edge)
        assert.ok(b.stable>=.5)
        assert.ok(C.score(run,b),'关卡 '+(i+1)+' 步骤 '+run.step)
        assert.ok(!C.cleared(stars))
      }
      assert.equal(run.award,3)
      stars[i]=run.award
    }
    assert.ok(C.cleared(C.restore(stars)))
  }
})

test('第 2 关允许失手，第 3 关失手后重新连立',()=>{
  for (const id of [2,3]) {
    const run=C.start(id)
    C.score(run,toss(run,0,0))
    C.score(run,{win:false})
    assert.equal(run.step,id===2?1:0)
    C.score(run,toss(run,0,0,1,560,2))
    assert.equal(run.end,id===2)
    if (!run.end) C.score(run,toss(run,0,0))
    assert.equal(run.award,5)
  }
})

test('第 4 关左右任选，前九关仍然各限五投',()=>{
  for (const dx of [-1,1]) {
    const run=C.start(4)
    assert.ok(!C.score(run,toss(run,0,0)))
    assert.ok(C.score(run,toss(run,dx,0)))
  }
  for(let id=1;id<=9;id++) {
    const run=C.start(id)
    for(let i=1;i<=5;i++) {
      C.score(run,{win:false})
      assert.equal(run.end,i===5)
    }
  }
})

test('第 10 关落错位置保留进度，失手六次后仍可在第十投过关',()=>{
  const run=C.start(10)
  assert.ok(C.score(run,toss(run,-1,0)))
  for(let i=0;i<6;i++) {
    const miss=toss(run,1,1)
    assert.ok(miss.win && !C.score(run,miss))
    assert.equal(run.step,1)
    assert.ok(!run.end)
  }
  for (const [dx,dz] of routes[9].slice(1)) assert.ok(C.score(run,toss(run,dx,dz)))
  assert.equal(run.attempts.length,10)
  assert.ok(run.end && run.award===1)
})

test('第 10 关第十投失败后结束，不能再补投',()=>{
  const run=C.start(10)
  for (let i=0;i<10;i++) {
    assert.ok(!run.end)
    C.score(run,{win:false})
  }
  assert.ok(run.end && !run.award)
  assert.ok(!C.score(run,toss(run,-1,0)))
  assert.equal(run.attempts.length,10)
})

test('第 8 关回抛时长控制远近，短投与越过本桌均不得分',()=>{
  const run=C.start(8)
  C.score(run,toss(run,0,1))
  assert.ok(!C.score(run,toss(run,0,-1,1,200)))
  assert.ok(!C.score(run,toss(run,0,-1,1,1400)))
  assert.ok(C.score(run,toss(run,0,-1)))
  assert.equal(run.award,1)
})

test('旧试玩纪录及不连续的存档都不能提前解锁水量，通关无需满星',()=>{
  assert.deepEqual(C.restore(7),Array(10).fill(0))
  assert.deepEqual(C.restore([3,7,0,3,1]),[3,7,0,0,0,0,0,0,0,0])
  assert.ok(!C.cleared(C.restore(Array(9).fill(7))))
  assert.ok(C.cleared(C.restore(Array(10).fill(1))))
})

test('经典水量可以集齐 30 星，两种奖励水量也能完成最后一关的往返路线',()=>{
  for (const [i,route] of routes.entries()) {
    const run=C.start(i+1)
    for (const [dx,dz] of route) {
      assert.ok(C.score(run,toss(run,dx,dz,1.1,560,dz?2.1:2)))
    }
    assert.equal(run.award,7)
  }
  for (const [fill,ms,local,across] of [['half',670,1.2,1.2],['full',850,1.75,1.45]]) {
    const run=C.start(10)
    for (const [dx,dz] of routes[9]) {
      assert.ok(C.score(run,toss(run,dx,dz,1.1,ms,dz?across:local,fill)),fill+' '+run.step)
    }
    assert.ok(run.award)
  }
})
