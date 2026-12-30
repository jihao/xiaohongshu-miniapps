'use strict';
// All translucent sprites, streaks, and wheel tracks share a single stream.
// Positions are in world space so opaque terrain and the rider occlude them.
const RideEffects=(()=>{
  const {sin,cos,min,max,abs,PI}=Math;
  const {point,height,stage,local,smooth}=Island;
  const {add,mul,sub,cross,norm}=Mesh;
  const soft=0,flake=1,spark=2,wind=3,fire=4,drop=5,leaf=6,track=7,clod=8;
  const capacity=340,stride=10,poolSize=144;
  const fract=x=>x-Math.floor(x);
  const hash=i=>fract(sin(i*173.61+63.91)*7247.46);
  const ice=0xe5faff,white=0xffffff;
  function create(wheelNormals=false) {
    const data=new Float32Array(capacity*6*stride);
    const particles=Array.from({length:poolSize},()=>({life:0}));
    const marks=Array.from({length:36},()=>({life:0}));
    const weather=Array.from({length:120},(_,i)=>[hash(i),hash(i+123),hash(i+297),hash(i+829)]);
    let cursor=0,markIndex=0,seed=17,lastTime=-1,lastMode='',lastS=0;
    let dustRate=0,spillRate=0,emberRate=0,lastImpact=0,lastAir=false,lastFall=false,lastTrack=null;
    let size=0,budget=capacity,view;
    function random(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    function clear() {
      for(const p of particles)p.life=0;
      for(const m of marks)m.life=0;
      cursor=markIndex=lastImpact=dustRate=spillRate=emberRate=0;
      lastTrack=null;
      lastAir=lastFall=false;
      seed=17;
    }
    function vertex(p,x,y,z,c,u,v,alpha,type) {
      data[size++]=p[0]+x;data[size++]=p[1]+y;data[size++]=p[2]+z;
      data[size++]=(c>>16)/255;data[size++]=((c>>8)&255)/255;data[size++]=(c&255)/255;
      data[size++]=u;data[size++]=v;data[size++]=alpha;data[size++]=type;
    }
    // A strip may have a different width at either end.
    function strip(a,b,x,y,z,k,c,opacity,type) {
      if(size>=budget || opacity<.005)return;
      vertex(a,-x,-y,-z,c,-1,0,opacity,type);
      vertex(a,x,y,z,c,1,0,opacity,type);
      vertex(b,k*x,k*y,k*z,c,1,1,opacity,type);
      vertex(a,-x,-y,-z,c,-1,0,opacity,type);
      vertex(b,k*x,k*y,k*z,c,1,1,opacity,type);
      vertex(b,-k*x,-k*y,-k*z,c,-1,1,opacity,type);
    }
    const a0=[0,0,0],b0=[0,0,0];
    function sprite(p,w,h,c,opacity,type,angle=0) {
      const u=view.right,v=view.up,s=sin(angle),q=cos(angle);
      for(let j=0;j<3;j++){
        const y=h*(q*v[j]-s*u[j]);
        a0[j]=p[j]-y;b0[j]=p[j]+y;
      }
      strip(a0,b0,w*(q*u[0]+s*v[0]),w*(q*u[1]+s*v[1]),w*(q*u[2]+s*v[2]),1,c,opacity,type);
    }
    function streak(a,b,width,k,c,opacity,type) {
      const side=mul(norm(cross(sub(b,a),view.forward)),width);
      strip(a,b,side[0],side[1],side[2],k,c,opacity,type);
    }
    // Simulation uses trail station, lateral offset and absolute altitude.
    // Inertia carries ejecta forward while drag and gravity pull them back.
    function emit(r,kind,side,power,wet,snow,muddy) {
      const p=particles[cursor++%poolSize],h=random(),j=random();
      const pour=kind===drop && r.vehicle===3 && !wet;
      const flame=kind===spark && (r.jet>0 || r.boost>0) && !r.fall;
      p.kind=kind;
      p.s=r.s-(flame?.75:pour?.1:.48)-.26*j;
      p.x=r.x+(pour?.46*side:flame?.34*side:r.vehicle?.31*side:0)-.22*r.drift;
      // The trailing contact point sits higher on steep descents.
      p.y=(pour || flame ? r.y : max(r.y,height(p.s)))+(pour?.85:flame?.55:.11)+.12*h;
      p.forward=r.v*(pour?.85:kind===drop?.55:kind===spark?.37:.21)-2.2*j;
      p.lateral=r.vx*.45+side*(.52+power*(1.2+3.55*h))-r.drift*3;
      p.vy=(.54+power*(1.4+random()*4))*(kind===soft?.47:1);
      if(flame)p.vy=(h-.37)*2.4;
      p.life=p.total=(.33+j*.33)*(kind===spark?.77:1);
      p.size=kind===soft?.17+.22*h:kind===drop?.026+.049*j:kind===spark?.014+.019*h:.026+.048*h;
      p.color=kind===spark?(j>.52?0xfff79e:0xff7b1c):
        kind===drop?(h>.5?0x33cbff:0xb4faff):
        snow?(j>.38?white:ice):kind===soft?(h>.5?0xffdfa5:0xffb866):(j>.45?0xbc6231:0xffda78);
      if(muddy && kind!==spark && kind!==drop){
        if(kind===soft){
          p.color=0x77401d;
          p.size*=.64;
        }else{
          // A narrow jet breaks into heavy clumps and fine, faster droplets.
          const spin=min(1,r.v/20),fine=h>.42;
          p.kind=clod;
          const wheels=Fleet.contacts[r.vehicle];
          const [x,z]=Fleet.contactPoint(r,wheels[Math.floor(random()*wheels.length)]);
          p.x=x;
          p.s=r.s+z-.06*j;
          p.y=height(p.s)+.105;
          p.lateral=r.vx*.4-r.drift*2+(Math.sign(x-r.x) || side)*(.5+(fine?4:2.45)*j*spin);
          p.forward=r.v*(.16+.36*j)-1.9;
          p.vy=(1.2+3.85*h)*(.39+spin*.77)*power;
          p.life=p.total=.35+.26*j;
          p.color=j>.76?0x9a592b:j>.34?0x63321a:0x391d12;
          p.size=(fine?.018:.043)+.034*j;
        }
      } else if((stage(r.s)===5 || stage(r.s)===6 || stage(r.s)===10 || stage(r.s)===11) && kind===soft)p.color=0xe6eff9;
      if(!muddy && !pour && !flame && kind!==spark && !r.fall){
        const wheels=Fleet.contacts[r.vehicle];
        const [x,z]=Fleet.contactPoint(r,wheels[Math.floor(j*wheels.length)]);
        p.x=x;p.s=r.s+z-.06*h;p.y=height(p.s)+.09;
        if(!wet && !snow && stage(r.s)===8 && kind===flake)p.color=0xffc2d9;
      }
      p.angle=h*2*PI;p.bounces=0;
    }
    function advance(dt,t) {
      const breeze=1.2*sin(t*1.7)+.74;
      for(const p of particles) {
        if(p.life<=0)continue;
        p.life-=dt;
        p.s+=p.forward*dt;
        p.forward*=Math.exp(-dt*(p.kind===soft?4:1.6));
        p.lateral+=(breeze-p.lateral)*dt*(p.kind===soft?2.8:.88);
        p.x+=p.lateral*dt;
        p.vy-=dt*(p.kind===soft?1.1:p.kind===spark?6:9.8);
        p.y+=p.vy*dt;
        const floor=height(p.s)+.04;
        if(p.y<floor && p.vy<0) {
          if(p.bounces || p.kind===drop)p.life=0;
          else {p.y=floor;p.vy*=-.31;p.lateral*=.72;p.bounces++;}
        }
      }
      for(const m of marks)if(m.life>0)m.life-=dt;
    }
    function renderParticles(low) {
      // Keep the newest particles if the renderer drops to reduced detail.
      const n=low?64:poolSize;
      for(let i=n;i>0;i--) {
        const p=particles[(cursor+poolSize-i)%poolSize];
        if(p.life<=0)continue;
        const a=p.life/p.total,f=1-a;
        const pos=point(p.s,p.x,p.y-height(p.s));
        const radius=p.size*(p.kind===soft?.51+2.65*f:.65+.35*a);
        if(p.kind===spark) {
          const past=point(p.s-.15,p.x-p.lateral*.047,p.y-height(p.s-.15)-p.vy*.041);
          streak(past,pos,radius,.25,p.color,a,spark);
        } else if(p.kind===clod) {
          sprite(pos,radius,radius*(1+.32*abs(p.vy)),p.color,min(1,2.6*a),clod,
            p.angle*.13-.44-.12*p.lateral*p.vy+f*3);
        } else if(p.kind===drop) {
          sprite(pos,radius,radius*(1.2+abs(p.vy)*.19),p.color,min(1,a*2),drop,-p.lateral*.078*p.vy);
        } else {
          sprite(pos,radius,radius*.91,p.color,p.kind===soft?.62*a:a,p.kind,p.angle+f*4);
        }
      }
    }
    function wheels(r,dt,low) {
      const surface=Island.contact(r.s,r.x),u=local(r.s);
      const snow=surface===Island.surfaces.snow || surface===Island.surfaces.ice,wet=surface===Island.surfaces.wet;
      const muddy=surface===Island.surfaces.mud,paved=stage(r.s)===5 || stage(r.s)===6 || stage(r.s)===10 || stage(r.s)===11;
      const grounded=!r.air && !(r.bridge && u<Island.bank);
      const landing=grounded && (lastAir || (r.impact>.18 && r.impact>lastImpact+.09));
      const crash=!!r.fall && !lastFall;
      const slip=abs(r.drift),power=min(1.25,.2+slip*.85+abs(r.vx)*.096+r.impact);
      const speed=min(1,r.v/20),quality=low?.56:1;
      if(landing || crash || (!lastAir && r.air)){
        const amount=crash?38:landing?19+31*r.impact:12;
        for(let i=0;i<amount*quality;i++) {
          const kind=crash && i%3===0?spark:wet || (r.vehicle===3 && r.water>.04 && i%2===0)?drop:i%3?flake:soft;
          emit(r,kind,i%2?1:-1,crash?1.2:.48+r.impact,wet,snow,muddy);
        }
      }
      if(grounded && !r.fall) {
        const rate=muddy?138:wet?185:paved?4+slip*86+(r.braking?18:0):snow?40+80*power:9+76*r.dust+42*slip;
        dustRate+=dt*quality*speed*rate;
        while(dustRate>=1) {
          const side=random()<.5?1:-1;
          const kind=muddy?(random()<.78?flake:soft):wet?drop:slip>.48 && random()<.23?spark:random()<(snow?.6:.32)?flake:soft;
          emit(r,kind,side,muddy?.78:wet?.96:power,wet,snow,muddy);
          dustRate--;
        }
      }
      if(r.vehicle===3 && r.water>.02 && (abs(r.wave)>.5 || r.fall)) {
        spillRate+=dt*quality*(r.fall?98:abs(r.wave)*78);
        while(spillRate>=1){
          emit(r,drop,r.fall?1:Math.sign(r.wave),.69+abs(r.wave)*.24,false,false);
          spillRate--;
        }
      }
      if(!r.fall && (r.jet || r.boost)){
        emberRate+=dt*quality*(r.jet?68:38);
        while(emberRate>=1){
          emit(r,spark,random()>.5?1:-1,.32,false,false);
          emberRate--;
        }
      }
      // Sprite skids are a fallback for renderers without a rolling normal map.
      if(wheelNormals || stage(r.s)===7 || !grounded || r.fall || wet || (slip<.18 && !r.braking && !snow))lastTrack=null;
      else {
        const s=r.s-.55,x=r.x-.32*r.drift;
        if(!lastTrack || s-lastTrack.s>.27) {
          const pointNow={s,x};
          if(lastTrack && s-lastTrack.s<2.8) {
            const m=marks[markIndex++%marks.length];
            m.life=.82;m.snow=snow;m.slip=slip;m.a=lastTrack;m.b=pointNow;
          }
          lastTrack=pointNow;
        }
      }
      lastAir=!!r.air;lastImpact=r.impact;lastFall=!!r.fall;
      for(const m of marks) {
        if(m.life<=0)continue;
        const width=.048+.054*m.slip;
        const angle=Island.yaw(m.a.s);
        for(let i=0;i<(r.vehicle?2:1);i++){
          const x=r.vehicle?(i?.275:-.275):0;
          strip(point(m.a.s,m.a.x+x,.044),point(m.b.s,m.b.x+x,.044),
            width*cos(angle),0,-width*sin(angle),1,m.snow?0x527996:0x422b2b,m.life*(.42+.45*m.slip),track);
        }
      }
    }
    function exhaust(r,rig,t) {
      const jet=r.vehicle===4 && (r.jet>0 || r.showcase);
      if((!jet && !r.boost) || r.fall)return;
      const thrust=r.showcase?.74:jet?.74+.26*smooth(r.jet/.31):.45+.55*smooth(r.boost/.56);
      for(const side of [-1,1]){
        const port=rig.at((jet?.489:r.vehicle?.32:.13)*side,jet?.639:r.vehicle?.47:.36,jet?-.84:-.65);
        const length=(jet?1.93:1.23)*thrust*(.91+.09*sin(t*35+side));
        const w=jet?.216:.137;
        sprite(port,w*2.75,w*2.75,0xff6715,.69,soft);
        for(let i=0;i<3;i++){
          const end=add(port,add(mul(rig.back,length*(1-i*.22)),
            add(mul(rig.x,.08*sin(t*24+side*2+i)),mul(rig.y,.055*cos(t*32+i)+.07))));
          streak(port,end,w*(1.19-.29*i),.085,[0xff4911,0xffb40b,0xffffcf][i],.94,fire);
        }
        sprite(port,w*.84,w*.84,0xfff2ad,.97,flake);
      }
    }
    function atmosphere(r,t,low) {
      const snow=stage(r.s)===0 || stage(r.s)===12;
      const leaves=!r.showcase && (stage(r.s)===1 || stage(r.s)===2 || stage(r.s)===8);
      const velocity=r.showcase?0:r.v;
      const travel=r.showcase?0:r.s;
      const speed=r.showcase?0:smooth((velocity-12)/12);
      const air=min(1,speed+((r.boost || r.jet) && !r.showcase ? .42 : 0));
      const {eye,forward,up,right,fx,fy}=view;
      function screen(x,y,z) {
        return add(eye,add(mul(forward,z),add(mul(right,x*z/fx),mul(up,y*z/fy))));
      }
      const n=snow?(low?66:120):leaves?(low?14:32):0;
      for(let i=0;i<n;i++){
        const [a,b,c,d]=weather[i];
        const depth=fract(a-(travel*.84+t*.73)/24);
        const z=1.7+depth*(snow?14:24);
        const x=((b-.5)*1.8+.084*sin(t*1.48+a*27)+.057*sin(t*.77))*(snow?7:12)/z;
        const y=(fract(c-t*(.056+.05*d))-.5)*(snow?15:29)/z;
        if(abs(x)>1.1 || abs(y)>1.1 || (r.showcase && abs(x)<.43 && abs(y)<.38 && z<6))continue;
        const pos=screen(x,y,z),opacity=.92*smooth(depth*8)*smooth((1-depth)*6);
        const radius=snow?.024+d*.044:.064+d*.072;
        const color=snow?white:stage(r.s)===1?(b>.5?0xff590c:0xffc52d):(b>.5?0xffc9ec:0xff86b5);
        sprite(pos,radius,radius*(snow?1+speed*.69:.58),color,opacity,snow?flake:leaf,snow?-.34:t*4+a*29);
      }
      if(air>.025)for(let i=0;i<(low?19:32);i++){
        const [a,b,c,d]=weather[i+36];
        const f=fract(a+travel*(.061+.055*d));
        const x=(i%2?1:-1)*(.61+b*.33),y=(c-.5)*1.54;
        const from=.69+f*.5,to=from+.12+air*(.22+.19*b);
        const side=r.turn*.18;
        streak(screen(x*from+side,y*from,1.3),screen(x*to+side,y*to,1.3),
          .0032+.004*d,.18,white,air*.85*sin(PI*f),wind);
      }
    }
    function update(r,t,cam,rig,low) {
      size=0;view=cam;budget=(low?172:capacity)*stride*6;
      const mode=r.showcase?'garage':r.preview?'preview':r.portrait?'poster':r.replaying?'replay':'run';
      const reset=lastMode!==mode || t<lastTime || abs(r.s-lastS)>6 || t-lastTime>.35;
      if(reset){
        clear();
        // A replay or poster can open in midair, long after takeoff.
        lastAir=!!r.air;
      }
      const dt=reset?0:min(.1,max(0,t-lastTime));
      lastMode=mode;lastTime=t;lastS=r.s;
      if(!r.preview) {
        advance(dt,t);
        if(!r.showcase)wheels(r,dt,low);
        renderParticles(low);
        exhaust(r,rig,t);
        atmosphere(r,t,low);
      }
      return size/stride;
    }
    return {data,update};
  }
  return {create,capacity,stride};
})();
