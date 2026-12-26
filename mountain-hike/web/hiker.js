// Draw the articulated pose in depth order. Canvas transforms only orient
// individual pieces of equipment. The joints themselves come from movement.js.
function hiker(X,Y,g){
 const m=rig,p=m.pose,k=scale*m.k,fall=s.stage==='fall'||s.stage==='lost'
 const loose=!!m.rag,opacity=c.globalAlpha
 const screen=v=>{
  const [x,y]=HikeMotion.project(v)
  return [x*scale+ox,y*scale+oy]
 }
 const pos=name=>screen(p[name])
 const centre=(a,b,t=.5)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
 const near=(a,dx,dy)=>[a[0]+dx*k,a[1]+dy*k]
 const dots=(a,r,col)=>circle(...a,k*r,col)
 const stroke=(a,b,col,w)=>line([a,b],col,k*w)
 const ellipse=(a,w,h,col,angle=0)=>{
  c.beginPath();c.ellipse(...a,w*k,h*k,angle,0,PI*2);c.fillStyle=col;c.fill()
 }
 function shadow(v,r){
  const z=HikeMotion.terrainZ(s,v[0],v[1]),height=max(0,v[2]-z),floor=screen([v[0],v[1],z])
  if(height>70||fall||s.jumpZ>0)return
  c.globalAlpha=.32*clamp(1-height/74,0,1)
  ellipse(near(floor,2,1),r+height*.09,r*.42,'#291b16',-.15)
  c.globalAlpha=opacity
 }
 shadow(p.hip,17)
 if(loose){shadow(p.chest,14);shadow(p.head,11)}
 for(let i=0;i<2;i++)shadow(p['a'+i],7)
 for(const q of m.particles){
  const a=screen(q.p)
  c.globalAlpha=clamp(q.life*4,0,1)
  ellipse(a,2.4,1.4,g.wet?'#b9e9f7':'#e5bb80',q.v[0]*.06)
 }
 c.globalAlpha=opacity
 const layers=[]
 function layer(keys,fn,bias=0){
  const depth=keys.reduce((d,key)=>d+p[key][1]*.83+p[key][2]*.71,0)/keys.length
  layers.push({depth:depth+bias*m.k,fn})
 }
 function padded(a,b,width,fill,shade,border){
  stroke(a,b,border,width+2.1)
  stroke(a,b,shade,width)
  stroke(near(a,-.9,-.7),near(b,-.9,-.7),fill,width*.73)
 }
 for(let i=0;i<2;i++){
  const j=i?1:-1,H='h'+i,K='k'+i,A='a'+i,T='t'+i,S='s'+i,E='e'+i,W='w'+i
  const hip=pos(H),knee=pos(K),ankle=pos(A),toe=pos(T),shoulder=pos(S),elbow=pos(E),hand=pos(W)
  layer([H,K],()=>{
   padded(hip,knee,11,'#41575a','#283a41','#192724')
   stroke(centre(hip,knee,.3),centre(hip,knee,.55),'#596b63',6)
  })
  layer([K,A],()=>{
   padded(knee,ankle,8.8,'#496062','#293c40','#162928')
   stroke(centre(knee,ankle,.75),ankle,'#b7a684',7.6)
  })
  layer([A,T],()=>{
   const bottom=near(ankle,0,3)
   stroke(bottom,near(toe,0,1.7),'#251a17',10)
   stroke(ankle,toe,'#70432c',8.6)
   stroke(bottom,near(toe,0,2),'#dfa059',2.4)
   dots(near(ankle,-.5,-.7),3.3,'#9d5a2d')
  },2)
  layer([S,E],()=>padded(shoulder,elbow,10.3,'#ff8331','#ce4918','#752e18'))
  layer([E,W],()=>{
   padded(elbow,hand,8,'#f78532','#d24c17','#762e14')
   stroke(centre(elbow,hand,.82),hand,'#243f40',8.2)
   dots(hand,4.3,'#422925');dots(near(hand,-.4,-.7),3.3,'#f6b574')
  },1)
 }
 const hip=pos('hip'),chest=pos('chest'),head=pos('head'),bag=pos('pack')
 const torsoAngle=atan(chest,hip)
 function atan(top,bottom){return Math.atan2(top[0]-bottom[0],bottom[1]-top[1])}
 layer(['hip','chest'],()=>{
  padded(hip,chest,23,'#fb7026','#d8421d','#742e18')
  const belt=centre(hip,chest,.14)
  stroke(near(belt,-9,0),near(belt,9,0),'#533930',3.7)
  for(let i=0;i<2;i++){
   const strap=centre(chest,pos('s'+i),.72)
   stroke(strap,centre(hip,strap,.34),'#44372a',3.4)
  }
 })
 layer(['pack'],()=>{
  c.save();c.translate(...bag);c.rotate(torsoAngle);c.scale(k,k)
  const panel=(x,y,w,h,r,col)=>{c.fillStyle=col;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()}
  panel(-12,-14,24,30,7,'#492f22');panel(-10.5,-12.5,21,27,6,'#b46520')
  panel(-9,-12,18,22,5,'#eb9c2e');panel(-10,-11,20,9,4,'#ffcd62')
  panel(-7,3,14,9,2,'#8e4b22');panel(-7,3,14,6,2,'#ce7420')
  panel(-2,-5,4,5,1,'#513822');panel(-1,-4,2,2,1,'#fce8b6')
  panel(8,0,5,10,2,'#316466');panel(9,-2,3,3,1,'#fff6dc')
  c.restore()
 },2)
 layer(['head'],()=>{
  c.save();c.translate(...head);c.rotate(atan(head,chest));c.scale(k,k)
  const side=sin(m.angle),front=loose?p.head[1]-p.chest[1]>1:cos(m.angle)<-.16
  circle(0,0,12,'#44251d')
  if(front||abs(side)>.48){
   const x=side*5
   circle(x,1.5,9.4,'#f3b279')
   for(const j of [-1,1])if(front||j*side>0)circle(x+j*3.7,2.3,1.3,'#442b1e')
   circle(-side*4,3,2.7,'#d48654')
  }
  const brim=side*10
  circle(0,-5,11.9,'#8f301b');circle(-.5,-5.7,10.8,'#fb5925')
  line([[-6+brim,-4],[6+brim,front?-2:-5]],'#982d15',5)
  line([[-6+brim,-5],[6+brim,front?-3:-6]],'#ff9234',3.5)
  circle(-1,-16,2.1,'#ffb246')
  if(!front&&abs(side)<.6)line([[-4,2],[4,2]],'#7a311e',3.5)
  c.restore()
 },2)
 layers.sort((a,b)=>a.depth-b.depth)
 for(const part of layers)part.fn()
 if(!loose&&s.stage!=='jump'){
  const y=min(head[1]-25*k,Y-111*k)
  line([[X-26,y],[X+26,y]],'#0c261cee',7);line([[X-14,y],[X+14,y]],'#dec38f',4)
  circle(X+clamp(s.tilt,-1.25,1.25)*20,y-s.pitch*5,4.8,'#fff','#244637',1.4)
 }
}
