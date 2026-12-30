'use strict';
// Rigid chassis and independently animated cargo, seat or water surface.
function makeVehicle(id,far=false) {
  const base=Mesh.build(true,far),part=Mesh.build(true,far);
  const ink=0x1a304c,chrome=0xb6def4,red=0xff392b,gold=0xffbf26,white=0xfffdf2;
  const both=[-1,1];
  function caster(x,z) {
    base.rod([x,.16,z],[x,.36,z],.055,chrome);
    const d=x<0?-1:1;
    base.rod([x-d*.058,.13,z],[x+d*.058,.13,z],.13,ink,10,true);
    base.rod([x+d*.058,.13,z],[x+d*.064,.13,z],.091,chrome,9);
    if(!far)base.rod([x+d*.064,.13,z],[x+d*.073,.13,z],.062,ink,7);
    base.rod([x+d*.073,.13,z],[x+d*.083,.13,z],.037,gold,6);
    base.box([x-d*.061,.126,z],.017,.159,.062,chrome);
  }
  // Hand grips on the rolled rim and booster console share the rider's grip coordinates.
  if(id===3 || id===4)for(const d of both) {
    const x=d*(id===3?.515:.412);
    for(const z of [.055,.342]){
      base.rod([x,id===3?.96:.666,z],[x,1.083,z],.025,chrome,7);
      base.rod([x,1.083,z],[x,1.083,.2],.031,gold,7);
    }
    base.rod([x,1.083,.092],[x,1.083,.304],.04,ink,9);
  }
  if(id===1) {
    for(let j=0;j<5;j++) {
      const a=j*Math.PI*.4,x=.53*Math.sin(a),z=.53*Math.cos(a);
      caster(x,z);
      base.rod([0,.42,0],[x,.31,z],.057,ink);
    }
    base.rod([0,.31,0],[0,.61,0],.108,ink,10);
    base.rod([0,.60,0],[0,.84,0],.072,chrome,10);
    part.cushion([0,.75,-.08],.79,.13,.69,ink,.12);
    part.lathe([0,0,-.071],[.46,1,.4],[[.82,.72],[.847,.96],[.875,1],[.899,1,gold],[.941,.91],[.962,.63],[.965,0]],0xff7127,16);
    base.rod([0,.52,0],[0,.575,0],.12,0x32a5ee,12);
    part.rod([0,.755,0],[.39,.664,-.03],.024,chrome);
    part.box([.415,.624,-.03],.16,.075,.09,ink);
    part.cushion([0,.965,-.56],.43,.428,.041,0x365688,.074);
    for(let j=0;j<5;j++)part.box([0,.993+.077*j,-.58],.39,.022,.017,ink);
    part.cushion([0,.89,-.485],.74,.59,.15,ink,.074);
    part.cushion([0,.94,-.424],.687,.51,.18,0x3973d4,.089);
    for(const d of both) {
      part.rod([d*.398,.8,-.03],[d*.398,1.087,-.03],.042,chrome);
      part.cushion([d*.398,1.058,-.012],.124,.083,.51,ink,.061);
      part.box([d*.278,.95,-.55],.058,.45,.025,gold);
      part.rod([d*.13,1.1,-.598],[0,1.26,-.598],.027,white);
      part.rod([d*.298,.987,-.372],[d*.298,1.37,-.372],.045,0x248aea,8);
      part.rod([d*.315,.848,-.33],[d*.315,1.39,-.414],.023,chrome);
    }
  } else if(id===2) {
    // Tapered wire basket, red handle, child seat and a bag of groceries.
    for(const d of both) {
      for(const e of both)caster(d*.39,e*.56);
      base.box([d*.39,.27,0],.077,.065,1.32,chrome);
      base.rod([d*.39,.3,.58],[d*.46,1.09,-.65],.042,ink);
      base.rod([d*.39,.3,-.56],[d*.46,1.09,-.65],.042,red);
      for(let j=-3;j<=3;j+=far?2:1)
        base.rod([d*.39,.46,j*.18],[d*.46,1.066,j*.226],.018,chrome,4);
      for(let j=-2;j<=2;j+=far?2:1)
        base.rod([j*.174,.46,d*.54],[j*.2,1.066,d*.68],.018,chrome,4);
      for(let i=0;i<=3;i++) {
        const w=.39+.023*i,h=.46+.20*i,z=.54+.046*i,c=i===3?red:chrome;
        base.rod([d*w,h,-z],[d*w,h,z],i===3?.045:.021,c);
        base.rod([-w,h,d*z],[w,h,d*z],i===3?.045:.021,c);
      }
    }
    for(const d of both) {
      base.rod([d*.46,1.06,-.676],[d*.46,1.14,-.75],.035,chrome);
      base.rod([d*.46,1.09,-.667],[d*.46,1.09,.67],.014,0xffaf6b,5);
      base.box([d*.458,.785,.01],.033,.16,.38,red);
      for(let j=-1;j<=1;j++)base.box([d*.48,.816,.082*j],.016,.107,.047,white);
    }
    base.rod([-.34,1.14,-.75],[.34,1.14,-.75],.057,ink,12);
    base.box([0,.43,0],.82,.06,1.11,red);
    base.box([0,.87,-.27],.64,.07,.55,red);
    base.rod([-.53,1.14,-.75],[.53,1.14,-.75],.055,red,10,true);
    base.cushion([0,.67,.626],.54,.28,.07,red,.055);
    for(let j=-1;j<=1;j++)base.box([j*.12,.71,.663],.071,.2,.018,white);
    part.lathe([-.26,0,.45],[.136,1,.136],[[.52,0],[.535,.9],[.57,1],
      [.82,1],[.862,1,0x087ac4],[1.019,1,0x34caff],[1.064,1,white],
      [1.126,1],[1.176,.86,white],[1.212,.49,white],[1.222,.52,red],[1.29,.52,red],[1.297,0,red]],0x249bdb,10,0,.32);
    part.ball([-.282,.955,.581],[.061,.069,.021],gold,7,4);
    part.ball([.14,.99,.5],[.195,.174,.18],red,10,6,.34);
    part.ball([.14,1.15,.5],[.05,.095,.05],0x70c627,6,4);
    part.rod([.159,1.11,.49],[.133,1.235,.5],.012,0x813919);
    part.ball([.087,1.216,.50],[.076,.042,.043],0x57cd33,7,4);
    part.ball([.237,1.066,.611],[.037,.027,.022],0xffd2ab,6,3);
    part.ball([.315,.906,.319],[.126,.141,.129],0xff9612,8,5,.25);
    part.rod([.28,.63,-.4],[.555,1.46,-.31],.109,0xf5a535,10);
    part.ball([.555,1.46,-.31],[.111,.117,.111],gold,8,5);
    for(let j=0;j<3;j++) {
      const x=.45+j*.039, y=1.14+j*.118,z=-.242+j*.013;
      part.rod([x-.056,y+.037,z],[x+.058,y-.018,z],.018,0xffdc7a,6,true);
    }
  } else if(id===3) {
    for(const x of both)for(const z of both)caster(x*.36,z*.56);
    base.lathe([0,0,0],[.61,1,.99],[[.25,0],[.25,.62],[.31,.75],[.38,.82],
      [.88,1],[.904,1.044,white],[.94,1.069,white],[.984,1.054,white],
      [1.009,.998,white],[.989,.937,white],[.938,.926,white],[.5,.69,white],[.5,0,white]],0x00becb,20,0,.32);
    base.lathe([0,0,0],[.61,1,.99],[[.76,.973],[.782,.98],[.808,.992,0x43f0e3],[.838,1,0x007f99]],gold,20);
    if(!far)base.lathe([0,0,0],[.61,1,.99],[[.32,.749],[.359,.81]],0x00758f,20);
    base.rod([0,.96,-.94],[0,1.27,-.94],.056,gold,9);
    base.rod([0,1.26,-.94],[0,1.26,-.74],.056,gold,9);
    for(const d of both)base.ball([d*.146,1,-.91],[.071,.078,.064],d<0?red:0x008aff,9,5);
    part.ball([0,0,0],[.559,.081,.92],0x39dcff,16,5,.43);
    part.ball([.06,.11,.68],[.154,.103,.167],gold,10,6,.28);
    part.ball([.06,.23,.74],[.107,.11,.107],0xffdc22,10,6,.23);
    part.ball([.06,.214,.848],[.078,.028,.059],0xff6322,8,4);
    for(const d of both){
      part.ball([.06+d*.13,.117,.667],[.064,.059,.107],0xffdb27,7,4);
      base.rod([d*.146,.99,-.91],[d*.146,1.059,-.91],.042,chrome);
    }
    for(const d of both)part.ball([.06+d*.065,.25,.82],[.017,.018,.017],ink,6,4);
    for(let j=0;j<(far?5:8);j++) {
      part.ball([.41*Math.sin(j*2.4),.055,.57*Math.cos(j*2.4)],[.088,.085,.094],0xc6f5ff,7,4,.58);
      if(!far && j%2===0)part.ball([.41*Math.sin(j*2.4)-.033,.116,.57*Math.cos(j*2.4)+.03],[.046,.039,.046],0xf8ffff,6,4);
    }
  } else if(id===4) {
    for(const x of both)for(const z of both)caster(x*.25,z*.38);
    base.lathe([0,0,.05],[.443,1,.6],[[.22,0],[.22,.82],[.30,.83],[.45,.52],[.65,.9],[.82,1],[.86,1,chrome],[.86,0]],white,18);
    base.lathe([0,0,.05],[.443,1,.6],[[.86,.71],[.86,.96],[.885,1],[.928,.99],[.954,.92],[.95,.72],[.905,.67],[.86,.71]],0x24d7ce,18,0,.31);
    base.cushion([0,.52,-.548],.71,.726,.329,white,.124);
    base.cushion([0,1.225,-.548],.745,.088,.37,0xdaefff,.123);
    base.cushion([0,.94,-.718],.36,.178,.033,0x167fa3,.044);

    for(let j=-1;j<=1;j++)base.box([j*.082,.98,-.74],.052,.102,.015,j===1?gold:white);
    base.rod([-.24,1.302,-.55],[-.24,1.343,-.55],.098,ink,12);
    part.rod([-.24,1.30,-.55],[-.24,1.381,-.55],.076,red,10);
    for(const d of both) {
      const x=d*.489;
      base.rod([x,.639,.32],[x,.639,-.65],.154,red,10);
      base.ball([x,.639,.32],[.154,.154,.22],gold,10,6,.28);
      base.rod([x,.639,-.43],[x,.639,-.549],.165,white,10);
      base.rod([x,.639,-.65],[x,.639,-.81],.18,ink,10);
      base.rod([x,.639,-.81],[x,.639,-.84],.119,0xff6c17,10);
      base.rod([x,.639,.17],[x,.639,.239],.163,ink,12);
      if(!far)base.rod([x,.639,.179],[x,.639,.215],.167,chrome,12);
      base.rod([x,.639,-.739],[x,.639,-.776],.194,chrome,12);
      for(let j=0;j<3;j++) {
        base.box([x+d*.15,.592,-.26+j*.109],.026,.098,.048,0xffe875);
      }
      base.tri([x,.639,-.42],[x+d*.286,.639,-.648],[x,.639,-.652],gold);
    }
  }
  return {base:base.finish(),part:part.finish()};
}
