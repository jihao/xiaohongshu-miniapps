'use strict';
const Coast = (function () {
  const {point:P,height,yaw,lip,bank}=Island;
  const {add}=Mesh;
  const {sin,cos,PI}=Math;
  const red=0xff492b, cream=0xfff4cb, navy=0x213650;
  const noise=n=>{const a=sin(n*12.99)*437.53; return a-Math.floor(a);};
  function lighthouse(m,p,k) {
    const at=(x,y,z)=>add(p,[k*x,k*y,k*z]);
    m.lathe(p,[k,k,k],[[0,2],[2,1.85],[4,1.7,red],[6,1.55],[8,1.4,red],[10,1.25],
      [10,1.8,navy],[10.4,1.8,navy],[10.4,1.05],[12,1.05,0xffcf51],[12,1.7,navy],[13.6,0,red]],cream,10);
    for(let j=0;j<8;j++) {
      const a=j*PI/4;
      const ring=(r,h,t)=>at(r*cos(t),h,r*sin(t));
      m.quad(ring(1.065,10.4,a),ring(1.065,12,a),ring(1.065,12,a+.13),ring(1.065,10.4,a+.13),navy);
      m.quad(ring(1.69,10.4,a),ring(1.69,11.02,a),ring(1.69,11.02,a+.046),ring(1.69,10.4,a+.046),navy);
      m.quad(ring(1.69,10.96,a),ring(1.69,11.05,a),ring(1.69,11.05,a+PI/4),ring(1.69,10.96,a+PI/4),navy);
    }
    m.box(at(0,13.2,0),k*.09,2.5*k,k*.09,navy);
    m.tri(at(0,15.7,0),at(2.5,15.25,0),at(0,14.6,0),red);
    for(let j=0;j<3;j++)m.box(at(0,1+j*4,-1.96+.3*j),k*.55,k*.97,k*.26,navy);
  }
  function village(m,x,y,z,scale,num) {
    for(let j=0;j<num;j++) {
      const p=[x+(j-num*.5)*scale*3.3,y,z+noise(j)*scale*4];
      const h=scale*(1.7+noise(j+4)*2);
      m.box(p,3*scale,h,2.6*scale,j%3?cream:0xffbf72);
      const roof=(a,b)=>add(p,[a*scale,h,b*scale]),tip=add(p,[0,h+1.38*scale,0]);
      for(const d of [-1,1]){
        m.tri(roof(d*1.68,-1.53),roof(d*1.68,1.53),tip,j%4?0xd7482d:0x176884,d<0?1:.83);
        m.tri(roof(-1.68,d*1.53),roof(1.68,d*1.53),tip,j%4?0xfe6636:0x25889d);
      }
      const face=(x,y)=>add(p,[x*scale,y*scale,-scale*1.31]);
      m.quad(face(-.32,0),face(.32,0),face(.32,1.19),face(-.32,1.19),navy);
      for(const d of [-1,1]){
        const x=d*.9;
        m.quad(face(x-.27,.61),face(x+.27,.61),face(x+.27,1.32),face(x-.27,1.32),0x25768f);
      }
    }
  }
  function balloon(m,p) {
    m.lathe(p,[1,1,1],[[0,1],[3,3.4],[5,4,cream],[7,3.7],[9,2.5,cream],[9.6,0]],red,10);
    m.box(add(p,[0,-2,0]),1.6,1.4,1.6,0x9d6033);
    m.box(add(p,[0,-.81,0]),1.75,.22,1.75,0xeb9e43);
    for(const d of [-1,1]){
      m.quad(add(p,[d*.68,-.6,0]),add(p,[d*.79,-.6,0]),add(p,[d*1.19,.31,0]),add(p,[d*1.08,.31,0]),navy);
    }
  }
  // Shallow runoff follows the road. Shared contour samples keep the
  // physical splash boundary aligned with the rendered water surface.
  const {pools,shore,wet}=Island;
  function water() {
    const m=Mesh.build();
    m.quad([-900,0,-1200],[900,0,-1200],[900,0,680],[-900,0,680],0x1bc8d8);
    return m.finish();
  }
  function horizon() {
    const m=Mesh.build();
    for(let j=0;j<16;j++) {
      const p=[noise(j+19)*560-280,-6,330+noise(j)*160];
      m.lathe(p,[1,1,1],[[0,60],[24,42],[52+noise(j+34)*62,0]],0x427ea3,8);
    }
    for(let j=0;j<11;j++) {
      const x=(j%2?1:-1)*(57+noise(j*5)*85);
      const z=j*25+30, size=16+noise(j*72)*21;
      const y=8+noise(j+4)*16;
      m.lathe([x,0,z],[1,1,1],[[0,size+6],[1,size,0xffedb5],[y-2,size*.83,0x547383],
        [y+1,size*.73,0x85cb54],[y+1,0,0x7bcd50]],0x68ece0,9);
      village(m,x,y+1,z,1.5,5);
      if(j%3===1) lighthouse(m,[x+10,y+1,z+5],.95);
    }
    // The viaduct runs along the left cliff. Open arches reveal sea and distant peaks.
    for(let j=0;j<10;j++) {
      const z=24+j*26,x=-39+sin(j*.55)*5;
      const nx=-39+sin((j+1)*.55)*5;
      m.box([x,-1,z],6,48,4,0xe6cfad);
      m.box([x,43,z],7.5,2.5,5.5,cream);
      m.box([x,47,z],5,4,4,0xd4734f);
      for(const edge of [-2.6,2.6]) {
        let last=[x+edge,24,z];
        for(let a=1;a<=9;a++) {
          const t=a/9, q=[x+edge+(nx-x)*t,24+19*Math.sqrt(4*t*(1-t)),z+26*t];
          m.quad(last,q,[q[0],47,q[2]],[last[0],47,last[2]],0xfadcb0);
          m.quad(last,q,add(q,[0,1.15,0]),add(last,[0,1.15,0]),cream,1.1);
          if(edge<0) m.quad(last,q,add(q,[5.2,0,0]),add(last,[5.2,0,0]),0xc17f60);
          last=q;
        }
      }
      m.box([(x+nx)/2,46,z+13],6.4,1.6,26.3,0xdd6646,Math.atan2(nx-x,26));
    }
    const endX=-39+sin(5.5)*5;
    m.box([endX,-1,284],6,48,4,0xe6cfad);
    m.box([endX,43,284],7.5,2.5,5.5,cream);
    m.lathe([endX,0,289],[1,1,1],[[0,18],[43,10],[47,8,0x72bc51],[47,0,0x72bc51]],0x537587,9);
    lighthouse(m,[endX,47,290],1.6);
    for(let i=0;i<11;i++) {
      const p=[noise(i+2)*270-135,70+noise(i)*52,87+noise(i*7)*292];
      for(let j=-1;j<=1;j++) m.ball(add(p,[j*13,-Math.abs(j)*4,0]),[17,9,10],0xffffff,6,3);
    }
    for(let i=0;i<9;i++) {
      const p=[(i%2?1:-1)*(22+noise(i)*32),.5,37+30*i];
      m.lathe(p,[1,1,1],[[0,1],[1,2.1]],navy,5);
      m.tri(add(p,[0,1,0]),add(p,[0,8,0]),add(p,[-3,1,0]),cream);
      m.tri(add(p,[.3,1,0]),add(p,[.3,6,0]),add(p,[2,1,0]),red);
    }
    for(const p of [[-18,72,78],[36,60,160],[-20,44,285]]) {
      balloon(m,p);
    }
    return m.finish();
  }
  // Ridgelines have staggered snow caps and a broken silhouette.
  function peak(m,p,r,h,snow,seed) {
    const tip=add(p,[r*(noise(seed)-.5)*.58,h,0]);
    const ring=(j,t)=>{
      const n=j%10, a=n*PI/5;
      const low=add(p,[cos(a)*r,0,sin(a)*r]);
      return add(Mesh.mul(low,1-t),Mesh.mul(tip,t));
    };
    const line=j=>ring(j,.61+.21*noise(seed+j%10));
    for(let j=0;j<10;j++){
      const shade=.81+.12*cos(j*.628+2.5)+.12*noise(seed+j);
      const a=line(j),b=line(j+1);
      m.quad(ring(j,0),ring(j+1,0),b,a,0x709abc,shade);
      m.tri(a,b,tip,snow,shade+.04);
    }
  }
  // A timber lodge sits above the shoulder. Align its porch with the valley.
  function lodge(m,p,k,snow) {
    const at=(x,y,z)=>add(p,[x*k,y*k,z*k]);
    const box=(x,y,z,w,h,d,c)=>m.box(at(x,y,z),w*k,h*k,d*k,c);
    box(0,0,0,4.8,2.5,3.6,0xc96439);
    box(0,.06,0,4.9,.39,3.7,navy);
    box(0,.44,1.82,.89,1.61,.11,0x493642);
    box(0,1.3,1.9,.52,.56,.06,0xffc862);
    box(1.58,2.7,-.65,.47,1.68,.52,0x944737);
    box(1.58,4.29,-.65,.65,.18,.67,cream);
    for(const d of [-1,1]) {
      m.tri(at(-2.4,2.49,d*1.8),at(0,4,d*1.8),at(2.4,2.49,d*1.8),0x944737);
      const roof=(a,b,y)=>at(a*d,4-a*.629+y,b);
      m.quad(roof(0,-2.2,.12),roof(0,2.2,.12),roof(2.84,2.2,.12),roof(2.84,-2.2,.12),snow?0xf1fcff:0x186584);
      m.quad(roof(0,2.2,.12),roof(0,2.2,-.13),roof(2.84,2.2,-.13),roof(2.84,2.2,.12),cream);
      m.quad(roof(2.84,2.2,.12),roof(2.84,2.2,-.13),roof(2.84,-2.2,-.13),roof(2.84,-2.2,.12),navy);
      box(d*1.49,1,1.82,1.14,1.08,.12,navy);
      for(const side of [-1,1])box(d*1.49+side*.23,1.1,1.89,.374,.84,.035,0xffdb7b);
      box(d*1.49,.91,1.86,1.3,.13,.32,cream);
      box(d*2.18,.35,1.94,.14,1.99,.15,0x744538);
    }
    box(0,2.8,1.83,.65,.57,.13,0xffcc69);
  }
  // The start camera looks uphill, outside the normal chase camera's view.
  function lookout(coast=false) {
    const m=Mesh.build();
    if(coast){
      m.lathe([4,-8,-12],[14,1,6],[[0,1.6],[8,1.05],[9,1],[9,0]],0x679741,14,1);
      lighthouse(m,[6,.86,-16],.87);
      for(let j=-2;j<=5;j++){
        const x=j*3.5;
        tree(m,[x,.91,-10-noise(j)*2],.95+.56*noise(j+2),4);
        plant(m,shrub,[x,.72,-8.3],3.7,2.22,j,1.04);
      }
      return m.finish();
    }
    for(let j=0;j<9;j++) {
      peak(m,[-65+j*21,-22,-68+noise(j)*22],22+noise(j)*14,31+noise(j+31)*13,0xf4ffff,j);
    }
    for(let j=0;j<4;j++) {
      const p=[34+j*19,-25,-12-j*7];
      peak(m,p,18,21+noise(j)*6,0x91bbd1,j);
    }
    m.lathe([4,-8,-12],[12,1,6],[[0,1.6],[8,1.05],[9,1],[9,0]],0xe4f6ff,14,1);
    lodge(m,[2.8,1,-11.7],.72,true);
    for(let j=0;j<14;j++){
      const x=-5+j*1.45;
      if(x>0 && x<5)continue;
      tree(m,[x,.92,-8.2-noise(j)*3],.72+noise(7*j)*.86,0);
    }
    for(let j=0;j<5;j++){
      const p=[j*14-20,8+noise(j)*5,-48];
      for(let i=-1;i<=1;i++)m.ball(add(p,[i*3,-Math.abs(i),0]),[4,1.55,2],0xffffff,7,4);
    }
    return m.finish();
  }
  // Material ids 1–6 belong to the forest. Other patches share the same
  // metre-based UVs, including negative stations and the five tour legs.
  const asphalt=7,concrete=8,powder=9,ice=10,wood=11,sandstone=12,glass=13,steel=14,
    petals=15,sand=16,dust=17,neonRoad=18,puddle=19,grass=20,crystal=21,
    rock=22,maple=23,wisteria=24,forestFloor=25,quay=26,river=27,windows=28,
    cherryTree=29,snowFir=30,mapleTree=31,purpleTree=32,frond=33;
  function path(m,s,l,r,id,h=0,k=1) {
    const v=s-32*Math.floor(s/32);
    const soft=l<0 && r>0 && (id===powder || id===petals || id===dust || id===sand || id>=maple && id<=forestFloor);
    const pieces=soft?4:1;
    const at=(j,n)=>{
      const x=l+(r-l)*n/pieces;
      const dip=n===0 || n===pieces?0:.009*(1+sin((s+j)*1.3+x*3.7))+.008*noise(7*(s+j)+n);
      return [P(s+j,x,h-dip),x,v+j,k];
    };
    for(let n=0;n<pieces;n++)m.patch(id,at(0,n),at(0,n+1),at(1,n+1),at(1,n));
  }
  function poolsAt(m,s,list){
    for(const pool of list)if(s>=pool[0] && s<pool[1]){
      const edge=(j,f)=>{
        const [l,r]=shore(pool,s+j),x=l+(r-l)*f;
        return [P(s+j,x,.033),x,s-32*Math.floor(s/32)+j,f===0 || f===1?1.5:1];
      };
      for(const [l,r] of [[0,.06],[.06,.94],[.94,1]])
        m.patch(puddle,edge(0,l),edge(0,r),edge(1,r),edge(1,l));
    }
  }
  function plant(mesh,id,base,w,h,seed,light,angle=0) {
    const flip=noise(seed*3)>.5;
    const a=angle+(noise(seed)-.5)*1.25;
    for(const theta of [a,a+PI/2]) {
      const vertex=(x,y)=>[add(base,[(x-.5)*w*cos(theta),h*y,-(x-.5)*w*sin(theta)]),
        flip?1-x:x,1-y,light*(y?1.16:.57)];
      mesh.patch(id,vertex(0,0),vertex(1,0),vertex(1,1),vertex(0,1));
    }
  }
  function tree(m,p,k,stage) {
    if(stage!==4){
      const id=[snowFir,mapleTree,purpleTree,fir][stage];
      const h=k*(stage===3?6.8:stage===0?5.7:4.55);
      plant(m,id,p,h*[.81,1,1,.47][stage],h,p[0]+p[2],.98+noise(p[2])*.17);
      return;
    }
    const at=(x,y,z)=>add(p,[x*k,y*k,z*k]);
    const lean=.22+.25*noise(p[0]);
    const crown=at(lean,3.44,0),mid=at(lean*.74,1.76,0);
    m.rod(p,mid,.139*k,0x765133,6);
    m.rod(mid,crown,.102*k,0x906443,6);
    // Three bent sections per frond. Cut the fine leaflets in the shader.
    for(let j=0;j<11;j++){
      const a=j*2.4+p[0],w=1.46+.77*noise(p[2]+j),lift=1.28+.21*j;
      const leaf=(t,d)=>{
        const x=w*t,z=d*.38;
        return [at(lean+cos(a)*x-sin(a)*z,3.44+t*(lift-2.78*t),sin(a)*x+cos(a)*z),
          t,d,.68+.044*j];
      };
      for(let i=0;i<3;i++)m.patch(frond,leaf(i/3,-1),leaf(i/3,1),leaf((i+1)/3,1),leaf((i+1)/3,-1));
    }
  }
  const cliff=[0xa3c7de,0xd57832,0x9a7fcc,0x54a13a,0x7cc844];
  // Peaks and clouds are local to each block so only a short window is submitted.
  function mountain(m,s,i) {
    const side=s%64===0?-1:1;
    const p=P(s,side*(46+noise(s)*40),-100);
    peak(m,p,55,126+noise(s)*34,i===0?0xf2ffff:0x9db9d3,s);
    if(i<3) {
      peak(m,P(s,-side*69,-58),41,73+noise(s+2)*21,0xe5f6ff,s+17);
      if(s%96===0) {
        const site=P(s,side*17,-4);
        m.lathe(add(site,[0,-30,0]),[1,1,1],[[0,8],[30,6],[30,0]],cliff[i],8);
        lodge(m,site,1.33,i===0);
      }
    }
    const cloud=P(s,-side*32,-25);
    for(let j=-1;j<=1;j++)m.ball(add(cloud,[j*12,4-Math.abs(j)*4,1]),[16,6,10],0xf8ffff,6,3);
    if(s%96===0) {
      const p=P(s,-side*19,6);
      balloon(m,p);
    }
  }
  function finishLine(m,s) {
    const a=yaw(s);
    for(const d of [-1,1]){
      m.box(P(s,d*3.34,0),.22,5.1,.25,navy,a);
      m.box(P(s,d*3.34,.7),.28,1.6,.29,red,a);
    }
    for(let i=0;i<16;i++)for(let j=0;j<3;j++)
      m.box(P(s,(i-7.5)*.408,3.82+j*.41),.412,.42,.18,(i+j)%2?cream:navy,a);
  }
  function turbine(m,p,h) {
    const hub=add(p,[0,h,0]);
    m.lathe(p,[1,1,1],[[0,.68],[h,.28],[h,0]],0xfff5dd,6);
    m.ball(hub,[.76,.76,.83],red,6,3);
    for(let j=0;j<3;j++){
      const a=j*2*PI/3+h;
      const pt=(r,w)=>add(hub,[cos(a)*r+sin(a)*w,sin(a)*r-cos(a)*w,.54]);
      m.quad(pt(0,.21),pt(2,-.56),pt(7,-.16),pt(7,.19),cream);
      m.tri(pt(7,-.16),pt(7,.19),pt(8,.08),red);
    }
  }
  function parked(m,s,d) {
    const a=yaw(s),color=[0xff5943,0x20c2cc,0xffbf24,0xf3fafc,0x557ceb][Math.floor(noise(s+d)*5)];
    const p=P(s,d*5.8,.06);
    const at=(x,y,z)=>add(p,[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)]);
    const point=(x,y,z)=>at(x*d,y,z);
    // Chamfered bonnet and sloping glass, with a darker sill and wheel wells.
    const profile=[[-1.87,.24,.82],[-1.87,.61,.86],[-1.61,.79,.88],[-.96,.86,.86],
      [-.39,1.37,.69],[.69,1.38,.68],[1.29,.88,.84],[1.78,.81,.86],[1.88,.58,.85],[1.88,.24,.82]];
    const corner=(j,k)=>point(profile[j][0],profile[j][1],k*profile[j][2]);
    for(let j=0;j<9;j++){
      const glass=j===3 || j===5;
      m.quad(corner(j,-1),corner(j,1),corner(j+1,1),corner(j+1,-1),
        glass?0x3b5b74:color,[.52,.83,1,.96,1.12,.84,.96,.77,.56][j]);
    }
    for(const side of [-1,1]){
      m.quad(corner(0,side),corner(1,side),corner(2,side),corner(3,side),color,.77);
      m.quad(corner(0,side),corner(3,side),corner(6,side),corner(9,side),color,.74);
      m.quad(corner(6,side),corner(7,side),corner(8,side),corner(9,side),color,.68);
      m.quad(corner(3,side),corner(4,side),corner(5,side),corner(6,side),0x223857);
      m.box(point(-1.86,.59,side*.61),.12,.14,.41,0xfff4d8,a);
      for(const x of [-1.13,1.14])m.rod(point(x,.29,side*.66),point(x,.29,side*.91),.31,0x15212d,7);
    }
    m.box(point(-1.88,.41,0),.08,.2,.9,0x1c2d42,a);
    m.box(point(0,.03,0),3.78,.07,1.81,0x3e4652,a);
  }
  function parkingSign(m,s,d) {
    const a=yaw(s);
    m.box(P(s,d*3.45,0),.14,2.8,.15,navy,a);
    m.box(P(s,d*3.45,1.69),1.16,1.29,.15,0x135ae1,a);
    for(const [x,y,w,h] of [[-.25,1.9,.17,.86],[0,2.6,.59,.16],[0,2.24,.59,.16],[.21,2.25,.17,.47]])
      m.box(P(s,d*3.45+x,y),w,h,.18,whitePaint,a);
  }
  const whitePaint=0xf1fbff;
  function facade(m,p,a,w,h,d,id,roof) {
    const corner=(j,y)=>add(p,[cos(a)*(j===0||j===3?-w:w)*.5+sin(a)*(j<2?-d:d)*.5,
      y,cos(a)*(j<2?-d:d)*.5-sin(a)*(j===0||j===3?-w:w)*.5]);
    for(let j=0;j<4;j++){
      const at=(n,y)=>[corner((j+n)%4,y),n*(j%2?d:w),h-y,[.94,.77,.85,1.06][j]];
      m.patch(id,at(0,0),at(1,0),at(1,h),at(0,h));
    }
    m.quad(corner(0,h),corner(1,h),corner(2,h),corner(3,h),roof);
  }
  function outcrop(m,p,h,r,id,seed){
    const frost=id===crystal;
    const ring=frost?[[0,1],[.71,.74],[1,.035]]:[[0,1.06],[.32,1],[.38,.89],[.81,.81],[.86,.74],[1,.61]];
    const at=(j,n,k)=>{
      const [level,width]=ring[n],a=j*PI/4,f=j%8;
      const radius=r*width*(.86+.18*noise(seed+f*31+n));
      const y=h*level*(.94+.08*noise(seed+f));
      return [add(p,[cos(a)*radius,y,sin(a)*radius]),j*r*.76,-y,k];
    };
    for(let j=0;j<8;j++){
      for(let n=1;n<ring.length;n++){
        const k=(.83+.28*cos(j*.785+1.2))*(n%2?1:1.14);
        m.patch(id,at(j,n-1,k),at(j+1,n-1,k),at(j+1,n,k),at(j,n,k));
      }
      const top=j=>at(j,ring.length-1,1)[0];
      m.tri(top(j),top(j+1),add(p,[0,h,0]),frost?0xaaffff:0xd98a5c);
    }
  }
  function tower(m,s,d) {
    const h=17+noise(s)*39,w=9+noise(s+3)*7;
    const p=P(s,24*d,-18),a=yaw(s);
    facade(m,p,a,w,h+18,10,glass,whitePaint);
    m.box(add(p,[0,h+18,0]),w*.53,2.7,6,0x537287,a);
  }
  function roadside(ground,detail,s,u,d,i,edge) {
    const a=yaw(s),p=(x,y)=>P(s,x*d,y);
    const wall=(x,h,c)=>ground.quad(p(x,0),P(s+1,x*d,0),P(s+1,x*d,-h),p(x,-h),c);
    const rail=(x,h,c,w)=>ground.rod(p(x,h),P(s+4,x*d,h),w,c,4);
    const verge=(l,r,id,h,k)=>path(ground,s,l*d,r*d,id,h,k);
    if(i===8) {
      verge(2.7,3.42,petals,0,.87);
      verge(3.42,6,grass);
      wall(6,14,0x4b8478);
      verge(6,18,river,-1.1);
      if(u%3===0 && !(d<0 && u>=0 && u<=5))plant(detail,shrub,p(4.63,-.14),2,1.35,s+d,.95,a);
      if((u+d*2)%7===0){
        // Keep the first left canopy clear of the garage camera at its widest angle.
        const centre=u===2 && d<0?P(s+3,-5.93,0):p(5.92,0);
        const h=5.7+noise(s)*1.9;
        plant(ground,cherryTree,centre,h*.9,h,s+d,1.04,a);
        detail.tri(p(8,-1.05),p(12,-1.05),P(s+.32,d*10,-1.05),whitePaint);
      }
      if(u%4===0){
        ground.box(p(3.45,0),.16,.87,.16,0x9c203c,a);
        rail(3.45,.69,0xe13a46,.087);
        if(u%12===0) {
          detail.box(p(3.45,.81),.38,.55,.38,0xffed99,a);
          detail.box(p(3.45,1.36),.5,.11,.5,navy,a);
        }
      }
    } else if(i===9) {
      verge(2.68,3.42,dust,0,.88);
      verge(3.42,8,sandstone,0,.86);
      wall(8,84,0x9d473c);
      if((u+d*4)%12===0)outcrop(ground,p(9,-6),12+noise(s+d)*17,5.25,sandstone,s);
      if((u+d)%3===0)plant(detail,tuft,p(3.98,-.08),1,.75,s+d,.87,a);
      if((u+d)%8===0) {
        const h=.94+noise(s)*1.64;
        detail.rod(p(4.37,0),p(4.37,h),.21,0x237962,6);
        detail.rod(p(4.37,.5),p(4.91,.68),.131,0x29a875,5);
        detail.rod(p(4.91,.68),p(4.91,1.31),.131,0x29a875,5);
        ground.box(p(3.33,0),.17,.67,.18,navy,a);
        ground.box(p(3.33,.56),.21,.24,.21,cream,a);
      }
    } else if(i===10) {
      edge(2.76,3.42,u%4<2?0xffcf25:navy);
      verge(3.42,7.4,quay,0,.79);
      wall(7.4,55,0x344456);
      verge(7.4,19,river,-1.8);
      if((u+d*3)%10===0) {
        for(let n=0;n<(noise(s)>.51?2:1);n++){
          const c=[0xf85336,0x17ac9e,0x2c67af,0xf89e29][Math.floor(noise(73*s+d+n)*4)];
          facade(ground,p(5.62,n*2.3),a,2.68,2.26,6,steel,c);
          for(const y of [.04,2.15])detail.box(p(5.62,n*2.3+y),2.78,.095,6.1,c,a);
          detail.box(p(5.62,n*2.3+.23),2.48,1.8,6.06,navy,a);
          detail.box(p(5.62,n*2.3+.31),2.26,1.63,6.1,c,a);
        }
      }
      if((u+d*12)%48===0){
        ground.box(p(7,0),.88,15,.9,0xfca924,a);
        ground.box(p(11,14),15,.83,1.22,0xffb81e,a);
        ground.box(p(5,12),3.2,2,1.8,navy,a);
        ground.rod(p(7,16.9),p(18,14.65),.11,navy,4);
        ground.rod(p(16,14),p(16,7),.1,navy,4);
        ground.box(p(16,6),.97,1,1,red,a);
      }
    } else if(i===11) {
      const neon=d<0?0x20efff:0xff48bc;
      edge(2.54,2.66,neon);
      edge(2.66,3.43,0x403467);
      wall(3.42,1.3,0x262243);
      if(u%4===0) {
        rail(3.4,.58,neon,.082);
        ground.box(p(3.4,0),.25,.85,.25,0x766cda,a);
      }
      if((u+d*3)%12===0){
        const h=35+noise(s)*66,x=17+12*noise(s*3);
        facade(ground,p(x,-56),a,10,h,10,windows,navy);
        ground.box(p(x,h-56),10.23,.35,10.23,neon,a);
        for(let j=13;j<h;j+=15) {
          ground.box(p(x,j-56),10.1,.68,10.1,j%3===0?neon:0x5a5fc9,a);
        }
      }
      if(u%24===0) {
        ground.rod(p(3.56,0),p(4.7,5.6),.16,0x8761ff,5);
        ground.rod(p(4.7,5.6),p(3.3,6.7),.14,neon,5);
      }
    } else {
      verge(2.75,3.42,powder);
      verge(3.42,6.2,powder,0,.87);
      wall(6.2,89,0x5785be);
      if((u+2*d)%9===0){
        const h=4+noise(2*s)*10;
        for(let n=0;n<3;n++){
          const k=n===1?1:.55;
          outcrop(ground,P(s+1.41*n,d*(5.36+n*.71),-1),h*k,1.82*k,crystal,s+n);
        }
      }
      if(u%5===0){
        ground.box(p(3.31,0),.17,1.1,.17,0x31377f,a);
        ground.box(p(3.31,.72),.2,.42,.21,0x30ffd8,a);
      }
    }
  }
  // Mud trail only. UVs follow the centreline, so bends never stretch a rut
  // across the road. Reset every 32 m at a common period of the ground maps.
  const soil=1,stone=2,sludge=3,fir=4,shrub=5,tuft=6;
  function woodland(ground,detail,s,u) {
    const v=u-32*Math.floor(u/32),angle=yaw(s);
    const at=(j,x,h=0,k=1)=>[P(s+j,x,h),x,v+j,k];
    // Coarse relief below the normal map. Keep berm joins at zero and
    // depressions shallow enough for the physics surface and pad overlays.
    const crossSection=j=>[-3.42,-2.3,-1.15,0,1.15,2.3,3.42].map((x,index)=>{
      const t=s+j;
      const ripple=.013*sin(t*1.21+x*2.2)+.017*(noise(11*t+index)-.5);
      const h=index===0 || index===6?0:ripple;
      return at(j,x,h);
    });
    const start=crossSection(0),end=crossSection(1);
    for(let i=1;i<start.length;i++)ground.patch(soil,start[i-1],start[i],end[i],end[i-1]);
    for(const d of [-1,1]){
      const seed=s*13+d*74,rand=n=>noise(seed+n*7);
      const p=(x,y)=>P(s,d*x,y);
      // Alternate rocky cuts and open overlooks. Both sides share their
      // boundary samples with the next metre, including across mesh chunks.
      const cut=t=>Island.smooth(.45+d*(.79*cos((t-8)*.038)+.24*sin(t*.127)));
      const profile=j=>{
        const t=u+j,c=cut(t),q=Math.cos(t*.45+d);
        const w=4.78+.42*q+.33*sin(t*.91);
        const h=c*(5.9+2.16*sin(t*.22)+.69*q+noise(t)*.72);
        const depth=t-64*Math.floor(u/64);
        const rock=(x,y,light)=>[P(s+j,d*x,y),v+j,y-.25*depth,light];
        return [
          at(j,d*w,.07+.11*q,.66+.25*(1-c)),
          rock(w,.07+.11*q,.56),
          rock(w+.53+.26*q,h*.32+.27,.85+.1*q),
          rock(w+.94+.49*sin(t*.66),h*.84+.45,.97+.14*q),
          rock(w+1.65,h+.57,1.14),
          rock(12,h-5,.64),rock(16,-50,.51)
        ];
      };
      const a=profile(0),b=profile(1);
      ground.patch(soil,at(0,3.42*d),a[0],b[0],at(1,3.42*d));
      for(let k=1;k<6;k++)ground.patch(stone,a[k],b[k],b[k+1],a[k+1]);
      const c=cut(u),top=a[4][0];
      if((u+d)%3===0){
        const size=5.5+rand(1)*7;
        plant(ground,fir,add(top,[d*(.25+rand(3)), -1.25,0]),size*(.37+rand(2)*.18),size,seed,.82+rand(4)*.38,angle);
      }
      if((u+d*3)%5===0){
        const size=12+rand(5)*9;
        plant(ground,fir,p(10+rand(2)*2,-5),size*.47,size,seed+1,.69+rand(3)*.22,angle);
      }
      const garage=d<0 && u>=0 && u<=5;
      if(!garage && (u+2*d)%4===0){
        const h=.95+rand(5)*1.7;
        plant(detail,shrub,p(4.58,-.26),h*1.32,h,seed+3,.84+rand(6)*.35,angle);
      }
      if(rand(2)>.33)plant(detail,shrub,add(top,[0,-.5,0]),2.3,1.5+rand(4),seed+5,1.02,angle);
      for(let n=0;n<2;n++) {
        const h=.26+rand(n+8)*.54;
        plant(detail,tuft,P(s+n*.49,d*((garage?4.05:3.22)+rand(n+6)*.94),-.09),h*1.4,h,seed+n,.89+rand(n+3)*.34,angle);
      }
      // Rough timber rails on the exposed side, with reflective end caps.
      if(u%4===0 && c<.58) {
        ground.box(p(3.29,-.08),.17,.97,.19,0x71492c,angle);
        ground.box(p(3.29,.72),.18,.13,.2,0xf8ca64,angle);
        if(cut(u+4)<.58)for(const h of [.31,.63])
          ground.rod(p(3.29,h),P(s+4,d*3.29,h),.069,0xb28050,5);
      }
    }
    for(const pool of Island.mud)if(s>=pool[0] && s<pool[1]){
      const edge=(j,f)=>{
        const [l,r]=shore(pool,s+j);
        return at(j,l+(r-l)*f,.033,f===0 || f===1?1.34:.93);
      };
      for(const [l,r] of [[0,.09],[.09,.91],[.91,1]])
        ground.patch(sludge,edge(0,l),edge(0,r),edge(1,r),edge(1,l));
    }
  }
  // Continuous descents with no forced bridge. Props remain outside the racing lane.
  function trailSection(start,end) {
    const ground=Mesh.build(),detail=Mesh.build(),i=Island.stage(start);
    const t=Island.trails[i-5],road=i===5,lot=i===6;
    if(start===t.base-8 && !lot && i!==7 && i!==11 && i!==10) {
      for(let k=-1;k<=3;k++)peak(ground,P(t.base-29,18*k,-17),24,23+noise(k)*17,0xb9d5e6,13*k);
      if(road)turbine(ground,P(t.base-19,14,-3),15);
    }
    function band(s,l,r,c,h=0,k=1) {
      ground.quad(P(s,l,h),P(s,r,h),P(s+1,r,h),P(s+1,l,h),c,k);
    }
    for(let s=start===t.base-8 && !lot?start-20:start;s<end;s++){
      const a=yaw(s),u=s-t.base;
      const surface=[asphalt,concrete,soil,petals,dust,quay,neonRoad,Island.icy(u)?ice:powder][i-5];
      // Meet shoulders edge-to-edge to avoid coplanar flicker in long views.
      const half=i===8?2.7:i===9?2.68:i===10?2.76:i===11?2.54:i===12?2.75:3.42;
      if(i===7)woodland(ground,detail,s,u);
      else path(ground,s,-half,half,surface);
      if(road && u%5<2)band(s,-.064,.064,whitePaint,.014);
      if(lot && u%36>=2 && u%36<5)for(let j=-3;j<=3;j++)band(s,j*.77-.21,j*.77+.21,0xcbd7dd,.013);
      if(i!==7)for(const d of [-1,1]){
        const edge=(l,r,c,h,k)=>band(s,l*d,r*d,c,h,k);
        if(i>=8) {
          roadside(ground,detail,s,u,d,i,edge);
        } else if(road || lot) {
          edge(2.68,2.78,lot?0xffcd32:whitePaint,.015);
          edge(2.82,3.42,lot?0x525f79:0x3e485c,.009);
          if(road){
            edge(3.15,3.44,u%6<3?red:whitePaint,.027);
            path(ground,s,3.42*d,9.5*d,grass);
            if((u+d)%2===0)plant(detail,tuft,P(s,3.97*d,-.08),1.22,.78,s,.97,a);
            if((u+d)%5===0 && !(u===1 && d<0))plant(detail,shrub,P(s,5.36*d,-.19),2.4,1.74,s,1.03,a);
            ground.quad(P(s,d*9.5,0),P(s+1,d*9.5,0),P(s+1,d*19,-55),P(s,d*19,-55),0x52ad77);
            if(u%4===0){
              ground.box(P(s,d*3.48,0),.13,.73,.16,navy,a);
              ground.rod(P(s,d*3.48,.61),P(s+4,d*3.48,.61),.105,whitePaint,4);
            }
            if((u+d*3)%10===0 && !(u===3 && d<0))tree(detail,P(s,d*5.1,0),.87+noise(s)*.63,3);
            if((u+d*18)%72===0)turbine(ground,P(s,d*17,-6),17+4*noise(s));
          } else {
            path(ground,s,3.42*d,9*d,concrete,0,.82);
            if(u%4===0) {
              ground.box(P(s,6*d,.021),5.1,.016,.114,whitePaint,a);
              if(noise(s+d*9)>.31)parked(detail,s+2,d);
            }
            if(u%3===0)ground.box(P(s,8.48*d,-.25),.46,1.34,3.15,u%6?0xffbf22:navy,a);
            if((u+18*d)%24===0)parkingSign(ground,s,d);
            if((u+6*d)%18===0)tower(ground,s,d);
            if(u%18===0){
              ground.box(P(s,d*8.21,0),.24,6.4,.24,navy,a);
              ground.box(P(s,d*7.36,6.17),1.96,.25,.47,cream,a);
            }
          }
        }
      }
      if((road || i===8 || i===12) && u%32===0)mountain(ground,s,3);
      for(const ramp of t.ramps)if(u>=ramp.at-ramp.run && u<ramp.at){
        band(s,-2.68,2.68,0x047896,.034);
        for(const d of [-1,1]){
          band(s,d*2.4,d*2.68,u%2?navy:0xffdb42,.05);
          ground.quad(P(s,d*2,.062),P(s+.63,0,.062),P(s+.99,0,.062),P(s+.4,d*2,.062),0x8bffff);
        }
      }
      for(const pad of t.items)if(s<pad.s && s>=pad.s-3) {
        const x=pad.x;
        band(s,x-pad.width,x+pad.width,0xff6319,.046);
        for(const d of [-1,1])ground.quad(P(s,x+d*.75,.067),P(s+.47,x,.067),P(s+.89,x,.067),P(s+.42,x+d*.75,.067),cream);
      }
      if(i===10)poolsAt(ground,s,Island.docks);
      if(u===Island.distance)finishLine(ground,s);
    }
    return {start,end,ground:ground.finish(),detail:detail.finish()};
  }
  function section(start,end,finish) {
    if(start>=400)return trailSection(start,end);
    const ground=Mesh.build(),detail=Mesh.build();
    const outer=(s,side)=>6.4+.65*sin(s*.34+side)+noise(s)*.42;
    function strip(m,s,a,b,n,k,y) {
      const up=y||0;
      m.quad(P(s,a,up),P(s,b,up),P(s+1,b,up),P(s+1,a,up),n,k);
    }
    for(let s=start;s<end;s++) {
      const i=Island.stage(s),q=Island.local(s);
      if(i!==4 && s%32===0) mountain(ground,s,i);
      if(Island.ridge(s) && i===4) {
        if(q===20 || q===230){
          const x=q===20?6.3:-7;
          lighthouse(ground,P(s,x,-2),.89);
          ground.lathe(P(s,x,-10),[1,1,1],[[0,5],[8,3],[8,0]],0x619b66,8);
        }
        if(q===76)balloon(ground,P(s,-20,6));
        if(q===190)peak(ground,P(s,43,-64),24,79,0x9ecca9,s);
      }
      if(i===4)poolsAt(ground,s,Island.ridge(s)?Island.bayPools:pools);
      if(q>=lip && q<bank) {
        path(ground,s,1.4,3.9,wood);
        detail.quad(P(s,1.4,.01),P(s,3.9,.01),P(s+.038,3.9,.01),P(s+.038,1.4,.01),0x905237);
        for(const x of [1.4,3.85]) {
          ground.rod(P(s,x,.1),P(s+1,x,.1),.09,0x7f462e,4);
          if(s%3===0) ground.box(P(s,x,0),.12,.6,.15,cream);
          if(x>3)detail.quad(P(s,x,.48),P(s,x,.54),P(s+1,x,.54),P(s+1,x,.48),0xff8040);
        }
        continue;
      }
      const shade=1-.21*Island.smooth((q-72)/10)*Island.smooth((112-q)/10);
      const lit=shade;
      path(ground,s,-2.7,2.7,[powder,maple,wisteria,forestFloor,sand][i],0,lit);
      for(const side of [-1,1]) {
        const a=outer(s,side)*side,b=outer(s+1,side)*side;
        const edge=t=>{
          const n=Island.local(t);
          return side===(i%2?-1:1) && n>69 && n<114? Math.min(1,(n-69)/9,(114-n)/10):0;
        };
        const top=(t,x)=>P(t,x,edge(t)*(8.5+noise(t)*1.8));
        const u=top(s,a),v=top(s+1,b);
        const border=i===0?powder:grass;
        path(ground,s,2.7*side,3.6*side,border,0,lit);
        const foot=P(s,3.6*side,0),nextFoot=P(s+1,3.6*side,0);
        const t=s-32*Math.floor(s/32);
        if(edge(s)||edge(s+1)) {
          ground.patch(rock,[foot,t,0,.72],[nextFoot,t+1,0,.72],
            [v,t+1,v[1]-nextFoot[1]+.8,1.15],[u,t,u[1]-foot[1]+.8,1.15]);
        } else {
          ground.patch(border,[foot,3.6*side,t,lit],[nextFoot,3.6*side,t+1,lit],[v,b,t+1,lit],[u,a,t,lit]);
        }
        const f=P(s,a*1.26,-2.2),g=P(s+1,b*1.26,-2.2);
        ground.quad(u,v,g,f,0x449470,lit);
        ground.quad(f,g,P(s+1,b*1.75,-79),P(s,a*1.75,-79),0x546681,.82+noise(s)*.24);
        if((s+side*2)%6===0 && !edge(s) && q>2 && q<234 && Math.abs(q-lip)>4) {
          const size=.69+noise(s)*.86;
          // Keep the inner edge of large crowns outside the racing line.
          const radius=[2.31,2.28,2.28,1.6,1.9][i]*size;
          tree(detail,P(s,side*(2.83+radius),-.13),size,i);
          if(i!==0)plant(detail,shrub,P(s+.9,side*3.89,-.17),1.81,1.35,s,.94,yaw(s));
        }
        if(s%6===0 && q<237 && q>=2) {
          const p=P(s,3.31*side,0);
          ground.lathe(p,[1,1,1],[[0,.122],[.13,.107],[.15,.071,cream],[.99,.071,cream],[.99,0,cream]],navy,4);
          ground.lathe(p,[1,1,1],[[.72,.079],[.93,.079]],red,4);
          if(s%12===0) {
            const at=(x,y)=>P(s,side*(3.31+x),y-.17);
            ground.quad(at(0,1.15),at(.42,1.12),at(.42,.68),at(0,.73),red);
            ground.tri(at(.42,1.12),at(.42,.68),at(.86,.83),0xff9321);
            ground.tri(at(.12,1.04),at(.12,.81),at(.35,.92),cream);
          }
        }
        if(i!==0 && s%2===0)plant(detail,tuft,P(s,side*(3.12+.45*noise(s+side)),-.09),.89,.59,s+side,.98,yaw(s));
      }
      const kicker=Island.pairAt(s)[0];
      if(q>=kicker.at-kicker.run && q<kicker.at) {
        // Wide blue launch deck with a striped leading edge.
        strip(ground,s,-2.68,2.68,0x08789d,1,.033);
        strip(detail,s,-2.32,2.32,0x0c9eb0,q%2?.95:1,.044);
        for(const d of [-1,1]) {
          strip(detail,s,d*2.22,d*2.27,0xecffff,1,.054);
          strip(ground,s,d*2.36,d*2.69,q%2?navy:0xffda35,1,.055);
          if(q===kicker.at-1) {
            const p=P(s+1,d*2.8,.02);
            ground.box(p,.16,1.25,.16,navy);
            ground.box(add(p,[0,.87,0]),.18,.35,.18,0xffda35);
          }
        }
        for(const d of [-1,1]) ground.quad(P(s,d*2.3,.085),P(s+.52,0,.085),
          P(s+.96,0,.085),P(s+.44,d*2.3,.085),0x9cffff);
      }
      if(q>=lip-Island.pairAt(s)[1].run && q<lip) {
        strip(ground,s,-2.6,1.4,0xe36123,1,.03);
        path(ground,s,1.45,3.88,wood,.035);
        if(s%2===0) for(const d of [-1,1]) {
          const t=-.6;
          ground.quad(P(s,t+d*1.52,.055),P(s+.63,t,.055),P(s+.99,t,.055),P(s+.41,t+d*1.52,.055),cream);
        }
      }
    }
    const landing=bank+Math.ceil((start-bank)/240)*240;
    if(landing<end) {
      const bank=landing;
      const a=P(bank,-4.3,0),b=P(bank,4.3,0);
      ground.quad(a,b,add(b,[2,-27,0]),add(a,[-2,-27,0]),0x667889);
      for(const side of [-1,1]) {
        const p=P(bank,side*3.4,0);
        ground.box(p,.14,3,.14,cream);
        ground.box(add(p,[0,1.15,0]),.5,1.93,.2,red);
        for(let j=0;j<2;j++) ground.box(add(p,[0,1.44+j*.84,0]),.51,.25,.22,cream);
      }
    }
    const ridge=Island.ridge(start);
    const gate=Island.ridgeBase(start)+Island.distance;
    if(ridge && start<=gate && end>gate)finishLine(ground,gate);
    if(start===-8) {
      lighthouse(ground,P(20,6.3,-2.4),.89);
      ground.lathe(P(20,6.3,-12),[1,1,1],[[0,5],[10,3],[10,0]],0x619b66,8);
    }
    if(start<=230&&end>230) {
      lighthouse(ground,P(230,-7,-2),.89);
      ground.lathe(P(230,-7,-10),[1,1,1],[[0,5],[8,3],[8,0]],0x619b66,8);
      const town=P(252,0,0);
      ground.lathe([town[0],-.5,town[2]],[1,1,1],[[0,19],[2.5,17],[height(250)+.5,15,0x93d451],
        [height(250)+.5,0,0x93d451]],0x65888d,12);
      village(ground,town[0],height(250),town[2]+3,1.1,6);
      for(const x of [-3.1,3.1])ground.box(P(240,x,0),.22,5,.22,navy);
      for(let i=0;i<14;i++)for(let j=0;j<3;j++) {
        ground.box(P(240,(i-6.5)*.46,3.8+j*.4),.47,.41,.23,(i+j)%2?cream:navy,yaw(240));
      }
    }
    for(const item of (ridge?Island.ridgeItems[Island.stage(start)===4?0:1]:Island.allItems)) {
      const {s,x,width}=item;
      if(s<start||s>=end) continue;
      for(let j=s-3;j<s;j++) {
        strip(ground,j,x-width,x+width,0xff6319,1,.04);
        for(const d of [-1,1]) ground.quad(P(j,x+d*.75*width,.07),P(j+.47,x,.07),P(j+.89,x,.07),P(j+.42,x+d*.75*width,.07),cream);
      }
    }
    return {start,end,ground:ground.finish(),detail:detail.finish()};
  }
  function create() {
    const blocks=[];
    for(let s=Island.start-8;s<248;s+=32) blocks.push({start:s,end:s+32});
    for(const origin of [Island.bay,Island.snow,...Island.trails.map(t=>t.base)])
      for(let s=origin-8;s<origin+Island.distance+8;s+=32)blocks.push({start:s,end:s+32});
    const mist=Mesh.build();
    mist.quad([-560,0,-1200],[560,0,-1200],[560,0,670],[-560,0,670],0x9cddee);
    return {blocks,water:water(),skyline:horizon(),mist:mist.finish()};
  }
  // One small, reusable mesh. Each road-space chevron has a contrasting
  // border and a long centre dash, tangent to the suggested line.
  const markerCount=24, markerFloats=12*18;
  const colours=[[.10,1,.63],[1,.87,.10],[1,.21,.19]],ink=[.055,.19,.23];
  function guideData() {return new Float32Array(markerCount*markerFloats);}
  function guide(data,first,speed,bridge,finish=Island.length,vehicle=0) {
    let offset=0;
    function vertex(v,c) {
      data[offset++]=v[0];data[offset++]=v[1];data[offset++]=v[2];
      data[offset++]=c[0];data[offset++]=c[1];data[offset++]=c[2];
    }
    function quad(a,b,c,d,tint) {
      vertex(a,tint);vertex(b,tint);vertex(c,tint);
      vertex(a,tint);vertex(c,tint);vertex(d,tint);
    }
    for(let j=0;j<markerCount;j++) {
      const s=first+2*j;
      if(s>=finish)break;
      const u=Island.local(s);
      const trail=Island.trails[Island.stage(s)-5];
      if(trail){
        if(trail.items.some(p=>s>=p.s-3 && s<p.s) || trail.ramps.some(r=>u>=r.at-r.run && u<r.at))continue;
      } else {
        if(!bridge && u>=lip-1 && u<bank)continue;
        // Leave the orange pads and the striped launch lips legible.
        if((u>=17 && u<24) || (u>=75 && u<78) || (u>=125 && u<128) ||
           (u>=225 && u<228) || (!bridge && u>=140 && u<lip))continue;
      }
      const shade=colours[Island.cue(s,speed,vehicle)];
      const x0=Island.lineX(s,bridge),x1=Island.lineX(s+1.65,bridge);
      const at=(d,x,h)=>P(s+d,x0+(x1-x0)*d/1.65+x,h);
      for(let k=0;k<2;k++) {
        const h=k?.097:.078,w=k?.36:.45,r=k?.108:.167;
        const tip=at(k?1.53:1.65,0,h),joint=at(k?.99:.89,0,h);
        const tint=k?shade:ink;
        for(const side of [-1,1])quad(tip,at(k?.99:1.04,w*side,h),at(k?.51:.37,w*side,h),joint,tint);
        quad(at(k?.08:0,-r,h),at(k?.08:0,r,h),at(1.03,r,h),at(1.03,-r,h),tint);
      }
    }
    return offset/6;
  }
  return {create,wet,lookout,section,guideData,guide};
})();
