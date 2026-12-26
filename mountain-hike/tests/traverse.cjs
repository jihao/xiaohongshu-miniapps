const R=require('../web/mountain'),M=require('../web/movement')
const assert=require('node:assert/strict')
const dt=1/120
function run(level,alt=false){
 const s=R.spawn(level),m=M.newRig(s,s.ground)
 const path=s.l.path.slice()
 if(alt){const [a,b]=s.l.fork;path.splice(a,b-a+1,...s.l.routes[1])}
 let i=1,air=0,jumps=0,held=0
 for(let t=0;t<120*90;t++){
  const x=s.x/4,y=s.y/4
  if(Math.hypot(path[i][0]-x,path[i][1]-y)<4&&i<path.length-1)i++
  const lip=R.atLip(s)
  if(lip)i=lip.index+1
  if(s.leap&&s.stage==='walk')i=Math.max(i,s.leap.index+2)
  const a=Math.atan2(path[i][1]-y,path[i][0]-x)
  const input=level===6&&s.wind>.45?R.stick(0,0):R.stick(Math.cos(a)*59,Math.sin(a)*59)
  R.step(s,input,dt)
  M.update(s,m,s.ground,dt);R.checkRoll(s)
  if(s.aim&&s.aim.stream){
   if(++held>=84){assert(R.launch(s,input));held=0}
  }else if(s.aim){
   const len=Math.hypot(lip.b[0]-x,lip.b[1]-y)
   const power=30+50*(len/lip.distance-.61)/.80
   jumps++
   assert(R.launch(s,R.stick(power*Math.cos(a),power*Math.sin(a))))
  }
  air=Math.max(air,s.jumpZ)
  if(t%20===0)assert(Object.values(m.pose).every(p=>p.every(Number.isFinite)))
  if(['lost','clear','done'].includes(s.stage))break
 }
 console.log(level+1,alt?'fork':'',s.stage,s.meters.toFixed(2),s.elapsed.toFixed(1),s.steps,Math.round(s.x/4),Math.round(s.y/4),s.reason)
 assert.equal(s.stage,level===9?'done':'clear')
 assert.equal(s.meters,s.l.end)
 assert.equal(jumps,s.l.jumps.length)
 assert(s.elapsed>=30&&s.elapsed<=60)
 if(jumps)assert(air>95)
}
R.levels.forEach((l,i)=>{run(i);if(l.fork)run(i,true)})
function simulate(level,index,input,seconds,onFrame){
 const s=R.spawn(level,index),rig=M.newRig(s,s.ground)
 for(let t=0;t<seconds*120;t++){
  R.step(s,input(s),dt);M.update(s,rig,s.ground,dt);R.checkRoll(s)
  if(onFrame)onFrame(s,rig)
  if(s.stage==='lost')break
 }
 return s
}
const idle=simulate(1,7,()=>R.stick(19,0),1)
assert.equal(idle.walked,0);assert(idle.tilt>.5)
const stream=simulate(1,0,()=>R.stick(58,12),3)
assert(stream.aim.ok&&stream.aim.stream)
assert.deepEqual([stream.x,stream.y,stream.steps,stream.walked,stream.falls],[112,552,0,0,0])
assert(!R.launch(stream,R.stick(10,0)))
assert(!stream.aim&&!stream.bound)
const missWater=simulate(1,7,()=>R.stick(0,60),4,s=>{
 if(s.aim)assert(R.launch(s,R.stick(0,60)))
})
assert.equal(missWater.stage,'lost')
let hitWall=false
const stopped=simulate(2,4,()=>R.stick(0,-52),2,s=>{if(s.wall)hitWall=true})
assert(hitWall&&stopped.stage==='walk'&&stopped.y/4>=140)
assert.equal(simulate(2,4,()=>R.stick(0,52),3).stage,'lost')
const miss=simulate(8,8,()=>R.stick(60,0),6,s=>{
 if(s.aim)assert(R.launch(s,R.stick(41,0)))
})
assert.equal(miss.stage,'lost');assert.equal(miss.cp,8)
let sawSlip=false,rolled=false
const skid=simulate(5,0,s=>R.stick(-32,79),4,(s,m)=>{
 if(s.stage==='slip')sawSlip=true
 if(m.rag&&m.rolling)rolled=true
})
assert(sawSlip&&rolled)
const save=simulate(5,0,s=>s.saves?R.stick(0,0):s.stage==='slip'?R.stick(-19*s.slipDir,-14):R.stick(-32,79),4)
assert.equal(save.saves,1)
console.log('Inner ring, walls, falls, short jump, roll and balance recovery passed.')
