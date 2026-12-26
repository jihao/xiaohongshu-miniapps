'use strict';

// The on-screen weapons layer shares the field's CSS pixel coordinates.
// Its projection uses the muzzle as the anchor so game hit tests stay in 2D.
const Viewmodel=(()=>{
  const canvas=document.getElementById('gunView');
  let gl,program,locations,texture,active=0,tier=0,slow=0,lastFrame=0;
  const models=[];
  const cached={};
  const vertexSource=`
  attribute vec3 point, normal;
  attribute vec4 finish;
  uniform vec4 pose;
  uniform vec4 frame;
  uniform vec4 motion;
  uniform vec3 action;
  varying vec3 position,local,axis,surface;
  void main(){
    vec3 p=point,n=normal;
    local=p;
    surface=finish.xyz;
    if(finish.w>0.5){
      vec3 offset=vec3(.11,.134,2.764);
      mat3 bolt=mat3(action.x,action.y,0., -action.y,action.x,0., 0.,0.,1.);
      p=bolt*(p-offset)+offset+vec3(0.,motion.z,motion.w);
      n=bolt*n;
    }
    float cy=pose.x,sy=pose.y,cp=pose.z,sp=pose.w;
    mat3 pitch=mat3(1.,0.,0., 0.,cp,-sp, 0.,sp,cp);
    mat3 yaw=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);
    mat3 roll=mat3(action.z,motion.y,0., -motion.y,action.z,0., 0.,0.,1.);
    mat3 rot=yaw*pitch*roll;
    axis=rot*n;
    vec3 v=rot*(p-vec3(0.,0.,9.+motion.x));
    position=v+vec3(frame.xy*9.,9.);
    gl_Position=vec4(position.x*frame.z,position.y*frame.w+position.z*1.0151515,
      1.06*position.z-1.25,position.z);
  }`;
  const fragmentSource=`
  precision highp float;
  varying vec3 position,local,axis,surface;
  uniform sampler2D grain;
  uniform sampler2D shadeMap;
  uniform vec3 light;
  uniform vec3 effects;
  float sat(float x){return clamp(x,0.,1.);}
  float depth(vec2 uv){
    vec2 value=texture2D(shadeMap,uv).rg;
    return dot(value,vec2(1.,.00390625))*10.0-5.0;
  }
  void main(){
    vec3 n=normalize(axis),v=normalize(-position),l=normalize(light);
    float mat=surface.x,edge=surface.y;
    vec2 uv=vec2(local.x-.55*local.z,local.y+.87*local.z);
    vec4 detail=texture2D(grain,uv*.8);
    vec4 weather=texture2D(grain,uv*.19);
    float grainy=detail.x-.5,patch=weather.g-.5;
    float chips=smoothstep(.702,.934,detail.g*.46+weather.g*.38+detail.x*.16);
    float wear=sat(edge*(.37+detail.x*.49)+chips*.9+detail.b*.31);
    vec3 base=vec3(.329,.331,.367);
    float metal=1.;
    if(mat>0.5)base=vec3(.193,.19,.208);
    if(mat>1.5){base=vec3(.38,.38,.262);metal=.46;}
    if(mat>2.5){base=vec3(.78,.51,.18);metal=1.;}
    if(mat>3.5){
      float rings=texture2D(grain,vec2(local.x*1.7+patch*.06,local.z*.084+local.y*.5)).g;
      base=vec3(.52,.215,.086)*(.53+.88*rings);
      metal=.32;
    }
    if(mat>4.5){base=vec3(.445,.413,.388);metal=1.;}
    if(mat>5.5){base=vec3(.085,.072,.069);metal=.16;wear*=.22;}
    if(mat>7.5){base=vec3(.33,.144,.057);metal=.24;}
    vec3 halfAngle=normalize(l+v);
    float ndl=dot(n,l),ndv=sat(dot(n,v));
    float glint=sat(dot(n,halfAngle)+grainy*.018);
    float fresnel=pow(1.-ndv,3.);
    vec3 warm=vec3(1.,.665,.316);
    vec3 sky=vec3(.719,.811,1.);
    // Two filtered height samples from the static surfaces in model space.
    vec2 sunUV=vec2((local.x-.81*local.y)/6.0+.5,(local.z-.56*local.y)/10.);
    float block=depth(sunUV)-local.y;
    float sun=1.-.81*smoothstep(.021,.088,block);
    float occlusion=1.-.39*smoothstep(.01,.22,block);
    float ao=surface.z*occlusion;
    float top=sat(.5+.5*n.y);
    float cool=pow(sat(dot(n,normalize(vec3(-.82,.39,-.3)))),7.);
    float rim=pow(sat(dot(n,normalize(vec3(.84,.42,-.28)))),9.);
    float shine=pow(glint,32.)*.78+pow(glint,127.)*.65;
    float strip=pow(sat(dot(n,normalize(vec3(.573,.817,.03)))),39.);
    shine+=strip*(.82+.27*weather.r);
    vec3 albedo=base*(.85+.21*patch+.20*grainy);
    albedo=mix(albedo,vec3(.69,.49,.3),wear*.51);
    vec3 color=albedo*(vec3(.336,.284,.249)+sky*(.83*top*top+.22*cool)+
      sun*max(ndl,0.)*warm*.246)*ao;
    color+=metal*(.91+grainy*.45+patch*.32)*ao*(sky*(cool*.18+fresnel*.19)+
      warm*sun*(shine+rim*.32));
    color+=warm*sun*wear*(.22+.52*sat(ndl)+.22*fresnel);
    color+=base*max(0.,-n.z)*.19;
    color+=effects.x*warm*sat((local.z-4.)*.23)*(.34+.38*sat(n.y));
    if(mat>6.5 && mat<7.5){
      vec2 delta=local.xy-vec2(.115+v.x*.19,.694);
      float highlight=exp(-71.*dot(delta,delta));
      float height=smoothstep(.435,.79,local.y);
      color=vec3(.036,.033,.024)+vec3(.116,.194,.237)*height+warm*highlight*.48;
    }
    color*=1.-.33*smoothstep(.64,1.,1.-gl_FragCoord.y*effects.y*.66);
    gl_FragColor=vec4(mix(color,vec3(.64,.084,.035),effects.z),1.);
  }`;

  function shader(kind,source) {
    const sh=gl.createShader(kind);
    gl.shaderSource(sh,source);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
    gl.deleteShader(sh);
  }
  function upload(unit,size,bytes,repeat) {
    const image=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,image);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,repeat?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    if(repeat)gl.generateMipmap(gl.TEXTURE_2D);
    else for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    return image;
  }
  function scratches() {
    const pixels=new Uint8Array(256*256*4);
    let seed=791;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
    for(let i=0;i<pixels.length;i+=4) {
      pixels[i]=rand()*255;
      pixels[i+3]=255;
    }
    for(let i=0;i<pixels.length;i+=4) {
      let value=pixels[i]*.25;
      for(const k of [2,4,8]){
        const x=(i>>2&255),y=i>>10;
        const u=(x%k)/k,v=(y%k)/k;
        const j=((y-y%k)*256+(x-x%k))*4;
        const a=pixels[j]*(1-u)+pixels[(j+k*4)&262143]*u;
        const b=pixels[(j+k*1024)&262143]*(1-u)+pixels[(j+k*1028)&262143]*u;
        value+=(a*(1-v)+b*v)*.25;
      }
      pixels[i+1]=Math.max(0,Math.min(255,(value-128)*1.76+127));
    }
    for(let j=0;j<950;j++){
      const start=Math.floor(rand()*65536),angle=rand()*3.14,l=1+Math.pow(rand(),5)*23;
      for(let i=0;i<l;i++){
        const off=Math.floor(i*Math.cos(angle))+256*Math.floor(i*Math.sin(angle));
        pixels[((start+off)&65535)*4+2]=64+rand()*185;
      }
    }
    return upload(0,256,pixels,true);
  }
  // Project triangles along the sun vector once, on model creation. This is
  // compact texture data only, with no extra GL render passes or framebuffers.
  function shadeTexture(mesh) {
    const size=256,heights=new Float32Array(size*size);
    heights.fill(-5);
    const x=i=>size*((mesh[i]-.81*mesh[i+1])/6+.5);
    const y=i=>size*(mesh[i+2]-.56*mesh[i+1])/10;
    for(let i=0;i<mesh.length;i+=30) {
      const ax=x(i),ay=y(i),bx=x(i+10),by=y(i+10),cx=x(i+20),cy=y(i+20);
      const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
      if(Math.abs(area)<.001)continue;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(size,Math.ceil(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(size,Math.ceil(Math.max(ay,by,cy)));
      for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
        const rx=u+.5-ax,ry=v+.5-ay;
        const a=(rx*ey-ry*ex)/area,b=(dx*ry-dy*rx)/area;
        if(a<0 || b<0 || a+b>1)continue;
        const h=mesh[i+1]*(1-a-b)+a*mesh[i+11]+b*mesh[i+21];
        heights[v*size+u]=Math.max(h,heights[v*size+u]);
      }
    }
    const bytes=new Uint8Array(size*size*4);
    for(let i=0;i<heights.length;i++) {
      const h=Math.round((heights[i]+5)*6528);
      bytes[i*4]=h>>8;
      bytes[i*4+1]=h&255;
      bytes[i*4+3]=255;
    }
    return upload(1,size,bytes,false);
  }
  function fit(){
    if(!gl || tier>1)return;
    const h=H*.66;
    const scale=Math.min(devicePixelRatio||1,tier?1:1.5,Math.sqrt((tier?1e6:2e6)/(W*h)));
    const width=Math.round(W*scale),height=Math.round(h*scale);
    if(canvas.width!==width || canvas.height!==height){
      cached.id=-1;
      canvas.width=width;canvas.height=height;
      gl.viewport(0,0,width,height);
    }
  }
  function fallback() {
    canvas.hidden=true;
    active=0;tier=2;
    if(gl && !gl.isContextLost()){
      for(const item of models) if(item) {
        gl.deleteTexture(item.shade);gl.deleteBuffer(item.buffer);
      }
      if(texture)gl.deleteTexture(texture);
      if(program)gl.deleteProgram(program);
    }
    models.length=0;
    texture=program=null;
  }
  function prepare() {
    try {
      gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
      if(!gl)return fallback();
      program=gl.createProgram();
      shader(gl.VERTEX_SHADER,vertexSource);
      shader(gl.FRAGMENT_SHADER,fragmentSource);
      gl.bindAttribLocation(program,0,'point');
      gl.bindAttribLocation(program,1,'normal');
      gl.bindAttribLocation(program,2,'finish');
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      locations={};
      for(const name of ['pose','frame','motion','action','light','effects','grain','shadeMap'])
        locations[name]=gl.getUniformLocation(program,name);
      gl.uniform1i(locations.grain,0);
      gl.uniform1i(locations.shadeMap,1);
      gl.enable(gl.DEPTH_TEST);
      for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
      texture=scratches();
      for(let i=1;i<=5;i++){
        const mesh=GunMesh.build(i);
        const buffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        models[i]={buffer,count:mesh.length/10,shade:shadeTexture(mesh)};
      }
      if(gl.getError()!==gl.NO_ERROR)throw Error('GPU allocation failed');
      tier=0;
    }catch(e) {
      console.warn('Weapon textures selected',e.message);
      fallback();
    }
  }
  document.addEventListener('visibilitychange',()=>{cached.id=-1;lastFrame=0});
  canvas.addEventListener('webglcontextlost',()=>{
    fallback();
    if(loaded)draw(game,elapsed);
  });
  function render(b,age,x,y,kick,dip,shakeX,shakeY,pain) {
    const id=b.gun;
    if(!id || !program || tier>1){
      if(active){canvas.hidden=true;active=0;cached.id=-1}
      lastFrame=0;
      return false;
    }
    // No continuous GPU submission when the sight and its moving parts rest.
    const phase=id===4?Math.min(age,.58):kick;
    if(cached.id===id && cached.x===x && cached.y===y && cached.phase===phase &&
       cached.dx===shakeX && cached.dy===shakeY && cached.pain===pain && cached.dip===dip) {
      lastFrame=0;
      return true;
    }
    cached.id=id;cached.x=x;cached.y=y;cached.phase=phase;
    cached.dx=shakeX;cached.dy=shakeY;cached.pain=pain;cached.dip=dip;
    const now=performance.now(),dt=lastFrame?now-lastFrame:0;
    lastFrame=now;
    if(dt>0 && dt<240)slow=Math.max(0,slow+(dt>(tier?65:45)?1:-2));
    if(slow>65) {
      tier++;slow=0;
      if(tier>1){fallback();return false}
      fit();
    }
    if(id!==active) {
      canvas.hidden=false;
      active=id;
      gl.bindBuffer(gl.ARRAY_BUFFER,models[id].buffer);
      gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);
      gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);
      gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,models[id].shade);
    }
    // Perspective camera. The near end swings about the shoulder while the
    // sights follow the cursor. The camera sits slightly left of the stock.
    const f=.712,dx=(x-W*.5)/H,dy=y/H-.335;
    const yaw=Math.atan((dx*9/f-(id===4?.109:.197))/5.9);
    const liftY=kick*muzzleRise[id];
    const pitch=Math.max(-.112,Math.atan((2.406-(dy+liftY)*9/f-.11)/5.9))+
      Math.atan(liftY*9/(f*5.9));
    const roll=-dip*(id===3?.065:.23)-.026+yaw*.083;
    const lift=id===4?Math.sin(Math.min(1,age/.58)*Math.PI):0;
    const slide=id===5?-.37*kick:-.226*lift*lift;
    const shift=id===1?dip*dip*.6:0;
    const recoil=kick*(id===2?.14:.079);
    const u=locations;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    // The barrel slides towards the camera along its local Z axis. Compensate
    // for perspective so the projected muzzle stays on the flash and tracer.
    const back=recoil-(id===5?slide:0);
    const depth=9-back*cy*cp;
    const muzzleX=((dx+shakeX/H)*depth/f+back*sy*cp)/9;
    const muzzleY=(-(dy+shakeY/H)*depth/f+back*sp)/9;
    gl.uniform4f(u.pose,cy,sy,cp,sp);
    gl.uniform4f(u.frame,muzzleX,muzzleY,2*f*H/W,2*f/.66);
    gl.uniform4f(u.motion,recoil,Math.sin(roll),shift,slide);
    gl.uniform3f(u.action,Math.cos(lift*.88),Math.sin(lift*.88),Math.cos(roll));
    gl.uniform3f(u.light,.81,1,.56);
    gl.uniform3f(u.effects,kick,1/canvas.height,pain*.27);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES,0,models[id].count);
    return true;
  }
  return {prepare,draw:render,fit};
})();
