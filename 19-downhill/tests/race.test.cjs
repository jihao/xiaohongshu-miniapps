const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const game = vm.runInNewContext(fs.readFileSync(__dirname + '/../web/race.js','utf8')+'\nDownhill;');
const dt=1/120;
function run(control) {
  const r=game.create();
  while(!r.finished && r.t < 160) {
    game.step(r, control(r), dt);
    assert.ok(Math.abs(r.x)<=3.44 && r.air>=0);
  }
  assert.equal(r.s,game.length);
  assert.equal(r.next,game.gates.length);
  return r;
}
function pilot(r) {
  return (game.lineX(r.s+4)-r.x)*1.1;
}
test('沿引导线可以拿到六个跳台，主动走线快于松手',()=>{
  const clean=run(pilot), idle=run(()=>0);
  assert.equal(clean.jumps,6);
  assert.ok(clean.t < idle.t);
  const end=clean.t;
  game.step(clean,1,dt);
  assert.equal(clean.t,end);
});
test('新开局回到起点，两侧草地都减速',()=>{
  for (const dir of [-1,1]) {
    const r=game.create();
    assert.equal(r.s,0);
    for(let j=0;j<280;j++) game.step(r,dir,dt);
    assert.ok(r.x*dir>2.8 && r.v<10);
  }
});
test('同一个跳台只触发一次，随后能落地',()=>{
  const r=game.create();
  r.s=46.96; r.x=game.gates[0].x;
  game.step(r,0,dt);
  assert.ok(r.air>0 && r.v>12);
  for(let j=0;j<140;j++) game.step(r,0,dt);
  assert.equal(r.air,0);
  assert.equal(r.jumps,1);
});
test('旧石块位置正常通过，地面只保留跳台',()=>{
  assert.equal(game.gates.length,6);
  const r=game.create();
  r.s=87.96; r.x=-1; r.v=20; r.next=1;
  game.step(r,0,dt);
  assert.ok(r.v>19.9 && r.kick===0);
  assert.equal(r.next,1);
});
test('兼容赛道上前推加速、后拉制动，飞行中不加速',()=>{
  const speed=(throttle,brakePower,air=0)=>{
    const r=Object.assign(game.create(),{v:17,throttle,brakePower,air});
    for(let j=0;j<24;j++)game.step(r,0,dt);
    return r.v;
  };
  assert.ok(speed(1,0)>speed(0,0) && speed(0,0)>speed(0,1));
  assert.equal(speed(1,0,2),speed(0,1,2));
});
