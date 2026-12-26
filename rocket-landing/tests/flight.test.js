const assert = require('node:assert/strict');
const test = require('node:test');
const source = require('node:fs').readFileSync(__dirname + '/../web/flight.js', 'utf8');
const F = require('node:vm').runInNewContext(source + ';Flight');

for (const [index, mission] of F.missions.slice(0,3).entries()) {
  test(mission.name + '可按提示手动着陆', () => {
    const s = F.create(index);
    for (let i = 0; i < 100 && !s.result; i++) {
      const dx = mission.target - s.x;
      const turn = Math.abs(dx) > 4 ? Math.sign(dx) : 0;
      const burn = F.cue(s).includes('减速');
      for (let j = 0; j < 24; j++) F.step(s, turn, burn);
    }
    assert.equal(s.result, 'safe');
    assert.ok(s.fuel > 0 && s.fuel < 1);
    assert.equal(s.h, 0);
    const before = JSON.stringify(s);
    F.step(s, 1, true);
    assert.equal(JSON.stringify(s), before);
  });
  test(mission.name + '在安全边界内通过，超出任一限制失败', () => {
    const m = mission;
    const s = {m, x:m.target + m.margin, v:m.speed, vx:-m.drift, angle:-m.tilt};
    assert.equal(F.verdict(s), 'safe');
    assert.equal(F.verdict({...s, x:s.x+.1}), 'miss');
    assert.equal(F.verdict({...s, v:s.v+.1}), 'fast');
    assert.equal(F.verdict({...s, vx:s.vx-.1}), 'drift');
    assert.equal(F.verdict({...s, angle:s.angle-.1}), 'tilt');
  });
}
test('一直点火会升高、耗尽燃料，随后高速坠落', () => {
  const s = F.create(0);
  for (let i = 0; i < 3700; i++) F.step(s, 0, true);
  assert.ok(s.h > 120);
  assert.equal(s.fuel, 0);
  assert.equal(s.thrust, 0);
  for (let i = 0; i < 3000; i++) F.step(s, 0, true);
  assert.equal(s.result, 'fast');
});
test('不点火时坠落，持续斜推时越界', () => {
  const free = F.create(0), side = F.create(0);
  for (let i = 0; i < 1200; i++) {
    F.step(free,0,false);
    // A little braking keeps the rocket airborne until it crosses the boundary.
    F.step(side,.95,.25);
  }
  assert.equal(free.result,'fast');
  assert.equal(side.result,'outside');
});
test('摇杆死区、斜推和回中', () => {
  assert.equal(F.stick(.12,-.1).steer,0);
  assert.equal(F.stick(.12,-.1).throttle,0);
  assert.equal(F.stick(0,.9).throttle,0);
  assert.equal(F.stick(-.5,-.5).steer,-.5);
  assert.equal(F.stick(-.5,-.5).throttle,.5);
  assert.equal(F.stick(1,-2).throttle,1);
  const s=F.create(0);
  F.step(s,0,.5);
  assert.equal(s.thrust,.5);
  F.step(s,0,0);
  assert.equal(s.thrust,0);
});

test('正常减速后，最后六米可用三秒以上，回中不反弹', () => {
  for (const index of [0,1,2]) {
    const s=F.create(index);
    s.h=6;
    s.v=2;
    s.x=s.m.target;
    while (!s.result && s.time<6) {
      F.step(s,0,0);
      assert.ok(s.v>0);
    }
    assert.equal(s.result,'safe');
    assert.ok(s.time>3 && s.time<4);
    assert.ok(s.fuel<1);
  }
});
test('低空小幅斜推能继续放慢，松开后横漂迅速减弱', () => {
  const low=F.create(0), high=F.create(0);
  low.h=6;
  low.v=high.v=1.65;
  for(let i=0;i<120;i++) {
    F.step(low,.5,.5);
    F.step(high,.5,.5);
  }
  assert.ok(low.v>0 && low.v<1.3);
  assert.ok(low.vx>0 && low.vx<high.vx*.5);
  for(let i=0;i<60;i++) F.step(low,0,0);
  assert.ok(low.vx<.25 && low.v<1.7);
});
test('低空持续满推时仍能缓降，没油则无法辅助刹车', () => {
  const full=F.create(0), empty=F.create(0);
  full.h=empty.h=5;
  full.v=empty.v=2.5;
  empty.fuel=0;
  for(let i=0;i<360;i++) {
    F.step(full,0,1);
    F.step(empty,0,1);
  }
  assert.ok(full.h>0 && full.v>0 && full.v<.5);
  assert.equal(empty.thrust,0);
  assert.equal(empty.assist,0);
  assert.ok(empty.v>5);
});

const {route}=require('./route.cjs');
test('一塔双收先右后左，两侧夹持范围独立，夹紧后目标不移动',()=>{
  for(const phase of [0,1]) {
    const {s}=route(19,phase);
    assert.equal(s.result,'safe');
    assert.ok((phase?-1:1)*s.m.target>s.m.margin);
    assert.equal(F.course(19,s.time+2,phase).target,s.m.target);
    assert.equal(F.verdict({...s,x:-s.m.target}),'miss');
  }
});
test('20 关及第二枚飞船均能通过，最后六米留足三秒',()=>{
  assert.equal(F.missions.length,20);
  for (let i=0;i<=20;i++) {
    const {s,finalSeconds}=route(Math.min(i,19),Number(i===20));
    assert.equal(s.result,'safe',s.m.name);
    assert.ok(finalSeconds>=3,s.m.name);
    assert.ok(s.fuel>0);
    if(s.index===10) assert.equal(s.aurora,true);
    if(s.index===13) assert.ok(s.fuel<.12);
  }
  const plain=route(10,0,false).s;
  assert.equal(plain.aurora,false);
  assert.equal(plain.result,'safe');
});
test('漂移和撞击按目标相对速度计算，区分补给船和错误塔架',()=>{
  const boat=F.create(5),wave=F.create(6);
  boat.x=boat.m.target; boat.v=1.6; boat.vx=3.6;
  assert.equal(F.verdict(boat),'safe');
  boat.vx=-2;
  assert.equal(F.verdict(boat),'drift');
  wave.x=wave.m.target; wave.v=1.65; wave.up=1.3;
  assert.equal(F.verdict(wave),'fast');
  wave.up=-1.3;
  assert.equal(F.verdict(wave),'safe');
  const supply=F.create(8),other=F.create(18);
  supply.x=F.supply(0); other.x=-16;
  assert.equal(F.verdict(supply),'supply');
  assert.equal(F.verdict(other),'wrong');
});
test('冰岩、吊机和舱盖会拦住未避让的火箭',()=>{
  for (const i of [11,12,14,15,17]){
    const s=F.create(i);
    s.h=s.m.gate.h+.01;s.x=i===17?s.m.target:26;
    F.step(s,0,0);
    assert.equal(s.result,i===17?'closed':i===15?'crane':'ice');
  }
});
test('船坞周期开放，已经进入后关闭不影响着陆',()=>{
  for (const time of [14,27]){
    const s=F.create(17);
    Object.assign(s,{h:7.01,v:1.6,time,x:s.m.target});
    F.step(s,0,0);
    assert.ok(s.passed);
    s.time+=7;
    assert.equal(F.door(s.time).open,false);
    while(!s.result) F.step(s,0,0);
    assert.equal(s.result,'safe');
  }
  assert.equal(F.door(0).progress,0);
  assert.equal(F.door(13).progress,1);
});
test('甲板和夹臂的移动可重复，进背风区风力归零',()=>{
  assert.equal(F.course(4,14).target,15);
  assert.ok(F.course(5,18).target>F.course(5,14).target);
  assert.equal(F.course(16,17).lift,0);
  for(const i of [3,9,18]) {
    const s=F.create(i);
    s.h=30;
    F.step(s,0,0);
    assert.equal(Math.abs(s.wind),0);
  }
  for(const i of [4,5,6,7,8,9,16]){
    const start=JSON.stringify(F.create(i));
    route(i);
    assert.equal(JSON.stringify(F.create(i)),start);
  }
});

test('高空下降和点火响应加快，低空满推仍可慢降',()=>{
  const coast=F.create(0),burn=F.create(0),low=F.create(0);
  low.h=6;
  low.v=1.8;
  assert.equal(coast.v,13);
  for(let frame=0;frame<120;frame++) {
    F.step(coast,0,0);
    F.step(burn,0,1);
    F.step(low,0,1);
  }
  assert.ok(coast.v>14.5 && coast.v<14.7);
  assert.ok(burn.v>3.6 && burn.v<3.9);
  assert.ok(low.v>.4 && low.v<.65);
  assert.equal(coast.fuel,1);
});

test('第一关松杆约 4.8 秒提示减速，继续放手约 7 秒撞地',()=>{
  const s=F.create(0);
  while (!s.braking && s.time<5) F.step(s,0,0);
  assert.ok(s.braking && s.time>4.7 && s.time<4.9);
  while (!s.result && s.time<8) F.step(s,0,0);
  assert.equal(s.result,'fast');
  assert.ok(s.time>6.9 && s.time<7.2);
});
