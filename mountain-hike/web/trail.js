'use strict'
const el=id=>document.getElementById(id),cv=el('paint'),c=cv.getContext('2d')
const {hypot,abs,cos,sin,min,max,PI,exp}=Math,clamp=(x,a,b)=>max(a,min(x,b)),mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>clamp(t,0,1)**2*(3-2*clamp(t,0,1)), R=Mountain, M=HikeMotion
const reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches
const assets='',pad=i=>('0'+(i+1)).slice(-2)
let s,rig,scale=1,W,H,ox,oy,prev=0,acc=0,frame=0,finger=null,stick=R.stick(0,0)
let crossing=null,practice=false,journey=null,paused=false,opening=0,serial=0,storage=null,saved='',fault=false
const key='songfeng.hike.crags.v2',pictures={}
const home=el('home')
const sound=hikeSound(el('sound')),race=mountainRace()
function picture(level){
 if(!pictures[level]){
  const img=new Image()
  img.onload=request
  img.onerror=()=>{if(s&&s.level===level)el('hint').textContent='地图未能加载，请检查本地图片'}
  img.src=assets+pad(level)+'.jpg'
  pictures[level]=img
 }
 return pictures[level]
}
function ready(n){return picture(n).naturalWidth>0}
function preload(){
 picture(s.level)
 if(s.level<9)picture(s.level+1)
 for(const k of Object.keys(pictures))if(+k!==s.level&&+k!==s.level+1)delete pictures[k]
}
function resetInput(){finger=null;stick=R.stick(0,0)}
function enter(level,cp,old){
 resetInput();sound.stop()
 s=R.spawn(level,cp,old);rig=M.newRig(s,s.ground)
 if(W&&lighting.density!==overlayDensity())sizeLayer(lighting,overlayDensity())
 s.raceMs=old?old.raceMs:0
 serial++;ox=oy=undefined;opening=0;crossing=null
 preload()
 const w=s.l.width,h=s.l.height
 el('name').textContent=(practice?'练习 ':'')+pad(level)+' · '+s.l.name
 el('chart').src=picture(level).src
 el('page').textContent=s.l.name
 el('count').textContent=s.l.from+' – '+s.l.end+' 米'
 el('brief').textContent=s.l.tip+'。'
 el('there').style.left=s.l.finish[0]/w*100+'%';el('there').style.top=s.l.finish[1]/h*100+'%'
 document.body.classList.remove('finished')
 el('end').hidden=true
 if(!home.hidden)frontLabels()
 el('here').style.visibility='visible'
 document.querySelectorAll('#list button').forEach((b,i)=>b.className=i===level?'current':'')
 request()
}
async function save(){
 if(!storage||practice)return
 const data=JSON.stringify([s.level,s.cp,s.steps,s.falls,s.saves,Math.floor(s.active),Math.ceil(s.raceMs)])
 if(saved===data)return
 saved=data
 try{
  const result=await storage.setStorage({key,data})
  if(!result||result.errMsg!=='setStorage:ok')throw Error()
  fault=false
 }catch(e){fault=true;saved=''}
 el('memory').textContent=fault?'写入失败，进度仅在本次打开时保留':'全程已存至最近的歇脚点'
}
function clientVersion(options){
 const build=options&&options.miniToolEnv&&options.miniToolEnv.buildVersion
 if((typeof build!=='string'&&typeof build!=='number')||!/^[1-9]\d{6,}$/.test(String(build)))return 0
 return Number.isSafeInteger(Number(build))?Math.floor(Number(build)/1000):0
}
async function container(){
 const x=window.xhs,api=x&&x.miniTool,initial=serial
 if(!api)return
 try{
  let version=clientVersion(x.launchOptions)
  if(!version&&typeof api.getLaunchOptions==='function')version=clientVersion(await api.getLaunchOptions())
  if(version>=9490&&typeof api.getWindowInfo==='function')api.getWindowInfo().then(info=>{
   if(!info||!info.safeArea)return
   const m=info.menuButtons||{},top=max(info.safeArea.top,...[m.capsule,m.me,m.share,m.back].map(r=>r&&r.width&&r.bottom||0))
   document.documentElement.style.setProperty('--top',top+'px')
   document.documentElement.style.setProperty('--bottom',max(0,info.windowHeight-info.safeArea.bottom)+'px')
  }).catch(()=>{})
  if(version>=9460&&typeof api.getStorage==='function'&&typeof api.setStorage==='function')storage=api
  race.connect(api,version,storage)
  if(storage){
   const item=await api.getStorage({key})
   if(!item.data||serial!==initial||s.walked||finger||paused||s.active)return
   const [i,cp,steps,falls,saves,active=0,raceMs=active*1000]=JSON.parse(item.data)
   if(![i,cp,steps,falls,saves,active,raceMs].every(v=>Number.isInteger(v)&&v>=0))return
   if(!R.levels[i]||!([0].concat(R.levels[i].cp).includes(cp)||R.levels[i].jumps.some(j=>j.index+1===cp)))return
   enter(i,cp,{steps,falls,saves,active,raceMs,elapsed:0})
  }
 }catch(e){el('memory').textContent='本次从山脚开始，练习保留全程进度'}
}
// Two visible canvases below #paint. Each retains its last frame while the
// compositor tracks the same world transform as the boots and route dots.
function sceneLayer(id,pad){
 const node=el(id)
 return {node,ctx:node.getContext('2d'),pad}
}
const terrain=sceneLayer('terrain',20),lighting=sceneLayer('lighting',40)
// Only downsample the moving water. The painted rocks, trajectory and
// hiker keep their normal resolution.
function overlayDensity(){
 return s.level===1&&!reduced?.75:.5
}
function sizeLayer(layer,density){
 const {node,ctx,pad}=layer,w=W+2*pad,h=H+2*pad
 node.style.width=w+'px';node.style.height=h+'px'
 node.style.left=node.style.top=-pad+'px'
 node.width=Math.ceil(w*density);node.height=Math.ceil(h*density)
 ctx.setTransform(node.width/w,0,0,node.height/h,0,0)
 layer.density=density;layer.scene=null
}
function resize(){
 W=cv.clientWidth;H=cv.clientHeight
 const ratio=min(2,window.devicePixelRatio||1)
 cv.width=W*ratio;cv.height=H*ratio;c.setTransform(ratio,0,0,ratio,0,0)
 sizeLayer(terrain,min(ratio,1.75))
 sizeLayer(lighting,overlayDensity())
 ox=oy=undefined;request()
}
function line(points,color,w){
 c.beginPath();for(let [x,y]of points)c.lineTo(x,y)
 c.lineJoin=c.lineCap='round';c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function circle(x,y,r,color,edge,w=1){
 c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill()
 if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function joystick(){
 let x=finger?finger.x:W/2,y=finger?finger.y:H-min(158,H*.198)
 c.save();c.globalAlpha=finger?.94:.75
 if(!finger&&H<715){c.translate(x,y);c.scale(.76,.76);c.translate(-x,-y)}
 circle(x,y,80,'#0d272543','#fff6d175',1.5)
 circle(x,y,30,'#fff4c926','#fff4c981',2)
 for(let i=0;i<8;i++){
  let h=i*PI/4,dx=cos(h),dy=sin(h)
  line([[x+dx*70,y+dy*70],[x+dx*76,y+dy*76]],'#fffc',2)
 }
 let {r,nx,ny}=stick
 if(r>4)line([[x,y],[x+r*nx,y+r*ny]],r>30?'#ffdb79':'#ffedc1',5)
 if(s.stage==='slip'){
  let xx=x-s.slipDir*19,yy=y-14
  circle(xx,yy,10,'#e7bc67','#fff',2)
 }
 circle(x+r*nx,y+r*ny,13,r>30?'#ffbd4c':'#fffbec','#fff',2)
 c.restore()
}
function camera(dt){
 const wide=s.l.wide,iw=wide?2880:960,ih=wide?960:2880
 // Use a wider establishing shot and keep the takeoff and the far lip visible together.
 const t=reduced?1:smooth((opening-.18)/1.85)
 let gap=0,direction=0
 for(const j of s.l.jumps){
  const into=(s.x/4-j.a[0])*j.dir
  const t=smooth((into+65)/55)*(1-smooth((into-1)/j.distance))
  if(t>gap){gap=t;direction=j.dir}
 }
 const target=wide?max(H*.80/ih,min(.92,W/487)):max(.57,min(.99,H/980,W/442))
 const view=mix(target,min(target,W/580),gap)
 const oldScale=scale
 scale=max(W/iw,mix(max(W/iw,H*.79/ih),view,t))
 const lead=W*(.5-.27*gap*direction)
 const x=clamp(lead-s.x*scale,W-iw*scale,0)
 const floor=H*.775-ih*scale
 const headroom=max(0,min(H*.33,220)-s.y*scale)
 const y=clamp(H*.52-s.y*scale,floor,max(headroom,floor))
 // Changing the zoom must leave both the feet and the terrain stationary relative to one another.
 const a=1-exp(-dt*(s.stage==='jump'?12:8))
 if(ox===undefined||t<1){ox=x;oy=y}
 else if(s.stage!=='fall'&&s.stage!=='lost'){
  ox=mix(ox+(oldScale-scale)*s.x,x,a);oy=mix(oy+(oldScale-scale)*s.y,y,a)
 }
}
function paintHill(c,img,wide,ox,oy,scale,atmosphere=0,width=W,height=H){
 const w=(wide?2880:960)*scale,h=(wide?960:2880)*scale
 if(c.globalAlpha===1){c.fillStyle='#102f2b';c.fillRect(0,0,width,height)}
 if(!img.naturalWidth)return
 if(oy>0){
  // Extend the border color below the HUD without reflecting the skyline.
  c.drawImage(img,0,0,img.naturalWidth,1,ox,0,w,oy+1)
  const fade=c.createLinearGradient(0,0,0,oy)
  fade.addColorStop(0,'#102e31');fade.addColorStop(.65,'#102e31b0');fade.addColorStop(1,'#102e3100')
  c.fillStyle=fade;c.fillRect(0,0,width,oy+1)
 }
 c.drawImage(img,ox,oy,w,h)
 if(!reduced&&atmosphere>0)weather.paint(c,'terrain',img,ox,oy,scale,width,height,atmosphere*c.globalAlpha)
 if(oy+h<height+112){
  const b=oy+h,gr=c.createLinearGradient(0,b-114,0,b)
  gr.addColorStop(0,'rgba(16,47,43,0)');gr.addColorStop(1,'#102f2b')
  c.fillStyle=gr;c.fillRect(0,b-114,width,116)
 }
}
function loc(x,y){return [ox+x*4*scale,oy+y*4*scale]}
const markers=el('markers')
function trailDots(){
 if(!s.l.marks)s.l.marks=R.waymarks(s)
 for(const [x,y,m] of s.l.marks){
  if(m<=s.meters+.16)continue
  const [u,v]=loc(x,y)
  if(u<0||u>W||v<0||v>H)continue
  circle(u,v,3,'#fffdf1','#372f21b3',1.4)
 }
 for(const j of s.l.jumps){
  if(s.aim||s.meters>j.a[3]+.3||s.stage!=='walk')continue
  for(const p of [j.a,j.b])ring(...loc(p[0],p[1]),15,'#ffdf81')
 }
}
function ring(x,y,r,col){
 c.save();c.translate(x,y);c.scale(1,.56)
 circle(0,0,r,col+'4a','#132c26de',4.8)
 circle(0,0,r,'#0000',col,2.7)
 c.restore()
}
function footingCaution(g){
 if(s.aim)return s.aim.tight
 if(s.bound)return s.bound.tight
 const foot=rig.swing&&rig.swing.c
 return s.windLead>0||s.danger>.14||s.rim>.25||abs(s.tilt)>.73||
  (s.drive>.55&&(g.loose||g.wet||g.tilt))||
  (s.drive>.75&&g.narrow)||!!(foot&&foot.ok&&foot.grip<.75)
}
function guides(g){
 if(s.stage!=='walk')return
 let target=rig.warning||rig.swing&&rig.swing.c
 if(s.level===1&&!s.aim){
  const b=s.bound
  target=b&&{x:b.toX,y:b.toY,ok:b.ok}
 }
 const a=s.aim||target
 const col=a&&a.ok?'#71ffb5':'#ff624c'
 const X=ox+s.x*scale,Y=oy+s.y*scale
 if(s.aim&&s.aim.stream&&s.aim.stream.wall)return
 if(s.aim){
  // Same projected parabola as the moving hiker, including the camera zoom.
  const count=a.stream?10:20
  for(let i=1;i<count;i++){
   const t=i/count,z=a.stream?4*t*(1-t)*a.stream.lift:R.jumpHeight(t)
   circle(ox+mix(s.x,a.x,t)*scale,oy+(mix(s.y,a.y,t)-z*M.verticalScale)*scale,3,col,'#1c3029',1.2)
  }
 }
 if(finger&&stick.drive&&!s.bound){
  const dx=stick.nx,dy=stick.ny,x=X+dx*39,y=Y+dy*39
  const arrow=[[x-9*dx+6*dy,y-9*dy-6*dx],[x,y],[x-9*dx-6*dy,y-9*dy+6*dx]]
  line(arrow,'#162e26d9',6);line(arrow,'#fff6cf',3)
 }
 // Contact coordinates refer to the painted surface, already projected.
 if(a)ring(ox+a.x*scale,oy+a.y*scale,s.aim&&!s.aim.stream?17:s.level===1?13:a.ok?9:12,
  a.ok&&footingCaution(g)?'#ffcf46':col)
}
function flag(){
 const [x,y]=loc(s.l.finish[0],s.l.finish[1])
 line([[x,y],[x,y-40]],'#553b28',3)
 const t=s.elapsed,dy=3*sin(t*4)
 c.beginPath();c.moveTo(x,y-40);c.lineTo(x+28,y-33+dy);c.lineTo(x,y-23);c.closePath()
 c.fillStyle='#d24320';c.fill();c.strokeStyle='#ffe1a1';c.lineWidth=1.2;c.stroke()
}
const weather=mountainWeather()
function hero(g){
 for(const p of s.trail){
  const age=s.elapsed-p.t;if(age>1.6)continue
  const x=ox+scale*p.x,y=oy+scale*p.y
  c.globalAlpha=.53*(1-age/1.6)
  line([[x,y],[x,y+4]],p.wet?'#effcff':'#553521',3)
 }
 c.globalAlpha=1
 // The left branch of the cloud forest passes behind the trunk.
 c.save()
 if(s.level===7&&g.branch&&g.y<274){
  const behind=smooth((g.x-59)/14)*(1-smooth((g.x-103)/14))
  c.globalAlpha=1-.68*behind
 }
 
 if(rig.entry){
  const waterline=oy+4*scale*rig.entry.y
  c.beginPath();c.rect(0,0,W,max(0,waterline));c.clip()
  c.globalAlpha*=1-smooth((rig.entry.age-.09)/.21)
 }
 hiker(ox+s.x*scale,oy+s.y*scale,g)
 c.restore()
 if(rig.entry&&!reduced)weather.spray(c,rig.entry,ox,oy,scale)
}
// A short occlusion hides the cut between incompatible perspective paintings.
// Freeze travel at the exit and recenter the thumb so an old heading can't drive the next shot.
function cross(dt){
 const cut=crossing
 cut.time+=dt
 if(!cut.switched){
  // Pull back from the landmark as the mist rises. Keep the hiker on the last planted foot.
  opening=mix(2.04,.1,smooth(cut.time/.73))
 }else opening=cut.time-.68
 if(!cut.switched&&cut.time>=.68){
  if(!ready(s.level+1)){cut.time=.68;return}
  const old=s
  cut.out=[picture(s.level),s.l.wide,ox,oy,scale]
  enter(s.level+1,0,old)
  opening=0
  crossing=cut;cut.switched=true
  save()
 }
 if(cut.time>1.48){crossing=null;opening=.8}
}
// Overscan lets us translate or zoom between updates. Redraw immediately if
// a rapid camera change would uncover an edge, or a scene has changed.
function follow(layer,img,dt,hz){
 const {node,ctx,pad}=layer,w=W+2*pad,h=H+2*pad
 const fresh=layer.scene!==s
 const zoom=scale/layer.scale
 const dx=ox+pad-(layer.x+pad)*zoom,dy=oy+pad-(layer.y+pad)*zoom
 const outside=dx>pad||dy>pad||dx+w*zoom<W+pad||dy+h*zoom<H+pad
 // The ford is a still painting. Only recapture for camera coverage or
 // significant magnification, never merely because time elapsed.
 const period=hz?1/hz:Infinity
 layer.age=fresh?0:layer.age+dt
 if(fresh||outside||(!hz&&zoom>1.1)||(!reduced&&layer.age+1e-7>=period)){
  layer.scene=s;layer.x=ox;layer.y=oy;layer.scale=scale
  layer.age=layer.age>=period-1e-7?max(0,layer.age-period)%period:0
  node.style.transform='none'
  if(layer===terrain)paintHill(ctx,img,s.l.wide,ox+pad,oy+pad,scale,hz?1:0,w,h)
  else{
   ctx.clearRect(0,0,w,h)
   if(!reduced)weather.paint(ctx,s.level===1?'ripples':'lighting',img,ox+pad,oy+pad,scale,w,h)
  }
 }else{
  node.style.transform='matrix('+zoom+',0,0,'+zoom+','+dx+','+dy+')'
 }
}
function landscape(g,dt){
 const current=[picture(s.level),s.l.wide,ox,oy,scale]
 if(!crossing){
  if(s.level===1){
   follow(terrain,current[0],dt,0)
   follow(lighting,current[0],dt,weather.quality?15:10)
  }else{
   follow(terrain,current[0],dt,weather.quality?24:20)
   follow(lighting,current[0],dt,weather.quality?10:8)
  }
  if(!reduced)weather.paint(c,'wake',current[0],ox,oy,scale,W,H,1,rig.entry)
  if(markers.checked)trailDots()
  flag();hero(g)
  if(markers.checked)guides(g)
  return
 }
 // Crossfade the two paintings on the terrain layer. Invalidate
 // the regular camera snapshots so the arrival never inherits old pixels.
 terrain.scene=lighting.scene=null
 terrain.node.style.transform=lighting.node.style.transform='none'
 const haze=lighting.ctx,pad=lighting.pad
 haze.clearRect(0,0,W+2*pad,H+2*pad)
 const cut=crossing,t=cut.time
 // Blend the outgoing wide shot with the new vista before moving in on the new trailhead.
 const blend=smooth((t-.32)/.73)
 const next=R.levels[cut.level+1],pt=next.path[0]
 const iw=next.wide?2880:960,ih=next.wide?960:2880
 const z=max(W/iw,H*.79/ih),top=H*.775-ih*z
 const arrival=[picture(cut.level+1),next.wide,clamp(W*.5-4*pt[0]*z,W-iw*z,0),clamp(H*.52-4*pt[1]*z,top,max(0,top,min(H*.33,220)-4*pt[1]*z)),z]
 const bg=terrain.ctx
 bg.save();bg.translate(terrain.pad,terrain.pad)
 const visibility=cut.switched?smooth((t-.77)/.66):1-smooth(t/.52)
 if(blend<1)paintHill(bg,...(cut.out||current),cut.switched?0:visibility)
 if(blend>0&&arrival[0].naturalWidth){
  bg.globalAlpha=blend
  paintHill(bg,...(cut.switched?current:arrival),cut.switched?visibility:0)
 }
 bg.restore()
 if(!reduced)weather.paint(haze,s.level===1?'ripples':'lighting',current[0],ox+pad,oy+pad,scale,W+2*pad,H+2*pad,visibility)
 const opacity=1-smooth((t-.06)/.37)+smooth((t-.91)/.47)
 if(opacity>0){c.save();c.globalAlpha=opacity;hero(g);c.restore()}
}
function veil(){
 const haze=lighting.ctx
 const cut=crossing,t=cut.time
 const a=t<.68?smooth(t/.65):1-smooth((t-.73)/.75)
 haze.save();haze.translate(lighting.pad,lighting.pad)
 const direction=cut.level===1||cut.level===2?-1:1
 const center=W*(.5+direction*(t-.7)*1.2)
 const shade=haze.createRadialGradient(center,H*.53,0,center,H*.53,H)
 shade.addColorStop(0,cut.color);shade.addColorStop(1,'#26483e')
 haze.globalAlpha=.45*a;haze.fillStyle=shade;haze.fillRect(0,0,W,H)
 if(!reduced){
  haze.globalAlpha=.26*a
  for(let i=0;i<8;i++){
   const x=center+W*.29*sin(i*13),y=H*(i/6-.08)+20*sin(t*4+i)
   const mist=haze.createRadialGradient(x,y,0,x,y,W*.81)
   mist.addColorStop(0,cut.color);mist.addColorStop(1,cut.color+'00')
   haze.fillStyle=mist;haze.fillRect(0,0,W,H)
  }
 }
 haze.restore()
 c.save()
 if(!reduced){
  c.globalAlpha=.7*a
  const leaves=[0,4,5].includes(cut.level)
  for(let j=0;j<42;j++){
   const x=(center+W*(2+.63*sin(j*27)))%W,y=(j*91+t*143)%H
   c.beginPath();c.ellipse(x,y,leaves?22:3,leaves?6:12,j+2*t,0,PI*2)
   c.fillStyle=leaves?(j%2?'#35523888':'#fff09880'):'#edf8fa52';c.fill()
  }
 }
 c.globalAlpha=min(1,a*1.6)
 const silk=c.createLinearGradient(0,H*.29,0,H*.61)
 silk.addColorStop(0,'#12342e00');silk.addColorStop(.5,'#12342ec9');silk.addColorStop(1,'#12342e00')
 c.fillStyle=silk;c.fillRect(0,H*.29,W,H*.32)
 c.textAlign='center';c.fillStyle='#fff6d3';c.shadowBlur=6;c.shadowColor='#071e18'
 c.font='bold 27px "Songti SC",serif';c.fillText(cut.next,W/2,H*.46)
 c.font='15px sans-serif';c.fillText(cut.tip,W/2,H*.46+36)
 c.restore()
}
function message(g){
 let hint=['竹影下的乱石坡','溪心的孤松','瀑布后的暗河','天光下的崖壁','松下的鹰嘴岩',
  '落叶里的碎石','风穿石梁','老松下的两条路','双峰间的断口','最后一段山脊'][s.level]
 let guide=markers.checked?'绿圈可踩　·　黄圈减速　·　红圈收步':'内圈压重心　·　向外推走路　·　松手停'
 if(g.sideways)hint='侧身挤过窄缝'
 if(finger)guide=!stick.drive?'内圈调重心':(stick.drive<.4?'碎步':stick.drive<.76?'常步':'快步')+'　·　松开刹车'
 if(s.wall)hint='贴住岩壁了，沿壁小步挪动'
 else if(s.rim>.5&&markers.checked)hint='靠近路沿，收短步子'
 if(g.tilt)guide='岩面外倾　·　慢走，向高处修正'
 if(g.loose)guide='碎石易滑　·　收回摇杆减速'
 if(g.block)guide='抬膝跨石　·　双脚踩实'
 if(footingCaution(g)&&!s.wall){
  hint='收短步子，稳住重心'
  guide='轻推摇杆　·　松手站稳'
 }
 if(g.wet)guide='湿滑石面　·　缩小步幅'
 if(s.level===2&&s.meters>=63.7&&s.meters<66.45){
  if(markers.checked)guide=s.meters<65.85?'先向左上贴壁走　·　上平台再向左':'沿上层岩台向左走'
  if(s.wall)hint='贴住岩壁了，向左挪步'
  else if(s.rim>.5)hint='脚下临水，收短步子'
 }
 if(s.saveTime>0)hint='站稳了，继续走'
 if(s.danger>.32)hint='重心偏了，减速'
 if(s.windLead>0){
  const gust=s.wind>0
  hint=gust?'侧风来了，站稳':'风要来了，先收步'
  guide=gust?'松手停步　·　风停再走':'减速或松手　·　等风过去'
 }

 const lip=R.atLip(s)
 if(s.level===1){
  hint=s.bound?'跨过溪水':s.steps?'站稳了，瞄准下一块溪石':'推杆瞄准第一块溪石'
  guide=s.bound?'落地后再推杆':'松手跳一次　·　收回内圈取消'
 }
 if(lip&&!s.bound){hint='断口';guide='朝对岸推杆蓄力，松手跳'}
 if(markers.checked&&rig.warning&&!s.wall){
  hint='这一步踩不稳，松手或转向'
  guide='先收脚　·　再找实处'
 }
 if(s.aim){
  hint=markers.checked?(s.aim.ok?'落点稳，松手跳！':'调整方向和力度，等预测线变绿'):'蓄力中 · 松手起跳'
  guide='看对岸石面，推远跳得更远 · 收回取消'
  if(markers.checked&&s.aim.tight){
   hint='落点偏窄，留意石沿'
   guide='绿线可跳　·　尽量瞄准石面中央'
  }
 }
 if(s.aim&&s.aim.stream&&s.aim.stream.wall){
  hint='岩壁挡住了，换个方向'
  guide='松手留在原地'
 }
 if(s.stage==='jump'){hint=s.age<.15?'屈膝蓄力':s.age<.81?'腾空跨越':'屈膝落地';guide=''}
 if(s.stage==='slip'){hint=s.reason+'，往'+(s.slipDir>0?'左上':'右上')+'救步';guide='拉回内圈，压住重心'}
 if(s.stage==='slide'){hint=rig.rolling?'翻滚下坡':'坐滑下坡';guide='停稳后起身'}
 if(s.stage==='fall'||s.stage==='lost'){hint=rig.entry?'落水了':'踩空了';guide=s.reason}
 if(fault&&!finger)guide='进度暂时仅在本次打开期间保留'
 if(el('hint').textContent!==hint)el('hint').textContent=hint
 if(el('guide').textContent!==guide)el('guide').textContent=guide
}
function draw(dt){
 if(!s||!ready(s.level))return
 const g=s.ground(s.x,s.y)
 c.clearRect(0,0,W,H)
 weather.advance(s,dt)
 camera(dt)
 const shake=reduced?0:(rig.shake||0)*sin(s.elapsed*94)
 oy+=shake
 landscape(g,dt)
 oy-=shake
 if(crossing)veil()
 else if(['walk','slip'].includes(s.stage))joystick()
 const clock=raceTime(s.raceMs,false)
 if(el('clock').textContent!==clock)el('clock').textContent=clock
 if(el('falls').textContent!==String(s.falls))el('falls').textContent=s.falls
 const distance=s.meters.toFixed(1)
 if(el('distance').textContent!==distance)el('distance').textContent=distance
 el('track').firstChild.style.width=(s.meters/3.2)+'%'
 el('here').style.left=g.x/(s.l.width)*100+'%'
 el('here').style.top=g.y/(s.l.height)*100+'%'
 el('hint').parentNode.hidden=!!crossing||!el('end').hidden
 message(g)
}
function finish(){
 const lost=s.stage==='lost'
 resetInput()
 el('result').textContent=lost?(s.level===1||s.level===2?'落水了':'脚下踩空'):practice?'练习完成':'登顶听风亭'
 el('stamp').textContent='山行　'+pad(s.level)+' · '+s.l.name+'　'+s.meters.toFixed(1)+' 米'
 el('reason').textContent=lost?s.reason:practice?'本关练习成绩不计入全程榜':'走完十景，抵达听风亭'
 race.finish(s,practice)
 if(lost)save()
 el('retry').lastElementChild.textContent=lost?'从 '+s.l.path[s.cp][3].toFixed(1)+' 米处再试':practice?'再练一次':'再爬一次'
 el('back').hidden=!practice
 document.body.classList.add('finished')
 el('end').hidden=false
}
function request(){if(home.hidden&&!frame&&!paused&&!document.hidden)frame=requestAnimationFrame(tick)}
function tick(ms){
 frame=0
 if(!home.hidden||paused||document.hidden)return
 // Keep wall time independent of the physics catch-up limit on slow phones.
 const delta=prev?Math.max(0,ms-prev):0
 const dt=min(delta/1000,.075);prev=ms
 if(!ready(s.level)){prev=0;return}
 if(crossing){cross(dt);draw(dt);request();return}
 // Late cave splashes finish on screen without charging extra race time.
 if(s.stage==='lost'&&rig.entry&&el('end').hidden){
  rig.entry.age+=dt
  draw(dt)
  if(rig.entry.age<.88)request()
  else{finish();prev=0}
  return
 }
 if(el('end').hidden&&(s.active||stick.drive))s.raceMs+=delta
 opening+=dt
 acc+=dt
 while(acc>=1/120&&el('end').hidden){
  const cp=s.cp,stage=s.stage,steps=s.steps,landed=rig.landed
  R.step(s,stick,1/120)
  M.update(s,rig,s.ground,1/120)
  R.checkRoll(s);acc-=1/120
  if((s.level===1||s.level===2)&&s.stage==='fall')weather.contact(s,rig,1/120)
  sound.update(s,rig,stage,steps,landed)
  if(s.stage==='lost'&&rig.entry&&rig.entry.age<.88&&!reduced){acc=0;break}
  if(s.cp!==cp)save()
  if(s.stage==='clear'&&!practice){
   crossing={level:s.level,time:0,next:R.levels[s.level+1].name,tip:s.l.join,color:s.l.color}
   resetInput();acc=0;break
  }
  if(['lost','done','clear'].includes(s.stage)){finish();acc=0;break}
 }
 draw(dt)
 if(el('end').hidden)request()
 else prev=0
}
function freeze(){
 sound.stop();resetInput();s.aim=null
 prev=acc=0
}
cv.onpointerdown=e=>{
 if(paused||crossing||finger||s.bound||s.stage==='jump'||!el('end').hidden||!e.isPrimary||e.button!==0||!ready(s.level))return
 sound.unlock()
 const b=cv.getBoundingClientRect()
 finger={id:e.pointerId,x:e.clientX-b.left,y:e.clientY-b.top,X:e.clientX,Y:e.clientY}
 if(cv.setPointerCapture)cv.setPointerCapture(e.pointerId)
 request()
}
cv.onpointermove=e=>{
 if(finger&&finger.id===e.pointerId)stick=R.stick(e.clientX-finger.X,e.clientY-finger.Y)
}
function release(e){
 if(!finger||finger.id!==e.pointerId)return
 if(e.type==='pointerup'&&R.launch(s,R.stick(e.clientX-finger.X,e.clientY-finger.Y))&&!s.bound)sound.leap()
 s.aim=null;resetInput()
}
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=release
cv.oncontextmenu=e=>e.preventDefault()
function survey(enlarge=false){
 if(crossing)return
 book(true)
 const l=s.l,box=el('survey')
 const width=(l.wide?W-32:min(W-32,H*.21))*(enlarge?2.35:1)
 el('zoomMap').textContent=enlarge?'还原全图':'放大查看'
 el('zoomMap').onclick=()=>survey(!enlarge)
 const height=width*l.height/l.width
 el('title').textContent=l.name+'　'+l.from+' – '+l.end+' 米'
 el('overview').hidden=false
 el('relief').src=picture(s.level).src
 const svg=el('outline')
 svg.setAttribute('viewBox','0 0 '+l.width+' '+l.height)
 for(const node of [el('relief'),svg]){
  node.style.width=width+'px';node.style.height=height+'px'
 }
 while(svg.firstChild)svg.removeChild(svg.firstChild)
 function mark(tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const k of Object.keys(attrs))node.setAttribute(k,attrs[k])
  svg.appendChild(node)
 }
 el('jumpKey').hidden=!markers.checked||!l.jumps.length
 if(markers.checked){
  for(const path of l.routes){
   const points=path.map(p=>p[0]+','+p[1]).join(' ')
   mark('polyline',{points,fill:'none',stroke:'#102d3199','stroke-width':4})
   mark('polyline',{points,fill:'none',stroke:'#fff9e8','stroke-width':2.4,'stroke-dasharray':'4 4'})
  }
  for(const j of l.jumps)mark('circle',{cx:j.a[0],cy:j.a[1],r:6,fill:'#ffc459',stroke:'#663914','stroke-width':2})
 }
 const x=l.finish[0],y=l.finish[1]
 mark('rect',{x:x-6,y:y-6,width:12,height:12,fill:'#fff8df',stroke:'#16332a','stroke-width':2,transform:'rotate(45 '+x+' '+y+')'})
 mark('circle',{cx:s.x/4,cy:s.y/4,r:7,fill:'#ff5828',stroke:'white','stroke-width':2})
 box.scrollLeft=width*s.x/(4*l.width)-box.clientWidth/2
 box.scrollTop=height*s.y/(4*l.height)-box.clientHeight/2
}
el('mini').onclick=el('inspect').onclick=()=>survey()
el('fold').onclick=()=>{el('overview').hidden=true}
function book(show){
 el('overview').hidden=true
 if(crossing)return
 freeze();paused=show;el('book').hidden=!show
 el('leave').hidden=!practice
 if(!show)request()
}
function train(level){
 if(!practice)journey={s,rig}
 practice=true;book(false);enter(level,0)
}
function restore(){
 const old=journey
 practice=false;journey=null;book(false)
 enter(old.s.level,old.s.cp,old.s)
 s=old.s;rig=old.rig
 if(['lost','done'].includes(s.stage))finish()
}
function frontLabels(){
 const resume=s.active||s.steps||s.level||s.cp
 el('start').lastElementChild.textContent=resume?'继续登山':'开始登山'
 el('savedTrip').textContent=resume?s.l.name+' · '+s.meters.toFixed(1)+' 米　'+raceTime(s.raceMs,false):''
}
function front(){
 if(practice)restore()
 freeze();paused=false
 home.hidden=false
 el('book').hidden=true
 if(s.stage==='done'||s.stage==='lost'){
  const lost=s.stage==='lost'
  enter(lost?s.level:0,lost?s.cp:0,lost?s:null)
  save()
 }
 document.body.classList.add('front')
 frontLabels()
}
function start(){
 home.hidden=true
 document.body.classList.remove('front')
 sound.unlock();resize()
}
el('toHome').onclick=el('menuHome').onclick=front
el('start').onclick=start
el('chooseStage').onclick=()=>{start();book(true)}
el('homeSound').onclick=()=>el('sound').click()
el('sound').addEventListener('click',()=>el('homeSound').setAttribute('aria-pressed',el('sound').getAttribute('aria-pressed')))
el('homeShare').onclick=()=>race.poster(null,el('coverArt'),false)
el('invite').onclick=()=>race.invite(s,picture(s.level),practice)
el('report').onclick=()=>race.poster(s,picture(s.level),practice)
el('train').onclick=el('pause').onclick=()=>book(true)
el('resume').onclick=()=>book(false)
el('leave').onclick=el('back').onclick=restore
el('retry').onclick=()=>{
 const retry=s.stage==='lost'
 freeze()
 enter(practice||retry?s.level:0,retry?s.cp:0,retry?s:null)
 save()
}
R.levels.forEach((l,i)=>{
 const b=document.createElement('button')
 b.textContent=pad(i)+'　'+l.name;b.onclick=()=>train(i);el('list').appendChild(b)
 const tick=document.createElement('span')
 tick.style.left=l.end/3.2+'%';el('track').appendChild(tick)
})
window.addEventListener('blur',freeze)
document.addEventListener('visibilitychange',()=>{freeze();if(!document.hidden)request();else if(home.hidden&&el('end').hidden)save()})
window.addEventListener('resize',resize)
enter(0,0);resize();container()
