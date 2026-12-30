const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=['race','tricks','fleet','island','mesh','coast','rider','vehicles','effects','forest','materials','gl']
  .map(name=>fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8')).join('\n');
function setup(images={}){
  return vm.runInNewContext(source+';({Island,Coast,makeIslandScene,Forest,Fleet})',{
    window:{devicePixelRatio:2},document:{getElementById:id=>images[id]}
  });
}

test('泥潭山路保留六种原材质，全部泥潭的可见边沿与物理采样重合',()=>{
  const {Island,Coast}=setup();
  const materials=new Set(),rim=new Set();
  const key=p=>Array.from(p,Math.fround).join(',');
  for(const b of Coast.create().blocks){
    if(Island.stage(b.start)!==7)continue;
    const {ground,detail}=Coast.section(b.start,b.end);
    for(const mesh of [ground,detail])for(let i=0;i<mesh.length;i+=6){
      const id=Math.floor(-mesh[i+5]);
      if(id<1)continue;
      materials.add(id);
      if(id===3)rim.add(key(mesh.subarray(i,i+3)));
    }
  }
  assert.deepEqual([...materials].sort(),[1,2,3,4,5,6]);
  for(const pool of Island.mud)for(let s=pool[0];s<=pool[1];s++){
    for(const x of Island.shore(pool,s))assert.ok(rim.has(key(Island.point(s,x,.033))),String(s));
  }
});

test('十一关的路面按赛段铺设，积水边缘和物理边界一致',()=>{
  const {Island,Coast}=setup();
  const road=[9,23,24,25,16,7,8,1,15,17,26,18,9];
  const rim=new Set(),key=p=>Array.from(p,Math.fround).join(',');
  for(const solo of [5,6,8,4,9,10,7,11,0,12,undefined]){
    const r=Island.create(solo===undefined,0,solo);
    for(let s=r.start;s<r.finish;s+=Island.length){
      const ids=new Set();
      for(let t=s;t<s+Island.length;t+=32){
        const {ground}=Coast.section(t,Math.min(t+32,s+Island.length));
        for(let j=0;j<ground.length;j+=6){
          const id=Math.floor(-ground[j+5]);
          ids.add(id);
          if(id===19)rim.add(key(ground.subarray(j,j+3)));
        }
      }
      assert.ok(ids.has(road[Island.stage(s)]),String(s));
      if(solo===12)assert.ok(ids.has(10) && ids.has(21));
      if(Island.stage(s)<5)assert.ok(ids.has(11));
      if(solo!==7)assert.ok(!ids.has(3));
    }
  }
  for(const p of [...Island.pools,...Island.bayPools,...Island.docks])
    for(let s=p[0];s<=p[1];s++)for(const x of Island.shore(p,s))
      assert.ok(rim.has(key(Island.point(s,x,.033))),String(s));
});

test('赛道切换复用贴图，延迟解码后补传，WebGL 上下文恢复后重建',()=>{
  const images={riderPaint:{complete:false,naturalWidth:1024},trailGround:{complete:true,naturalWidth:1024},trailPlants:{complete:false,naturalWidth:512},
    routeGround:{complete:true,naturalWidth:1024},routeTrees:{complete:false,naturalWidth:512}};
  const {Island,makeIslandScene}=setup(images);
  const events={},uploads=[],states=[];
  const gl=new Proxy({
    TEXTURE0:33984,getProgramParameter:()=>true,getUniformLocation:(_,n)=>n,
    texImage2D(...args){if(args.length===6)uploads.push(args[5]);},
    texSubImage2D(...args){if(args.length===7)uploads.push(args[6]);},
    uniform2f(name,x,y){if(name==='routeLoaded')states.push([x,y]);}
  },{get:(o,k)=>o[k] || (()=>{})});
  const scene=makeIslandScene({getContext:()=>gl,clientWidth:390,clientHeight:844,
    addEventListener(k,fn){events[k]=fn;}},()=>{});
  const draw=solo=>scene.draw(Island.create(false,0,solo),0,false);
  draw(5);
  assert.equal(uploads.length,2);
  draw(7);
  assert.deepEqual(states,[[0,0],[1,0]]);
  images.riderPaint.complete=images.routeTrees.complete=images.trailPlants.complete=true;
  draw(7);draw(5);draw(7);
  assert.deepEqual(uploads,[images.trailGround,images.routeGround,images.trailPlants,images.routeTrees,images.riderPaint]);
  events.webglcontextlost({preventDefault(){}});
  events.webglcontextrestored();
  draw(7);
  assert.deepEqual(states.slice(-4),[[0,0],[0,0],[1,0],[1,1]]);
  assert.equal(uploads.length,10);
  assert.equal(uploads.at(-1),images.riderPaint);
});

// Reassemble the same partial row uploads that the renderer sends to WebGL.
function drive(Forest,r){
  const tracks=Forest.tracks(),pixels=new Uint8Array(256*256*4);
  function move(s,x=0){
    r.s=r.start+s;r.x=x;r.t+=.025;
    tracks.update(r,(row,n,data)=>{
      assert.equal(data.length,n*1024);
      pixels.set(data,row*1024);
    });
  }
  function grooves(s){
    const begin=(Math.floor(s*16)&255)*1024,centres=[];
    let prev=false;
    for(let x=0;x<256;x++){
      const inside=pixels[begin+4*x+2]>110;
      if(inside && !prev)centres.push(x);
      if(!inside && prev)centres[centres.length-1]=(centres[centres.length-1]+x)/64-4;
      prev=inside;
    }
    return centres;
  }
  return {move,grooves,pixels};
}
test('山地车单辙、办公椅五脚、三种四轮车各按轮距压痕，未驶过的路面干净',()=>{
  const {Island,Forest,Fleet}=setup();
  for(let id=0;id<5;id++){
    const r=Island.create(false,id,7);
    const {move,grooves,pixels}=drive(Forest,r);
    move(0);
    assert.ok(!pixels.some(Boolean));
    for(let j=1;j<=84;j++)move(j*.4,1.1);
    const target=[0,.53,.39,.36,.25][id]*Fleet.rigScale;
    const xs=grooves(32);
    assert.equal(xs.length,[1,5,2,2,2][id]);
    assert.deepEqual(grooves(34.5),[]);
    if(id===1)assert.ok(Math.abs(xs[2]-1.1)<.035);
    else assert.ok(Math.abs(xs[0]-(1.1-target))<.035 && Math.abs(xs.at(-1)-(1.1+target))<.035);
    assert.ok(pixels.some((n,i)=>i%4===0 && n>60) && pixels.some((n,i)=>i%4===1 && n>60));
  }
});
test('车辙沿实际转向弯曲，飞跃和摔车处断开，重开清空',()=>{
  const {Island,Forest}=setup(),r=Island.create(false,0,7);
  const {move,grooves,pixels}=drive(Forest,r);
  for(let i=0;i<=10;i++)move(i*.5,i*.15);
  assert.ok(grooves(3)[0]>grooves(1)[0]+.5);
  r.air=2;move(6);move(7);
  r.air=0;move(8);move(9);
  assert.deepEqual(grooves(6.5),[]);
  assert.equal(grooves(8).length,1);
  r.fall={};move(10);move(11);r.fall=null;move(12);
  assert.deepEqual(grooves(10),[]);
  move(0);
  assert.ok(!pixels.some(Boolean));
});
test('第七关五车过泥加速时镜像和运动模糊共两次屏幕复制，低画质均关闭',()=>{
  const riderPaint={complete:true,naturalWidth:1024};
  const {Island,makeIslandScene}=setup({riderPaint});
  const copies=[];
  let layer=0,count=0,unit,bound,atlas;
  const gl=new Proxy({
    TEXTURE0:33984,getProgramParameter:()=>true,getUniformLocation:(_,n)=>n,
    uniform1f(name,v){if(name==='layer')layer=v;},
    createTexture:()=>({}),
    activeTexture(n){unit=n-33984;assert.ok(unit>=0 && unit<8);},
    bindTexture(_,texture){if(unit===4)bound=texture;},
    texImage2D(...args){if(args.at(-1)===riderPaint)atlas=bound;},
    drawArrays(_,start,n){
      if(layer===4)count=n;
      if(layer===4 || layer===5.25)assert.ok(atlas && bound===atlas);
      if(layer===6)assert.notEqual(bound,atlas);
    },
    copyTexSubImage2D(...args){copies.push(args.slice(-2));}
  },{get:(o,k)=>o[k] || (()=>{})});
  const scene=makeIslandScene({clientWidth:390,clientHeight:844,addEventListener(){},getContext:()=>gl},()=>{});
  for(let id=0;id<5;id++){
    const r=Island.create(false,id,7);
    r.v=22;r.boost=.6;r.x=-.8;r.mudDistance=10;
    for(let s=10;s<=18;s++){
      count=0;copies.length=0;
      r.s=r.start+s;r.y=Island.height(r.s);r.t=s/22;
      scene.draw(r,r.t,false);
      assert.deepEqual(copies,[[192,384],[488,1055]]);
      assert.ok(count>0 && count<=3600*3);
      const {calls,triangles}=scene.stats();
      assert.ok(calls<=40 && triangles<=30000,[calls,triangles].join('/'));
    }
  }
  for(let n=0;n<15;n++)scene.sample(55);
  const r=Island.create(false,4,7);
  r.s+=12;r.x=-.8;r.v=24;r.boost=1;copies.length=0;
  scene.draw(r,1,false);
  assert.deepEqual(copies,[]);
});

test('巡回跨过 240 米分界时沿用上段车辙，五辆车按轮距落在下一段',()=>{
  const {Island,Forest}=setup();
  for(let i=0;i<5;i++){
    const r=Island.create(true,i),{move,grooves}=drive(Forest,r);
    for(let s=236;s<=242;s+=.25)move(s,.3);
    for(const s of [238,240,241])assert.equal(grooves(r.start+s).length,[1,5,2,2,2][i]);
    assert.equal(grooves(r.start+243).length,0);
  }
});
test('浅水、蓝冰和湿天桥开启倒影，干地与普通雪面不复制屏幕',()=>{
  const {Island,makeIslandScene}=setup();
  let copies=0;
  const gl=new Proxy({getProgramParameter:()=>true,getUniformLocation:(_,n)=>n,
    copyTexSubImage2D(){copies++;}}, {get:(o,k)=>o[k] || (()=>{})});
  const scene=makeIslandScene({clientWidth:390,clientHeight:844,addEventListener(){},getContext:()=>gl},()=>{});
  for(const [solo,s,x,expected] of [[4,10,-.8,1],[10,10,-.8,1],[10,10,2,0],[11,5,0,1],
    [12,24,0,1],[12,8,0,0],[0,24,0,0],[5,22,0,0],[undefined,970,-.8,1]]){
    const r=Island.create(solo===undefined,1,solo);
    r.s+=s;r.x=x;r.v=12;r.y=Island.height(r.s);copies=0;
    scene.draw(r,1,false);
    assert.equal(copies,expected,String(solo));
    r.air=1;copies=0;scene.draw(r,2,false);
    assert.equal(copies,0);
  }
});

test('持续慢帧分级减负，先关闭全屏模糊并保留水面倒影',()=>{
  const {Island,makeIslandScene}=setup();
  let copies=0;
  const gl=new Proxy({getProgramParameter:()=>true,getUniformLocation:(_,n)=>n,
    copyTexSubImage2D(){copies++;}}, {get:(o,k)=>o[k] || (()=>{})});
  const canvas={clientWidth:390,clientHeight:844,addEventListener(){},getContext:()=>gl};
  const scene=makeIslandScene(canvas,()=>{});
  const r=Island.create(false,0,10);
  r.s+=10;r.x=-.8;r.v=23;r.y=Island.height(r.s);
  function measure(ms,n){
    copies=0;
    for(let j=0;j<n;j++)scene.sample(ms);
    scene.draw(r,1,false);
    return [canvas.width,copies];
  }
  assert.deepEqual(measure(78,1),[488,2]);
  assert.deepEqual(measure(17,20),[488,2]);
  assert.deepEqual(measure(33,18),[390,1]);
  assert.deepEqual(measure(52,13),[351,0]);
});

test('车库每帧最多预备一个远处区块，起步时复用路面几何',()=>{
  const {Island,Coast,makeIslandScene}=setup();
  let builds=0;
  const section=Coast.section;
  Coast.section=(...args)=>{builds++;return section(...args);};
  const gl=new Proxy({getProgramParameter:()=>true,getUniformLocation:(_,n)=>n},
    {get:(o,k)=>o[k] || (()=>{})});
  const scene=makeIslandScene({clientWidth:390,clientHeight:844,addEventListener(){},getContext:()=>gl},()=>{});
  const r=Island.create(false,0,5);
  r.showcase=true;
  for(let n=0;n<8;n++){
    const before=builds;
    scene.draw(r,n/20,true);
    assert.ok(builds-before<=(n?1:2));
  }
  assert.equal(builds,6);
  r.showcase=false;
  scene.draw(r,.5,false);
  assert.equal(builds,6);
});
