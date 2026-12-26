// One static indexed batch, in painter's order. No per-frame CPU particle list.
// kind: 0 sky lighting, 1 drifting leaf, 2 rain, 3 firefly, 4 cottage light.
function weatherMesh(){
  const data=[], indices=[];
  let seed=1358;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function face(i,stride){
    indices.push(i,i+1,i+stride,i+stride,i+1,i+stride+1);
  }
  // Lighting is evaluated at grid vertices instead of sampling noise on every screen pixel.
  const n=28;
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
    if(i<n && j<n) face(data.length/8,n+1);
    data.push(i/n*river.size,j/n*river.size,0,0,0,0,0,0);
  }
  const skyEnd=indices.length;
  function sprite(kind,x,y,detail){
    face(data.length/8,2);
    const phase=random(), size=random();
    for(let i=0;i<4;i++) data.push(x,y,(i%2)*2-1,i<2?-1:1,kind,phase,size,detail);
  }
  // Leaves originate on the existing branches, with extra weight on the two large trees.
  for(let i=0;i<80;i++){
    const group=crowns[i%4===0?0:i%4===1?1:Math.floor(random()*13)];
    const patches=group[3], patch=patches[Math.floor(random()*patches.length)];
    sprite(1,patch[0]+(random()-.5)*patch[2],patch[1]+(random()-.5)*patch[3],i%3);
  }
  const leafEnd=indices.length;
  for(let i=0;i<84;i++){
    const y=random()*river.size;
    const row=section(y);
    const x=i%5===0?random()*river.size:row[0]+(i%2?1:-1)*(row[1]+random()*145-50);
    sprite(3,x,y,i%3);
  }
  sprite(4,118,175,0);
  sprite(4,259,214,0);
  // Rain is the last contiguous range so that dry skies can skip it altogether.
  const dryCount=indices.length;
  for(let i=0;i<690;i++){
    sprite(2,random()*1470-120,random()*1470,i%3);
  }
  // Signed 16-bit attributes: 1/16 map pixel for positions, Q15 for phase and size.
  const packed=new Int16Array(data.length);
  for(let i=0;i<data.length;i+=8){
    packed[i]=Math.round(data[i]*16);
    packed[i+1]=Math.round(data[i+1]*16);
    for(let k=2;k<8;k++) packed[i+k]=Math.round(data[i+k]*(k===5||k===6?32767:1));
  }
  return {data:packed,indices:new Uint16Array(indices),skyEnd,leafEnd,dryCount};
}

const weatherVertex=`
attribute vec4 place, seed;
uniform vec2 center, crop;
uniform vec4 effects;
uniform float clock, breeze, low;
varying vec2 local;
varying vec4 color;
varying float kind;
void main(){
  vec2 p=place.xy/16.;
  local=place.zw;
  kind=seed.x;
  float phase=seed.y/32767., size=seed.z/32767.;
  float rain=effects.x, leaves=effects.y, night=effects.z, clouds=effects.w;
  float t=clock;
  color=vec4(0.);
  gl_Position=vec4(-3.,-3.,0.,1.);
  if(kind<.5){
    if(rain+night+clouds<.5) return;
    float shade=0.;
    if(clouds>.5){
      vec2 q=(p-vec2(24.,6.)*t*(.6+.4*breeze))*.012;
      float f=sin(q.x+.67*sin(q.y))+sin(q.y*1.35+q.x*.58)+.57*sin(2.32*q.x-q.y*1.74);
      shade=smoothstep(-.65,1.45,f);
    }
    float dusk=night*(.70+.08*p.y/1254.);
    float soft=rain*.28+shade*.31;
    float opacity=dusk+soft*(1.-dusk);
    vec3 tint=mix(vec3(.035,.115,.22),vec3(.012,.054,.185),night);
    color=vec4(tint*opacity,opacity);
  }else if(kind<1.5){
    if(leaves<.5 || seed.w<low) return;
    float cycle=phase+t*(.101+.064*size);
    float age=fract(cycle);
    float spin=t*(2.8+size*1.9)+phase*47.;
    float angle=.65*sin(spin)+phase*6.28;
    float path=age*(170.+size*145.);
    float gust=sin(1.36*(t-dot(p,vec2(.0036,.0009))));
    p+=vec2(path*.50*breeze+sin(spin*.62)*24.+gust*9.*breeze,
            path+sin(spin)*7.);
    // Foreshortening as each leaf rolls around its long axis.
    vec2 v=local*vec2(8.+4.*size,(4.5+2.*size)*(.24+.76*abs(cos(spin))));
    p+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v;
    float fade=smoothstep(0.,.1,age)*(1.-smoothstep(.79,1.,age));
    vec3 gold=mix(vec3(1.,.44,.068),vec3(.99,.88,.19),size);
    color=vec4(gold*(.86+.16*cos(spin)),fade);
  }else if(kind<2.5){
    if(rain<.5) return;
    // A drop approaches its impact point, then expands into a short-lived ring.
    float cycle=phase+t*(.88+.42*size);
    float age=fract(cycle);
    p.x=mod(p.x+floor(cycle)*371.+120.,1470.)-120.;
    float fall=max(0.,1.-age/.74)*258.;
    float drift=.045+.17*breeze;
    p-=vec2(drift,1.)*fall;
    if(age<.74){
      float streak=local.y*(5.+size*6.);
      p+=vec2(local.x*(.72+size*.41)+streak*drift,streak);
      color=vec4(.80,.94,1.,(.36+.44*size)*smoothstep(0.,.06,age));
    }else{
      kind=5.;
      float r=(age-.74)/.26;
      p+=local*vec2(1.,.54)*(2.+10.*r);
      color=vec4(.87,.97,1.,.76*(1.-r));
    }
  }else{
    if(night<.5 || seed.w<low) return;
    float pulse=1.;
    float radius=26.;
    if(kind<3.5){
      float a=phase*43.+t*(.7+size*.36);
      p+=vec2(26.*sin(a)+8.*sin(2.38*a),18.*cos(a*.77)+7.*sin(2.14*a));
      pulse=.12+.88*smoothstep(-.54,.86,sin(4.8*a+phase*19.));
      radius=(12.+size*12.)*(.69+.31*pulse);
    }
    p+=local*radius;
    color=vec4(1.,.96,.29,pulse);
  }
  gl_Position=vec4((p/1254.-center)*vec2(2.,-2.)/crop,0.,1.);
}`;

const weatherFragment=`
precision highp float;
uniform sampler2D banks;
uniform vec2 center, crop;
uniform vec2 viewport;
varying vec2 local;
varying vec4 color;
varying float kind;
void main(){
  if(kind<.5){ gl_FragColor=color; return; }
  float a=color.a;
  vec3 rgb=color.rgb;
  if(kind<1.5){
    float edge=1.-local.x*local.x-abs(local.y);
    a*=smoothstep(.0,.22,edge);
    rgb*=.63+.37*smoothstep(.12,.26,edge);
    rgb+=.2*(1.-smoothstep(.0,.11,abs(local.y)));
    rgb*=local.y<0.?1.:.85;
  }else if(kind<2.5){
    a*=(1.-abs(local.x))*(.55+.45*local.y);
  }else if(kind>4.5){
    vec2 uv=center+(gl_FragCoord.xy/viewport-.5)*vec2(crop.x,-crop.y);
    float line=1.-smoothstep(.035,.19,abs(length(local)-.78));
    a*=line*smoothstep(.07,.14,texture2D(banks,uv).g);
  }else{
    float d=dot(local,local);
    float halo=max(0.,1.-sqrt(d));
    if(kind<3.5){
      float core=1.-smoothstep(.002,.026,d);
      a*=min(1.,core+.53*halo*halo+.37*exp(-23.*d));
      rgb+=core*vec3(.0,.05,.54);
    }else{
      a*=halo*halo*.84;
      rgb=vec3(1.,.61,.18);
    }
  }
  gl_FragColor=vec4(rgb*a,a);
}`;

// Reuse the river's camera and shoreline sampler. Colors are premultiplied.
function makeWeather(gl,link){
  const program=link(weatherVertex,weatherFragment,['place','seed']);
  const uniform=name=>gl.getUniformLocation(program,name);
  const center=uniform('center'),crop=uniform('crop'),viewport=uniform('viewport');
  const effects=uniform('effects'),time=uniform('clock'),breeze=uniform('breeze'),low=uniform('low');
  gl.useProgram(program);
  gl.uniform1i(uniform('banks'),1);
  const mesh=weatherMesh();
  const vertices=gl.createBuffer(), faces=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  const total=mesh.indices.length, dry=mesh.dryCount, sky=mesh.skyEnd, leaves=mesh.leafEnd;
  const lite=dry+Math.floor((total-dry)/12)*6;
  return {
    draw(s){
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
      gl.vertexAttribPointer(0,4,gl.SHORT,false,16,0);
      gl.vertexAttribPointer(1,4,gl.SHORT,false,16,8);
      gl.uniform2f(center,s.u,s.v);
      gl.uniform2f(crop,s.cx,s.cy);
      gl.uniform2f(viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.uniform4f(effects,s.rain,s.leaves,s.flies,s.clouds);
      gl.uniform1f(time,s.time);
      gl.uniform1f(breeze,s.wind);
      gl.uniform1f(low,s.low?1:0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      const first=s.clouds || s.rain || s.flies ? 0 : sky;
      const end=s.rain ? (s.low?lite:total) : s.flies ? dry : s.leaves ? leaves : sky;
      gl.drawElements(gl.TRIANGLES,end-first,gl.UNSIGNED_SHORT,first*2);
      gl.disable(gl.BLEND);
    },
    destroy(){
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(faces);
      gl.deleteProgram(program);
    }
  };
}
