const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../web/shift');
const {shops,report,injuries} = require('../web/shops');

function eat(shop,count,random=()=>.5) {
  const s=K.create(random,shop);
  K.hold(s,1);
  for(let i=0;i<count;i++) K.advance(s,s.nextBite-s.time);
  K.release(s);
  return s;
}
function inspect(s) {
  K.advance(s,4500-s.time);
  return s.result;
}

test('fried chicken leaves a bone per bite and each tap clears only one',()=>{
  const s=eat(1,3);
  assert.equal(s.evidence,3);
  K.clean(s);K.clean(s);
  assert.equal(inspect(s),'bone');
  K.clean(s);
  assert.equal(s.evidence,1);
  const safe=eat(1,3);
  for(let i=0;i<3;i++) K.clean(safe);
  assert.equal(inspect(safe),'');
  assert.equal(safe.score,15);
});
test('cake requires swiping, both directions count',()=>{
  const s=eat(2,3);
  K.clean(s);
  assert.equal(s.evidence,360);
  K.clean(s,-165);K.clean(s,195);
  assert.equal(s.evidence,0);
  assert.equal(inspect(s),'');
  const dirty=eat(2,2);
  K.clean(dirty,210);
  assert.equal(inspect(dirty),'cream');
});
test('third kebab starts a deadline. Releasing water too early fails',()=>{
  const s=eat(3,3);
  const at=s.time+K.SNEEZE;
  assert.equal(s.sneezeAt,at);
  K.clean(s);K.advance(s,K.DRINK-1);K.stopDrinking(s);
  K.advance(s,5000);
  assert.equal(s.time,at);
  assert.equal(s.result,'sneeze');
});
test('water can be used early, or finished exactly at the sneeze deadline',()=>{
  for (const count of [2,3]) {
    const s=eat(3,count);
    if(count===3) K.advance(s,K.SNEEZE-K.DRINK);
    K.clean(s);
    assert.equal(K.hold(s,1),false);
    K.advance(s,K.DRINK);
    assert.equal(s.sneezeAt,Infinity);assert.equal(s.evidence,0);
    assert.equal(inspect(s),'');
  }
});
test('small snacks leave no evidence, all ten stores can finish clean',()=>{
  for (let shop=0;shop<shops.length;shop++) {
    const s=eat(shop,2);
    K.clean(s,300);K.clean(s,300);
    K.advance(s,500);
    K.hold(s,0);K.advance(s,580);K.release(s);
    assert.equal(s.evidence,0);
    K.advance(s,K.LENGTH);
    assert.equal(s.result,'off');
    assert.equal(s.injury,-1);
    assert.equal(report(s).eaten,3);
  }
});
test('no hiding evidence by rushing the last bite at closing time',()=>{
  for (const [shop,why] of [[1,'bone'],[2,'cream'],[3,'sneeze']]) {
    const s=K.create(()=>.5,shop);
    s.turnAt=K.LENGTH+1000;s.time=K.LENGTH-2400;
    K.hold(s,1);K.advance(s,2400);
    assert.equal(s.result,why);
  }
});
test('four growth stages track consumed food, end of shift reports actual wages',()=>{
  const s=K.create(()=>0);
  s.turnAt=K.LENGTH+1;
  assert.equal(s.size,0);
  K.hold(s,1);
  for(let i=1;i<=15;i++) {
    K.advance(s,s.nextBite-s.time);
    if(i===4) assert.equal(s.size,1);
    if(i===9) assert.equal(s.size,2);
  }
  K.release(s);K.advance(s,K.LENGTH);
  assert.equal(s.size,3);
  assert.equal(report(s).weight,'10.8');
  assert.match(report(s).wage,/倒欠老板 120 元/);
  assert.equal(s.events.filter(e=>e.type==='grow').length,3);
});
test('a failed shift selects one stable costume, reset clears injury and weight',()=>{
  for(let i=0;i<injuries.length;i++) {
    const s=eat(1,1,()=>(i+.5)/injuries.length);
    assert.equal(inspect(s),'bone');
    assert.equal(s.injury,i);
    assert.equal(report(s).title,injuries[i].name);
    K.advance(s,1000);assert.equal(s.injury,i);
    const fresh=K.create();
    assert.equal(fresh.injury,-1);
    assert.equal(report(fresh).weight,'4.2');
  }
});
