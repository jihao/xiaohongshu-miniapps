'use strict';

// Local coordinates for the five view models. +Z points down the barrel,
// +Y up. Parts share one interleaved triangle buffer per weapon.
const GunMesh=(()=>{
  const steel=0,blue=1,olive=2,gold=3,wood=4,silver=5,black=6,lens=7,brown=8;
  const {sin,cos,PI,hypot}=Math;
  const tau=2*PI;
  let data,material,joint;
  function vertex(x,y,z,nx,ny,nz,edge=0,ao=1) {
    return [x,y,z,nx,ny,nz,material,edge,ao,joint];
  }
  function quad(a,b,c,d){
    // Adjacent faces reuse positions with different normals at sharp edges.
    if (a[0]!==b[0] || a[1]!==b[1] || a[2]!==b[2])data.push(...a,...b,...c);
    if (c[0]!==d[0] || c[1]!==d[1] || c[2]!==d[2])data.push(...a,...c,...d);
  }
  function join(a,b) {
    for(let i=1;i<a.length;i++) quad(a[i-1],a[i],b[i],b[i-1]);
  }
  function axis(x,y,z,u,v,t,nx,ny,nz,d,edge,ao) {
    if(d===1)return vertex(x+u,y+t,z+v,nx,nz,ny,edge,ao);
    if(d===2)return vertex(x+t,y+v,z+u,nz,ny,nx,edge,ao);
    return vertex(x+u,y+v,z+t,nx,ny,nz,edge,ao);
  }
  // Lathed profile. The outer bevels catch light independently of the end
  // faces. Open rings have a recessed inner wall throughout the bore.
  function turn(x,y,z,r,h,m,d=0,hole=0,n=24,w=Math.min(.018,r*.22,h*.22),end=r) {
    material=m;
    const a=-h/2,b=h/2, k=hole?Math.min(w,(r-hole)*.32):w;
    const profile=[
      [hole+k*(hole?1:0),a,0,-1,0,hole?.53:.8],
      [r-k,a,0,-1,.28,1],[r,a+k,.826,-.564,1,1],[r,a+k,1,0,.38,1],
      [end,b-k,1,0,.2,1],[end,b-k,.826,.564,.92,1],[end-k,b,0,1,.45,1],
      [hole+k*(hole?1:0),b,0,1,0,.74]
    ];
    if(hole)profile.push([hole,b-k,-1,0,.4,.5],[hole,a+k,-1,0,.12,.33],profile[0]);
    let prev;
    for(let j=0;j<=n;j++) {
      const c=cos(tau*j/n),s=sin(tau*j/n);
      const ring=profile.map(([rad,t,nr,nt,e,o])=>axis(x,y,z,c*rad,s*rad,t,c*nr,s*nr,nt,d,e,o));
      if(prev)join(prev,ring);
      prev=ring;
    }
  }
  function barrel(z1,z2,r,m=steel,r2=r,y=0,x=0) {
    turn(x,y,(z1+z2)*.5,r,z2-z1,m,0,0,36,Math.min(.018,(z2-z1)*.18),r2);
  }
  function box(x,y,z,w,h,l,m=steel,b=.022) {
    material=m;
    b=Math.min(w*.29,h*.29,l*.29,b);
    const u=w*.5,v=h*.5,t=l*.5;
    const rim=[[u-b,v,0,1],[u,v-b,1,0],[u,-v+b,1,0],[u-b,-v,0,-1],
      [-u+b,-v,0,-1],[-u,-v+b,-1,0],[-u,v-b,-1,0],[-u+b,v,0,1]];
    for(let i=0;i<8;i++) {
      const r=rim[i],q=rim[(i+1)%8];
      const a=r[2]+q[2],c=r[3]+q[3],f=hypot(a,c);
      const line=p=>{
        const dx=p[0],dy=p[1],nx=a/f,ny=c/f;
        const sx=dx*(1-b/u),sy=dy*(1-b/v);
        const ao=dy<0?.69:1;
        const edge=f<2?.92:.06;
        return [
          vertex(x,y,z-t,0,0,-1,0,.83),
          vertex(x+sx,y+sy,z-t,0,0,-1,.08,.87),
          vertex(x+sx,y+sy,z-t,nx*.71,ny*.71,-.704,1,.93),
          vertex(x+dx,y+dy,z-t+b,nx*.71,ny*.71,-.704,1,1),
          vertex(x+dx,y+dy,z-t+b,nx,ny,0,edge,ao),
          vertex(x+dx,y+dy,z+t-b,nx,ny,0,edge,ao),
          vertex(x+dx,y+dy,z+t-b,nx*.71,ny*.71,.704,.86,1),
          vertex(x+sx,y+sy,z+t,nx*.71,ny*.71,.704,.74,.9),
          vertex(x+sx,y+sy,z+t,0,0,1,0,.8),
          vertex(x,y,z+t,0,0,1,0,.73)
        ];
      };
      join(line(r),line(q));
    }
  }
  function screw(x,y,z,r=.045,d=1,slot=true) {
    turn(x,y,z,r*1.18,.014,black,d,0,12);
    const a=x+(d===2?.013:0),b=y+(d===1?.013:0),c=z-(d===0?.013:0);
    turn(a,b,c,r,.035,silver,d,0,slot?12:6,.009);
    if(slot) box(a,b+(d===1?.018:0),c-(d===0?.018:0),r*1.42,.011,.011,black,.001);
  }
  function sight(x,y,z,r) {
    turn(x,y,z,r,.092,blue,0,r*.78,32,.008);
    box(x,y-r*.56,z,.023,r*1.12,.046,steel,.005);
    box(x,y-r*1.16,z,r*.92,r*.5,.15,blue);
  }
  function muzzle(r) {
    barrel(8.71,9,r,blue,r*.96);
    barrel(8.68,8.77,r*1.14);
    box(0,r+.025,8.64,.17,.105,.22,blue);
    for(const s of [-1,1])box(.069*s,r+.132,8.64,.03,.17,.16,steel,.009);
    box(0,r+.104,8.63,.023,.105,.06,silver);
  }
  function light() {
    barrel(4.7,8.8,.175,blue,.096);
    muzzle(.124);
    for(let i=0;i<16;i++)barrel(6.02+i*.133,6.084+i*.133,.205-.003*i,steel);
    barrel(5.35,6.05,.22,blue);
    barrel(5.46,5.6,.25,steel);
    box(0,-.055,3.54,.61,.62,4.3,blue,.062);
    box(0,.155,4.1,.56,.28,2.92,steel,.044);
    for(const s of [-1,1]) {
      box(.315*s,-.044,3.04,.118,.45,3.29,wood,.033);
      box(.308*s,.216,3.45,.069,.11,2.45,steel);
      for(const z of [2.54,3.65,4.49])screw(.308*s,.275,z,.031);
    }
    // Feed well and the tall magazine have different widths. The magazine
    // lifts out of its dark seat during the reload.
    box(.081,.335,4.77,.38,.17,.85,blue);
    box(.081,.42,4.77,.325,.035,.77,black);
    joint=1;
    box(.081,.732,4.75,.262,.712,.66,steel,.034);
    box(.081,1.083,4.75,.287,.072,.71,blue);
    for(const s of [-1,1]) {
      for(const z of [4.54,4.74,4.94])box(.132*s+.081,.758,z,.024,.529,.06,blue,.007);
      box(.081+s*.073,.756,4.411,.026,.525,.031,blue,.006);
    }
    joint=0;
    box(-.233,.35,4.02,.165,.234,.54,blue);
    sight(-.233,.593,4.06,.11);
    box(0,.308,3.13,.455,.086,.79,steel);
    for(const s of [-1,1])screw(.165*s,.351,2.89);
    barrel(1.12,2.75,.208,steel,.15,.13);
    barrel(2.45,2.55,.217,blue,.209,.13);
    box(0,.298,2.57,.14,.128,.26,blue);
  }
  // Cylindrical cooling jacket with open holes and inner walls, not decals.
  function vents() {
    const segments=9, rows=7;
    const v=(a,z,r,edge=0,ao=1)=>vertex(sin(a)*r,cos(a)*r,z,sin(a),cos(a),0,edge,ao);
    for(let i=0;i<segments;i++)for(let j=0;j<rows;j++){
      const a=i*tau/segments,z=6.33+.309*j;
      let prev;
      for(let k=0;k<=16;k++) {
        const angle=tau*k/16,u=cos(angle),w=sin(angle),m=Math.max(Math.abs(u),Math.abs(w));
        const aa=a+u*.241,zz=z+w*.098;
        material=steel;
        const points=[v(a+u/m*PI/segments,z+w/m*.1545,.238),v(aa,zz,.238,.74)];
        material=blue;
        points.push(v(aa,zz,.196,0,.25));
        if(prev)join(prev,points);
        prev=points;
      }
    }
  }
  function heavy() {
    barrel(5.45,8.86,.146,black,.092);
    muzzle(.134);
    vents();
    barrel(8.315,8.46,.247,steel);
    barrel(5.2,6.187,.306,blue,.239);
    for(let i=0;i<3;i++)barrel(5.61+i*.176,5.693+i*.176,.317-.012*i);
    box(0,-.06,3.43,.927,.81,4.04,blue,.056);
    box(0,.271,3.65,.81,.21,3.46,steel,.039);
    box(0,.393,4.32,.86,.119,1.64,blue,.04);
    box(0,.462,4.29,.73,.063,1.41,steel,.019);
    for(const s of [-1,1]){
      box(.495*s,.065,4.29,.176,.37,1.21,steel,.04);
      box(.439*s,.222,3.13,.092,.174,1.46,blue);
      box(.157*s,.644,4.82,.05,.348,.33,blue,.012);
      for(const z of [3.756,4.89])screw(.269*s,.495,z,.044,1,false);
      for(const z of [3.88,4.34,4.7])screw(.5*s,.25,z,.042);
      screw(.404*s,.295,3.04,.046);
    }
    box(0,.524,4.78,.36,.071,.42,steel);
    sight(0,.695,4.78,.121);
    box(0,.414,3.42,.249,.115,.337,blue);
    turn(0,.438,3.28,.062,.51,steel,2);
    box(0,.356,2.85,.71,.095,.553,steel);
    for(const x of [-.253,.253])screw(x,.402,2.79,.054);
    barrel(1.38,2.642,.28,steel,.221,.18);
    box(-.604,.103,4.29,.39,.128,1.07,blue);
    for(let j=0;j<10;j++) {
      const x=-.794-.069*Math.sin(j*.48),y=.156-.032*j,z=4.39-.146*j;
      box(x-.082,y-.014,z,.071,.103,.192,blue,.009);
      box(x+.107,y-.02,z,.094,.112,.198,blue,.009);
      turn(x,y,z,.068,.61,gold,2,0,16,.012);
      turn(x-.305,y,z,.073,.025,gold,2,0,16,.005);
      turn(x+.103,y,z,.078,.091,blue,2,0,12);
      turn(x+.35,y,z,.061,.16,brown,2,0,12,.004,.017);
      turn(x-.079,y,z,.072,.064,blue,2,0,12);
    }
  }
  function launcher(){
    barrel(1.08,8.99,.464,olive,.386);
    barrel(8.84,9,.424,blue);
    barrel(8.79,8.86,.44,steel);
    for(const z of [2.39,3.96,5.34,7.61]) {
      const r=.511-z*.0096;
      barrel(z,z+.119,r,blue);
      barrel(z+.014,z+.091,r+.009,steel);
      box(0,r-.01,z+.058,.195,.073,.18,olive);
      screw(0,r+.031,z+.058,.032);
    }
    box(-.439,.15,6.85,.11,.186,2.38,olive);
    for(const z of [5.86,7.81]){
      box(-.46,.292,z,.131,.33,.159,steel);
      box(-.384,.178,z,.308,.082,.27,blue);
      screw(-.461,.46,z,.044);
    }
    sight(-.46,.624,5.86,.148);
    sight(-.46,.559,7.81,.093);
    for(let i=0;i<10;i++)barrel(2.55+.137*i,2.685+.137*i,.476,brown);
    for(const s of [-1,1]){
      box(.336*s,.324,3.22,.079,.082,1.776,blue);
      for(const z of [2.48,4])screw(.336*s,.367,z,.041);
    }
    // A small raised equipment plate, seated on the crown of the tube.
    box(0,.432,4.644,.326,.038,.408,blue,.011);
    for(const s of [-1,1])screw(.124*s,.456,4.645,.026);
    for(let j=0;j<4;j++)box(0,.454,4.527+.072*j,.151,.012,.018,silver);
  }
  function rifle(){
    muzzle(.091);
    barrel(4.72,8.84,.123,steel,.071);
    box(0,-.112,4.41,.356,.336,5.987,wood,.093);
    box(0,-.091,2.44,.485,.474,2.55,wood,.109);
    for(const z of [5.647,7.229])box(0,-.082,z,.382,.369,.165,blue,.054);
    barrel(1.6,5.49,.19,steel,.148,.076);
    for(const z of [3.23,4.477]){
      box(0,.294,z,.348,.169,.287,blue);
      box(0,.417,z,.22,.263,.183,steel);
      for(const s of [-1,1])screw(.145*s,.378,z,.033);
      barrel(z-.078,z+.078,.227,steel,.227,.59);
    }
    barrel(2.918,5.041,.184,blue,.174,.59);
    barrel(4.737,5.25,.187,steel,.242,.59);
    barrel(5.196,5.35,.263,blue,.263,.59);
    barrel(3.66,3.979,.219,steel,.219,.59);
    turn(0,.813,3.814,.123,.241,blue,1);
    turn(0,.94,3.814,.145,.088,steel,1,0,32,.014);
    screw(0,.987,3.814,.084);
    turn(-.19,.59,3.814,.129,.243,steel,2);
    for(let j=0;j<16;j++) {
      const a=tau*j/16;
      turn(.136*sin(a),.942,3.814+.136*cos(a),.014,.06,blue,1,0,6);
    }
    // Glass sits inside the ocular skirt; the graticule is behind the rim.
    barrel(3.014,3.165,.299,steel,.179,.59);
    barrel(2.817,3.07,.303,blue,.294,.59);
    turn(0,.59,2.815,.327,.127,steel,0,.265,48,.013);
    barrel(2.801,2.89,.278,lens,.278,.59);
    box(0,.59,2.795,.51,.005,.006,black);
    box(0,.59,2.795,.005,.51,.006,black);
    joint=1;
    turn(.258,.134,2.764,.044,.382,steel,2);
    let prev;
    material=steel;
    for(let i=0;i<=14;i++){
      const t=i*PI/14,row=[];
      for(let j=0;j<=20;j++){
        const a=j*tau/20,nx=cos(t),ny=sin(t)*cos(a),nz=sin(t)*sin(a);
        row.push(vertex(.487+.106*nx,.134+.106*ny,2.764+.106*nz,nx,ny,nz));
      }
      if(prev)join(prev,row);
      prev=row;
    }
    joint=0;
  }
  function cannon(){
    for(const s of [-1,1]){
      box(.989*s,-.347,4.702,1.175,1.758,.192,olive,.049);
      box(1.028*s,.483,4.594,1.109,.097,.093,olive);
      box(1.263*s,-.287,4.559,.108,1.491,.14,blue);
      for(let j=0;j<6;j++)screw(s*(.553+.185*j),.477,4.529,.038,0,false);
      for(let j=0;j<4;j++)screw(1.264*s,.283-.23*j,4.476,.046,0,false);
      box(.639*s,-.19,3.836,.315,.637,1.61,olive,.048);
      barrel(1.81,4.344,.118,steel,.154,.126,.65*s);
      barrel(3.171,3.75,.184,olive,.184,.126,.65*s);
      barrel(3.53,3.637,.194,blue,.194,.126,.65*s);
    }
    joint=1;
    barrel(5.15,9,.278,steel,.171);
    barrel(8.448,8.954,.233,blue,.212);
    for(const z of [8.46,8.9])barrel(z,z+.098,.254,steel);
    barrel(3.5,6.7,.426,olive,.314);
    for(let j=0;j<4;j++) {
      const z=4.346+.706*j;
      barrel(z,z+.154,.449-.024*j,steel);
      barrel(z-.069,z,.424-.022*j,blue);
    }
    barrel(3.285,4.074,.532,steel,.468);
    box(0,-.051,2.535,1.127,1.029,1.604,blue,.083);
    box(0,.465,2.591,1.183,.122,1.283,olive,.032);
    box(0,.538,2.751,.862,.061,.62,steel);
    for(const s of [-1,1]){
      screw(.344*s,.571,2.854,.061,1,false);
      screw(.344*s,.571,2.616,.061,1,false);
    }
    box(0,.616,2.54,.238,.109,.522,blue);
    screw(0,.674,2.599,.069);
    joint=0;
    box(-.683,.29,4.102,.133,.652,.178,steel);
    sight(-.683,.784,4.102,.152);
    screw(-.683,.48,4,.05,0);
  }
  function build(id){
    data=[];joint=0;
    [null,light,heavy,launcher,rifle,cannon][id]();
    const mesh=new Float32Array(data);
    data=null;
    return mesh;
  }
  return {build};
})();
