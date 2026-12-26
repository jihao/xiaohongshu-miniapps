const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle}=require('../web/battle');
const Campaign=require('../web/campaign');

test('100 关连续防守，300 波各掉一次补给，10 个战区末关出现重型坦克',()=>{
  const stars=[];
  let carry=null, total=0;
  for(let level=1;level<=100;level++) {
    const rewards=[];
    let boss=false;
    const b=new Battle((type,data)=>{
      if(type==='loot') {assert.equal(new Set(data).size,3);rewards.push(data[(Math.floor(level/4)+b.wave)%3])}
    },level,stars.length,carry);
    assert.deepEqual(b.supplies,carry===null?[]:[carry]);
    // Aim every quarter second. Consume support when a group builds up.
    for(let frame=0;frame<60*150 && (b.playable() || b.mode==='rest');frame++) {
      if(b.mode==='rest' && !b.rest) assert.ok(b.choose(rewards[b.wave]));
      if(frame%15===0) {
        const enemies=b.enemies.slice().sort((a,c)=>(c.warning?1:c.depth)-(a.warning?1:a.depth));
        if(enemies.length) {
          if(enemies.some(e=>e.kind==='boss')) boss=true;
          b.aim=b.bounds(enemies[0],b.aspect);
          if(b.planes && enemies.length>=5) b.airstrike();
          if(!b.flight && b.canArm() && (enemies.length>=4 || b.reload)) {
            b.armed=true;
            b.toss();
          }
          b.press();
        } else b.firing=false;
      }
      b.step(1/60);
      if (b.mode==='play' && b.wave>0) assert.deepEqual(b.supplies,rewards.slice(0,b.wave));
    }
    assert.equal(b.mode,'win','第 '+level+' 关');
    assert.equal(boss,level%10===0,'重型坦克 '+level);
    assert.equal(rewards.length,3);
    assert.equal(new Set(rewards).size,3);
    total+=rewards.length;
    carry=b.drop;
    Campaign.award(stars,level,b.hp);
  }
  assert.equal(total,300);
  assert.equal(stars.length,100);
  assert.ok(new Battle(undefined,1,100).loadTime<new Battle(undefined,1,99).loadTime);
});

test('战役存档只保存连续关卡及每关最高星数',()=>{
  const stars=[];
  Campaign.award(stars,2,100);
  assert.deepEqual(stars,[]);
  for(const hp of [35,50,90,12]) Campaign.award(stars,1,hp);
  assert.deepEqual(stars,[3]);
  assert.deepEqual(Campaign.readSave(JSON.stringify({v:1,stars})),[3]);
  for (const invalid of ['{','{}','{"v":1,"stars":[3,0]}','{"v":2,"stars":[1]}']) {
    assert.deepEqual(Campaign.readSave(invalid),[]);
  }
});
test('高级补给与永久装备实际改变属性和伤害',()=>{
  const build=(clear,bonus)=>new Battle(undefined,1,clear,bonus);
  const fire=build(0,0);
  fire.aim=fire.bounds(fire.enemies[0],.5);
  fire.press();
  assert.equal(fire.kills,1);
  const slow=build(0,1),base=build(0,null);
  for(const b of [slow,base]) {b.enemies[0].depth=.46;b.mode='play';b.step(.05);b.step(.05)}
  assert.ok(slow.enemies[0].depth<base.enemies[0].depth);
  assert.equal(build(30,2).grenades,5);
  const shield=build(40,3);
  shield.damage(60);
  assert.equal(shield.hp,95);
  const belt=build(20,4);
  belt.press();
  assert.equal(belt.ammo,89);
  assert.equal(belt.cooldown,.08);
  assert.equal(belt.loadTime,1.4*.68);
  const shells=build(0,5);
  for(let i=0;i<200;i++) { shells.time+=.01;shells.support(.01) }
  assert.ok(shells.kills>=1);
  assert.equal(build(4).planes,0);
  const air=build(5);
  air.airstrike();
  for(let i=0;i<60;i++) air.step(1/60);
  assert.equal(air.planes,0);
  assert.equal(air.kills,5);
  assert.equal(build(50).planes,2);
});

test('奖励按通关顺序排列，15 至 100 关每五关均有战力解锁',()=>{
  const levels=Campaign.perks.map(p=>p[0]);
  assert.deepEqual(levels,levels.slice().sort((a,b)=>a-b));
  for(let n=15;n<=100;n+=5) assert.ok(levels.includes(n));
});
test('装甲护卫只在通关 95 关后末波进场，与空投坦克合并加快炮击，不占补给',()=>{
  for (const [cleared,wave,drop,interval] of [[94,2,false,0],[95,1,false,0],[95,2,false,5],[95,2,true,3],[95,1,true,5]]) {
    const b=new Battle(undefined,96,cleared);
    b.wave=wave;
    b.equip(drop?[7]:[]);
    assert.equal(b.crews.length,Number(interval>0));
    assert.deepEqual(b.supplies,drop?[7]:[]);
    if (!interval) continue;
    const tank=b.crews[0];
    assert.equal(tank.id,7);
    for(let i=0;i<250&&!tank.round;i++){ b.time+=.01;b.assist(tank,.01) }
    assert.ok(tank.round);
    assert.equal(tank.timer,interval);
  }
});
