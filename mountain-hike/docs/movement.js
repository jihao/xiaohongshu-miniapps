// Joint positions are in world space. A boot stays planted there even while
// the camera, the hips and the scale of the hiker are changing.
const HikeMotion = (() => {
const {sin,cos,sqrt,hypot,abs,max,min,PI,atan2,exp}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]]
const sub=(a,b)=>add(a,b,-1),mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mag=a=>hypot(...a)
const unit=a=>mul(a,1/(mag(a)||1)),blend=(a,b,t)=>add(a,sub(b,a),t)
const up=[0,0,1], signs=[-1,1], dz=.83, dy=.71
const project=p=>[p[0],p[1]*dy-p[2]*dz]
// The lower rim, upper rim and rise of each stone, in the local artwork scale.
// The inverse is piecewise linear, so each joint can query the same ground.
const risers=[[1127,1105,13],[1047,1024,14],[989,979,6],[947,918,17],
 [885,859,16],[829,815,8],[799,783,10]]
function height(y){
 let z=(1965-y)*.185
 for(const [low,high,h] of risers)z+=h*clamp((low-y)/(low-high))
 return z
}
function world(x,y,z=0){
 const h=height(y)
 return [x,(y+dz*h)/dy,h+z]
}
const profile=[2350,...risers.flatMap(r=>r.slice(0,2)),-200].map(y=>world(0,y))
function floorZ(y){
 let j=1
 while(j<profile.length-1&&profile[j][1]>y)j++
 const a=profile[j-1],b=profile[j]
 return mix(a[2],b[2],(y-a[1])/(b[1]-a[1]))
}
const mapY=p=>p[1]*dy-floorZ(p[1])*dz
const size=g=>clamp((g.width+36)/80,.637,1.06)
function ik(a,b,L,pole){
 const axis=unit(sub(b,a)),perp=sub(pole,mul(axis,dot(axis,pole)))
 return add(blend(a,b,.5),unit(perp),sqrt(max(0,L*L-dot(sub(b,a),sub(b,a))*.25)))
}
function newRig(s,ground){
 const k=size(ground(s.x,s.y))
 const m={k,angle:0,turn:0,feet:signs.map(j=>world(s.x+j*7*k,s.y)),swing:null,
   next:1,travel:0,x:s.x,y:s.y,phase:0,velocity:0,mode:'walk',packV:[0,0,0],
   z:42*k,grip:0,recover:0,particles:[],impacts:0,drop:0,quiet:0}
 m.pose=pose(s,m,ground,0)
 return m
}
function landing(s,m,j,ground,stay){
 const k=m.k,h=m.angle,side=7*k*j,predict=stay?0:clamp(11*k/(m.velocity||1),.09,.16)
 let x=s.x+cos(h)*side+s.vx*predict,y=s.y+sin(h)*side*dy+s.vy*predict
 // Never stop a foot on a painted vertical face. Step up to the lip or
 // pause at its base until the advancing body can reach the tread.
 for(const [lo,hi] of risers)if(y<lo+2&&y>hi-2){
  const over=y<(lo+hi)*.5
  y=over?hi-2:lo+2
 }
 const g=ground(x,y)
 return world(clamp(x,g.mid-g.width+2,g.mid+g.width-2),y)
}
function gait(s,m,ground,dt){
 const v=hypot(s.vx,s.vy),k=m.k
 m.velocity=v
 const moved=hypot(s.x-m.x,s.y-m.y)
 m.x=s.x;m.y=s.y;m.travel+=moved
 const g=ground(s.x,s.y)
 if(v>3&&moved>.002){
  let goal=atan2(s.vx,-s.vy)
  // Keep the shoulders turned uphill when sidestepping across the slope.
  if(abs(s.vx)>abs(s.vy)*1.4)goal=Math.sign(s.vx)*1.13
  const diff=atan2(sin(goal-m.angle),cos(goal-m.angle))
  m.turn=clamp(diff*10,-7,7)
  m.angle+=m.turn*dt
 }else m.turn*=exp(-dt*12)
 const stopped=v<4||moved<.002
 const targets=signs.map(j=>landing(s,m,j,ground,stopped))
 const distances=targets.map((t,i)=>mag(sub(t,m.feet[i])))
 if(!m.swing){
  let i=m.next
  if(stopped||distances[1-i]>distances[i]+16*k)i=distances[1]>distances[0]?1:0
  if(distances[i]>(stopped?3:8)*k && (stopped||m.travel>min(10*k,4+.065*v))){
   const rise=targets[i][2]-m.feet[i][2]
   m.swing={i,start:m.feet[i],target:targets[i],t:0,duration:stopped?.19:
    clamp((g.stairs?20:17)*k/max(v,1),.16,.34),high:abs(rise)>6.5}
   m.travel=0
  }
 }
 const leg=m.swing
 if(leg){
  leg.t=min(1,leg.t+dt/leg.duration)
  const t=leg.t,i=leg.i
  if(t<.56&&!stopped){
   leg.target=blend(leg.target,targets[i],1-exp(-dt*14))
   if(abs(leg.target[2]-leg.start[2])>6.5)leg.high=true
  }
  const high=leg.high
  const foot=blend(leg.start,leg.target,smooth((t-.085)/.84))
  const rise=leg.target[2]-leg.start[2]
  foot[2]=max(floorZ(foot[1]),mix(leg.start[2],leg.target[2],
   smooth(rise>0?t*1.95:(t-.43)*1.8)))+sin(PI*t)*(high?12:6)*k
  m.feet[i]=foot
  m.phase=(i?0:PI)+PI*t
  if(t===1){
   m.feet[i]=leg.target;m.swing=null;m.next=1-i
   const [x,y]=project(leg.target)
   s.trail.push({x,y,t:s.elapsed,side:signs[i],wet:ground(x,y).wet})
   if(s.trail.length>10)s.trail.shift()
   if(high)burst(m,leg.target,4,80)
  }
 }
}
// Pelvis follows load transfer. Knee poles point forward in the actual
// direction of travel. The backpack is spring mounted rather than painted on.
function pose(s,m,ground,dt){
 const g=ground(s.x,s.y),k=m.k,h=m.angle
 const forward=[sin(h),-cos(h),0],right=[cos(h),sin(h),0]
 const t=m.swing?.t||0,load=sin(PI*t),weight=(m.swing?.i? -1:1)*load
 const uphill=clamp(-s.vy/48,-1,1),cross=abs(sin(h))
 const slip=s.stage==='slip'?smooth(s.age/.25):0, stumble=slip*s.slipDir
 const lift=m.swing?.high?1:0
 let center=world(s.x,s.y)
 const avg=blend(m.feet[0],m.feet[1],.5)
 let hip=blend(center,avg,.32)
 hip=add(hip,right,k*weight*3.4)
 hip[0]+=k*(s.tilt*3-6*stumble)
 hip[1]-=k*s.pitch*3
 const want=42+load*2-4*lift*(1-t)-slip*(10+4*sin(9*s.age))-m.recover*14
 m.z=mix(m.z,want*k,dt?1-exp(-dt*24):1)
 hip[2]=center[2]+m.z
 for(let i=0;i<2;i++){
  const root=add(hip,right,k*6*signs[i]),f=m.feet[i]
  const r2=(root[0]-f[0])**2+(root[1]-f[1])**2
  hip[2]=min(hip[2],f[2]+k*4+sqrt(max((24*k)**2,(44*k)**2-r2)))
 }
 const bend=(4+uphill*(g.stairs?9:5)+load*lift*5+7*m.recover)*k
 const axis=unit([forward[0]*bend+k*(s.tilt*9-9*stumble),forward[1]*bend-s.pitch*9*k,31*k])
 const chest=add(hip,axis,32*k),head=add(add(chest,axis,15*k),forward,2*k)
 const packAnchor=add(add(blend(hip,chest,.6),forward,-11*k),up,2*k)
 if(!m.pack)m.pack=packAnchor
 m.packV=add(mul(m.packV,exp(-dt*17)),sub(packAnchor,m.pack),dt*240)
 m.pack=add(m.pack,m.packV,dt)
 const p={hip,chest,head,pack:m.pack}
 for(let i=0;i<2;i++){
  const j=signs[i],active=m.swing?.i===i?load:0
  const root=add(hip,right,5.8*k*j),f=m.feet[i]
  const ankle=add(f,up,4*k)
  const knee=ik(root,ankle,22*k,add(forward,right,(.25+active*.4)*j))
  const toe=add(add(ankle,forward,8*k),up,(-3+active*4)*k)
  toe[2]=max(toe[2],floorZ(toe[1])+1*k)
  const swing=cos(m.phase)*j*clamp(m.velocity/42)*11
  const widen=(g.narrow?9:1)+abs(s.tilt)*6+cross*5+slip*13
  let shoulder=add(chest,right,10.5*k*j)
  shoulder=add(shoulder,forward,(swing*.17-m.turn*.38*j)*k)
  shoulder[2]+=k*j*(s.tilt*3+weight)
  const reach=clamp((widen+7)/35)
  let hand=add(shoulder,right,j*k*min(32,widen+4))
  hand=add(hand,forward,k*(swing+3+uphill*4))
  hand[2]+=k*(-30+reach*16+abs(swing)*.31+slip*(15+sin(s.age*14+j)*13))
  hand=add(shoulder,mul(unit(sub(hand,shoulder)),min(34*k,mag(sub(hand,shoulder)))))
  const elbow=ik(shoulder,hand,17*k,add(mul(forward,-1),right,j*.72))
  Object.assign(p,{['h'+i]:root,['k'+i]:knee,['a'+i]:ankle,['t'+i]:toe,
   ['s'+i]:shoulder,['e'+i]:elbow,['w'+i]:hand})
 }
 return p
}
function burst(m,p,n,strength){
 for(let i=0;i<n;i++){
  const t=i*2.4+m.impacts
  m.particles.push({p:p.slice(),v:[cos(t)*strength*.6,sin(t)*strength*.5,strength*(.5+.11*(i%5))],life:.28+(i%5)*.049})
 }
}
// Articulated fall. Project distance constraints after the free flight of
// each joint. The pack, palms and soles have independent contact and friction.
function tumble(s,m,ground){
 const flight=s.stage==='fall',g=ground(s.x,s.y),k=m.k
 const rolling=flight||g.stairs||(!g.wet&&g.slope&&abs(s.tilt)>.5)
 const sign=s.slipDir||1
 m.rolling=rolling
 m.release={x:s.x,y:s.y}
 const bodies={},links=[]
 const origin=m.pose.hip
 for(const [key,p] of Object.entries(m.pose)){
  const core=key==='hip'||key==='chest',type=key[0]
  const mass=core?5:key==='head'?2.1:key==='pack'?2.4:type==='w'||type==='t'?.5:1.4
  const radius=(core?10:key==='head'?11:key==='pack'?9:type==='t'?2.5:4)*k
  const r=sub(p,origin)
  const omega=rolling?(flight?4.85:9):1.25
  const lateral=flight?2.85:sign*(rolling?1.9:.47)
  const v=[(flight?max(75,m.vx||0):s.vx*.4)+lateral*r[2],
    (flight?22:rolling?110:89)+omega*r[2],-lateral*r[0]-omega*r[1]+(rolling&&!flight?30:-30)]
  if(type==='w'||type==='e'){v[1]+=40;v[2]-=90}
  if(type==='a'||type==='t'){v[1]+=rolling?50:145;v[2]+=key.endsWith('0')?0:45}
  if(key==='pack')v[2]+=38
  bodies[key]={p:p.slice(),v,radius,inv:1/mass,key}
 }
 function link(a,b,lo,hi=lo,stiff=1){
  links.push({a:bodies[a],b:bodies[b],lo:lo*k,hi:hi*k,stiff})
 }
 link('hip','chest',31);link('chest','head',15);link('hip','head',39,46)
 link('chest','pack',15,19,.55);link('hip','pack',18,25,.5);link('head','pack',22,36,.55)
 link('s0','s1',21);link('h0','h1',11.6)
 link('s0','h1',34.8);link('s1','h0',34.8)
 for(let i=0;i<2;i++){
  const H='h'+i,K='k'+i,A='a'+i,T='t'+i,S='s'+i,E='e'+i,W='w'+i
  link('hip',H,5.8);link('chest',S,10.5);link(S,H,32.4)
  link('head',S,17,20);link('pack',S,16,23,.65)
  link(H,K,22);link(K,A,22);link(A,T,8.2);link(K,T,20,28)
  link(S,E,17);link(E,W,17);link(S,W,10,rolling&&!flight?27:33.9);link(H,A,13,rolling&&!flight?32:43.8)
  // Soft joint stops. A bent leg may tuck under but cannot pass through the torso.
  link('chest',K,19,54,.72);link('head',K,21,69,.8);link('hip',W,12,67,.6)
  link('hip',A,15,47,.72);link('head',W,14,52,.67);link('chest',E,14,29)
  link('pack',K,18,48,.65);link('chest',A,19,77)
 }
 link('k0','k1',9,44);link('a0','a1',8,65)
 m.rag={bodies,links,nodes:Object.values(bodies),time:0}
}
function simulate(s,m,ground,dt){
 const r=m.rag,flight=s.stage==='fall'||s.stage==='lost'
 r.time+=dt
 let hard=0,point=null
 for(const n of r.nodes){
  n.before=n.p.slice()
  n.v[2]-=dt*890
  n.p=add(n.p,n.v,dt)
  n.floor=false
 }
 for(let iter=0;iter<9;iter++){
  for(const {a,b,lo,hi,stiff} of r.links){
   const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],dz=b.p[2]-a.p[2]
   const len=hypot(dx,dy,dz)||.0001
   const correction=(1-clamp(len,lo,hi)/len)*stiff/(a.inv+b.inv)
   if(!correction)continue
   const A=a.inv*correction,B=b.inv*correction
   a.p[0]+=dx*A;a.p[1]+=dy*A;a.p[2]+=dz*A
   b.p[0]-=dx*B;b.p[1]-=dy*B;b.p[2]-=dz*B
  }
  for(const n of r.nodes){
   const p=n.p,z=floorZ(p[1])
   if(p[2]>=z+n.radius)continue
   const y=dy*p[1]-dz*z,g=ground(p[0],y)
   if(flight&&(s.air>.23||g.u>1))continue
   const grad=(floorZ(p[1]-1)-floorZ(p[1]+1))*.5
   const depth=(z+n.radius-p[2])/(1+grad*grad)
   p[2]+=depth;p[1]+=depth*grad
   n.floor=true;n.grad=grad;n.wet=g.wet
   if(!flight)p[0]=max(g.mid-g.width+n.radius,p[0])
  }
 }
 for(const n of r.nodes){
  const w=mul(sub(n.p,n.before),1/dt)
  if(n.floor){
   const normal=unit([0,n.grad,1]),impact=max(0,-dot(n.v,normal))
   if(impact>hard){hard=impact;point=n.p}
   const bounce=impact>55?impact*(n.key==='pack'?.26:.12):0
   const tangent=add(w,normal,-dot(w,normal))
   const drag=(m.rolling?(n.wet?.25:1.12):(n.wet?.078:.28))*(n.key[0]==='w'?1.6:1)
   n.v=add(mul(tangent,max(0,1-drag*impact/max(1,mag(tangent)))),normal,bounce)
  }else n.v=mul(w,exp(-dt*(flight?.14:.42)))
  m.pose[n.key]=n.p.slice()
 }
 if(hard>63&&s.elapsed-(m.hit||-1)>.088){
  m.hit=s.elapsed;m.impacts++;m.shake=clamp(hard/220)*3.1;burst(m,point,7,90)
 }
 if(!flight){
  const hip=r.bodies.hip.p
  const y=mapY(hip),g=ground(hip[0],y)
  // Use the actual pelvis contact path for recovery and edge checks.
  s.x=clamp(hip[0],g.mid-g.width*.86,g.mid+g.width)
  s.y=min(y,1976)
 }
}
function update(s,m,ground,dt){
 const g=ground(s.x,s.y),fall=s.stage==='fall'||s.stage==='lost',loose=fall||s.stage==='slide'
 m.shake=(m.shake||0)*exp(-dt*19)
 m.particles=m.particles.filter(p=>{
  p.life-=dt;p.v[2]-=dt*520;p.p=add(p.p,p.v,dt);return p.life>0
 })
 if(loose){
  if(!m.rag)tumble(s,m,ground)
  if(fall&&m.mode==='slide'){
   for(const n of m.rag.nodes)n.v[0]+=94
  }
  simulate(s,m,ground,dt)
 }else{
  if(m.rag){
   m.short=false;m.from=m.pose;m.rag=null;m.recover=1;m.velocity=0;m.packV=[0,0,0]
   m.feet=signs.map(j=>world(s.x+j*7*m.k,s.y));m.swing=null;m.z=24*m.k
   m.x=s.x;m.y=s.y;m.pack=null;m.angle=0
  }
  m.recover=max(0,m.recover-dt/(m.short?.48:.68))
  m.k=mix(m.k,size(g),1-exp(-dt*6))
  if(s.stage==='slip'){
   const index=s.slipDir===1?1:0
   if(m.mode!=='slip'){
    m.slipStart=m.feet[index];m.brace=m.feet[1-index]
    m.swing=null;burst(m,m.slipStart,8,85)
   }
   const t=smooth(s.age/.4),j=s.slipDir
   m.feet[index]=blend(m.slipStart,world(s.x+j*20*m.k,s.y+13*m.k),t)
   m.feet[1-index]=blend(m.brace,world(s.x-j*9*m.k,s.y-5*m.k),smooth((s.age-.23)/.22))
   m.x=s.x;m.y=s.y
  }else{
   if(m.mode==='slip'){m.short=true;m.from=m.pose;m.recover=.55;m.travel=20}
   gait(s,m,ground,dt)
  }
  const p=pose(s,m,ground,dt)
  if(m.from){
   const t=1-m.recover/(m.short?.55:1)
   // Tuck the feet first. The planted palm stays down while the pelvis rises.
   for(const key in p){
    const lower=/^[kat][01]$/.test(key),brace=/^[ew][01]$/.test(key)
    const phase=m.short?t:lower?t*1.8:brace?(t-.25)/.75:t*1.2
    p[key]=blend(m.from[key],p[key],smooth(phase))
    if(!m.short&&key==='head')p[key][2]+=sin(PI*t)*m.k*8
   }
   if(!m.recover)m.from=null
  }
  m.pose=p
 }
 m.vx=s.vx;m.mode=s.stage
}
return {newRig,update,project,world,floorZ,risers}
})()
if(typeof module!=='undefined')module.exports=HikeMotion
