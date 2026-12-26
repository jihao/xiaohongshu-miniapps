'use strict';

// Offline MP3 samples, decoded on the first user gesture. Slice boundaries are in seconds.
const CombatSound=(()=>{
  let bank,launch,bus,loading;
  const voices=new Set();
  function prepare(context){
    if (loading) return;
    bus=context.createGain();
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-12;
    limiter.ratio.value=5;
    limiter.attack.value=.003;
    limiter.release.value=.16;
    bus.connect(limiter);
    limiter.connect(context.destination);
    const decode=data=>new Promise(resolve=>{
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      context.decodeAudioData(bytes.buffer,resolve,()=>resolve(null));
    });
    loading=Promise.all([decode(combatSamples),decode(launchSample)]).then(buffers=>{
      [bank,launch]=buffers;
      return !!bank;
    });
  }
  function stop(){
    for (const voice of voices) voice.stop();
    voices.clear();
  }
  function play(offset,duration,volume,rate=1,delay=0,backblast=false) {
    if (!sound || !audio || !loading) return;
    if (!bank) {
      const start=audio.currentTime;
      loading.then(ok=>{if(ok && audio.currentTime-start<.18) play(offset,duration,volume,rate,delay,backblast)});
      return;
    }
    if (backblast && !launch) return;
    if (voices.size>=14) voices.values().next().value.stop();
    const source=audio.createBufferSource(),gain=audio.createGain();
    const t=audio.currentTime+delay,end=t+duration/rate;
    source.buffer=backblast?launch:bank;
    source.playbackRate.value=rate;
    gain.gain.setValueAtTime(volume,t);
    gain.gain.setValueAtTime(volume,end-Math.min(.05,duration*.2/rate));
    gain.gain.linearRampToValueAtTime(0,end);
    source.connect(gain);
    gain.connect(bus);
    voices.add(source);
    source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect()};
    source.start(t,offset,duration);
  }
  function shot(p,focus) {
    if (p.id===3) {
      // Give the exhaust the foreground. End the softer whistle at impact
      // even as successive rounds vary slightly in pitch.
      const pitch=.97+Math.random()*.06;
      const whistle=.28*pitch,delay=.05;
      play(0,.42,.92,pitch,0,true);
      play(6.18,.30,.67,.86*pitch);
      play(9.60,whistle,.39,whistle/(p.missile.life-delay),delay);
      return;
    }
    const speed=[1,1.16,.85,1,.96,.64][p.id]*(.978+Math.random()*.044);
    const volume=focus?.46:.85;
    if (p.id<=1) {
      play(0,.27,volume*.86,speed);
      play(.42,.29,volume*.54,speed*.92);
    } else {
      play(.42,.96,volume,speed);
      play(.18,.22,.49,speed,.074);
      if (p.id===5) play(1.39,.86,.56,1.17);
    }
    if (focus) play(4.89,1.28,1.18,1.42);
    else if (p.hit) {
      if (p.armor) play(5.225,.49,.84,1.25,.035);
      else play(0,.31,.54,p.critical?.89:.72,.042);
    }
  }
  function blast(weapon) {
    if (weapon==='barrage') {
      play(7.5,1.7,.77,.97+Math.random()*.16);
      play(1.39,2.1,.59,.86,.032);
    } else if (weapon===3) {
      // Metal rupture followed by the low valley reflection and settling debris.
      play(7.50,2.09,1.27,.94+Math.random()*.045);
      play(1.39,2.4,.72,.78,.044);
    } else play(1.39,3.09,1.15,.94+Math.random()*.1);
  }
  function support(id) {
    if (id===6) play(0,.23,.29,1.12);
    else play(.42,.74,.48,id===5?.76:.6);
  }
  return {prepare,shot,stop,blast,support};
})();
