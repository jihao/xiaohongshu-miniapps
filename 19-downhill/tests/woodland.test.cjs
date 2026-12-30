const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=['race','tricks','fleet','island','mesh','coast','rider','vehicles','effects','gl']
  .map(name=>fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8')).join('\n');
function setup(images={}){
  return vm.runInNewContext(source+';({Island,Coast,makeIslandScene})',{
    window:{devicePixelRatio:2},document:{getElementById:id=>images[id]}
  });
}

test('仅泥潭山路使用地表和植被贴图，全部泥潭的可见边沿与物理采样重合',()=>{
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
  for(const t of Island.trails){
    if(Island.stage(t.base)===7)continue;
    const {ground,detail}=Coast.section(t.base-8,t.base+24);
    for(const mesh of [ground,detail])for(let i=5;i<mesh.length;i+=6)assert.ok(mesh[i]>=0);
  }
});

test('赛道切换复用贴图，延迟解码后补传，WebGL 上下文恢复后重建',()=>{
  const images={trailGround:{complete:true,naturalWidth:1024},trailPlants:{complete:false,naturalWidth:512}};
  const {Island,makeIslandScene}=setup(images);
  const events={},uploads=[],states=[];
  const gl=new Proxy({
    TEXTURE0:33984,getProgramParameter:()=>true,getUniformLocation:(_,n)=>n,
    texImage2D(...args){if(args.length===6)uploads.push(args[5]);},
    uniform2f(name,x,y){if(name==='loaded')states.push([x,y]);}
  },{get:(o,k)=>o[k] || (()=>{})});
  const scene=makeIslandScene({getContext:()=>gl,clientWidth:390,clientHeight:844,
    addEventListener(k,fn){events[k]=fn;}},()=>{});
  const draw=solo=>scene.draw(Island.create(false,0,solo),0,false);
  draw(5);
  assert.equal(uploads.length,0);
  draw(7);
  assert.deepEqual(states,[[1,0]]);
  images.trailPlants.complete=true;
  draw(7);draw(5);draw(7);
  assert.deepEqual(uploads,[images.trailGround,images.trailPlants]);
  events.webglcontextlost({preventDefault(){}});
  events.webglcontextrestored();
  draw(7);
  assert.deepEqual(states,[[1,0],[1,1],[1,0],[1,1]]);
});
