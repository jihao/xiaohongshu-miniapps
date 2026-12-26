const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle}=require('../web/battle');

function scene(id,lanes=[.5],cleared=Math.max(10,require('../web/weapons').list[id].need)) {
  const b=new Battle(undefined,1,cleared);
  b.enemies=[];
  b.spawned=0;
  lanes.forEach(x=>b.spawn(x,.35));
  assert.ok(b.switchGun(id));
  b.aim=b.bounds(b.enemies[0],b.aspect);
  b.next=20;
  return b;
}
function tick(b,n) {for(let i=0;i<n;i++)b.step(.01)}
function single(b) {b.press(); b.firing=false}

test('开局只有马克沁，战役进度决定解锁，重玩已通关关卡保留装备',()=>{
  const guns=require('../web/weapons').list,perks=require('../web/campaign').perks;
  const milestones=[0,1,20,4,12,45];
  for(const [id,w] of guns.entries()) {
    assert.equal(w.need,milestones[id]);
    if(id) assert.ok(perks.some(([level,name])=>level===w.need && name===w.name));
    for(let cleared=0;cleared<=100;cleared++){
      const battle=new Battle(undefined,1,cleared);
      assert.equal(battle.switchGun(id),cleared>=w.need);
      assert.equal(battle.gun,cleared>=w.need?id:0);
    }
  }
});
test('通关 4、12、45 解锁三件重武器，弹匣独立保存',()=>{
  for(const [gun,n,capacity] of [[3,4,1],[4,12,5],[5,45,1]]){
    const locked=new Battle(undefined,1,n-1);
    assert.equal(locked.switchGun(gun),false);
    const b=scene(gun,[.5],n);
    assert.equal(b.ammo,capacity);
    single(b);
    const reload=b.reload;
    b.switchGun(0);
    single(b);
    assert.equal(b.ammo,b.belt-1);
    tick(b,10);
    b.switchGun(gun);
    assert.equal(b.ammo,capacity-1);
    assert.equal(b.reload,reload);
    single(b);
    assert.equal(b.shots,2);
  }
});
test('马克沁每四发一枚曳光弹，弹道不造成持续或范围伤害',()=>{
  const b=scene(0,[.5,.55],0);
  const rounds=[];
  b.emit=(kind,data)=>{if (kind==='shot')rounds.push(data.tracer)};
  single(b);
  tick(b,75);
  assert.deepEqual(b.enemies.map(e=>e.hp),[1,2]);
  b.aim={x:.2,y:.38};
  for(let i=0;i<7;i++){single(b);tick(b,12)}
  assert.deepEqual(rounds,[true,false,false,false,true,false,false,false]);
  assert.equal(b.hits,1);
});
test('轻机枪射速快，换弹快，单发只命中一个目标',()=>{
  const a=scene(0), b=scene(1,[.5,.51,.54]);
  single(a);
  single(b);
  assert.ok(b.cooldown<a.cooldown && b.loadTime<a.loadTime);
  assert.equal(b.ammo,29);
  assert.deepEqual(b.enemies.map(e=>e.hp),[1,2,2]);
});
test('M2 对装甲有额外伤害，射击不会分裂或连锁',()=>{
  const b=scene(2,[.5,.57],20);
  const e=b.enemies[0];
  e.hp=10;e.tank=true;
  single(b);
  tick(b,40);
  assert.equal(e.hp,5);
  assert.equal(b.enemies[1].hp,2);
  assert.equal(b.missiles.length,0);
  assert.equal(scene(2,[.5],25).belt,45);
});
test('火箭单发直射，目标移开后打空，切换武器也不改变落点',()=>{
  const b=scene(3);
  single(b);
  assert.equal(b.missiles.length,1);
  assert.ok(b.reload>0);
  b.switchGun(0);
  b.enemies[0].lane=.82;
  b.aim.x=.82;
  tick(b,18);
  assert.equal(b.missiles[0].x,.5);
  tick(b,28);
  assert.equal(b.missiles.length,0);
  assert.equal(b.kills,0);
  assert.equal(b.hits,0);
});
test('狙击枪开镜时敌军照常移动，只能打中一个目标',()=>{
  const b=scene(4,[.5,.5,.82]);
  b.press();
  assert.equal(b.kills,1);
  const side=b.enemies[1],start=side.depth;
  tick(b,10);
  const mid=side.depth;
  b.firing=false;
  tick(b,10);
  assert.ok(Math.abs((side.depth-mid)-(mid-start))<.001);
  assert.equal(b.ammo,4);
});
test('火箭筒和战防炮直击伤害高于近处溅射，不影响远处目标',()=>{
  for(const gun of [3,5]) {
    const b=scene(gun,[.5,.6,.8]);
    for(const e of b.enemies)e.hp=30;
    single(b);
    const flight=b.missiles[0].life;
    tick(b,Math.floor(flight*100)-1);
    b.step(flight-b.time-.001);
    assert.equal(b.enemies[0].hp,30);
    assert.equal(b.hits,0);
    b.step(.002);
    assert.equal(b.enemies[0].hp,gun===3?16:6);
    assert.equal(b.enemies[1].hp,gun===3?25:24);
    assert.equal(b.enemies[2].hp,30);
    assert.equal(b.hits,1);
    assert.equal(b.ammo,0);
    tick(b,Math.ceil(b.reload*100)+1);
    assert.equal(b.ammo,1);
  }
});
test('重武器能掀飞扩展范围内的成排步兵，装甲只受原溅射，圈外不受伤',()=>{
  for(const [id,radius] of [[3,.22],[5,.25]]) {
    const b=scene(id,[.5,.5-radius+.01,.5+radius-.01,.5+radius+.01,.35]);
    const [center,left,right,outside,armor]=b.enemies;
    for(const e of b.enemies) {
      e.speed=0;
      e.phase=0;
      e.stop=2;
      e.hp=5;
      e.held=.6;
    }
    armor.tank=true;
    armor.hp=20;
    single(b);
    tick(b,48);
    assert.equal(b.kills,3);
    assert.ok(center.launch.force>left.launch.force);
    assert.deepEqual([left.launch.side,right.launch.side],[-1,1]);
    assert.equal(outside.hp,5);
    assert.equal(armor.hp,17);
    assert.ok(!armor.launch && !outside.launch);
    assert.equal(b.hits,1);
  }
});
test('试射与解锁后的重武器长按同速，松开后只装填不补射',()=>{
  for (const [gun,unlock,interval] of [[3,4,.8],[5,45,1]]) {
    for (const trial of [true,false]) {
      const times=[];
      const b=new Battle(type=>{if(type==='shot') times.push(b.time)},5,trial?0:unlock,null,trial);
      assert.ok(b.switchGun(gun));
      b.press();
      for(let i=0;i<120*interval*3.5;i++) b.step(1/120);
      assert.equal(times.length,4);
      for (let i=1;i<times.length;i++) {
        const gap=times[i]-times[i-1];
        assert.ok(gap>=interval-1e-9 && gap<=interval+1/120+1e-9);
      }
      b.firing=false;
      tick(b,120);
      assert.equal(times.length,4);
      assert.equal(b.ammo,1);
    }
  }
});
test('重武器装填加成叠加，连续发射的弹体各自命中且不会丢失',()=>{
  for (const [gun,base] of [[3,.8],[5,1]]) {
    const impacts=[];
    const b=new Battle((type,p)=>{ if(type==='blast') impacts.push(p.x) },5,100,4,true);
    b.switchGun(gun);
    assert.equal(b.loadTime,base*.68*.82*.8);
    b.aim={x:.15,y:.3};
    b.press();
    b.aim={x:.85,y:.3};
    tick(b,Math.ceil(b.loadTime*100)+1);
    assert.equal(b.shots,2);
    b.firing=false;
    tick(b,50);
    assert.deepEqual(impacts,[.15,.85]);
    assert.equal(b.missiles.length,0);
  }
});
test('六次击退只统计战绩，不改变弹药、装填或射速',()=>{
  const b=scene(0,[.5,.5,.5,.5,.5,.5,.9]);
  b.aim={x:.08,y:.6};
  single(b);b.load();
  b.explode({x:.5,y:.39},10);
  assert.equal(b.peak,6);
  assert.equal(b.ammo,b.belt-1);
  assert.equal(b.reload,b.loadTime);
  assert.equal(b.cooldown,.1);
  tick(b,170);
  assert.equal(b.combo,0);
});
test('后期升级只强化装填和直击，空闲时不会自动开火',()=>{
  const slow=scene(3,[.5],54), fast=scene(3,[.5],55);
  assert.ok(fast.loadTime<slow.loadTime);
  for(const n of [84,85]) {
    const b=scene(5,[.5],n);
    b.mode='play';
    tick(b,90);
    assert.equal(b.kills,0);
    b.aim=b.bounds(b.enemies[0],b.aspect);
    single(b);
    assert.equal(b.missiles[0].damage,n===84?24:27);
  }
});
test('试射场支持全部枪型，正常消耗弹药，不会失守或结算战役',()=>{
  const b=new Battle(undefined,5,0,null,true);
  for(let i=0;i<6;i++)assert.ok(b.switchGun(i));
  single(b);
  assert.equal(b.ammo,0);
  tick(b,4500);
  assert.equal(b.mode,'play');
  assert.equal(b.hp,100);
  assert.ok(b.spawned>30);
  assert.equal(b.drop,null);
  assert.equal(b.cleared,0);
});
test('要害特写只识别头盔和炮塔区域，辅助命中和躯干命中不触发，伤害保持不变',()=>{
  for(const [tank,height,critical] of [[false,.87,true],[false,.52,false],[false,1.03,false],[true,.79,true],[true,.43,false]]) {
    const b=scene(0,[.5],0);
    const e=b.enemies[0];
    e.tank=tank;
    const box=b.bounds(e,b.aspect);
    b.aim={x:box.x,y:box.feet-height*box.h};
    let shot;
    b.emit=(kind,p)=>{if(kind==='shot')shot=p};
    const hp=e.hp;
    single(b);
    assert.ok(shot.hit);
    assert.equal(shot.critical,critical);
    assert.equal(e.hp,hp-1);
  }
});
test('迎面匍匐时肩宽收窄，左中右三路头盔始终居中且各只能飞脱一次',()=>{
  for (const x of [.32,.5,.66]) {
    const b=scene(0,[x],0),e=b.enemies[0];
    const standing=b.bounds(e,b.aspect);
    e.low=1;
    const box=b.bounds(e,b.aspect);
    assert.ok(box.h<standing.h*.4 && box.w>standing.w && box.w<standing.w*1.2);
    const shots=[];
    b.emit=(kind,p)=>{if(kind==='shot')shots.push(p)};
    b.aim={x,y:standing.feet-standing.h*.88};
    single(b);
    assert.equal(shots[0].hit,false);
    b.aim={x:x+box.w*.8,y:box.feet-box.h*.49};
    b.cooldown=0;
    single(b);
    assert.equal(shots[1].hit,false);
    b.aim={x,y:box.feet-box.h*.83};
    b.cooldown=0;
    single(b);
    assert.ok(shots[2].helmet && shots[2].critical);
    b.cooldown=0;
    single(b);
    assert.equal(shots[3].helmet,false);
    assert.equal(b.kills,1);
  }
});
test('最后一名敌军倒下后，火箭到达原落点才爆炸并进入波间结算',()=>{
  const b=scene(3);
  b.spawned=b.m.waves[b.wave];
  const events=[];
  b.emit=(type,data)=>{if(type==='blast' || type==='loot')events.push(type)};
  single(b);
  b.enemies=[];
  tick(b,43);
  assert.equal(b.mode,'play');
  assert.deepEqual(events,[]);
  tick(b,3);
  assert.deepEqual(events,['blast','loot']);
  assert.equal(b.mode,'rest');
});

test('35 关狙击和 75 关重机枪各多穿一人，叠加贯穿补给并受装甲截停',()=>{
  for(const [gun,need] of [[4,35],[2,75]]) {
    for(const [cleared,bonus,armor,kills] of [[need-1,false,false,1],[need,false,false,2],[need,true,false,3],[need,true,true,1]]) {
      const b=scene(gun,[.5,.5,.5,.5],cleared);
      b.enemies.forEach((e,i)=>{e.depth=.65-.08*i;e.hp=1});
      b.enemies[1].tank=armor;
      b.aim=b.bounds(b.enemies[0],b.aspect);
      if (bonus) b.supplies.push(14);
      single(b);
      assert.deepEqual([b.kills,b.shots,b.hits],[kills,1,1]);
    }
  }
});
test('65 关之后火箭落地持续燃烧三秒，中途换枪不影响，战防炮不触发',()=>{
  for(const [id,cleared,burn] of [[3,64,false],[3,65,true],[5,65,false]]) {
    const b=scene(id,[.5],cleared);
    const e=b.enemies[0];
    e.hp=100;
    single(b);
    b.switchGun(0);
    assert.equal(b.fires.length,0);
    b.time=.45;
    require('../web/weapons').update(b);
    assert.equal(b.fires.length,Number(burn));
    const hp=e.hp;
    for(let i=1;i<=6;i++){b.time=.46+i*.5;b.support(.5)}
    assert.equal(e.hp,hp-(burn?6:0));
    assert.equal(b.fires.length,0);
  }
});
