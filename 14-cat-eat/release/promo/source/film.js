// This file is appended to the game's lexical scope by render.cjs.

window.movieReady=Promise.all([room,cats,food,reactions,poses,treats,rooms,harbor,night,bistro,feast,worker].map(i=>i.decode()))
const film=document.createElement('canvas'),c=film.getContext('2d',{alpha:false})
const W=1080,H=1920,pi=Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,p)=>a+(b-a)*p
canvas.width=1536;canvas.height=2100;ctx.scale(1.5,1.5)
const ease=x=>1-(1-clamp(x))**3
function bounce(t){let u=clamp(t/.24)-1;return .69+.31*(1+4.9*u*u*u+3.9*u*u)}
const chocolate='#481807',cream='#fff8de',gold='#ffdf39',red='#e63c18'
function fill(col){c.fillStyle=col;c.fill()}
function stroke(col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function round(x,y,w,h,r,col,border,sw=4){
 c.beginPath();c.roundRect(x,y,w,h,r);fill(col);if(border)stroke(border,sw)
}
function disc(x,y,r,col,border,sw=4){
 c.beginPath();c.arc(x,y,r,0,2*pi);fill(col);if(border)stroke(border,sw)
}
function grad(y,h,...cols){
 let g=c.createLinearGradient(0,y,0,y+h)
 cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col))
 return g
}
function place(x,y,z,a,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(z,z);fn();c.restore()}
function font(sz){
 c.textAlign='center';c.textBaseline='middle';c.lineJoin=c.lineCap='round'
 c.font='900 '+sz+'px "PingFang SC","Hiragino Sans GB",sans-serif'
}
function textLine(str,x,y,sz,col,weight=.035){
 font(sz);c.lineWidth=sz*weight;c.strokeStyle=col;c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)
}
function headline(str,x,y,sz,col=cream,angle=0,z=1,max=952){
 place(x,y,z,angle,()=>{
   font(sz);let width=c.measureText(str).width;c.scale(Math.min(1,max/width),1)
   for(let [color,w,dy] of [['#320c03aa',.205,sz*.117],[chocolate,.202,sz*.069],[chocolate,.18,0],['#892305',.068,sz*.044]]){
     c.lineWidth=sz*w;c.strokeStyle=color;c.strokeText(str,0,dy)
   }
   textLine(str,0,0,sz,col,.052)
 })
}
function star(x,y,r,angle=0,col=gold){
 place(x,y,1,angle,()=>{c.beginPath()
 for(let j=0;j<8;j++){let a=j*pi/4,b=(j%2?.29:1)*r;c.lineTo(Math.sin(a)*b*.76,Math.cos(a)*b)}
 c.closePath();stroke(chocolate,8);fill(col)})
}
function rays(x,y,flip,t){
 place(x,y,1,0,()=>{c.scale(flip,1)
 for(let i=-1;i<=1;i++)place(0,0,.92+.08*Math.sin(t*16),i*.48,()=>{
   c.beginPath();c.moveTo(0,0);c.lineTo(i?55:82,-14);c.lineTo(i?62:88,10);c.closePath();stroke(chocolate,12);fill(i?cream:gold)
 })})
}
function sticker(str,x,y,sz,t,bg=red,fg=cream,angle=-.05){
 font(sz);const w=c.measureText(str).width+sz*1.17,h=sz*1.55
 place(x,y,bounce(t),angle,()=>{
   round(-w/2,-h/2+9,w,h,26,chocolate,chocolate,13)
   round(-w/2,-h/2,w,h,26,bg,cream,9)
   textLine(str,0,1,sz,fg,.047)
 })
}
function burst(t,level){
 c.save();c.translate(540,970);c.rotate(.04*t)
 for(let j=0;j<42;j++){
   c.rotate(pi/21);c.beginPath();c.moveTo(1200,-54);c.lineTo(350+Math.sin(j*32)*120,0);c.lineTo(1200,56)
   c.globalAlpha=level*(.6+Math.sin(j*77+t*20)*.35);fill('#fff3b4')
 }
 c.restore()
}
function tap(x,y,t,hold=false){
 if(t<0)return
 let p=(t%.58)/.58
 place(x,y,bounce(t),0,()=>{
  c.save();c.globalAlpha=(1-p)*.83;disc(0,0,59+p*59,'#ffffff25','white',9);c.restore()
  disc(0,0,52,'#fff7d969','#fff',9)
  disc(0,0,35,'#fff9e4d9')
  if(hold){c.beginPath();c.arc(0,0,67,-pi/2,-pi/2+pi*2*clamp(t/3.2));stroke(gold,12)}
 })
}
function controls(t,press){
 const y=1514
 for(let i=0;i<2;i++){
  let down=i&&press
  place(i?750:306,y+down*18,down?.94:1,0,()=>{
   round(-207,-88+16,414,176,54,'#9b3209',chocolate,9)
   round(-207,-88,414,176,54,grad(-88,176,...(i?['#ffaf46','#ff641d','#fa4213']:['#fff58c','#ffcc37','#ffa514'])),'#ffec95',9)
   let tw=food.width/3
   c.drawImage(food,0,(i?2:1)*tw,tw,tw,-205,-78,165,165)
   textLine(i?'大口吃':'小口吃',65,-19,62,i?'white':chocolate)
   textLine(i?'+3  咽得慢':'+1  咽得快',65,42,35,i?cream:'#84380e')
  })
 }
 if(press)tap(879+5*Math.sin(t*8),1603,t,true)
}
function swipe(x,y,t,v=false){
 const p=clamp(t/.48)
 if(t<0||t>.6)return
 place(x,y,1,v?pi/2:0,()=>{
   c.globalAlpha=1-clamp((t-.41)/.18)
   c.beginPath();c.moveTo(-164,0);c.lineTo(136,0);c.moveTo(92,-45);c.lineTo(138,0);c.lineTo(92,45)
   stroke(chocolate,33);stroke(cream,19)
   tap(-164+300*ease(p),0,t+.04)
 })
}
// Re-play each shot from a real fresh round. Input times in milliseconds.
function replay(shop,ms,inputs){
 s=K.create(()=>.60,shop);mode='playing';lastBeat=-1;flies=[];grew=-5000
 route=Work.create(()=>.60);joined=clock=0
 let next=0
 K.hold(s,1)
 motion=route.advance(0,s)
 for(let at=0;at<ms&&!s.result;){
   const target=Math.min(ms,at+1000/60,inputs[next]?.[0]??Infinity)
   K.advance(s,target-at);at=target
   for(let e of s.events){
    if(e.type==='bite')flies.push({at,points:e.points,side:e.meal})
    if(e.type==='grow')grew=at
   }
   s.events.length=0
   if(at===inputs[next]?.[0]){
     const act=inputs[next++][1]
     if(act==='up')K.release(s);else K.clean(s,act)
   }
   motion=route.advance(at,s)
 }
 clock=ms;kitchen=createKitchen(ctx,s)
 if(s.result){mode='freeze';finishAt=s.time+kitchen.fight.length}
 if(shop===4&&ms>620&&ms<3420 || (shop===0&&ms>=3150))flies=[]
 ctx.save();kitchen.paint();ctx.restore()
}
function background(z,focusY,destY,t,focusX=512,shake=0){
 const x=540-z*focusX+shake*Math.sin(t*230),y=destY-focusY*z+shake*Math.cos(t*174)
 const w=z*1024,h=z*1400
 c.fillStyle='#441406';c.fillRect(0,0,W,H)
 c.save();c.translate(x,y)
 c.drawImage(canvas,0,0,w,h)
 c.save();c.scale(1,-1);c.drawImage(canvas,0,0,w,h);c.restore()
 c.translate(0,2*h);c.scale(1,-1);c.drawImage(canvas,0,0,w,h)
 c.restore()
 c.fillStyle=grad(0,470,'#320900f9','#3c0f00c9','#4c110055','#47110000');c.fillRect(0,0,W,470)
 c.fillStyle=grad(1360,560,'#3b0b0000','#3b0b0044','#300800d9','#300800fe');c.fillRect(0,1360,W,560)
 let shade=c.createRadialGradient(540,900,360,540,900,1050)
 shade.addColorStop(0,'#35100000');shade.addColorStop(1,'#23030055')
 c.fillStyle=shade;c.fillRect(0,0,W,H)
}
function flash(p,alpha=.48){if(p>=0&&p<.118){c.fillStyle='rgba(255,245,183,'+alpha*(1-p/.118)+')';c.fillRect(0,0,W,H)}}
function hit(d){
 let f=0
 for(const at of [.695,.915,1.135,1.36,1.58])if(d>=at&&d<at+.16)f=1-(d-at)/.16
 return f
}
function sceneTitle(txt,t,accent=false){
 headline(txt,533,212,txt.length>=8?105:124,accent?gold:cream,-.045,bounce(t),914)
}
function punch(txt,t,sz=122){
 headline(txt,521,1472,sz,gold,-.048,bounce(t),916)
}
function receipt(t){
 place(524,1426+280*(1-ease(t/.26)),bounce(t),-.055,()=>{
   round(-431,-163,862,326,32,'#fff6d8',chocolate,11)
   c.setLineDash([12,12]);c.beginPath();c.moveTo(-395,-42);c.lineTo(395,-42);stroke('#e09356',4);c.setLineDash([])
   textLine('吐司  5 口 × 12 元',0,-96,64,'#752e0c')
   textLine('倒欠老板 60 元',0,52,96,'#d63010',.054)
   star(365,-95,38,.15);star(-365,-95,38,-.15)
 })
}
function scene(t,poster){
 const late=[[3990,'up']]
 if(t<2.1||poster){
  let d=t+.545
  if(poster)d=.805
  replay(0,4386+d*1000,late)
  let h=hit(d)
  background(poster?1.125:1.16+.09*ease(t/.9)+.06*h,878,poster?1015:984,t,poster?519:535,17*h)
  burst(t,.17+.16*h)
  if(!poster&&h>.7)flash((1-h)*.25,.19)
  sticker('打工第一天',512,poster?420:193,poster?88:69,t+.16,'#e83619',cream,-.07)
  if(t>.29||poster){
    headline('倒欠老板60块',520,poster?589:388,146,gold,-.055,bounce(t-.29),poster?864:900)
    if(!poster){star(105,245,40,t*.8);star(943,157,45,-t)}
  }
  if(poster)headline('今天偷偷吃什么',526,1460,90,cream,-.035)
 }else if(t<7.8){
  const u=t-2.1
  replay(0,u*1000,[[3340,'up']])
  let danger=ease((u-3.15)/.19),safe=ease((u-4.38)/.21)
  background(1.11+u*.019+.64*danger-.14*safe,278,464+190*danger-95*safe,t,512-102*safe)
  if(u<3.15){
   sceneTitle('老板一转身…',u)
   if(u>.37)sticker('按住，大口吃！',512,1303,74,u-.37,'#e83612')
   controls(u,true)
  }else if(u<4.386){
   burst(t,.19)
   sceneTitle('回头了！',u-3.15,true)
   if(u>3.34)punch('松手！！',u-3.34,157)
   flash(u-3.15,.36)
  }else{
   sceneTitle('我？我在干活啊',u-4.386)
   if(u>4.82)sticker('忙得很！',589,1498,76,u-4.82,'#0c876a')
  }
  flash(u)
 }else if(t<10.1){
  const u=t-7.8
  replay(2,450+u*1000,[[1610,'up'],[1860,120],[2060,155]])
  background(1.26+.22*ease(u/1.8),864,995,t)
  sceneTitle('偷吃完蛋糕',u)
  if(u>.57)punch('记得擦嘴！',u-.57)
  swipe(528,976,u-1.21)
  flash(u)
 }else if(t<12.35){
  const u=t-10.1
  replay(6,525+u*1000,[[2200,150],[2410,'up']])
  background(1.32+.14*ease(u/1.6),836,916,t)
  sceneTitle('这根芝士…',u)
  if(u>.57)punch('还想告密？',u-.57)
  swipe(632,1110,u-1.36,true)
  flash(u)
 }else if(t<18.65){
  const u=t-12.35
  replay(4,140+u*1000,[[2140,0]])
  const follow=ease((u-.55)/.45)-ease((u-2.79)/.55)
  background(1.093+.275*follow,690,916,t,512+124*follow)
  if(u<2){
   sceneTitle('同事也馋了',u)
   if(u>.6)sticker('分你一条鱼',510,1493,81,u-.6,'#0c876a')
   tap(847,1094,u-1.56)
  }else if(u<4.246){
   sceneTitle('说好帮我放哨',u-2)
   if(u>2.82)punch('结果…',u-2.82)
   star(926,968,32,t*3)
  }else{
   sceneTitle('他挨揍',u-4.246)
   if(u>4.73)punch('我加餐！',u-4.73,153)
   flash(u-4.246,.35)
  }
  flash(u)
 }else if(t<23.95){
  let u=t-18.65,ms=u<3.75?u*1000:3750+(u-3.75)/1.55*636
  replay(0,ms,late)
  let push=ease((u-3)/.32)
  background(1.11+.023*u+.19*push,275,463+39*push,t)
  if(u<3.15){
   sceneTitle('这次只吃一口',u)
   const n=s.bites[1]
   if(n)sticker(['','第 1 口','第 2 口','第 3 口','第 4 口'][n],526,1320,75,(ms-s.lastBite)/1000,n>=3?red:'#0c876a')
   controls(u,true)
  }else if(ms<3990){
   sceneTitle('再来一口？',u-3.15,true)
   if(s.bites[1]===5)punch('第 5 口！',(ms-s.lastBite)/700)
   burst(t,.19)
  }else{
   sceneTitle('松了！松了！',(ms-3990)/450)
   sticker('咽下去啊…',527,1460,88,(ms-3990)/450)
  }
  flash(u)
 }else if(t<26.9){
  let d=(t-23.95)*.885
  replay(0,4386+d*1000,late)
  let h=hit(d)
  background(1.161+.041*d+.072*h,853,967-75*ease((d-1.52)/.33),t,525,21*h)
  burst(t,.13+.13*h)
  if(d<1.58){
   sceneTitle('没咽完！',d,true)
   if(d>.61)punch('就差 0.07 秒',d-.61,121)
  }else{
   receipt(d-1.58)
  }
  flash(d)
 }else{
  const u=t-26.9
  replay(0,75+u*1000,[])
  background(1.52+.055*Math.sin(u*3),828,986,t)
  c.fillStyle=grad(0,640,'#521400','#651800af','#54140000');c.fillRect(0,0,W,640)
  burst(t,.095)
  headline('今天偷偷',514,264,145,cream,-.064,bounce(u),840)
  headline('吃什么',528,463,216,gold,-.055,bounce(u-.08))
  rays(150,456,-1,t);rays(908,376,1,t)
  for(let j=0;j<7;j++){let a=j/7*2*pi+u*.44;star(536+398*Math.cos(a),959+360*Math.sin(a),24+12*Math.sin(j*4+t*7),a,j%2?cream:gold)}
  if(u>.31)sticker('换你来！',520,1338,76,u-.31,red,cream,-.07)
  if(u>.51)headline('30秒能偷吃几口？',530,1511,106,cream,-.04,bounce(u-.51),933)
  flash(u)
 }
}
window.shoot=(t,w,kind)=>{
 const poster=kind==='poster'
 film.width=w;film.height=poster?w*4/3:w*16/9
 c.setTransform(w/1080,0,0,w/1080,0,poster?-240*w/1080:0)
 c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high'
 scene(t,poster)
 return film.toDataURL('image/jpeg',poster?.98:.945).split(',')[1]
}
