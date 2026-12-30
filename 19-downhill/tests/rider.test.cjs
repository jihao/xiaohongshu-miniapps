const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {Mesh,Tricks,makeRider,steeringPose}=vm.runInNewContext(
  ['mesh','tricks','rider'].map(s=>fs.readFileSync(__dirname+'/../web/'+s+'.js','utf8')).join('\n')+
  ';({Mesh,Tricks,makeRider,steeringPose})');
const {right,up,front,add,mul,cross,sub}=Mesh;
const close=(a,b)=>assert.ok(Math.hypot(...sub(a,b))<1e-6);
test('车把、前叉和前轮保持共轴，旋转整周后回正',()=>{
  const pose=a=>steeringPose(right,up,front,a);
  const start=pose(0);
  for(let i=0;i<=120;i++) {
    const t=Tricks.pose(8,i/120),p=pose(t.bar);
    close(cross(p.x,p.y),p.z);
    close(add(mul(p.y,.567),mul(p.z,-.14)),[0,.567,-.14]);
    close(p.offset,add(mul(p.y,-.567),mul(p.z,.18)));
    if(i===60)close(p.x,[-1,0,0]);
    if(i===120) {
      assert.equal(t.bar,2*Math.PI);
      for(const k of Object.keys(start))close(p[k],start[k]);
    }
  }
  assert.ok(pose(Math.PI/2).x[2]<-.95 && pose(-Math.PI/2).x[2]>.95);
});
test('独立头颈的头盔上缘不超过原高度，头宽小于肩宽，前叉仍连在把组',()=>{
  const {body,head,bar,upper}=makeRider();
  function bounds(m,i) {
    const values=m.filter((_,j)=>j%6===i);
    return [Math.min(...values),Math.max(...values)];
  }
  const top=bounds(head,1)[1]+1.51;
  const width=bounds(head,0)[1]-bounds(head,0)[0];
  assert.ok(top>1.97 && top<2.01);
  assert.ok(width>.40 && width<2*(.196+bounds(upper,0)[1]));
  assert.ok(bounds(body,1)[1]>1.51+bounds(head,1)[0]);
  assert.ok(bounds(bar,1)[0]<-.56);
});

test('车库和骑行的脸、头盔、夹克与背包各取一格插画，贴图坐标和亮度有效',()=>{
  for(const far of [false,true]){
    const {body,head}=makeRider(far);
    for(const [part,cells] of [[head,[1,2]],[body,[3,4]]]){
      const seen=new Set();
      for(let i=0;i<part.length;i+=18){
        if(part[i+5]>=0)continue;
        const id=Math.floor(-part[i+5]);
        seen.add(id);
        for(let j=i;j<i+18;j+=6){
          const u=part[j+3],v=part[j+4],light=-part[j+5]-id;
          assert.ok(u>=0 && u<=1 && v>=0 && v<=1 && light>0 && light<1);
          if(id===1 && u>.01 && u<.99)assert.ok(part[j+2]>0);
          if(id===4 && u>.01 && u<.99)assert.ok(part[j+2]<-.28);
        }
      }
      assert.deepEqual([...seen],cells);
    }
  }
});

test('五车近景、跟车、十招和回放的变换矩阵与顶点都有效，完整帧不超过原预算',()=>{
  const names=['race','tricks','fleet','island','mesh','coast','rider','vehicles','effects','forest','materials','gl'];
  const {Island,Tricks,makeIslandScene}=vm.runInNewContext(names.map(s=>fs.readFileSync(
    __dirname+'/../web/'+s+'.js','utf8')).join('\n')+';({Island,Tricks,makeIslandScene})',
    {window:{devicePixelRatio:2}});
  const mesh=new Map();
  let current=null,blending=false,heads=0;
  const finite=values=>assert.ok(values.every(Number.isFinite));
  const gl={
    createBuffer:()=>({}),createShader:()=>({}),createProgram:()=>({}),getProgramParameter:()=>true,
    getUniformLocation:(_,name)=>name,getAttribLocation:()=>0,shaderSource(){},compileShader(){},
    attachShader(){},deleteShader(){},linkProgram(){},useProgram(){},enableVertexAttribArray(){},disableVertexAttribArray(){},depthMask(){},
    bindBuffer(_,b){current=b;},bufferData(_,v){
      current.packed=v.BYTES_PER_ELEMENT===1;
      if(current.packed){
        const xyz=new Float32Array(v.buffer,v.byteOffset,v.length/4);
        for(let j=0;j<xyz.length;j+=4){
          assert.ok(Number.isFinite(xyz[j]+xyz[j+1]+xyz[j+2]));
          assert.equal(v[j*4+15],255);
        }
      }else if(typeof v!=='number')finite(v);
      mesh.set(current,typeof v==='number'?v/24:v.byteLength/(current.packed?16:24));
    },
    deleteBuffer(b){mesh.delete(b);},bufferSubData(_,i,v){finite(v);},
    uniform1f(_,n){finite([n]);},uniform2f(_,a,b){finite([a,b]);},uniform3f(_,a,b,c){finite([a,b,c]);},
    uniformMatrix3fv(_,f,v){finite(v);},uniform3fv(_,v){finite(v);},
    UNSIGNED_BYTE:5121,FLOAT:5126,
    vertexAttribPointer(index,size,type,normalized,stride,offset){
      if(current.packed){
        assert.equal(stride,16);
        assert.equal(type,offset===12?gl.UNSIGNED_BYTE:gl.FLOAT);
        assert.equal(normalized,offset===12);
      }
    },viewport(){},clear(){},depthFunc(){},blendFunc(){},
    BLEND:1,enable(cap){if(cap===1)blending=true;},disable(cap){if(cap===1)blending=false;},
    drawArrays(_,i,n){
      assert.ok(mesh.has(current) && n>0 && n<=mesh.get(current));
      if(n===headSize)heads++;
    }
  };
  const near=makeRider().head.length/6,far=makeRider(true).head.length/6;
  let headSize;
  const events={};
  const scene=makeIslandScene({clientWidth:390,clientHeight:844,addEventListener(k,fn){events[k]=fn;},getContext:()=>gl},()=>{});
  function draw(r,ready){
    headSize=ready || r.preview?near:far;
    const before=heads;
    scene.draw(r,.71,ready);
    assert.equal(heads,before+1);
    assert.ok(!blending);
    const stats=scene.stats();
    assert.ok(stats.calls<=40 && stats.triangles<=30000);
  }
  for(let vehicle=0;vehicle<5;vehicle++){
    for(const solo of [5,6,7,8,9,10,11,12,0,4]){
      const run=Island.create(false,vehicle,solo);
      run.showcase=true;draw(run,true);
      run.showcase=false;
      for(const u of [10,53,114,205,239,441,712,841,959]){
        run.s=run.start+u;run.y=Island.height(run.s);draw(run,false);
      }
    }
    const r=Island.create(true,vehicle);
    r.showcase=true;draw(r,true);
    r.showcase=false;r.dust=1;r.wave=.8;r.jet=.5;
    for(const s of [-747,-523,-480,-43,0,81,236]) {
      r.s=s;r.y=Island.height(s);draw(r,false);
    }
    r.s=159;r.y=Island.height(r.s)+8;r.air=8;
    for(let id=0;id<10;id++){
      Tricks.launch(r,2);
      Tricks.perform(r,id);r.flight.time=Tricks.list[id].seconds*.5;
      draw(r,false);
    }
    r.flight=null;r.air=0;r.fall={impact:Tricks.pose(9,.45),time:.34};r.replaying=true;
    draw(r,false);
  }
  const ready=Island.create(false,0,5);
  ready.showcase=true;
  // Finish the staggered road uploads before testing vehicle buffer reuse.
  for(let frame=0;frame<6;frame++)draw(ready,true);
  const cached=[...mesh.keys()];
  ready.vehicle=3;draw(ready,true);
  ready.vehicle=0;draw(ready,true);
  assert.deepEqual([...mesh.keys()],cached);
  events.webglcontextlost({preventDefault(){}});
  mesh.clear();
  events.webglcontextrestored();
  draw(ready,true);
  ready.showcase=false;draw(ready,false);
});
test('二维兼容骑手可在选车、起跳、落地状态绘制',()=>{
  const {makeScene,Downhill}=vm.runInNewContext(['race','scene'].map(s=>fs.readFileSync(
    __dirname+'/../web/'+s+'.js','utf8')).join('\n')+';({makeScene,Downhill})',{window:{devicePixelRatio:2}});
  let arcs=0;
  const c=new Proxy({ellipse(){arcs++;},createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]||(()=>{})});
  const scene=makeScene({clientWidth:390,clientHeight:844,getContext:()=>c});
  const r=Downhill.create();
  scene.draw(r,0,true);
  r.air=.8;scene.draw(r,2,false);
  r.air=0;scene.draw(r,4,false);
  assert.ok(arcs>0);
});
