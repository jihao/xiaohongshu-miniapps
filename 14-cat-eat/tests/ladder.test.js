const {test}=require('node:test');
const assert=require('node:assert/strict');
const L=require('../web/ladder');
const Shift=require('../web/shift');
const game=(shop,score)=>({...Shift.create(()=>.5,shop),result:'off',bites:[score,0],score});
const api=()=>({
  getRankList:async()=>({data:[]}),
  getMyRank:async()=>({status:'NOT_PARTICIPATING'}),
  submitScore:async({score})=>({score})
});
const xhs=miniTool=>({miniTool,launchOptions:{miniToolEnv:{buildVersion:'9510123'}}});
test('safe shifts unlock in order, no shortcut by idling or jumping, total is best per shop',()=>{
  const d=L.fresh();
  assert.equal(L.unlocked(d,1),false);
  for(const s of [game(1,6),game(0,0),{...game(0,10),result:'seen'}]) assert.equal(L.finish(d,s),null);
  assert.equal(L.finish(d,game(0,10)).gain,10);
  assert.equal(L.unlocked(d,1),true);
  assert.equal(L.finish(d,game(0,9)).gain,0);
  assert.equal(L.finish(d,game(0,22)).gain,12);
  assert.equal(d.cleared,1);
  for(let i=1;i<10;i++) assert.ok(L.finish(d,game(i,10)).first);
  assert.equal(L.total(d),112);assert.equal(L.unlocked(d,10),false);
  assert.deepEqual(L.parse(JSON.stringify(d)),d);
});
test('migration keeps old records but only consecutive cleared shops contribute',()=>{
  const d=L.legacy(k=>({'snack-cat-best':'11','snack-cat-best-1':'8','snack-cat-best-3':'20','snack-cat-best-4':'Infinity'}[k]));
  assert.equal(d.cleared,2);assert.equal(L.total(d),19);
  L.finish(d,game(2,1));assert.equal(d.cleared,3);
  assert.equal(L.finish(d,game(3,4)).gain,20);assert.equal(L.total(d),40);
});
test('native save migration once, no web fallback on errors or malformed saves',async()=>{
  let saved,reads=0,warnings=0;
  const native={getStorage:async()=>({data:saved||''}),setStorage:async({data})=>{saved=data;}};
  const web={get:k=>{reads++;return k==='snack-cat-best'?'14':null;},set:assert.fail};
  const a=await L.open(xhs(native),web,assert.fail);
  await a.save();assert.equal(L.total(a.data),14);
  reads=0;
  const b=await L.open(xhs(native),web,assert.fail);
  assert.equal(b.data.cleared,1);assert.equal(reads,0);
  saved='{';
  const c=await L.open(xhs(native),web,()=>warnings++);await c.save();
  assert.equal(saved,'{');assert.equal(reads,0);assert.equal(warnings,1);
});
test('version and method gates, no native storage fallback on unknown client',async()=>{
  const old=await L.open({miniTool:api()},{get:assert.fail},()=>{});
  assert.equal(old.rank.enabled,false);
  const ready=await L.open({miniTool:{...api(),getLaunchOptions:async()=>xhs().launchOptions}},{get:assert.fail},()=>{});
  assert.equal(ready.rank.enabled,true);
  assert.equal(L.connect(api(),9509).enabled,false);
  assert.equal(L.connect({},9510).enabled,false);
});
function build(overrides,wait=async()=>{}) {
  const d=L.fresh();L.finish(d,game(0,22));
  return {d,r:L.connect({...api(),...overrides},9510,d,()=>{},wait)};
}
test('all-time board 1 uses exact total, reads do not submit, coalesces reads and submissions',async()=>{
  let reads=0,writes=0;
  const {r,d}=build({
    getRankList:async p=>{assert.deepEqual(p,{board:1,period:'all'});reads++;return {data:[{rank:1,score:23,nickname:null}]};},
    submitScore:async p=>{writes++;assert.deepEqual(p,{score:22,board:1});return {score:p.score};}
  });
  await Promise.all([r.read(),r.read()]);await r.read();
  assert.equal(reads,1);assert.equal(writes,0);
  await Promise.all([r.submit(),r.submit()]);await r.submit();
  assert.equal(writes,1);assert.equal(reads,2);assert.equal(r.canSend(),false);
  L.finish(d,game(1,4));assert.equal(r.canSend(),true);
});
test('2002 backs off, 1005 hides board, invalid data is never rendered as empty',async()=>{
  const delays=[];let n=0;
  const {r}=build({getRankList:async()=>{if(n++<3)throw {errCode:2002};return {data:[]};}},ms=>delays.push(ms));
  assert.deepEqual((await r.read()).rows,[]);assert.deepEqual(delays,[500,1000,2000]);
  const denied=build({getMyRank:async()=>{throw {errCode:1005};}}).r;
  await assert.rejects(denied.read());assert.equal(denied.enabled,false);
  await assert.rejects(build({getRankList:async()=>({})}).r.read());
});
test('2004 reconciles with my rank without resubmitting, persists unsettled scores',async()=>{
  let calls=0;
  const {r,d}=build({submitScore:async()=>{calls++;throw {errCode:2004};}});
  await r.submit();await r.submit();assert.equal(calls,1);assert.equal(d.pending,22);
  const saved=L.parse(JSON.stringify(d));
  const again=L.connect({...api(),getMyRank:async()=>({status:'EXACT',rank:123,score:22})},9510,saved,()=>{});
  assert.equal(again.canSend(),false);await again.read();assert.equal(saved.pending,0);
});
