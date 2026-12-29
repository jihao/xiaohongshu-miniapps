(function(){
  'use strict';
  // One continuous bed and one replaceable scene recording. The phone recordings
  // include the ring so they can start from a single gesture, even on mobile.
  const music=document.createElement('audio'), cue=document.createElement('audio');
  music.loop=true;
  music.preload='none';
  music.src='./audio/night.mp3';
  let active=false, enabled=false, score=false, away=false;
  let pending='', context, output, fade, breath;
  let failed=false, request=0, notify=()=>{};

  function play(track,rejected){
    try{
      const started=track.play();
      if(started)started.catch(rejected);
    }catch(e){rejected(e);}
  }
  function status(){
    if(!enabled)return 'muted';
    if(!score)return 'off';
    if(failed)return 'retry';
    return music.paused?'ready':'playing';
  }
  function report(){notify(status());}
  function blocked(){
    if(!active || !enabled || !score || away || document.hidden)return;
    failed=true;
    report();
  }
  function volume(duck){
    cancelAnimationFrame(fade);
    if(duck){music.volume=.2;return;}
    if(music.volume===1)return;
    const start=performance.now(), from=music.volume;
    function recover(){
      const progress=Math.min(1,(performance.now()-start)/600);
      music.volume=from+(1-from)*progress;
      if(progress<1)fade=requestAnimationFrame(recover);
    }
    recover();
  }
  function mix(){
    const audible=active && enabled && !away && !document.hidden;
    if(output)output.gain.value=audible?1:0;
    if(!audible){cue.pause();silenceBreath();}
    if(!audible || !score){
      ++request;
      cancelAnimationFrame(fade);
      music.pause();
      report();
      return;
    }
    volume(!cue.paused && !cue.ended && !cue.error);
    if(music.paused && !failed){
      const id=++request;
      if(music.error)music.load();
      play(music,()=>{if(id===request)blocked();});
    }
  }
  music.addEventListener('playing',report);
  music.addEventListener('pause',report);
  music.addEventListener('error',blocked);
  cue.addEventListener('ended',mix);
  cue.addEventListener('error',mix);
  function configure(state){
    enabled=state.sound;
    score=state.music;
    if(!enabled)pending='';
  }
  function unlock(state){
    active=true;
    failed=false;
    configure(state);
    if(pending)recording(pending);
    else mix();
  }
  function recording(name){
    silenceBreath();
    cue.pause();
    pending='';
    if(enabled && name && !document.hidden){
      if(!active)pending=name;
      else{
        cue.src='./audio/'+name+'.mp3';
        play(cue,()=>{if(cue.paused)mix();});
      }
    }
    mix();
  }
  function ping(kind){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!active || !enabled || !Audio || document.hidden)return;
    try{
      if(!context){
        context=new Audio();
        output=context.createGain();
        output.connect(context.destination);
      }
      if(context.state==='suspended')context.resume().catch(()=>{});
      const t=context.currentTime;
      const [freq,duration,amount]=kind==='coin'?[1740,.42,.034]:kind==='error'?[113,.22,.04]:[335,.069,.024];
      [1,2.37,3.9].forEach((ratio,i)=>{
        const o=context.createOscillator(),g=context.createGain();
        o.frequency.value=freq*ratio;
        g.gain.setValueAtTime(amount/(1+i*2),t);
        g.gain.exponentialRampToValueAtTime(.0001,t+duration);
        o.connect(g);g.connect(output);o.start();o.stop(t+duration);
      });
    }catch(e){ /* A missing synthesizer does not disable recorded speech. */ }
  }

  function silenceBreath(){
    if(breath){breath.stop();breath=null;}
  }
  // A short exhale behind the listener. Never mask a recorded clue.
  function exhale(){
    if(!context || !output || !enabled || !active || document.hidden || !cue.paused)return;
    try{
      const length=2.4, t=context.currentTime;
      const noise=context.createBuffer(1,Math.floor(context.sampleRate*length),context.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
      source.buffer=noise;
      filter.type='bandpass';filter.Q.value=1.6;
      filter.frequency.setValueAtTime(1450,t);
      filter.frequency.exponentialRampToValueAtTime(420,t+length);
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(.105,t+.55);
      gain.gain.linearRampToValueAtTime(.035,t+1.4);
      gain.gain.linearRampToValueAtTime(0,t+length);
      source.connect(filter);filter.connect(gain);gain.connect(output);
      breath=source;
      source.onended=()=>{if(source===breath)breath=null;};
      source.start();
    }catch(e){ /* Visual reflection remains available. */ }
  }
  const arrivals={3:'rain',5:'knocks',6:'echo',7:'manager',9:'rain',10:'message',11:'door'};
  // Keys pair the zero-based scene with the selected action.
  const replies={'1:0':'thanks','5:0':'echo','7:1':'shift','10:1':'street'};
  function scene(state,n,pick,bad,shadows){
    const before=pick===null;
    configure(state);
    recording(before?arrivals[n]:replies[n+':'+pick]);
    if(before && n===1)ping('coin');
    if(bad && n!==11)ping('error');
    if(shadows===2 && (bad || (before && [2,4,8].includes(n))))exhale();
  }
  function ending(state,id){
    configure(state);
    recording(['','steps','knocks','door'][id]);
  }
  document.addEventListener('visibilitychange',mix);
  window.addEventListener('pagehide',()=>{away=true;mix();});
  window.addEventListener('pageshow',()=>{away=false;mix();});
  window.laundryAudio={unlock,recording,ping,scene,ending,status,onChange(fn){notify=fn;}};
})();
