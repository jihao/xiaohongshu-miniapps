const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const scripts=['race','tricks','fleet','island','mesh','coast','rider','vehicles','effects','forest','materials','gl'];
const {Mesh,Island,Coast,RideEffects,makeRider,makeVehicle,makeIslandScene,Tricks}=vm.runInNewContext(scripts
  .map(name=>fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8')).join('\n')+
  '\n;({Mesh,Island,Coast,RideEffects,makeRider,makeVehicle,makeIslandScene,Tricks})',{window:{devicePixelRatio:3}});
function run(input) {
  const r=Island.create();
  let peak=0;
  while(!r.finished && r.t<40) {
    Island.step(r,input(r),1/120);
    assert.ok(Number.isFinite(r.y) && Math.abs(r.x)<=Island.edgeLimit && r.air>=0);
    if(r.s>Island.lip && r.s<Island.bank) {
      if(r.bridge) assert.ok(r.x>=1.4 && !r.air);
      else assert.ok(r.air>0);
    }
    peak=Math.max(peak,r.air);
  }
  assert.ok(r.finished && !r.air && r.s===240);
  assert.equal(r.y,Island.height(240));
  return {r,peak};
}
test('纵坡、起跳边缘和桥面连续，路线按水平里程采样',()=>{
  for(let s=Island.start;s<240;s++) {
    const a=Island.point(s,0,0),b=Island.point(s+1,0,0);
    assert.ok(Math.abs(a[1]-b[1])<.67);
    assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[2]-b[2])-1)<1e-6);
  }
});
test('低速滑行走木桥保护，正常骑行直接跨峡谷',()=>{
  for(const dir of [0,-1,1]){
    const {r,peak}=run(()=>dir);
    if(dir) {
      assert.ok(r.distance>7 && r.distance<12 && peak>1);
      assert.equal(r.jumps,1);
      assert.equal(r.bridges,1);
    } else {
      assert.ok(r.distance>28 && r.distance<=80 && peak>4);
      assert.equal(r.jumps,2);
      assert.equal(r.bridges,0);
    }
  }
});
test('五段跳台实测速度与高度。提速、抬高跳台都能延长滞空并增加距离',()=>{
  for(const j of [0,1]) {
    const edges=Island.ramps.map((pair,i)=>({s:Island.start+240*i+pair[j].at,h:pair[j].rise})).sort((a,b)=>a.h-b.h);
    for(const {s} of edges) {
      let last=null;
      for(let v=j?15:8;v<=24;v+=.25) {
        const t=Island.trajectory(s,v);
        if(last)assert.ok(t.duration>=last.duration && t.distance>last.distance);
        if(j)assert.ok(t.distance>28 && t.distance<83);
        else assert.ok(t.distance<54);
        last=t;
      }
    }
    for(let k=1;k<edges.length;k++) {
      const a=Island.trajectory(edges[k-1].s,22),b=Island.trajectory(edges[k].s,22);
      assert.ok(b.duration>a.duration && b.distance>a.distance);
    }
  }
});
test('同一跳台，直行两招能落地，吃加速带后三招也能落地，慢速第三招脱把未收完仍保留两招',()=>{
  function ride(boost,ids) {
    const r=Island.create();
    while(!r.flight && r.t<5)Island.step(r,boost?1.23-r.x:0,1/120);
    const f=r.flight,speed=r.v;
    while(r.flight) {
      if(f.moves.length<ids.length && f.time>=.2+f.moves.length*.27)
        assert.ok(Tricks.perform(r,ids[f.moves.length]));
      Island.step(r,0,1/120);
    }
    assert.ok(Math.abs(f.time-f.duration)<.00001);
    assert.ok(Math.abs(r.distance-f.range)<.00001);
    return {r,f,speed};
  }
  const slow=ride(false,[3,7]),fast=ride(true,[3,7,3]),failed=ride(false,[3,7,3]);
  assert.equal(slow.r.pads,0);
  assert.equal(fast.r.pads,1);
  assert.ok(fast.speed>slow.speed+4 && fast.f.duration>slow.f.duration+.3);
  assert.ok(fast.r.distance>slow.r.distance+15);
  assert.equal(slow.r.points,400);
  assert.equal(fast.r.points,650);
  assert.equal(fast.r.bestChain,3);
  assert.equal(failed.r.crashes,0);
  assert.equal(failed.r.points,400);
  assert.equal(failed.r.bestChain,2);
});
test('沿引导线高速越过峡谷，四招实飞，最后一招按剩余时间排队',()=>{
  const r=Island.create();
  while(r.jumps<2 && r.t<16) {
    Island.step(r,plannedLine(r),1/120);
  }
  const f=r.flight;
  assert.ok(f && f.range>60);
  const ids=[0,3,6,7];
  const pads=r.pads;
  while(r.flight) {
    if(f.moves.length<4 && f.time>=.25+f.moves.length*.4) {
      assert.ok(Tricks.perform(r,ids[f.moves.length]));
    }
    Island.step(r,0,1/120);
  }
  assert.equal(r.pads,pads);
  assert.equal(r.bestChain,4);
  assert.equal(r.points,1150);
  assert.equal(r.combos,1);
  assert.ok(Math.abs(f.duration-f.time)<1e-6);
});
test('向右选择木桥，沿桥面抵达对岸',()=>{
  const {r,peak}=run(r=>r.s>=125 && r.s<145?1:0);
  assert.equal(r.bridge,true);
  assert.equal(r.jumps,1);
  assert.equal(r.bridges,1);
});
function plannedLine(r) {
  Island.brake(r,Island.cue(r.s,Math.round(r.v*3.6)/3.6)===2);
  return (Island.lineX(r.s+4,Island.bridgeLine(r))-r.x)*1.2;
}
test('连续跟随引导线踩中四块加速带，未冲出赛道并完成飞跃',()=>{
  const {r}=run(plannedLine);
  assert.equal(r.exits,0);
  assert.ok(r.drifts>0);
  assert.equal(r.pads,4);
  assert.equal(r.jumps,2);
  assert.ok(r.t<run(()=>0).r.t);
});
test('十一关车库镜头从左到右摆动时，路边模型不遮挡骑手和载具',()=>{
  const {cross,sub}=Mesh;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  // Two-sided segment/triangle test. Ignore geometry behind the subject or near plane.
  function blocked(eye,ray,[a,e,f]){
    const h=cross(ray,f),det=dot(e,h);
    if(Math.abs(det)<1e-8)return false;
    const delta=sub(eye,a),u=dot(delta,h)/det;
    if(u<0 || u>1)return false;
    const q=cross(delta,e),v=dot(ray,q)/det;
    if(v<0 || u+v>1)return false;
    const t=dot(f,q)/det;
    return t>.035 && t<1;
  }
  let eye;
  const gl=new Proxy({
    getProgramParameter:()=>true,getUniformLocation:(_,name)=>name,
    uniform3fv(name,value){if(name==='eye')eye=value;}
  },{get:(o,k)=>o[k] || (()=>{})});
  const scene=makeIslandScene({clientWidth:390,clientHeight:844,addEventListener(){},getContext:()=>gl},()=>{});
  for(const solo of [5,6,8,4,9,10,7,11,0,12,undefined]){
    const r=Island.create(solo===undefined,1,solo);
    r.showcase=true;
    const section=Coast.section(r.start-8,r.start+24,r.finish);
    const triangles=[],center=Island.point(r.start,0,1);
    for(const mesh of [section.ground,section.detail]){
      for(let i=0;i<mesh.length;i+=18){
        const a=mesh.subarray(i,i+3),b=mesh.subarray(i+6,i+9),c=mesh.subarray(i+12,i+15);
        if(center.some((x,k)=>Math.min(a[k],b[k],c[k])>x+6 || Math.max(a[k],b[k],c[k])<x-6))continue;
        triangles.push([a,sub(b,a),sub(c,a)]);
      }
    }
    for(let j=0;j<=16;j++){
      scene.draw(r,(Math.PI*(.5+j/16))/.71,true);
      for(const h of [.2,1,1.9])for(const x of [-.62,0,.62])for(const z of [-.9,0,.9]){
        const ray=sub(Island.point(r.start+z,x,h),eye);
        assert.ok(!triangles.some(t=>blocked(eye,ray,t)),[solo,j,x,h,z].join('/'));
      }
    }
  }
});
test('五种载具的展示模型均在原预算内，跟车时骑手和载具合计至少省三成面数',()=>{
  function count(far) {
    const rider=makeRider(far);
    const bike=rider.wheel.length*2+rider.bar.length+rider.swing.length+rider.bicycle.length;
    const twice=['glove','upper','lower','thigh','shin','shoe'];
    const person=rider.head.length+rider.body.length+rider.shadow.length+
      twice.reduce((v,key)=>v+2*rider[key].length,0);
    return [bike,...[1,2,3,4].map(id=>{
      const {base,part}=makeVehicle(id,far);
      return base.length+part.length;
    })].map(n=>(n+person)/18);
  }
  const near=count(false),far=count(true);
  [6366,5876,6598,6928,6530].forEach((budget,id)=>{
    assert.ok(near[id]<=budget && far[id]<near[id]*.7);
  });
});
test('全线几何数据有效，默认画质每帧低于三万面和四十次提交',()=>{
  const world=Coast.create(), rider=makeRider(true);
  const blocks=world.blocks.map(b=>Coast.section(b.start,b.end));
  const rides=[1,2,3,4].map(id=>Object.values(makeVehicle(id,true)));
  const extra=Math.max(0,...rides.map(parts=>parts.reduce((n,p)=>n+p.length,0)-
    (rider.wheel.length*2+rider.bar.length+rider.swing.length+rider.bicycle.length)))/18;
  const arrays=[...rides.flat(),world.water,world.skyline,world.mist,...Object.values(rider),...blocks.flatMap(b=>[b.ground,b.detail])];
  for(const a of arrays)assert.ok(a.every(Number.isFinite) && a.length%18===0);
  const double=['wheel','glove','upper','lower','thigh','shin','shoe'];
  const fixed=1+extra+Coast.guideData().length/18+Object.keys(rider).reduce((n,k)=>n+rider[k].length*(double.includes(k)?2:1),0)/18;
  const ranges=[[Island.start,240],...[Island.bay,Island.snow,...Island.trails.map(t=>t.base)].map(s=>[s,s+960])];
  const pools=[...Island.pools,...Island.bayPools,...Island.docks,...Island.mud];
  for(const [first,last] of ranges)for(let s=first;s<=last;s++){
    let calls=2+Object.keys(rider).length+double.length+1,faces=fixed+2*RideEffects.capacity;
    if(s>=-175 && s<=240 || s>=Island.bay+545 && s<=Island.bay+960){faces+=(world.skyline.length+world.water.length)/18;calls+=2;}
    const stage=Island.stage(s);
    if(stage===0 || !Island.ridge(s) && s<10 || stage>=5 && stage!==7 && stage!==11){
      faces+=world.mist.length/18;calls++;
    }
    // Allow a full-size mirror batch at every reflective stretch, plus blur.
    calls++;faces++;
    if(stage===11 || [s,s-1.2].some(t=>Island.icy(Island.local(t)) && stage===12 ||
      pools.some(p=>t>=p[0] && t<p[1]))){
      calls++;faces+=3600;
    }
    for(const b of blocks){
      if(b.end<s-10 || b.start>s+165)continue;
      calls++; faces+=b.ground.length/18;
      if(b.start<s+100){calls++;faces+=b.detail.length/18;}
    }
    assert.ok(calls<=40 && faces<=30000,[s,calls,faces].join("/"));
  }
});
test('WebGL 不可用时返回兼容模式信号',()=>{
  assert.equal(makeIslandScene({getContext:()=>null},()=>{}),null);
});
test('八方向及左右长滑覆盖十招，轻点与小幅抖动忽略',()=>{
  const deltas=[[0,-80],[0,80],[-80,-3],[-60,-60],[80,3],[60,-60],[-60,60],[60,60],[-150,0],[150,0]];
  for(const w of [320,390,460]) {
    deltas.forEach(([x,y],id)=>assert.equal(Tricks.swipe(x,y,w),id));
    assert.equal(Tricks.swipe(15,-10,w),null);
  }
});
test('按建议速度制动，长线十跳平稳着陆或逐招完成，落地后才得分',()=>{
  for(const manual of [false,true]) {
    const r=Island.create(true);
    while(!r.finished && r.t<140) {
      const old=r.points;
      const bend=Island.corner(r);
      Island.brake(r,bend && r.v>bend.speed);
      Island.step(r,0,1/120);
      if(r.flight) {
        assert.equal(r.points,old);
        assert.ok(r.flight.duration>1.3 && r.flight.duration<3.4);
        if(manual && !r.flight.moves.length && r.flight.time>.3)assert.ok(Tricks.perform(r,r.jumps-1));
      }
    }
    assert.ok(r.finished);
    assert.equal(r.jumps,10);
    assert.equal(r.crashes,0);
    assert.equal(r.landed.length,manual?10:0);
    assert.equal(Tricks.land(r),'');
    assert.equal(r.points,manual?2750:0);
  }
});
test('单跳可连两个自选动作，第二招排队或延迟出手均按实际时间结算',()=>{
  for(const delay of [.25,1.2]){
    const r=Island.create();
    assert.equal(Tricks.perform(r,0),false);
    Tricks.launch(r,2);
    r.flight.time=.1;
    assert.ok(Tricks.perform(r,0));
    r.flight.time=delay;
    assert.ok(Tricks.perform(r,3));
    assert.equal(r.flight.moves[1].start,Math.max(delay,1));
    assert.ok(Tricks.available(r.flight)>0 && Tricks.available(r.flight)<.55);
    r.flight.time=2;
    Tricks.land(r);
    assert.equal(r.points,550);
    assert.equal(r.combos,1);
    assert.equal(r.crashes,0);
  }
});
test('十招在起势、半程、接近完成和完整着陆时按姿态判定，只有完整动作计分',()=>{
  for(const m of Tricks.list)for(const p of [.05,.5,.95,1-1/120/m.seconds,1]){
    const r=Island.create();
    Tricks.launch(r,2);
    r.flight.time=2-m.seconds;
    Tricks.perform(r,m.id);
    r.flight.time=2-(1-p)*m.seconds;
    Tricks.land(r);
    const crash=p===.5 && ![3,5,7].includes(m.id);
    assert.equal(r.crashes,crash?1:0,m.name+' '+p);
    assert.equal(r.points,p<1?0:m.points);
    if(crash) {
      const expected=Tricks.pose(m.id,p);
      for(const key of Object.keys(expected))assert.ok(Math.abs(expected[key]-r.fall.impact[key])<1e-10);
      for(const time of [0,.2,.5,1.05])assert.ok(Object.values(Tricks.tumble({impact:r.fall.impact,time})).every(Number.isFinite));
    }
  }
});
test('晚出第二招摔车，保留之前得分，减速倒地后自动恢复',()=>{
  let speed=0,recovered=false;
  const {r}=run(r=>{
    if(r.flight && r.flight.moves.length===0)Tricks.perform(r,1);
    if(r.flight && r.jumps===2 && r.flight.duration-r.flight.time<.54 && r.flight.moves.length===1) {
      speed=r.v;
      Tricks.perform(r,0);
    }
    if(r.fall) {
      assert.ok(r.v<speed*.3 && !r.air);
      assert.equal(r.points,300);
      assert.equal(r.lastScore,0);
      assert.equal(Tricks.perform(r,3),false);
    } else if(r.crashes && r.v>=8)recovered=true;
    return 0;
  });
  assert.ok(recovered);
  assert.equal(r.crashes,1);
  assert.equal(r.combos,0);
  assert.equal(r.points,300);
  assert.equal(r.landed.length,1);
  assert.ok(r.t>run(()=>0).r.t+1);
});
test('十招的动画轨迹互异，两端均能回到正常骑行姿势',()=>{
  const paths=new Set();
  for(const m of Tricks.list) {
    const poses=[0,.25,.5,.75,1].map(t=>Tricks.pose(m.id,t));
    for(const p of [poses[0],poses[4]]) {
      for(const a of Object.values(p))assert.ok(Math.abs(Math.sin(a/2))<1e-6);
    }
    paths.add(JSON.stringify(poses));
  }
  assert.equal(paths.size,10);
  assert.ok(Tricks.pose(0,.25).pitch<0 && Tricks.pose(1,.25).pitch>0);
  assert.equal(Tricks.pose(3,.5).hands,1);
});
test('短线不操作会错过两处起跳加速带，沿线骑行可以飞得更远',()=>{
  const idle=run(()=>0).r;
  const fast=run(plannedLine).r;
  assert.equal(idle.jumps,2);
  assert.equal(fast.jumps,2);
  assert.ok(fast.distance-idle.distance>30);
  assert.ok(fast.longest-idle.longest>.75);
  assert.ok(fast.t<idle.t-1.5);
});
test('五个峡谷在木桥分流的速度边界都能安全通过',()=>{
  for(let i=0;i<5;i++)for(const fast of [true,false]) {
    const r=Island.create(true);
    r.s=Island.start+i*240+Island.fork-.01;
    r.y=Island.height(r.s);
    r.next=Island.allItems.findIndex(item=>item.s>r.s);
    r.v=Island.minKmh/3.6+(fast ? .12 : -.12);
    r.x=-3.18;
    while(Island.local(r.s)<Island.bank && r.t<6) {
      Island.step(r,-1,1/120);
      if(Island.local(r.s)>Island.lip && Island.local(r.s)<Island.bank)
        assert.ok(fast?r.air>0:r.bridge && r.x>=1.4);
    }
    assert.equal(r.jumps,fast?1:0);
    assert.equal(r.bridges,fast?0:1);
  }
});
test('脱把、超人、脱踏任意进度着陆不摔，收回四肢而不减速，保留先前完整连招',()=>{
  for(const id of [3,5,7])for(const progress of [.01,.3,.5,.8,.99]) {
    const r=Island.create();
    r.v=22;
    Tricks.launch(r,3);
    Tricks.perform(r,0);
    Tricks.perform(r,1);
    r.flight.time=3-progress*Tricks.list[id].seconds;
    Tricks.perform(r,id);
    r.flight.time=3;
    Tricks.land(r);
    assert.equal(r.crashes,0);
    assert.equal(r.v,22);
    assert.equal(r.points,700);
    assert.equal(r.landed.length,2);
    assert.equal(r.combos,1);
    assert.equal(r.bestChain,2);
    assert.equal(r.fall,null);
    assert.ok(r.settle);
    Tricks.settle(r,.19);
    assert.equal(r.settle,null);
  }
});
test('转把只在前轮已回正时允许提前落地，未转完不计分',()=>{
  for(const progress of [.06,.25,.5,.7,.94]){
    const r=Island.create();
    Tricks.launch(r,1);
    r.flight.time=1-.75*progress;
    Tricks.perform(r,8);
    r.flight.time=1;
    Tricks.land(r);
    assert.equal(r.crashes,progress===.06 || progress===.94?0:1);
    assert.equal(r.points,0);
  }
});
test('相对坡面的角度决定着陆等级、保速与摔车',()=>{
  for(const [degrees,grade,v] of [[0,0,21.2],[-14,1,20],[20,2,17.6],[-35,3,13.6],[45,4,4.6]]) {
    const r=Island.create(),surface=-.45;
    r.pitch=surface+degrees*Math.PI/180;
    r.v=20;
    Tricks.launch(r,2);
    Tricks.perform(r,0);
    r.flight.time=2;
    Tricks.land(r,surface);
    assert.equal(r.landing.grade,grade);
    assert.ok(Math.abs(r.v-v)<1e-6);
    assert.equal(r.perfects,grade===0?1:0);
  }
});
test('十个坡沿按实测车速和压车时机预测落点，最远一跳仍在终点前',()=>{
  Island.ramps.forEach((pair,i)=>pair.forEach(({at})=>{
    const edge=Island.start+i*240+at;
    for(let speed=at===24?8:16;speed<=24;speed+=.5) {
      let prev=0;
      for(const power of [0,.5,1]) {
        const path=Island.trajectory(edge,speed,power);
        assert.ok(path.distance>prev && at+path.distance<(at===24?100:240));
        assert.ok(Math.abs(path.angle-path.pitch)<=.151);
        prev=path.distance;
      }
    }
    const r=Island.create(true);
    r.s=edge-1.4;
    r.next=Island.allItems.findIndex(it=>it.s>r.s);
    r.v=22;
    r.holding=true;r.charge=1;
    Island.pump(r);
    for(let j=0;j<20 && !r.flight;j++)Island.step(r,0,1/120);
    assert.equal(r.launchGrade,'完美起跳');
    const range=r.flight.range;
    while(r.flight && r.t<6)Island.step(r,0,1/120);
    assert.ok(Math.abs(r.s-edge-range)<1e-6);
    assert.equal(r.perfects,1);
  }));
});
test('前后轮读取不同坡高，触地两端避震受力不同并回弹',()=>{
  const track=Island.wheels(144);
  assert.ok(track.front>track.rear && track.angle>0);
  const r=Island.create();
  while(!r.landing && r.t<8)Island.step(r,0,1/120);
  assert.ok(r.landing && r.impact>0 && r.dust>0);
  assert.notEqual(r.front.velocity,r.rear.velocity);
  for(let i=0;i<8;i++)Island.step(r,0,1/120);
  const peak=r.front.travel+r.rear.travel;
  assert.ok(peak>.05 && peak<=.28);
  for(let i=0;i<65;i++)Island.step(r,0,1/120);
  assert.ok(r.front.travel+r.rear.travel<peak);
});
function hairpin(v,mode,base=0) {
  const r=Island.create(base!==0);
  r.s=base+110.1;
  r.v=v;
  r.y=Island.height(r.s);
  r.next=Island.allItems.findIndex(item=>item.s>r.s);
  const bend=Island.corner(r);
  assert.ok(bend && bend.apex>r.s && bend.speed<24);
  let peak=0;
  while(r.s<base+130 && r.t<5 && !r.fall) {
    const u=r.s-base;
    const drift=mode==='drift' && u>112 && u<123;
    Island.brake(r,drift || (mode==='brake' && u<119) || (mode==='late' && u>121));
    Island.step(r,drift?bend.dir*.66:0,1/120);
    peak=Math.max(peak,bend.dir*r.drift);
  }
  return {r,peak};
}
test('同一急弯低速通过，高速直冲或刹车过晚冲出，提前制动或顺弯漂移可通过',()=>{
  for(const base of [0,-240]) {
    const slow=hairpin(16,'straight',base),fast=hairpin(24,'straight',base);
    const late=hairpin(24,'late',base),brake=hairpin(24,'brake',base),slide=hairpin(24,'drift',base);
    for(const pass of [slow,brake,slide]) {
      assert.equal(pass.r.crashes,0);
      assert.ok(pass.r.s>=base+130);
    }
    for(const fail of [fast,late]) {
      assert.equal(fail.r.exits,1);
      assert.ok(fail.r.fall.offRoad);
      assert.equal(Math.sign(fail.r.x),base===0?1:-1);
    }
    assert.ok(slide.peak>.9 && slide.r.t<brake.r.t);
    assert.equal(slide.r.drifts,1);
    assert.equal(brake.r.drifts,0);
  }
});
test('冲出弯外只摔一次，保留特技得分，自动扶正后仍能走桥或跳台并完赛',()=>{
  const {r}=hairpin(24,'straight');
  r.points=350;
  assert.equal(r.crashes,1);
  assert.equal(r.braking,false);
  assert.equal(Island.corner(r),null);
  while(r.fall && r.t<5)Island.step(r,1,1/120);
  assert.equal(r.fall,null);
  assert.equal(r.x,0);
  assert.equal(r.v,8);
  while(!r.finished && r.t<25)Island.step(r,0,1/120);
  assert.ok(r.finished);
  assert.equal(r.crashes,1);
  assert.equal(r.jumps+r.bridges,1);
  assert.equal(r.points,350);
});
test('低速过桥和高速过分岔后持续制动均安全，桥面不触发漂移',()=>{
  for(const speed of [12,18])for(let i=0;i<5;i++){
    const r=Island.create(true);
    r.s=Island.start+240*i+Island.fork-.01;
    r.v=speed;
    r.next=Island.allItems.findIndex(it=>it.s>r.s);
    while(Island.local(r.s)<Island.bank && r.t<8) {
      Island.brake(r,true);
      Island.step(r,0,1/120);
      if(Island.local(r.s)>Island.lip && Island.local(r.s)<Island.bank)
        assert.ok(speed===12?r.bridge:r.air>0);
    }
    assert.equal(r.drifts,0);
    assert.equal(r.crashes,0);
    assert.ok(Island.local(r.s)>=Island.bank);
  }
});
test('五段赛道只保留加速带，经过原石头位置不再失速或振动',()=>{
  assert.equal(Island.allItems.length,20);
  for(let base=Island.start;base<=0;base+=240) {
    for(const [s,x] of [[89,.3],[110,-.85],[204,.35]]) {
      const r=Island.create(true);
      r.s=base+s-.01;
      r.x=x*(Island.stage(r.s)%2?-1:1);
      r.v=17;
      r.next=Island.allItems.findIndex(it=>it.s>r.s);
      Island.step(r,0,1/120);
      assert.ok(r.v>16.9 && !r.kick && !r.fall);
    }
  }
});
test('路面标记随速度改变，越快越早变红，充分减速后恢复绿色',()=>{
  assert.equal(Island.cue(109,15),0);
  assert.equal(Island.cue(70,67/3.6),0);
  assert.equal(Island.cue(109,18),1);
  assert.equal(Island.cue(109,23),2);
  const redStart=v=>Array.from({length:21},(_,j)=>102+j).find(s=>Island.cue(s,v)===2);
  assert.ok(redStart(23)<redStart(18));
  const data=Coast.guideData();
  const colors=new Set();
  for(const v of [15,18,23]) {
    const n=Coast.guide(data,108,v,false);
    assert.ok(n>0 && n*6<=data.length);
    colors.add(data.slice(6*18+3,6*18+6).join(','));
  }
  assert.equal(colors.size,3);
});
test('五段路线经过加速带，木桥分支居中，跳台路线不悬空',()=>{
  const data=Coast.guideData();
  for(const item of Island.allItems)assert.ok(Math.abs(Island.lineX(item.s,false)-item.x)<.001);
  for(let base=Island.start;base<=0;base+=240) {
    const r=Island.create(true);
    r.s=base+140;
    assert.equal(Island.bridgeLine(r),false);
    r.x=2;
    assert.equal(Island.bridgeLine(r),true);
    for(let s=base+145;s<base+173;s++)assert.equal(Island.lineX(s,true),2.48);
    r.s=base+174; r.bridge=true;
    assert.ok(Island.lineX(r.s,Island.bridgeLine(r))>2.2);
    assert.ok(Coast.guide(data,base+146,20,true)>Coast.guide(data,base+146,20,false));
    for(let s=base;s<base+240;s+=2){
      const count=Coast.guide(data,s,21,false);
      assert.ok(count*6<=data.length && count%3===0 && data.every(Number.isFinite));
      assert.ok(Math.abs(Island.lineX(s,false))<2);
    }
  }
});
test('按界面的刹车提醒骑完长线，十跳全过且无摔车',()=>{
  const r=Island.create(true);
  while(!r.finished && r.t<100)Island.step(r,plannedLine(r),1/120);
  assert.ok(r.finished);
  assert.equal(r.jumps,10);
  assert.equal(r.crashes,0);
});
test('十一个关卡各用五辆车按赛道提示跑完，终点和跳台互相独立',()=>{
  for(const solo of [5,6,8,4,9,10,7,11,0,12,undefined])for(let vehicle=0;vehicle<5;vehicle++){
    const final=solo===undefined;
    const r=Island.create(final,vehicle,solo);
    assert.equal(Island.stage(r.start),final?0:solo);
    assert.equal(r.finish-r.start,final?1200:960);
    assert.equal(r.boosts.length,final?20:16);
    while(!r.finished && r.t<100) {
      Island.brake(r,Island.cue(r.s,Math.round(r.v*3.6)/3.6,vehicle)===2);
      Island.step(r,(Island.lineX(r.s+4,Island.bridgeLine(r))-r.x)*1.2,1/120);
    }
    assert.ok(r.finished && !r.crashes && !r.flight && !r.air,solo+' / '+vehicle);
    assert.equal(r.s,r.finish);
    assert.equal(r.jumps+r.bridges,final?10:solo>=5?Island.trails[solo-5].ramps.length:8);
    if(solo>=5)assert.equal(r.bridges,0);
    if(solo===7)assert.ok(r.mudDistance<=85);
    if(solo===11)assert.ok(r.t<=48);
    if(solo===10)assert.ok(r.pads>=9);
    if(solo===5)assert.ok(r.pads>=6);
  }
});
test('独立赛道完美起跳仍在终点前落地，导航在终点截止',()=>{
  for(const t of Island.trails) {
    for(const a of t.ramps){
      const flight=Island.trajectory(t.base+a.at,24,1);
      assert.ok(flight.distance+a.at<960);
    }
    for(const p of t.items)assert.ok(Math.abs(Island.lineX(p.s,false)-p.x)<1e-8);
    const data=Coast.guideData();
    assert.ok(Coast.guide(data,t.base,21,false,t.base+960)>0);
    assert.equal(Coast.guide(data,t.base+960,21,false,t.base+960),0);
  }
});
function surfaceRun(s,x,solo,speed=20) {
  const r=Island.create(false,0,solo);
  Object.assign(r,{s,x,v:speed,y:Island.height(s),next:r.boosts.findIndex(p=>p.s>s)});
  if(r.next<0)r.next=r.boosts.length;
  return r;
}
test('积水阻力随速度增加，同一里程绕行和腾空不受影响',()=>{
  function loss(speed){
    const a=surfaceRun(Island.bay+10,-.8,4,speed),b=surfaceRun(Island.bay+10,2,4,speed);
    Island.step(a,0,1/120);Island.step(b,0,1/120);
    assert.ok(a.ground===Island.surfaces.wet && b.ground===Island.surfaces.dirt);
    return b.v-a.v;
  }
  assert.ok(loss(20)>loss(12)*2 && loss(12)>0);
  const air=surfaceRun(Island.bay+10,-.8,4);
  air.air=2;
  Island.step(air,.3,1/120);
  assert.equal(air.v,20);
  assert.equal(air.ground,null);
});
test('同样刹车雪地比柏油损失的速度少，低速斜拉更易漂移且回正更慢',()=>{
  function stopping(s,solo){
    const r=surfaceRun(s,0,solo);
    Island.brake(r,true);
    Island.step(r,0,1/120);
    return r.v;
  }
  assert.ok(stopping(Island.snow+60,0)>stopping(490,5));
  const snow=surfaceRun(Island.snow+74,0,0,11),dirt=surfaceRun(-240+74,0,3,11);
  for(const r of [snow,dirt]) {
    Island.brake(r,true,.23);
    for(let n=0;n<12;n++)Island.step(r,.6,1/120);
  }
  assert.ok(snow.drift>.7 && !dirt.drift);
  for(const r of [snow,dirt]){
    r.drift=.9;
    Island.brake(r,false);
    for(let n=0;n<10;n++)Island.step(r,0,1/120);
  }
  assert.ok(snow.drift>dirt.drift);
  assert.ok(Island.corner(snow).speed<Island.corner(dirt).speed);
});
test('下班停车场第一弯可以主动漂移，驶出后松刹不会重复计数',()=>{
  for(let v=0;v<5;v++){
    const r=Island.create(false,v,6);
    while(r.s<r.start+47 && r.t<10){
      const slide=r.s>=r.start+28 && r.s<r.start+34;
      Island.brake(r,slide,.58);
      Island.step(r,slide?-.65:0,1/120);
    }
    assert.equal(r.drifts,1);
    assert.equal(r.crashes,0);
  }
});
test('泥潭和干燥山土分别影响车速和沾泥距离，腾空不会累加',()=>{
  const a=surfaceRun(Island.trails[2].base+13,-1,7),b=surfaceRun(Island.trails[2].base+13,2.4,7);
  for(const r of [a,b])for(let n=0;n<20;n++)Island.step(r,0,1/120);
  assert.ok(a.v<b.v-.8 && a.mudDistance>2 && !b.mudDistance);
  const distance=a.mudDistance;
  a.air=1;
  Island.step(a,0,1/120);
  assert.equal(a.mudDistance,distance);
});
test('极光冰原冰带比雪地更滑，码头积水和干地可分开走',()=>{
  const base=Island.trails[7].base,ice=Island.contact(base+25,0),snow=Island.contact(base+38,0);
  assert.ok(ice.grip<snow.grip && ice.turn<snow.turn && ice.brake<snow.brake);
  for(const [a,b,x] of Island.docks){
    const s=(a+b)/2;
    assert.equal(Island.contact(s,x),Island.surfaces.wet);
    assert.equal(Island.contact(s,-Math.sign(x)*2.2),Island.surfaces.deck);
  }
});
test('极光冰原每跳做一次前空翻，1800 分可达成且全程无摔车',()=>{
  for(let v=0;v<5;v++){
    const r=Island.create(false,v,12);
    while(!r.finished && r.t<100) {
      if(r.flight && r.flight.time>.1 && !r.flight.moves.length)Tricks.perform(r,0);
      Island.step(r,plannedLine(r),1/120);
    }
    assert.ok(r.finished && !r.crashes && r.points>=1800);
  }
});
test('公里版逐米检查路面，分段衔接、坐标和导航无断点',()=>{
  for(const solo of [5,6,8,4,9,10,7,11,0,12]){
    const r=Island.create(false,0,solo);
    for(let s=r.start;s<r.finish;s++) {
      const a=Island.point(s,0,0),b=Island.point(s+1,0,0);
      assert.equal(Island.stage(s),solo);
      assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[2]-b[2])-1)<1e-6);
      assert.ok(Math.abs(b[1]-a[1])<.8 && Math.abs(Island.yaw(s+1)-Island.yaw(s))<.11);
      assert.ok(Math.abs(Island.lineX(s,false))<2.7);
    }
  }
});
test('云巅巡回五辆车都可连击三次拿到目标星',()=>{
  for(let v=0;v<5;v++){
    const r=Island.create(true,v);
    while(!r.finished && r.t<110) {
      if(r.flight && r.flight.time>.1 && !r.flight.moves.length){
        Tricks.perform(r,3);
        Tricks.perform(r,7);
      }
      Island.brake(r,Island.cue(r.s,Math.round(r.v*3.6)/3.6,v)===2);
      Island.step(r,(Island.lineX(r.s+4,Island.bridgeLine(r))-r.x)*1.2,1/120);
    }
    assert.ok(r.finished && !r.crashes && r.combos>=3);
  }
});
