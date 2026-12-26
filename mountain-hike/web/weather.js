'use strict'
// World units match the painted ledges (long side 720). Trace the waterline
// at the BASE of each cliff, below the collision polygons on top of the rock.
function mountainWeather(){
 let ctx
 const {sin,cos,min,max,PI,abs}=Math, tau=2*PI
 const unit=x=>max(0,min(1,x)),frac=x=>x-Math.floor(x)
 const ease=x=>{x=unit(x);return x*x*(3-2*x)}
 const water=[
  null,
  {top:152,bottom:240,left:35,right:688,rings:[
   [45,178,102,185,120,176,153,170,196,162,227,161,298,159,325,157,403,156,485,164,503,163,515,167,578,178,611,183,653,186,669,192,641,203,633,194,613,209,589,219,568,240,550,240,534,230,517,240,191,240,157,227,132,223,103,234,77,226,65,211,45,202],
   [48,167,95,177,100,196,66,198],[100,190,116,187,119,198,104,201],
   [119,196,135,179,162,172,166,192,154,201,126,202],
   [162,198,180,195,188,199,185,205,166,206],
   [188,204,193,194,217,185,234,191,245,194,247,210,220,218,197,216],
   [201,188,214,171,225,174,236,163,272,151,299,159,324,178,331,184,315,194,283,203,259,209,247,199,234,187,218,184],
   [326,194,352,189,355,181,369,175,375,179,382,161,417,152,414,174,433,177,436,182,429,187,410,185,393,190,376,188,361,200,327,201],
   [425,188,445,184,460,189,453,201,432,201],
   [455,201,480,176,494,184,498,170,516,162,541,160,550,176,573,172,583,185,562,190,551,185,513,191,508,198,475,205,458,209],
   [554,172,556,162,606,139,657,139,684,156,656,184,619,180,601,182,581,177],
   [515,219,535,208,559,204,573,198,597,191,593,211,565,232,548,219],
   [385,212,391,211,398,217,378,217],[417,213,440,222,419,230,399,223]
  ]},
  {top:146,bottom:240,left:59,right:683,rings:[
   [61,184,76,177,117,177,112,181,129,185,177,182,202,159,215,160,209,150,253,149,271,158,263,176,296,179,306,168,300,179,324,181,326,186,362,191,381,188,387,183,421,181,447,173,440,157,464,163,484,161,501,157,518,164,515,174,545,179,584,179,591,174,604,178,603,186,632,191,657,193,663,216,677,218,680,234,603,228,572,220,561,233,552,210,531,236,526,224,515,240,215,240,209,235,194,233,186,218,172,226,166,206,151,193,125,211,78,212],
   [171,200,185,168,202,202,222,190,239,187,248,201,230,205,194,204]
  ]},
  {top:382,bottom:453,left:42,right:117,rings:[
   [50,401,76,385,98,382,114,396,108,422,89,438,72,450,60,435,41,417]
  ]}
 ]
 // Top, foot, half-width, bend. Wide falls and short spills share gravity.
 const falls=[
  [],[[545,43,537,65,4,-1],[349,102,350,121,3,0],[431,91,425,110,2,-1],[357,142,351,153,3,1]],
  [[717,6,648,150,10,-14],[723,8,666,156,13,-8],[727,19,687,169,14,-2],
   [718,87,685,169,6,1],[674,178,649,204,4,-3],[686,178,670,214,6,-2],
   [600,151,589,182,2,-2],[635,170,632,190,2,0],[376,171,382,189,2,1],
   [242,125,233,149,2,-2],[50,156,65,186,3,4]],
  [[114,366,102,399,3,-2]],[[191,204,176,234,2,0],[221,388,210,412,2,1]],[],
  [[342,130,337,146,1.6,0],[432,187,426,225,2,-1]],[],[],[]
 ]
 // Clusters taper to zero displacement at their roots. Narrow red streamers
 // have a separate horizontal attachment and a much looser free end.
 const trees=[
  [[38,10,44,19],[72,32,19,12],[108,77,27,15],[225,148,19,10],[205,309,28,14],[12,327,26,14],[26,524,55,31],[11,591,25,22],[88,679,25,15]],
  [[136,8,54,15],[86,34,38,17],[47,52,30,14],[266,127,32,14],[294,143,19,8],[527,104,44,17],[576,91,43,17],[586,70,50,16],[636,83,32,14],[548,122,36,11]],
  [[538,14,9,21],[605,22,8,27],[183,14,6,14]],
  [[16,11,31,13],[188,11,42,16],[103,130,6,36],[153,141,6,23],[15,301,19,16],[32,473,30,20],[12,613,19,13]],
  [[211,15,34,14],[145,144,37,11],[78,57,17,14],[81,309,18,10],[24,369,22,10],[16,540,18,10],[150,694,22,10]],
  [[135,27,40,32],[75,59,25,18],[231,159,30,22],[16,231,34,35],[224,247,26,29],[24,381,44,36],[24,532,39,36],[226,573,26,32],[202,711,50,21]],
  [[36,13,50,23],[201,30,39,12],[243,42,33,10],[331,184,27,12],[703,39,23,15],[696,210,21,18]],
  [[51,88,28,13],[171,148,24,11],[80,193,53,14],[53,227,48,15],[148,215,41,13],[211,468,32,13],[67,512,18,9],[153,611,24,12]],
  [[95,38,46,15],[56,72,31,16],[237,194,26,13],[273,78,24,11],[478,81,25,11],[512,150,30,16],[700,131,34,14]],
  [[162,19,17,8],[43,143,23,10],[33,247,18,10],[39,344,19,12],[113,375,16,9],[51,520,43,18],[155,656,29,13]]
 ]
 const ribbons={1:[396,17,23,12],4:[159,161,21,22],6:[228,49,39,13],9:[202,2,10,5]}
 let t,img,level,x0,x1,y0,y1,kx,ky,wind,gust,alpha,quality=1,slow=0,clock=0
 let lastScene,wasAirborne=false,splash
 function visible(x,y,w,h){return x+w>x0&&x-w<x1&&y+h>y0&&y-h<y1}
 function glow(x,y,rx,ry,color,a){
  if(a<.003||!visible(x,y,rx,ry))return
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry)
  const g=ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(.46,color+'88');g.addColorStop(1,color+'00')
  ctx.fillStyle=g;ctx.globalAlpha=alpha*a;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 function stroke(x,y,u,v,w,color,a){
  ctx.globalAlpha=alpha*a;ctx.strokeStyle=color;ctx.lineWidth=w
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 }
 function patch(x,y,w,h,dx,dy,a){
  ctx.globalAlpha=alpha*a
  ctx.drawImage(img,(x+dx)*kx,(y+dy)*ky,w*kx,h*ky,x,y,w,h)
 }
 function foliage(){
  for(const [x,y,w,h] of trees[level]){
   if(!visible(x,y,w,h))continue
   const local=t-.009*x-.004*y, flex=wind*(.72+.27*sin(local*1.74))
   const branch=sin(2.45*local+.027*x)+.4*sin(4.8*local)
   const n=quality?12:7,step=2*h/n
   for(let i=0;i<n;i++){
    const f=(i+.5)/n,tip=sin(PI*f),span=w*Math.sqrt(tip)
    const flutter=sin(6*local+3*f+.07*y)
    const bend=flex*tip*(.85*branch+.38*flutter+.34)
    patch(x-span,y-h+i*step,span*2,step+.16,-bend,-.42*flex*tip*flutter,.84*tip)
   }
  }
  const r=ribbons[level]
  if(!r||!visible(r[0],r[1],r[2],r[3]))return
  const [x,y,w,h]=r
  for(let i=0;i<14;i++){
   const u=i/14,a=t*6-u*5+gust*sin(t*5)
   const dy=u*(1.55*sin(a)+.6*sin(a*2)+1.2*gust)*min(1,h/11)
   patch(x+w*u,y-3,w/14+.16,h+6,0,dy,1)
  }
 }
 // Build one reusable stencil per pool on the same half-unit grid as the
 // collision data. Intersect with the painted bank and subtract cliff faces
 // and ALL physical footholds, even where projected stones overlap.
 function waterMask(pool,terrain){
  const path=new Path2D(),left=2*pool.left,right=2*pool.right
  if(pool===water[1])pool.spans=[]
  const row=new Uint8Array(right+1)
  pool.stride=right+1
  pool.wet=new Uint8Array(pool.stride*2*(pool.bottom-pool.top))
  for(let j=2*pool.top;j<2*pool.bottom;j++){
   row.fill(0)
   for(const [index,pts] of pool.rings.entries()){
    const cuts=[]
    for(let a=0,b=pts.length-2;a<pts.length;b=a,a+=2){
     const y=pts[a+1],v=pts[b+1]
     if((y>j/2)!==(v>j/2))cuts.push(Math.ceil(2*pts[a]+(j-2*y)*(pts[b]-pts[a])/(v-y)))
    }
    cuts.sort((a,b)=>a-b)
    for(let i=0;i<cuts.length;i+=2)row.fill(index?0:1,cuts[i],cuts[i+1])
   }
   let start=-1
   for(let i=left;i<=right;i++){
    if(i<right&&row[i]&&terrain.at(i*2,j*2)<0){
     if(start<0)start=i
    }else if(start>=0){
     pool.wet.fill(1,(j-2*pool.top)*pool.stride+start,(j-2*pool.top)*pool.stride+i)
     if(pool.spans)pool.spans.push(start/2-.25,j/2-.25,(i-start)/2)
     path.rect(start/2-.25,j/2-.25,(i-start)/2,.5)
     start=-1
    }
   }
  }
  return path
 }
 // Crop the exact wet spans to the camera or the reach of a landing wake.
 // The complete collision mask is independent of these cached graphics.
 function fordMask(p,left,right,top=p.top-.25,bottom=p.bottom){
  const path=new Path2D(),spans=p.spans
  for(let i=0;i<spans.length;i+=3){
   const y=spans[i+1]
   if(y<top)continue
   if(y>bottom)break
   const a=max(left,spans[i]),b=min(right,spans[i]+spans[i+2])
   if(b>a)path.rect(a,y,b-a,.5)
  }
  return path
 }
 function visibleFordMask(p){
  if(!p.viewMask||x0<p.viewLeft||x1>p.viewRight){
   p.viewLeft=x0-48;p.viewRight=x1+48
   p.viewMask=fordMask(p,p.viewLeft,p.viewRight)
  }
  return p.viewMask
 }
 // The torso falls past the gameplay coordinates. Wait for the lower body
 // to actually intersect visible water, then pin the impact in map space.
 function contact(s,rig,dt){
  if(rig.entry){rig.entry.age+=dt;return}
  const p=water[s.level]
  if(!p.mask)p.mask=waterMask(p,s.l)
  const hip=HikeMotion.project(rig.pose.hip)
  const sole=(HikeMotion.project(rig.pose.a0)[1]+HikeMotion.project(rig.pose.a1)[1])/2
  const x=hip[0]/4,bottom=max(hip[1]+9,sole+3)/4
  const previous=rig.waterProbe||bottom
  rig.waterProbe=bottom
  const wet=(x,y)=>x>=p.left&&x<p.right&&y>=p.top&&y<p.bottom&&
   p.wet[(Math.round(y*2)-2*p.top)*p.stride+Math.round(x*2)]
  // Probe across the body's width, favouring a few units of water below
  // the lip, so an isolated sliver of water cannot swallow the character.
  for(let y=max(p.top,previous-1);y<=bottom;y+=.5){
   if(y<s.y/4)continue
   for(const dx of [0,-1,1,-2,2,-3,3]){
    if(!wet(x+dx,y)||!wet(x+dx,y+2)||s.level===2&&!wet(x+dx,y-4))continue
    rig.entry={x:x+dx,y,age:0,force:.74+.5*unit((bottom-previous)/dt/140)}
    return
   }
  }
 }
 // Break the crest into short moving facets. River eddies sweep the wake
 // downstream faster than the sheltered pool. All surface paint is masked.
 function wake(hit,fall){
  const fast=level===1,age=hit.age,force=hit.force,life=fall?.88:.62
  const drift=age*(fast?11:2)
  if(age>=life)return
  const x=hit.x+drift*(fast?.32:-.47),y=hit.y+drift
  if(fall){
   const a=1-age/life
   glow(x,y,force*(11+age*14),force*(4+age*5),'#0c565f',.56*a)
   glow(x,y,force*(9+age*9),force*(3+age*4),'#ccffff',.78*a*a)
   for(let i=0;i<(quality?54:24);i++){
    const f=frac(.618*i),u=i*7.94,r=(f*8+age*(6+f*11))*force
    const px=x+r*cos(u),py=y+.34*r*sin(u)
    stroke(px,py,px+.5+f,py-.2,.28+f*.56,'#ebffff',a*a)
   }
  }
  for(let k=0;k<(fall?3:2);k++){
   const f=(age-k*.115)/(life-k*.115)
   if(f<0||f>=1)continue
   const r=force*(3+(fall?36:21)*(1-(1-f)*(1-f)))
   const batch=fast&&!fall,n=batch?8:quality?11:7
   if(batch)ctx.beginPath()
   for(let i=0;i<n;i++){
    const phase=i*3.81+k*2.13
    const start=(i+.08*sin(phase))*tau/n+k*1.3+.1*age
    const span=(.76+.23*cos(phase)-f*.24)*tau/n
    if(!batch)ctx.beginPath()
    for(let j=0;j<=6;j++){
     const u=start+span*j/6
     const radius=r*(1+.026*sin(5*u+age*7)+.018*sin(u*11-age*6))
     const px=x+radius*cos(u),py=y+radius*(fast?.29:.32)*sin(u)+.13*sin(phase+j)
     if(j===0)ctx.moveTo(px,py)
     else ctx.lineTo(px,py)
    }
    if(batch&&i<n-1)continue
    const bright=(1-f)*(batch?.5:(fall?.97:.58)*(.79+.21*cos(phase+age*9)))
    ctx.globalAlpha=alpha*bright*.35;ctx.strokeStyle='#075c6c';ctx.lineWidth=(1.45-f)*force;ctx.stroke()
    ctx.globalAlpha=alpha*bright;ctx.strokeStyle=i%3?'#e6ffff':'#98efee'
    ctx.lineWidth=(.83-.55*f)*force;ctx.stroke()
   }
  }
 }
 // Short fans of aerated water, then separate ballistic drops. Only airborne
 // spray can rise in front of a ledge. The base foam stays inside the mask.
 function spray(target,hit,ox,oy,scale){
  ctx=target
  const {age,force}=hit
  if(age>.59)return
  ctx.save()
  ctx.translate(ox+hit.x*4*scale,oy+hit.y*4*scale)
  ctx.scale(4*scale*force,4*scale*force)
  ctx.lineCap='round'
  const a=unit(age/.38),lift=4*a*(1-a),fade=(1-a)**.7
  for(let i=0;i<13&&a<1;i++){
   const side=i%2?1:-1,u=frac(i*.618+.23)
   const reach=side*(1+u*14)*(.44+1.25*a)
   const h=(4+11*frac(i*.379))*lift
   const base=side*(.3+4*u)
   ctx.beginPath();ctx.moveTo(base,0)
   ctx.quadraticCurveTo(reach*.59,-h*.91,reach,-h)
   ctx.quadraticCurveTo(.75*reach,-h*.7,base+side*2.6,0)
   ctx.closePath();ctx.fillStyle=i%3?'#a9edfc':'#f4ffff';ctx.globalAlpha=fade*.69;ctx.fill()
   ctx.globalAlpha=fade;ctx.strokeStyle='#eeffff';ctx.lineWidth=.24;ctx.stroke()
   ctx.beginPath();ctx.arc(reach,-h,.34+u*.51,0,tau);ctx.fill()
  }
  for(let i=0;i<(quality?42:22);i++){
   const u=frac(.618*i+.32),f=(age-.048*frac(i*.32))/(.22+.31*u)
   if(f<=0||f>=1)continue
   const speed=(i%2?1:-1)*(5+20*frac(i*.735)),h=6+14*u
   const x=speed*f,y=-4*h*f*(1-f)
   ctx.globalAlpha=.96*(1-f*f);ctx.strokeStyle=i%4?'#f3ffff':'#83e4f4'
   ctx.lineWidth=.38+.65*frac(i*.28)
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-speed*.016,y+.14*h*(.5-f));ctx.stroke()
  }
  ctx.restore()
 }
 // Two batches of whitewater plus one for the downstream eddies. Generate
 // only visible columns. All positions use world time, even at low FPS.
 function fordFoam(p){
  const first=Math.floor((x0-9)/24),last=Math.floor((x1+9)/24)
  for(let band=0;band<2;band++){
   ctx.beginPath()
   for(let col=first;col<=last;col++){
    for(let j=0;j<(quality?9:5);j++){
     const i=col*37+j*2+band,n=frac(i*.61803)
     const f=frac(i*.293+t*(.12+.16*n))
     const x=24*(col+n)+2*sin(t*2.7+i),y=p.top+f*(p.bottom-p.top)
     if(x<p.left||x>p.right||!p.wet[(Math.round(y*2)-2*p.top)*p.stride+Math.round(x*2)])continue
     const r=(2.5+4*frac(i*.457))*sin(PI*f)*(.69+.31*sin(i+t*4))
     const dy=.16*r*cos(i+f*9)
     ctx.moveTo(x-r,y-dy);ctx.quadraticCurveTo(x,y+r*.3,x+r,y+dy)
    }
   }
   ctx.lineWidth=band?.77:.62;ctx.globalAlpha=alpha*(band?.59:.39)
   ctx.strokeStyle=band?'#e1fffa':'#71ecdf';ctx.stroke()
  }
  ctx.beginPath()
  for(const [x,y,w] of [[119,202,9],[161,205,10],[193,210,9],[249,212,13],[288,202,9],[341,201,12],[390,190,15],[442,201,11],[466,209,12],[511,197,9],[588,183,11]]){
   if(!visible(x,y,w+6,10))continue
   for(let j=0;j<2;j++){
    const f=frac(t*.83+j/2+x*.13),cx=x+2*f,cy=y+5*f,rx=w+4*f,ry=2.4+f
    const start=.12+f*.9
    ctx.moveTo(cx+rx*cos(start),cy+ry*sin(start))
    ctx.ellipse(cx,cy,rx,ry,0,start,PI-start)
   }
  }
  ctx.globalAlpha=alpha*.46;ctx.lineWidth=.72;ctx.strokeStyle='#eeffff';ctx.stroke()
 }
 // Advect two scales of ripples across horizontal strips of the original
 // painting. Sampling from the source each frame avoids accumulated blur.
 function river(){
  const p=water[level]
  if(!p||y0>p.bottom||y1<p.top||x0>p.right||x1<p.left)return
  const fast=level===1,pool=level===3
  const a=max(x0-1,p.left),b=min(x1+1,p.right)
  if(!p.mask)p.mask=waterMask(p,lastScene.l)
  ctx.save();ctx.clip(fast?visibleFordMask(p):p.mask)
  // In the ford leave still paint between the moving bands. On sustained
  // slow frames keep the foam moving without sampling the painting at all.
  const stride=fast?4:quality?.88:1.56
  for(let y=p.top;y<p.bottom&&(!fast||quality);y+=stride){
   if(y<y0-stride||y>y1)continue
   const deep=unit((y-p.top)/52)
   const u=sin(.44*y-t*(fast?5.1:2.2)),v=sin(1.13*y-t*3.6)
   const dx=(1.08*u+.42*v+.18*sin(y*2.7+t*4))*(pool?.5:.68+deep*.34)
   const dy=(fast?.87:.47)*sin(.32*y-t*(fast?6.9:2.7))+.14*v
   patch(a,y,b-a,fast?1.85:stride+.23,dx,dy,fast?.52:.7)
   // A broken, shimmering reflection directly below the skylight.
   if(level===2&&y>171&&a<496&&b>439){
    const center=467+dx*3+3*sin(y*.2+t)
    const flicker=sin(y*1.6-t*4)+.55*u
    if(flicker>.03)stroke(center-8*flicker,y,center+5*flicker,y,.55,'#fff4ad',.49*flicker)
   }
  }
  if(fast){
   fordFoam(p)
   ctx.restore()
   return
  }
  // Transparent short crests fan out toward the foreground. Thin the current
  // near the sides of the valley. Eddies use this same stencil.
  const count=Math.ceil((p.right-p.left)*(quality?1.15:.65))
  for(let i=0;i<count;i++){
   const home=p.left+frac(i*.61803399)*(p.right-p.left)
   if(home<x0-36||home>x1+36)continue
   const n=frac(i*.38131),speed=.036+.049*n
   const f=frac(t*speed+frac(i*.27185)),y=p.top+(p.bottom-p.top)*f
   const x=home-7*f+2*sin(i+t*2.7)
   if(!visible(x,y,9,2))continue
   const pulse=.5+.5*sin(i*35+t*(3+2*n))
   const w=(1.1+4*n)*(.25+pulse)*(.7+f*.55)
   const angle=.035*sin(i+t)
   const light=sin(f*PI)*pulse*.46
   stroke(x-w,y-angle*w,x+w,y+angle*w,.27+.35*n,n>.31?'#e1fffa':'#71ecdf',light)
   if(pulse>.88)stroke(x-.25*w,y+.81,x+.43*w,y+.72,.34,'#ffffff',light*.86)
   if(quality&&pulse>.88&&i%6===1){
    const sparkle=(pulse-.88)/.12
    glow(x,y,4,2.5,'#cdffff',sparkle*light)
    stroke(x,y-1.4*sparkle,x,y+1.4*sparkle,.4,'#ffffeb',sparkle*light)
   }
  }
  if(level===2)glow(467,198,28,34,'#ffe389',.13+.05*sin(2.9*t))
  if(pool)glow(77,425,32,21,'#57ffff',.24+.11*sin(2*t))
  ctx.restore()
 }
 function cascade(x,y,u,v,w,bend){
  const h=v-y,large=h>75
  if(!visible((x+u)*.5,y+h*.5,abs(u-x)*.5+w*3+abs(bend),h*.5+12))return
  const center=f=>x+(u-x)*f+4*bend*f*(1-f)
  if(large){
   // Advect the brush strokes down the curved channel, fading at the lip.
   for(let j=0;j<54;j++){
    const f=j/54,span=w*(.54+.65*f),d=sin(17*f-9*t+x)*3+sin(51*f-15*t)
    patch(center(f)-span,y+f*h,span*2,h/54+.25,(u-x)*d/h,d,.62*sin(PI*f))
   }
  }
  const count=(large?52:9)*(quality?1:.56)
  for(let i=0;i<count;i++){
   const n=frac(i*.618+x),p=frac((t*(.84+.4*n)+i*.3184)*(large?1:1.86))
   const f=p*(.44+.56*p),end=min(1,f+.022+.09*n)
   const strip=(2*n-1)*w
   stroke(center(f)+strip*(.57+.6*f),y+h*f,center(end)+strip*(.57+.6*end),y+h*end,
    large?.28+.8*frac(i*.719):.38,'#ebffff',(.24+.43*n)*sin(PI*p))
   const q=frac(i*.274+t*1.71)
   const dx=(n-.5)*(large?37:9)
   const height=(large?10:3)*4*q*(1-q)*frac(i*.392)
   if(quality||large)stroke(u+dx*q,v-height,u+dx*q+.22,v-height+.43,large?.58:.34,'#ecffff',.83*(1-q))
  }
  glow(u,v,w*1.9+3,w*.85+1.2,'#d8fcff',.35+.1*sin(t*6+x))
  if(large)glow(u+5*sin(t*1.2),v-5+2*cos(t),33,19,'#c0edff',.25)
 }
 function lightShaft(x,y,u,v,r,color,power){
  if(!visible((x+u)/2,(y+v)/2,abs(u-x)/2+r,(v-y)/2))return
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(x-u,v-y))
  const h=Math.hypot(x-u,y-v)
  for(let i=0;i<6;i++){
   const a=i?2+i%3:r,p=(i?sin(i*7)*r*.72:0)+sin(t*.57+i)*r*.065
   const g=ctx.createLinearGradient(0,0,0,h)
   g.addColorStop(0,color+'00');g.addColorStop(.16,color);g.addColorStop(1,color+'00')
   ctx.fillStyle=g;ctx.globalAlpha=alpha*power*(i?.095:.15)*(.82+.18*sin(.87*t+2*i))
   ctx.beginPath();ctx.moveTo((p-a)*.26,0);ctx.lineTo((p+a)*.26,0)
   ctx.lineTo(p+a,h);ctx.lineTo(p-a,h);ctx.fill()
  }
  ctx.restore()
  glow(x,y,r*.92,r*.88,color,.35*power)
 }
 function sky(){
  if(level===2){
   lightShaft(405,7,329,135,36,'#ffdb84',1.4)
   glow(27,44,68,63,'#ffe9a4',.22+.12*sin(t*.74))
   for(const [x,y,to] of [[183,47,182],[234,73,149],[477,45,160],[574,85,157],[128,32,110]]){
    const f=frac(.55*t+x*.291),v=y+(to-y)*f*f
    stroke(x,v,x,v+1+f,.56,'#bcf9ff',.78*sin(PI*f))
   }
   return
  }
  const warm=level===7||level===9
  if(level===0)lightShaft(137,0,42,145,44,'#fff492',1)
  if(level===0)lightShaft(226,492,147,677,53,'#fff5b2',.87)
  if(level===3)lightShaft(28,38,96,353,34,'#fff6bc',1.5)
  if(level===7)lightShaft(166,20,117,156,50,'#ffe4b8',1)
  if(level===9)lightShaft(64,8,142,166,74,'#ffca68',1.1)
  if(level===9)lightShaft(99,0,221,142,66,'#ffdc88',.95)
  if(level===3)return
  // Broad penumbras are world anchored. A following pool of warm light
  // opens up on the rock as the trailing cloud passes.
  for(let i=0;i<9;i++){
   const x=level===6||level===8?i*98-40:118+108*sin(i*3.4)
   const y=level===6||level===8?100+85*cos(i*3.4):i*96
   const cx=x+82*sin(t*.32-i*.92),cy=y+26*sin(t*.49+3*i)
   glow(cx,cy,146,70,'#163753',.18)
   glow(cx-96,cy+31,92,50,warm?'#ffbb65':'#ffed96',.115)
  }
  if(warm){
   const x=level===7?166:64
   glow(x,17,88,73,'#ffbc6b',.31+.08*sin(.75*t))
   glow(x,level===7?21:8,32,15,'#ffffba',.54+.15*sin(t*.77))
  }
 }
 function mist(){
  const bridge=level===6,forest=level===7
  if(forest||bridge||level===4||level===8||level===9){
   const wide=bridge||level===8
   for(let i=0;i<9;i++){
    const p=i*.78+t*.24,x=wide?i*93+39*sin(p):124+111*sin(i*4.71)+33*sin(p)
    const y=(wide?186+40*cos(i*3):i*93)+9*cos(p*1.6)
    const a=forest?.39:.19
    glow(x,y,84,22,forest?'#fff0ed':'#e3f8ff',a)
    glow(x+26+7*cos(p),y-9,51,14,'#fff9ef',a*.6)
   }
   if(level===8){
    // The cloud bank squeezes through the notch below the two takeoff lips.
    for(let i=0;i<4;i++){
     const f=frac(t*.104+i/4)
     glow(320+14*sin(8*f),244-131*f,71-43*f,23,'#fffaf3',.42*sin(PI*f))
    }
   }
  }
 }
 function air(){
  const bridge=level===6,forest=level===7
  // Use fixed world-space seeds. Only the visible cells emit particles.
  for(let col=Math.floor(x0/80);col<=Math.floor(x1/80);col++){
   for(let row=Math.floor(y0/80);row<=Math.floor(y1/80);row++){
    const seed=col*71+row*109+level*273
    if(bridge&&gust>.02){
     for(let j=0;j<2;j++){
      const n=seed+j,f=frac(t*1.46+n*.274),x=(col+frac(n*.684))*80+f*24,y=(row+f)*80
      const bend=9*sin(n*7+f*3)
      ctx.beginPath();ctx.moveTo(x,y)
      ctx.bezierCurveTo(x+bend,y+19,x+23-bend,y+13,x+18,y+38)
      ctx.globalAlpha=alpha*gust*sin(PI*f)*.52;ctx.lineWidth=.58;ctx.strokeStyle='#fcffff';ctx.stroke()
      ctx.beginPath();ctx.moveTo(x+5,y+9);ctx.quadraticCurveTo(x+15,y+14,x+17,y+21)
      ctx.globalAlpha*=.6;ctx.lineWidth=.31;ctx.stroke()
     }
    }
    const lanterns=forest||level===3,leaf=[0,4,5,6,9].includes(level)
    for(let j=0;j<(level===5?7:3);j++){
     const i=seed+13*j,n=frac(i*.27185),phase=t*2.8+i
     const f=frac(t*(leaf?.15+.09*n:.047)+i*.391)
     const x=(col+frac(i*.617))*80+(f-.5)*wind*24+6*sin(phase*.53)
     const y=(row+f)*80+2*sin(phase)
     const life=sin(f*PI)
     if(leaf){
      const size=.92+1.65*n,side=cos(phase*1.4),a=phase*.7
      ctx.save();ctx.translate(x,y);ctx.rotate(a)
      ctx.globalAlpha=alpha*life*(.74+.2*side)
      ctx.fillStyle=(level===5?['#e98610','#ffda33']:
       level===4||level===9?['#f9908c','#ffe1ca']:['#87a237','#d9d766'])[side>0?1:0]
      ctx.scale(size,size*(.1+.5*abs(side)))
      ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(0,-1.7,1,0)
      ctx.quadraticCurveTo(.2,1.65,-1,0);ctx.fill()
      ctx.fillStyle='#fff0a3';ctx.fillRect(-.85,-.06,1.46,.13);ctx.restore()
     }else{
      const a=life*(.56+.44*sin(phase))
      if(lanterns&&quality)glow(x,y,5,5,'#fff076',a*.79)
      stroke(x,y,x+.16,y+.15,lanterns?1.34:.72,'#fff3ad',a*.95)
     }
    }
   }
  }
 }
 // Account for each display frame once, independently of layer repaints.
 function advance(s,dt){
  // Lower strip and particle counts after sustained long frames. Rendering
  // quality never affects wind force, input, elapsed time or terrain queries.
  if(dt>0)slow=min(60,max(0,slow+(dt>1/38?1:-.45)))
  if(slow>21)quality=0
  else if(slow<5)quality=1
  clock+=dt
  level=s.level;t=clock
  if(lastScene!==s){splash=null;wasAirborne=false;lastScene=s}
  if(level===1){
   if(wasAirborne&&!s.bound&&s.stage==='walk')splash={x:s.x/4,y:s.y/4+7,time:t,force:.67}
   wasAirborne=!!s.bound||s.stage==='jump'
  }
  // Leaves and streamers catch the approaching gust before it reaches the
  // hiker. Only the physics wind moves the player.
  const approach=level===6?ease(s.windLead/.8)*(1-ease((s.windLead-1)/.22)):0
  gust=max(s.wind||0,.48*approach)
  wind=[.88,1,.26,.45,1.1,1.4,.9,.65,1.1,.85][level]+gust*1.65
  if(splash){
   splash.age=t-splash.time
   if(splash.age>.62)splash=null
  }
 }
 function paint(target,layer,source,ox,oy,scale,width,height,opacity=1,entry=null){
  if(opacity<=0||layer==='wake'&&!entry&&!splash)return
  if(level===1&&layer!=='wake'&&layer!=='ripples')return
  const s=lastScene
  ctx=target;img=source;alpha=opacity
  const z=scale*4
  kx=img.naturalWidth/s.l.width;ky=img.naturalHeight/s.l.height
  x0=max(0,-ox/z);x1=min(s.l.width,(width-ox)/z)
  y0=max(0,-oy/z);y1=min(s.l.height,(height-oy)/z)
  ctx.save();ctx.translate(ox,oy);ctx.scale(z,z)
  ctx.beginPath();ctx.rect(0,0,s.l.width,s.l.height);ctx.clip();ctx.lineCap='round'
  if(layer==='ripples'){
   river()
  }else if(layer==='terrain'){
   foliage()
   river()
   for(const fall of falls[level])cascade(...fall)
   air()
  }else if(layer==='lighting'){
   sky()
   mist()
  }else if(layer==='wake'){
   // Impact rings respond on the very frame the feet touch water.
   const pool=water[level]
   if(pool){
    if(!pool.mask)pool.mask=waterMask(pool,s.l)
    if(splash&&!entry){
     if(!splash.mask)splash.mask=fordMask(pool,splash.x-22,splash.x+22,splash.y-8,splash.y+14)
     ctx.clip(splash.mask)
    }else ctx.clip(pool.mask)
    if(splash)wake(splash,false)
    if(entry)wake(entry,true)
   }
  }
  ctx.restore()
  // Fade the separate light pass with the painting above the joystick.
  // Otherwise a moving cloud can reveal the straight bottom of the map.
  const bottom=oy+s.l.height*z
  if((layer==='lighting'||layer==='ripples')&&bottom<height+114){
   ctx.save()
   const fade=ctx.createLinearGradient(0,bottom-114,0,bottom)
   fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'#000')
   ctx.globalCompositeOperation='destination-out'
   ctx.fillStyle=fade
   ctx.fillRect(0,bottom-114,width,116)
   ctx.restore()
  }
 }
 return {advance,paint,contact,spray,get quality(){return quality}}
}
