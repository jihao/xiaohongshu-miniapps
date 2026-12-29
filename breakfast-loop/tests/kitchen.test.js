const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../web/kitchen');

function play(w,steps=K.LIMIT) {
  while(steps-- && !w.result) K.tick(w);
  return w;
}
function issue(w,at) {
  w.tapes[w.active].push([w.t,at]);
  K.tick(w);
  const c=w.chefs[w.active];
  while(!w.result && (c.walk || c.cook || c.wait!==-1)) K.tick(w);
}
function record(level,tracks,round,plate) {
  const tape=[];
  tracks[round]=tape;
  const w=K.makeWorld(level,round,tracks);
  const role=w.level.roles[round];
  issue(w,role);issue(w,role+3);issue(w,plate);
  assert.equal(w.result,'saved');
  tape.plate=w.chefs[round].placed;
  tape.finish=w.t;
  return w;
}
for(let level=0;level<K.levels.length;level++) {
  test(K.levels[level].name+' · both plate orders, waiting, exact playback',()=>{
    for(const first of [6,7]) {
      const tracks=[];
      record(level,tracks,0,first);
      record(level,tracks,1,13-first);
      tracks[2]=[];
      const w=K.makeWorld(level,2,tracks);
      for(let step=0;!w.result && step<12;step++) {
        const [at,text]=K.advice(w);
        assert.notEqual(at,-1,text);
        issue(w,at);
      }
      assert.equal(w.result,'won');
      const replay=play(K.makeWorld(level,2,tracks));
      assert.deepEqual(replay,w);
      assert.equal(w.sent,w.level.dishes.length);
      assert.deepEqual(w.plates,[0,0]);
    }
  });
}
test('an early command queues the next stop and has deterministic timing',()=>{
  const tape=[[0,0],[6,3],[84,6]];
  const w=play(K.makeWorld(0,0,[tape]));
  assert.equal(w.result,'saved');
  assert.equal(w.plates[0],1);
  assert.ok(w.t<250);
});
test('the first plate stays reserved even before the first chef reaches it',()=>{
  const first=[[300,0],[350,3],[510,6]];
  first.plate=6;
  const w=K.makeWorld(0,1,[first,[]]);
  issue(w,1);issue(w,4);issue(w,6);
  assert.equal(w.chefs[1].food,2);
  assert.equal(w.result,'');
  issue(w,7);
  assert.equal(w.result,'saved');
});
test('a wrong appliance never changes the food and timeout is exactly 15s',()=>{
  const w=K.makeWorld(0,0,[[]]);
  issue(w,0);issue(w,4);
  assert.equal(w.chefs[0].raw,0);
  play(w,K.LIMIT-w.t-1);
  assert.equal(w.result,'');
  K.tick(w);assert.match(w.result,/时间到/);
});
