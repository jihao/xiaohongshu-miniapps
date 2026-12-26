const assert=require('node:assert/strict');
const test=require('node:test');
const {route}=require('./route.cjs');
const source=require('node:fs').readFileSync(__dirname+'/../web/scores.js','utf8');
const {Scores:S,createBoard}=require('node:vm').runInNewContext(source+';({Scores,createBoard})',{setTimeout:fn=>fn()});

test('只计成功回收，每关最高分只算一次',()=>{
  const p=S.create(),s=route(0).s;
  assert.equal(S.record(p,{...s,result:'fast'}),null);
  assert.equal(S.total(p),0);
  const first=S.record(p,s);
  assert.equal(first.earned[0],'回收新星');
  assert.equal(first.points,957);
  assert.equal(S.record(p,{...s,x:20}).improved,false);
  assert.equal(S.total(p),first.points);
  const best=S.record(p,{...s,v:0});
  assert.equal(best.points,1000);
  assert.equal(best.earned.length,0);
  assert.equal(S.total(p),1000);
});
test('双收取两次平均，重试无完美奖励',()=>{
  const p=S.create(),a=route(19).s,b=route(19,1).s;
  assert.equal(S.record(p,a),null);
  assert.equal(S.record(p,b),null);
  const first=S.grade(a);
  const grade=S.record(p,b,first,false);
  assert.equal(grade.points,Math.round((first.points+S.grade(b).points)/2));
  assert.equal(p.double,false);
  assert.equal(S.record(p,b,first,true).earned[0],'双收王牌');
  assert.equal(S.total(p),grade.points);
});
test('历史通关数据不推算分数，无效序号或越界分数不计入',()=>{
  const p=S.create();
  S.restore(p,'[0,1,2,3,4,5,99,-1,"7"]');
  assert.equal(p.done.size,6);
  assert.equal(S.total(p),0);
  assert.equal(S.active(p),'港口领航员');
  S.restore(p,'{"done":[0,1,2],"best":[1001,823,-1],"pin":7}');
  assert.equal(S.total(p),823);
  assert.equal(S.local(p).length,1);
  assert.equal(S.active(p),'港口领航员');
});
test('全部关卡可以集齐称号，保存佩戴选择并按得分降序排列',()=>{
  const p=S.create();
  for(let i=0;i<19;i++) S.record(p,route(i).s);
  S.record(p,route(19,1).s,S.grade(route(19).s),true);
  assert.equal(S.owned(p).length,8);
  assert.equal(S.active(p),'传奇指挥官');
  p.pin=3;
  const saved=S.create();
  S.restore(saved,S.serialize(p));
  assert.equal(S.active(saved),'极光猎手');
  assert.equal(S.total(saved),S.total(p));
  assert.ok(S.total(saved)<=20000);
  const rows=S.local(saved);
  assert.equal(rows.length,20);
  assert.ok(rows.every((r,i)=>i===0 || r.score<=rows[i-1].score));
});

function sdk(extra) {
  return Object.assign({getRankList:async()=>({data:[]}),getMyRank:async()=>({status:'NO_SCORE'}),submitScore:async({score})=>({score})},extra);
}
test('版本和授权不足时禁用公开榜',async()=>{
  assert.equal(createBoard(sdk(),9509).enabled,false);
  assert.equal(createBoard({},9510).enabled,false);
  const b=createBoard(sdk({getRankList:async()=>{throw {errCode:1005};}}),9510);
  await assert.rejects(b.list());
  assert.equal(b.enabled,false);
  assert.equal(await b.list(),null);
});
test('内测榜缓存、去重、显式提交后刷新且不提交低分',async()=>{
  let reads=0,writes=0,mine=0;
  const b=createBoard(sdk({
    getRankList:async()=>{reads++;return {data:[]};},
    getMyRank:async()=>mine?{status:'EXACT',rank:2,score:mine}:{status:'NO_SCORE'},
    submitScore:async p=>{assert.equal(p.board,1);writes++;mine=p.score;return {score:mine};}
  }),9510);
  await Promise.all([b.list(),b.list()]);
  await b.list();
  assert.equal(reads,1);
  assert.equal(writes,0);
  await Promise.all([b.submit(1234),b.submit(1234)]);
  await b.submit(500);
  assert.equal(writes,1);
  const result=await b.list();
  assert.equal(reads,2);
  assert.equal(result.me.score,1234);
  assert.equal(S.rankTitle(result.me.rank),'巅峰机长');
});
test('榜单未就绪时有限退避，提交状态不明时只对账',async()=>{
  let reads=0,writes=0;
  const b=createBoard(sdk({
    getRankList:async()=>{if(++reads<4)throw {errCode:2002};return {data:[]};},
    submitScore:async()=>{writes++;throw {errCode:2004};}
  }),9510);
  await b.list();
  assert.equal(reads,4);
  await b.submit(800);
  await b.submit(800);
  assert.equal(writes,1);
  assert.equal(reads,5);
  assert.equal(b.uncertain,800);
});
