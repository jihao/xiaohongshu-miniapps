'use strict';
// Periodic road-space relief stays fixed through bends and chunk swaps.
const Forest=(()=>{
  const size=256;
  function relief(){
    const field=new Float32Array(size*size),pixels=new Uint8ClampedArray(size*size*4);
    const index=(x,y)=>(x&255)+((y&255)<<8);
    let seed=737;
    function random(){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296-.5;
    }
    // Add wraparound, smoothly interpolated octaves.
    for(const step of [64,32,16,8,4,2]){
      const count=size/step,grid=Float32Array.from({length:count*count},random);
      const sample=(x,y)=>grid[x%count+y%count*count];
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const i=x/step|0,j=y/step|0,u=Island.smooth(x/step-i),v=Island.smooth(y/step-j);
        const a=sample(i,j)*(1-u)+sample(i+1,j)*u,b=sample(i,j+1)*(1-u)+sample(i+1,j+1)*u;
        field[index(x,y)]+=(a+(b-a)*v)*.004*Math.sqrt(step);
      }
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=index(x,y);
      field[i]+=.0037*random();
      pixels[i*4+2]=186+field[i]*1200+random()*31; // roughness
      pixels[i*4+3]=128+field[i]*1460;             // height / cavities
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=index(x,y);
      const dx=16*(field[index(x-1,y)]-field[index(x+1,y)]);
      const dz=16*(field[index(x,y-1)]-field[index(x,y+1)]);
      const k=127/Math.sqrt(1+dx*dx+dz*dz);
      pixels[i*4]=128+dx*k; pixels[i*4+1]=128+dz*k;
    }
    return new Uint8Array(pixels.buffer);
  }
  // A 16 m rolling normal map, in the same coordinates as the road.
  // Each new row is cleared ahead of the foremost wheel. Old rows are
  // never reprojected when the driver steers, changes speed or takes off.
  function tracks(){
    const bytes=new Uint8Array(size*size*4);
    const widths=[.118,.058,.077,.096,.084];
    const stride=size*4;
    let previous=null,station=0,lastTime=-1,lastMode='',vehicle=-1;
    function stamp(row,x,width,slip){
      const centre=(x+4)*32-.5,w=32*width*(1+slip*.35);
      const left=Math.max(0,Math.floor(centre-1.5*w)),right=Math.min(255,Math.ceil(centre+1.5*w));
      for(let j=left;j<=right;j++){
        const d=(j-centre)/w,a=Math.abs(d),i=(row&255)*stride+j*4;
        const depth=1-Island.smooth((a-.23)/.78);
        const bank=1-Island.smooth(Math.abs(a-1.07)/.4);
        const slope=Math.sign(d)*(1-Island.smooth(Math.abs(a-.63)/.59));
        if(depth*255<bytes[i+2])continue;
        bytes[i]=Math.max(0,slope)*255;
        bytes[i+1]=Math.max(0,-slope)*255;
        bytes[i+2]=depth*255;
        bytes[i+3]=bank*255;
      }
    }
    function update(r,send){
      const s=r.s,mode=r.showcase?'garage':r.portrait?'poster':r.replaying?'replay':'ride';
      const reset=mode!==lastMode || vehicle!==r.vehicle || r.t<lastTime || s<station || s-station>4;
      const first=Math.floor(station*16),last=Math.floor(s*16);
      if(reset){
        bytes.fill(0);previous=null;
      }else if(last===first && r.t===lastTime)return;
      else for(let k=first+25;k<=last+24;k++){
        const offset=(k&255)*stride;
        bytes.fill(0,offset,offset+stride);
      }
      if(r.showcase || r.portrait || r.air || r.flight || r.fall)previous=null;
      else{
        const wheels=Fleet.contacts[r.vehicle].map(wheel=>{
          const [x,z]=Fleet.contactPoint(r,wheel);
          return [x,(s+z)*16-.5];
        });
        if(previous)for(let i=0;i<wheels.length;i++){
          const [x,y]=wheels[i],[x0,y0]=previous[i];
          for(let row=Math.ceil(y0);row<=y && y>y0;row++)
            stamp(row,x0+(x-x0)*(row-y0)/(y-y0),widths[r.vehicle],Math.abs(r.drift));
        }
        previous=wheels;
      }
      lastMode=mode;station=s;lastTime=r.t;vehicle=r.vehicle;
      if(reset)send(0,size,bytes);
      else{
        const row=(first-12)&255,n=last-first+37,part=Math.min(256-row,n);
        send(row,part,bytes.subarray(row*stride,(row+part)*stride));
        if(n>part)send(0,n-part,bytes.subarray(0,(n-part)*stride));
      }
    }
    return {update};
  }
  // Overlapping droplets in object space. The threshold drops with exposure.
  function splatter(){
    const mask=new Uint8Array(size*size*4);
    let seed=197;
    const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    for(let i=0;i<640;i++){
      const cx=rand()*size,cy=rand()*size,w=1.1+Math.pow(rand(),3)*8,h=w*(.53+rand()*.75);
      for(let y=Math.floor(cy-h);y<=cy+h;y++)for(let x=Math.floor(cx-w);x<=cx+w;x++){
        const k=4*((y&255)*size+(x&255));
        const a=((x-cx)/w)**2+((y-cy)/h)**2;
        mask[k]=Math.max(mask[k],Math.min(255,(1-a+rand()*.24)*280));
      }
    }
    return mask;
  }
  // Reflect each articulated part about the local road tangent. A single
  // interleaved batch avoids a second draw call per joint and wheel.
  function mirrorBatch(){
    const data=new Float32Array(3600*18);
    let size=0,n,base;
    function reset(r){
      base=Island.point(r.s,r.x,.033);
      const a=Island.yaw(r.s),g=Island.slope(r.s);
      n=Mesh.norm([-g*Math.sin(a),1,-g*Math.cos(a)]);
      size=0;
    }
    function append(src,m,p){
      for(let i=0;i<src.length;i+=6){
        const x=src[i],y=src[i+1],z=src[i+2];
        const X=p[0]+x*m[0]+y*m[3]+z*m[6],Y=p[1]+x*m[1]+y*m[4]+z*m[7],Z=p[2]+x*m[2]+y*m[5]+z*m[8];
        const twice=2*((X-base[0])*n[0]+(Y-base[1])*n[1]+(Z-base[2])*n[2]);
        data[size++]=X-twice*n[0]; data[size++]=Y-twice*n[1]; data[size++]=Z-twice*n[2];
        data[size++]=src[i+3]; data[size++]=src[i+4]; data[size++]=src[i+5];
      }
    }
    return {data,reset,append,get count(){return size/6;}};
  }
  const shader=`
    uniform sampler2D reliefMap;
    uniform sampler2D trackMap;
    uniform sampler2D specks;
    uniform float station;
    uniform sampler2D mirrorMap;
    uniform sampler2D scenery;
    uniform float painted;
    uniform vec3 anchor;
    uniform vec3 trail;
    uniform vec3 weather;
    uniform vec3 shaftA;
    uniform vec3 shaftB;
    varying mediump vec3 ray;
    // Film curve, cool skylight in shade and amber sun on exposed surfaces.
    vec3 grade(vec3 c){
      c=clamp(c,0.,1.);
      float l=dot(c,vec3(.23,.68,.09));
      c=mix(vec3(l),c,1.055);
      return mix(c,c*c*(3.-2.*c),.28)+mix(vec3(.0,.018,.033),vec3(.055,.016,-.023),l);
    }
    // Camera ray against a sloping column through a gap in the trees.
    // Clip the scattering interval at the first visible surface.
    float beam(vec3 centre,vec3 dir,float span){
      vec3 sun=normalize(vec3(.93,1.,.38));
      vec3 tangent=dir-sun*dot(dir,sun);
      float k=max(.08,dot(tangent,tangent));
      float t=dot(tangent,centre)/k;
      vec3 nearPoint=t*dir-centre;
      vec3 separation=nearPoint-sun*dot(nearPoint,sun);
      float d=dot(separation,separation);
      float extent=smoothstep(1.,7.,t)*(1.-smoothstep(25.,32.,t))
                  *smoothstep(-1.6,1.9,span-t)*smoothstep(-1.,2.,nearPoint.y);
      float slit=.65+.35*cos(dot(separation,vec3(5.,-6.,2.))+.39*sin(seconds*1.3));
      return extent*(.24*exp(-.22*d)+slit*exp(-1.32*d))*inversesqrt(k);
    }
    vec3 airLight(vec3 c){
      if(weather.z<.01)return c;
      vec3 dir=normalize(ray);
      float span=length(ray);
      float light=beam(shaftA,dir,span)+beam(shaftB,dir,span);
      vec3 glow=biome==0. || biome==12.?vec3(.16,.21,.27):vec3(.29,.232,.116);
      return c+glow*light*weather.z;
    }
    // A soft wheel-contact occlusion term and a wider chassis penumbra.
    float occlusion(){
      vec2 delta=ray.xz-anchor.xz;
      vec2 q=vec2(dot(delta,trail.xy),dot(delta,vec2(-trail.y,trail.x)));
      float axle=abs(q.y)-.51;
      float contact=exp(-q.x*q.x*18.-axle*axle*24.);
      float body=exp(-q.x*q.x*3.8-q.y*q.y*1.23);
      return 1.-(.54*body+.32*contact)*trail.z;
    }
    // Mesh.patch stores a cell index and smooth vertex lighting in blue.
    vec3 riderColour(){
      if(tint.b>=0.)return tint;
      float id=floor(-tint.b);
      vec2 uv=tint.xy;
      vec3 c;
      if(painted>.5){
        vec2 cell=vec2(mod(id-1.,2.),step(2.5,id));
        c=texture2D(scenery,(cell+.012+.976*uv)*.5).rgb;
      }else if(id<1.5){
        // Keep a readable face even if the image is still decoding.
        vec2 q=vec2(abs(uv.x-.5),uv.y);
        float eyes=length((q-vec2(.2,.39))*vec2(1.6,1.));
        float smile=length((q-vec2(0.,.64))*vec2(1.,.72));
        c=eyes<.12 || (smile<.19 && q.y>.64)?vec3(.15,.08,.12):vec3(1.,.66,.43);
      }else c=id<2.5?vec3(1.,.78,.06):id<3.5?vec3(.01,.8,.75):vec3(1.,.43,.05);
      return c*(2.*fract(-tint.b));
    }
    vec3 vehicleLight(){
      vec3 local=detail.xyz;
      vec3 v=normalize(-ray);
      #ifdef HAS_NORMALS
        vec3 n=normalize(cross(dFdy(ray),dFdx(ray)));
      #else
        vec3 n=normalize(local+vec3(0.,.32,0.));
      #endif
      vec3 sun=vec3(.63,.66,.41);
      float key=max(0.,dot(n,sun)),skyFill=.5+.5*n.y;
      float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
      float spec=pow(max(0.,dot(n,normalize(v+sun))),22.);
      vec3 albedo=riderColour();
      // Object coordinates keep the stains attached to spinning wheels.
      vec2 uv=local.xy+vec2(.57,-.81)*local.z;
      float dirt=texture2D(specks,uv*.83).r;
      float spots=texture2D(groundMap,.514+.46*fract(uv*1.06)).r;
      float coverage=weather.x*(1.-smoothstep(.42,1.38,ray.y-anchor.y));
      float stain=smoothstep(.89,.99,dirt+.79*coverage)*min(1.,coverage*3.5);
      vec3 deposit=biome==7.?vec3(.29,.145,.069):biome==0. || biome==12.?vec3(.83,.94,1.):
        biome==4. || biome==10.?vec3(.48,.78,.92):biome==9.?vec3(.63,.31,.15):vec3(.59,.43,.29);
      albedo=mix(albedo,deposit*(.7+spots),stain);
      vec3 env=mix(vec3(.68,.52,.43),vec3(.93,1.02,1.15),skyFill);
      vec3 lit=albedo*(env*.84+key*vec3(.72,.61,.42));
      if(biome==11.){
        lit=albedo*(.45+skyFill*.45)+mix(vec3(.04,.52,.71),vec3(.77,.06,.45),smoothstep(-.4,.4,n.x))*(.22+.64*rim);
      }else if(biome==12. || biome==0.)lit+=albedo*vec3(.09,.19,.29)*(1.-skyFill);
      else if(biome==9.)lit*=vec3(1.12,.94,.82);
      // Preserve painted gradients across joints and small facial polygons.
      if(layer>5.1){
        lit=mix(albedo,lit,biome==11.?.48:.16);
        spec*=.16;
        rim*=.23;
      }
      return grade(lit+vec3(.11,.155,.19)*rim+vec3(.29,.24,.16)*spec);
    }
    vec3 motion(vec2 uv){
      vec2 d=uv-vec2(.5,.56);
      float weight=smoothstep(.14,.57,length(d*vec2(.89,1.22)))*weather.y;
      vec3 c=texture2D(scenery,uv).rgb;
      for(int i=1;i<=4;i++)c+=texture2D(scenery,uv-d*(float(i)*.014*weight)).rgb;
      return c*.2;
    }
    uniform float reflected;
    vec4 imprint(vec2 p){
      float behind=mod(station-p.y+16.,32.)-16.;
      if(behind>-.73 && behind<13. && length(ray)<19. && abs(p.x)<3.95)
        return texture2D(trackMap,vec2(.5+p.x*.125,p.y/16.));
      return vec4(0.);
    }
    float canopy(vec2 p){
      float shadeWave=sin(p.y*.392699+seconds*.77);
      vec2 uv=vec2(fract((p.y+p.x*.57+.43*shadeWave+.19*sin(seconds*1.2))/8.)*.445,
                   clamp(.39-.10*p.x+.23*sin(p.y*.392699)+.019*shadeWave,0.,1.));
      float shade=texture2D(plants,uv*vec2(1.,.5),2.35).a*.54;
      shade+=.23*(texture2D(plants,(uv+.009)*vec2(1.,.5),2.).a+texture2D(plants,(uv-.009)*vec2(1.,.5),2.).a);
      return shade*loaded.y;
    }
    vec3 earth(vec4 m){
      vec2 p=m.xy;
      vec4 map=texture2D(reliefMap,vec2(.5,0.)+p*.125);
      vec4 rut=imprint(p);
      vec2 tilt=2.*map.rg-1.;
      tilt.x+=.72*(rut.g-rut.r);
      float pressure=rut.b;
      map.b*=1.-.39*pressure;
      vec3 normal=normalize(vec3(tilt,.9));
      float shade=canopy(p);
      vec3 light=mix(vec3(1.21,1.12,.97),vec3(.67,.755,.89),shade);
      float slopeLight=dot(normal,vec3(.87,.33,.36))-.36;
      float cavity=smoothstep(.07,.56,map.a);
      float ao=occlusion()*(1.-.44*pressure+.28*rut.a);
      vec3 dust=tile(p/4.,vec2(0.));
      vec3 broad=tile(p/8.+.18,vec2(0.));
      float grain=broad.r-.55;
      if(m.z>2.5){
        vec3 mud=tile(p/4.,vec2(1.));
        float basin=sin(1.374447*p.y+1.7*sin(3.1*p.x))+.64*sin(p.y*3.33794-1.9*p.x);
        float film=smoothstep(-.27,1.24,basin+2.1*(.32-mud.r)+3.2*grain+.9*(.5-map.a))
                   *(1.-smoothstep(.94,1.28,m.w));
        float rough=clamp(.54*map.b-.28*film,.065,.6);
        vec3 wet=mud*vec3(.88,.68,.57)*m.w*mix(light,vec3(1.),.33);
        wet*=ao*(.85+.15*cavity+slopeLight*.41);
        float shine=pow(max(0.,1.-abs(mud.r-.47)-.25*abs(normal.x)),4.+rough*27.);
        vec3 skyLight=mix(vec3(.31,.26,.22),vec3(.73,.85,.92),tint.r);
        float gloss=film*(.51-.21*shade)*(1.-rough);
        vec3 colour=mix(wet,skyLight,gloss)+.14*shine*(1.-rough);
        if(reflected>.5){
          vec2 wobble=vec2(normal.x,.45*normal.y)*(.008+.016*rough);
          vec3 image=texture2D(mirrorMap,gl_FragCoord.xy/size+wobble).rgb;
          float mask=smoothstep(.01,.075,max(image.r,max(image.g,image.b)));
          colour=mix(colour,image*vec3(.92,.84,.73),mask*(.53+.37*film)*(1.-rough));
        }
        return colour*(1.-.24*pressure+.14*rut.a);
      }
      float rough=clamp(.39+.67*map.b,.44,.98);
      float wrap=.77+.23*cavity+slopeLight*.71;
      vec3 path=mix(dust,broad,.28)*vec3(.99,.99,1.05)*wrap;
      path+=vec3(1.,.87,.64)*pow(normal.z,18.)*.15*(1.-rough);
      vec3 grass=tile(p/2.,vec2(1.,0.))*vec3(.97,1.13,1.1);
      float verge=smoothstep(2.38,2.98,abs(p.x)+1.15*grain+.56*(grass.g-.4));
      return mix(path,grass,verge)*light*m.w*ao;
    }
  `;
  return {shader,relief,size,mirrorBatch,tracks,splatter};
})();
