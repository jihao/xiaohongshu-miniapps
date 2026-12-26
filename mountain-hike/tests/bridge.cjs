const assert=require('node:assert/strict')
const R=require('../web/mountain'),M=require('../web/movement')
const dt=1/120,stop=R.stick(0,0)
// Aim only at the next visible dot, changing direction every 300 ms.
// Offset each start by half a second to sample a full six-second gust cycle.
function trek(cp,power,phase,wait=true,whole=false){
 const s=R.spawn(6,cp),m=M.newRig(s,s.ground)
 const dots=R.waymarks(s)
 function frame(input){
  R.step(s,input,dt);M.update(s,m,s.ground,dt);R.checkRoll(s)
 }
 for(let i=0;i<phase*120;i++)frame(stop)
 let input=stop
 for(let i=0;i<120*75;i++){
  if(i%36===0){
   const q=dots.find(q=>q[2]>s.meters+.16)||s.l.finish
   const angle=Math.atan2(q[1]-s.y/4,q[0]-s.x/4)
   input=wait&&s.wind>.18?stop:R.stick(power*Math.cos(angle),power*Math.sin(angle))
  }
  frame(input)
  if(s.stage==='fall')return false
  if(whole?s.stage==='clear':s.cp>=6)return true
 }
 return false
}
for(const power of [59,67,69,72]){
 const passed=Array.from({length:12},(_,i)=>trek(3,power,i/2)).filter(Boolean).length
 console.log('199.4 m to next checkpoint, radius',power,passed+'/12')
 assert.equal(passed,12)
}
// Check the complete crossing including the bend after the second rest point.
for(let i=0;i<12;i++){
 assert(trek(0,72,i/2,true,true),'full crossing, start phase '+i/2)
}
const watch=R.spawn(6,3),standing=M.newRig(watch,watch.ground)
let firstWind=-1,firstWarning=-1
for(let i=0;i<6*120;i++){
 R.step(watch,stop,dt);M.update(watch,standing,watch.ground,dt);R.checkRoll(watch)
 if(firstWarning<0&&watch.windLead>0)firstWarning=i
 if(firstWind<0&&watch.wind>0)firstWind=i
}
assert(firstWarning>=0&&firstWind-firstWarning>=119)
assert.equal(watch.stage,'walk')
assert.deepEqual([watch.x,watch.y],[147*4,86*4])
// Head for the exposed side. Releasing a quarter second after a red
// foothold must retract the boot. Continuing to push must still fall.
function approachEdge(release){
 const s=R.spawn(6,3),m=M.newRig(s,s.ground)
 let red=-1
 for(let i=0;i<240&&s.stage==='walk';i++){
  R.step(s,release&&red>=0&&i-red>=30?stop:R.stick(42,42),dt)
  M.update(s,m,s.ground,dt);R.checkRoll(s)
  if(red<0&&m.warning)red=i
 }
 assert(red>=0)
 return s.stage
}
assert.equal(approachEdge(true),'walk')
assert.equal(approachEdge(false),'fall')
console.log('Full crossings, gust warning, stop, rescue and exposed edge passed.')
