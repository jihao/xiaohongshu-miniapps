// Bake a rotating turret in the hull's coordinate system. Run with Node + sharp.
// +Y is forward, +Z up. The pivot is the center of the bearing on the hull.
const sharp=require('sharp');
const path=require('node:path');
const {PI,sin,cos,hypot,abs,min,max,pow,floor}=Math;
const faces=[];
const paint=[102,71,40], dark=[58,44,28], rubber=[24,17,12],
      metal=[133,113,81], canvas=[114,74,39], rim=[146,100,57];
function poly(points,color){
  for(let i=1;i<points.length-1;i++)faces.push([points[0],points[i],points[i+1],color]);
}
function bridge(a,b,color){
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    poly([a[i],a[j],b[j],b[i]],color);
  }
}
function tube(a,b,r,color,n=16,tip=r) {
  const sub=b.map((v,i)=>v-a[i]);
  const [x,y,z]=sub.map(v=>v/hypot(...sub));
  const h=hypot(x,y),u=h?[y/h,-x/h,0]:[1,0,0],v=[-z*u[1],z*u[0],-h];
  const ring=(p,radius)=>Array.from({length:n},(_,j)=>{
    const a=2*PI*j/n;
    return p.map((value,k)=>value+radius*(cos(a)*u[k]+sin(a)*v[k]));
  });
  const l=ring(a,r),t=ring(b,tip);
  bridge(l,t,color); poly(l,color); poly(t,color);
}
function disc(x,y,z,r,h,color) {
  tube([x,y,z],[x,y,z+h],r,color,40);
}
function plate(x,y,z,w,d,h,color) {
  const side=t=>[[x-w/2,y-d/2,t],[x+w/2,y-d/2,t],[x+w/2,y+d/2,t],[x-w/2,y+d/2,t]];
  bridge(side(z),side(z+h),color);poly(side(z+h),color);
}
disc(0,0,-.009,.198,.028,rubber);
disc(0,0,.006,.208,.018,dark);
disc(0,0,.016,.206,.006,metal);
const plan=[[-.147,-.238],[.147,-.238],[.212,-.162],[.239,-.06],[.226,.116],
  [.156,.224],[.082,.244],[-.082,.244],[-.156,.224],[-.226,.116],[-.239,-.06],[-.212,-.162]];
function ring(z,s){return plan.map(([x,y])=>[x*s,y*s,z])}
bridge(ring(.021,.92),ring(.034,1),dark);
bridge(ring(.034,1),ring(.126,.868),paint);
bridge(ring(.126,.868),ring(.134,.833),rim);
poly(ring(.134,.833),paint);
for(let i=0;i<plan.length;i++){
  const [x,y]=plan[i],[a,b]=plan[(i+1)%plan.length];
  for (const k of [.18,.82]){
    const X=x+(a-x)*k,Y=y+(b-y)*k;
    tube([X*.875,Y*.875,.106],[X*.921,Y*.921,.11],.0075,metal,8,.005);
  }
}
// Armored mantlet and gun pivot.
tube([0,.155,.083],[0,.273,.083],.084,dark,20,.059);
tube([0,.217,.082],[0,.282,.082],.065,paint,20,.053);
tube([0,.256,.082],[0,.293,.082],.048,metal,20,.045);
// Raised split hatch, hinge, vision blocks and periscope.
disc(-.056,-.034,.133,.102,.012,dark);
disc(-.056,-.034,.145,.094,.021,paint);
disc(-.056,-.034,.166,.095,.005,rim);
disc(-.056,-.034,.171,.084,.004,dark);
disc(-.056,-.034,.175,.078,.004,paint);
plate(-.056,-.034,.179,.151,.006,.002,rubber);
tube([-.098,-.115,.169],[-.014,-.115,.169],.012,metal);
for(const x of [-.077,-.035])plate(x,-.064,.18,.008,.012,.012,dark);
tube([-.077,-.064,.192],[-.035,-.064,.192],.004,metal,8);
for(const a of [0,.72,1.44,2.16,2.88,3.6,4.32,5.04,5.76]){
  const X=-.056+cos(a)*.094,Y=-.034+sin(a)*.094;
  tube([X,Y,.156],[X+.003*cos(a),Y+.003*sin(a),.156],.007,rubber,8);
}
plate(.088,.045,.134,.089,.058,.024,dark);
plate(.088,.045,.158,.096,.062,.009,paint);
plate(.088,.069,.151,.06,.013,.011,rubber);
disc(.105,-.086,.134,.025,.022,dark);
disc(.105,-.086,.156,.019,.01,metal);
// Rear storage box with latches. Tubular rails and a rolled tarp on the sides.
plate(0,-.224,.036,.264,.059,.07,dark);
plate(0,-.244,.041,.258,.033,.059,paint);
plate(0,-.229,.103,.268,.065,.012,paint);
for(const sign of [-1,1]){
  const x=sign*.223;
  plate(sign*.083,-.264,.075,.018,.009,.04,dark);
  plate(sign*.083,-.269,.089,.014,.006,.013,metal);
  for(const y of [-.08,.084])tube([sign*.192,y,.117],[x,y,.127],.005,metal);
  tube([x,-.08,.127],[x,.084,.127],.0055,metal);
  tube([x,-.104,.071],[x,.107,.071],.036,canvas,14);
  for(const y of [-.077,.051])tube([x,y,.071],[x,y+.022,.071],.038,dark,14);
  for(const r of [.027,.019,.011])tube([x,-.104,.071],[x,-.11,.071],r,r===.019?canvas:dark);
}
const AA=3, tw=136,th=76,cols=7,rows=7;
const W=tw*AA,H=th*AA,N=W*H,scale=224*AA;
const pixels=Buffer.alloc(W*H*cols*rows*4);
const depth=new Float32Array(N),owner=new Int32Array(N);
const hash=(x,y,z)=>{
  let v=Math.imul(x,12109)^Math.imul(y,9781)^Math.imul(z,17713);
  v=Math.imul(v^(v>>>13),1597334677); return ((v^(v>>>16))&65535)/65535;
};
const tilt=.235,up=Math.sqrt(1-tilt*tilt);
function render(frame) {
  const yaw=PI*(frame/(cols*rows-1)-.5);
  const u=sin(yaw),v=cos(yaw);
  function project([x,y,z]){
    const d=x*u-y*v;
    return [W/2+(x*v+y*u)*scale,AA*56+(d*tilt-z*up)*scale,(d*up+z*tilt)*scale];
  }
  depth.fill(-1e8);
  const surfaces=faces.map(([a,b,c,color],index)=>{
    const [x,y,z]=project(a),[X,Y,Z]=project(b),[p,q,r]=project(c);
    const A=X-x,B=Y-y,C=p-x,D=q-y,det=A*D-B*C;
    if(abs(det)<.001)return;
    const dzx=((Z-z)*D-B*(r-z))/det,dzy=(A*(r-z)-C*(Z-z))/det;
    const l=hypot(1,dzx,dzy);
    const lo=max(0,Math.ceil(min(y,Y,q))),hi=min(H-1,floor(max(y,Y,q)));
    const left=max(0,Math.ceil(min(x,X,p))),right=min(W-1,floor(max(x,X,p)));
    for(let j=lo;j<=hi;j++)for(let i=left;i<=right;i++){
      const s=((i-x)*D-(j-y)*C)/det,t=(A*(j-y)-B*(i-x))/det;
      if(s<0||t<0||s+t>1)continue;
      const d=z+(i-x)*dzx+(j-y)*dzy,k=j*W+i;
      if(d>depth[k]){depth[k]=d;owner[k]=index}
    }
    return {nx:-dzx/l,ny:-dzy/l,nz:1/l,color};
  });
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x,z=depth[i];
    if(z< -1e7)continue;
    const {nx,ny,nz,color}=surfaces[owner[i]];
    // Sample weathering in model coordinates to keep scratches fixed when turning.
    const h=x-W/2,t=y-AA*56,d=t*tilt+z*up;
    const X=(h*v+d*u)/AA,Y=(h*u-d*v)/AA,Z=(z*tilt-t*up)/AA;
    const grain=hash(floor(X*1.6),floor(Y*1.6),floor(Z*1.6));
    const patina=hash(floor(X*.34),floor(Y*.34),floor(Z*.35));
    const scuff=hash(floor(X*.28),floor(Y*.31),floor(Z*1.7));
    let shade=0,wear=0;
    for(const step of [-1,1,-W,W]){
      const gap=depth[i+step*2]-z;
      if(gap< -3.9)wear+=step>0?.4:1;
      if(gap>4)shade+=.16;
      if(depth[i+step*6]-z>9)shade+=.10;
    }
    const diffuse=max(0,-.67*nx-.68*ny+.3*nz);
    const sky=max(0,-ny);
    const glint=pow(max(0,-.43*nx-.56*ny+.708*nz),27);
    const edge=pow(max(0,.86*nx-.49*ny+.13*nz),8);
    const light=(.40+diffuse*.91+sky*.44+edge*.78+glint*.54)*
      (.64+grain*.43+patina*.22+scuff*.14)*max(.33,1-shade);
    const chip=(min(1,wear)*(.29+.77*grain)+max(0,grain+scuff-1.72)*2)*(.4+.6*diffuse);
    const spec=glint*53+edge*32+chip*140;
    const k=4*(((floor(frame/cols)*H+y)*cols+frame%cols)*W+x);
    for(let j=0;j<3;j++)pixels[k+j]=min(255,color[j]*light+spec*[1,.74,.43][j]);
    pixels[k+3]=255;
  }
}
for(let i=0;i<cols*rows;i++)render(i);
sharp(pixels,{raw:{width:W*cols,height:H*rows,channels:4}})
  .resize(tw*cols,th*rows).webp({quality:80,alphaQuality:45,effort:6})
  .toFile(path.resolve(__dirname,'../web/turret.webp')).catch(e=>{console.error(e);process.exitCode=1});
