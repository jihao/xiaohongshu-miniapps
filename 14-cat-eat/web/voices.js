// Two local recordings. Offsets are in seconds, cut in the silent gaps.
window.CatVoices = (() => {
  const takes = {
    enter:[0,.18,1], beg:[0,2.28,.95], grow:[0,4.56,1], pain:[0,6.39,.8],
    win:[0,8.04,1.1], warn:[1,.1,1.22], catch:[1,3.16,1.29]
  };
  const tracks=['assets/kitten.mp3','assets/boss.mp3'];
  let ac, buffers, current, serial=0;
  function load(context) {
    // Decoded clips can be reused, but new voices must use the active context.
    ac=context;
    if (buffers) return;
    buffers=tracks.map(async src=>{
      try {
        const response=await fetch(src);
        return await context.decodeAudioData(await response.arrayBuffer());
      } catch { return null; }
    });
  }
  function stop() {
    serial++;
    if (current && ac.state!=='closed') {
      current.gain.gain.setTargetAtTime(0,ac.currentTime,.012);
      current.voice.stop(ac.currentTime+.055);
    }
    current=null;
  }
  async function play(name,rate=1) {
    if (!buffers) return;
    const [track,offset,length]=takes[name];
    const id=++serial;
    const buffer=await buffers[track];
    if (!buffer || serial!==id) return;
    if (ac.state==='suspended' || ac.state==='interrupted') await ac.resume().catch(()=>{});
    if (serial!==id || ac.state!=='running') return;
    stop();
    const voice=ac.createBufferSource(), gain=ac.createGain();
    current={voice,gain};
    voice.buffer=buffer;
    voice.playbackRate.value=rate;
    gain.gain.value=.8;
    voice.connect(gain);gain.connect(ac.destination);
    voice.start(0,offset,length);
  }
  return {load,play,stop};
})();
