const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function stage() {
  const window={}, draws=[], noop=()=>{};
  vm.runInNewContext(fs.readFileSync(require.resolve('../web/scuffle.js'),'utf8'),{window});
  const context=new Proxy({},{get:(obj,key)=>obj[key]||noop});
  const poses={naturalWidth:1254}, reactions={naturalWidth:1254}, cats={naturalWidth:1254};
  const fight=window.Scuffle(context,poses,reactions,(sheet,id)=>draws.push({sheet,id}),noop,noop,noop);
  function frame(ms,size,injury=0){
    draws.length=0;
    fight.draw(ms,1223,size,'seen',injury);
    return draws.find(d=>d.sheet===reactions)?.id;
  }
  return {frame,fight,draws,poses,reactions,cats};
}

test('被发现先惊慌，扑抓与分享定格用痛脸，四种体型全覆盖',()=>{
  const {frame,fight}=stage();
  for(const [size,column] of [0,0,1,2].entries()){
    assert.equal(frame(0,size),column);
    assert.equal(frame(455,size),column);
    for(const ms of [695,fight.impact,1000,1290,1460,1579])assert.equal(frame(ms,size),column+3);
  }
});

test('挥爪后仍然显示本局的随机受伤造型',()=>{
  const {frame,draws,poses}=stage();
  for(let i=0;i<3;i++){
    assert.equal(frame(1900,3,i),undefined);
    assert.equal(draws[0].sheet,poses);
    assert.equal(draws[0].id,3+i);
  }
});

test('灰猫被追时也有受惊、挨打和逃跑动作',()=>{
  const {fight,draws,reactions,cats}=stage();
  for(const [time,id] of [[.05,6],[.36,7],[.9,8]]){
    draws.length=0;
    fight.chase(time,1223,cats,{});
    assert.equal(draws[0].sheet,reactions);
    assert.equal(draws[0].id,id);
  }
});
