const assert=require('node:assert/strict')
const R=require('../web/mountain'),M=require('../web/movement')
function frame(s,m,dx,dy){
 R.step(s,R.stick(dx,dy),1/120)
 M.update(s,m,s.ground,1/120);R.checkRoll(s)
}
for(const [i,l] of R.levels.entries()){
 const s=R.spawn(i)
 assert.equal(typeof s.surface,'function')
 const marks=R.waymarks(s)
 assert(marks.length>0,'missing route dots in '+i)
 for(const [x,y,meters] of marks){
  const face=s.surface(4*x,4*y)
  assert(face&&!face.blocked,'unsupported route dot in '+[i,x,y])
  assert(!l.jumps.some(j=>meters>j.a[3]&&meters<j.b[3]),'dot inside a jump in '+i)
 }
 for(const cp of [0,...l.cp]){
  const start=R.spawn(i,cp),m=M.newRig(start,start.ground)
  assert(m.contacts.every(c=>c.ok),'unsupported checkpoint '+[i,cp])
 }
 const heights=new Set()
 for(const [px,py] of l.path)for(let x=px*4-24;x<=px*4+24;x+=2){
  const c=s.surface(x,py*4)
  if(c)heights.add(Math.round(c.z))
 }
 assert(heights.size>1,'no transverse relief in '+i)
}
// Follow exactly the same line into the first fissure. Abort, turn, or
// keep pushing while the capsule centre remains well within the trail.
function cross(action){
 const s=R.spawn(0),m=M.newRig(s,s.ground)
 let alerts=0,difference=0,peakRoll=0,drops=0
 for(let tick=0;tick<410;tick++){
  const before=m.feet.map(p=>p.slice()),leg=m.swing
  const input=tick<210||action==='push'?[-57,-29]:action==='release'?[0,0]:[58,0]
  frame(s,m,...input)
  if(s.stage==='walk'){
   if(leg)assert.deepEqual(m.feet[1-leg.i],before[1-leg.i],'support boot slid')
   if(m.warning&&!m.warning.ok)alerts++
   for(let i=0;i<2;i++)if(!m.swing||m.swing.i!==i){
    const p=m.feet[i],c=m.contacts[i],xy=M.project(p)
    assert(Math.hypot(xy[0]-c.x,xy[1]-c.y)<1e-6,'projected sole drifted from artwork')
    const face=s.surface(...xy)
    assert(face&&!face.blocked&&Math.abs(p[2]-M.terrainZ(s,p[0],p[1],face.z))<1e-6)
   }
   difference=Math.max(difference,Math.abs(m.contacts[1].z-m.contacts[0].z))
   peakRoll=Math.max(peakRoll,Math.abs(m.pose.h1[2]-m.pose.h0[2]))
  }else if(s.stage==='fall'){
   assert(s.ground(s.x,s.y).ratio<.75)
   if(m.rag&&m.pose.hip[2]<M.world(s.x,s.y)[2]-35)drops++
  }
  if(s.stage==='lost')break
 }
 assert(alerts>0&&difference>=7&&peakRoll>1)
 if(action==='push')assert(drops>0&&s.falls===1&&s.stage==='lost')
 else assert(s.stage==='walk'&&s.falls===0&&m.contacts.every(c=>c.ok))
 return s
}
const saved=cross('release'),turned=cross('turn')
assert(turned.walked>saved.walked+60)
cross('push')
const stream=R.spawn(1)
// A short crossing may stop on either end of the long takeoff slab.
for(const [x,y] of [[255,176],[264,172],[270,169]]){
 assert.equal(R.atLip({...stream,x:x*4,y:y*4}),stream.l.jumps[0])
}
assert.equal(R.atLip({...stream,x:340*4,y:193*4}),undefined)
assert(!stream.contact(300*4,184*4,0).ok)
// Same y, different faces. Water and a tall vertical face must never
// acquire a floor just because the old route passed through them.
assert(stream.contact(340*4,193*4,0).ok)
assert.equal(stream.surface(324*4,193*4),null)
assert.equal(stream.surface(340*4,201*4),null)
const start=R.spawn(0)
assert(start.contact(189*4,655*4,0).blocked)
assert(start.contact(181*4,642*4,0).ok)
assert.equal(start.surface(154*4,663*4),null)
assert.equal(R.spawn(8).surface(335*4,115*4),null)
// The 64.6 m turn has a climb to screen-left/up followed by a horizontal
// traverse. Holding toward solid rock must allow the player to turn late.
function caveTurn(angle,hold){
 const s=R.spawn(2,4),m=M.newRig(s,s.ground)
 let wall=0,rim=0
 for(const [degrees,ticks] of [[angle,hold],[10,168]]){
  const rad=degrees*Math.PI/180
  for(let i=0;i<ticks&&s.stage==='walk';i++){
   frame(s,m,-59*Math.cos(rad),-59*Math.sin(rad))
   wall=Math.max(wall,s.brace);rim=Math.max(rim,s.rim)
   if(s.stage==='walk')assert(m.contacts.every(c=>c.ok&&!c.blocked))
  }
 }
 return {s,wall,rim}
}
for(const angle of [50,55,60,65,70]){
 for(const hold of [264,288,312,336]){
  const {s,wall}=caveTurn(angle,hold)
  assert(s.stage==='walk'&&s.meters>66&&wall>.5,'inner turn '+[angle,hold,s.meters])
 }
}
for(const angle of [0,15,25,30]){
 const {s,rim}=caveTurn(angle,336)
 assert(s.stage==='fall'&&rim>0,'outer edge '+angle)
}
const cave=R.spawn(2)
assert(cave.contact(530*4,118*4,0).blocked)
for(const jump of cave.l.jumps){
 const [a,b]=[jump.a,jump.b]
 assert.equal(cave.surface(2*(a[0]+b[0]),2*(a[1]+b[1])),null)
}
console.log('Cave bend, wall-side footing, exposed edge and two open gaps passed.')
// At each ledge drive the same distance toward the wall and toward the void.
// The inside changes with the artwork, including at the 105.7 m switchback.
for(const [level,point,x,y] of [
 [0,19,59,0],[2,4,0,-59],[3,17,59,0],[4,6,-59,0],[5,3,-42,-42],
 [6,3,0,-59],[7,6,42,-42],[8,6,0,-59],[9,3,0,-59]
]){
 for(const side of [1,-1]){
  const s=R.spawn(level,point),m=M.newRig(s,s.ground)
  let brace=0,rim=0
  for(let i=0;i<170&&s.stage==='walk';i++){
   frame(s,m,side*x,side*y)
   brace=Math.max(brace,s.brace);rim=Math.max(rim,s.rim)
  }
  if(side===1)assert(s.stage==='walk'&&brace>=.75,'lost wall support in '+s.l.name)
  else assert(s.stage==='fall'&&rim>=.5,'protected open edge in '+s.l.name)
 }
}
// The stream uses release-to-jump. Stop against the bank, but allow a miss
// over open water even when the player started on a bank.
function bankStep(dy){
 const s=R.spawn(1),m=M.newRig(s,s.ground)
 assert(R.launch(s,R.stick(0,dy)))
 for(let i=0;i<180&&s.bound;i++)frame(s,m,0,0)
 return s
}
const bank=bankStep(-59)
assert.equal(bank.stage,'walk')
assert(R.streamTarget(bank,R.stick(0,-59)).wall)
assert.equal(R.launch(bank,R.stick(0,-59)),false)
assert(!bank.bound&&bank.falls===0)
assert.equal(bankStep(59).stage,'fall')
console.log('Wall and exposed side comparisons passed in all ten levels.')
console.log('Projected contact, uneven footing, locked boots, hip roll, rock wall, void, turning and fall passed.')
