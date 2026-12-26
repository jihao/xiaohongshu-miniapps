const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle}=require('../web/battle');
const Records=require('../web/records');

test('只给战役结算计分，分数按实际成绩计算，每关保留最高记录',()=>{
  const b=new Battle();
  assert.equal(Records.result(b),null);
  Object.assign(b,{mode:'loss',kills:16,peak:7,hp:0});
  const rows=[],loss=Records.result(b);
  assert.equal(Records.score(loss),300);
  assert.equal(loss.accuracy,0);
  Records.add(rows,loss);
  assert.deepEqual(Records.restore(rows,0),rows);
  Object.assign(b,{mode:'win',kills:49,peak:13,hp:88,shots:80,hits:40});
  const won=Records.result(b);
  Records.add(rows,won);Records.add(rows,loss);
  assert.deepEqual(rows,[won]);
  assert.equal(Records.score(won),2290);
  assert.equal(won.accuracy,50);
  assert.deepEqual(Records.restore([won,{...won,level:2},{...won,peak:51},null],1),[won]);
  assert.deepEqual(Records.restore(undefined,1),[]);
  b.practice=true;
  assert.equal(Records.result(b),null);
});

function api() {
  return {
    getMyRank:async()=>({status:'NOT_PARTICIPATING'}),
    getRankList:async()=>({data:[]}),
    submitScore:async p=>({score:p.score})
  };
}
test('公开战功榜按版本和授权降级，不将未授权或接口异常显示成空榜',async()=>{
  assert.equal(Records.online(api(),9509).enabled,false);
  assert.equal(Records.online(null,9560).enabled,false);
  for(const errCode of [1005,10003,2009]) {
    const rank=Records.online({...api(),getRankList:async()=>{throw {errCode}}},9510);
    await assert.rejects(rank.list());
    assert.equal(rank.enabled,errCode===2009);
  }
});
test('榜单并发读取合并、缓存 45 秒，提交仅发分数和榜位',async()=>{
  let reads=0,submits=0;
  const rank=Records.online({...api(),
    getRankList:async p=>{assert.deepEqual(p,{board:1,period:'all'});reads++;return {data:[]}},
    submitScore:async p=>{assert.deepEqual(p,{board:1,score:2000});submits++;return {score:2000}}
  },9510);
  await Promise.all([rank.list(),rank.list()]);
  await rank.list();
  assert.equal(reads,1);
  await Promise.all([rank.submit(2000),rank.submit(2000)]);
  assert.equal(submits,1);
  assert.equal(reads,2);
  assert.ok(!rank.canSend(1999));
});
test('成绩写入结果不明时只查询，不重复提交，榜外状态不推测具体名次',async()=>{
  let calls=0;
  const rank=Records.online({...api(),submitScore:async()=>{calls++;throw {errCode:2004}},
    getMyRank:async()=>({status:'OVER_LIMIT',rank:null,score:null})},9560);
  assert.equal((await rank.submit(1200)).me.status,'OVER_LIMIT');
  assert.ok(rank.pending);
  await rank.submit(1200);
  assert.equal(calls,1);
});
