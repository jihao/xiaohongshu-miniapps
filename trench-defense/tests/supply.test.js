const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle}=require('../web/battle');
const Campaign=require('../web/campaign');

function advance(b,n) {
  for(let i=0;i<n;i++) b.step(.01);
}
function field(id) {
  const b=new Battle(undefined,1,0,id);
  b.mode='play';
  b.next=20;
  b.enemies=[];
  b.spawned=0;
  return b;
}
test('降落时不能提前领取，落地后无限等待，只能选一次，跨波叠加',()=>{
  const b=new Battle();
  const rolls=[.06,0,0,.5];
  b.offer(()=>rolls.shift());
  assert.equal(b.choose(6),false);
  advance(b,200);
  const time=b.time;
  advance(b,600);
  assert.equal(b.time,time);
  assert.equal(b.choose(8),false);
  assert.equal(b.choose(6),true);
  assert.equal(b.choose(1),false);
  b.offer(()=>.12);
  advance(b,200);
  assert.ok(b.choose(3));
  assert.deepEqual(b.supplies,[6,3]);
  assert.equal(b.shield,40);
  b.damage(20);
  assert.equal(b.hp,100);
  assert.equal(b.shield,20);
  b.damage(26);
  assert.equal(b.hp,94);
  b.offer(()=>0);
  advance(b,200);
  assert.ok(b.choose(7));
  assert.equal(b.mode,'win');
  assert.equal(b.drop,7);
});
test('整箱判定概率为史诗 10%、传奇 2%，高阶物资不共箱',()=>{
  let epic=0,tank=0;
  for(let i=0;i<10000;i++) {
    const high=Campaign.offers([],()=>i/10000).filter(id=>id>=5 && id<=8);
    assert.ok(high.length<=1);
    if (high[0]===7) tank++;
    else if (high.length) epic++;
  }
  assert.equal(epic,1000);
  assert.equal(tank,200);
});
test('各波三选一互不重复，排除本关已选物资，坦克不重复且不转为史诗',()=>{
  const seen=new Set();
  function verify(picks) {
    const next=new Set();
    for (const roll of [0,.02,.119,.12,.999]) for (const index of Array.from({length:12},(_,i)=>i/12)) {
      const rolls=[roll,index,index,index];
      const options=Campaign.offers(picks,()=>rolls.shift());
      assert.equal(new Set(options).size,3);
      for (const id of options) {
        assert.ok(Campaign.loot[id] && !picks.includes(id));
        next.add(id);
        seen.add(id);
      }
      if (roll===0 && picks.includes(7)) assert.ok(options.every(id=>id<5 || id>8));
    }
    if (picks.length<2) for(const id of next) verify([...picks,id]);
  }
  verify([]);
  assert.equal(seen.size,18);
  const drill=[0,1,2].flatMap(Campaign.drillOffers);
  assert.deepEqual(drill,[6,1,0,5,3,2,7,8,4]);
});
test('旧存档兼容，末波选择不重新抽取，拒绝非法道具编号',()=>{
  const save={v:1,stars:[2,3]};
  assert.deepEqual(Campaign.readSupplies(JSON.stringify(save)),[]);
  save.supplies=[7,99];
  assert.deepEqual(Campaign.readSupplies(JSON.stringify(save)),[7,null]);
  save.stars=Array(14).fill(2);
  save.supplies=[0,1,2,3,4,5,6,7,8,17,-1,1.4,'3',null];
  assert.deepEqual(Campaign.readSupplies(JSON.stringify(save)),[0,1,2,3,4,5,6,7,8,17,null,null,null,null]);
  assert.deepEqual(Campaign.readSupplies('{'),[]);
});
test('机枪手优先点射冲锋兵，不消耗玩家弹药或计入命中率',()=>{
  const b=field(6);
  b.spawn(.2,.42);b.spawn(.7,.1);
  const e=b.enemies[1];
  e.fast=true;
  advance(b,106);
  assert.equal(b.crews[0].round.target,e);
  advance(b,29);
  assert.equal(b.kills,1);
  assert.equal(b.assists,1);
  assert.equal(b.shots+b.hits,0);
  assert.equal(b.ammo,b.belt);
});
test('坦克优先打装甲，飞行结束才结算；炮弹在空中时不能领取补给',()=>{
  const b=field(7);
  b.spawn(.2,.22);b.spawn(.7,.08);
  const e=b.enemies[1];
  e.tank=true;e.hp=10;
  advance(b,108);
  assert.equal(b.crews[0].round.target,e);
  assert.equal(e.hp,10);
  b.enemies=[];
  b.spawned=b.m.waves[0];
  advance(b,8);
  assert.equal(b.mode,'play');
  advance(b,25);
  assert.equal(b.mode,'rest');
});
test('铁丝网在交界处绊停步兵，坦克和通过后的步兵不被重复阻拦',()=>{
  const b=field(1);
  b.spawn(.1,.449);b.spawn(.7,.449);
  const [foot,tank]=b.enemies;
  tank.tank=true;
  foot.stop=tank.stop=2;
  advance(b,4);
  assert.ok(foot.held>0);
  const start=foot.depth;
  advance(b,40);
  assert.equal(foot.depth,start);
  assert.ok(tank.depth>start);
  advance(b,140);
  assert.ok(foot.depth>start && !foot.held);
});
test('每枚地雷只引爆一次，多目标溅射后不会误删幸存者',()=>{
  const b=field(8);
  b.spawn(.1,.30);b.spawn(.15,.30);b.spawn(.87,.12);
  const far=b.enemies[2];
  advance(b,1);
  assert.deepEqual(b.enemies,[far]);
  assert.equal(b.mines.length,4);
  assert.equal(b.assists,2);
  b.spawn(.1,.3);
  advance(b,2);
  assert.equal(b.mines.length,4);
  assert.equal(b.kills,2);
});
test('侧面进场后跟踪目标，炮塔换向需要时间，未对准不开炮',()=>{
  for(const flank of [true,false]) {
    const b=field(7);
    const c=b.crews[0];
    c.left=flank;
    const {x,w}=b.tankPose(c);
    assert.ok(flank?x+w*.5<=0:x-w*.5>=b.aspect);
    b.spawn(flank?.86:.14,.2);
    const e=b.enemies[0];
    e.tank=true;e.hp=80;
    advance(b,100);
    const first=c.yaw;
    assert.equal(c.round,null);
    assert.ok(flank?first>0:first<0);
    e.lane=e.x=flank?.03:.97;
    advance(b,10);
    assert.equal(c.round,null);
    assert.ok(Math.abs(first-c.yaw)<=.351);
    advance(b,27);
    assert.ok(c.round);
    assert.equal(c.round.target,e);
    assert.ok(flank?c.yaw<0:c.yaw>0);
  }
});
test('迫击炮组依次发射三枚，伤害按落点结算，最后一枚落地后才空投',()=>{
  const b=field(5);
  const events=[];
  b.emit=(type,data)=>{if(type==='support'||type==='blast'||type==='loot') events.push([type,b.time,data])};
  b.spawn(.5,.25);
  const enemy=b.enemies[0];
  enemy.speed=0;enemy.hp=30;
  advance(b,175);
  assert.equal(enemy.hp,30);
  assert.deepEqual(events.map(r=>r[0]),['support','support','support']);
  advance(b,18);
  assert.equal(enemy.hp,21);
  b.enemies=[];
  b.spawned=b.m.waves[0];
  advance(b,29);
  assert.equal(b.mode,'play');
  advance(b,21);
  assert.equal(b.mode,'rest');
  const blasts=events.filter(r=>r[0]==='blast');
  assert.deepEqual(blasts.map(r=>r[2].index),[0,1,2]);
  assert.ok(blasts[1][2].x<blasts[0][2].x && blasts[2][2].x>blasts[0][2].x);
  assert.equal(events.at(-1)[0],'loot');
});
test('三波即使始终抽到相同随机数，普通和稀有物资也不重复，跨关避开上一箱',()=>{
  for (const roll of [0,.02,.12,.5,.999]) {
    const b=new Battle(),seen=new Set();
    b.previousCrate=[0,1,2];
    for (let wave=0;wave<3;wave++) {
      b.offer(()=>roll);
      const basic=b.options.filter(id=>id<5 || id>8);
      assert.ok(basic.length>=2);
      for (const id of basic) {
        assert.ok(!seen.has(id));
        assert.ok(!b.previousCrate.includes(id));
        seen.add(id);
      }
      advance(b,170);
      assert.ok(b.choose(basic[0]));
    }
    assert.equal(b.mode,'win');
  }
});
test('加长弹链、速射簧仅提升机枪，贯穿弹只命中一名后排，命中率按一发计',()=>{
  const b=field(9);
  b.equip([9,11]);
  assert.deepEqual(b.magazines.map(m=>m.belt),[90,45,45,1,5,1]);
  b.shoot();
  assert.equal(b.cooldown,.1/1.2);
  b.equip([14,0]);
  for(const depth of [.6,.36,.18]) b.spawn(.5,depth);
  b.aim=b.bounds(b.enemies[0],b.aspect);
  b.shoot();
  assert.equal(b.kills,2);
  assert.equal(b.enemies[0].depth,.18);
  assert.equal(b.hits,1);
});
test('抢修溢出转防护，钢盔只减步兵枪伤，望远镜延长瞄准，电台可提前空袭',()=>{
  const b=field(10);
  assert.equal(b.shield,20);
  b.hp=87;
  b.equip([10,3]);
  assert.deepEqual([b.hp,b.shield],[100,47]);
  b.equip([13,16]);
  b.spawn(.5,.4);
  const e=b.enemies[0];
  e.stop=.4;
  b.advance(e,.01);
  assert.equal(e.warning,2.25);
  e.warning=.01;
  b.advance(e,.02);
  assert.equal(b.hp,96);
  e.tank=true;
  e.warning=.01;
  b.advance(e,.02);
  assert.equal(b.hp,78);
  b.equip([15]);
  assert.equal(b.planes,1);
  b.airstrike();
  assert.ok(b.flight);
  assert.equal(b.planes,0);
});
test('高爆装药扩大命中范围，燃烧区持续 3 秒且波间清空',()=>{
  const b=field(12);
  b.equip([12,17]);
  b.next=20;
  b.spawn(.78,.4);
  const e=b.enemies[0];
  e.speed=0;
  e.stop=2;
  b.aim={x:.5,y:b.bounds(e,b.aspect).y};
  b.armed=true;
  b.toss();
  advance(b,60);
  assert.equal(b.kills,1);
  assert.equal(b.fires.length,1);
  b.spawn(.5,.4);
  const late=b.enemies[0];
  late.speed=0;
  late.stop=2;
  late.hp=10;
  advance(b,305);
  assert.equal(late.hp,4);
  assert.equal(b.fires.length,0);
  b.fires.push({});
  b.equip([]);
  assert.deepEqual(b.fires,[]);
  assert.equal(b.grenadeScale,1);
});

test('手榴弹、迫击炮和增援坦克按各自爆心距离击飞，越靠中心飞得越远，圈外无伤',()=>{
  for (const [origin,rx,ry] of [
    [{source:'grenade'},.235,.105], [{source:'grenade'},.235*1.3,.105*1.3],
    [{source:'mortar'},.17,.085], [{crew:5,index:0},.17,.085],
    [{crew:5,index:1},.128,.085], [{crew:5,index:2},.128,.085], [{crew:7},.17,.085]
  ]) {
    const b=field(0);
    for (const u of [0,-.35,.7,-.98,1.01,.05,.1]) b.spawn(.5+u*rx,.32);
    const [center,near,mid,edge,outside,survivor,tank]=b.enemies;
    const y=b.bounds(center,b.aspect).y;
    tank.tank=true;
    survivor.hp=3;
    b.explode({...origin,x:.5,y},2,rx,ry);
    assert.equal(b.kills,5);
    assert.deepEqual(b.enemies,[outside,survivor]);
    assert.equal(outside.hp,2);
    assert.equal(survivor.hp,1);
    assert.ok(!survivor.launch && !outside.launch && !tank.launch);
    const force=[center,near,mid,edge].map(e=>e.launch.force);
    assert.equal(force[0],1);
    assert.ok(force[0]>force[1] && force[1]>force[2] && force[2]>force[3]);
    assert.ok(force[0]>3*force[3] && force[3]>0);
    assert.deepEqual([near,mid,edge].map(e=>e.launch.side),[-1,1,-1]);
  }
});
test('迫击炮三发分别取实际落点，未击退目标不提前起飞',()=>{
  const b=field(5);
  b.time=1;
  const unit=b.crews[0];
  const xs=[.5,.381,.619];
  for(const x of xs) b.spawn(x,.28);
  const targets=b.enemies.slice();
  targets[1].hp=targets[2].hp=11;
  const y=b.bounds(targets[0],b.aspect).y;
  unit.round={shells:xs.map((x,index)=>({crew:5,x,y,index,born:index*.25,life:1}))};
  for (const [i,e] of targets.entries()) {
    assert.ok(!e.launch);
    b.mortar(unit);
    assert.equal(e.launch.force,1);
    assert.equal(b.assists,i+1);
    b.time+=.25;
  }
  assert.equal(unit.round,null);
});
