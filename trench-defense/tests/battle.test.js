const {test} = require('node:test');
const assert = require('node:assert/strict');
const {Battle,WAVES,BELT,LOAD_TIME} = require('../web/battle');

function advance(b,seconds) {
  for(let i=0; i<Math.round(seconds*120); i++) b.step(1/120);
}
function aimAt(b,e) {
  const {x,y}=b.bounds(e,b.aspect);
  b.aim={x,y};
}
test('开火前不会失守，短按只打一发，第二发击退步兵',()=>{
  const b=new Battle();
  advance(b,20);
  assert.equal(b.time,0);
  aimAt(b,b.enemies[0]);
  b.press();
  b.firing=false;
  advance(b,.2);
  assert.equal(b.ammo,BELT-1);
  assert.equal(b.kills,0);
  b.press();
  assert.equal(b.kills,1);
});
test('空弹链会自动装填，持续按住可接续射击',()=>{
  const b=new Battle();
  b.ammo=1;
  b.press();
  assert.equal(b.ammo,0);
  assert.equal(b.reload,LOAD_TIME);
  advance(b,1);
  b.load();
  assert.ok(b.reload<1);
  advance(b,LOAD_TIME-.96);
  assert.equal(b.ammo,BELT-1);
});
test('步兵预警后开枪，冲进战壕造成额外损伤',()=>{
  const b=new Battle();
  b.enemies.length=1;
  b.next=20;
  b.mode='play';
  advance(b,1);
  assert.ok(b.enemies[0].warning);
  assert.equal(b.hp,100);
  advance(b,1.35);
  assert.equal(b.hp,93);
  advance(b,1.6);
  assert.equal(b.hp,73);
});
test('不还击会失守，结算后停止推进',()=>{
  const b=new Battle();
  b.press();
  b.firing=false;
  advance(b,30);
  assert.equal(b.mode,'loss');
  assert.equal(b.hp,0);
  const t=b.time;
  advance(b,5);
  assert.equal(b.time,t);
});
for (const aspect of [390/844,16/9]) {
  test('依次瞄准最靠前的敌人可完整守住三波 '+aspect.toFixed(2),()=>{
    const b=new Battle();
    b.aspect=aspect;
    for (let i=0; i<500 && b.mode!=='win'; i++) {
      if (b.enemies.length && i%2===0) {
        const target=b.enemies.reduce((first,e)=>first.depth>e.depth ? first : e);
        aimAt(b,target);
        b.press();
      } else if (!b.enemies.length) b.firing=false;
      advance(b,.15);
      if (b.mode==='rest' && !b.rest) assert.ok(b.choose(b.options[2]));
    }
    assert.equal(b.mode,'win');
    assert.equal(b.kills,WAVES.reduce((a,c)=>a+c));
    assert.equal(b.wave,2);
    assert.ok(b.hp>0);
  });
}
test('投弹锁定落点，范围内击退三人，不占机枪弹药和命中率',()=>{
  const b=new Battle();
  b.armed=true;
  b.aim={x:.34,y:.39};
  b.toss();
  b.aim.x=.9;
  assert.equal(b.canArm(),false);
  assert.equal(b.grenades,1);
  advance(b,.4);
  assert.equal(b.kills,0);
  advance(b,.2);
  assert.equal(b.kills,3);
  assert.equal(b.enemies.length,2);
  assert.equal(b.shots,0);
  assert.equal(b.ammo,BELT);
  assert.equal(b.canArm(),true);
});
test('换弹中可投弹，耗尽后不能重复使用，下一波补至两枚',()=>{
  const b=new Battle();
  b.press();
  b.firing=false;
  b.load();
  for (const x of [.34,.76]) {
    b.aim={x,y:.4};
    b.armed=true;
    b.toss();
    advance(b,.6);
  }
  assert.equal(b.grenades,0);
  assert.ok(b.reload>0);
  assert.equal(b.canArm(),false);
  b.toss();
  assert.equal(b.bomb,null);
  assert.equal(b.kills,5);
  b.spawned=WAVES[0];
  advance(b,3);
  assert.ok(b.choose(b.options.find(id=>id!==2)));
  assert.equal(b.wave,1);
  assert.equal(b.grenades,2);
  assert.equal(b.canArm(),true);
});

test('跑动、扑地、爬行、撑起、冲锋时连续移动，命中高度跟随姿态',()=>{
  const b=new Battle();
  const e=b.enemies[2];
  const {drop,land,rise,stand}=e.dive;
  assert.ok(!e.low && !e.dive.fire);
  let previous=b.bounds(e,b.aspect),lowest=1,start,finish;
  const poses=new Set();
  for(let i=0;i<500;i++){
    const depth=e.depth;
    b.advance(e,1/120);
    const t=e.dive.clock,box=b.bounds(e,b.aspect);
    assert.ok(e.depth>depth && Math.abs(box.x-previous.x)<.003);
    assert.ok(Math.abs(box.h-previous.h)<.006);
    previous=box;
    lowest=Math.min(lowest,box.h/(.046+.19*e.depth));
    if(t<drop)assert.equal(e.low,0);
    if(t>drop && t<land)poses.add(Math.floor(e.low*6));
    if(t>=land && t<rise)assert.equal(e.low,1);
    if(t>=stand)assert.equal(e.low,0);
    const rate=(e.depth-depth)*120/(.62+.83*depth);
    if(i===10)start=rate;
    if(t>stand+.25){finish=rate;break}
  }
  assert.ok(poses.size>=6 && Math.abs(lowest-.34)<.001);
  assert.ok(finish>start*1.25);
});
test('卧射期间保持伏地，开火后只起身一次，特写时暂停动作',()=>{
  const b=new Battle();
  while(b.spawned<8)b.spawn(.4,.16);
  const e=b.enemies[7];
  assert.ok(e.dive.fire);
  let warnings=0,flashes=0;
  for(let i=0;i<780;i++) {
    const previous=e.warning,flash=e.flash;
    b.advance(e,1/120);
    if(!previous && e.warning)warnings++;
    if(!flash && e.flash)flashes++;
    if(e.warning || e.flash)assert.equal(e.low,1);
    if(i===155) {
      b.focus={shot:{target:e}};
      const t=e.dive.clock;
      b.advance(e,.15);
      assert.equal(e.dive.clock,t);
      b.focus=null;
    }
  }
  assert.deepEqual([warnings,flashes,e.low],[1,1,0]);
});
