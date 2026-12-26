const assert=require('node:assert/strict');
const test=require('node:test');
const {F,route}=require('./route.cjs');
const source=require('node:fs').readFileSync(__dirname+'/../web/terrain.js','utf8');
const createTerrain=require('node:vm').runInNewContext(source+';createTerrain',{Flight:F});

// Collect visible geometry in the same coordinate system on both sides of a crossing.
function render(s) {
  const stack=[], edges=[], posts=[], rings=[], lights=[];
  const c={
    globalAlpha:1,
    save(){stack.push(this.globalAlpha);},
    restore(){this.globalAlpha=stack.pop();},
    createLinearGradient(){return {addColorStop(){}};},
    measureText(){return {width:40};},
    beginPath(){},moveTo(){},lineTo(){},fill(){},stroke(){},fillRect(){},fillText(){},setLineDash(){},
    ellipse(x,y,rx,ry){if(this.globalAlpha>0) rings.push([x,y,rx,ry]);}
  };
  function line(x,y,x2,y2,width,color) {
    if(c.globalAlpha<=0) return;
    if(width===7 && y===y2) edges.push([x,x2,y]);
    if(width===13 && x===x2) posts.push([x,y,y2]);
    if(width===4 && color==='#fffce3') lights.push([x,y]);
  }
  const terrain=createTerrain(c,line,()=>{});
  terrain.draw(s,s.time,400,800,4,530,530,200+s.m.target*4,200+s.x*4,530-s.h,h=>h,0,400);
  return {edges,posts,rings,lights};
}
for(const level of [11,12,13,15,16,18]) {
  test('第 '+level+' 关通过后直至回收仍保留场景几何',()=>{
    const s=F.create(level-1),{moves}=route(level-1);
    let before,frames=0;
    for(const [steer,burn] of moves) {
      for(let i=0;i<24 && !s.result;i++){
        if(!s.passed && s.h-s.m.gate.h<.3) before=render(s);
        F.step(s,steer,burn);
        if(!s.passed || (frames++%12!==0 && !s.result)) continue;
        const now=render(s);
        assert.deepEqual(now.edges,before.edges);
        assert.deepEqual(now.posts,before.posts);
        assert.deepEqual(now.rings,before.rings);
      }
    }
    assert.equal(s.result,'safe');
    assert.ok(frames>120);
    if(level===11) assert.equal(before.rings.length,1);
    else assert.ok(before.edges.length>0);
    if(level===16) assert.equal(before.posts.length,1);
    if(level===18) {
      s.time=22;
      assert.equal(F.door(s.time).open,false);
      assert.deepEqual(render(s).edges,before.edges);
      assert.equal(render(s).lights.length,12);
    }
  });
}
