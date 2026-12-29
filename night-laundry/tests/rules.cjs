const assert=require('node:assert/strict');
global.window=globalThis;
require('../web/cases.js');
require('../web/records.js');
require('../web/rules.js');
const {levels}=cases;
const {fresh,view,restore,choose,rewind}=night;
const path=[0,1,0,1,0,1,1,0,0,0,1,0,1,1,0,0,1,0,0];
assert.equal(levels.length,20);
assert.equal(new Set(levels.map(l=>l.time)).size,20);
assert.deepEqual(levels.slice(0,-1).map(l=>l.kind==='story'?0:l.safe),path);
function play(picks,collect=true){
  const s=fresh();
  picks.forEach((c,n)=>{
    s.observed=levels[n].kind==='shift' && (collect||n===12);
    if(c===2)s.placed=0;
    assert.ok(choose(s,c));
    assert.deepEqual(restore(s),s);
  });
  return s;
}
for(const [pick,ending] of [[0,0],[1,3],[2,1]]){
  const s=play([...path,pick]);
  assert.equal(view(s).end,ending);
  assert.ok(!choose(s,0));
  assert.ok(rewind(s,4));
  assert.deepEqual(view(s).bag,[0]);
  assert.deepEqual(s.found,[ending]);
}
for(const n of [3,7,13,17]){
  const s=play(path.slice(0,n));
  assert.ok(choose(s,1-levels[n].safe));
  assert.equal(view(s).shadows,1);
  assert.ok(choose(s,1));
  assert.equal(view(s).shadows,1);
  assert.ok(rewind(s,n));
  assert.equal(view(s).shadows,0);
}
const short=play([1,0,1]);
assert.equal(view(short).end,2);
assert.ok(!choose(short,1));
assert.ok(rewind(short,2));
assert.equal(view(short).shadows,2);
assert.ok(choose(short,0));
assert.equal(view(short).end,null);
assert.ok(!choose(play(path,false),2));
assert.ok(!choose(play(path),2));
assert.ok(!choose(play(path.slice(0,12)),1));
assert.equal(restore({path:[],music:false}).music,false);
assert.equal(restore({path:[],sound:false}).sound,false);
assert.equal(restore({path:[{pick:2}]}).path.length,0);
for(let n=0;n<night.messages.length;n++){
  const failed=play([1,0,1]);
  assert.ok(night.leave(failed,n));
  const saved=restore(failed);
  assert.equal(saved.outbox,n);
  assert.ok(rewind(saved,0));
  assert.equal(restore(saved).inbox,n);
  assert.equal(saved.outbox,null);
  assert.equal(view(saved).shadows,0);
}
for(const choice of [0,1]){
  const picks=path.slice();
  picks[14]=choice;
  const complete=play([...picks,0]);
  assert.ok(!night.leave(complete,1));
  assert.ok(rewind(complete,0));
  assert.equal(night.letters[complete.inbox],levels[14].choices[choice][0]+'。');
  const edit=play(picks);
  assert.ok(rewind(edit,14));
  assert.equal(night.outgoing(edit),null);
}
const revised=play([1,0,1]);
assert.ok(night.leave(revised,3));
assert.ok(rewind(revised,2));
assert.equal(revised.outbox,null);
assert.equal(revised.inbox,null);
assert.equal(restore({path:[],outbox:0,inbox:'<b>'}).inbox,null);
assert.equal(restore({path:[],outbox:0}).outbox,null);
for(const [inbox,scene] of [3,3,5,7,7,9].entries()){
  const state=restore({path:[],inbox});
  assert.ok(night.echo(state,scene));
  assert.equal(night.echo(state,0),'');
}
console.log('20 scenes, four endings, optional choices, new rules, rollback and saves passed');
