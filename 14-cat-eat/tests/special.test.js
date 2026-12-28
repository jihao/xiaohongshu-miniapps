const test=require('node:test');
const assert=require('node:assert/strict');
const K=require('../web/shift');
const Special=require('../web/special');
const {challenge,shops}=require('../web/shops');
const Work=require('../web/work');
const create=shop=>K.create(()=>.5,shop);
function eat(s,i=1,count=1) {
  assert.ok(K.hold(s,i));
  while (count--) K.advance(s,s.nextBite-s.time);
  K.release(s);
  K.advance(s,s.clearAt-s.time);
}

test('ten independent shops have workstations, goals, rules and fresh state',()=>{
  assert.equal(shops.length,10);
  for(let i=0;i<10;i++) {
    const s=create(i);
    assert.equal(Work.jobs[i].length,4);
    assert.ok(shops[i].rule);
    assert.equal(challenge(s).done,false);
    K.hold(s,1,500);K.advance(s,480);K.release(s);K.advance(s,K.LENGTH);
    assert.equal(s.result,'off');assert.equal(s.progress,0);assert.equal(s.score,0);
  }
});
test('feed once, keep holding through the pounce, and lose protection after the chase',()=>{
  const s=create(4);
  K.hold(s,1);K.advance(s,1500);
  assert.equal(s.snitchAt,3300);
  K.clean(s);K.clean(s);
  assert.equal(s.progress,1);
  K.advance(s,4500-s.time);
  assert.equal(s.phase,'chase');assert.equal(s.held,1);
  assert.equal(s.checks,1);assert.equal(s.result,'');assert.equal(s.injury,-1);
  const score=s.score;
  K.advance(s,s.turnAt-s.time);
  assert.ok(s.score>=score+10);assert.equal(s.phase,'away');
  assert.equal(s.fed,false);assert.equal(s.snitchAt,Infinity);
  K.advance(s,4000);
  assert.equal(s.result,'snitch');
});
test('feeding during warning covers swallowing, switching dishes and a fresh press',()=>{
  const s=create(4);
  K.hold(s,1);K.advance(s,3200);K.clean(s);
  assert.equal(s.progress,1);
  K.advance(s,s.turnAt-s.time-100);
  K.release(s);K.hold(s,0);K.advance(s,200);
  assert.equal(s.phase,'chase');assert.equal(s.result,'');
  K.advance(s,520);assert.equal(s.held,0);
  K.release(s);K.advance(s,250);
  assert.ok(K.hold(s,1));K.advance(s,800);
  assert.equal(s.snitchAt,Infinity);
  K.release(s);K.advance(s,K.LENGTH);
  assert.equal(s.result,'off');
});
test('a protected walk continues through inspection, but the next check is real',()=>{
  const s=create(4);
  eat(s);K.clean(s);K.advance(s,4200-s.time);
  K.hold(s,0,450);K.advance(s,700);
  assert.equal(s.phase,'chase');assert.equal(s.held,0);
  assert.ok(!s.events.some(e=>e.type==='abort'));
  K.advance(s,12000);
  assert.equal(s.result,'seen');
});
test('a hungry grey cat still tells on you, with no protection before feeding',()=>{
  const s=create(4);eat(s);K.advance(s,9000);
  assert.equal(s.result,'snitch');assert.equal(s.time,3300);
  const plain=create(4);K.hold(plain,0);K.advance(plain,5000);
  assert.equal(plain.result,'seen');
});
test('ice cream bonus requires switching, freezing ends the hold and can be tapped away',()=>{
  const s=create(5);
  eat(s,0);eat(s,1);eat(s,0);assert.equal(s.score,14);assert.equal(s.progress,2);
  const ice=create(5);eat(ice,0,3);
  assert.ok(Special.frozen(ice));assert.equal(ice.held,-1);
  assert.equal(K.hold(ice,1),false);
  for(let i=0;i<3;i++) K.clean(ice);
  assert.equal(Special.frozen(ice),false);
  assert.equal(K.hold(ice,1),true);
});
test('pizza strands are evidence until cut, a multi-cut awards exactly three',()=>{
  const s=create(6);eat(s,1,2);
  K.clean(s,70);assert.equal(s.strands,2);
  K.clean(s,-20);K.clean(s,100);
  assert.equal(s.strands,0);assert.equal(s.score,13);assert.equal(s.progress,1);
  K.advance(s,K.LENGTH);assert.equal(s.result,'off');
  const fail=create(6);eat(fail);K.advance(fail,4000);assert.equal(fail.result,'cheese');
});
test('hotpot allows one attempt per rotation, stores one bonus for the next beef',()=>{
  const s=create(7);K.advance(s,210);K.clean(s);
  K.advance(s,710);K.clean(s);assert.equal(s.boost,0);
  K.advance(s,1900);K.clean(s);assert.equal(s.boost,1);
  K.advance(s,3700);eat(s,0);eat(s);
  assert.equal(s.score,11);assert.equal(s.boost,0);
});
test('tea only charges in full view, exactly three drinks get the multiplier',()=>{
  const s=create(8);
  K.clean(s,1000);assert.equal(s.shake,0);assert.equal(s.boost,0);
  K.advance(s,4500);K.clean(s,-350);K.clean(s,200);
  assert.equal(s.boost,3);K.advance(s,s.turnAt-s.time);
  eat(s,1,4);assert.equal(s.score,28);assert.equal(s.boost,0);
  assert.equal(challenge(s).done,true);
});
test('banquet keeps evidence until inspection and counts different tricks, ignoring feints',()=>{
  const fail=create(9);eat(fail);K.advance(fail,K.LENGTH);assert.equal(fail.result,'cheese');
  const s=create(9);
  eat(s);K.clean(s,190);eat(s);K.clean(s,-200);assert.equal(s.progress,1);
  K.advance(s,4500-s.time);assert.equal(s.trick,4);
  K.advance(s,s.turnAt-s.time);eat(s);K.clean(s);
  assert.equal(s.progress,2);
  K.advance(s,s.turnAt-s.time);K.advance(s,s.turnAt-s.time);
  assert.equal(s.phase,'away');assert.equal(s.trick,4);assert.equal(s.fed,true);
  K.hold(s,1);
  K.advance(s,s.turnAt-s.time);K.advance(s,s.turnAt-s.time);
  assert.equal(s.phase,'chase');assert.equal(s.trick,4);
  K.advance(s,s.turnAt-s.time);K.release(s);
  assert.equal(s.trick,7);assert.equal(s.fed,false);assert.equal(s.result,'');
  while(!Special.hud(s).urgent) K.advance(s,20);
  K.clean(s);assert.equal(challenge(s).done,true);
  K.advance(s,K.LENGTH);assert.equal(s.result,'off');
});
