'use strict'
// A step is a newly planted sole, including a completed stream crossing.
// A slide may turn into a fall. Let the fall interrupt the smaller reaction.
function hikeSound(button){
 let ctx,enabled=true,voice,lastSpoken=-Infinity,started=false
 const playing=new Set(),clips={}
 const AudioEngine=window.AudioContext||window.webkitAudioContext
 function silence(){
  playing.forEach(node=>node.stop())
  playing.clear();voice=null
 }
 function disable(){
  enabled=false;silence()
  button.disabled=true;button.textContent='声音不可用'
 }
 if(!AudioEngine)disable()
 function unlock(){
  if(!enabled)return
  try{
   if(!ctx){
    ctx=new AudioEngine()
    for(const name of Object.keys(HikeCues)){
     const bytes=Uint8Array.from(atob(HikeCues[name]),x=>x.charCodeAt(0))
     clips[name]=ctx.decodeAudioData(bytes.buffer).catch(()=>null)
    }
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch(e){disable()}
 }
 button.onclick=()=>{
  enabled=!enabled;button.setAttribute('aria-pressed',String(enabled))
  button.textContent=enabled?'声音 开':'声音 关'
  if(!enabled)silence()
  else unlock()
 }
 let serial=0
 function stop(){serial++;silence()}
 function play(name,gain,rate=1,delay=0,talk=false){
  if(!enabled||!ctx||!clips[name])return
  const run=serial
  clips[name].then(buffer=>{
   if(!buffer||run!==serial||!enabled||document.hidden||ctx.state!=='running')return
   const src=ctx.createBufferSource(),vol=ctx.createGain(),at=ctx.currentTime+delay
   if(talk){
    if(voice)voice.stop()
    voice=src
   }
   src.buffer=buffer;src.playbackRate.value=rate
   vol.gain.setValueAtTime(gain,at)
   if(name==='cliff'){
    vol.gain.setValueAtTime(gain,at+.42)
    vol.gain.exponentialRampToValueAtTime(.018,at+buffer.duration/rate)
   }
   src.connect(vol);vol.connect(ctx.destination)
   src.onended=()=>{playing.delete(src);if(voice===src)voice=null}
   playing.add(src);src.start(at)
  })
 }
 function speak(name,volume,delay=0,optional=false){
  if(!enabled||!ctx||(optional&&ctx.currentTime-lastSpoken<5))return
  lastSpoken=ctx.currentTime
  play(name,volume,1,delay,true)
 }
 function update(s,m,stage,steps,landed){
  if(!enabled||!ctx)return
  if(!started&&s.active>0){
   started=true
   if(s.level===0&&!s.steps&&!s.falls)speak('start',.83)
  }
  const water=s.level===1||s.level===2
  if(water&&s.stage==='fall'&&!m.splashed&&(m.entry||s.air>=1.04)){
   m.splashed=true
   play('splash',.9);speak('cold',.78,.1)
  }
  if(s.stage!==stage){
   if(s.stage==='fall'){
    if(!water)speak('cliff',.86)
    return
   }
   if(s.stage==='slide'){
    play('bump',.87,.95,.12);speak(m.rolling?'ouch':'grunt',.88)
   }
   if(s.stage==='slip')play('scuff',.51,.79)
   if(s.stage==='walk'&&stage==='slip')speak('save',.69,.13,true)
   if(s.stage==='done')speak('peak',.95,.12)
  }
  if(s.stage==='jump'&&m.landed&&!landed){
   play('bump',.69,1.18);play('rock',.45,.83,.04)
   speak('across',.74,.18)
  }
  if(s.steps!==steps){
   const g=s.ground(s.x,s.y),wet=s.level===1||g.wet
   const id=g.loose?'grit':wet?'step':s.steps%2?'rock':'step'
   const rate=(wet?1.12:1)+Math.sin(s.steps*2.23)*.075
   play(id,(id==='step'?.42:.29)*(s.level===1?1.3:1),rate)
  }
 }
 return {unlock,stop,update,leap:()=>speak('jump',.7,.06)}
}
