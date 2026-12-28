const test=require('node:test');
const assert=require('node:assert/strict');
const Work=require('../web/work');
const Shift=require('../web/shift');

test('before the first bite the cat visits all four workstations without starting the shift',()=>{
  const s=Shift.create();
  const choices=[0,0,0,0,.4,0,.99,0];
  const route=Work.create(()=>choices.shift()||0);
  const visits=[];
  assert.equal(route.advance(0,s).front,true);
  for(let t=800;t<=12000;t+=50) {
    const m=route.advance(t,s);
    if (m.working && visits.at(-1)!==m.station) visits.push(m.station);
  }
  assert.deepEqual(visits.slice(0,4),[0,1,2,3]);
  assert.equal(s.time,0);
  assert.equal(s.score,0);
});

test('next trip never repeats the previous station, even with identical random draws',()=>{
  for (const rand of [0,.22,.4,.7,.9999]) {
    const route=Work.create(()=>rand);
    const s=Shift.create();
    let last=-1;
    for (let t=800;t<40000;t+=3400) {
      const m=route.advance(t,s);
      assert.notEqual(m.station,last);
      last=m.station;
      const arrived=route.advance(t+950,s);
      assert.equal(arrived.working,true);
      assert.equal(arrived.facing,arrived.x>512?1:-1);
      assert.ok(arrived.y<=.74 && arrived.y-arrived.zoom>.3);
    }
  }
});

test('walking and eating use the same arrival deadline',()=>{
  const route=Work.create(()=>0);
  const s=Shift.create();
  route.advance(800,s);
  const walking=route.advance(1100,s);
  assert.ok(walking.walking);
  const ms=Work.travelMs(walking,s.size);
  assert.ok(ms>0);
  Shift.hold(s,0,ms);
  const returning=route.advance(1100,s);
  assert.equal(returning.x,walking.x);
  assert.equal(returning.y,walking.y);
  assert.ok(returning.walking);
  Shift.advance(s,ms-1);
  assert.equal(s.held,-1);
  assert.ok(route.advance(1100+ms-1,s).walking);
  Shift.advance(s,1);
  assert.equal(s.held,0);
  const arrived=route.advance(1100+ms,s);
  assert.equal(arrived.x,512);
  assert.ok(arrived.front);
  Shift.advance(s,399);
  assert.equal(s.score,0);
  Shift.advance(s,1);
  assert.equal(s.score,1);
  Shift.release(s);
  assert.ok(route.advance(1500+ms,s).front);
  Shift.advance(s,s.clearAt-s.time);
  assert.ok(route.advance(1660+ms,s).walking);
});

test('larger bodies slow down footsteps, drinking interrupts work',()=>{
  const normal=Shift.create(),heavy=Shift.create(Math.random,3);
  heavy.size=3;
  const a=Work.create(()=>0), b=Work.create(()=>0);
  a.advance(800,normal);b.advance(800,heavy);
  assert.ok(a.advance(1520,normal).working);
  assert.ok(b.advance(1520,heavy).walking);
  heavy.evidence=2;
  Shift.clean(heavy);
  assert.ok(b.advance(1550,heavy).front);
  Shift.advance(heavy,Shift.DRINK);
  assert.equal(heavy.evidence,0);
  assert.ok(b.advance(1980,heavy).walking);
});

test('return time scales with distance and body size, no delay at the counter',()=>{
  const near=Work.stations[3],far=Work.stations[0];
  assert.equal(Work.travelMs({x:512,y:.98},3),0);
  assert.ok(Work.travelMs(near,0)<Work.travelMs(far,0));
  assert.ok(Work.travelMs(far,0)<Work.travelMs(far,3));
});

test('a real inspection cancels an unfinished approach, including an exact tie',()=>{
  for (const travel of [321,320]) {
    const s=Shift.create(()=>0);
    Shift.advance(s,4000);
    Shift.hold(s,1,travel);
    Shift.advance(s,320);
    assert.equal(s.phase,'look');
    assert.equal(s.checks,1);
    assert.equal(s.result,'');
    assert.equal(s.walkMeal,-1);
    assert.equal(s.held,-1);
    assert.ok(s.events.some(e=>e.type==='abort'));
    Shift.advance(s,2400);
    assert.equal(s.phase,'away');
    assert.equal(s.score,0);
    assert.equal(s.clearAt,0);
    assert.equal(Shift.hold(s,1,450),true);
  }
});

test('arrival before inspection exposes food, but a feint never cancels a walk',()=>{
  const caught=Shift.create(()=>0);
  Shift.advance(caught,4000);
  Shift.hold(caught,1,319);
  Shift.advance(caught,800);
  assert.equal(caught.result,'seen');
  const feint=Shift.create(()=>0);
  Shift.advance(feint,4000);
  feint.feint=true;
  Shift.hold(feint,1,420);
  Shift.advance(feint,1120);
  assert.equal(feint.result,'');
  assert.equal(feint.score,3);
});

test('letting go on the way causes no swallow, points or evidence',()=>{
  const s=Shift.create(()=>0,1);
  Shift.hold(s,1,450);Shift.advance(s,390);Shift.release(s);
  Shift.advance(s,5000);
  assert.equal(s.result,'');assert.equal(s.score,0);
  assert.equal(s.clearAt,0);assert.equal(s.evidence,0);
});

test('existing bones or cream can still be spotted during an approach',()=>{
  for (const shop of [1,2]) {
    const s=Shift.create(()=>0,shop);
    Shift.hold(s,1);Shift.advance(s,710);Shift.release(s);Shift.advance(s,3290);
    Shift.hold(s,1,400);Shift.advance(s,330);
    assert.equal(s.result,shop===1?'bone':'cream');
  }
});
