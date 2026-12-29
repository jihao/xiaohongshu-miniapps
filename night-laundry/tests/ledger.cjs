const assert=require('node:assert/strict');
require('../web/ledger.js');
const {score,decode,clock,elapsed,census,connect}=global.ledger;
let previous=-1;
for(const end of [0,1]){
  for(const shadows of [2,1,0]){
    for(let seen=0;seen<=16;seen++){
      for(const seconds of [8999,730,1]){
        const value=score(end,shadows,seen,seconds);
        assert.ok(value>previous && value<=1000000);
        assert.deepEqual(decode(value),{end,shadows,seen,seconds});
        previous=value;
      }
    }
  }
}
assert.equal(score(2,3,1,5),null);
assert.equal(score(3,0,16,3),null);
assert.equal(decode(score(1,0,16,99999)).seconds,8999);
assert.equal(clock(null),'未计时');
assert.equal(clock(80),'01:20');
let now=0;
let t=elapsed(0,()=>now);
t.run();now=4000;t.run();t.stop();now=40000;t.stop();
assert.equal(t.seconds(),4);
t=elapsed(t.read(),()=>now);t.run();now+=3000;
assert.equal(t.seconds(),7);
assert.equal(census([{},{}],{status:'NO_SCORE'}),'2 人');
assert.equal(census(Array(100),{status:'NOT_PARTICIPATING'}),'至少 100 人');
assert.equal(census(Array(100),{status:'EXACT',rank:128}),'至少 128 人');
assert.equal(census(Array(100),{status:'OVER_LIMIT'}),'至少 501 人');
async function verify(){
  let calls=0,writes=0;
  const api={
    getRankList:async args=>{assert.equal(args.period,'all');calls++;return {data:[]};},
    getMyRank:async()=>({status:'NO_SCORE'}),
    submitScore:async args=>{writes++;assert.deepEqual(args,{board:2,score:1});return {score:1};}
  };
  assert.equal(connect(api,9509).available(),false);
  const b=connect(api,9510);
  await Promise.all([b.read(2),b.read(2)]);await b.read(2);
  assert.equal(calls,1);
  await b.submit(2,1);await b.read(2);await b.read(1);
  assert.equal(calls,3);assert.equal(writes,1);
  const delays=[];
  const retry=connect({...api,getRankList:async()=>{if(delays.length<3)throw {errCode:2002};return {data:[]};}},9510,n=>delays.push(n));
  assert.equal(await retry.read(2),'0 人');
  assert.deepEqual(delays,[500,1000,2000]);
  const denied=connect({...api,getMyRank:async()=>{throw {errCode:1005};}},9510);
  await assert.rejects(denied.read(2));
  assert.equal(denied.available(),false);
  const uncertain=connect({...api,submitScore:async()=>{writes++;throw {errCode:2004};}},9510);
  assert.equal(await uncertain.submit(1,3),false);await uncertain.read(1);
  assert.equal(writes,2);
  console.log('Scoring, clock, lost accounts, cache, access and retries passed');
}
verify().catch(e=>{console.error(e);process.exit(1);});
