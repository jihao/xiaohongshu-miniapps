const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../web/drive.js');

test('staged introduction, fork routes, and enough separation even at nitro speed',()=>{
  for(const [i,order] of D.levels.entries()) {
    const paths=order.paths || [order];
    assert.equal(D.create(i).twoWay,i>=3);
    if(i>=3 && i<=5) assert.ok(paths.some(p=>p.route.some(e=>e.kind==='works')));
    for(const p of paths) {
      if(i<3)assert.ok(!p.route.some(e=>e.kind==='works'));
      assert.equal(p.traffic.length>0,i>=6);
      for(const trigger of p.traffic) {
        // At 115 km/h the player covers at most 36 m before passing.
        assert.ok(trigger>(order.fork||0));
        assert.ok(p.length-trigger>36);
        for(const e of p.route) if(e.kind==='works') {
          assert.ok(e.end<trigger || e.start-trigger>=52);
        }
      }
    }
  }
});

test('road, contact points, and the green route agree across the diversion',()=>{
  const s=D.create(3);
  for(let d=0;d<=65;d+=.25) {
    assert.equal(D.lane(d,s.route),0);
    const x=D.guide(d,s.route);
    const road=D.roadView(d,x,s.route,true)(0);
    const offset=D.lateral(d,x,s.route);
    assert.ok(Math.abs(road.x+offset-D.carX(x))<1e-6);
    assert.ok(Math.abs(offset-D.rightLane*(1+2*x))<1e-6);
  }
  assert.equal(D.guide(41,s.route),-1);
  assert.equal(D.guide(64,s.route),0);
});

test('each work site hits only once, cancels boost and costs a star',()=>{
  const s=D.create(3,5);
  s.d=37.9;s.speed=18;
  D.nitro(s);
  D.step(s,0,0);
  assert.equal(s.boost,0);
  assert.ok(s.speed<13 && s.shake>0 && s.hit>0);
  assert.ok(D.result(s).stars<5);
  while(s.d<56)D.step(s,0,0);
  assert.equal(s.crashes,1);
  assert.ok(s.items.some(p=>p.travel>0));
  const late=D.create(3);
  late.d=40;late.speed=8;late.x=-1;
  while(late.d<47)D.step(late,0,1);
  assert.equal(late.crashes,1);
});

test('the scooter clears a narrower gap and traffic closes at the sum of both speeds',()=>{
  for(const car of [D.scooter,0]) {
    const s=D.create(3,car);
    s.d=38;s.x=-.7;s.speed=10;
    D.step(s,-.7,0);
    assert.equal(s.crashes,car===0?1:0);
    const t=D.create(6,car);
    t.d=2;t.speed=15;
    D.step(t,0,0);
    const v=t.oncoming;
    assert.ok(Math.abs(44-v.distance-(v.speed+15)/60)<1e-6);
    while(!t.passed)D.step(t,-1,0);
    assert.equal(t.crashes,1);
    assert.equal(t.oncoming,null);
  }
});

test('all seven vehicles can follow the detours and meet every car without contact on both branches',()=>{
  for(const [level,l] of D.levels.entries())for(const path of l.fork?[0,1]:[0]){
    for(const car of D.garageOrder){
      const s=D.create(level,car);
      for(let i=0;i<3600 && !s.done;i++){
        if(s.waiting)D.choosePath(s,path);
        const r=s.route.find(e=>e.end>s.d);
        const gate=r && r.kind==='gate';
        const brake=r && !gate && r.start-s.d<=(s.chapter===2?21:15);
        const steer=r && r.kind==='works'?D.guide(s.d+1.8,s.route):brake?r.dir:0;
        D.step(s,steer,gate?-1:brake?1:0);
      }
      const id=[level+1,path,car].join('/');
      assert.ok(s.done,id);
      assert.equal(s.passed,s.traffic.length,id);
      assert.equal(s.crashes,0,id);
      assert.equal(s.hit,0,id);
    }
  }
});
