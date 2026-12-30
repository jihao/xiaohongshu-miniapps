const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Rank=vm.runInNewContext(fs.readFileSync(__dirname+'/../web/ranking.js','utf8')+';DownhillRank',{setTimeout,clearTimeout});
const api=(extra={})=>({
  getRankList:async()=>({data:[]}),
  getMyRank:async()=>({status:'NO_SCORE'}),
  submitScore:async({score})=>({score}),...extra
});

test('单局分按百分秒计时，超时不扣分，旧档保留星级分，存档按关卡校验',()=>{
  assert.equal(Rank.points(3,54.32,850),10418);
  assert.equal(Rank.points(2,138,0),2000);
  const medals=[0,1,2,3,0,0,0,0,0,0,0];
  assert.deepEqual(Rank.restore('broken',medals),medals.map(n=>n*1000));
  assert.deepEqual(Rank.restore('[0,7281,-1,90001,null,1.5,"5000"]',medals),[0,7281,2000,3000,0,0,0,0,0,0,0]);
});
test('旧端、缺少接口、拒绝授权或未开通时停用公开榜',async()=>{
  assert.equal(Rank.online(api(),9509).enabled,false);
  assert.equal(Rank.online({},9510).enabled,false);
  for(const errCode of [1005,10002,10003]){
    let attempts=0;
    const board=Rank.online(api({submitScore:async()=>{attempts++;throw {errCode}}}),9510);
    await board.submit(4000);await board.submit(4000);
    assert.equal(attempts,1);
    assert.equal(board.enabled,false);
    assert.equal(await board.list(),null);
  }
});
test('只读历史总榜，合并并发读取，完赛后清缓存，等写入结束再查排名',async()=>{
  let reads=0,release;
  const board=Rank.online(api({
    getRankList:async p=>{reads++;assert.equal(JSON.stringify(p),'{"board":1,"period":"all"}');return {data:[]}},
    submitScore:p=>new Promise(r=>{release=()=>r({score:p.score});})
  }),9510);
  await Promise.all([board.list(),board.list()]);
  await board.list();assert.equal(reads,1);
  const send=board.submit(1234),ranks=board.list();
  assert.equal(reads,1);
  release();await send;await ranks;
  assert.equal(reads,2);
});
test('未就绪有限退避，空榜和榜外正确区分，读取异常不能当作空榜',async()=>{
  const waits=[];
  let n=0;
  const board=Rank.online(api({
    getRankList:async()=>{if(++n<4)throw {errCode:2002};return {data:[]}},
    getMyRank:async()=>({status:'OVER_LIMIT',rank:null,score:null})
  }),9510,ms=>waits.push(ms));
  const result=await board.list();
  assert.deepEqual(waits,[500,1000,2000]);
  assert.equal(result.me.status,'OVER_LIMIT');
  assert.equal(result.rows.length,0);
  await assert.rejects(Rank.online(api({getRankList:async()=>({})}),9510).list());
  const denied=Rank.online(api({getMyRank:async()=>{throw {errCode:1005}}}),9510);
  await assert.rejects(denied.list());assert.equal(denied.enabled,false);
});
test('写入结果未知时查看榜单只核对，不重复写入',async()=>{
  let writes=0;
  const board=Rank.online(api({submitScore:async()=>{writes++;throw {errCode:2004}}}),9510);
  await board.submit(10000);
  assert.ok(board.uncertain);
  await board.list();
  assert.equal(writes,1);
});
