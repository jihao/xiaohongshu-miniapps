const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const scripts=['race','tricks','fleet','island','mesh','coast','effects'];
const {Island,Coast,Fleet,RideEffects}=require('node:vm').runInNewContext(scripts
  .map(name=>fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8')).join('\n')+
  '\n;({Island,Coast,Fleet,RideEffects})');
const cam={eye:[0,4,-6],right:[1,0,0],up:[0,.8,.6],forward:[0,-.6,.8],fx:3,fy:1.3};
const rig={at:(x,y,z)=>[x,y,z],x:[1,0,0],y:[0,1,0],back:[0,0,-1]};
function frame(fx,r,t,low=false){
  const n=fx.update(r,t,cam,rig,low),stride=RideEffects.stride;
  assert.ok(n%6===0 && n<=6*(low?172:RideEffects.capacity));
  const types=['dust','flake','spark','wind','fire','drop','leaf','track','clod'];
  const out=Object.fromEntries(types.map(k=>[k,0]));
  const vertices=fx.data.subarray(0,n*stride);
  assert.ok(vertices.every(Number.isFinite));
  for(let i=9;i<vertices.length;i+=stride*6)out[types[vertices[i]]]++;
  return out;
}
test('前后避震随制动及喷射转移负荷，转向带动躯干',()=>{
  const bike=Island.create(),jet=Island.create(false,4);
  Island.brake(bike,true);
  jet.throttle=jet.charge=1;
  for(let i=0;i<30;i++){
    Island.step(bike,.7,1/120);
    Island.step(jet,0,1/120);
  }
  assert.ok(bike.front.travel>bike.rear.travel && bike.sway>0);
  assert.ok(jet.jet>0 && jet.rear.travel>jet.front.travel);
  assert.ok(bike.heave>0 && jet.heave>0);
});
test('海风湾沿积水边界溅水，绕行或飞越时无持续水花',()=>{
  for(const [s,x] of [[10,-.8],[57,.6],[110,1.1],[198,.3]]){
    assert.ok(Coast.wet(s,x) && !Coast.wet(s,3.1));
    for(const [off,air] of [[x,0],[3.1,0],[x,1]]){
      const fx=RideEffects.create();
      const r=Object.assign(Island.create(),{s,x:off,air,v:20,y:Island.height(s)+air});
      frame(fx,r,0);
      const a=frame(fx,r,.05),b=frame(fx,r,.1);
      assert.equal(b.drop>a.drop,!air && off===x);
      if(air || off!==x)assert.equal(b.drop,0);
    }
  }
});
test('雪山、枫林、海湾分别显示飘雪、落叶和高速风线，精简模式减少雪量',()=>{
  const fx=RideEffects.create(),r=Island.create(true,2);
  const a=frame(fx,r,0),b=frame(fx,r,0,true);
  assert.ok(a.flake>b.flake && b.flake>0 && !a.wind);
  r.s=-680;
  assert.ok(frame(fx,r,1).leaf>0);
  r.s=0;r.v=24;
  const c=frame(fx,r,2);
  assert.ok(c.wind>0 && !c.leaf && !c.flake);
});
test('浴缸水向弯外晃出，水量耗尽后停止抛洒',()=>{
  const r=Island.create(false,3),fx=RideEffects.create();
  r.lean=.7;
  for(let i=0;i<50;i++)Fleet.tick(r,1/120);
  assert.ok(r.wave<-.5 && r.water<1);
  frame(fx,r,0);
  assert.ok(frame(fx,r,.05).drop>0);
  r.water=0;
  for(let i=2;i<16;i++)frame(fx,r,i*.05);
  assert.equal(frame(fx,r,.8).drop,0);
});
test('喷射和加速带点火，摔车熄火，重开清空残留粒子',()=>{
  for(let id=0;id<5;id++){
    const r=Island.create(false,id),fx=RideEffects.create();
    assert.equal(frame(fx,r,0).fire,0);
    if(id===4)r.jet=1;else r.boost=1;
    const thrust=frame(fx,r,.04);
    assert.ok(thrust.fire>0 && thrust.spark>0);
    r.fall={time:0};
    assert.equal(frame(fx,r,.06).fire,0);
    assert.equal(frame(fx,Island.create(),0).spark,0);
  }
});
test('滞空后触地爆发，暂停帧不重复抛出，漂移轮迹会消退',()=>{
  const r=Island.create(),fx=RideEffects.create();
  r.v=0;r.air=.1;
  frame(fx,r,0);
  for(let i=1;i<=9;i++)frame(fx,r,i*.1);
  r.air=0;r.impact=.95;
  const land=frame(fx,r,1);
  assert.ok(land.dust+land.flake>30);
  assert.deepEqual(frame(fx,r,1),land);
  r.drift=.9;
  frame(fx,r,1.05);
  r.s+=.48;
  assert.ok(frame(fx,r,1.1).track);
  r.drift=0;
  for(let i=1;i<=9;i++)frame(fx,r,1.1+i*.1);
  assert.equal(frame(fx,r,2.1).track,0);
});
test('双轮迹、强漂移、风雪和喷射同时触发时保持绘制上限和固定缓冲',()=>{
  const r=Island.create(true,4),fx=RideEffects.create(),data=fx.data;
  Object.assign(r,{v:24,drift:1,jet:1,impact:.85});
  for(let i=0;i<160;i++){
    r.s+=.4;r.y=Island.height(r.s);
    const a=frame(fx,r,i/60,i>=80);
    assert.ok(a.fire>0);
    assert.equal(fx.data,data);
  }
});
test('泥浆从接地轮胎甩出，绕开泥潭和飞越时无持续喷溅',()=>{
  for(let vehicle=0;vehicle<5;vehicle++)for(const [x,air] of [[-.8,0],[2.6,0],[-.8,1]]){
    const r=Island.create(false,vehicle,7),fx=RideEffects.create();
    r.s+=12;r.x=x;r.air=air;r.y=Island.height(r.s)+air;r.v=18;
    frame(fx,r,0);
    const spray=frame(fx,r,.1);
    assert.equal(spray.clod>0,x<0 && air===0);
    assert.equal(spray.track,0);
    assert.equal(frame(fx,Island.create(false,vehicle,7),0).clod,0);
  }
});
