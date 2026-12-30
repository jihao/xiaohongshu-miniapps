const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function mixer(webAudio) {
  const levels=[],filter={};
  const param=()=>({setTargetAtTime(v){this.value=v;}});
  class Context {
    createGain(){const gain=param();levels.push(gain);return {gain,connect(){}};}
    createBiquadFilter(){return Object.assign(filter,{frequency:param(),Q:{},connect(){}});}
    createMediaElementSource(){return {connect(){}};}
  }
  const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../web/sound.js','utf8')+
    '\nmakeRideSound',{window:webAudio?{AudioContext:Context}:{}});
  const tracks={};
  const create=name=>tracks[name]={playbackRate:1,paused:true,plays:0,muted:false,
    play(){this.paused=false;if(!this.muted)this.plays++;},pause(){this.paused=true;}};
  const btn={setAttribute(k,v){this[k]=v;}};
  return {tracks,levels,filter,btn,mix:make(create,btn)};
}
test('风声随速度增强，压弯增加胎噪，飞行降调并滤去高频，落地恢复',()=>{
  const {tracks,levels,filter,mix}=mixer(true);
  const r={v:8,vx:0,x:0,t:0,air:0};
  mix.setRunning(true,r,1);
  const slow=levels[0].value;
  r.v=23;r.t=.1;mix.update(r,1);
  const fast=levels[0].value,rate=tracks.wind.playbackRate,tread=levels[1].value;
  assert.ok(fast>slow*3);
  r.vx=5;r.t=.2;mix.update(r,1);
  assert.ok(levels[1].value>tread);
  r.air=.01;mix.update(r,.72);
  assert.equal(levels[1].value,0);
  assert.equal(tracks.wind.playbackRate,rate*.72);
  assert.equal(filter.frequency.value,1400);
  assert.equal(tracks.launch.plays,1);
  r.t+=1;mix.update(r,.72);
  assert.equal(tracks.launch.plays,1);
  r.air=0;mix.update(r,1);
  assert.equal(tracks.landing.plays,1);
  assert.equal(tracks.crash.plays,0);
  assert.equal(tracks.wind.playbackRate,rate);
  assert.ok(levels[1].value>0 && filter.frequency.value>4000);
});
test('只有媒体元素时支持静音、暂停与恢复，摔车不叠加普通着陆声',()=>{
  const {tracks,btn,mix}=mixer(false);
  const r={v:18,vx:0,x:0,t:0,air:0};
  const silent=()=>Object.values(tracks).every(v=>v.paused);
  assert.ok(silent());
  mix.setRunning(true,r,1);
  assert.equal(tracks.wind.paused,false);
  r.air=1;mix.update(r,.72);
  assert.equal(tracks.tread.muted,true);
  mix.toggle(true,r,.72);
  assert.ok(silent());
  assert.equal(btn['aria-pressed'],'false');
  mix.toggle(true,r,.72);
  assert.equal(tracks.launch.plays,1);
  r.air=0;r.fall={};mix.update(r,1);
  assert.equal(tracks.crash.plays,1);
  assert.equal(tracks.landing.plays,0);
  assert.equal(tracks.tread.volume,0);
  mix.setRunning(false,r,1);
  assert.ok(silent());
  mix.setRunning(true,r,1);
  assert.equal(tracks.crash.plays,1);
  r.fall=null;mix.update(r,1);
  assert.equal(tracks.tread.muted,false);
});
test('五段离线 WAV 可独立解码，有实际波形且未削波',()=>{
  for(const name of ['wind','tread','launch','landing','crash']) {
    const file=fs.readFileSync(__dirname+'/../web/audio/'+name+'.wav');
    assert.equal(file.toString('ascii',0,4),'RIFF');
    assert.equal(file.readUInt32LE(24),24000);
    assert.equal(file.readUInt32LE(40),file.length-44);
    let peak=0;
    for(let j=44;j<file.length;j+=2)peak=Math.max(peak,Math.abs(file.readInt16LE(j)));
    assert.ok(peak>6000 && peak<32000);
  }
});
test('漂移加强胎噪，冲出弯外只响一次摔车声',()=>{
  const {tracks,levels,mix}=mixer(true);
  const r={v:21,x:0,vx:0,t:0,air:0};
  mix.setRunning(true,r,1);
  const roll=levels[1].value,rate=tracks.tread.playbackRate;
  r.braking=true;r.drift=-.8;r.t=.1;
  mix.update(r,1);
  assert.ok(levels[1].value>roll && tracks.tread.playbackRate>rate);
  r.fall={offRoad:true};mix.update(r,1);
  r.t=.5;mix.update(r,1);
  assert.equal(tracks.crash.plays,1);
  assert.equal(tracks.landing.plays,0);
});
