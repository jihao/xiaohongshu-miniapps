const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {Island,Tricks,Fleet,makePoster}=vm.runInNewContext(
  ['race','tricks','fleet','island','poster'].map(s=>fs.readFileSync(__dirname+'/../web/'+s+'.js','utf8')).join('\n')+
  ';({Island,Tricks,Fleet,makePoster})');

test('五种载具均可完成两条线路和专属长滑，车速及操纵手感有区别',()=>{
  const times=new Set();
  for(let vehicle=0;vehicle<5;vehicle++)for(const tour of [false,true]) {
    const r=Island.create(tour,vehicle);
    let peak=0;
    while(!r.finished && r.t<150) {
      Island.brake(r,Island.cue(r.s,Math.round(r.v*3.6)/3.6)===2);
      if(r.flight && !r.flight.moves.length)Tricks.perform(r,8);
      Island.step(r,(Island.lineX(r.s+4,Island.bridgeLine(r))-r.x)*1.2,1/120);
      peak=Math.max(peak,r.v);
      assert.ok(Number.isFinite(r.y+r.water+r.wave+r.swivel+r.tank+r.x));
    }
    assert.ok(r.finished && r.landed.includes(8));
    assert.equal(peak,r.peak);
    assert.equal(Tricks.label(8,vehicle),Fleet.list[vehicle].move);
    if(tour)times.add(r.t);
  }
  assert.equal(times.size,5);
});
test('转椅底座不偏航时允许提前落地，转篮未回正会摔车',()=>{
  for(const vehicle of [1,2]){
    const r=Island.create(false,vehicle);
    Tricks.launch(r,.375);
    Tricks.perform(r,8);r.flight.time=.375;
    assert.equal(Tricks.stable(8,.5,r.flight),vehicle===1);
    Tricks.land(r);
    assert.equal(r.points,0);
    assert.equal(r.crashes,vehicle===1?0:1);
  }
});
test('转椅回正、浴缸失水、喷射蓄能及刹车中断',()=>{
  const chair=Island.create(false,1),tub=Island.create(false,3),jet=Island.create(false,4);
  chair.drift=.9;tub.lean=.7;jet.throttle=jet.charge=1;
  for(const r of [chair,tub,jet])Fleet.tick(r,1/120);
  assert.equal(jet.bursts,1);
  assert.ok(jet.jet>0 && !jet.tank && chair.swivel);
  chair.drift=0;jet.braking=true;
  for(let i=0;i<128;i++)for(const r of [chair,tub,jet])Fleet.tick(r,1/120);
  assert.equal(chair.swivel,0);assert.equal(chair.spins,1);
  assert.ok(tub.water<1 && tub.water>0 && jet.tank>0 && !jet.jet);
});
test('回放片段只保留翻车前后，海报用本局画面和成绩',()=>{
  const r=Island.create(false,2),tape=Fleet.recorder();
  let wiped=false;
  while(!r.finished && r.t<35){
    if(r.flight && r.flight.time>r.flight.duration-.45 && !wiped) {
      Tricks.perform(r,0);wiped=true;
    }
    Island.step(r,0,1/120);
    tape.record(r);
  }
  assert.ok(r.finished && !r.fall && tape.clip.some(f=>!!f.fall));
  assert.ok(tape.clip.length>60 && tape.clip.length<=110);
  assert.ok(tape.photo.flight && tape.photo.flight.moves.length);
  const old=tape.clip[0].front.travel;
  r.front.travel=34;
  assert.equal(tape.clip[0].front.travel,old);
  const lines=[],images=[];
  const ctx={fillText(s){lines.push(s);},strokeText(){},drawImage(...args){images.push(args);},
    fillRect(){},save(){},restore(){},translate(){},rotate(){}};
  makePoster({getContext(){return ctx;}},{width:460,height:980},r,'0:18.24');
  assert.equal(images.length,1);
  assert.match(lines.join(' '),/购物车.*离谱指数.*下一趟/);
});
test('无摔车时不播回放，连局不会继承上一局高光',()=>{
  const r=Island.create(false,0),tape=Fleet.recorder();
  while(!r.finished && r.t<40){Island.step(r,0,1/120);tape.record(r);}
  assert.ok(tape.photo && r.finished && !r.crashes);
  assert.equal(tape.clip.length,0);
  assert.equal(Fleet.recorder().photo,null);
});
