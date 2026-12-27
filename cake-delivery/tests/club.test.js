const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Drive=require('../web/drive');
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('../web/'+name.toLowerCase()+'.js'),'utf8')+'\n'+name,{Drive});
const Records=load('Records'),Social=load('Social');
function ride(car,frames,pedal=0,level=0) {
  const s=Drive.create(level,car);
  for(let i=0;i<frames;i++) Drive.step(s,0,pedal);
  return s;
}
test('seven top speeds, lemon acceleration, suspension, refrigeration and cornering',()=>{
  for(const [i,v] of Drive.cars.entries()) assert.equal(Math.round(ride(i,360,-1).speed*3.6),v.top);
  assert.ok(Math.abs(ride(2,20,-1).speed/ride(0,20,-1).speed-1.4)<.001);
  const hit=car=>{
    const s=Drive.create(2,car);
    s.d=44.9;s.speed=15;Drive.step(s,0,0);
    return s.hit;
  };
  assert.equal(hit(1)/hit(0),.35);
  const cold=Drive.create(0,3);
  assert.equal(cold.ice,53);
  cold.time=cold.ice+9-1/60;Drive.step(cold,0,0);
  assert.ok(Math.abs(cold.melt-.5)<.001);
  const roll=(i,level)=>{
    const s=Drive.create(level,i);
    s.d=63;s.speed=15;s.x=1;
    Drive.step(s,1,0);
    return s.roll;
  };
  assert.ok(Math.abs(roll(4,0)/roll(0,0)-.6)<.001);
  assert.ok(Math.abs(roll(4,5)/roll(0,5)-.7)<.001);
});
test('nitro lasts exactly 150 ticks, can be interrupted and cannot be stacked',()=>{
  const s=ride(5,120);
  assert.equal(Drive.nitro(Drive.create()),false);
  assert.equal(Drive.nitro(s),true);
  assert.equal(Drive.nitro(s),false);
  for(let i=0;i<150;i++) Drive.step(s,0,0);
  assert.equal(s.boost,0);
  assert.equal(Math.round(s.speed*3.6),115);
  assert.ok(s.items.some(p=>p.travel>0));
  assert.ok(Drive.nitro(s));
  Drive.step(s,0,1);
  assert.equal(s.boost,0);
  assert.equal(Drive.nitro(s),false);
});
test('Beijing midnight resets daily, locked cars available in challenge only, fork preselected',async()=>{
  const start=Date.parse('2026-12-26T15:59:59Z');
  assert.equal(Drive.today(start).date,'2026-12-26');
  assert.equal(Drive.today(start+1000).date,'2026-12-27');
  const d=Drive.today();
  const r=Records(null,()=>{});await r.ready;
  assert.ok(!r.choose(5));
  const s=Drive.create(0,0,d,true);
  assert.equal(s.car,d.car);assert.equal(s.gold,false);
  s.time=25;r.record(s);
  assert.equal(r.garage.daily.score,100);
  assert.equal(r.stars(),0);
  assert.equal(r.garage.car,Drive.scooter);
  s.daily=Object.assign({},d,{day:d.day-1});s.time=19;r.record(s);
  assert.equal(r.garage.daily.time,25);
  for(let day=0;day<40;day++){
    const challenge=Drive.today(start+86400000*day);
    const daily=Drive.create(0,0,challenge);
    if(daily.fork) assert.ok(daily.path);
  }
});
test('better car records survive a lower overall score, repeat plays never farm stars',async()=>{
  const r=Records(null,()=>{});await r.ready;
  for(let i=0;i<2;i++)r.record(Object.assign(Drive.create(i),{time:32}));
  assert.equal(r.stars(),10);
  assert.ok(r.choose(1,true));
  assert.equal(r.garage.gold,false);
  const s=Object.assign(Drive.create(0,1),{time:36,hit:4});
  r.record(s);r.record(s);
  assert.equal(r.garage.history[1][0].score,88);
  assert.equal(r.stars(),10);assert.equal(r.best[0].score,100);
});
const api=()=>({
  getMyRank:async()=>({status:'NOT_PARTICIPATING'}),
  getRankList:async()=>({data:[]}),
  submitScore:async p=>({score:p.score})
});
function fixture(sdk=api(),version=9600000) {
  const best=[{score:100,time:42}], garage={history:Drive.cars.map(()=>best),daily:{score:98,time:33,day:Drive.today().day}};
  return {b:Social(sdk,{version:()=>version,best,garage},async()=>{}),garage,best};
}
test('one total uses the best delivery per level across all vehicles and excludes daily',async()=>{
  const r=Records(null,()=>{});await r.ready;
  const b=Social(api(),r);
  assert.equal(b.board().score,0);
  const delivery=(level,car,hit,time=32)=>r.record(Object.assign(Drive.create(level,car),{time,hit}));
  delivery(0,0,4);
  assert.equal(b.board().score,88);
  delivery(0,1,0);
  delivery(0,1,0,29);
  delivery(0,2,4);
  delivery(1,2,4);
  r.record(Object.assign(Drive.create(0,0,Drive.today()),{time:25}));
  assert.equal(b.board().score,188);
  assert.equal(b.board().completed,2);
  Drive.levels.forEach((_,i)=>delivery(i,i%Drive.cars.length,0));
  assert.equal(b.board().score,2000);
});
test('all-time board sends only the raw total on opt-in and shares reads',async()=>{
  let calls=0;
  const writes=[];
  const {b,best}=fixture(Object.assign(api(),{
    getRankList:async p=>{
      assert.equal(p.board,1);assert.equal(p.period,'all');calls++;
      return {data:[{rank:1,score:2000},{rank:2,score:85000}]};
    },
    getMyRank:async()=>({status:'EXACT',rank:3,score:100}),
    submitScore:async p=>{writes.push([p.board,p.score]);return p;}
  }));
  const [first]=await Promise.all([b.read(),b.read()]);await b.read();
  assert.equal(first.data.length,1);
  assert.equal(calls,1);
  const same=b.board();
  best[0].time=41;
  await b.submit(b.board());
  best.push({score:75,time:31});
  await b.submit(same);
  assert.equal(writes.length,0);
  await Promise.all([b.submit(b.board()),b.submit(b.board())]);
  assert.deepEqual(writes,[[1,175]]);
  await b.read();assert.equal(calls,2);
});
test('unknown and old clients, unauthorized ranks, bounded readiness retries',async()=>{
  for(const v of [0,9509999])assert.ok(!fixture(api(),v).b.online());
  for(const code of [1005,2002,10003]){
    let count=0;
    const {b}=fixture(Object.assign(api(),{getRankList:async()=>{count++;throw {errCode:code};}}));
    await assert.rejects(b.read());
    assert.equal(count,code===2002?4:1);
    assert.equal(b.online(),code===2002);
  }
});
test('uncertain submissions reconcile once and never resend a duplicate',async()=>{
  let writes=0, reads=0;
  const {b}=fixture(Object.assign(api(),{
    getMyRank:async()=>{reads++;return {status:'NO_SCORE'};},
    submitScore:async p=>{assert.equal(p.board,1);writes++;throw {errCode:2004};}
  }));
  const current=b.board();
  assert.equal(writes,0);
  await b.submit(current);await b.submit(current);
  assert.equal(writes,1);assert.equal(reads,1);assert.equal(b.state(current),'待确认');
});
