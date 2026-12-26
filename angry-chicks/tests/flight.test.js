const {test}=require('node:test');
const assert=require('node:assert/strict');
const F=require('../web/flight.js');

function shoot(s,kind,dx,tap=-1,dy=96) {
  assert.equal(s.stage,'ready');
  s.kind=kind;
  F.fire(s,F.aim(dx,dy));
  assert.equal(s.stage,'air');
  for(let i=0;s.stage==='air'||s.stage==='settle';i++) {
    assert.ok(i<540);
    if(i===tap) F.skill(s);
    F.tick(s);
  }
}
test('Dragging down and right launches up and left. Short pulls cancel.',()=>{
  const s=F.create(0);
  F.fire(s,F.aim(30,10));
  assert.equal(s.available.length,3);
  const a=F.aim(54,96);
  assert.ok(a.vx<0 && a.vy<0 && a.power===1);
  const hit=F.path(a,s).pop();
  assert.ok(hit.hit);
  F.fire(s,a);
  const b=s.birds[0];
  while(s.stage==='air') F.tick(s);
  assert.equal(hit.x,b.x);
  assert.equal(hit.y,b.y);
  assert.equal(s.targets.length,3);
  assert.ok(s.events.some(e=>e.type==="pads"));
});
test('Each chick is single use. A split has three projectiles.',()=>{
  const s=F.create(0);
  s.kind=1;
  F.fire(s,F.aim(0,96));
  F.skill(s);F.skill(s);
  assert.equal(s.birds.length,3);
  while(s.stage==='air'||s.stage==='settle') F.tick(s);
  s.kind=1;
  F.fire(s,F.aim(0,96));
  assert.notEqual(s.stage,'air');
});
test('Three misses end the level',()=>{
  const s=F.create(0);
  for(let k=0;k<3;k++) shoot(s,k,0,-1,14);
  assert.equal(s.stage,'lost');
});
test('All 20 levels have a three-star solution, including moving formations',()=>{
  // [chick, pull offset, skill tick]. One physics tick is 1/120 second.
  const routes=[
    [[1,0,56]], [[0,0]], [[1,16,36]],
    [[1,-28,24],[2,20]], [[1,8,36]], [[1,0,60]],
    [[1,56,48],[2,0,48]], [[1,36,0]], [[1,0,0],[2,-8]],
    [[1,0,68]], [[1,-24,36]], [[0,-8,22],[1,0,22]],
    [[1,0,76]], [[1,64,76],[2,0,36]], [[1,0,60]],
    [[1,-4,64],[2,0,68]], [[0,-40,50]], [[1,0,68]],
    [[1,0,76]], [[0,-18,30],[2,25]]
  ];
  assert.equal(routes.length,F.levels.length);
  routes.forEach((shots,i)=>{
    const s=F.create(i);
    for(const shot of shots) shoot(s,...shot);
    assert.equal(s.stage,'won','level '+(i+1));
    assert.equal(s.stars,3);
    assert.equal(s.events.filter(e=>e.type==='hit').length,s.total);
  });
});
test('Moving cover is forecast without mutating the board',()=>{
  const s=F.create(12);
  const box=s.props.find(p=>p.type==='boxes');
  const a=F.aim(0,96);
  const clear=F.path(a,s);
  assert.equal(box.x,200);
  for(let j=0;j<126;j++) F.tick(s);
  const before=structuredClone(s);
  const blocked=F.path(a,s);
  assert.deepEqual(s,before);
  assert.ok(blocked.length<clear.length);
  shoot(s,0,0);
  assert.ok(s.events.some(e=>e.type==='boxes'));
});
test('Aim accounts for moving targets without changing the live formation',()=>{
  const s=F.create(2);
  for(let i=0;i<50;i++) F.tick(s);
  const a=F.aim(-25,96), before=structuredClone(s);
  const hit=F.path(a,s).find(p=>p.hit);
  assert.deepEqual(s,before);
  assert.ok(hit.hit);
  F.fire(s,a);
  const b=s.birds[0];
  while(s.stage==='air' && s.combo===0) F.tick(s);
  assert.equal(hit.x,b.x);
  assert.equal(hit.y,b.y);
});
test('Lightning punches through both middle targets, and a barrel chain only detonates once per barrel',()=>{
  const s=F.create(0);
  shoot(s,0,0);
  assert.equal(s.combo,2);
  assert.equal(s.props.filter(p=>p.type==='stars').length,0);
  const t=F.create(1);
  shoot(t,0,0);
  assert.equal(t.events.filter(e=>e.type==='blast').length,3);
  assert.equal(t.combo,4);
});
test('A crate absorbs a normal shot and breaks. A dash can punch through both.',()=>{
  const s=F.create(2),boost=F.create(2);
  shoot(s,0,0);
  shoot(boost,0,0,18);
  assert.equal(s.events.filter(e=>e.type==='boxes').length,1);
  assert.equal(boost.events.filter(e=>e.type==='boxes').length,2);
});
test('Wings cycle while flying and a mid-air tap redirects the yellow chick',()=>{
  const s=F.create(0);
  F.fire(s,F.aim(0,96));
  for(let n=0;n<40;n++) F.tick(s);
  const b=s.birds[0];
  assert.ok(b.phase>2*Math.PI);
  F.skill(s,{x:329,y:200});
  assert.ok(b.hot && b.vx>0);
  while(s.stage==='air') F.tick(s);
  assert.ok(!s.targets.some(t=>t.id===2));
});
test('The gem forecast and spike interception match live play without spending items',()=>{
  const s=F.create(19), before=structuredClone(s);
  assert.ok(F.path(F.aim(-13,96),s).pop().critical);
  assert.ok(F.path(F.aim(-23,96),s).pop().blocked);
  assert.deepEqual(s,before);
  shoot(s,0,-23);
  assert.equal(s.boss.hp,6);
  assert.ok(s.missed);
  shoot(before,0,-13);
  assert.equal(before.boss.hp,3);
  assert.ok(before.events.some(e=>e.critical && e.loss===3));
});
test('Boost shatters spikes, the king speeds up at half health and defeat stops the barrage',()=>{
  const s=F.create(19);
  shoot(s,0,-18,30);
  assert.ok(s.events.some(e=>e.type==='spike'));
  assert.equal(s.boss.hp,3);
  assert.ok(s.boss.shield>0);
  const phase=s.boss.phase;
  F.tick(s);
  assert.ok(s.boss.phase-phase>2*F.dt);
  shoot(s,2,25);
  assert.equal(s.boss.hp,0);
  assert.equal(s.boss.spikes.length,0);
  assert.equal(s.stage,'won');
});
