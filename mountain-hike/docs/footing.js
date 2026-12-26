// Ground coordinates use the painted map's pixel space. Positive y points downhill.
const Ridge = (() => {
const {hypot,abs,cos,sin,min,max,PI}=Math,clamp=(a,l,h)=>max(l,min(a,h)),lerp=(a,b,t)=>a+(b-a)*t
const path=[[175,1965,43],[168,1956,43],[161,1948,42],[153,1940,42],[129,1882,39],[142,1823,37],[239,1745,39],[283,1669,34],[289,1625,34],[253,1558,37],[161,1487,36],[119,1434,31],[122,1383,32],[165,1335,37],[249,1274,38],[294,1220,47],[271,1188,55],[217,1149,56],[198,1131,54],[214,1075,62],[197,1009,63],[198,968,61],[196,902,58],[181,846,56],[169,812,47],[148,773,51],[163,737,50],[226,693,43],[294,644,43],[358,592,39],[419,535,36],[468,490,34],[489,455,28],[461,425,16],[453,390,12],[449,353,15],[429,311,14],[388,268,14],[374,232,15],[406,202,15],[465,159,14],[511,122,14],[517,95,13],[469,65,14],[418,41,13]]
const d=[0];for(let j=1;j<path.length;j++)d.push(d[j-1]+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]))
const end=d[40],len=32
// Cross sections measure playable ground and progress only. They never steer the hiker.
function ground(x,y){
 let i=0
 while(i<path.length-2 && y<=path[i+1][1])i++
 const a=path[i],b=path[i+1],t=clamp((y-a[1])/(b[1]-a[1]),0,1)
 const mid=lerp(a[0],b[0],t),width=lerp(a[2],b[2],t),u=(x-mid)/width
 const wet=(y<1108&&y>1049&&x>181)||(y<992&&y>943&&x>155)||
   (y<675&&y>481&&u>.1&&u<.96)
 const slope=(i>=8&&i<15)||(i>=26&&i<32)
 const stairs=i>=18&&i<26, narrow=i>=32
 const loose=u>.68 && !stairs
 return {i,u,width,mid,wet,slope,stairs,narrow,loose,
   grade:wet?.99:loose?.72:slope?.48:narrow?.40:.18,
   meters:clamp(len*lerp(d[i],d[i+1],t)/end,0,len)}
}
const checkpoints=[0,8,15,21,26,32,36]
// One stick, two concentric ranges. Touching without displacement never walks.
function stick(dx,dy){
 const radius=hypot(dx,dy),r=min(80,radius),nx=dx/(radius||1),ny=dy/(radius||1)
 const drive=clamp((r-30)/50,0,1)
 const pressure=clamp((r-5)/18,0,1)*(1-.81*clamp((r-30)/14,0,1))
 return {x:nx*drive,y:ny*drive,lean:nx*pressure,pitch:-ny*pressure,r,nx,ny,drive}
}
function spawn(cp=0){
 const [x,y]=path[cp]
 return {x,y,vx:0,vy:0,tilt:0,spin:0,stage:'walk',cp,elapsed:0,phase:0,
  danger:0,slideX:0,slideY:0,saveTime:0,wall:false,reason:'',air:0,age:0,
  falls:0,saves:0,walked:0,pitch:0,shock:0,slipDir:1,fallMeters:0,trail:[],steps:0}
}
function change(s,stage,reason){
 s.stage=stage;s.age=0;s.reason=reason
 if(stage==='fall'){
  s.fallMeters=ground(s.x,s.y).meters;s.falls++;s.air=0;s.vx=max(92,s.vx+76);s.vy=min(s.vy,12)
 }
}
function step(s,input,dt){
 if(s.stage==='done'||s.stage==='lost')return
 s.age+=dt;s.elapsed+=dt;s.saveTime=max(0,s.saveTime-dt)
 if(s.stage==='fall'){
  s.air+=dt;s.vy+=520*dt;s.x+=s.vx*dt;s.y+=s.vy*dt
  if(s.air>1.15)change(s,'lost',s.reason)
  return
 }
 const g=ground(s.x,s.y),lean=clamp(input.lean,-1,1)
 const speed=hypot(s.vx,s.vy),push=min(1,hypot(input.x,input.y))
 const pace=g.narrow?63:g.stairs?82:105
 const v=clamp(speed/pace,0,1.3)
 const slipping=s.stage==='slip',seated=s.stage==='slide'
 if(seated){
  // Gravity acts down the slope. Dry ground brakes faster than mud.
  s.vx*=Math.exp(-3*dt);s.vy+=(g.wet?115:42)*dt
  s.vy*=Math.exp(-(g.wet?.85:2.35)*dt)
 }else{
  const response=1-Math.exp(-dt*(slipping?3.8:push?9:13))
  const old=s.vx,oldY=s.vy
  s.vx=lerp(s.vx,input.x*pace*(slipping?.28:1),response)
  s.vy=lerp(s.vy,input.y*pace*(slipping?.28:1),response)
  const inertia=clamp((old-s.vx)/(dt*pace)*.115,-.68,.68)
  const accel=hypot(old-s.vx,oldY-s.vy)/(dt*pace)
  s.shock=lerp(s.shock,clamp((accel-2)*.1,0,.7),1-Math.exp(-dt*8))
  s.pitch=lerp(s.pitch,clamp(input.pitch+(s.vy-oldY)/(dt*pace)*.07,-1,1),1-Math.exp(-dt*10))
  const sway=.12*sin(s.phase)*v
  // Load transfer relative to the supporting foot. Speed magnifies crossfall.
  const weight=g.grade*(.13+1.18*v*v)+lean*1.16+inertia+sway+(slipping?.47*s.slipDir:0)
  s.spin+=((weight-s.tilt)*38-8.1*s.spin)*dt
  s.tilt=clamp(s.tilt+s.spin*dt,-1.55,1.55)
  const load=abs(s.tilt)+.26*s.shock+.14*abs(s.pitch)+(g.wet?.56:g.loose?.32:.08)*v*v
  if(slipping){
   s.slideX+=dt*(23*s.slipDir+lean*74-1.9*s.slideX)
   s.slideY+=dt*(48-input.pitch*79-1.7*s.slideY)
   const counter=-lean*s.slipDir*.8+input.pitch*.6
   if(s.age>.14&&s.tilt*s.slipDir<.45&&counter>.42&&push<.12){
    s.slideX=s.slideY=s.vx=s.vy=s.danger=0;s.saves++;s.saveTime=.86
    change(s,'walk','')
   }else if(s.age>.83){
    s.vx=s.slideX*.6;s.vy=max(90,s.slideY+58)
    change(s,'slide','没收住脚，坐滑下坡')
   }
  }else{
   s.danger=clamp(s.danger+dt*(load>.91?2.8+3*(load-.91):-3.2),0,1)
   if(s.danger>=1&&v>.22&&push>.08){
    change(s,'slip',g.wet?'湿石打滑':g.loose?'碎石松动':'重心偏了')
    s.slipDir=s.tilt<0?-1:1;s.slideX=s.slipDir*(g.wet?15:11);s.slideY=18
   }
  }
 }
 // No snapping to the path. The wall rejects penetration, the valley has no guardrail.
 const drifting=s.stage==='slip'
 const dx=(s.vx+(drifting?s.slideX:0))*dt,dy=(s.vy+(drifting?s.slideY:0))*dt
 let nx=s.x+dx,ny=min(path[0][1]+12,s.y+dy)
 let target=ground(nx,ny)
 s.wall=false
 if(target.u<-.87){
  s.wall=true
  if(dx<0){nx=s.x;s.vx=0}
  if(ground(nx,ny).u<-.87){ny=s.y;s.vy=0}
  target=ground(nx,ny)
 }
 const moved=hypot(nx-s.x,ny-s.y)
 s.x=nx;s.y=ny
 const reach=target.width<23?2.4:5
 if(nx+reach+max(0,s.tilt)*reach>target.mid+target.width){
  change(s,'fall',s.stage==='slide'?'坐滑出了路沿':drifting?'脚底打滑，没能收回来':'踩空了，弯前要早点转向')
  return
 }
 if(s.stage==='slide'){
  if(s.age>1.38||(s.wall&&s.age>.88)){
   s.vx=s.vy=s.tilt=s.spin=s.danger=s.slideX=s.slideY=0
   change(s,'walk','');s.saveTime=.9
  }
  return
 }
 if(moved>.001){
  s.phase+=moved*PI/(target.narrow?14:target.stairs?24:21)
  s.walked+=moved
 }
 if(s.stage==='walk'&&s.danger<.4&&abs(s.tilt)<.78){
  for(const i of checkpoints)if(i>s.cp&&ny<=path[i][1])s.cp=i
  if(ny<=path[40][1])change(s,'done','翻过鹰嘴')
 }
}
return {path,spawn,ground,step,stick,checkpoints}
})()
if(typeof module!=='undefined')module.exports=Ridge
