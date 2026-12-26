// The strip carries a smooth local frame. The blue channel of the tile is a periodic Voronoi ridge.
const vertexSource = `
attribute vec2 position;
attribute vec4 channel;
attribute vec2 shore;
varying vec2 bankX;
uniform vec2 crop, center;
uniform float clock, wind;
varying vec2 uv;
varying vec4 frame;
void main() {
  uv=position;
  frame=channel;
  bankX=shore;
  vec2 projected=uv;
  if(wind>0.) {
    vec2 p=uv*1254.;
    float pin=channel.x, reach=channel.y, height=channel.z, flexibility=channel.w;
    // A broad gust crosses the map, followed by smaller oscillations at the tips.
    float travel=clock-dot(p,vec2(.0036,.0009));
    float gust=.62+.25*sin(1.36*travel)+.13*sin(2.28*travel+.7);
    float branch=sin(2.54*travel-.65*height+.28*reach);
    float leaf=sin(5.8*travel+.056*p.y-.043*p.x)+.44*sin(8.4*travel+.112*p.x+.08*p.y);
    float force=wind*pin*flexibility*gust;
    // Rotate a branch about its joint, then pitch the leaf tips towards the camera.
    float angle=force*(.010+.023*branch);
    vec2 lever=vec2(86.*reach,-38.-68.*height);
    vec2 bent=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*lever-lever;
    float pitch=.14*leaf*force;
    vec3 tip=vec3(.85*leaf*force,8.*(1.-cos(pitch)),8.*sin(pitch));
    projected+=(bent+vec2(tip.x,tip.y-.68*tip.z))/1254.;
    frame=vec4(pin,1.+.26*sin(pitch)+.018*force*branch,0.,0.);
  }
  gl_Position=vec4((projected-center)*vec2(2.,-2.)/crop,0.,1.);
}`;

const fragmentSource = `
precision highp float;
varying vec2 uv;
varying vec4 frame;
uniform sampler2D bed, banks, tile;
uniform float clock, wind;
uniform vec3 touchWave;
uniform int mode;
uniform bool economy, reflection;
varying vec2 bankX;

vec2 flowNoise(vec2 st, float speed) {
  vec2 q=st-vec2(0.,clock*speed);
  vec2 a=texture2D(tile,q/vec2(190.,320.)).rg;
  vec2 b=texture2D(tile,q/vec2(152.,130.)+vec2(.027,-.012)*clock+.42).gr;
  return (a-.5)+.62*(b-.5);
}

void main(){
  if(wind>0.){
    vec3 leaves=texture2D(bed,uv).rgb;
    float alpha=smoothstep(.0,.23,frame.x);
    gl_FragColor=vec4(leaves*frame.y*alpha,alpha);
    return;
  }
  vec3 map=texture2D(banks,uv).rgb;
  float edge=map.g*42.-3.;
  if(edge< -1.5) discard;
  float mask=smoothstep(-1.5,1.5,edge);
  vec2 p=uv*1254.;
  float side=(p.x-frame.x)/frame.y;
  vec2 st=vec2(side*192.,2.*(frame.z+frame.w*clamp(side,-1.1,1.1)));
  float band=clamp(8.-(frame.y*2.-126.)*.026-4.4*side*side,0.,8.);
  float lo=floor(band);
  float blend=smoothstep(0.,1.,fract(band));
  float speed=3.8*pow(1.55,lo);
  vec2 slope=mix(flowNoise(st,speed),flowNoise(st,speed*1.55),blend)*map.b;
  float depth=map.r;
  if(mode==2) {
    vec2 lines=abs(fract((st-vec2(0.,clock*52.))/vec2(48.,60.)+.5)-.5);
    vec3 field=mix(vec3(.04,.23,.33),vec3(.05,.68,.72),band/8.);
    field=mix(field,vec3(.78,.96,1.),1.-smoothstep(.008,.039,lines.x));
    field=mix(field,vec3(1.,.87,.48),1.-smoothstep(.01,.04,lines.y));
    gl_FragColor=vec4(field*mask,mask);
    return;
  }
  vec2 delta=(p-touchWave.xy)*vec2(1.,1.36);
  float radius=length(delta);
  float crest=radius-touchWave.z*128.;
  float pulse=sin(crest*.29)*exp(-.002*crest*crest)*max(0.,1.-touchWave.z*.61);
  slope+=delta/max(1.,radius)*pulse*.46;
  float moving=mode==1?0.:1.;
  slope*=moving;
  vec2 offset=slope*5.*smoothstep(0.,7.,edge);
  vec3 stone=texture2D(bed,uv+offset/1254.).rgb;
  vec3 blue=mix(vec3(.23,.70,.75),vec3(.045,.32,.60),depth);
  vec3 water=mix(stone*vec3(.64,.96,1.),blue,.26+.53*depth);
  // A broad, pale sky reflection sits above the riverbed.
  float sky=texture2D(tile,p/360.+slope*.08).r;
  water+=vec3(.28,.54,.64)*depth*smoothstep(.34,.82,sky)*.42;
  if(reflection){
    // Project towards the nearest bank and up the painted scene. Attenuate
    // before the middle of the stream so opposite images never meet.
    float east=step(.5*(bankX.x+bankX.y),p.x);
    float shore=mix(bankX.x,bankX.y,east);
    float d=abs(p.x-shore);
    vec2 samplePoint=vec2(shore+(east*2.-1.)*.78*d,p.y-d*1.23);
    samplePoint+=vec2(3.,6.)*slope;
    vec3 reflected=texture2D(bed,samplePoint/1254.).rgb;
    float reach=min(99.,(bankX.y-bankX.x)*.48);
    float reflectedLight=(1.-smoothstep(5.,reach,d))*smoothstep(.0,8.,edge)*map.b;
    reflectedLight*=smoothstep(0.,15.,samplePoint.y);
    vec3 tinted=reflected*vec3(.72,.90,.9)+vec3(.0,.08,.18);
    water=mix(water,tinted,.53*reflectedLight);
  }
  if(mode!=1) {
    vec2 bend=texture2D(tile,p/170.+clock*vec2(.021,-.029)).gr-.5;
    float caustic=texture2D(tile,(p*vec2(2.,2.76)+bend*20.+slope*10.)/475.).b;
    float third=texture2D(tile,p/vec2(77.,35.)+clock*vec2(.07,-.165)).g-.5;
    float peaks=dot(slope,vec2(.40,.7))+.95*third;
    float glint=smoothstep(.27,.51,peaks)*map.b;
    float froth=1.-smoothstep(0.,max(1.,2.5+bend.y*5.+third*4.),edge);
    froth+=.44*(1.-smoothstep(1.5,11.,edge))*smoothstep(-.05,.26,third+bend.x);
    water+=vec3(.59,.94,1.)*caustic*(.46+.58*bend.x)*(1.-.58*depth)*map.b;
    water+=slope.y*.10+vec3(.85,1.,1.)*(glint*.8+.42*max(0.,pulse));
    water=mix(water,vec3(.93,1.,1.),clamp(froth*(.74+third),0.,1.));
    if(!economy){
      float fine=texture2D(tile,st/vec2(110.,155.)-vec2(0.,clock*.22)+slope*.035).r;
      water+=smoothstep(.62,.87,fine)*map.b*(.12+.26*glint);
    }
  }
  gl_FragColor=vec4(min(water,vec3(1.))*mask,mask);
}`;

function section(y) {
  const s=river.stations;
  let i=0;
  while(i<s.length-2 && s[i+1][0]<y) i++;
  const a=s[i], b=s[i+1], before=s[Math.max(0,i-1)], after=s[Math.min(s.length-1,i+2)];
  const h=b[0]-a[0], t=(y-a[0])/h;
  function cubic(k) {
    const left=(b[k]-before[k])/(b[0]-before[0]);
    const right=(after[k]-a[k])/(after[0]-a[0]);
    return a[k]+(b[k]-a[k])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*left-t*right);
  }
  return [cubic(1),cubic(2)];
}

// Intersect the two banks once at startup. The same bounds narrow the triangle
// strip, so land outside the channel incurs no water fragment work.
function bankLimits(y){
  const outline=river.outlines[0];
  let left=river.size,right=0;
  for(let i=0,j=outline.length-2;i<outline.length;j=i,i+=2){
    if((outline[i+1]>y)===(outline[j+1]>y)) continue;
    const t=(y-outline[j+1])/(outline[i+1]-outline[j+1]);
    const x=outline[j]+t*(outline[i]-outline[j]);
    left=Math.min(x,left);
    right=Math.max(x,right);
  }
  return [left,right];
}

function channelMesh() {
  const vertices=[];
  let x=river.stations[0][1], distance=0;
  const rows=[];
  for(let i=0;i<=256;i++) {
    const y=i/256;
    const row=section(y*river.size);
    if(i) distance+=Math.hypot(river.size/256,row[0]-x);
    x=row[0];
    // Project the transverse offset onto a smoothed tangent. Bound its derivative
    // by arc length in both directions so even the inside bend never folds back.
    const a=Math.max(0,y*river.size-55), b=Math.min(river.size,y*river.size+55);
    const dx=section(b)[0]-section(a)[0];
    rows.push({y,x,width:row[1],distance,tilt:row[1]*dx/Math.hypot(dx,b-a)});
  }
  function limit(row,other){
    const change=.68*Math.abs(row.distance-other.distance);
    row.tilt=Math.max(other.tilt-change,Math.min(other.tilt+change,row.tilt));
  }
  for(let i=1;i<rows.length;i++) limit(rows[i],rows[i-1]);
  for(let i=rows.length-2;i>=0;i--) limit(rows[i],rows[i+1]);
  for(const row of rows){
    const [left,right]=bankLimits(row.y*river.size);
    for(const edge of [left-24,right+24]){
      vertices.push(edge/river.size,row.y,row.x,row.width,row.distance,row.tilt,left,right);
    }
  }
  return new Float32Array(vertices);
}

function makeWater(canvas,images) {
  const gl=canvas.getContext('webgl',{antialias:false,depth:false,alpha:true,premultipliedAlpha:true});
  if(!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE)<river.size) throw Error('WebGL unavailable');
  function link(vertex,fragment,attributes){
    const program=gl.createProgram();
    function compile(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,vertex);
    compile(gl.FRAGMENT_SHADER,fragment);
    attributes.forEach((name,i)=>gl.bindAttribLocation(program,i,name));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  const program=link(vertexSource,fragmentSource,['position','channel','shore']);
  const weather=makeWeather(gl,link);
  gl.useProgram(program);
  const buffer=gl.createBuffer(), mesh=channelMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'position');
  const channel=gl.getAttribLocation(program,'channel');
  gl.enableVertexAttribArray(position);
  gl.enableVertexAttribArray(channel);
  function bind(source){
    gl.bindBuffer(gl.ARRAY_BUFFER,source);
    const stride=source===buffer?32:24;
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,stride,0);
    gl.vertexAttribPointer(channel,4,gl.FLOAT,false,stride,8);
  }
  const foliage=foliageMesh(), leaves=gl.createBuffer(), triangles=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,leaves);
  gl.bufferData(gl.ARRAY_BUFFER,foliage.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,foliage.indices,gl.STATIC_DRAW);
  const count=foliage.indices.length;
  const uniform=name=>gl.getUniformLocation(program,name);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  const textures=images.map((image,i)=>{
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const wrap=i===2?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    gl.uniform1i(uniform(['bed','banks','tile'][i]),i);
    return texture;
  });
  if(gl.getError()!==gl.NO_ERROR) throw Error('Texture upload failed');
  const center=uniform('center'), crop=uniform('crop'), time=uniform('clock'), mode=uniform('mode');
  const reflection=uniform('reflection');
  const wind=uniform('wind'), wave=uniform('touchWave'), economy=uniform('economy');
  return {
    draw(s){
      gl.useProgram(program);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1i(reflection,s.mode===0 && s.reflection?1:0);
      gl.uniform2f(center,s.u,s.v);
      gl.uniform2f(crop,s.cx,s.cy);
      gl.uniform1f(time,s.time);
      gl.uniform1i(mode,s.mode);
      gl.uniform1i(economy,s.low);
      gl.uniform3f(wave,s.x,s.y,s.time-s.start);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if(s.mode===0 && s.wind){
        bind(leaves);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles);
        gl.uniform1f(wind,s.wind===1?1.:1.85);
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      }
      bind(buffer);
      gl.uniform1f(wind,0);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2,2,gl.FLOAT,false,32,24);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,mesh.length/8);
      gl.disableVertexAttribArray(2);
      if(s.mode===0 && (s.rain || s.leaves || s.flies || s.clouds)) weather.draw(s);
    },
    destroy(){
      weather.destroy();
      textures.forEach(t=>gl.deleteTexture(t));
      gl.deleteBuffer(leaves);
      gl.deleteBuffer(triangles);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
}
