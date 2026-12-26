// Projected ledges in 240×720 (or 720×240) art units. Each sample is
// [x, y, half width, incoming surface]. Widths include room for weight transfer.
// s: scree, w: slick, n: squeeze, + / -: crossfall, r: safe pocket.
const Mountain=(()=>{
const {hypot,min,max,abs,cos,sin,PI,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t
const levels=[
 {name:'竹门',end:32,tip:'向左绕过斜石，再转上右侧岩脊',join:'竹影渐开，溪声就在前面',color:'#adc68c',
  path:[[201,687,19],[173,666,13],[141,648,17],[109,634,13],[78,626,12],[105,605,12],[145,578,16,'r'],[178,551,12],[210,529,11],[224,509,10,'+'],[177,477,12],[222,454,12],[200,427,11],[217,391,11,'+'],[199,373,11],[190,341,12],[165,329,12],[131,307,12,'r'],[123,294,10],[132,278,9,'n'],[126,267,8,'n'],[139,248,10],[153,223,8,'n'],[134,201,10],[127,190,10],[163,173,11,'+'],[176,159,9],[151,150,10],[174,133,9],[141,116,10],[156,101,10],[194,78,9],[170,57,10],[153,44,12]],
  fork:[2,6,[159,634,14],[162,606,12,'s'],[176,599,11],[172,585,10]],
  cp:[6,10,15,20,25,30]},
 {name:'红枫渡',end:60,tip:'推杆瞄准溪石，松手跳一次，收回内圈取消',join:'绕过红枫，穿入瀑布后方',color:'#b4e0de',wide:true,
  path:[[28,138,14],[61,145,12],[72,155,9,'w'],[82,178,10],[111,192,8],[142,184,10],[172,199,8,'w'],[205,195,10],[224,190,10],[255,176,12,'r'],[340,193,10],[364,182,9],[395,158,10],[425,178,9],[442,190,8,'w'],[471,185,9],[481,181,8],[508,169,11],[544,174,9],[577,165,11,'w'],[617,157,12],[651,131,12],[686,115,12]],
  leaps:[9],cp:[5,9,10,15,19]},
 {name:'听瀑洞',end:88,tip:'向左进洞，两处暗河要跳过',join:'顺着天光，走出山腹',color:'#fae5b0',wide:true,
  path:[[653,168,12],[625,164,10,'w'],[610,147,9,'w'],[575,157,9],[552,151,10],[525,126,11,'n'],[506,124,10],[470,117,11,'r'],[408,146,12],[380,142,9,'w'],[344,135,10],[318,115,10],[295,106,10],[258,123,10],[214,105,10],[177,104,9],[146,103,10,'w'],[109,104,10,'n'],[87,92,11,'n'],[58,86,11],[34,72,10]],
  leaps:[7,13],cp:[4,7,8,13,14,17]},
 {name:'一井天',end:120,tip:'往上穿过根缝，左侧临空',join:'石壁转到身后，谷风吹来',color:'#c8dfdc',
  path:[[85,692,14],[105,662,11],[142,647,15],[89,636,13],[123,610,15],[93,596,12],[142,575,14,'s'],[165,536,14],[192,521,13],[142,495,14],[177,474,11],[189,459,9,'n'],[168,445,9],[196,420,10,'-'],[220,376,10],[199,383,10],[211,365,8],[183,342,9,'n'],[224,298,9,'-'],[189,260,9],[218,218,10,'-'],[177,174,8,'n'],[222,138,10],[195,120,11],[128,92,9,'n'],[97,80,10],[50,66,9,'-'],[26,47,10]],
  cp:[4,9,14,19,23]},
 {name:'过鹰嘴',end:152,tip:'斜切岩面，在尖石前收步转身',join:'翻过石鼻，金叶落满西坡',color:'#ead397',
  path:[[67,698,21],[141,673,14],[65,641,14],[39,612,12,'s'],[32,573,10],[65,530,11],[18,492,10],[54,457,11,'+'],[12,426,10],[26,391,9,'n'],[78,350,12],[14,306,9,'+'],[52,273,9,'n'],[18,247,10],[43,226,9,'n'],[31,201,10,'n'],[94,169,11],[71,136,10],[137,104,10,'+'],[210,62,10],[179,49,10],[215,35,11]],
  cp:[3,6,10,13,16,18]},
 {name:'落金坡',end:192,tip:'向左下切碎石，找凸岩刹脚',join:'松开脚步，前方是石梁',color:'#f9d482',
  path:[[208,29,17],[194,68,16,'s'],[185,108,15,'s'],[152,134,16],[102,163,16,'s'],[55,171,13],[95,204,13],[126,228,14],[96,265,13,'s'],[68,282,14],[101,300,12],[121,308,11,'+'],[95,329,13],[80,373,12],[37,417,11,'s'],[91,449,15],[49,495,15,'s'],[112,549,13],[59,585,11],[38,611,10,'n'],[28,653,16],[79,683,19]],
  cp:[3,7,10,15,18]},
 {name:'风过石梁',end:230,tip:'沿石梁向右走，黄圈减速，起风松手',join:'红带隐去，云涌进松林',color:'#e4eaf0',wide:true,
  path:[[26,168,13],[59,156,12],[98,118,13],[147,86,11],[187,84,11],[215,94,9,'+'],[256,78,9],[281,81.5,9],[323,65,10],[354,54,11],[387,75,9],[412,86,8,'+'],[443,77,9],[472,97,9],[512,108,8,'n'],[550,121,9],[581,115,12],[611,101,9],[655,71,13],[653,47,11],[688,29,11]],
  cp:[3,6,9,12,16]},
 {name:'云中林',end:257,tip:'穿过乱石，在老松前选路',join:'拨开云雾，看清两座断峰',color:'#e6dce4',
  path:[[175,688,17],[218,657,14],[181,614,13],[133,590,15],[167,554,12,'+'],[193,519,13],[140,500,12],[76,478,12],[60,451,12],[139,416,14,'+'],[94,380,14],[149,349,12],[202,313,13],[150,289,12],[123,267,12],[193,241,11,'s'],[204,227,12],[167,190,12],[142,164,10],[62,126,10,'+'],[99,107,12],[127,87,9,'n'],[80,65,10],[65,44,12]],
  fork:[10,14,[48,354,9],[46,333,8],[25,304,8,'+'],[50,276,8],[53,252,9],[91,257,9,'n']],
  cp:[3,6,10,14,18,21]},
 {name:'双牙断',end:284,tip:'向右绕过石牙，找突出的起跳点',join:'双脚落稳，亭子就在上方',color:'#fbdfbf',wide:true,
  path:[[32,202,13],[74,192,12],[140,171,13,'+'],[98,153,10],[148,128,12],[179,136,10],[214,117,11],[257,111,10,'n'],[307,99,10],[374,125,12],[433,142,11],[497,131,10,'s'],[546,103,12],[594,81,10],[627,86,12],[664,74,10,'+'],[645,57,10],[687,42,11]],
  leaps:[8],cp:[3,6,8,9,12,15]},
 {name:'听风亭',end:320,tip:'穿过石缝，横切枯松下的斜岩',color:'#ffc183',
  path:[[56,688,16],[95,655,12],[33,626,13,'s'],[68,598,12],[113,555,14],[84,533,12],[144,481,13],[108,453,11,'s'],[46,426,12],[91,397,11],[65,374,11],[122,342,13,'+'],[166,321,14,'+'],[135,307,11],[177,257,10,'s'],[137,226,11],[106,202,10],[88,161,9,'n'],[156,135,10],[171,119,9,'+'],[161,107,10],[190,65,9],[154,54,9],[186,25,12]],
  cp:[4,8,12,16,19,21]}
]
function trace(points,from,to){
 const d=[0]
 for(let i=1;i<points.length;i++)d.push(d[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 return points.map((p,i)=>p.slice(0,3).concat(mix(from,to,d[i]/d[d.length-1]),p[3]||''))
}
levels.forEach((l,i)=>{
 l.from=i?levels[i-1].end:0
 l.path=trace(l.path,l.from,l.end)
 l.routes=[l.path]
 if(l.fork){
  const [a,b]=l.fork
  l.routes.push(trace([l.path[a].slice(0,3)].concat(l.fork.slice(2),[l.path[b].slice(0,3)]),l.path[a][3],l.path[b][3]))
 }
 l.jumps=(l.leaps||[]).map(index=>{
  const a=l.path[index],b=l.path[index+1]
  const distance=hypot(b[0]-a[0],b[1]-a[1])
  return {index,a,b,distance,dir:Math.sign(b[0]-a[0])}
 })
 l.width=l.wide?720:240;l.height=l.wide?240:720
 l.finish=l.path[l.path.length-1]
})
function ground(level,X,Y){
 const l=levels[level],x=X/4,y=Y/4
 let nearest=Infinity,u,w,m,side,dx,dy,cx,cy,branch,index
 for(let b=0;b<l.routes.length;b++){
  const path=l.routes[b]
  for(let i=1;i<path.length;i++){
   const a=path[i-1],p=path[i],vx=p[0]-a[0],vy=p[1]-a[1],d2=vx*vx+vy*vy
   const t=clamp(((x-a[0])*vx+(y-a[1])*vy)/d2)
   const px=a[0]+t*vx,py=a[1]+t*vy,r=mix(a[2],p[2],t)
   const score=((x-px)**2+(y-py)**2)/(r*r)
   if(score>=nearest)continue
   const d=Math.sqrt(d2)
   nearest=score;dx=vx/d;dy=vy/d;cx=px;cy=py;w=r
   side=(y-py)*dx-(x-px)*dy;u=side/r
   m=mix(a[3],p[3],t);branch=b;index=i
  }
 }
 const surface=l.routes[branch][index][4]
 if(!l.at)buildRelief(l,level)
 const z=l.at(X,Y),gap=z<0&&l.jumps.some(j=>j.dir*(x-j.a[0])>0&&j.dir*(j.b[0]-x)>0)
 const down=level===5&&y>40&&y<612
 const wet=surface==='w'||level===1&&abs(u)>.62
 const loose=surface==='s'
 const narrow=w<11,block=z>=12&&z<31,tilt=surface==='+'?1:surface==='-'?-1:0
 const stairs=z>=10&&z<31
 const wall=z===31
 const crouch=level===2?max(clamp((49-abs(x-525))/22),clamp((42-abs(x-103))/19)):0
 const grade=tilt*.68+(level===3||down?-1:1)*(wet?.83:loose?.8:narrow?.29:stairs?.34:.12)
 const ratio=Math.sqrt(nearest)
 return {x,y,cx,cy,dx,dy,u,width:w*4,ratio,branch,index,meters:m,wall,stairs,block,tilt,narrow,wet,loose,grade,down,crouch,gap,
  size:l.wide?.99:.94+.22*clamp((y-100)/520),
  slope:down||stairs||!!tilt,sideways:surface==='n'||level===4&&narrow,out:z<0||z===31}
}
// Collision lives in projected artwork coordinates. The route is used for
// progress, weather and pacing only. It never fills a hole or clips a rock.
const relief=typeof module!=='undefined'?require('./relief'):ReliefData
function buildRelief(l,level){
 const w=2*l.width,h=2*l.height,cells=new Uint8Array(w*h)
 const rows=relief[level]
 for(let i=0;i+1<rows.length;i+=2){
  const data=rows[i+1]
  for(let j=0;j<data.length;j++)cells[rows[i]+j]=data.charCodeAt(j)-64
 }
 if(level===1){
  const outlines=rows[rows.length-1]
  // Skip distant stones before the exact polygon test. Keep the original
  // reverse order for overlaps and the same subpixel contact coordinates.
  const boxes=outlines.map(ring=>{
   const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1])
   return {left:min(...xs),right:max(...xs),top:min(...ys),bottom:max(...ys)}
  })
  l.island=(x,y)=>{
   x/=2;y/=2
   for(let k=outlines.length-1;k>=0;k--){
    const box=boxes[k]
    if(x<box.left||x>box.right||y<box.top||y>box.bottom)continue
    const ring=outlines[k]
    let inside=false
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const a=ring[i],b=ring[j]
     if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside
    }
    if(inside)return k
   }
   return -1
  }
  for(const j of l.jumps)j.rock=l.island(j.a[0]*4,j.a[1]*4)
 }
 l.at=(X,Y)=>{
  const x=Math.round(X/2),y=Math.round(Y/2)
  return x<0||x>=w||y<0||y>=h?-1:cells[y*w+x]-1
 }
 l.sample=(X,Y)=>{
  const z=l.at(X,Y)
  return z<0?null:{z,blocked:z===31}
 }
}
// Test the sole at the heel, ball and both sides. No projection to the path
// or the nearest rock. The heel must exist and the sole needs a second contact.
function foothold(s,X,Y,angle){
 const c=s.surface(X,Y)
 const out={x:X,y:Y,z:c?c.z:0,ok:false,grip:0,blocked:!!c&&c.blocked}
 if(!c||c.blocked)return out
 const dx=sin(angle),dy=-cos(angle)
 let count=1
 for(const [a,b] of [[5,0],[1,-3],[1,3]]){
  const x=X+dx*a-dy*b,y=Y+.71*(dy*a+dx*b)
  const p=s.surface(x,y)
  if(p&&!p.blocked&&abs(p.z-c.z)<6)count++
 }
 out.grip=count/4;out.ok=count>=2
 return out
}
function stick(dx,dy){
 const radius=hypot(dx,dy),r=min(80,radius),nx=dx/(radius||1),ny=dy/(radius||1)
 const drive=clamp((r-30)/50,0,1)
 const pressure=clamp((r-5)/18,0,1)*(1-.81*clamp((r-30)/14,0,1))
 return {x:nx*drive,y:ny*drive,lean:nx*pressure,pitch:-ny*pressure,r,nx,ny,drive}
}
function spawn(level=0,cp=0,old){
 const l=levels[level],point=l.path[cp],dir=l.path[cp+1]
 if(!l.sample)buildRelief(l,level)
 const s={level,l,cp,x:4*point[0],y:4*point[1],vx:0,vy:0,pitch:0,tilt:0,spin:0,stage:'walk',
  angle:Math.atan2(dir[0]-point[0],point[1]-dir[1]),ground:(x,y)=>ground(level,x,y),surface:l.sample,
  contact:(x,y,h)=>foothold(s,x,y,h),miss:(x,y)=>fall(s,s.ground(x,y),level===1?'没踩中溪石，向石面中央收步':'没踩到实处，下一次试着收短步幅'),
  age:0,elapsed:0,active:0,walked:0,phase:0,air:0,danger:0,shock:0,wind:0,windLead:0,slipDir:1,trail:[],falls:0,saves:0,steps:0,
  saveTime:0,meters:point[3],reason:'',jumpZ:0,slideX:0,slideY:0,aim:null,wall:false,brace:0,rim:0}
 if(old)for(const k of ['falls','saves','elapsed','steps','active'])s[k]=old[k]||0
 return s
}
function mode(s,stage,reason=''){
 s.stage=stage;s.age=0;s.reason=reason
}
function fall(s,g,reason){
 mode(s,'fall',reason)
 s.aim=null;s.air=0;s.falls++
 const nx=g.x-g.cx,ny=g.y-g.cy
 s.fallX=g.gap?0:80*nx/(hypot(nx,ny)||1)
}
function atLip(s){
 return s.l.jumps.find(j=>{
  // Red Maple Ford has a broad, sloping takeoff stone. Recognize the
  // whole painted top, including short strides that land off the ring.
  if(s.level===1){
   return j.rock>=0&&s.l.island(s.x,s.y)===j.rock
  }
  return hypot(s.x/4-j.a[0],s.y/4-j.a[1])<=7
 })
}
// A valid landing can still have very little room to spare. Probe beyond
// the two boots without changing the actual trajectory or its acceptance.
function tightLanding(s,x,y){
 for(const [dx,dy] of [[-10,0],[10,0],[0,-7],[0,7]]){
  const z=s.l.at(x+dx,y+dy)
  if(z<0||z===31)return true
 }
 return false
}
function aim(s,input,j){
 // Thumb direction controls both axes, radius controls the length of the jump.
 const d=j.distance*(.61+input.drive*.8)
 const x=s.x+4*input.nx*d,y=s.y+4*input.ny*d,g=s.ground(x,y)
 const ok=j.dir*(g.x-j.b[0])>=-4&&!g.out&&[-1,1].every(i=>s.contact(x+i*5,y+i*5,j.dir*1.44).ok)
 return {x,y,index:j.index,dir:j.dir,ok,tight:ok&&tightLanding(s,x,y)}
}
function launch(s,input){
 if(s.stage!=='walk'||s.bound)return false
 if(s.level===1){
  // Sample the final release position even if the last drag and lift occurred
  // between frames. No timer or held input can commit a crossing.
  s.aim=crossingPlan(s,input,atLip(s))
  if(!s.aim)return false
  if(s.aim.stream){
   if(s.aim.stream.wall){s.aim=null;return false}
   s.bound=s.aim.stream
   s.aim=null
   s.walked+=hypot(s.bound.toX-s.x,s.bound.toY-s.y)
   return true
  }
 }
 if(!s.aim||input.x*s.aim.dir<.15)return false
 const j=atLip(s)
 if(!j)return false
 s.leap=Object.assign(aim(s,input,j),{fromX:s.x,fromY:s.y})
 s.aim=null;s.vx=s.vy=0
 mode(s,'jump')
 return true
}
const jumpHeight=t=>4*t*(1-t)*102
function jump(s){
 const a=s.leap,t=clamp((s.age-.15)/.66)
 s.x=mix(a.fromX,a.x,t);s.y=mix(a.fromY,a.y,t)
 s.jumpZ=jumpHeight(t)
 if(s.age>=.81&&!a.ok){s.jumpZ=0;fall(s,s.ground(s.x,s.y),'没踩上对岸，调整起跳角度和力度')}
 else if(s.age>=1.04){
  mode(s,'walk');s.jumpZ=0;s.saveTime=.6;s.cp=a.index+1;s.meters=s.l.path[s.cp][3]
 }
}
// On the stream the visible rocks are separated by more than a normal stride.
// Sample along the exact stick ray. No sideways attraction, route lookup or
// invisible support over water. A ray missing the next stone ends in water.
function crossingPlan(s,input,edge){
 if(input.drive<.1)return null
 if(edge&&input.nx*edge.dir>.55){
  return input.x*edge.dir>=.15?aim(s,input,edge):null
 }
 const prev=s.aim
 if(prev&&prev.stream&&prev.input===input)return prev
 const stream=streamTarget(s,input)
 return {x:stream.toX,y:stream.toY,ok:stream.ok,tight:stream.tight,stream,input}
}
function streamStep(s,input,dt,edge){
 if(s.bound){
  const b=s.bound
  b.time+=dt
  const t=clamp(b.time/b.flight)
  s.x=mix(b.x,b.toX,t);s.y=mix(b.y,b.toY,t)
  s.jumpZ=4*t*(1-t)*b.lift
  if(t===1){
   if(!b.ok){fall(s,s.ground(s.x,s.y),'没踩中溪石，瞄准石头最宽的地方');s.bound=null;return}
   s.steps++;s.bound=null
   const g=s.ground(s.x,s.y)
   s.meters=g.meters
   for(const i of s.l.cp){
    const p=s.l.path[i]
    if(i>s.cp&&hypot(p[0]-g.x,p[1]-g.y)<10)s.cp=i
   }
   if(hypot(s.l.finish[0]-g.x,s.l.finish[1]-g.y)<10){s.meters=s.l.end;mode(s,'clear')}
  }
  return
 }
 s.tilt=mix(s.tilt,input.lean,dt*8);s.pitch=mix(s.pitch,input.pitch,dt*8)
 s.aim=crossingPlan(s,input,edge)
}
// Drawing the next crossing must not commit it or advance the simulation.
function streamTarget(s,input){
 // Give the middle of the stick more reach. Keep both extremes and the
 // release-only input so a short jump or a bad heading can still miss.
 const h=Math.atan2(input.nx,-input.ny),reach=12+input.drive*54+8*sin(PI*input.drive)
 const origin=s.l.island(s.x,s.y)
 let water=false,wall=false,first=0,last=0
 for(let d=.5;d<=reach;d+=.5){
  const x=s.x+4*d*input.nx,y=s.y+4*d*input.ny
  const solid=s.surface(x,y)
  if(solid&&solid.blocked){
   // A bank at the takeoff point stops the boot. Across water it cannot
   // rescue a missed landing, or let the ray pass through to another rock.
   wall=!water&&!first
   break
  }
  if(!solid){water=true;if(first)break;continue}
  if(d<5||!water&&s.l.island(x,y)===origin&&d<15)continue
  if([-1,1].every(i=>s.contact(x+i*4*cos(h),y+i*3*sin(h),h).ok)){
   if(!first)first=d
   last=d
  }else if(first)break
 }
 const distance=first?(first+last)*.5:reach
 const toX=s.x+4*input.nx*distance,toY=s.y+4*input.ny*distance
 return {x:s.x,y:s.y,toX,toY,tight:!!first&&tightLanding(s,toX,toY),
  time:0,h,wall,flight:.29+distance*.019,lift:9+distance*1.14,ok:!!first}
}
function bridgeWind(s,dt){
 // Allow a full second to brace even if entering or retrying mid-gust.
 const onSpan=s.x>145*4&&s.x<565*4
 const now=sin(s.elapsed*PI/3),soon=sin((s.elapsed+1)*PI/3)
 s.windLead=onSpan&&max(now,soon)>.58?min(1.22,s.windLead+dt):0
 s.wind=clamp((now-.58)*2.5)*clamp((s.windLead-1)/.22)
}
// Sample the baked rock contour, not the centre line. In this side view the
// same reach projects shorter vertically. Two radii separate hand and boot reach.
const probes=Array.from({length:16},(_,i)=>[cos(i*PI/8),.71*sin(i*PI/8)])
function terrainContact(s){
 let wx=0,wy=0,near=0,exposed=0,contact=false
 for(const [dx,dy] of probes){
  const z=s.l.at(s.x+dx*13,s.y+dy*13)
  if(z<0)exposed++
  if(z===31||z>=0&&s.l.at(s.x+dx*24,s.y+dy*24)===31)near++
  if(s.l.at(s.x+dx*9,s.y+dy*9)===31)contact=true
  if(z===31){wx+=dx;wy+=dy}
 }
 const len=hypot(wx,wy)||1
 s.brace=clamp(near/4)
 s.rim=clamp(exposed/4)
 if(!contact)return
 // Remove velocity into the cliff, retaining the player's tangential push.
 const nx=wx/len,ny=wy/len,into=s.vx*nx+s.vy*ny
 if(into<=0)return
 s.wall=into>hypot(s.vx,s.vy)*.9
 s.vx-=nx*into;s.vy-=ny*into
}
function step(s,input,dt){
 if(s.stage==='lost'||s.stage==='clear'||s.stage==='done')return
 if(input.drive||s.active||s.stage!=='walk')s.active+=dt
 s.age+=dt;s.elapsed+=dt;s.saveTime=max(0,s.saveTime-dt)
 if(s.stage==='fall'){
  s.air+=dt
  if(s.air>1.08)mode(s,'lost',s.reason)
  return
 }
 if(s.stage==='jump'){jump(s);return}
 s.drive=input.drive
 const g=s.ground(s.x,s.y),slip=s.stage==='slip',slide=s.stage==='slide'
 const pace=(g.crouch?92:g.narrow?113:g.stairs?117:134)*(s.l.wide?1:1.26)
 const v=clamp(hypot(s.vx,s.vy)/pace,0,1.4),lean=input.lean
 const edge=atLip(s)
 if(s.level===6)bridgeWind(s,dt)
 s.wall=false
 if(s.level===1){streamStep(s,input,dt,edge);return}
 s.aim=null
 if(slide){
  if(s.age>1.24){s.vx=s.vy=s.tilt=s.spin=s.danger=0;s.saveTime=.7;mode(s,'walk')}
  return // the ragdoll owns displacement during the roll
 }
 if(edge&&!s.bound&&!slip&&input.x*edge.dir>.13&&input.nx*edge.dir>.55){
  s.vx=s.vy=0;s.danger=0;s.aim=aim(s,input,edge)
  s.tilt=mix(s.tilt,input.ny*.35,dt*12)
  return
 }
 // Soften the outer throw while preserving heading and normal walking pace.
 const extra=max(0,input.drive-.58)
 const stride=pace*(1-.9*extra*extra)
 const response=1-exp(-dt*(slip?4:input.drive?11:27))
 const old=s.vx,oldY=s.vy
 s.vx=mix(old,input.x*stride*(slip?.24:1),response)
 s.vy=mix(oldY,input.y*stride*(slip?.24:1),response)
 terrainContact(s)
 const shock=hypot(old-s.vx,oldY-s.vy)/(dt*pace)
 s.shock=mix(s.shock,clamp((shock-2)*.09,0,.7),1-exp(-dt*8))
 s.pitch=mix(s.pitch,clamp(input.pitch+(s.vy-oldY)/(dt*pace)*.07,-1,1),1-exp(-dt*10))
 // Plant the uphill foot on sustained traverses. The outer rim still has
 // the full slope load; leaning away from it remains the player's choice.
 const planted=((g.tilt&&s.level!==6)||g.loose) ? .26*(1-s.rim) : 0
 const weight=g.grade*(1-planted)*(.08+v*v)+lean*1.1+clamp((old-s.vx)/(dt*pace)*.1,-.55,.55)
  +.11*sin(s.phase)*v+(slip?.48*s.slipDir:0)+s.wind*.4+(s.crossLoad||0)
 s.spin+=((weight-s.tilt)*38-8.1*s.spin)*dt
 s.tilt=clamp(s.tilt+s.spin*dt,-1.55,1.55)
 const support=.35*s.rim*v*v-.46*s.brace*(1-s.rim)
 const footing=g.wet ? .57 : g.loose ? (g.down ? .42 : .25) : .07
 const load=support+(s.unsteady||0)+(g.block?.26*v*v:0)+abs(s.tilt)+.22*s.shock+.1*abs(s.pitch)+footing*v*v
 if(slip){
  s.slideX+=dt*(23*s.slipDir+lean*74-1.9*s.slideX)
  s.slideY+=dt*(45-input.pitch*79-1.7*s.slideY)
  if(s.age>.12&&s.tilt*s.slipDir<.45&&input.pitch*.6-lean*s.slipDir*.8>.42&&input.drive<.12){
   s.slideX=s.slideY=s.vx=s.vy=s.danger=0;s.saves++;s.saveTime=.9;mode(s,'walk')
  }else if(s.age>.83){
   s.vx=s.slideX*.6;s.vy=max(80,s.slideY+50)
   mode(s,'slide','失去平衡');return
  }
 }else{
  // A momentary load spike on a sloped slab should not commit a slip.
  // Sustained exposed running still overwhelms balance. Stopping unloads it.
  // Running downhill on loose rock still needs active braking.
  const rush=g.down&&g.loose?clamp((input.drive-.84)/.16)*v*v*.79:0
  const rate=!input.drive?-4:clamp((load+rush-.98)*4,-3.2,2)
  s.danger=clamp(s.danger+dt*rate)
  if(s.danger>=1&&v>.22&&input.drive>.08){
   mode(s,'slip',g.wet?'湿石打滑':g.loose?'碎石松动':'重心偏了')
   s.slipDir=s.tilt<0?-1:1;s.slideX=s.slipDir*(g.wet?15:11);s.slideY=16
  }
 }
 const downhill=g.loose?13*v*v:0,cross=g.tilt*26*v*v
 const braking=s.testing&&s.stage==='walk'?(s.level===6?.12:.20):1
 const dx=braking*(s.vx+(slip?s.slideX:0)-.45*downhill-g.dy*cross)*dt
 const dy=braking*(s.vy+(slip?s.slideY:0)+downhill+s.wind*16*v+g.dx*cross)*dt
 let nx=s.x+dx,ny=s.y+dy,b=s.ground(nx,ny)
 // Reject only the normal component at a solid wall. The other edge is exposed.
 if(b.out&&!b.gap&&(b.wall||b.meters<=s.l.from+.01||b.meters>=s.l.end-.01)){
  const d=hypot(b.x-b.cx,b.y-b.cy)||1,ax=(b.x-b.cx)/d,ay=(b.y-b.cy)/d,k=max(0,ax*dx+ay*dy)
  nx-=k*ax;ny-=k*ay
  b=s.ground(nx,ny)
  if(b.out){nx=s.x;ny=s.y;b=g}
  s.wall=true
 }

 const moved=hypot(nx-s.x,ny-s.y)
 s.x=nx;s.y=ny
 if(b.out){fall(s,b,s.level===1?'落水了，踩准露出水面的石头':slip?'打滑后冲出了路沿':'脚下踩空了，提前收步转向');return}
 s.phase+=moved*PI/(b.narrow?15:b.stairs?24:21);s.walked+=moved
 s.meters=min(s.l.end-.1,b.meters)
 if(s.stage==='walk'&&s.danger<.45){
  for(const i of s.l.cp){
   const p=s.l.path[i]
   if(!b.branch&&i>s.cp&&hypot(p[0]-b.x,p[1]-b.y)<min(p[2],13))s.cp=i
  }
  if(hypot(s.l.finish[0]-b.x,s.l.finish[1]-b.y)<12){
   s.meters=s.l.end;mode(s,s.level===9?'done':'clear')
  }
 }
}
function checkRoll(s){
 if(s.stage!=='slide')return
 const g=s.ground(s.x,s.y)
 if(g.out&&!g.wall&&g.meters>s.l.from+.1)fall(s,g,'翻滚时滑出了路沿')
 else if(g.out){s.x=4*mix(g.cx,g.x,.96/g.ratio);s.y=4*mix(g.cy,g.y,.96/g.ratio)}
}
// Use the art-space collision mask, including both forks. Do not place
// walking dots on a wall, across a jump or on the water between stream rocks.
function waymarks(s){
 const marks=[]
 for(const path of s.l.routes){
  for(let i=0;i<path.length-1;i++){
   const a=path[i],b=path[i+1]
   if(s.l.jumps.some(j=>j.a===a))continue
   const h=Math.atan2(b[0]-a[0],a[1]-b[1])
   const count=s.level===1?1:Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/13)
   for(let j=0;j<count;j++){
    const t=j/count,x=mix(a[0],b[0],t),y=mix(a[1],b[1],t)
    if(s.contact(4*x,4*y,h).ok)marks.push([x,y,mix(a[3],b[3],t)])
   }
  }
 }
 return marks
}
return {spawn,levels,ground,step,stick,launch,checkRoll,atLip,streamTarget,jumpHeight,waymarks}
})()
if(typeof module!=='undefined')module.exports=Mountain
