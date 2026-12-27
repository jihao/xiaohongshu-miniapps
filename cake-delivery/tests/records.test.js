const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Drive=require('../web/drive');
const Records=vm.runInNewContext(fs.readFileSync(require.resolve('../web/records.js'),'utf8')+'\nRecords',{Drive});
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const options={miniToolEnv:{buildVersion:'9460000'}};
function delivery(time=40) {
  return Object.assign(Drive.create(),{time,done:true});
}

test('loads asynchronous launch options, keeps the best score, then the fastest tie',async()=>{
  let data=JSON.stringify([{score:95,time:31},null,{score:200,time:32}]);
  const api={
    getLaunchOptions:async()=>options,
    getStorage:async()=>({data}),
    setStorage:async entry=>{data=entry.data;return {errMsg:'setStorage:ok'};}
  };
  const r=Records({miniTool:api},()=>{});
  await settle();
  assert.equal(r.best[0].score,95);
  assert.equal(r.best[2],null);
  r.record(delivery());
  r.record(delivery(39));
  r.record(delivery(41));
  r.record(Object.assign(delivery(30),{hit:10}));
  await settle();
  assert.equal(JSON.parse(data)[0].score,100);
  assert.equal(JSON.parse(data)[0].time,39);
  assert.match(r.message(),/已保存/);
});
test('no storage calls when version is unavailable or too old',async()=>{
  let calls=0;
  const miniTool={getStorage:async()=>{calls++;},setStorage:async()=>{calls++;}};
  for(const buildVersion of [null,'',9459999,'invalid']) {
    const r=Records({miniTool,launchOptions:{miniToolEnv:{buildVersion}}},()=>{});
    r.record(delivery());
    await settle();
    assert.equal(r.best[0].score,100);
    assert.match(r.message(),/本次/);
  }
  assert.equal(calls,0);
});
test('failed reads never overwrite a save and unconfirmed writes stay in memory',async()=>{
  for(const failedRead of [true,false]) {
    let writes=0;
    const miniTool={
      getStorage:async()=>{if(failedRead) throw Error(); return {data:''};},
      setStorage:async()=>{writes++;return {errMsg:'setStorage:fail'};}
    };
    const r=Records({miniTool,launchOptions:options},()=>{});
    r.record(delivery());
    await settle();
    assert.equal(writes,failedRead?0:1);
    assert.match(r.message(),/本次/);
    assert.equal(r.best[0].score,100);
  }
});
test('a V0.2 score survives alongside a new fork photo, preserving positions after reload',async()=>{
  let data=JSON.stringify([{score:100,time:40},null,null,null,null]);
  const miniTool={
    getStorage:async()=>({data}),
    setStorage:async row=>{data=row.data;return {errMsg:'setStorage:ok'};}
  };
  const xhs={launchOptions:options,miniTool};
  const a=Records(xhs,()=>{});
  await settle();
  assert.equal(a.photo(0),null);
  const s=Drive.create(19);
  while(!s.done) {
    if(s.waiting) Drive.choosePath(s,1);
    Drive.step(s,0,0);
  }
  a.record(s);await settle();
  const b=Records(xhs,()=>{});
  await settle();
  assert.equal(b.best[0].score,100);
  const photo=b.photo(19);
  assert.equal(photo.path,s.path);
  assert.equal(photo.length,s.length);
  assert.equal(photo.time,s.time);
  for(const [i,p] of s.items.entries()) {
    assert.ok(Math.abs(photo.items[i].x-p.x)<=.5);
    assert.ok(Math.abs(photo.items[i].y-p.y)<=.5);
    assert.equal(photo.items[i].trail.length,p.trail.length);
  }
});
test('damaged photo data does not invalidate the score',async()=>{
  const data=JSON.stringify([{score:85,time:30,photo:{items:['x']}}]);
  const r=Records({launchOptions:options,miniTool:{getStorage:async()=>({data}),setStorage:async()=>{}}},()=>{});
  await settle();
  assert.equal(r.best[0].score,85);
  assert.equal(r.photo(0),null);
});
test('only supported builds with a photo API offer saving and never write on load',async()=>{
  let count=0;
  for(const version of [9419999,9420000]){
    const api={saveImageToPhotosAlbum(){count++;}};
    const r=Records({launchOptions:{miniToolEnv:{buildVersion:version}},miniTool:api},()=>{});
    await r.ready;
    assert.equal(r.canSave(),version===9420000);
    delete api.saveImageToPhotosAlbum;
    assert.equal(r.canSave(),false);
  }
  assert.equal(count,0);
});

test('unselected saves start on the scooter, earlier vehicle IDs and photos stay intact',async()=>{
  let data=JSON.stringify([{score:91,time:34}]);
  const xhs={launchOptions:options,miniTool:{
    getStorage:async()=>({data}),
    setStorage:async entry=>{data=entry.data;return {errMsg:'setStorage:ok'};}
  }};
  const r=Records(xhs,()=>{});await r.ready;
  assert.equal(r.garage.car,Drive.scooter);
  assert.equal(r.best[0].car,0);
  assert.equal(r.garage.history[0][0].score,91);
  r.record(delivery());await settle();
  assert.equal(r.photo(0).car,Drive.scooter);
  r.choose(0);await settle();
  const resumed=Records(xhs,()=>{});await resumed.ready;
  assert.equal(resumed.garage.car,0);
  assert.equal(resumed.photo(0).car,Drive.scooter);
  assert.equal(resumed.garage.history[0][0].score,91);
});

test('new album entries keep trip data, old and malformed entries never invent zeroes',async()=>{
  let data='';
  const xhs={launchOptions:options,miniTool:{
    getStorage:async()=>({data}),
    setStorage:async row=>{data=row.data;return {errMsg:'setStorage:ok'};}
  }};
  const records=Records(xhs,()=>{});await records.ready;
  const s=Drive.create();
  while(!s.done) Drive.step(s,0,s.d>300?1:0);
  records.record(s);await settle();
  const rows=JSON.parse(data);
  const saved=rows[0].photo.trip;
  assert.deepEqual(saved,Drive.tripStats(s));
  assert.ok(saved.drift>0 && saved.bumps>0 && saved.brakes===1);
  for(const trip of [saved,undefined,{brakes:3,bumps:0,drift:'?'}]){
    rows[0].photo.trip=trip;
    data=JSON.stringify(rows);
    const r=Records(xhs,()=>{});await r.ready;
    const photo=r.photo(0);
    assert.ok(photo);
    if(trip===saved) assert.equal(JSON.stringify(photo.savedTrip),JSON.stringify(saved));
    else assert.equal(photo.savedTrip,undefined);
  }
});

test('unlock on delivery without a score requirement, separate daily result and old saves',async()=>{
  const r=Records(null,()=>{});await r.ready;
  assert.ok(r.unlocked(0));
  for(let i=1;i<=20;i++)assert.ok(!r.unlocked(i));
  const trial=Drive.create(0,0,Drive.today());
  trial.time=29;r.record(trial);
  assert.ok(!r.unlocked(1));
  const first=delivery(45);first.crashes=9;r.record(first);
  assert.equal(r.best[0].score,0);
  assert.ok(r.unlocked(1));
  r.record(delivery(35));
  assert.ok(!r.unlocked(2));
  const data=JSON.stringify([null,null,null,null,{score:57,time:32}]);
  const old=Records({launchOptions:options,miniTool:{getStorage:async()=>({data}),setStorage:async()=>{}}},()=>{});
  await old.ready;
  assert.ok(old.unlocked(0) && old.unlocked(4) && old.unlocked(5));
  assert.ok(!old.unlocked(3) && !old.unlocked(6));
});
