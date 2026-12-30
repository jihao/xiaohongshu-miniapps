'use strict';
// The tail overlaps the head once, at decode time. Loop back to the sample
// immediately after the overlap, skipping any MP3 encoder delay at either end.
function rideLoop(buffer) {
  const trim=Math.round(.07*buffer.sampleRate),fade=Math.round(.16*buffer.sampleRate);
  const end=buffer.length-trim;
  if(end<trim+2*fade)throw Error('Short loop');
  const samples=buffer.getChannelData(0);
  for(let j=0;j<fade;j++){
    const theta=Math.PI*.5*j/fade;
    const i=end-fade+j;
    samples[i]=Math.cos(theta)*samples[i]+Math.sin(theta)*samples[trim+j];
  }
  return [(trim+fade)/buffer.sampleRate,end/buffer.sampleRate];
}

function makeRideSound(get,button) {
  const names=['wind','tread','launch','landing','crash'];
  const clips=names.map(get);
  const gains=[],inputs=[],voices=[],buffers=[],loops=[],levels=[],rates=[];
  let context=null,filter=null,started=false,enabled=true,active=false;
  let lastAir=false,lastFall=false,updateAt=-1;
  const supported=clips.every(c=>c && typeof c.play==='function');
  button.hidden=!supported;
  function attempt(fn) {
    try {
      const result=fn();
      if(result && result.catch)result.catch(()=>{});
    } catch(e) { /* Locked media should never block riding. */ }
  }
  function gain(i,value) {
    const level=Math.max(0,Math.min(1,value));
    if(level===levels[i])return;
    levels[i]=level;
    if(gains[i])gains[i].gain.setTargetAtTime(level,context.currentTime,i===0?.095:i===1?.044:.004);
    if(buffers[i]===null && !gains[i])attempt(()=>{ clips[i].volume=level; });
  }
  function rate(i,value) {
    if(Math.abs(rates[i]-value)<.006)return;
    rates[i]=value;
    if(i<2 && voices[i])voices[i].playbackRate.setTargetAtTime(value,context.currentTime,i===0?.14:.065);
    // A rate change can flush a WebView media player's output queue.
    // In the fallback player keep both loops at their native speed.
    if(i>=2 && buffers[i]===null)attempt(()=>{ clips[i].playbackRate=value; });
  }
  function play(i) {
    if(!active || buffers[i]===undefined)return;
    if(buffers[i]===null){
      if(i>=2)attempt(()=>{ clips[i].currentTime=0; });
      attempt(()=>clips[i].play());
      return;
    }
    if(voices[i]){
      if(i<2)return;
      voices[i].stop();
    }
    const source=context.createBufferSource();
    source.buffer=buffers[i];
    source.playbackRate.value=rates[i] || 1;
    source.connect(inputs[i]);
    if(i<2){
      source.loop=true;
      [source.loopStart,source.loopEnd]=loops[i];
    }
    source.onended=()=>{
      if(voices[i]===source)voices[i]=null;
      source.disconnect();
    };
    source.start(0,i<2?source.loopStart:0);
    voices[i]=source;
  }
  function fallback(i) {
    const el=clips[i];
    buffers[i]=null;
    gains[i]=null;
    if(i===0)filter=null;
    attempt(()=>{ el.volume=levels[i]||0; });
    if(i<2){
      if(started)play(i);
    }else {
      el.muted=true;
      attempt(()=>el.play());
      el.pause();
      el.muted=false;
    }
  }
  function prepare(i) {
    const el=clips[i];
    el.loop=i<2;
    if('preservesPitch' in el)el.preservesPitch=false;
    if('webkitPreservesPitch' in el)el.webkitPreservesPitch=false;
    try {
      if(!context || typeof rideSamples==='undefined' || !context.createBufferSource || !context.decodeAudioData)
        return fallback(i);
      const output=context.createGain();
      output.gain.value=0;
      output.connect(context.destination);
      gains[i]=inputs[i]=output;
      if(i===0 && context.createBiquadFilter){
        filter=context.createBiquadFilter();
        filter.type='lowpass';
        filter.frequency.value=4200;
        filter.Q.value=.32;
        filter.connect(output);
        inputs[i]=filter;
      }
      const encoded=atob(rideSamples[names[i]]),bytes=new Uint8Array(encoded.length);
      for(let j=0;j<bytes.length;j++)bytes[j]=encoded.charCodeAt(j);
      const failed=()=>{
        if(buffers[i]!==undefined)return;
        fallback(i);
      };
      const ready=buffer=>{
        if(buffers[i]!==undefined)return;
        try {
          if(i<2)loops[i]=rideLoop(buffer);
          buffers[i]=buffer;
          if(started && i<2)play(i);
        }catch(e){buffers[i]=undefined;failed();}
      };
      const result=context.decodeAudioData(bytes.buffer,ready,failed);
      if(result && result.then)result.then(ready,failed);
    }catch(e){fallback(i);}
  }
  function start() {
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(Audio)attempt(()=>{ context=new Audio(); });
    for(let i=0;i<clips.length;i++)prepare(i);
    started=true;
  }
  function hit(i,volume,speed) {
    gain(i,volume);
    rate(i,speed);
    play(i);
  }
  function update(r,scale) {
    if(!active)return;
    const air=r.air>0,fall=!!r.fall;
    if(air===lastAir && fall===lastFall && r.t<updateAt)return;
    updateAt=r.t+.04;
    const v=Math.min(1,r.v/25),turn=Math.min(1,Math.abs(r.vx)/5);
    const rough=Math.abs(r.x)>2.7 && !r.bridge;
    const windLevel=(.035+.55*v*v)*(air ? .83 : 1);
    const skid=Math.abs(r.drift||0);
    const pitch=r.ground?r.ground.roll:1;
    const spray=r.ground && r.ground.drag>1?.14:0;
    const rollLevel=air||fall?0:(.105+spray+.20*v+.11*turn+.23*skid+(r.braking?.08:0))*(rough?1.28:1);
    gain(0,windLevel);
    gain(1,rollLevel);
    rate(0,(.89+.23*v)*scale);
    rate(1,(.65+.68*v+.3*skid)*pitch*(rough ? .86 : 1));
    if(filter)filter.frequency.setTargetAtTime(air?1400:2400+4400*v,context.currentTime,.12);
    if(!gains[1] && clips[1].muted!==(air||fall))clips[1].muted=air||fall;
    if(air && !lastAir)hit(2,.48+.21*v,scale);
    if(fall && !lastFall)hit(4,.87,1.03);
    else if(!air && lastAir)hit(3,.34+.22*v+.28*(r.impact||0),1.14-.22*v);
    lastAir=air;
    lastFall=fall;
  }
  function setRunning(running,r,scale) {
    if(!supported)return;
    active=enabled && running;
    if(!active) {
      if(started) {
        clips.forEach((el,i)=>{
          gain(i,0);
          if(buffers[i]===null)el.pause();
          if(i>=2 && voices[i]){voices[i].stop();voices[i]=null;}
        });
        if(context && context.suspend)attempt(()=>context.suspend());
      }
      return;
    }
    if(!started)start();
    if(context && context.resume)attempt(()=>context.resume());
    lastAir=r.air>0;
    lastFall=!!r.fall;
    updateAt=-1;
    update(r,scale);
    play(0);
    play(1);
  }
  function toggle(running,r,scale) {
    enabled=!enabled;
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',enabled?'关闭音效':'开启音效');
    setRunning(running,r,scale);
  }
  return {setRunning,update,toggle};
}
