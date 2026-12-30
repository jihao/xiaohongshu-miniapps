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
  const skin=0xffb077,hair=0x211e30,teal=0x03d6c4,deep=0x006582,denim=0x283b77;
  const both=[-1,1];
  // Each ring has its seam opposite the artwork. Clamp at the edges so a
  // profile never wraps a second eye or zipper around the back.
  const unit=x=>Math.min(1,Math.max(0,x));
  function wrap(mesh,id,steps,rows,point){
    let prev;
    for(const [y,r] of rows){
      const ring=[];
      for(let i=0;i<=steps;i++){
        const a=PI*(2*i/steps-1);
        const [p,u,v,k]=point(y,r,a,sin(a)*r,cos(a)*r);
        ring.push([p,unit(u),unit(v),k]);
        if(prev && i)mesh.patch(id,prev[i-1],prev[i],ring[i],ring[i-1]);
      }
      prev=ring;
    }
  }
  body.ball([0,1,-.15],[.196,.118,.158],denim,8,4);
  const coat=[[.99,.68],[1.047,1],[1.14,.98],[1.31,1.02],[1.4,1.08],[1.46,.79],[1.485,.4]];
  wrap(body,3,far?10:16,coat,(y,r,a,x,z)=>[
    [.22*x,y,-.12+.171*z],.5-a/2.83,(1.47-y)/.463,.83+.15*z-.08*x
  ]);
  body.rod([0,1.435,-.086],[0,1.595,-.076],.082,skin,10);
  body.ball([0,1.453,-.172],[.207,.072,.181],deep,10,4);
  const pack=[[1.052,.06],[1.077,.8],[1.13,.99],[1.29,1],[1.365,.94],[1.41,.72],[1.426,.05]];
  wrap(body,4,far?10:16,pack,(y,r,a,x,z)=>[
    [.19*x,y,-.294-.128*z],.5+a/2.65,(1.426-y)/.374,.82+.18*z-.09*x
  ]);
  // Unit-length sleeves and trouser legs stretch between the animated joints.
  const sleeve=(m,r,rows,n)=>m.lathe([0,0,0],[r,1,r],rows,n,far?8:9);
  sleeve(upper,.103,[[-.19,0],[-.09,.78],[.09,1],[.31,.97],[.44,.98,white],[.53,.98,orange],
    [.79,.9],[.91,.92],[1,.89],[1.15,.57],[1.2,0]],teal);
  sleeve(lower,.092,[[-.18,0],[-.105,.74],[.04,1],[.33,1],[.74,.74],[.79,.86],[.96,.76,deep],[1,0]],teal);
  glove.lathe([0,0,0],[.091,1,.097],[[-.071,0],[-.058,.63],[-.023,.98],[.025,1],
    [.059,.76],[.077,0,0xffb326]],0xff7610,10);
  glove.ball([0,-.014,.06],[.06,.038,.051],0xd44810,7,3);
  if(!far)for(const x of [-.041,0,.041])glove.rod([x,.039,.067],[x,.001,.094],.005,0xbc4211,3);
  sleeve(thigh,.11,[[-.16,0],[-.02,1],[.38,.98],[.84,.85],[1,.84],[1.14,.6],[1.2,0]],denim);
  sleeve(shin,.094,[[-.15,0],[-.02,.94],[.22,1,0x172846],[.44,.92],[.79,.7],
    [.86,.75,0x405b7e],[.91,.65,white],[1,.64,orange]],denim);
  shoe.lathe([0,0,.043],[.095,1,.165],[[-.087,0],[-.083,.89],[-.066,1],[-.037,1,white],
    [-.012,.99,0xfdf1d2],[.031,.86,orange],[.053,.59,0xff8210],[.061,0,orange]],dark,far?9:10);
  shoe.ball([0,.014,-.018],[.078,.075,.083],0xff7022,8,4);
  if(!far)for(let j=0;j<3;j++)shoe.box([0,.048-j*.007,.035+j*.032],.096,.014,.013,white);
  shoe.box([0,.016,-.103],.05,.063,.02,yellow);

  const cheeks=far?[[-.024,0],[.027,.73],[.13,1],[.22,1.01],[.335,.88]]:
    [[-.024,0],[-.005,.5],[.027,.75],[.071,.919],[.121,1],[.186,1.016],[.25,.99],[.294,.95],[.335,.88]];
  wrap(head,1,far?12:20,cheeks,(y,r,a,x,z)=>{
    const nose=.011*Math.max(0,1-Math.abs(.121-y)*21-Math.abs(a)*3);
    const light=.82+.19*z-.055*x-.18*unit((.08-y)*10)-.13*unit((y-.244)*17);
    const width=1.96-.31*unit((.13-y)*19);
    return [[.202*x,y,.036+.187*z+nose],.5-a/width,(.276-y)/.281,light];
  });
  head.ball([0,.201,-.06],[.215,.21,.177],hair,12,5);
  for(const d of both){
    const at=(x,y,z)=>[d*x,y,z];
    head.ball(at(.203,.15,.018),[.041,.058,.041],skin,7,4);
    head.ball(at(.187,.237,.099),[.034,.082,.052],hair,7,4);
    head.rod(at(.195,.31,.102),at(.177,.091,.118),.015,dark,5);
    const buckle=at(.177,.091,.118),jaw=at(.139,.038,.109);
    head.rod(buckle,jaw,.013,dark,4);
    head.rod(jaw,at(.049,-.021,.086),.013,dark,4);
    head.rod(at(.196,.26,-.115),at(.177,.091,.118),.013,dark,4);
    if(!far){
      head.ball(at(.218,.15,.044),[.017,.031,.017],0xec704a,6,3);
      head.ball(at(.179,.091,.119),[.02,.021,.021],orange,6,3);
    }
  }
  // A curved, tapering lock under the rim, with one streak of reflected sky.
  if(!far){
    const fringe=(x,y,z,dx,dy)=>{
      let last;
      for(let j=0;j<=5;j++){
        const t=j/5,r=.044*(1-t*t);
        const ring=[];
        for(let i=0;i<6;i++){
          const a=PI*i/3;
          ring.push([x+dx*t-r*.29*cos(a),y+dy*t-.028*sin(PI*t)+r*cos(a),z-.045*t*t+r*sin(a)]);
        }
        if(last)for(let i=0;i<6;i++){
          const k=(i+1)%6;
          head.quad(last[i],last[k],ring[k],ring[i],i===1?0x444865:hair);
        }
        last=ring;
      }
    };
    head.ball([0,.321,.16],[.165,.041,.051],hair,12,4);
    fringe(-.079,.35,.195,.215,-.058);
    fringe(.06,.316,.178,.214,-.058);
    fringe(.15,.267,.134,.109,-.049);
  }
  head.lathe([0,0,.006],[.248,1,.257],[[.303,0],[.303,.95],[.316,1],[.325,1]],dark,20);
  const shell=far?[[.32,1],[.382,.99],[.451,.78],[.485,.43],[.496,0]]:
    [[.32,1],[.343,1.016],[.375,.995],[.408,.934],[.441,.811],[.469,.637],[.487,.426],[.496,0]];
  // Project the racing stripes from above so they meet across the crown.
  wrap(head,2,far?14:20,shell,(y,r,a,x,z)=>[
    [.25*x,y,.006+.26*z],.5-.49*x,(.496-y)/.176,.95-.09*x+.045*z
  ]);
  head.lathe([0,.322,.191],[.202,1,.129],[[-.015,0],[-.009,.99],[.003,1,orange],[.015,.93,yellow],[.019,0,yellow]],orange,16,0,.26);
  for(const d of both){
    head.ball([d*.117,.371,-.217],[.047,.014,.025],dark,7,3);
    head.ball([d*.241,.371,-.024],[.017,.015,.08],dark,7,3);
    if(!far)head.ball([d*.225,.41,-.014],[.012,.012,.046],0x964212,7,3);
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
