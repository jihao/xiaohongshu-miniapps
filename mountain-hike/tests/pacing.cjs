const assert=require('node:assert/strict')
const R=require('../web/mountain'),M=require('../web/movement')
const dt=1/120,stop=R.stick(0,0)

// Follow visible white dots and jump markers only. The alternate route
// replaces the middle of the track for navigation, not for collision.
function trial(level,alt,index,perturb){
 const s=R.spawn(level),m=M.newRig(s,s.ground),l=s.l
 const path=l.path.slice()
 if(alt)path.splice(l.fork[0],l.fork[1]-l.fork[0]+1,...l.routes[1])
 const marks=R.waymarks({...s,l:{...l,routes:[path]}})
 for(const {a} of l.jumps)marks.push([a[0],a[1],a[3]])
 marks.push([l.finish[0],l.finish[1],l.end])
 marks.sort((a,b)=>a[2]-b[2])

 // Reproduce the same small steering errors when re-running a test. The
 // stream needs one release per stone instead of continuous steering.
 const stream=level===1
 const power=stream?50+2*index:[50,59,67,72][index%4]
 const cadence=stream?84:[30,36,45][Math.floor(index/4)]
 const jitter=perturb&&stream?2:0,noise=perturb?8:0
 let seed=(index+1)*178129
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 let input=stop,wait=0,aimed=false
 for(let tick=0;tick<120*95;tick++){
  if(!s.bound&&s.stage==='walk'&&wait<=0){
   const lip=R.atLip(s)
   aimed=!!lip
   const target=lip?lip.b:marks.find(q=>q[2]>s.meters+.16)||l.finish
   const dx=target[0]-s.x/4,dy=target[1]-s.y/4
   const r=lip?30+50*(Math.hypot(dx,dy)/lip.distance-.61)/.8:power
   const angle=Math.atan2(dy,dx)+Math.PI/180*random()*(lip||stream?jitter:noise)
   const f=r+(lip?random()*jitter:0)
   input=s.wind>.18?stop:R.stick(f*Math.cos(angle),f*Math.sin(angle))
   wait=cadence
  }
  R.step(s,input,dt);M.update(s,m,s.ground,dt);R.checkRoll(s)
  if(s.stage==='fall')return false
  if(s.stage==='clear'||s.stage==='done')return true
  if(s.stage==='walk'&&!s.bound&&--wait<=0&&s.aim&&(s.aim.stream||aimed)){
   if(!R.launch(s,input))return false
   input=stop
  }
 }
 return false
}
for(const [level,l] of R.levels.entries()){
 for(const alt of l.fork?[false,true]:[false]){
  const results=[false,true].map(perturb=>
   Array.from({length:12},(_,i)=>trial(level,alt,i,perturb)).filter(Boolean).length)
  console.log(l.name,alt?'fork':'main','direct',results[0]+'/12','perturbed',results[1]+'/12')
  assert.equal(results[0],12)
  assert(results[1]>=10,'check steering margin in '+l.name)
 }
}
