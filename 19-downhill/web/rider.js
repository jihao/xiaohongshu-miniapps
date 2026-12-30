'use strict';
// One slanted steering axis through the stem, with 4 cm of fork offset.
// The axle also rolls independently around its local X axis.
function steeringPose(x,y,z,angle) {
  const {add,mul}=Mesh;
  const hub=(up,front)=>add(mul(up,-.567),mul(front,.18));
  if(!angle)return {x,y,z,offset:hub(y,z)};
  const length=Math.hypot(.567,.14),c=.567/length,s=.14/length;
  const axis=add(mul(y,c),mul(z,-s)),radial=add(mul(y,s),mul(z,c));
  const across=add(mul(x,Math.cos(angle)),mul(radial,-Math.sin(angle)));
  const turned=add(mul(radial,Math.cos(angle)),mul(x,Math.sin(angle)));
  const up=add(mul(axis,c),mul(turned,s)),front=add(mul(turned,c),mul(axis,-s));
  return {x:across,y:up,z:front,offset:hub(up,front)};
}
function makeRider(far=false) {
  const build=()=>Mesh.build(true,far);
  const {sin,cos,PI}=Math;
  const dark=0x1b2036,orange=0xff591c,yellow=0xffca16,white=0xfff6d6;
  const swing=build(),bicycle=build(),wheel=build(),body=build(),shadow=build();
  const bar=build(),upper=build(),lower=build(),glove=build(),thigh=build(),shin=build(),shoe=build();
  // The fork is built relative to the handlebar pivot. Both use one draw.
  const head=build();
  // Build one continuous, radiused tyre with a recessed alloy rim about local Y.
  const tyre=build();
  tyre.lathe([0,0,0],[1,1,1],[[-.052,.236],[-.064,.256,0xffad22],[-.066,.281,dark],
    [-.079,.311,0x354260],[-.059,.35,0x242941],[0,.366],[.059,.35],
    [.079,.311,0x242941],[.066,.281,0x354260],[.064,.256],[.052,.236,0xffad22],[-.052,.236,0x3f5870]],dark,far?24:22,.96);
  const rubber=tyre.finish();
  for(let i=0;i<rubber.length;i+=6) {
    [rubber[i],rubber[i+1]]=[rubber[i+1],rubber[i]];
  }
  for(let j=0;j<(far?5:8);j++) {
    const a=j*PI*2/(far?5:8);
    const ring=(angle,r,x)=>[x,cos(angle)*r,sin(angle)*r];
    wheel.rod([0,0,0],ring(a,.25,0),.011,0x70839e,3);
    if(!far)for(const d of [-1,1]){
      wheel.quad(ring(a,.306,d*.08),ring(a+.18,.306,d*.08),
        ring(a+.18,.321,d*.077),ring(a,.321,d*.077),j===0?orange:0x53617a);
    }
  }
  for(const d of [-1,1]) {
    const axle=[d*.096,.363,-.64];
    swing.rod(axle,[d*.074,.68,-.16],.032,0x38445c);
    swing.rod(axle,[d*.08,.35,0],.037,dark);
    bar.rod([d*.088,-.567,.18],[d*.075,-.067,.017],.048,dark);
    bar.rod([d*.086,-.51,.161],[d*.078,-.23,.07],.054,orange);
    bar.rod([0,0,0],[d*.075,-.067,.017],.037,dark);
    bar.rod([0,0,0],[d*.28,.04,0],.029,dark);
    bar.rod([d*.28,.04,0],[d*.57,.04,-.05],.022,0x323a4f);
    bar.rod([d*.40,.04,-.02],[d*.58,.04,-.05],.037,dark);
    bar.rod([d*.55,.04,-.046],[d*.59,.04,-.05],.038,d>0?yellow:orange);
    bar.rod([d*.38,.04,-.02],[d*.46,-.007,.095],.014,0x758698);
  }
  bicycle.rod([0,.35,0],[0,.81,.49],.077,0x007f9d);
  bicycle.rod([0,.81,.49],[0,.935,.46],.054,dark);
  bicycle.rod([0,.55,.21],[0,.64,.31],.079,orange);
  bicycle.rod([0,.35,0],[0,.9,-.22],.047,dark);
  bicycle.rod([0,.65,-.13],[0,.855,.48],.055,0x05c1cf);
  bicycle.rod([0,.45,-.04],[0,.76,.21],.027,0xbacbda);
  if(!far)for(let j=0;j<5;j++) {
    const y=.49+j*.035,z=(y-.45)*.81-.04;
    bicycle.rod([0,y,z],[0,y+.018,z+.015],.049,yellow);
  }
  bicycle.rod([-.108,.35,0],[.108,.35,0],.09,0x414f67,10);
  bicycle.rod([.105,.43,0],[.105,.38,-.64],.01,0xa2a8b0);
  bicycle.rod([.105,.27,0],[.105,.335,-.64],.01,0xa2a8b0);
  bicycle.ball([0,.87,-.22],[.165,.065,.19],dark,8,4);
  // Disc rotor, hubs, cable housings, brake caliper and fork decals.
  wheel.rod([-.082,0,0],[.082,0,0],.052,0xff6721,12);
  if(!far)wheel.rod([-.075,0,0],[-.084,0,0],.105,0xaec6d0,14);
  if(!far)wheel.rod([-.084,0,0],[-.09,0,0],.067,0x2e445c,10);
  for(const d of [-1,1]){
    wheel.rod([d*.089,0,0],[d*.105,0,0],.028,yellow,8);
    if(far)continue;
    bar.rod([d*.086,-.427,.186],[d*.083,-.389,.179],.055,white);
    bar.rod([d*.34,.052,.061],[d*.172,-.17,.179],.008,dark,5);
    bar.rod([d*.172,-.17,.179],[d*.034,-.081,.061],.008,dark,5);
    bar.rod([d*.37,.041,-.039],[d*.4,.041,-.039],.045,yellow,8);
  }
  bar.box([-.096,-.536,.081],.064,.091,.064,orange);
  bicycle.rod([0,.649,.402],[0,.746,.452],.071,0x00b6cb);
  bicycle.rod([0,.719,.432],[0,.744,.451],.074,white);
  bicycle.rod([0,.755,.209],[0,.77,.265],.051,yellow);
  // The helmet and face share a neck pivot. Local +Z points out of the face.
  const skin=0xffbc87,hair=0x45212b,teal=0x04c6bb,deep=0x006389,denim=0x2c416b;
  const both=[-1,1];
  body.ball([0,1,-.15],[.196,.118,.158],denim,8,4);
  body.lathe([0,0,-.12],[.215,1,.155],[[.997,0],[1,.92],[1.055,.96,deep],
    [1.074,1],[1.14,.99,0x028eb0],[1.33,1.02],[1.405,1.05],[1.467,.76],[1.48,0]],teal,12);
  body.rod([0,1.435,-.086],[0,1.595,-.076],.082,skin,10);
  body.ball([0,1.433,-.172],[.207,.088,.195],deep,10,4);
  body.ball([0,1.46,-.182],[.195,.072,.186],teal,10,4);
  body.rod([0,1.064,.028],[0,1.435,.04],.011,deep,5);
  body.box([0,1.361,.042],.023,.049,.013,yellow);
  // Burnt orange hiking pack, contrast piping, shoulder webbing, pocket and pull tab.
  body.lathe([0,0,-.282],[.181,1,.115],[[1.067,0],[1.085,.8],[1.124,1,dark],
    [1.338,1],[1.394,.84,0xff9024],[1.422,0]],0xff7621,12);
  body.cushion([0,1.115,-.391],.25,.123,.088,0xff5325,.043);
  body.box([0,1.196,-.4],.247,.019,.07,dark);
  body.box([-.086,1.16,-.441],.018,.046,.023,yellow);
  body.box([0,1.287,-.399],.119,.058,.021,white);
  body.tri([-.045,1.296,-.412],[-.017,1.335,-.412],[.013,1.296,-.412],teal);
  body.tri([-.008,1.296,-.412],[.015,1.325,-.412],[.044,1.296,-.412],deep);
  for(const d of both) {
    body.rod([d*.15,1.09,-.011],[d*.126,1.399,.011],.023,denim);
    body.rod([d*.126,1.399,.011],[d*.134,1.476,-.12],.023,denim);
    if(far)continue;
    body.box([d*.137,1.239,.008],.05,.046,.023,yellow);
    body.rod([d*.141,1.123,-.349],[d*.141,1.36,-.349],.012,0xff9a42,4);
    body.rod([d*.064,1.453,.006],[d*.072,1.318,.039],.007,white,4);
  }
  // Unit-length sleeves and trouser legs stretch between the animated joints.
  const sleeve=(m,r,rows,n)=>m.lathe([0,0,0],[r,1,r],rows,n,8);
  sleeve(upper,.089,[[-.19,0],[-.09,.78],[.09,1],[.31,.97],[.44,.98,white],[.53,.98,orange],
    [.79,.9],[.91,.92],[1,.89],[1.15,.57],[1.2,0]],teal);
  sleeve(lower,.08,[[-.18,0],[-.105,.74],[.04,1],[.33,1],[.74,.74],[.79,.86],[.96,.76,deep],[1,0]],teal);
  glove.lathe([0,0,0],[.079,1,.085],[[-.071,0],[-.058,.63],[-.023,.98],[.025,1],
    [.059,.76,orange],[.073,0,orange]],dark,8);
  glove.ball([0,-.014,.06],[.054,.033,.047],dark,7,3);
  sleeve(thigh,.101,[[-.16,0],[-.02,1],[.38,.98],[.84,.85],[1,.84],[1.14,.6],[1.2,0]],denim);
  sleeve(shin,.084,[[-.15,0],[-.02,.94],[.22,1,0x172846],[.44,.92],[.79,.7],
    [.86,.75,0x405b7e],[.91,.65,white],[1,.64,orange]],denim);
  shoe.lathe([0,0,.043],[.086,1,.153],[[-.087,0],[-.087,1],[-.066,1],[-.037,1,white],
    [-.012,.99,0xfdf1d2],[.027,.86,orange],[.042,0,orange]],dark,10);
  shoe.ball([0,.014,-.018],[.078,.075,.083],0xff7022,8,4);
  if(!far)for(let j=0;j<3;j++)shoe.box([0,.048-j*.007,.035+j*.032],.096,.014,.013,white);
  shoe.box([0,.016,-.103],.05,.063,.02,yellow);

  // A round jaw, cheek volume and a swept fringe under the helmet lip.
  head.lathe([0,0,.03],[.182,1,.171],[[.012,0],[.037,.55],[.083,.86],[.136,1],
    [.212,.99],[.295,.91],[.33,0]],skin,16,0,.055);
  head.ball([0,.205,-.055],[.192,.168,.156],hair,12,5);
  for(const d of both){
    const at=(x,y,z)=>[d*x,y,z];
    head.ball(at(.18,.151,.016),[.038,.053,.037],skin,7,4);
    head.ball(at(.159,.233,.096),[.037,.078,.051],hair,7,4);
    head.rod(at(.189,.29,.074),at(.17,.106,.074),.014,dark,5);
    head.rod(at(.17,.106,.074),at(.075,.03,.083),.012,dark,5);
    head.rod(at(.188,.26,-.113),at(.17,.106,.074),.012,dark,4);
    head.box(at(.17,.115,.074),.026,.033,.029,orange);
    head.ball(at(.073,.163,.188),[.026,.037,.014],0x311d2e,8,4);
    if(far)continue;
    head.ball(at(.194,.151,.039),[.018,.029,.018],0xf47d5a,6,3);
    head.ball(at(.078,.161,.178),[.039,.044,.015],0xfff7e9,9,4);
    head.ball([d*.073-.007,.178,.201],[.009,.011,.005],0xffffff,6,3);
    head.rod(at(.043,.219,.197),at(.085,.23,.183),.011,hair,6);
    head.rod(at(.085,.23,.183),at(.112,.216,.164),.009,hair,5);
    head.ball(at(.112,.121,.163),[.023,.011,.009],0xff8460,6,3);
    head.rod(at(.009,.077,.171),at(.045,.09,.176),.0065,0x81232b,5);
  }
  if(!far){
    head.rod([-.012,.077,.171],[.012,.077,.171],.0065,0x81232b,5);
    head.ball([0,.127,.197],[.022,.019,.017],0xffa46c,7,4,.04);
    for(let j=-1;j<=1;j++)head.ball([j*.063,.289,.176-j*j*.01],[.059,.046-j*.008,.033],hair,7,3);
  }
  // Shell and inlaid racing stripes follow the same curved profile.
  const shell=[[.265,0],[.265,.94],[.281,1],[.302,1.02,orange],[.326,1.02,yellow],
    [.38,.955,yellow],[.436,.77,yellow],[.472,.48,yellow],[.487,0,yellow]];
  head.lathe([0,0,.006],[.222,1,.236],shell,dark,20,0,.46);
  head.lathe([0,.301,.179],[.183,1,.123],[[-.017,0],[-.011,.99],[.001,1,orange],[.018,.9,yellow],[.024,0,yellow]],orange,14,0,.26);
  const path=shell.slice(3,-1).map(([y,r])=>[y,r]);
  const arch=path.map(([y,r])=>[y,-r]).concat([[.487,0]],path.reverse());
  const stripe=(i,x)=>{
    const [y,r]=arch[i];
    return [x,y+.002-.002*(x/.036)**2,.006+Math.sign(r)*(.237*Math.sqrt(Math.max(0,r*r-(x/.222)**2))+.002)];
  };
  for(let i=0;i<arch.length-1;i++)for(const d of both){
    head.quad(stripe(i,d*.036),stripe(i,d*.009),stripe(i+1,d*.009),stripe(i+1,d*.036),white);
  }
  for(const d of both){
    head.ball([d*.102,.352,-.199],[.044,.014,.027],dark,7,3);
    head.ball([d*.215,.345,-.024],[.017,.014,.079],dark,7,3);
    if(!far)head.ball([d*.199,.391,-.014],[.012,.012,.046],0x964212,7,3);
  }
  for(let j=0;j<16;j++){
    const edge=i=>[sin(i*PI/8)*.51,0,cos(i*PI/8)*.91];
    const middle=i=>Mesh.mul(edge(i),.48);
    shadow.tri(middle(j),middle(j+1),[0,0,0],0x302b4c);
    shadow.quad(middle(j),middle(j+1),edge(j+1),edge(j),0x302b4c);
  }
  const parts={swing,bar,upper,lower,glove,thigh,shin,shoe,body,wheel,bicycle,head,shadow};
  for(const name of Object.keys(parts))parts[name]=parts[name].finish();
  const hub=parts.wheel;
  parts.wheel=new Float32Array(hub.length+rubber.length);
  parts.wheel.set(hub);parts.wheel.set(rubber,hub.length);
  return parts;
}
