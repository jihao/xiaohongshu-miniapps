const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../web/shift');
const fresh = () => K.create(()=>0);
function until(s, t) { K.advance(s, t-s.time); }

test('holding to the first inspection is caught, no points after loss',()=>{
  const s=fresh();
  K.hold(s,1);
  K.advance(s,9000);
  assert.equal(s.time,4320);
  assert.equal(s.result,'seen');
  assert.equal(s.score,18);
  K.advance(s,1000);
  assert.equal(s.score,18);
});
test('the same release time is safe for egg but too late for toast',()=>{
  for (const i of [0,1]) {
    const s=fresh();
    K.hold(s,i);until(s,4000);K.release(s);
    const before=s.score;
    until(s,4320);
    assert.equal(s.result,i?'mouth':'');
    assert.equal(s.score-before,i?0:3);
  }
});
test('swallowing on the exact inspection boundary is safe',()=>{
  const s=fresh();
  K.hold(s,0);until(s,4010);K.release(s);
  s.turnAt=s.clearAt;
  until(s,s.turnAt);
  assert.equal(s.result,'');
  assert.equal(s.closeCalls,1);
  assert.equal(K.hold(s,0),false);
  assert.equal(s.result,'seen');
});
test('a quick change queues the next bite without shortening the swallow',()=>{
  const s=fresh();
  K.hold(s,1);K.advance(s,740);K.release(s);
  const finish=s.clearAt;
  assert.equal(K.hold(s,0),true);
  until(s,finish-1);assert.equal(s.held,-1);
  K.advance(s,1);assert.equal(s.held,0);
  K.release(s);K.hold(s,1);K.release(s);K.advance(s,500);
  assert.equal(s.held,-1);
  assert.equal(s.score,3);
});
test('golden egg gives five once, the second warning is a feint',()=>{
  const s=fresh();until(s,5510);
  assert.equal(s.golden,true);
  K.hold(s,0);K.advance(s,820);
  assert.equal(s.score,6);
  until(s,s.turnAt);assert.equal(s.phase,'warn');
  until(s,s.turnAt);assert.equal(s.phase,'away');
  assert.equal(s.result,'');
});
test('the big cat eats and swallows more slowly',()=>{
  const s=fresh();
  const first=K.duration(s,1);
  s.score=65;
  assert.ok(K.duration(s,1)>first);
  K.hold(s,1);K.release(s);
  assert.ok(s.swallowing>600);
});
test('one long frame matches 10ms steps across all inspections and shift end',()=>{
  const s=fresh(), other=fresh();
  K.advance(s,40000);
  for (let i=0;i<3000;i++) K.advance(other,10);
  assert.equal(s.time,30000);
  assert.equal(s.result,'off');
  assert.equal(JSON.stringify(s),JSON.stringify(other));
  assert.equal(K.hold(s,1),false);
});
test('quick releases survive varied shifts and 60 is a stretch goal',()=>{
  const scores=[];
  for(let seed=1;seed<=50;seed++){
    let x=seed;
    const s=K.create(()=> (x=x*16807%2147483647)/2147483647);
    while (!s.result) {
      if (s.phase==='away' && s.time-s.since>=180 && s.held===-1) K.hold(s,s.golden?0:1);
      if (s.held===0 && !s.golden) K.release(s);
      if (s.phase==='warn' && s.time-s.since>=220) K.release(s);
      K.advance(s,10);
    }
    assert.equal(s.result,'off');
    scores.push(s.score);
  }
  assert.ok(scores.some(n=>n>=60));
  assert.ok(scores.some(n=>n<60));
});
