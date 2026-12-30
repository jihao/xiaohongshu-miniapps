'use strict';
// The five-biome finale occupies -960..240. Each campaign route owns a separate station interval.
const Island = (function () {
  const { sin, cos } = Math;
  const { limit } = Downhill;
  const length=240, start=-960, lip=145, bank=173, fork=131, minKmh=56;
  const distance=4*length,stride=1280,base=480;
  const bay=-3600,snow=-2400;
  const ridge=s=>s<start-120;
  const ridgeBase=s=>s<snow-120?bay:snow;
  const leg=s=>limit(Math.floor((s-ridgeBase(s))/length),0,3);
  // Each turn is [centre, length, heading change] and each pad is a racing-line knot.
  const trails=[
    {name:'晴空公路',grade:.19,
      turns:[[37,37,.36],[97,46,-.68],[141,35,.43],[208,40,-.52]],
      ramps:[{at:58,run:5,rise:1.12},{at:164,run:6,rise:1.54}],
      pads:[[53,0],[114,-1.1],[158,1.12],[218,-.9]],
      line:[[0,0],[33,.82],[72,0],[96,-.95],[137,.9],[183,0],[240,0]]},
    {name:'下班停车场',grade:.12,
      turns:[[33,24,-.67],[61,25,.92],[93,23,-.84],[127,26,.98],[194,24,-.96],[222,21,.65]],
      ramps:[{at:151,run:5,rise:1.35}],
      pads:[[19,1],[75,-.85],[146,1.12],[207,.92]],
      line:[[0,0],[33,-1.1],[61,1.15],[93,-1.1],[127,1.1],[166,0],[194,-1.1],[222,.94],[240,0]]},
    {name:'泥潭山路',grade:.245,
      turns:[[58,26,.76],[87,24,-.95],[122,27,1.03],[191,24,-.97],[220,25,.79]],
      ramps:[{at:31,run:5,rise:1.21},{at:149,run:6,rise:1.7}],
      pads:[[26,1.4],[70,-1.34],[143,1.42],[206,1.22]],
      line:[[0,0],[13,1.54],[58,.8],[79,-1.58],[94,-1.32],[110,1.59],[122,1.12],[165,0],[190,-1.45],[220,1.54],[240,0]]},
    {name:'樱花堤岸',grade:.165,
      turns:[[25,32,-.52],[75,38,.79],[116,32,-.66],[160,34,.64],[214,31,-.77]],
      ramps:[{at:43,run:5,rise:1.08},{at:136,run:5,rise:1.32}],
      pads:[[38,-1.08],[98,1.13],[131,-1.02],[204,.88]],
      line:[[0,0],[25,-.94],[64,0],[79,1],[116,-1.15],[169,0],[217,-1.14],[240,0]]},
    {name:'赤岩峡谷',grade:.25,
      turns:[[42,31,.79],[72,23,-.86],[112,26,.71],[142,23,-.84],[202,29,.95],[228,19,-.52]],
      ramps:[{at:22,run:4,rise:.89},{at:97,run:5,rise:1.04},{at:165,run:6,rise:1.46}],
      pads:[[18,.99],[89,-1.22],[159,-1.14],[233,-.84]],
      line:[[0,0],[40,.93],[72,-1.15],[111,1.02],[142,-1.29],[186,0],[205,.99],[240,0]]},
    {name:'货运码头',grade:.155,
      turns:[[29,22,.78],[54,24,-.89],[86,27,.9],[130,24,-.91],[158,21,.71],[219,25,-.88]],
      ramps:[{at:72,run:5,rise:1.14},{at:174,run:6,rise:1.33}],
      pads:[[19,1.24],[67,-1.16],[118,-1.22],[168,1.33]],
      line:[[0,0],[29,1.37],[54,-1.36],[93,.92],[130,-1.32],[158,1.18],[202,.44],[219,-1.27],[240,0]]},
    {name:'霓虹天桥',grade:.213,
      turns:[[31,22,-.93],[61,22,1.03],[111,24,-1.08],[134,21,.87],[183,24,-.92],[212,25,1.04]],
      ramps:[{at:80,run:6,rise:1.37},{at:153,run:5,rise:1.32}],
      pads:[[20,-1.18],[74,1.37],[148,1.28],[222,1.35]],
      line:[[0,0],[31,-1.3],[61,1.41],[94,0],[111,-1.37],[134,1.31],[183,-1.07],[212,1.23],[240,0]]},
    {name:'极光冰原',grade:.228,
      turns:[[28,27,.81],[64,29,-.94],[93,26,.92],[129,28,-.96],[157,26,.89],[211,25,-.91]],
      ramps:[{at:40,run:5,rise:1.15},{at:106,run:5,rise:1.12},{at:175,run:6,rise:1.27}],
      pads:[[35,1.17],[101,1.26],[169,1.1],[227,-.88]],
      line:[[0,0],[27,1.2],[64,-1.23],[93,1.32],[129,-1.43],[157,1.32],[195,.12],[211,-1.17],[240,0]]}
  ];
  // The opening mileposts are preserved. Each subsequent sector defines a
  // bend rhythm, handedness, pitch variation and its own takeoff stations.
  const rhythms=[
    [[32,39],[86,44],[145,38],[211,42]],
    [[25,28],[60,25],[109,34],[150,27],[194,29],[224,24]],
    [[39,38],[84,32],[118,26],[165,39],[213,33]],
    [[25,28],[71,39],[128,37],[176,27],[206,21],[227,19]],
    [[31,29],[69,28],[96,22],[133,29],[168,27],[211,34]]
  ];
  // Signed rhythm (one-based), heading change in radians, height ripple, jump positions.
  const extensions=[
    [[-3,.47,1,73,165],[1,.62,2,46,151],[-2,.49,1.4,65,160]],
    [[2,.76,1,84,168],[-5,.83,1.5,123],[4,.77,1,47,149]],
    [[-4,.76,2.2,35,146],[3,.81,2.8,42,158],[-5,.77,2,29,145]],
    [[3,.65,1.5,32,135],[-1,.72,2,79,162],[2,.67,2.3,50,155]],
    [[-2,.79,2.5,39,139],[4,.74,3,22,92,167],[-3,.86,2.8,52,150]],
    [[-5,.81,1.4,49,155],[2,.84,1,81,161],[3,.88,1.8,44,146]],
    [[4,.94,2.4,38,135],[-2,.97,2,76,160],[5,.93,2.5,57,148]],
    [[-3,.74,2.5,34,129],[5,.78,2,58,158],[-4,.72,2.7,20,92,165]]
  ];
  trails.forEach((t,index)=>{
    t.base=base+index*stride;
    t.waves=[0];
    extensions[index].forEach(([pattern,angle,wave,...jumps],j)=>{
      const offset=(j+1)*length,sign=Math.sign(pattern);
      const turns=rhythms[Math.abs(pattern)-1];
      t.waves.push(wave);
      // Alternate the apex side and balance the total turn to avoid doubling back.
      const weights=turns.map((_,n)=>(n%2?-1:1)*(.9+.09*sin(index+j+n)));
      const mean=weights.reduce((a,b)=>a+b,0)/weights.length;
      turns.forEach(([u,w],n)=>{
        const d=sign*(weights[n]-mean);
        t.turns.push([offset+u,w,d*angle]);
        t.line.push([offset+u,d*1.27]);
      });
      for(const [n,at] of jumps.entries()){
        const run=jumps.length===3?5:6;
        const rise=jumps.length===3?1+.08*n:1.17+.09*((n+index+j)%4);
        t.ramps.push({at:offset+at,run,rise});
      }
      const pads=jumps.map(at=>at-6);
      for(const u of [216,20,100,132,66]) {
        if(pads.length===4)break;
        if(pads.every(p=>Math.abs(p-u)>28))pads.push(u);
      }
      pads.sort((a,b)=>a-b).forEach((u,n)=>{
        t.pads.push([offset+u,(n%2?-1:1)*sign*(1.1+.08*j)]);
      });
      t.line.push([offset+length,0]);
    });
  });
  const stages=['雪峰','枫林','紫藤谷','松岭','海风湾'].concat(trails.map(t=>t.name));
  const stage=s=>ridge(s)?(ridgeBase(s)===bay?4:0):
    s<400?limit(Math.floor((s-start)/length),0,4):5+Math.floor((s-base+80)/stride);
  const local=s=>ridge(s)?s-ridgeBase(s)-leg(s)*length:s<400?s-start-stage(s)*length:s-trails[stage(s)-5].base;
  const smooth=t=>{ t=limit(t,0,1); return t*t*(3-2*t); };
  // Both rendering and contact use exactly the same piecewise-linear pool edges.
  const pools=[[5,15,-.82,1.56],[52,63,.61,1.91],[106,116,1.1,1.4],[192,204,.33,2.02]];
  const docks=[[6,17,-.93,1.67],[39,52,1.15,1.29],[111,126,.95,1.51],[151,164,-1.14,1.44],[213,229,.9,1.76]]
    .map(([a,b,x,w])=>[trails[5].base+a,trails[5].base+b,x,w]);
  const icy=u=>{
    u=(u+[0,14,36,7][limit(Math.floor(u/length),0,3)])%length;
    return (u>=18 && u<32) || (u>=73 && u<98) || (u>=137 && u<155) || (u>=198 && u<226);
  };
  const mud=[[5,23,-.84,1.94],[62,85,.83,2.12],[99,119,-.88,2.17],[130,140,-1.3,1.61],
    [178,196,.98,1.91],[210,232,-.8,2.1]].map(([a,b,x,w])=>[trails[2].base+a,trails[2].base+b,x,w]);
  for(let j=1;j<4;j++) {
    for(const [zones,t] of [[docks,trails[5]],[mud,trails[2]]]){
      for(const [n,u] of [12,61,98,135,192,221].entries()){
        const at=t.base+j*length+u;
        const side=(n+j)%2?1:-1;
        zones.push([at-6,at+7+j,side*1.21,1.8+.13*(n%3)]);
        // The suggested line favours the dry shoulder when it isn't pointing at a boost.
        t.line.push([at-t.base,-side*1.5]);
      }
    }
  }
  const bayPools=[];
  for(let j=0;j<4;j++)for(const [a,b,x,w] of pools){
    const offset=bay+j*length;
    bayPools.push([offset+a,offset+b,j%2?-x:x,w]);
  }
  function shore(pool,s) {
    const f=(s-pool[0])/(pool[1]-pool[0]);
    const w=pool[3]*sin(Math.PI*f)**.54*(.9+.12*sin(s*2.1));
    const x=pool[2]+.28*sin(.73*s);
    return [x-w,x+w];
  }
  function inside(patches,s,x) {
    for(const p of patches)if(s>=p[0] && s<p[1]) {
      const j=Math.floor(s),f=s-j,a=shore(p,j),b=shore(p,j+1);
      return x>=a[0]+f*(b[0]-a[0]) && x<=a[1]+f*(b[1]-a[1]);
    }
    return false;
  }
  const wet=(s,x)=>inside(ridge(s)?bayPools:s>=400?docks:pools,s,x);
  // grip is maximum lateral acceleration, drag is additional resistance at 20 m/s.
  function material(name,grip,brake,turn,slide,drag,roll) {
    return {name,grip,brake,turn,slide,drag,roll};
  }
  const surfaces={
    road:material('柏油',24,1.12,1.12,1.16,0,1.08),
    deck:material('水泥',17.8,.96,.92,.9,0,1.04),
    dirt:material('砂石',19,1,1,1,0,1),
    snow:material('积雪',13.2,.70,.62,.72,.42,.85),
    wet:material('积水',14.4,.76,.73,.81,4.35,.81),
    earth:material('山土',16.4,.92,.9,.93,.46,.94),
    mud:material('泥潭',11.8,.63,.55,.69,8.4,.68),
    ice:material('冰面',11.7,.64,.54,.67,.13,.79),
    bridge:material('木桥',19,1,1,1,0,.96)
  };
  function contact(s,x) {
    const i=stage(s);
    if(i===8)return surfaces.dirt;
    if(i===9)return surfaces.earth;
    if(i===10)return wet(s,x)?surfaces.wet:surfaces.deck;
    if(i===11)return surfaces.road;
    if(i===12)return icy(local(s))?surfaces.ice:surfaces.snow;
    if(i===5)return surfaces.road;
    if(i===6)return surfaces.deck;
    if(i===7)return inside(mud,s,x)?surfaces.mud:surfaces.earth;
    if(local(s)>=lip && local(s)<bank)return surfaces.bridge;
    if(i===0)return surfaces.snow;
    if(i===4 && wet(s,x))return surfaces.wet;
    return surfaces.dirt;
  }
  const ridgeTurns={4:[1,-.82,.74,-.91],0:[-.85,.8,-.71,.87]};
  const tourTurns=[-.85,1.05,.74,-1,1];
  function yaw(s) {
    const i=stage(s),u=local(s);
    if(i>=5) {
      let angle=0;
      for(const turn of trails[i-5].turns)angle+=turn[2]*smooth(.5+(u-turn[0])/turn[1]);
      return angle;
    }
    const d=ridge(s)?ridgeTurns[i][leg(s)]:tourTurns[i];
    // Vary the approach and exit sweep while keeping the fork and bridge straight.
    const sweep=ridge(s)?[0,.36,-.46,.28][leg(s)]*(i===4?1:-1):0;
    return sweep*(smooth((u-26)/28)-smooth((u-55)/23))+d*(.24*smooth((u-2)/21) - .64*smooth((u-64)/20)
      + .83*smooth((u-85)/23) - .94*smooth((u-109)/23)
      + .51*smooth((u-130)/15) + .49*smooth((u-187)/26) - .49*smooth((u-216)/24));
  }
  const curvature=s=>(yaw(s+2)-yaw(s-2))*.25;
  const edgeLimit=3.32;
  // Build the road book once from the same turns that form the track.
  const bends=[];
  function addBend(apex){
    const k=curvature(apex),surface=contact(apex,lineX(apex,false));
    bends.push({apex,dir:Math.sign(k),speed:Math.sqrt(surface.grip/Math.abs(k)),surface});
  }
  function nextBend(s) {
    let lo=0,hi=bends.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(bends[mid].apex<s-5)lo=mid+1;
      else hi=mid;
    }
    return lo<bends.length && bends[lo].apex<=s+85?bends[lo]:null;
  }
  function corner(r) {
    if(r.air || r.fall || r.assist || (r.bridge && local(r.s)<bank))return null;
    const b=nextBend(r.s);
    return b && b.apex<r.finish && b.apex-r.s<=Math.max(24,1.55*r.v/b.surface.brake)?b:null;
  }
  // Same stopping distance for the road markings and the rider's prompt.
  // Base 10 m/s², scaled by the vehicle and the surface under the suggested line.
  function cue(s,v,vehicle=0) {
    const b=nextBend(s);
    if(!b || b.speed>=24 || v<=b.speed)return 0;
    const left=b.apex-s;
    const brake=Math.min(b.surface.brake,contact(s,lineX(s,false)).brake);
    const zone=Math.max(0,(v*v-b.speed*b.speed)/(20*brake*Fleet.list[vehicle].brake))+.33*v+3;
    if(left<=zone)return 2;
    return left<=zone+.56*v?1:0;
  }
  const path=[];
  let x=0,z=0;
  for(let s=0;s<=280;s++) {
    path[s]=[x,z];
    x+=sin(yaw(s+.5)); z+=cos(yaw(s+.5));
  }
  x=z=0;
  for(let s=-1;s>=start-16;s--) {
    x-=sin(yaw(s+.5)); z-=cos(yaw(s+.5));
    path[s]=[x,z];
  }
  for(const origin of [bay,snow]){
    // Anchor the final descent to the seaside skyline.
    const anchor=origin+distance-length;
    x=z=0;
    for(let s=anchor;s<=origin+distance+64;s++){
      path[s]=[x,z];
      x+=sin(yaw(s+.5));z+=cos(yaw(s+.5));
    }
    x=z=0;
    for(let s=anchor-1;s>=origin-32;s--){
      x-=sin(yaw(s+.5));z-=cos(yaw(s+.5));
      path[s]=[x,z];
    }
  }
  for(const trail of trails) {
    x=z=0;
    for(let s=trail.base-32;s<=trail.base+distance+64;s++) {
      path[s]=[x,z];
      x+=sin(yaw(s+.5)); z+=cos(yaw(s+.5));
    }
  }
  // Rise above the unmodified trail. Both the mesh and the launch tangent
  // use the same quadratic kicker. The run-out rejoins the common profile.
  const ramps=stages.slice(0,5).map((name,i)=>[
    {at:24,run:4,rise:[1.18,1.23,1.20,1.26,1.25][i]},
    {at:lip,run:10,rise:[1.35,1.45,1.6,1.5,1.7][i]}
  ]);
  const ridgeRamps=[ramps[4],ramps[2],ramps[0],ramps[3],ramps[0],ramps[1],ramps[3],ramps[4]];
  const pairAt=s=>ridge(s)?ridgeRamps[(stage(s)===4?0:4)+leg(s)]:ramps[stage(s)];
  function profile(u,pair) {
    const small=pair[0],big=pair[1];
    if(u<lip) {
      const bump=u<small.at?Math.pow(Math.max(0,1+(u-small.at)/small.run),2):1-smooth((u-small.at)/12);
      return 76 - 19*smooth((u+9)/55) - 10*smooth((u-45)/46)
        - 13*smooth((u-92)/47) + small.rise*bump
        + big.rise*Math.pow(Math.max(0,1+(u-lip)/big.run),2);
    }
    const drop=smooth((u-lip)/(bank-lip));
    return 34+big.rise-(10.7+big.rise)*drop
      - .19*Math.max(0,u-bank) - 5*smooth((u-188)/37);
  }
  const fall=profile(0,ramps[0])-profile(length,ramps[0]);
  function height(s) {
    const i=stage(s);
    if(i>=5){
      const trail=trails[i-5],u=s-trail.base;
      const j=limit(Math.floor(u/length),0,3);
      let y=88-u*trail.grade+trail.waves[j]*sin(Math.PI*u/length)**2;
      for(const ramp of trail.ramps) {
        const a=u-ramp.at;
        if(a>=-ramp.run && a<12)y+=ramp.rise*(a<0?Math.pow(1+a/ramp.run,2):1-smooth(a/12));
      }
      return y;
    }
    return (ridge(s)?3-leg(s):4-i)*fall+profile(local(s),pairAt(s));
  }
  function point(s,lateral,up) {
    const i=Math.floor(s), f=s-i, a=path[i], b=path[i+1], angle=yaw(s);
    return [a[0]+(b[0]-a[0])*f+cos(angle)*lateral,height(s)+up,
      a[1]+(b[1]-a[1])*f-sin(angle)*lateral];
  }
  const slope=s=>(height(s+.45)-height(s-.45))/.9;
  function canyonLine(at,side,boosts){
    const pads=[[20,1.45*side],[78,-1.25*side],[128,1.8*side],[228,-1.1*side]];
    for(const [u,x] of pads)boosts.push({s:at+u,x,width:u===128?.72:1});
    const right=Math.sign(curvature(at+96));
    return [[0,0],[17,pads[0][1]],pads[0],[37,0],[55,1.05*right],
      [74,pads[1][1]],pads[1],[96,1.15*right],[114,-1.05*right],
      [127,pads[2][1]*.88],pads[2],[143,-.56],[173,-.56],[185,-.88*right],
      [200,1.1*right],[226,pads[3][1]],pads[3],[240,0]];
  }
  const allItems=[],lines=[];
  for(let i=0;i<5;i++)lines.push(canyonLine(start+i*length,i%2?-1:1,allItems));
  const items=allItems.filter(item=>item.s>=0);
  const ridgeItems=[],ridgeLines=[];
  for(const origin of [bay,snow]){
    const boosts=[];
    for(let j=0;j<4;j++)ridgeLines.push(canyonLine(origin+j*length,j%2?-1:1,boosts));
    ridgeItems.push(boosts);
  }
  for(const t of trails) {
    t.items=t.pads.map(([u,x])=>({s:t.base+u,x,width:1}));
    const marks=t.line.filter(([u])=>!t.pads.some(([p])=>Math.abs(p-u)<5));
    lines.push(marks.concat(t.pads).sort((a,b)=>a[0]-b[0]));
  }
  for(const origin of [bay,snow])for(let k=0;k<4;k++)
    for(const mid of (k?[40,74,96.5,120.5,200,228]:[74,96.5,120.5,200,228]))addBend(origin+k*length+mid);
  for(let base=start;base<length;base+=length)
    for(const mid of [74,96.5,120.5,200,228])addBend(base+mid);
  for(const t of trails)for(const turn of t.turns)addBend(t.base+turn[0]);
  function bridgeLine(r) {
    if(stage(r.s)>=5)return false;
    const u=local(r.s);
    return r.assist || (r.bridge && u<bank+13) || (u>=fork && u<lip && r.x>=1.55);
  }
  function lineX(s,bridge) {
    const marks=ridge(s)?ridgeLines[(stage(s)===4?0:4)+leg(s)]:lines[stage(s)],u=local(s);
    let j=1;
    while(j<marks.length-1 && u>marks[j][0])j++;
    const a=marks[j-1],b=marks[j];
    const x=a[1]+(b[1]-a[1])*smooth((u-a[0])/(b[0]-a[0]));
    if(stage(s)>=5 || !bridge || u<fork || u>bank+13)return x;
    return x+(2.48-x)*smooth((u-fork)/12)*smooth((bank+13-u)/13);
  }
  const halfBase=.64*.82;
  function wheels(s) {
    const out=halfBase/Math.hypot(1,slope(s));
    const front=height(s+out), rear=height(s-out);
    return {front,rear,angle:Math.atan2(front-rear,2*out)};
  }
  function spring() {return {travel:0,velocity:0};}
  function absorb(shock,target,dt) {
    shock.velocity+=((target-shock.travel)*390-shock.velocity*24)*dt;
    shock.travel=limit(shock.travel+dt*shock.velocity,0,.14);
  }
  function suspension(r,dt) {
    const track=wheels(r.s);
    const load=r.air?0:.018+.042*r.charge;
    const curve=(track.front+track.rear)*.5-height(r.s);
    const bump=r.air?0:limit(curve*1.8,-.018,.055);
    // Longitudinal load transfers onto the fork under braking and onto
    // the rear axle under thrust. Body motion lags behind the suspension.
    const transfer=r.air?0:.042*r.brakePower-.015*r.throttle-(r.jet>0?.031:0);
    absorb(r.front,load+bump+transfer,dt);
    absorb(r.rear,load+bump*.7-transfer*.75,dt);
    const target=(r.front.travel+r.rear.travel)*.22;
    r.heaveV+=((target-r.heave)*156-r.heaveV*12)*dt;
    r.heave=limit(r.heave+dt*r.heaveV,-.064,.158);
    const sideLoad=r.air || r.fall?0:limit(.29*r.drift+.029*r.vx,-.34,.34);
    r.swayV+=((sideLoad-r.sway)*85-12*r.swayV)*dt;
    r.sway+=r.swayV*dt;
    return track.angle;
  }
  function pump(r) {
    if(!r.holding)return;
    r.holding=false;
    r.throttle=0;
    const plan=approach(r);
    if(plan && !r.assist && r.charge>.12) {
      const lead=(plan.edge-r.s)/r.v;
      const timing=1-smooth((lead-.16)/.33);
      r.push=r.charge*timing;
      r.pushEdge=plan.edge;
    }
    r.charge=0;
  }
  function cancel(r) {
    r.throttle=0;
    r.charge=0;
    r.holding=false;
    r.push=0;
  }
  function brake(r,on,pressure=1) {
    r.braking=!!(on && !r.flight && !r.fall);
    r.brakePower=r.braking?pressure:0;
    if(r.braking)cancel(r);
  }
  function wipeout(r) {
    cancel(r);
    brake(r,false);
    r.crashes++;
    r.exits++;
    r.fall={time:0,offRoad:true,edge:r.x,impact:Tricks.pose(0,0)};
    r.fall.impact.roll=Math.sign(r.x)*.5;
    r.v*=.23;
    r.driftTime=0;
    r.vx=r.turn=r.lean=r.skid=r.boost=r.drift=0;
    r.impact=r.kick=1;
    r.heaveV=1.6;
    r.dust=1.5;
    tell(r,'冲出赛道！入弯前下拉刹车');
    r.flash=Tricks.recovery;
  }
  function create(tour,vehicle=0,solo) {
    const trail=trails[solo-5];
    const s=trail?trail.base:solo===4?bay:solo===0?snow:tour?start:0;
    const finish=trail || ridge(s)?s+distance:length;
    const boosts=trail?trail.items:ridge(s)?ridgeItems[s===bay?0:1]:allItems;
    return Object.assign(Downhill.create(),Tricks.create(),Fleet.equip(vehicle),{s,start:s,finish,boosts,ground:contact(s,0),mudDistance:0,coating:0,y:height(s),pads:0,boost:0,
      front:spring(),rear:spring(),charge:0,holding:false,push:0,pushEdge:null,
      drift:0,drifts:0,driftTime:0,lastBend:null,skid:0,exits:0,grace:0,
      heave:0,heaveV:0,sway:0,swayV:0,dust:0,impact:0,perfects:0,pops:0,launchGrade:'',landing:null,
      bridge:false,bridges:0,assist:false,distance:0,longest:0,pitch:Math.atan(slope(s)),turn:0,launchS:0,
      next:s===0?allItems.length-items.length:0});
  }
  function tell(r,text) { r.flash=.85; r.message=text; }
  function trajectory(edge,speed,push=0) {
    const y=height(edge);
    const tangent=(y-height(edge-.001))/.001;
    const vy=speed*tangent+1.85*push;
    // Same semi-implicit vertical integration as step(). Horizontal speed
    // is track-relative, and remains constant until contact.
    for(let frames=1;frames<=600;frames++) {
      const t=frames/120;
      if(y+vy*t-4.9*t*(t+1/120)<=height(edge+speed*t)) {
        const angle=wheels(edge+speed*t).angle;
        const pitch=angle+limit((Math.atan2(vy-9.8*t,speed)-angle)*.16,-.15,.15);
        return {vy,duration:t,distance:t*speed,angle,pitch};
      }
    }
    throw Error('跳台落点超出范围');
  }
  function approach(r) {
    const i=stage(r.s),u=local(r.s);
    const ramp=i>=5?trails[i-5].ramps.find(a=>a.at>u && a.at-u<=46):u<24?pairAt(r.s)[0]:u>=100 && u<lip?pairAt(r.s)[1]:null;
    if(!ramp || r.flight || r.fall)return null;
    const pad=r.boosts[r.next];
    const edge=r.s-u+ramp.at;
    return {ramp,edge,pad:pad && pad.s<edge?pad:null};
  }
  function takeoff(r,ramp) {
    const edge=r.s-local(r.s)+ramp.at;
    const power=r.pushEdge!==null && Math.abs(r.pushEdge-edge)<1e-6?r.push:0;
    const path=trajectory(edge,r.v,power);
    r.launchGrade=power>=.9?'完美起跳':power>=.45?'漂亮起跳':power>0?'借力起跳':'';
    if(power>=.9)r.pops++;
    cancel(r);
    brake(r,false);
    r.drift=r.skid=0;
    r.s=r.launchS=edge;
    r.y=height(edge);
    r.vy=path.vy;
    r.air=.001;
    r.jumps++;
    Tricks.launch(r,path.duration);
    r.flight.touchPitch=path.pitch;
    r.flight.landingAngle=path.angle;
    r.flight.range=path.distance;
    r.flight.rise=ramp.rise;
    r.flash=0;
  }
  function step(r,steer,dt) {
    if(r.finished) return;
    r.t+=dt;
    const rig=Fleet.list[r.vehicle];
    Fleet.tick(r,dt);
    r.flash=Math.max(0,r.flash-dt);
    r.grace=Math.max(0,r.grace-dt);
    r.boost=Math.max(0,r.boost-dt);
    r.kick*=Math.exp(-9*dt);
    r.dust*=Math.exp(-5*dt);
    r.impact*=Math.exp(-10*dt);
    if(r.holding && !r.air && !r.fall)r.charge=Math.min(1,r.charge+dt*(.35+.65*r.throttle)/.55);
    const surface=suspension(r,dt);
    if(r.settle)Tricks.settle(r,dt);
    if(r.fall) {
      r.fall.time+=dt;
      r.v*=Math.exp(-3*dt);
      if(r.fall.offRoad) {
        // Stay clear of ramp and fork triggers during the return to the trail.
        r.x=r.fall.edge*(1-smooth((r.fall.time-.34)/.71));
      } else r.s+=r.v*dt;
      r.y=height(r.s);
      r.pitch=Math.atan(slope(r.s));
      if(r.fall.time>=Tricks.recovery) {
        r.fall=null;
        r.v=8;
      }
      return;
    }
    const curve=curvature(r.s);
    const section=local(r.s);
    const onBridge=(r.bridge || r.assist) && section<bank;
    const independent=stage(r.s)>=5;
    const deck=!independent && section>=fork && section<lip;
    const tire=r.air?surfaces.dirt:contact(r.s,r.x);
    r.ground=r.air?null:tire;

    const rough=Math.abs(r.x)>2.7 && !r.air && !onBridge && !deck;
    const grade=slope(r.s);
    steer=limit(steer,-1,1);
    const bend=!onBridge && !deck && !r.air && (independent || section>35) && Math.abs(curve)>.018;
    const sliding=bend && r.brakePower>.25*tire.slide && r.v>12*tire.slide && steer*Math.sign(curve)>.36*tire.slide;
    r.drift+=((sliding?Math.sign(curve):0)-r.drift)*dt*(sliding?10/tire.slide:10*tire.turn);
    if(Math.abs(r.drift)<.001)r.drift=0;
    r.driftTime=sliding?r.driftTime+dt:0;
    if(sliding && r.driftTime>.18) {
      // Count the actual bend, even when the sign already shows the next one.
      const b=bends.find(turn=>Math.abs(turn.apex-r.s)<13 && turn.dir===Math.sign(curve));
      if(b && r.lastBend!==b) {
        r.drifts++;
        r.lastBend=b;
      }
    }
    if(!r.air) {
      const drag=r.boost>0 ? .006*r.v*r.v : .013*r.v*r.v+Math.max(0,r.v-21)*.85;
      const tuck=r.throttle*(2.55+r.charge*limit(-grade*4,0,1)*1.45);
      const braking=r.braking?(sliding?7:13)*(.42+.58*r.brakePower):0;
      const acceleration=3.6-8*grade-drag*rig.drag+tuck-(rough?11:0)-braking*rig.brake*tire.brake-tire.drag*r.v*r.v/400+(r.jet>0?9:0);
      // Once past the bridge fork, keep enough speed to clear the gap.
      const minimum=deck && !onBridge?15:8;
      r.v=limit(r.v+acceleration*dt,minimum,onBridge?14:24);
    }
    // Lateral demand grows with v². Excess builds up into outward slip.
    // Countersteering into the bend under braking helps the rear tyre recover.
    const demand=curve*r.v*r.v;
    const excess=bend?Math.max(0,Math.abs(demand)-tire.grip):0;
    const slip=-Math.sign(curve)*excess*(sliding?.18:.84);
    r.skid+=(slip-r.skid)*dt*(sliding?13:6*tire.turn);
    const aim=onBridge ? (2.48-r.x)*6 :
      (sliding?4.4:5.9)*steer*rig.steer-.53*r.x-demand*(sliding?.105:.16)+r.skid;
    r.vx+=(aim-r.vx)*dt*(r.air?1.8:onBridge?10:rig.turn*tire.turn);
    const x=r.x+r.vx*dt;
    const outside=bend && !r.grace && x*curve<0 && (Math.abs(demand)>13 || Math.abs(r.skid)>1);
    if(outside && Math.abs(x)>edgeLimit) {
      r.x=Math.sign(x)*edgeLimit;
      wipeout(r);
      return;
    }
    r.x=outside?x:limit(x,-3.18,3.18);
    r.lean+=(limit(curve*r.v*.47+r.vx*.08+.25*r.drift,-.7,.7)-r.lean)*dt*8;
    if(!r.air && !onBridge) {
      const dust=Math.max(0,r.v-16)*.035+Math.abs(r.vx)*.13+(rough?.6:0)+Math.abs(r.drift)*1.1+(r.braking?.16:0);
      r.dust=Math.max(r.dust,limit(dust*r.v/19,0,1.3));
    }
    const prev=section;
    const advance=Math.min(r.finish-r.s,r.v*dt);
    if(tire===surfaces.mud)r.mudDistance+=advance;
    // Render-only deposits accumulate by rolling distance and fade on hard ground.
    if(!r.air && !r.flight && !r.fall){
      const target=tire===surfaces.wet?.88:tire===surfaces.snow?.75:tire===surfaces.ice?.28:
        tire===surfaces.earth?.61:tire===surfaces.dirt?.39:0;
      r.coating+=(target-r.coating)*Math.min(1,advance/(target>r.coating?5:24));
    }
    r.s+=advance;
    const u=local(r.s);
    while(r.boosts[r.next] && r.s>=r.boosts[r.next].s) {
      const item=r.boosts[r.next++];
      if(r.flight)continue;
      if(Math.abs(item.x-r.x)<item.width) {
        r.pads++; r.boost=1.1; r.v=Math.min(24,r.v+6.2);
        tell(r,'顺风加速！');
      }
    }
    r.peak=Math.max(r.peak,r.v);
    if(independent) {
      for(const ramp of trails[stage(r.s)-5].ramps)
        if(prev<ramp.at && u>=ramp.at)takeoff(r,ramp);
    } else if(r.s<r.finish) {
      if(prev>u) r.bridge=false;
      const pair=pairAt(r.s);
      if(prev<pair[0].at && u>=pair[0].at)takeoff(r,pair[0]);
      // Below the safe approach speed, steer onto the bridge before the fork.
      if(prev<fork && u>=fork && r.v*3.6<minKmh) {
        r.assist=true;
        tell(r,'速度不足 · 转入木桥');
      }
      if(prev<lip && u>=lip) {
        r.bridge=r.assist || r.x>=1.55;
        r.assist=false;
        if(r.bridge) {
          cancel(r); r.vx=0; r.bridges++;
          tell(r,'海风木桥');
        } else takeoff(r,pair[1]);
      }
    }
    if(r.flight && r.s>r.launchS) {
      r.flight.time+=dt;
      r.vy-=9.8*dt;
      r.y+=r.vy*dt;
      r.air=r.y-height(r.s);
      if(r.air<=0) {
        r.distance=Math.max(r.distance,r.s-r.launchS);
        r.longest=Math.max(r.longest,r.flight.time);
        const contact=wheels(r.s);
        const impact=limit((r.v*Math.tan(contact.angle)-r.vy)/20,.22,1);
        r.air=0; r.vy=0; r.grace=.3;
        const message=Tricks.land(r,contact.angle);
        const bias=limit(r.landing.pitch*3,-.8,.8);
        r.impact=limit(impact+r.landing.error*.4,.2,1);
        r.front.velocity+=r.impact*4.5*(1-bias);
        r.rear.velocity+=r.impact*4.5*(1+bias);
        r.heaveV+=r.impact*2.65;
        r.kick=r.impact;
        r.bounce=r.impact;
        r.dust=r.fall?1.5:r.impact;
        tell(r,message);
        if(r.fall)r.flash=Tricks.recovery;
      }
    }
    if(!r.air) r.y=height(r.s);
    if(r.flight) {
      const f=r.flight;
      const blend=smooth(1-(f.duration-f.time)/.36);
      r.pitch+=(Math.atan2(r.vy,r.v)*.73-r.pitch)*dt*11;
      r.pitch+=(f.touchPitch-r.pitch)*blend;
      r.lean*=1-blend;
    } else {
      r.pitch+=(surface-r.pitch)*dt*22;
    }
    r.turn+=((r.air?0:Math.atan2(r.vx,r.v))-r.turn)*dt*8;
    r.finished=r.s>=r.finish;
  }
  return {distance,bay,snow,ridge,ridgeBase,bayPools,ridgeItems,pairAt,icy,docks,contact,surfaces,trails,pools,mud,shore,wet,lineX,bridgeLine,cue,edgeLimit,corner,brake,wheels,pump,cancel,fork,minKmh,ramps,trajectory,approach,length,start,stage,local,stages,lip,bank,yaw,height,slope,point,items,allItems,create,step,smooth};
})();
