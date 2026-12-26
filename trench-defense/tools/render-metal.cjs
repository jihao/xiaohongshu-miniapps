// Offline sprite baker. Run with Node and sharp. The game only loads the WebP textures.
const sharp=require('sharp');
const path=require('path');
const out=process.argv[2]||path.resolve(__dirname,'../web');
const S=3,N=400*S,NN=N*N;
const {min,max,sqrt,floor,sin,cos,abs,pow,exp,PI}=Math;
const clamp=n=>min(1,max(0,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const noiseTable=new Float32Array(65536);
let seed=9546;
function rnd(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }
for(let i=0;i<noiseTable.length;i++)noiseTable[i]=rnd();
function noise(x,y) {
  const ix=floor(x),iy=floor(y),j=(ix+iy*317)&65535;
  const u=smooth(x-ix),v=smooth(y-iy);
  return lerp(lerp(noiseTable[j],noiseTable[j+1&65535],u),
              lerp(noiseTable[j+317&65535],noiseTable[j+318&65535],u),v);
}
const steel=0,dark=1,olive=2,brass=3,wood=4,iron=5,black=6,glass=7,groove=8,leather=9;
const palettes=[
  [87,85,92],[61,59,62],[99,97,74],[195,139,61],[136,70,32],
  [112,107,103],[30,27,25],[0,0,0],[14,12,12],[93,49,24]
];
const part=new Uint16Array(NN),imgs=new Float32Array(NN*3);
const shadow=[], scuffs=new Float32Array(NN);
let index=0;
function reset() {
  part.fill(0);scuffs.fill(0);index=0;
  // Broken scratches, mostly across the brushed metal grain.
  for(let i=0;i<10000;i++) {
    const x=rnd()*N,y=rnd()*N,a=(rnd()-.5)*(i%3?1.4:PI);
    const l=(1+pow(rnd(),5)*23)*S,s=rnd();
    for(let k=0;k<l;k++) {
      const t=floor(x+cos(a)*k)+N*floor(y+sin(a)*k);
      scuffs[t]=s*(.3+rnd()*.7);
      if(i%5===0)scuffs[t+N]=-.45*s;
    }
  }
}
function shade(i,x,y,nx,ny,nz,paint,edge,ambient) {
  if(paint===glass) {
    const sky=clamp(.53-ny*1.7+nx*.17);
    const sun=pow(clamp(.82+.25*nx-.33*ny),16);
    const glare=exp(-((nx-.42)**2+(ny+.46)**2)*68);
    const v=(.22+.78*nz)*(.65+noise(x/12,y/7)*.35);
    imgs[3*i]=(22+sky*35+sun*65+glare*120)*v;
    imgs[3*i+1]=(21+sky*47+sun*43+glare*110)*v;
    imgs[3*i+2]=(16+sky*60+sun*16+glare*93)*v;
    return;
  }
  const patina=noise(.057*x,.074*y),fleck=noise(x*.49,y*.57),fine=noise(x*1.28,y*1.4);
  const grain=(rnd()-.5)*.16+(fine-.5)*.16+(patina-.5)*.22+(fleck-.5)*.13;
  const scrape=scuffs[i], scratch=max(0,scrape-.09);
  const variation=grain+(noise(x*.1,y*1.78)-.5)*.08;
  const isWood=paint===wood||paint===leather;
  const chip=clamp((fleck*.42+fine*.29+patina*.29+scratch*.16-.678)*8);
  const wear=clamp(chip*.69+scratch*.39+edge*(.35+fleck*.49));
  const rough=variation*.25;
  const lum=clamp(.86*nx-.47*ny+.24*nz+rough);
  const refl=pow(clamp(.56*nx-.35*ny+.753*nz+rough*.25),23);
  const sky=pow(clamp(-.16*nx-.14*ny+.977*nz),5);
  const side=pow(clamp(-.89*nx-.15*ny+.43*nz),12);
  let light=(.46+.5*sky+lum*.21+side*.29+variation+min(0,scrape)*.32)*ambient;
  if(paint===brass)light*=1.18;
  let spec=(.66*refl+.24*pow(lum,4)+side*.11)*(.77+variation*1.7+wear*.64);
  if(paint===groove || paint===black)spec*=.18;
  if(isWood) {
    const g=x*.98+noise(x*.053,y*.013)*6+sin(y*.05)*1.5;
    light*=.58+noise(g*.23,y*.016)*.43+noise(g*2,y*.042)*.35;
    spec*=.47;
  }
  if(paint===olive)spec*=.68;
  const rim=clamp((nx*.75-ny*.56+.28)*1.08)*edge*(.6+fleck*.56);
  const sunline=exp(-((nx-.615)**2*34+ny*ny*19))*pow(nz,1.4);
  const polish=paint===steel||paint===iron?1:paint===dark?.62:paint===olive?.64:.35;
  const warm=spec*182+lum*18+rim*123+wear*(paint===groove?4:78)+
    sunline*polish*(1.05+variation*2.4+scratch*.6)*199;
  const palette=palettes[paint];
  const blue=sky*clamp(.71-nx)*(!isWood && paint!==brass ? 1:.12);
  const k=i*3;
  imgs[k]=palette[0]*light+warm;
  imgs[k+1]=palette[1]*light+warm*.711+blue*6;
  imgs[k+2]=palette[2]*light+warm*.382+blue*16;
}
// Rasterize a signed distance surface. The rounded border has its own normal,
// independent of the underlying cylindrical or planed surface.
function surface(x0,y0,x1,y1,paint,bevel,depth,fn){
  const id=++index;shadow[id]=depth;
  const start=max(0,floor((x0+200)*S)),end=min(N,Math.ceil((x1+200)*S));
  for(let v=max(0,floor(y0*S));v<min(N,y1*S);v++){
    const y=(v+.5)/S;
    for(let u=start;u<end;u++){
      const x=(u+.5)/S-200,i=v*N+u;
      const d=fn(x,y);
      if(!d || d[0]<0)continue;
      let [dist,nx,ny,edgeX,edgeY,ao=1]=d;
      const b=clamp(1-dist/bevel),edge=clamp(b*2);
      const nz=sqrt(max(0,1-nx*nx-ny*ny));
      const xx=nx*(1-b)+edgeX*b,yy=ny*(1-b)+edgeY*b,zz=nz*(1-b)+.12*b;
      const length=sqrt(xx*xx+yy*yy+zz*zz)||1;
      shade(i,x,y,xx/length,yy/length,zz/length,paint,edge,ao);
      part[i]=id;
    }
  }
}
// Tapered sections of a receding receiver. Positive curve creates a
// cylindrical surface, lip rounds off the visible ends in perspective.
function body(y,z,a,b,p=steel,curve=.05,lip=0,bev=1.4,x=0,end=x,depth=5) {
  const w=max(a,b);
  surface(min(x,end)-w,y-abs(lip),max(x,end)+w,z+abs(lip),p,bev,depth,(xx,yy)=>{
    const t=clamp((yy-y)/(z-y)),c=lerp(x,end,t),r=lerp(a,b,t),q=(xx-c)/r;
    if(abs(q)>1)return;
    const arch=sqrt(1-q*q),dy=lip*arch;
    const left=r-abs(xx-c),top=yy-y+dy,bottom=z-yy-dy;
    const d=min(left,top,bottom);
    if(d<0)return;
    const sign=q>0?1:-1;
    const ex=d===left?sign:q*abs(lip)/r*(d===top?1:-1);
    const ey=d===left?-.16:d===top?-1:1;
    const roll=curve<.1 ? .58*smooth(clamp(1-left/min(9,r*.24))) : 0;
    return [d,q*curve+sign*roll,-.02,ex,ey,.81+.19*clamp(left/(r*.13))];
  });
}
function cyl(y,z,a,b,p=steel,x=0,end=x,lip=a*.24,bev=1.2){
  body(y,z,a,b,p,.985,lip,bev,x,end,7);
}
function bar(x,y,tx,ty,r,p=steel,bev=.7,depth=3){
  const w=tx-x,h=ty-y,l=w*w+h*h||1;
  surface(min(x,tx)-r,min(y,ty)-r,max(x,tx)+r,max(y,ty)+r,p,bev,depth,(a,b)=>{
    const t=clamp(((a-x)*w+(b-y)*h)/l);
    const dx=a-x-w*t,dy=b-y-h*t,d=sqrt(dx*dx+dy*dy);
    if(d>r)return;
    return [r-d,dx/r*.9,dy/r*.9,dx/(d||1),dy/(d||1)];
  });
}
function oval(x,y,w,h,p=steel,dome=.15,bev=1,depth=4,hole=0){
  surface(x-w,y-h,x+w,y+h,p,bev,depth,(u,v)=>{
    const dx=(u-x)/w,dy=(v-y)/h,r=sqrt(dx*dx+dy*dy);
    if(r>1 || r<hole)return;
    const inner=hole && r-hole<1-r;
    const t=inner?-1:1;
    return [min(w,h)*(inner?r-hole:1-r),dx*dome,dy*dome,t*dx/(r||1),t*dy/(r||1)];
  });
}
function screw(x,y,r=4,p=iron,slot=true){
  const h=r*.75;
  oval(x,y+.9,r+.6,h+1,groove,.2,.3,2);
  oval(x,y,r,h,p,.73,.6,2);
  if(!slot)return;
  const a=cos(x*78+y*35)*1.5;
  bar(x-r*.68*cos(a),y-h*.68*sin(a),x+r*.68*cos(a),y+h*.68*sin(a),.62,groove,.22,0);
}
function sight(x,y,r) {
  bar(x,y+r,x,y-1,r*.085,iron);
  oval(x,y,r,r,dark,.1,1,5,.78);
  oval(x,y,r*.92,r*.92,steel,.22,.68,1,.865);
}
function plate(y,z,a,b,p=steel,x=0,end=x,bev=1.6) {
  body(y,z,a,b,p,.07,0,bev,x,end,6);
}
async function bake(name){
  const buf=Buffer.alloc(NN*4);
  for(let i=0;i<NN;i++) {
    if(!part[i]) continue;
    const id=part[i];
    let ao=0,cast=0;
    // Multi-scale contact shade and warm sun cast from the upper right.
    for (let k=0;k<12;k++) {
      const a=k*2.4,r=1.1+(k%4)**2*.84;
      const other=part[i+Math.round(r*S*cos(a))+N*Math.round(r*S*sin(a))];
      if(other>id)ao+=.066*clamp(shadow[other]/r);
      const off=(k+1)*S;
      const cover=part[i+off-N*Math.round(off*.74)];
      if(cover>id && shadow[cover]>.58*k)cast+=.085;
    }
    const m=(1-ao)*(1-.62*cast);
    for(let j=0;j<3;j++) buf[4*i+j]=min(255,max(0,imgs[3*i+j]*m));
    buf[4*i+3]=255;
  }
  const image=sharp(buf,{raw:{width:N,height:N,channels:4}});
  if(name==='bolt')image.extract({left:220*S,top:260*S,width:110*S,height:80*S}).resize(220,160);
  else image.resize(728,728);
  await image.webp({quality:86,effort:5,smartSubsample:true}).toFile(path.join(out,name+'.webp'));
}
function muzzle(r) {
  cyl(10,175,r,r*3.2,dark);
  cyl(8,18,r+2,r+3,steel);
  cyl(8,10,r+3,r+3,dark);
  cyl(29,35,r+5,r+6);
  plate(3,25,2,3,iron);
  for(const s of [-1,1])plate(1,20,1.8,2.1,dark,6*s,7*s);
}
function light() {
  muzzle(9);
  for(let j=0;j<17;j++){
    const y=38+j*3.5,w=16+j*.95;
    cyl(y,y+3.1,w,w+.3,steel,0,0,w*.23,.6);
  }
  cyl(95,154,32,37,dark);
  for(const s of [-1,1]){
    bar(26*s,129,104*s,295,5,dark);
    bar(90*s,264,104*s,295,6,steel);
    bar(99*s,294,110*s,291,3,iron);
    bar(30*s,138,42*s,171,7,iron);
    screw(40*s,165,4);
    cyl(178,432,12,25,wood,s*41,s*77);
  }
  plate(116,436,36,84,dark);
  plate(143,403,39,76,steel);
  for(const s of [-1,1]){
    bar(s*34,154,s*61,405,3.6,iron);
    screw(s*41,229,3);
    screw(s*53,345,5);
  }
  // Browned, fluted box magazine offset from the line of sight.
  plate(78,236,23,33,dark,23,32);
  plate(68,226,18,28,steel,22,32);
  plate(66,74,20,20,iron,22);
  for(let j=-1;j<=1;j++){
    bar(22+j*10,84,32+j*15,202,3.6,dark,1,2);
    bar(22+j*10+1,86,32+j*15+1,201,1.9,steel,.65,2);
  }
  plate(197,230,32,35,dark,31,34);
  plate(203,216,33,34,steel,32,33);
  screw(52,210,3.4);
  plate(172,230,14,17,dark,-21,-25);
  plate(178,212,10,11,iron,-21,-25);
  screw(-24,201,3.4);
  sight(-21,157,17);
  plate(238,266,39,42,dark);
  plate(243,264,33,35,steel);
  for(const x of [-23,23]) screw(x,253,4.4);
  cyl(271,444,27,50,dark);
  cyl(278,421,20,35,steel);
  cyl(293,304,29,31,iron);
  plate(302,324,15,16,dark);
  screw(0,313,5);
}
function belt() {
  for(let k=10;k>=0;k--){
    const y=226+16*k+k*k*.29,x=-80-k*6.6;
    const h=6.2+k*.51;
    bar(x-25,y+1,x+65,y-6,h+1,dark);
    bar(x-28,y,x+21,y-4,h,brass,.6);
    bar(x-24,y,x+12,y-3,h*.94,brass,.65);
    oval(x-28,y,h*.57,h,brass,.45,.8);
    oval(x-28,y,h*.26,h*.52,dark,.65,.55);
    plate(y-h-3,y+h-3,5,5,dark,x-2,x-1,.78);
    bar(x+6,y-3,x+46,y-5,h,brass,.75);
  }
}
function heavy() {
  muzzle(10);
  cyl(42,186,23,51,dark);
  cyl(43,148,23,44,steel);
  for(let j=0;j<7;j++) {
    const r=3.2+.44*j;
    for(const s of [-1,0,1]){
      const x=s*(11+j*1.8),y=46+j*13-j*.65+(s?4:0);
      oval(x,y,r*1.18,r*.98,iron,.32,.72,0);
      oval(x,y-.45,r,r*.80,groove,.1,.27,0);
    }
  }
  cyl(138,185,46,56,dark);
  for (const y of [140,150,160]) cyl(y,y+6,y*.34,y*.34+1,steel);
  belt();
  for(const s of [-1,1]){
    cyl(233,426,16,23,dark,70*s,121*s);
    plate(250,298,20,25,steel,79*s,90*s);
    screw(87*s,278,7);
  }
  plate(162,433,54,118,dark);
  plate(165,416,47,98,steel);
  plate(224,332,67,93,dark);
  plate(215,317,59,79,steel,0,0,3);
  plate(220,273,47,54,dark);
  plate(221,267,46,52,steel);
  for(const s of [-1,1]){
    plate(188,251,9,11,dark,s*59,s*74);
    screw(s*67,216,4,iron,false);
    screw(s*44,256,4,iron,false);
    screw(s*61,300,5,steel,false);
    bar(s*68,325,s*84,430,5,iron);
    plate(124,202,4,7,steel,23*s,31*s);
  }
  plate(120,128,27,27,steel);
  plate(175,209,32,37,dark);
  plate(180,200,26,27,steel);
  sight(0,153,16);
  screw(0,191,6);
  plate(275,310,17,19,dark);
  plate(281,298,14,15,iron);
  bar(-22,308,22,308,5,steel);
  cyl(333,450,38,63,dark);
  cyl(343,427,34,44,steel);
}
function launcher() {
  cyl(11,437,29,147,olive);
  cyl(11,20,31,34,dark);
  cyl(10,13,34,35,steel);
  plate(1,17,2,2.5,iron);
  for(const y of [48,55,126,218,323,331]) {
    const w=32+y*.284;
    cyl(y,y+8,w,w+2,(y===55||y===331)?dark:steel);
    if(y===126||y===218) {
      cyl(y+8,y+28,w+1,w+7,olive);
      for(const s of [-1,1])screw(s*w*.52,y+3,3.8);
    }
  }
  for(let i=0;i<9;i++) {
    const y=251+i*9,w=31+y*.279;
    cyl(y,y+10,w,w+3,leather,0,0,w*.19,.85);
  }
  for (const s of [-1,1]){
    bar(s*65,226,s*93,340,6,dark);
    bar(s*66,230,s*91,337,3,steel);
    screw(s*67,237,3.5);
    screw(s*89,332,4);
  }
  plate(31,160,5,14,steel,-39,-77);
  plate(38,60,12,13,olive,-42,-48);
  screw(-42,48,4.5);
  sight(-39,23,10);
  plate(126,194,24,27,dark,-81,-91);
  plate(135,182,19,22,steel,-82,-91);
  plate(162,178,15,15,dark,-89,-91);
  sight(-80,112,23);
  screw(-89,169,5);
  bar(-109,143,-69,143,4,iron);
  // Embossed inspection plate.
  plate(169,193,22,24,dark);
  plate(170,191,21,22,iron);
  for(const s of [-1,1])screw(s*16,181,2);
  for(const y of [177,181,185])bar(-10,y,y===185?4:10,y,.7,dark,.3,0);
}
function rifle() {
  muzzle(6);
  cyl(36,440,16,106,wood);
  cyl(35,48,18,21,steel);
  cyl(91,109,31,34,dark);
  cyl(49,154,11,26,steel);
  cyl(114,442,25,65,dark);
  cyl(143,444,21,48,steel);
  for(const s of [-1,1]){
    bar(s*22,160,s*54,423,3,dark);
    bar(s*21,170,s*44,420,1.5,iron);
  }
  cyl(308,339,44,48,dark);
  plate(318,354,24,28,steel);
  screw(0,344,5);
  cyl(353,436,31,41,steel);
  // Scope mounts and turrets.
  for(const y of [117,210]) {
    plate(y,y+33,37,46,dark);
    plate(y+8,y+27,39,45,steel);
    for(const s of [-1,1])screw(s*34,y+18,4);
  }
  cyl(66,252,21,44,dark);
  for(const y of [68,108,122,176,197]){
    const w=16+y*.138;
    cyl(y,y+10,w,w+2,steel);
  }
  plate(144,169,51,52,dark);
  for(const s of [-1,1]){
    plate(141,171,7,7,steel,49*s,50*s);
    for(let j=0;j<6;j++)bar(46*s,144+j*4.7,55*s,144+j*4.7,.8,dark,.34,1);
  }
  oval(0,158,30,19,dark,.27,2);
  oval(0,152,29,17,steel,.1,2);
  oval(0,151,22,12,dark,.05,1);
  screw(0,151,7);
  cyl(196,251,41,66,steel);
  oval(0,246,68,66,dark,.35,2,11);
  oval(0,249,67,65,steel,.72,2);
  oval(0,249,62,60,dark,.55,2);
  oval(0,249,57,55,iron,.15,1.3);
  oval(0,249,55,53,groove,.15,1);
  oval(0,249,51,49,glass,.99,1);
  bar(-50,249,50,249,.59,groove,.23,0);
  bar(0,201,0,297,.59,groove,.23,0);
  for(const s of [-1,1])bar(14*s,249,48*s,249,1.6,black,.6,0);
  bar(0,265,0,296,1.6,black,.6,0);
}
function bolt() {
  bar(37,287,98,308,8,dark);
  bar(40,286,96,306,5,steel);
  oval(97,306,17,17,steel,.99,1);
}
function cannon() {
  for(const s of [-1,1]){
    plate(137,402,56,85,dark,s*102,s*163);
    plate(134,410,54,77,olive,s*102,s*163,2);
    plate(137,157,53,55,olive,s*102,s*106);
    for(let i=0;i<6;i++)screw((66+i*15)*s,147,3.4,iron,false);
    plate(155,415,9,16,olive,121*s,178*s);
    for(let i=0;i<6;i++)screw((124+i*9)*s,172+i*41,4.8,steel,false);
    plate(182,291,19,33,dark,78*s,106*s);
    cyl(189,442,16,27,steel,s*83,s*135);
    cyl(221,266,24,30,olive,s*90,s*100);
    screw(s*96,239,7,iron,false);
  }
  cyl(9,221,16,59,steel);
  cyl(8,31,22,24,dark);
  cyl(8,13,23,24,steel);
  cyl(25,31,26,26,steel);
  cyl(78,220,35,69,olive);
  for(let i=0;i<3;i++) {
    const w=41+i*9;
    cyl(85+i*39,99+i*39,w,w+4,i===2?dark:steel);
  }
  cyl(189,267,70,98,dark);
  cyl(196,235,72,85,olive);
  plate(213,443,67,137,dark);
  plate(222,414,61,113,steel);
  plate(238,415,51,88,dark);
  cyl(249,443,36,65,steel);
  plate(268,332,88,101,olive,0,0,3);
  plate(277,321,74,83,dark);
  plate(280,316,71,77,steel);
  for(const x of [-59,-36,36,59])screw(x,296,5,iron,false);
  plate(276,321,19,21,dark);
  plate(282,315,15,17,steel);
  screw(0,298,7);
  for(const s of [-1,1]) {
    plate(337,422,18,22,olive,s*85,s*106);
    screw(88*s,352,7);
    screw(93*s,375,7);
  }
  plate(97,214,9,16,dark,-71,-94);
  plate(148,171,18,20,steel,-82,-87);
  sight(-71,94,19);
  screw(-83,157,5);
}
async function render(){
  for(const [name,model] of Object.entries({bren:light,m2:heavy,launcher,rifle,bolt,cannon})){
    reset();model();await bake(name);
  }
}
render().catch(e=>{console.error(e);process.exitCode=1});
