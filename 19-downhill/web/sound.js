'use strict';
// All sounds are bundled media. One pair of continuous tracks, three one-shots.
function makeRideSound(get,button) {
  const clips=['wind','tread','launch','landing','crash'].map(get);
  const gains=[];
  let context=null,filter=null,started=false,enabled=true,active=false;
  let lastAir=false,lastFall=false,updateAt=-1;
  const supported=clips.every(c=>c && typeof c.play==='function');
  button.hidden=!supported;
  const attempt=fn=>{
    try {
      const result=fn();
      if(result && result.catch)result.catch(()=>{});
    } catch(e) { /* Locked or unavailable media must not block riding. */ }
  };
  function gain(i,value) {
    const level=Math.max(0,Math.min(1,value));
    if(gains[i])gains[i].gain.setTargetAtTime(level,context.currentTime,i<2 ? .045 : .004);
    else attempt(()=>{ clips[i].volume=level; });
  }
  function rate(i,value) {
    const el=clips[i];
    if(Math.abs(el.playbackRate-value)>.017)attempt(()=>{ el.playbackRate=value; });
  }
  function play(i) {
    attempt(()=>clips[i].play());
  }
  function start() {
    // Connect local media only on a user gesture. Fall back to the element's
    // volume and playbackRate when Web Audio is absent.
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(Audio)attempt(()=>{ context=new Audio(); });
    clips.forEach((el,i)=>{
      el.loop=i<2;
      if('preservesPitch' in el)el.preservesPitch=false;
      if('webkitPreservesPitch' in el)el.webkitPreservesPitch=false;
      if(context)attempt(()=>{
        const gain=context.createGain();
        gain.gain.value=0;
        gain.connect(context.destination);
        let input=gain;
        if(i===0 && context.createBiquadFilter) {
          filter=context.createBiquadFilter();
          filter.type='lowpass';
          filter.frequency.value=4200;
          filter.Q.value=.32;
          filter.connect(gain);
          input=filter;
        }
        context.createMediaElementSource(el).connect(input);
        gains[i]=gain;
      });
      if(i>=2) {
        // Prime each event clip inside the start gesture on mobile.
        el.muted=true;
        play(i);
        el.pause();
        el.muted=false;
      }
    });
    started=true;
  }
  function hit(i,volume,speed) {
    gain(i,volume);
    rate(i,speed);
    attempt(()=>{ clips[i].currentTime=0; });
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
    rate(0,(.76+.49*v)*scale);
    rate(1,(.65+.68*v+.3*skid)*pitch*(rough ? .86 : 1));
    if(filter)filter.frequency.setTargetAtTime(air?1400:2400+4400*v,context.currentTime,.085);
    if(!gains[1] && clips[1].muted!==(air||fall))clips[1].muted=air||fall;
    if(air && !lastAir)hit(2,.48+.21*v,scale);
    if(fall && !lastFall)hit(4,.87,1.03);
    else if(!air && lastAir) {
      hit(3,.34+.22*v+.28*(r.impact||0),1.14-.22*v);
    }
    lastAir=air;
    lastFall=fall;
  }
  function setRunning(running,r,scale) {
    if(!supported)return;
    active=enabled && running;
    if(!active) {
      if(started) {
        clips.forEach((el,i)=>{gain(i,0);el.pause();});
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
