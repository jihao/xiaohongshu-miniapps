const test=require('node:test');
const assert=require('node:assert/strict');
const {F}=require('./route.cjs');
const source=require('node:fs').readFileSync(__dirname+'/../web/scene.js','utf8');
const flame=require('node:vm').runInNewContext(source+';flamePower');

test('20 关和第二枚飞船在启动、横移、松杆、回放时都有小火',()=>{
  for(let i=0;i<=20;i++){
    const s=F.create(Math.min(i,19),Number(i===20));
    const idle=flame(s,'flying');
    assert.ok(idle>0 && idle<.15);
    for(const turn of [0,1,-1,0]) {
      F.step(s,turn,0);
      assert.equal(flame(s,'flying'),idle);
      assert.equal(flame(s,'replay'),idle);
      assert.equal(s.fuel,s.m.tank||1);
      assert.equal(s.thrust,0);
    }
    F.step(s,0,1);
    assert.ok(flame(s,'flying')>idle);
    F.step(s,0,0);
    assert.equal(flame(s,'flying'),idle);
  }
});
test('火焰随推力增长，燃料耗尽、回收与失败时熄灭',()=>{
  const s=F.create(0);
  let previous=0;
  for(let i=0;i<=100;i++) {
    s.thrust=i/100;
    const next=flame(s,'flying');
    assert.ok(next>previous);
    if(i>=20) assert.equal(next,s.thrust);
    previous=next;
  }
  assert.equal(flame({...s,fuel:0},'flying'),0);
  for(const result of ['safe','fast','outside']) assert.equal(flame({...s,result},'settling'),0);
});
