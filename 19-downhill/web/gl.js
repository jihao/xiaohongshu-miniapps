'use strict';
function makeIslandScene(canvas, status) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,stencil:false});
  if(!gl) return null;
  const {sin,cos}=Math;
  const {add,mul,cross,norm,sub,right,up,front}=Mesh;
  const origin=[0,0,0],neutral=Tricks.pose(0,0);
  const {point,yaw,height,slope}=Island;
  const vertex=`
    attribute vec3 pos;
    attribute vec3 colour;
    attribute vec4 stamp;
    uniform mat3 model;
    uniform float shadow;
    uniform vec3 offset;
    uniform vec3 eye;
    uniform mat3 view;
    uniform vec2 focal;
    uniform mediump float sky;
    uniform mediump float layer;
    varying mediump vec3 ray;
    varying mediump vec4 detail;
    varying mediump float opacity;
    varying mediump vec3 tint;
    varying mediump float mist;
    void main(){
      opacity=1.;
      detail=stamp;
      ray=vec3(0.,0.,1.);
      if(layer>4.5)detail=vec4(pos,shadow);
      if(layer>2.5 && layer<3.5 && colour.b<0.)
        detail=vec4(colour.xy,floor(-colour.b),2.*fract(-colour.b));
      if(layer>.5 && layer<1.5)detail=vec4(pos.xz*.24,step(.1,pos.y),0.);
      if(shadow>0.5)opacity=.55*(1.-smoothstep(.05,1.,length(pos.xz/vec2(.51,.91))));
      if(sky>0.5){
        gl_Position=vec4(pos.xy,1.,1.);
        tint=vec3(0.);
        mist=0.;
      }else{
        vec3 delta=model*pos+offset-eye;
        ray=delta;
        vec3 p=view*delta;
        gl_Position=vec4(p.xy*focal,p.z*1.00051-.32,p.z);
        tint=colour;
        if(layer>2.5 && layer<3.5 && detail.z==3.)tint.r=1.-clamp(abs(pos.y-eye.y)/length(p),0.,1.);
        mist=layer>2.5?smoothstep(12.,153.,p.z)*.94:smoothstep(26.,285.,p.z)*.77;
      }
    }`;
  const fragment=`
    precision mediump float;
    uniform mediump float layer;
    varying mediump vec4 detail;
    varying mediump float opacity;
    varying mediump vec3 tint;
    varying mediump float mist;
    uniform mediump float sky;
    uniform vec2 size;
    uniform float seconds;
    uniform float biome;
    uniform sampler2D groundMap;
    uniform sampler2D plants;
    uniform vec2 loaded;
    // Mirror the four quadrants independently. Inset keeps adjacent materials
    // out of the first mip levels. All coordinates are in local metres.
    vec3 tile(vec2 uv,vec2 cell){
      vec2 t=abs(fract(uv*.5)*2.-1.);
      return texture2D(groundMap,cell*.5+.012+.476*t).rgb;
    }
    ${Forest.shader}
    vec3 woodland(vec4 m){
      vec2 p=m.xy;
      float id=m.z;
      if(id>3.5){
        if(loaded.y<.5)discard;
        vec2 uv=id<4.5?vec2(.445*p.x+.004,p.y):
          vec2(.471+.525*p.x,.01+.475*p.y+step(5.5,id)*.505);
        vec4 leaf=texture2D(plants,uv*vec2(1.,.5));
        if(leaf.a<.47)discard;
        vec3 green=leaf.rgb*vec3(.89,1.02,.95)+vec3(.012,.035,.038);
        return green*m.w;
      }
      if(loaded.x<.5){
        if(id>2.5)return vec3(.32,.19,.12);
        if(id>1.5)return vec3(.47,.46,.41)*m.w;
        return mix(vec3(.68,.46,.29),vec3(.38,.51,.19),smoothstep(2.65,3.,abs(p.x)));
      }
      if(id>1.5 && id<2.5){
        vec3 crag=tile((p+.34*sin(p.yx*.785398))/8.,vec2(0.,1.));
        vec3 lichen=tile(p/4.,vec2(1.,0.));
        float moss=smoothstep(.48,.65,lichen.g+.29*crag.g);
        return mix(crag,lichen,.64*moss)*m.w*vec3(.98,1.02,1.04);
      }
      return earth(m);
    }
    vec4 effect(vec4 d,vec3 c) {
      vec2 uv=vec2(d.x,d.y*2.-1.);
      float a=d.z;
      float r=dot(uv,uv);
      float style=d.w;
      if(style<.5) {
        a*=pow(max(0.,1.-r),2.);
      }else if(style<1.5) {
        if(c.r>.85 && c.b>.91)c=mix(c,vec3(.46,.81,1.),.75*smoothstep(.35,.83,r));
        a*=1.-smoothstep(.62,1.,r);
      }else if(style<2.5) {
        a*=(1.-abs(d.x))*smoothstep(0.,.16,d.y)*(1.-smoothstep(.58,1.,d.y));
      }else if(style<3.5) {
        a*=(1.-smoothstep(.28,1.,abs(d.x)))*smoothstep(0.,.21,d.y)*(1.-smoothstep(.62,1.,d.y));
      }else if(style<4.5) {
        float wave=sin(d.y*13.-seconds*27.)*.17*d.y+sin(d.y*21.+seconds*14.)*.12;
        float core=1.-smoothstep(.06,.98,abs(d.x+wave));
        a*=core*(1.-smoothstep(.72,1.,d.y));
        c+=vec3(.22,.17,.035)*core;
      }else if(style<5.5) {
        float glint=1.-smoothstep(.015,.19,dot(uv-vec2(-.26,.34),uv-vec2(-.26,.34)));
        c=mix(c,vec3(.93,1.,1.),glint+.28*smoothstep(.44,.94,r));
        a*=.89*(1.-smoothstep(.74,1.,r));
      }else if(style<6.5) {
        a*=1.-smoothstep(.71,1.,abs(d.x)+abs(uv.y));
      }else if(style<7.5) {
        a*=1.-smoothstep(.51,1.,abs(d.x));
      }else{
        float lump=r+.11*sin(9.*uv.x+3.*uv.y)*cos(6.*uv.y);
        a*=1.-smoothstep(.65,.98,lump);
        c*=.94+.32*uv.y-.17*uv.x;
        c+=vec3(.5,.35,.19)*(1.-smoothstep(.0,.17,dot(uv+vec2(.27,-.38),uv+vec2(.27,-.38))));
      }
      return vec4(c,clamp(a,0.,1.));
    }
    vec3 surface(vec3 c,vec3 water) {
      vec2 p=water.xy;
      p+=vec2(.41*cos(p.y*.76+seconds*.35),.35*sin(p.x*.87+seconds*.25));
      float a=sin(p.x*1.23+seconds*.85)+.66*cos(p.y*2.1-seconds*.53);
      float b=sin(5.4*p.y+1.3*a+seconds*1.5);
      float ripple=cos(p.x*3.61+a+seconds*.67)+b+.19*sin(7.21*p.x-3.7*p.y+seconds);
      float glints=smoothstep(1.66,1.97,ripple);
      vec3 sea=mix(vec3(.036,.53,.77),vec3(.084,.86,.83),.5+.28*a+.075*b);
      vec3 pool=mix(vec3(.21,.60,.80),vec3(.62,.91,1.),.52+.35*b);
      if(c.r>.7)pool=vec3(.82,.96,1.);
      return mix(mix(sea,pool,water.z),vec3(.94,1.,1.),glints*.82);
    }
    ${routeShader}
    void main(){
      vec3 haze=biome==7.?vec3(.90,.93,.86):biome>11.5?vec3(.36,.84,.88):biome>10.5?vec3(.82,.33,.65):
        biome==9.?vec3(1.,.82,.56):vec3(.80,.947,1.);
      if(layer>5.5){
        gl_FragColor=vec4(motion(gl_FragCoord.xy/size),1.);
      }else if(sky>0.5){
        float h=gl_FragCoord.y/size.y;
        vec3 top=biome==7.?vec3(.29,.61,.79):biome>10.5?vec3(.065,.068,.265):biome==9.?vec3(.99,.38,.24):vec3(.18,.65,1.);
        vec3 colour=mix(haze,top,smoothstep(.48,.97,h));
        if(biome==7.){
          float x=gl_FragCoord.x/size.x;
          float ridge=.659+.041*sin(x*5.+.6)+.011*sin(19.*x)+.004*sin(41.*x);
          vec3 mountain=mix(haze,vec3(.58,.71,.72),smoothstep(.58,ridge,h));
          colour=mix(mountain,colour,smoothstep(ridge-.003,ridge,h));
          colour+=vec3(.22,.16,.08)*smoothstep(.51,1.,x)*smoothstep(.54,.98,h);
        }
        if(biome>11.5) {
          float x=gl_FragCoord.x/size.x;
          float wave=.74+.057*sin(x*6.+seconds*.59)+.032*sin(x*12.-seconds*.52);
          float ribbon=(1.-smoothstep(.0,.125,abs(h-wave)))*(.48+.16*cos(x*39.+seconds));
          colour+=ribbon*mix(vec3(.13,.95,.57),vec3(.61,.27,.83),x);
        }
        gl_FragColor=vec4(grade(colour),1.);
      }else if(layer>4.5){
        gl_FragColor=detail.w>.5?vec4(tint,opacity):vec4(vehicleLight(),1.);
      }else if(layer>3.5){
        gl_FragColor=vec4(max(riderColour(),vec3(.09)),1.);
      }else if(layer>2.5){
        vec3 shade=tint.b<0.?(detail.z>6.5?routeMaterial(detail):woodland(detail)):tint;
        gl_FragColor=vec4(grade(airLight(mix(shade,haze,mist))),1.);
      }else if(layer>1.5) {
        gl_FragColor=effect(detail,tint);
      }else{
        vec3 shade=tint;
        if(layer>.5)shade=surface(tint,detail.xyz);
        gl_FragColor=vec4(mix(shade,haze,mist),opacity);
      }
    }`;
  let program,loc,world,sky,failures=0,lost=false;
  let line,lookout,stream,effects,models,firstBlock,lastBlock;
  let calls=0,triangles=0,low=false,balanced=false,slow=0,late=0;
  const basis=new Float32Array(9);
  function upload(data) {
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    return {buffer,count:data.length/6};
  }
  // WebGL 1 guarantees eight fragment samplers. Stack the two 512 px
  // foliage atlases in one texture, allowing each to finish decoding alone.
  let maps=[];
  function prepareMaps(){
    maps=[];mirror=null;
    if(typeof document==='undefined')return;
    reliefMap=texture(2,'reliefMap');
    mirrorMap=texture(3,'mirrorMap',gl.RGB);
    scenery=texture(4,'scenery',gl.RGB);
    avatar=texture(4,'scenery');
    trackMap=texture(5,'trackMap');
    specks=texture(6,'specks');
    const leaves=texture(1,'plants');
    allocate(leaves,512,1024);
    maps=[
      [texture(0,'groundMap'),'trailGround'],
      [leaves,'trailPlants',0],
      [texture(7,'routeMap'),'routeGround'],
      [leaves,'routeTrees',512],
      [avatar,'riderPaint']
    ].map(([map,id,y])=>({map,img:document.getElementById(id),y,ready:false}));
  }
  function loadMaps(){
    for(const entry of maps){
      const {map,img,y}=entry;
      if(entry.ready || !img || !img.complete || !img.naturalWidth)continue;
      gl.activeTexture(gl.TEXTURE0+map.unit);
      gl.bindTexture(gl.TEXTURE_2D,map.handle);
      if(y===undefined)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      else gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      entry.ready=true;
      if(map===avatar){gl.uniform1f(loc.painted,1);continue;}
      gl.uniform2f(loc.loaded,+maps[0].ready,+maps[1].ready);
      gl.uniform2f(loc.routeLoaded,+maps[2].ready,+maps[3].ready);
    }
  }
  // Unit 4 holds the background only during blurTerrain. Rebind the atlas
  // for the mirrored pose and the foreground without a ninth sampler.
  function bindRider(){
    if(!avatar)return;
    gl.activeTexture(gl.TEXTURE0+avatar.unit);
    gl.bindTexture(gl.TEXTURE_2D,avatar.handle);
  }
  // Forest texture units 2..6. Both screen copies use the current canvas.
  // Neither requires readPixels, a second canvas or a second WebGL context.
  let reliefMap,mirrorMap,scenery,avatar,trackMap,specks,traces,mirror,collecting=false;
  const translation=new Float32Array(3);
  function texture(unit,name,format=gl.RGBA){
    const handle=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,handle);
    gl.uniform1i(gl.getUniformLocation(program,name),unit);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const map={unit,handle,format};
    allocate(map,1,1);
    return map;
  }
  function allocate(map,w,h,data=null){
    if(map.w===w && map.h===h)return;
    gl.activeTexture(gl.TEXTURE0+map.unit);
    gl.bindTexture(gl.TEXTURE_2D,map.handle);
    const {format}=map;
    gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,format,gl.UNSIGNED_BYTE,data);
    map.w=w;map.h=h;
  }
  function capture(map,w,h){
    allocate(map,w,h);
    gl.activeTexture(gl.TEXTURE0+map.unit);
    gl.bindTexture(gl.TEXTURE_2D,map.handle);
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
  }
  function materialPass(r,time,view,ready){
    if(reliefMap && reliefMap.w===1){
      traces=Forest.tracks();
      allocate(trackMap,Forest.size,Forest.size);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
      for(const [map,generate] of [[specks,Forest.splatter],[reliefMap,Forest.relief]]){
        allocate(map,Forest.size,Forest.size,generate());
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
    }
    gl.uniform1f(loc.station,r.s%32);
    if(traces){
      gl.activeTexture(gl.TEXTURE0+trackMap.unit);
      traces.update(r,(row,h,data)=>gl.texSubImage2D(gl.TEXTURE_2D,0,0,row,Forest.size,h,gl.RGBA,gl.UNSIGNED_BYTE,data));
    }
    const a=yaw(r.s)+r.turn*.54+r.drift*.46;
    const base=point(r.s,r.x,r.y-height(r.s));
    const blur=ready || balanced || !scenery || r.fall || Math.max(canvas.width,canvas.height)>2048?0:
      Math.min(1,.59*Island.smooth((r.v-17)/7)+.74*Math.max(r.boost||0,r.jet||0));
    gl.uniform3fv(loc.anchor,sub(base,view.eye));
    gl.uniform3f(loc.trail,cos(a),-sin(a),1-Island.smooth(r.air/1.2));
    const biome=Island.stage(r.s);
    const strength=[.5,.81,.76,.94,.29,.47,0,1,.81,.51,0,0,.3][biome];
    const exposure=biome===7?1-Math.exp(-(r.mudDistance||0)/8):r.coating||0;
    gl.uniform3f(loc.weather,exposure,blur,low?0:strength);
    if(!low && strength){
      const next=Math.floor((r.s+5)/16)*16;
      const gap=s=>sub(point(s,1.9*sin(s*.83)-1,0),view.eye);
      gl.uniform3fv(loc.shaftA,gap(next));
      gl.uniform3fv(loc.shaftB,gap(next+16));
    }
    const reflective=s=>{
      const surface=Island.contact(s,r.x);
      return surface===Island.surfaces.mud || surface===Island.surfaces.ice || surface===Island.surfaces.wet;
    };
    const wet=!ready && !low && mirrorMap && r.air<.55 &&
      (biome===11 || reflective(r.s) || reflective(r.s-1.2));
    gl.uniform1f(loc.reflected,wet?1:0);
    if(!wet)return blur;
    if(!mirror){
      const batch=Forest.mirrorBatch();
      mirror={batch,buffer:gl.createBuffer()};
      gl.bindBuffer(gl.ARRAY_BUFFER,mirror.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,batch.data.byteLength,gl.DYNAMIC_DRAW);
    }
    // Assemble the reflected pose before drawing the sky. Only wet fragments
    // sample it, with displacement and attenuation from the relief map.
    mirror.batch.reset(r);
    collecting=true;foot=base;
    drawBike(r,time);
    collecting=false;foot=null;
    mirror.count=mirror.batch.count;
    gl.bindBuffer(gl.ARRAY_BUFFER,mirror.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,mirror.batch.data.subarray(0,mirror.count*6));
    const w=Math.min(canvas.width,192),h=Math.min(canvas.height,384);
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    pose(origin,right,up,front);
    bindRider();
    gl.uniform1f(loc.layer,4);
    paint(mirror);
    gl.uniform1f(loc.layer,0);
    capture(mirrorMap,w,h);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    return blur;
  }
  function blurTerrain(){
    capture(scenery,canvas.width,canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1f(loc.layer,6);
    gl.uniform1f(loc.sky,1);
    paint(sky);
    gl.uniform1f(loc.sky,0);
    gl.uniform1f(loc.layer,0);
    gl.enable(gl.DEPTH_TEST);
  }
  function init() {
    program=gl.createProgram();
    const normals=gl.getExtension && gl.getExtension('OES_standard_derivatives')
      ?'#extension GL_OES_standard_derivatives : enable\n#define HAS_NORMALS\n':'';
    for(const pair of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,normals+fragment]]) {
      const shader=gl.createShader(pair[0]);
      gl.shaderSource(shader,pair[1]);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    loc={};
    for(const name of ['view','model','offset','eye','focal','size','sky','shadow','layer','seconds','biome','painted','loaded','routeLoaded','trail','weather','anchor','shaftA','shaftB','reflected','station'])loc[name]=gl.getUniformLocation(program,name);
    for(const name of ['pos','colour']){
      loc[name]=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc[name]);
    }
    sky=upload(new Float32Array([-1,-1,0,0,0,0,3,-1,0,0,0,0,-1,3,0,0,0,0]));
    loc.stamp=gl.getAttribLocation(program,'stamp');
    prepareMaps();
    world=Coast.create();
    world.blocks.sort((a,b)=>a.start-b.start);
    firstBlock=lastBlock=0;
    world.water=upload(world.water);
    effects=RideEffects.create(true);
    stream={buffer:gl.createBuffer(),count:0};
    gl.bindBuffer(gl.ARRAY_BUFFER,stream.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,effects.data.byteLength,gl.DYNAMIC_DRAW);
    line={buffer:gl.createBuffer(),data:Coast.guideData(),count:0};
    gl.bindBuffer(gl.ARRAY_BUFFER,line.buffer);
    gl.bufferData(gl.ARRAY_BUFFER,line.data.byteLength,gl.DYNAMIC_DRAW);
    world.skyline=upload(world.skyline);
    world.mist=upload(world.mist);
    lookout=[];
    models=[[],[]];
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    resize();
  }
  function resize() {
    if(lost || canvas.clientWidth===0) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=Math.min(window.devicePixelRatio||1,low?.9:balanced?1:1.25,Math.sqrt((low?430000:balanced?680000:1150000)/(w*h)));
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(loc.size,canvas.width,canvas.height);
  }
  // Scale the rig, including its shadow, about the contact patch. Steering,
  // joints, and the chase camera stay in unscaled trail coordinates.
  let foot=null;
  const rigScale=Fleet.rigScale;
  function pose(p,u,v,w) {
    basis.set(u); basis.set(v,3); basis.set(w,6);
    if(foot) {
      for(let i=0;i<9;i++)basis[i]*=rigScale;
      for(let i=0;i<3;i++)translation[i]=foot[i]+(p[i]-foot[i])*rigScale;
      if(collecting)return;
      gl.uniform3fv(loc.offset,translation);
    } else gl.uniform3fv(loc.offset,p);
    gl.uniformMatrix3fv(loc.model,false,basis);
  }
  function paint(mesh,bytes=24) {
    if(collecting){
      mirror.batch.append(mesh.vertices,basis,translation);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
    gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,bytes,0);
    gl.vertexAttribPointer(loc.colour,3,gl.FLOAT,false,bytes,12);
    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
    calls++; triangles+=mesh.count/3;
  }
  function camera(r,ready,time) {
    const s=r.s, a=yaw(s), jump=Math.min(1,r.air*.18);
    const t=r.flight ? r.flight.time/r.flight.duration : 0;
    const arc=r.preview?1:Island.smooth(Math.min(t,1-t)/.36);
    // Keep the trail open on approach, retaining a closer side shot in flight.
    const speed=Island.smooth((r.v-10)/14);
    const back=r.preview?4.25:ready?(r.portrait?5.6:4.86):r.replaying?5.4:8.52+.52*speed-arc*2.5;
    const lift=r.preview?2.39:ready?1.93:r.replaying?3.4:6.2-.32*speed-arc*2.8-.21*r.impact-.46*r.heave-(r.braking?.08:0);
    const orbit=ready?2.48+.23*sin(time*.71):r.replaying?.82:arc*(r.preview ? 1.19 : .95);
    let angle=ready?a+orbit:a+(yaw(s+10)-a)*.21*(1-arc)+orbit,range=back;
    const eye=add(point(s,ready?r.x:r.x*(.83+.17*arc),0),[-sin(a+orbit)*back,r.y-height(s)+lift,-cos(a+orbit)*back]);
    // Keep the airborne orbit inside the tree line and rock walls.
    // Follow the bend under the camera rather than cutting the corner.
    if(!r.showcase && !r.preview && (!ready || Island.stage(s)===7)){
      const station=s-back*cos(orbit);
      const lateral=2.38*Math.tanh((r.x*.83-back*sin(orbit))/2.38);
      const rail=point(station,lateral,0),target=point(s,r.x,0);
      eye[0]=rail[0];eye[2]=rail[2];
      angle=Math.atan2(target[0]-eye[0],target[2]-eye[2]);
      if(Island.stage(s)!==7)angle+=(yaw(s+10)-a)*.16*(1-arc);
      range=Math.hypot(target[0]-eye[0],target[2]-eye[2]);
    }
    if(!ready)eye[1]=Math.max(eye[1],height(s-back)+1.32);
    // Frame the rider low while still looking through the next turn.
    const framing=r.preview?.105:ready?(r.portrait?.157:.138):.226-.037*arc;
    const pitch=Math.atan2(eye[1]-r.y,range)-framing-r.kick*.024;
    const forward=[sin(angle)*cos(pitch),-sin(pitch),cos(angle)*cos(pitch)];
    const level=[cos(angle),0,-sin(angle)];
    const u=norm(add(level,mul(cross(forward,level),r.lean*.16+r.sway*.086)));
    const v=cross(forward,u);
    basis.set([u[0],v[0],forward[0],u[1],v[1],forward[1],u[2],v[2],forward[2]]);
    gl.uniformMatrix3fv(loc.view,false,basis);
    gl.uniform3fv(loc.eye,eye);
    const focal=ready?1.51:(r.preview?1.51:1.39-.08*speed+.095*arc)-.006*r.v-.075*jump-.055*r.boost;
    const fx=focal*canvas.height/canvas.width;
    gl.uniform2f(loc.focal,fx,focal);
    return {eye,right:u,up:v,forward,fx,fy:focal};
  }
  const rotate=(u,v,angle)=>add(mul(u,cos(angle)),mul(v,sin(angle)));
  function limb(mesh,a,b) {
    const y=sub(b,a),dir=norm(y);
    const x=norm(cross(dir,Math.abs(dir[2])>.94?right:front));
    pose(a,x,y,cross(x,dir));
    paint(mesh);
  }
  // Two fixed views, five rides. Reuse buffers on retries and garage switches.
  function model(id,far) {
    const cache=models[far?1:0];
    if(!cache[id]) {
      const parts=id?makeVehicle(id,far):makeRider(far);
      for(const name of Object.keys(parts)){
        const vertices=parts[name];
        parts[name]=upload(vertices);
        if(far)parts[name].vertices=vertices;
      }
      cache[id]=parts;
    }
    return cache[id];
  }
  function drawBike(r,time) {
    const rider=model(0,!!foot);
    const base=point(r.s,r.x,r.y-height(r.s));
    const a=yaw(r.s)+r.turn*.54+r.drift*.46, f=[sin(a),0,cos(a)], lateral=[cos(a),0,-sin(a)];
    const active=r.flight && Tricks.active(r.flight);
    const t=r.fall?Tricks.tumble(r.fall):active?Tricks.pose(active.id,active.p):r.settle?r.settle.pose:neutral;
    if(t.drop)base[1]-=t.drop;
    const frontTravel=r.front.travel,rearTravel=r.rear.travel;
    const pitch=r.pitch+Math.atan2(rearTravel-frontTravel,1.28);
    const road=rotate(f,up,pitch), normal=cross(road,lateral);
    const side=rotate(lateral,normal,-r.lean),vertical=rotate(normal,lateral,r.lean);
    if(!r.air && !collecting) {
      const floor=norm(add(f,mul(up,slope(r.s))));
      pose(add(base,[.025,.034+(t.drop||0),0]),mul(lateral,r.vehicle?1.25:.77),cross(floor,lateral),floor);
      gl.enable(gl.BLEND);
      gl.uniform1f(loc.shadow,1);
      paint(rider.shadow);
      gl.uniform1f(loc.shadow,0);
      gl.disable(gl.BLEND);
    }
    // Yaw about the local up axis, then pitch and roll around the rider's centre.
    const spill=r.fall?sin(Math.PI*r.fall.time/Tricks.recovery):0;
    const swivel=r.vehicle===1?r.swivel+t.bar+spill*2.7:0;
    const across=rotate(side,road,-t.yaw-swivel), along=rotate(road,side,t.yaw+swivel);
    const forward=rotate(along,vertical,t.pitch), upright=rotate(vertical,along,-t.pitch);
    const u=rotate(across,upright,-t.roll),v=rotate(upright,across,t.roll);
    const chassis=add(base,mul(vertical,-.5*(frontTravel+rearTravel)));
    const origin=add(chassis,mul(sub(vertical,v),1.04));
    const local=(p,x,y,z)=>add(p,add(mul(u,x),add(mul(v,y),mul(forward,z))));
    const frameX=rotate(u,v,-t.table*1.12),frameY=rotate(v,u,t.table*1.12);
    const axle=add(origin,mul(sub(v,frameY),.9));
    const frame=(x,y,z)=>add(axle,add(mul(frameX,x),add(mul(frameY,y),mul(forward,z))));
    let handle,fork;
    let jetX=frameX,jetZ=forward;
    if(!r.vehicle) {
      pose(axle,frameX,frameY,forward);
      paint(rider.bicycle);
      // Pivot the rear triangle around the bottom bracket as the shock compresses.
      const arm=-Math.asin(rearTravel/.64);
      const swingZ=rotate(forward,frameY,arm),swingY=rotate(frameY,forward,-arm);
      const pivot=frame(0,.35,0);
      pose(add(pivot,mul(swingY,-.35)),frameX,swingY,swingZ);
      paint(rider.swing);
      handle=frame(0,.93,.46);
      fork=steeringPose(frameX,frameY,forward,t.bar-.26*r.drift);
      const telescope=mul(fork.y,1-frontTravel/.567);
      pose(handle,fork.x,telescope,fork.z);
      paint(rider.bar);
      const spin=r.s/(.365*(foot?rigScale:1));
      pose(add(pivot,add(mul(swingZ,-.64),mul(swingY,.013))),frameX,rotate(frameY,forward,spin),rotate(forward,frameY,-spin));
      paint(rider.wheel);
      pose(add(handle,add(fork.offset,mul(fork.y,frontTravel))),fork.x,rotate(fork.y,fork.z,spin),rotate(fork.z,fork.y,-spin));
      paint(rider.wheel);
    } else {
      const vehicle=model(r.vehicle,!!foot);
      const spin=r.vehicle===1?-swivel:t.bar;
      const x=rotate(frameX,forward,-spin),z=rotate(forward,frameX,spin);
      jetX=x;jetZ=z;
      pose(axle,x,frameY,z);
      paint(vehicle.base);
      if(r.vehicle===1) {
        pose(axle,frameX,frameY,forward);
        paint(vehicle.part);
      } else if(r.vehicle===2) {
        const lift=.4*r.bounce*sin(3.14*r.bounce)+spill*.92;
        pose(frame(spill*.49,lift,-spill*.38),x,frameY,z);
        paint(vehicle.part);
      } else if(r.vehicle===3 && r.water>0) {
        const wave=Math.max(-1,Math.min(1,r.wave+spill+(r.showcase?.17*sin(time*3):0)));
        const tilt=.33*wave;
        const slosh=.1*sin(time*13)*r.impact+.05*r.heave;
        pose(frame(0,.53+.35*r.water+slosh,0),rotate(x,frameY,tilt),rotate(frameY,x,-tilt),z);
        paint(vehicle.part);
      } else if(r.vehicle===4) {
        pose(frame(0,r.jet?-.05:0,0),x,frameY,z);
        paint(vehicle.part);
      }
    }
    const bob=.013*sin(time*5)-.035*r.kick-.79*r.heave-.135*r.charge-.06*Math.min(1,r.air);
    const hip=local(origin,-.18*r.sway,1+bob+.27*t.dive+.17*t.feet-.11*t.tuck,-.15-.48*t.dive-(r.braking?.13:0));
    const bend=(r.showcase?(r.vehicle?.025:.22):r.vehicle?.105:.405)+.34*r.charge+.45*r.heave-.12*r.brakePower+.89*t.dive+.30*t.tuck-.21*t.hands;
    const spine=rotate(v,forward,bend),chest=rotate(forward,v,-bend);
    const torso=(x,y,z)=>add(hip,add(mul(u,x),add(mul(spine,y-1),mul(chest,z+.15))));
    pose(torso(0,0,0),u,spine,chest);
    if(!collecting)gl.uniform1f(loc.layer,5.25);
    paint(rider.body);
    // Look through the bend and hold the horizon while pumping the suspension.
    const lift=Math.min(.73,bend*.72-pitch*.74)-.09*t.tuck+(r.showcase?.175:0);
    const neckUp=rotate(spine,chest,-lift),gaze=rotate(chest,spine,lift);
    const look=r.showcase?-.61+.18*sin(time*.71):r.turn*.63+r.drift*.27;
    pose(torso(0,1.51,-.076),rotate(u,gaze,-look),neckUp,rotate(gaze,u,look));
    paint(rider.head);
    for(const d of [-1,1]) {
      const shoulder=torso(d*.196,1.386,-.094);
      const grip=r.vehicle===3?frame(d*.515,1.104,.20):
        r.vehicle===4?frame(d*.412,1.104,.20):
        r.vehicle===2?frame(d*.456,1.098,.20):
        r.vehicle===1?frame(d*.4,1.169,.182):r.drift?add(handle,add(mul(fork.x,d*.49),add(mul(fork.y,.04),mul(fork.z,-.035)))):frame(d*.49,.97,.425);
      const open=torso(d*.85,1.55,.035);
      const hand=add(grip,mul(sub(open,grip),t.hands));
      const elbow=local(mul(add(shoulder,hand),.5),d*(.093+.08*r.charge)*(1-t.hands),-.073*(1-t.dive),-.05);
      limb(rider.upper,shoulder,elbow);
      limb(rider.lower,elbow,hand);
      pose(hand,u,v,forward);
      paint(rider.glove);
      const pedal=r.air?0:d*.085;
      const foot=r.vehicle===4?frame(d*.275,.471,.528):r.vehicle?frame(d*.223,.54,.36):frame(d*.212,.531+sin(r.s*1.36)*pedal,-.048+cos(r.s*1.36)*pedal);
      const kick=local(hip,d*(.26+.6*t.feet),.08+.085*t.dive,-.86*t.dive);
      const boot=add(foot,mul(sub(kick,foot),t.feet+t.dive));
      const joint=add(hip,mul(u,.115*d));
      const seated=r.vehicle===4 || r.vehicle===1;
      const knee=local(mul(add(joint,boot),.5),d*(r.vehicle===4?.13:.048),seated?.212:.095,(r.vehicle===4?.296:.215)*(1-t.dive));
      limb(rider.thigh,joint,knee);
      limb(rider.shin,knee,boot);
      pose(boot,frameX,frameY,forward);
      paint(rider.shoe);
    }
    // Exhaust inherits all trick rotations, including a spinning chassis.
    const scale=foot?rigScale:1;
    const centre=foot?add(foot,mul(sub(axle,foot),scale)):axle;
    return {
      at:(x,y,z)=>add(centre,mul(add(mul(jetX,x),add(mul(frameY,y),mul(jetZ,z))),scale)),
      back:mul(jetZ,-scale),x:jetX,y:frameY
    };
  }
  function draw(r,time,ready) {
    if(lost) return;
    calls=triangles=0;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(loc.biome,Island.stage(r.s));
    gl.uniform1f(loc.seconds,time%512);
    loadMaps();
    const view=camera(r,ready,time);
    const blur=materialPass(r,time,view,ready);
    gl.uniform1f(loc.sky,1);
    paint(sky);
    gl.uniform1f(loc.sky,0);
    pose(origin,right,up,front);
    const custom=Island.stage(r.s)>=5;
    const bay=Island.ridge(r.s) && Island.stage(r.s)===4;
    const coastal=bay?r.s>=Island.bay+Island.distance-Island.length-175:!custom && r.s>=-175;
    if(r.showcase && !custom) {
      if(!lookout[+bay])lookout[+bay]=upload(Coast.lookout(bay));
      pose(point(r.s,0,0),right,up,front);
      gl.uniform1f(loc.layer,3);
      paint(lookout[+bay]);
      gl.uniform1f(loc.layer,0);
      pose(origin,right,up,front);
    } else if(coastal)paint(world.skyline);
    if(custom && Island.stage(r.s)!==7 && Island.stage(r.s)!==11) {
      // Keep the valley floor under the entire descent, including the last kilometre.
      pose([0,height(r.s)-70,0],right,up,front);
      paint(world.mist);
      pose(origin,right,up,front);
    } else if(!bay && r.s<10)paint(world.mist);
    // Fixed-length sections are sorted. Only retire and visit the visible window.
    gl.uniform1f(loc.layer,3);
    const blocks=world.blocks;
    let lo=0,hi=blocks.length;
    while(lo<hi) {
      const mid=(lo+hi)>>1;
      if(blocks[mid].end<r.s-10)lo=mid+1;
      else hi=mid;
    }
    const limit=r.s+(low?115:balanced?145:165);
    const detailLimit=r.s+(low?46:balanced?72:100);
    for(let i=firstBlock;i<lastBlock;i++){
      const b=blocks[i];
      if(i>=lo && b.start<=limit)continue;
      gl.deleteBuffer(b.ground.buffer);
      if(b.detail)gl.deleteBuffer(b.detail.buffer);
      b.ground=b.detail=b.pending=null;
    }
    firstBlock=lastBlock=lo;
    // Build one future section per garage frame so the first ride frame
    // doesn't have to allocate the entire visible descent at once.
    let warmed=false;
    while(lastBlock<blocks.length && blocks[lastBlock].start<=limit) {
      const b=blocks[lastBlock];
      const ahead=r.showcase && b.start>r.s+12;
      if(ahead && warmed && !b.ground)break;
      lastBlock++;
      if(!b.ground) {
        const geometry=Coast.section(b.start,b.end,r.finish);
        b.ground=upload(geometry.ground);
        b.pending=geometry.detail;
        if(ahead)warmed=true;
      }
      if(!ahead)paint(b.ground);
      if(b.start<detailLimit){
        if(!b.detail) {
          b.detail=upload(b.pending);
          b.pending=null;
        }
        if(!ahead && b.detail.count)paint(b.detail);
      }
    }
    gl.uniform1f(loc.layer,0);
    if(!r.showcase && (bay || coastal)) {
      gl.uniform1f(loc.layer,1);
      paint(world.water);
      gl.uniform1f(loc.layer,0);
    }
    if(blur>.015)blurTerrain();
    if(!ready && !r.replaying && !r.preview && !r.flight && !r.fall && !r.finished) {
      const first=Math.ceil((r.s+1)/2)*2, speed=Math.round(r.v*3.6)/3.6;
      const bridge=Island.bridgeLine(r);
      if(first!==line.first || speed!==line.speed || bridge!==line.bridge || line.finish!==r.finish || line.vehicle!==r.vehicle) {
        line.count=Coast.guide(line.data,first,speed,bridge,r.finish,r.vehicle);
        line.finish=r.finish;line.vehicle=r.vehicle;
        line.first=first;line.speed=speed;line.bridge=bridge;
        gl.bindBuffer(gl.ARRAY_BUFFER,line.buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,line.data.subarray(0,line.count*6));
      }
      if(line.count)paint(line);
    }
    foot=ready || r.preview?null:point(r.s,r.x,r.y-height(r.s));
    bindRider();
    gl.uniform1f(loc.layer,5);
    const rig=drawBike(r,time);
    gl.uniform1f(loc.layer,0);
    foot=null;
    stream.count=effects.update(r,time,view,rig,low);
    if(stream.count) {
      const bytes=RideEffects.stride*4;
      pose(origin,right,up,front);
      gl.bindBuffer(gl.ARRAY_BUFFER,stream.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,effects.data.subarray(0,stream.count*RideEffects.stride));
      gl.enableVertexAttribArray(loc.stamp);
      gl.vertexAttribPointer(loc.stamp,4,gl.FLOAT,false,bytes,24);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.uniform1f(loc.layer,2);
      paint(stream,bytes);
      gl.uniform1f(loc.layer,0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(loc.stamp);
    }
  }
  function sample(dt) {
    if(low) return;
    // Ignore isolated stalls. At sustained 30 fps remove the full-screen
    // copy first, keeping reflections, shafts, the rider and the DOM sharp.
    slow=Math.max(0,slow+(dt>40?1:-.4));
    late=Math.max(0,late+(dt>26?1:-.6));
    if(slow>=12) { balanced=low=true;resize(); }
    else if(!balanced && late>=16) { balanced=true;resize(); }
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    status(++failures>1?'failed':'lost');
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    if(failures>1) return;
    try { lost=false; init(); status('restored'); }
    catch(e) { lost=true; status('failed'); }
  });
  init();
  return {draw,resize,sample,stats:()=>({calls,triangles,low})};
}
