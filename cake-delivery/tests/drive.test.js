const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../web/drive.js');
function play(lead,steer=true,hold=false) {
  const s=D.create();
  for(let i=0;i<3600&&!s.done;i++) {
    const r=D.route.find(r=>s.d>=r.start-lead&&s.d<r.end);
    D.step(s,steer&&r?r.dir:0,hold||r?1:0);
  }
  assert.equal(s.d,D.length);
  return s;
}
test('early braking and steering deliver five stars within the cold window',()=>{
  for(const lead of [10,15,20]) {
    const s=play(lead);
    assert.equal(D.result(s).stars,5);
    assert.equal(s.hit,0);
    assert.ok(s.time<D.ice);
  }
});
test('late braking displaces toppings, missing turns hits the shoulder',()=>{
  const late=D.result(play(0)), missed=play(15,false);
  assert.ok(late.score<75 && late.fallen>0);
  assert.ok(missed.hit>0 && D.result(missed).stars<4);
});
test('riding the brake melts the cream',()=>{
  const s=play(10,true,true);
  assert.ok(s.melt>0 && D.result(s).score<90);
});
test('items stay in box, receipt freezes, replay resets',()=>{
  const s=play(-60,false);
  assert.ok(s.items.every(p=>Math.abs(p.x)<388&&Math.abs(p.y)<382));
  assert.ok(D.result(s).fallen>0);
  const snapshot=JSON.stringify(s);
  D.step(s,1,1);
  assert.equal(JSON.stringify(s),snapshot);
  assert.equal(D.result(D.create()).score,100);
});
test('fruit slides outwards on an unbraked right turn',()=>{
  const s=D.create();
  const berry=s.items[1];
  while(s.d<65) D.step(s,D.lane(s.d),0);
  assert.ok(berry.x<berry.x0-30);
});
test('stick moves in two axes with a dead zone and full diagonal brake',()=>{
  assert.deepEqual(D.axes(3,-5),{steer:0,pedal:0});
  assert.deepEqual(D.axes(76,76),{steer:1,pedal:1});
  assert.deepEqual(D.axes(-80,-90),{steer:-1,pedal:-1});
  assert.ok(D.axes(40,0).steer>0 && D.axes(40,0).steer<1);
});
test('pushing forward accelerates beyond cruise, braking is signed and release recovers',()=>{
  const s=D.create();
  s.speed=15;
  D.step(s,0,-1);
  assert.ok(s.acceleration>0 && s.speed>15);
  for(let i=0;i<60;i++) D.step(s,0,-1);
  assert.ok(s.speed>18 && s.speed<=20);
  const v=s.speed;
  D.step(s,0,1);
  assert.ok(Math.abs((s.speed-v)*60-s.acceleration)<1e-6 && s.acceleration<0);
  for(let i=0;i<120;i++) D.step(s,0,0);
  assert.ok(Math.abs(s.speed-15)<.05);
});
test('body rolls outward on curves and settles on a straight',()=>{
  for (const dir of [-1,1]) {
    const s=D.create(0,0);
    s.speed=15;
    s.d=dir===1?55:124;
    for(let i=0;i<25;i++) D.step(s,dir,0);
    assert.ok(dir*s.roll<-3 && Math.abs(s.roll)<=12);
    s.d=5;
    for(let i=0;i<100;i++) D.step(s,0,0);
    assert.ok(Math.abs(s.roll)<.1);
  }
});
test('road curves ahead in the direction of each turn, then straightens',()=>{
  for(const r of D.route.filter(r=>r.dir)){
    const before=D.roadView(r.start-12,0);
    assert.equal(before(0).x,before(9).x);
    assert.ok((before(35).x-before(0).x)*r.dir>90);
    const inside=D.roadView(r.start+10,r.dir);
    assert.ok((inside(16).x-inside(0).x)*r.dir>80);
    assert.ok(inside(16).z<inside(0).z && inside(16).y<inside(0).y);
    const exit=D.roadView(r.end,0);
    assert.equal(exit(10).x,exit(0).x);
  }
});
test('road centre under rear wheels agrees with shoulder physics',()=>{
  for (let d=0;d<360;d+=.5) {
    for(const x of [-1,0,1]){
      const p=D.roadView(d,x)(0);
      assert.ok(Math.abs(p.x-D.carX(x)-170*(D.lane(d)-x))<1e-6);
    }
  }
});

function chapterRun(level,path,lead) {
  const s=D.create(level);
  for(let i=0;i<3500&&!s.done;i++){
    if(s.waiting) D.choosePath(s,path);
    const r=s.route.find(r=>r.end>s.d);
    const gate=r && r.kind==='gate';
    const brake=r && !gate && r.start-s.d<=lead+(s.chapter===2?6:0);
    D.step(s,brake?r.dir:0,gate?-1:brake?1:0);
  }
  assert.ok(s.done);
  return s;
}
test('each order and both paths reward early braking with five stars',()=>{
  assert.equal(D.levels.length,20);
  assert.equal(new Set(D.levels.map(l=>l.cake)).size,6);
  for(const level of D.levels.keys()) {
    for(const path of D.levels[level].fork?[0,1]:[0]) {
      const careful=chapterRun(level,path,15);
      const rushed=chapterRun(level,path,0);
      assert.ok(careful.time<careful.ice,'timing '+level);
      assert.equal(careful.hit,0);
      assert.equal(careful.bonus,3*careful.route.filter(e=>e.kind==='gate').length);
      assert.equal(D.result(careful).stars,5);
      assert.ok(D.result(rushed).score<D.result(careful).score);
      assert.equal(careful.d,careful.length);
      for(const turn of careful.route.filter(e=>e.dir && !e.kind)) {
        const p=D.roadView(turn.start-8,0,careful.route);
        assert.ok(turn.dir*(p(30).x-p(0).x)>60);
      }
    }
  }
});
test('route selection freezes time and preserves the cake, speed and distance',()=>{
  const s=D.create(4);
  for(let i=0;i<600&&!s.waiting;i++) D.step(s,0,0);
  assert.equal(s.d,45);
  const before=JSON.stringify(s);
  for(let i=0;i<120;i++) D.step(s,-1,1);
  assert.equal(JSON.stringify(s),before);
  D.choosePath(s,1);
  const {items,time,speed,d}=JSON.parse(before);
  assert.equal(JSON.stringify({items:s.items,time:s.time,speed:s.speed,d:s.d}),JSON.stringify({items,time,speed,d}));
  assert.equal(s.waiting,false);
  assert.ok(s.length<D.paths[0].length);
  assert.equal(s.route.filter(r=>!r.dir).length,3);
  D.choosePath(s,0);
  assert.equal(s.length,D.paths[1].length);
  D.step(s,0,0);
  assert.ok(s.d>d);
});
test('blueberries roll further at speed, chocolate shards bounce more over a strip',()=>{
  function displacement(level,kind,dir) {
    const s=D.create(level);
    const piece=s.items.find(p=>p.kind===kind);
    piece.x=piece.x0=piece.y=piece.y0=0;
    s.items=[piece];
    s.route=[{start:0,end:40,dir}];
    s.speed=15;
    for(let i=0;i<75;i++) D.step(s,D.lane(s.d,s.route),0);
    return Math.hypot(piece.x-piece.x0,piece.y-piece.y0);
  }
  assert.ok(displacement(1,'blue',1)>displacement(0,'blue',1));
  assert.ok(displacement(2,'chip',0)>displacement(0,'berry',0));
});

test('wind requests a correction on a straight road, and pushing against it prevents a shoulder hit',()=>{
  const idle=D.create(5), driver=D.create(5);
  assert.equal(D.lane(65,idle.route),0);
  assert.equal(D.aim(65,idle.route),1);
  while(idle.d<86) {
    D.step(idle,0,0);
    D.step(driver,D.aim(driver.d+2,driver.route),0);
  }
  assert.ok(idle.hit>0);
  assert.equal(driver.hit,0);
});
test('snow needs more braking distance, a gate awards at most one bonus on a fast pass',()=>{
  const coast=D.create(),snow=D.create(10);
  coast.speed=snow.speed=15;
  for(let i=0;i<30;i++) {D.step(coast,0,1);D.step(snow,0,1);}
  assert.ok(snow.speed>coast.speed);
  for(const pedal of [-1,0]){
    const night=D.create(15);
    const ice=night.ice;
    while(night.d<65) D.step(night,0,pedal);
    assert.equal(night.ice-ice,pedal?3:0);
    assert.equal(night.hit,0);
  }
});
test('every cake is stable before the first hazard and routes have no overlapping instructions',()=>{
  for(const [i,l] of D.levels.entries()){
    const s=D.create(i);
    while(s.d<30) D.step(s,0,0);
    assert.equal(D.result(s).score,100);
    for(const path of l.paths || [l]){
      let end=l.fork || 0;
      for(const r of path.route) {
        assert.ok(r.start>end && r.end>r.start && r.end<path.length);
        end=r.end;
      }
    }
  }
});

test('the starter scooter leans into the turn and regains balance when released',()=>{
  for(const dir of [-1,1]){
    const s=D.create();
    assert.equal(s.car,D.scooter);
    assert.equal(D.cars[s.car].need,0);
    s.speed=15;
    for(let i=0;i<24;i++)D.step(s,dir,0);
    assert.ok(dir*s.roll>9);
    for(let i=0;i<90;i++)D.step(s,0,0);
    assert.ok(Math.abs(s.roll)<.1);
  }
});

test('one pull is one brake, hard stops are a subset, releasing resets the pull',()=>{
  const s=D.create();
  s.speed=15;
  for(let i=0;i<45;i++) D.step(s,0,1);
  assert.equal(D.tripStats(s).brakes,1);
  assert.equal(D.tripStats(s).hard,1);
  D.step(s,0,.07);
  D.step(s,0,.4);
  assert.equal(D.tripStats(s).brakes,1);
  D.step(s,0,0);
  s.speed=15;
  D.step(s,0,.16);
  assert.equal(D.tripStats(s).brakes,2);
  assert.equal(D.tripStats(s).hard,1);
  const coast=D.create(0,2);
  coast.speed=23;
  D.step(coast,0,0);
  assert.equal(D.tripStats(coast).brakes,0);
  assert.equal(D.tripStats(coast).hard,0);
});

test('only fast curves accumulate drift time, with separate speed and lean peaks',()=>{
  function ride(level,d,speed) {
    const s=D.create(level);
    s.d=d;s.speed=speed;
    for(let i=0;i<60;i++) D.step(s,1,speed===15?0:1);
    return D.tripStats(s);
  }
  const fast=ride(0,55,15);
  assert.equal(fast.drift,1);
  assert.equal(fast.peak,54);
  assert.ok(fast.tilt>=13);
  assert.equal(ride(0,55,8).drift,0);
  assert.equal(ride(5,60,15).drift,0);
  assert.equal(ride(0,0,15).drift,0);
});

test('a collision is counted in bumps once and the review reflects the cause',()=>{
  const work=D.create(3);
  work.d=37.9;work.speed=15;
  while(work.d<52) D.step(work,0,0);
  const t=D.tripStats(work);
  assert.equal(t.bumps,1);
  assert.equal(t.crashes,1);
  assert.equal(t.hard,0);
  assert.match(D.result(work).review,/围挡/);
  for(const speed of [8,15]){
    const s=D.create();
    s.d=182.95;s.speed=speed;D.step(s,0,speed===8?1:0);
    assert.equal(D.tripStats(s).bumps,speed===8?0:1);
    assert.equal(D.tripStats(s).crashes,0);
  }
});

test('report counters never deduct points and the receipt freezes at arrival',()=>{
  const s=D.create();
  Object.assign(s.trip,{brakes:8,hard:3,driftFrames:125,bumps:4});
  const perfect=D.result(s);
  assert.equal(perfect.score,100);
  assert.equal(perfect.title,'满分送达');
  s.hit=6;
  assert.match(D.result(s).review,/2\.1秒/);
  const finished=play(0);
  const report=D.tripStats(finished);
  D.step(finished,1,1);
  assert.deepEqual(D.tripStats(finished),report);
  assert.equal(D.tripStats(D.create()).brakes,0);
});
