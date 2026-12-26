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
// Terrain is authored in image space. Reconstruct depth along the
// view ray so project(plant(contact)) is exactly the selected image pixel.
let incline=0
function configure(s){incline=s.level===5?.34:s.l.wide?.04:.16}
function world(x,y,z=0){
 const h=(2000-y)*incline+z
 return [x,(y+dz*h)/dy,h]
}
const floorZ=y=>(2000-y*dy)*incline/(1-dz*incline)
const mapY=p=>p[1]*dy-floorZ(p[1])*dz
function terrainZ(s,x,y,contact){
 // Planted joints know which face they touch. Airborne joints cast downward
 // onto the uppermost face in depth, including the sides of raised stones.
 const base=floorZ(y),k=1/(1-dz*incline)
 if(contact!==undefined)return base+contact*k
 for(let r=31;r>=0;r=r===31?18:r-1){
  const z=base+r*k,local=s.l.at(x,dy*y-dz*z)
  if(local>=r)return z
 }
 return -Infinity
}
const size=g=>g.size
function ik(a,b,L,pole){
 const axis=unit(sub(b,a)),perp=sub(pole,mul(axis,dot(axis,pole)))
 return add(blend(a,b,.5),unit(perp),sqrt(max(0,L*L-dot(sub(b,a),sub(b,a))*.25)))
}
function plant(c){return world(c.x,c.y,c.z)}
function stance(s,m,j){
 const a=m.angle
 return s.contact(s.x+cos(a)*j*7*m.k,s.y+sin(a)*j*5*m.k,a)
}
function resetFeet(s,m){
 m.contacts=signs.map(j=>stance(s,m,j))
 m.feet=m.contacts.map(plant)
 m.swing=m.warning=null
 s.crossLoad=s.unsteady=0
}
function newRig(s,ground){
 configure(s)
 const k=size(ground(s.x,s.y))
 const m={k,angle:s.angle,turn:0,next:1,travel:0,x:s.x,y:s.y,phase:0,velocity:0,mode:'walk',packV:[0,0,0],
   z:42*k,roll:0,load:0,grip:0,recover:0,particles:[],impacts:0,drop:0,quiet:0}
 resetFeet(s,m)
 m.pose=pose(s,m,ground,0)
 return m
}
function landing(s,m,i,stay){
 const k=m.k,h=m.angle,side=7*k*signs[i]
 const leg=m.swing,remaining=leg?(1-leg.t)*leg.duration:.19
 const lead=stay?0:min(.28,remaining+.067,24*k/max(1,m.velocity))
 const x=s.x+cos(h)*side+s.vx*lead,y=s.y+sin(h)*side*dy+s.vy*lead
 const c=s.contact(x,y,h)
 // When the inside boot runs into solid rock, take a shorter, narrower
 // step. Never search for a substitute when the intended step is over air.
 if(c.blocked){
  for(const t of [.75,.5,.25]){
   const near=s.contact(mix(s.x,x,t),mix(s.y,y,t),h)
   if(near.ok&&abs(plant(near)[2]-m.feet[1-i][2])<=26*k)return near
   if(!near.blocked)break
  }
 }
 const planted=m.feet[1-i]
 const rise=plant(c)[2]-planted[2]
 if(rise>26*k&&!c.blocked){
  // On a steep step shorten the stride along the chosen heading. No lateral
  // steering: an actual wall or hole still blocks the planned foot.
  const short=s.contact(x-s.vx*lead*.55,y-s.vy*lead*.55,h)
  if(short.ok&&abs(plant(short)[2]-planted[2])<=26*k)return short
  c.blocked=true;c.ok=false
 }
 if(rise< -30*k)c.ok=false
 return c
}
function gait(s,m,ground,dt){
 const v=hypot(s.vx,s.vy),k=m.k
 m.velocity=v
 const moved=hypot(s.x-m.x,s.y-m.y)
 m.x=s.x;m.y=s.y;m.travel+=moved
 const g=ground(s.x,s.y)
 if(v>3&&moved>.002){
  let goal=atan2(s.vx,-s.vy)
  if(abs(s.vx)>abs(s.vy)*1.4)goal=Math.sign(s.vx)*1.31
  if(g.sideways)goal=s.level===4?-1.1:goal+.76
  const diff=atan2(sin(goal-m.angle),cos(goal-m.angle))
  m.turn=clamp(diff*10,-7,7)
  m.angle+=m.turn*dt
 }else m.turn*=exp(-dt*12)
 const stopped=moved<1e-6||(!s.drive&&v<4)
 if(!m.swing){
  const targets=signs.map((j,i)=>landing(s,m,i,stopped))
  const distances=targets.map((c,i)=>mag(sub(plant(c),m.feet[i])))
  let i=m.next
  if(stopped||distances[1-i]>distances[i]+16*k)i=distances[1]>distances[0]?1:0
  if(distances[i]>(stopped?4:8)*k&&(stopped?targets[i].ok:m.travel>min(9*k,3+.05*v))){
   const c=targets[i],target=plant(c)
   m.swing={i,start:m.feet[i],target,c,t:0,duration:stopped?.19:clamp((g.stairs?19:16)*k/max(v,1),.15,.34),
    high:abs(target[2]-m.feet[i][2])>6*k,rest:stopped}
   m.travel=0
  }
 }
 const leg=m.swing
 m.warning=null;s.testing=false
 if(!leg)return
 const i=leg.i,brace=m.feet[1-i]
 if(!leg.rest&&(leg.t<.76||!leg.c.ok)){
  leg.c=landing(s,m,i,stopped);leg.target=plant(leg.c)
  if(abs(leg.target[2]-leg.start[2])>6*k)leg.high=true
 }
 if(!leg.c.ok){
  m.warning=leg.c
  // The first foot tests the void. The other boot stays planted throughout
  // the rescue window. Lifting the thumb draws the foot back to the old stance.
  if(!s.drive||leg.c.blocked){
   leg.c=m.contacts[i];leg.target=leg.start;leg.rest=true
   leg.start=m.feet[i];leg.t=0;leg.duration=.16;leg.high=false
   if(s.drive)s.wall=true
   leg.withdraw=true
   s.vx=s.vy=0;m.x=s.x;m.y=s.y
  }else{
   s.testing=true
   // Project the moving centre of mass toward the unsupported foot.
   // A committed lunge exhausts the single-leg balance window faster.
   const axis=unit([leg.target[0]-brace[0],leg.target[1]-brace[1],0])
   const mass=blend(m.pose.hip,m.pose.chest,.57)
   const reach=dot(sub(mass,brace),axis)/k
   leg.exposed=(leg.exposed||0)+dt*clamp(.72+reach/42,.68,1.6)
   leg.t=min(leg.t,.69)
   const rescue=(s.level===6?.48:.42)+.16*s.brace-.08*s.rim
   if(leg.exposed>rescue||hypot(s.x-brace[0],s.y-mapY(brace))>37*k){
    m.feet[i]=add(leg.target,up,-10*k)
    s.miss(leg.c.x,leg.c.y)
    s.fallX=clamp((leg.c.x-brace[0])*3,-105,105)
    return
   }
  }
 }
 leg.t=min(1,leg.t+dt/leg.duration)
 if(leg.withdraw){
  const factor=1-exp(-dt*16)
  s.x=mix(s.x,brace[0],factor);s.y=mix(s.y,mapY(brace),factor)
  m.x=s.x;m.y=s.y
 }
 const t=leg.t,high=leg.high
 const foot=blend(leg.start,leg.target,smooth((t-.085)/.84))
 const rise=leg.target[2]-leg.start[2]
 const floor=terrainZ(s,foot[0],foot[1])
 foot[2]=max(floor,mix(leg.start[2],leg.target[2],smooth(rise>0?t*1.95:(t-.43)*1.8)))+sin(PI*t)*(high?12:6)*k
 m.feet[i]=foot
 m.phase=(i?0:PI)+PI*t
 if(t===1){
  m.feet[i]=leg.target;m.swing=null;m.next=1-i
  if(leg.c===m.contacts[i])return
  m.contacts[i]=leg.c
  const [x,y]=project(leg.target)
  s.steps++
  s.trail.push({x,y,t:s.elapsed,side:signs[i],wet:ground(leg.c.x,leg.c.y).wet})
  if(s.trail.length>10)s.trail.shift()
  if(high||g.loose)burst(m,leg.target,g.loose?6:3,g.loose?65:45)
 }
}
// Pelvis follows load transfer. Knee poles point forward in the actual
// direction of travel. The backpack is spring mounted rather than painted on.
function pose(s,m,ground,dt){
 const g=ground(s.x,s.y),k=m.k,h=m.angle
 const forward=[sin(h),-cos(h),0],right=[cos(h),sin(h),0]
 const t=m.swing?m.swing.t:0,load=sin(PI*t),weight=(m.swing&&m.swing.i? -1:1)*load
 const uphill=clamp(-s.vy/48,-1,1),cross=abs(sin(h))
 const slip=s.stage==='slip'?smooth(s.age/.25):0, stumble=slip*s.slipDir
 const probe=s.testing?smooth((m.swing.exposed||0)/.27):0
 const lift=m.swing&&m.swing.high?1:0
 let center=world(s.x,s.y)
 const avg=blend(m.feet[0],m.feet[1],.5)
 // Weight transfers from two stationary contacts to the single support
 // leg before lift-off. A high swinging knee never pulls the torso into the air.
 const contacts=m.contacts.map(plant),both=blend(contacts[0],contacts[1],.5)
 const support=m.swing?contacts[1-m.swing.i]:both
 const diff=contacts[1][2]-contacts[0][2]
 const spread=clamp(diff/(18*k),-1,1)
 const response=dt?1-exp(-dt*22):1
 m.roll=mix(m.roll,spread*(1-.72*load),response)
 const force=blend(both,support,load)
 const normal=s.stage==='walk'&&!s.aim
 const grip=m.swing?m.contacts[1-m.swing.i].grip:min(m.contacts[0].grip,m.contacts[1].grip)
 const imbalance=normal?clamp((center[0]-force[0])/(30*k),-1,1):0
 s.crossLoad=normal?imbalance*.17-m.roll*cos(h)*.14:0
 s.unsteady=normal?(.3*(1-grip)+abs(m.roll)*.12+abs(imbalance)*.08)*clamp(m.velocity/65):0
 const base=normal?force[2]:center[2]
 m.base=mix(m.base===undefined?base:m.base,base,response)
 let hip=blend(center,avg,.32)
 if(normal)hip=blend(hip,force,.12+.21*load)
 hip=add(hip,right,m.roll*k*2)
 hip=add(hip,right,k*weight*3.4)
 hip[0]+=k*(s.tilt*3-6*stumble)
 hip[1]-=k*s.pitch*3
 const airborne=s.stage==='jump'||!!s.bound
 const tuck=airborne?sin(PI*clamp(s.bound?s.bound.time/s.bound.flight:(s.age-.15)/.66)):0
 const crouch=s.bound?clamp(1-s.bound.time*5)*.6:airborne?(s.age<.15?1:clamp(1-(s.age-.15)*8)+clamp(1-abs(s.age-.85)*5)):s.aim?.72:0
 const want=42-7*probe-14*crouch-13*g.crouch+load*2-4*lift*(1-t)-slip*(10+4*sin(9*s.age))-m.recover*14
 m.z=mix(m.z,want*k,dt?1-exp(-dt*24):1)
 hip[2]=m.base+m.z-abs(m.roll)*4*k
 for(let i=0;i<2;i++){
  const root=add(hip,right,k*6*signs[i]),f=m.feet[i]
  const r2=(root[0]-f[0])**2+(root[1]-f[1])**2
  hip[2]=min(hip[2],f[2]+k*4+sqrt(max((24*k)**2,(44*k)**2-r2)))
 }
 const bend=(4+g.crouch*21+crouch*13+tuck*8+uphill*(g.stairs?9:5)+load*lift*5+7*m.recover)*k
 const counter=weight*(3.5+4*probe)-m.roll*5
 const axis=unit([forward[0]*bend+k*(s.tilt*9-9*stumble+right[0]*counter),
   forward[1]*bend+k*(right[1]*counter-s.pitch*9),31*k])
 const chest=add(hip,axis,32*k),head=add(add(chest,axis,15*k),forward,2*k)
 const packAnchor=add(add(blend(hip,chest,.6),forward,-11*k),up,2*k)
 if(!m.pack)m.pack=packAnchor
 m.packV=add(mul(m.packV,exp(-dt*17)),sub(packAnchor,m.pack),dt*240)
 m.pack=add(m.pack,m.packV,dt)
 const slack=sub(m.pack,packAnchor)
 if(mag(slack)>5*k)m.pack=add(packAnchor,unit(slack),5*k)
 const p={hip,chest,head,pack:m.pack}
 for(let i=0;i<2;i++){
  const j=signs[i],active=m.swing&&m.swing.i===i?load:0
  const root=add(add(hip,right,5.8*k*j),up,j*m.roll*2.6*k),f=m.feet[i]
  const ankle=add(add(f,up,(4+tuck*(i?18:12))*k),forward,j*tuck*15*k)
  const knee=ik(root,ankle,22*k,add(forward,right,(.25+active*.4)*j))
  const toe=add(add(ankle,forward,8*k),up,(-3+active*4)*k)
  toe[2]=max(toe[2],min(ankle[2]+3*k,terrainZ(s,toe[0],toe[1])+k))
  const swing=cos(m.phase)*j*clamp(m.velocity/42)*11+tuck*(i?25:-16)-crouch*12
  const widen=probe*15+(g.narrow?9:1)+abs(s.tilt)*6+abs(m.roll)*10+cross*5+slip*13
  let shoulder=add(chest,right,10.5*k*j)
  shoulder=add(shoulder,forward,(swing*.17-m.turn*.38*j)*k)
  shoulder[2]+=k*j*(s.tilt*3+weight)
  const reach=clamp((widen+7)/35)
  let hand=add(shoulder,right,j*k*min(32,widen+4))
  hand=add(hand,forward,k*(swing+3+uphill*4))
  hand[2]+=k*(tuck*(i?38:19)-30+reach*16+abs(swing)*.31+slip*(15+sin(s.age*14+j)*13))
  hand=add(shoulder,mul(unit(sub(hand,shoulder)),min(34*k,mag(sub(hand,shoulder)))))
  const elbow=ik(shoulder,hand,17*k,add(mul(forward,-1),right,j*.72))
  Object.assign(p,{['h'+i]:root,['k'+i]:knee,['a'+i]:ankle,['t'+i]:toe,
   ['s'+i]:shoulder,['e'+i]:elbow,['w'+i]:hand})
 }
 if(airborne){
  for(const key in p)p[key]=add(p[key],up,s.jumpZ)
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
  const lateral=flight?(s.fallX<0?-2.85:2.85):sign*(rolling?1.9:.47)
  const v=[(flight?s.fallX+(m.vx||0)*.5:s.vx*.4)+lateral*r[2],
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
   const p=n.p,z=terrainZ(s,p[0],p[1])
   if(p[2]>=z+n.radius)continue
   const y=mapY(p),g=ground(p[0],y)
   if(flight&&(s.air>.23||g.out))continue
   const grad=(floorZ(p[1]-1)-floorZ(p[1]+1))*.5
   const depth=(z+n.radius-p[2])/(1+grad*grad)
   p[2]+=depth;p[1]+=depth*grad
   n.floor=true;n.grad=grad;n.wet=g.wet
   if(!flight&&g.out&&g.wall)p[0]=mix(p[0],4*g.cx,.08)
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
  s.x=hip[0]
  s.y=y
 }
}
function update(s,m,ground,dt){
 if(s.stage!=='walk'||s.aim)s.testing=false
 const g=ground(s.x,s.y),fall=s.stage==='fall'||s.stage==='lost',loose=fall||s.stage==='slide'
 m.shake=(m.shake||0)*exp(-dt*19)
 m.particles=m.particles.filter(p=>{
  p.life-=dt;p.v[2]-=dt*520;p.p=add(p.p,p.v,dt);return p.life>0
 })
 if(loose){
  if(!m.rag)tumble(s,m,ground)
  if(fall&&m.mode==='slide'){
   for(const n of m.rag.nodes)n.v[0]+=s.fallX
  }
  simulate(s,m,ground,dt)
 }else{
  if(m.rag){
   m.short=false;m.from=m.pose;m.rag=null;m.recover=1;m.velocity=0;m.packV=[0,0,0]
   m.z=24*m.k;m.angle=0;resetFeet(s,m)
   m.x=s.x;m.y=s.y;m.pack=null
  }
  m.recover=max(0,m.recover-dt/(m.short?.48:.68))
  m.k=mix(m.k,size(g),1-exp(-dt*6))
  if(s.bound||m.bounding){
   m.swing=m.warning=null;m.velocity=m.turn=0
   const h=s.bound?s.bound.h:m.angle
   m.angle=h
   if(!s.bound||s.bound.time>0){
    m.contacts=signs.map(j=>s.contact(s.x+cos(h)*j*4,s.y+sin(h)*j*3,h))
    m.feet=m.contacts.map(c=>s.jumpZ?world(c.x,c.y):plant(c))
   }
   if(!s.bound){burst(m,m.feet[0],5,42);m.shake=1.4}
   m.bounding=!!s.bound;m.x=s.x;m.y=s.y
  }else if(s.stage==='jump'||s.aim){
   m.swing=m.warning=null;m.velocity=m.turn=0
   const facing=s.aim&&s.aim.stream?s.aim.stream.h:(s.aim||s.leap).dir*1.44
   m.angle=mix(m.angle,facing,1-exp(-dt*18))
   // Aiming keeps both feet on the last valid rocks. Only flight changes
   // those contacts, and the landing uses exactly the pose checked by aim().
   if(s.stage==='jump'&&s.age>=.15)m.contacts=signs.map(j=>s.contact(s.x+5*j,s.y+j*5,s.leap.dir*1.44))
   m.feet=m.contacts.map(c=>s.jumpZ>0?world(c.x,c.y):plant(c))
   m.x=s.x;m.y=s.y
   if(s.age>=.81&&s.stage==='jump'&&!m.landed){
    m.landed=true;m.shake=2.7;burst(m,m.feet[0],12,95)
   }
   if(s.aim)m.landed=false
  }else if(s.stage==='slip'){
   const index=s.slipDir===1?1:0
   if(m.mode!=='slip'){
    m.slipStart=m.feet[index];m.brace=m.feet[1-index]
    m.swing=null;burst(m,m.slipStart,8,85)
   }
   const t=smooth(s.age/.4),j=s.slipDir
   const sliding=s.contact(s.x+j*20*m.k,s.y+13*m.k,m.angle)
   const brace=s.contact(s.x-j*9*m.k,s.y-5*m.k,m.angle)
   m.feet[index]=blend(m.slipStart,plant(sliding),t)
   m.feet[1-index]=blend(m.brace,plant(brace),smooth((s.age-.23)/.22))
   if(!sliding.ok&&!brace.ok&&s.age>.34)s.miss(sliding.x,sliding.y)
   m.x=s.x;m.y=s.y
  }else{
   if(m.mode==='slip'){resetFeet(s,m);m.short=true;m.from=m.pose;m.recover=.55;m.travel=20}
   if(s.level===1)m.velocity=0
   const missed=m.contacts.find(c=>!c.ok)
   if(missed)s.miss(missed.x,missed.y)
   else if(s.level!==1)gait(s,m,ground,dt)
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
return {newRig,update,project,world,floorZ,terrainZ,verticalScale:dz}
})()
if(typeof module!=='undefined')module.exports=HikeMotion
