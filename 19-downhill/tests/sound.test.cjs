const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const sound=fs.readFileSync(__dirname+'/../web/sound.js','utf8');
const samples=vm.runInNewContext(fs.readFileSync(__dirname+'/../web/samples.js','utf8')+';rideSamples');
function mixer(webAudio,delay=false) {
  const levels=[],filter={},sources=[],pending=[];
  const param=()=>({value:1,setTargetAtTime(v,at,smoothing){this.value=v;this.smoothing=smoothing;}});
  class Context {
    constructor(){this.currentTime=0;}
    createGain(){const gain=param();levels.push(gain);return {gain,connect(){}};}
    createBiquadFilter(){return Object.assign(filter,{frequency:param(),Q:{},connect(){}});}
    decodeAudioData(bytes,ok,fail){
      assert.ok(bytes.byteLength>3000);
      const name=Object.keys(samples)[pending.length];
      const data=new Float32Array(24000);
      const decoded={name,length:data.length,sampleRate:24000,getChannelData:()=>data};
      pending.push({ok:()=>ok(decoded),fail});
      if(!delay)ok(decoded);
    }
    createBufferSource(){
      const voice={playbackRate:param(),connect(){},disconnect(){},
        start(at,offset){this.offset=offset;sources.push(this);},
        stop(){this.stopped=true;this.onended();}};
      return voice;
    }
  }
  const make=vm.runInNewContext(sound+';makeRideSound',{rideSamples:samples,atob,window:webAudio?{AudioContext:Context}:{}});
  const tracks={};
  const create=name=>tracks[name]={playbackRate:1,paused:true,plays:0,muted:false,
    play(){this.paused=false;if(!this.muted)this.plays++;},pause(){this.paused=true;}};
  const btn={setAttribute(k,v){this[k]=v;}};
  const voices=name=>sources.filter(v=>v.buffer.name===name);
  return {tracks,levels,filter,btn,mix:make(create,btn),voices,pending};
}
test('风声随速度增强，压弯增加胎噪，飞行降调并滤去高频，落地恢复',()=>{
  const {voices,levels,filter,mix}=mixer(true);
  const r={v:8,vx:0,x:0,t:0,air:0};
  mix.setRunning(true,r,1);
  const slow=levels[0].value;
  r.v=23;r.t=.1;mix.update(r,1);
  const fast=levels[0].value,rate=voices('wind')[0].playbackRate.value,tread=levels[1].value;
  assert.ok(fast>slow*3);
  r.vx=5;r.t=.2;mix.update(r,1);
  assert.ok(levels[1].value>tread);
  r.air=.01;mix.update(r,.72);
  assert.equal(levels[1].value,0);
  assert.equal(voices('wind')[0].playbackRate.value,rate*.72);
  assert.equal(filter.frequency.value,1400);
  assert.equal(voices('launch').length,1);
  r.t+=1;mix.update(r,.72);
  assert.equal(voices('launch').length,1);
  r.air=0;mix.update(r,1);
  assert.equal(voices('landing').length,1);
  assert.equal(voices('crash').length,0);
  assert.equal(voices('wind')[0].playbackRate.value,rate);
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
    const file=fs.readFileSync(__dirname+'/../audio/'+name+'.wav');
    assert.equal(file.toString('ascii',0,4),'RIFF');
    assert.equal(file.readUInt32LE(24),24000);
    assert.equal(file.readUInt32LE(40),file.length-44);
    let peak=0;
    for(let j=44;j<file.length;j+=2)peak=Math.max(peak,Math.abs(file.readInt16LE(j)));
    assert.ok(peak>6000 && peak<32000);
  }
});
test('漂移加强胎噪，冲出弯外只响一次摔车声',()=>{
  const {voices,levels,mix}=mixer(true);
  const r={v:21,x:0,vx:0,t:0,air:0};
  mix.setRunning(true,r,1);
  const roll=levels[1].value,rate=voices('tread')[0].playbackRate.value;
  r.braking=true;r.drift=-.8;r.t=.1;
  mix.update(r,1);
  assert.ok(levels[1].value>roll && voices('tread')[0].playbackRate.value>rate);
  r.fall={offRoad:true};mix.update(r,1);
  r.t=.5;mix.update(r,1);
  assert.equal(voices('crash').length,1);
  assert.equal(voices('landing').length,0);
});

test('五段内存音效与兼容播放器使用相同的小型 MP3',()=>{
  for(const [name,data] of Object.entries(samples)){
    const file=fs.readFileSync(__dirname+'/../web/audio/'+name+'.mp3');
    assert.ok(file.length<100*1024);
    assert.deepEqual(Buffer.from(data,'base64'),file);
  }
  assert.equal(Object.keys(samples).length,5);
});
test('循环尾部与开头等功率交叉淡化，绕回时相邻采样连续',()=>{
  const loop=vm.runInNewContext(sound+';rideLoop');
  const data=new Float32Array(24000);
  data.fill(-.3);data.fill(.3,0,12000);
  const [a,b]=loop({sampleRate:24000,length:data.length,getChannelData:()=>data}).map(t=>Math.round(t*24000));
  assert.ok(a>0 && b<24000 && b-a>12000);
  assert.ok(Math.abs(data[b-1]-data[a])<.001);
  assert.ok(Math.abs(data[b-1920])<.001);
});
test('慢帧、变速、静音和恢复都复用同一对循环，无媒体元素重播',()=>{
  const {voices,pending,tracks,mix}=mixer(true,true);
  const r={v:7,vx:0,x:0,t:0,air:0};
  mix.setRunning(true,r,1);
  mix.setRunning(false,r,1);
  pending.forEach(task=>task.ok());
  assert.equal(voices('wind').length,0);
  mix.setRunning(true,r,1);
  for(let i=0;i<120;i++){
    r.v=12+i%12;r.air=i%11===0?1:0;r.t+=i%5?.05:.36;
    mix.update(r,r.air?.72:1);
  }
  mix.toggle(true,r,1);mix.toggle(true,r,1);
  for(const name of ['wind','tread']){
    assert.equal(voices(name).length,1);
    const v=voices(name)[0];
    assert.ok(v.loop && v.loopStart===v.offset && v.loopEnd>v.offset);
    assert.ok(v.playbackRate.smoothing>=.06 && !v.stopped);
    assert.equal(tracks[name].plays,0);
  }
  assert.equal(pending.length,5);
});
test('单段解码失败只回退对应播放器，风声不频繁修改媒体播放速率',()=>{
  const {voices,pending,tracks,mix}=mixer(true,true);
  const r={v:7,vx:0,x:0,t:0,air:0};
  mix.setRunning(true,r,1);
  pending[0].fail();
  pending.slice(1).forEach(task=>task.ok());
  r.air=1;r.t=1;r.v=24;mix.update(r,.72);
  assert.equal(voices('wind').length,0);
  assert.equal(voices('tread').length,1);
  assert.equal(tracks.wind.plays,1);
  assert.equal(tracks.wind.playbackRate,1);
  assert.ok(tracks.wind.volume>.25);
});
