'use strict';
// Same ids as Coast. The nine source tiles are mirrored independently.
// World distances control grain size, regardless of the width of a road.
const routeShader=`
  uniform sampler2D routeMap;
  uniform vec2 routeLoaded;
  vec3 sampleRoute(float id,vec2 uv){
    vec2 cell=vec2(mod(id-7.,3.),floor((id-7.)/3.));
    vec2 t=abs(fract(.5*uv)*2.-1.);
    if(routeLoaded.x<.5)return id==9.?vec3(.86,.92,.98):id==10.?vec3(.26,.62,.85):
      id==7.?vec3(.29,.33,.37):id==8.?vec3(.54,.56,.6):vec3(.65,.51,.42);
    return texture2D(routeMap,(cell+.012+.976*t)/3.).rgb;
  }
  // Distort the reflected rider with short ripples only where water pools.
  vec3 reflectedPose(vec3 colour,vec2 tilt,float strength){
    if(reflected<.5)return colour;
    vec3 image=texture2D(mirrorMap,gl_FragCoord.xy/size+tilt).rgb;
    float mask=smoothstep(.01,.075,max(image.r,max(image.g,image.b)));
    return mix(colour,image*vec3(.87,.94,1.),mask*strength);
  }
  vec3 routeMaterial(vec4 m){
    vec2 p=m.xy;
    float id=floor(m.z+.5);
    if(id==33.){
      float edge=abs(p.y);
      float blade=sin(3.14159*pow(p.x,.82));
      float split=fract((p.x-.11*edge)*26.);
      if(edge>blade || (edge>.19 && split<.27*edge))discard;
      return mix(vec3(.13,.29,.12),vec3(.51,.71,.22),.28+.52*split+.19*p.y)*m.w;
    }
    if(id>28.5){
      if(routeLoaded.y<.5)discard;
      vec2 cell=vec2(mod(id-29.,2.),floor((id-29.)*.5));
      vec2 uv=(cell+.012+.976*p)*.5;
      vec4 tree=texture2D(plants,vec2(uv.x,.5+.5*uv.y));
      if(tree.a<.39)discard;
      return tree.rgb*m.w;
    }
    if(id==13. || id==28.){
      vec3 pane=sampleRoute(13.,p/13.);
      if(id==28.)return pane*vec3(.53,.42,.86)+vec3(.61,.24,.32)*smoothstep(.48,.86,pane.g);
      return pane*vec3(1.03,1.16,1.22)+vec3(.07,.105,.12);
    }
    if(id==14.)return sampleRoute(14.,p/2.3)*m.w;
    if(id==12.)return sampleRoute(12.,p/8.)*vec3(1.12,.98,.87)*m.w;
    if(id==21.)return (sampleRoute(10.,p/8.)*vec3(.71,1.19,1.37)+vec3(.09,.22,.32))*m.w;
    if(loaded.x<.5){
      if(id==20.)return vec3(.31,.49,.19)*m.w;
      if(id==22.)return vec3(.48,.51,.53)*m.w;
      if(id==16. || id==17. || id==23. || id==25.)return vec3(.69,.47,.28)*m.w;
    }
    if(id==22.)return tile(p/8.,vec2(0.,1.))*m.w;
    if(id==20.)return tile(p/2.,vec2(1.,0.))*m.w*vec3(1.12,1.23,1.1);
    if(id==27.)return surface(vec3(0.),vec3(p*.25,0.));
    // Shift the mirrored tile centre away from the racing line.
    vec2 uv=p+vec2(1.26+.18*sin(p.y*.785398),.31*p.x);
    vec3 base;
    if(id==7. || id==18.)base=sampleRoute(7.,uv/2.)*1.24;
    else if(id==8. || id==26.)base=sampleRoute(8.,(p+vec2(1.56,.4))/4.)*vec3(.91,.99,1.08);
    else if(id==9.)base=sampleRoute(9.,uv/4.)*vec3(.91,.98,1.06);
    else if(id==10.)base=sampleRoute(10.,uv/4.)*vec3(.85,1.25,1.49)+vec3(.045,.08,.18);
    else if(id==11.)base=sampleRoute(11.,p/2.);
    else if(id==15. || id==24.)base=sampleRoute(15.,uv/2.)*(id==15.?vec3(1.17,1.01,1.):vec3(1.03,.91,1.18));
    else if(id==19.)base=vec3(.29,.59,.72);
    else {
      base=tile(uv/4.,vec2(0.));
      if(id==17.)base*=vec3(1.23,.86,.61);
      if(id==16.)base*=vec3(1.18,1.21,1.14);
      if(id==23.)base*=vec3(1.24,.9,.66);
    }
    vec4 field=texture2D(reliefMap,p*.125);
    vec4 rut=imprint(p);
    bool slab=id==8. || id==26.;
    bool hard=slab || id==7. || id==18. || id==11.;
    bool winter=id==9. || id==10.;
    float depth=hard?.14:id==10.?.26:.88;
    vec2 tilt=2.*field.rg-1.;
    tilt.x+=depth*(rut.g-rut.r);
    vec3 n=normalize(vec3(tilt,1.));
    float ao=occlusion();
    float rough=clamp(field.b+(hard?-.09:.09),.13,.98);
    float wave=sin(1.570796*p.y+sin(p.x*2.))+cos(2.159845*p.y+3.1*p.x);
    float film=smoothstep(-.37,1.38,wave+3.6*(field.a-.5));
    if(id==19.){
      float ripple=sin(13.*p.y+seconds*2.+1.4*sin(8.*p.x))*.5;
      vec2 chop=tilt+vec2(.12,ripple)*.32;
      vec3 sky=mix(vec3(.17,.37,.46),vec3(.68,.87,.94),clamp(.58+chop.x+wave*.082,0.,1.));
      vec3 bed=biome==10.?sampleRoute(8.,(p+vec2(1.56,.4))/4.):tile(uv/4.,vec2(0.));
      float edge=smoothstep(1.05,1.51,m.w);
      vec3 pool=mix(sky,bed,.12+.47*edge+.24*film);
      pool+=.18*smoothstep(.25,.47,chop.y);
      return reflectedPose(pool*ao,chop*.019,.83-.46*edge);
    }
    if(slab){
      vec2 dist=abs(fract(p*.25+.5)-.5);
      float joint=1.-smoothstep(.001,.006,min(dist.x,dist.y));
      base*=1.-.28*joint*(1.-smoothstep(7.,18.,length(ray)));
      if(id==26.)base*=1.-.22*film;
    }
    if(id==18.){
      rough*=.49-.35*film;
      vec3 signLight=mix(vec3(.04,.69,1.),vec3(1.,.05,.47),smoothstep(-.9,.9,p.x));
      float stripe=abs(p.x)+.31*tilt.y+.27*sin(1.570796*p.y);
      float glow=.21+.65*exp(-3.*abs(stripe-1.84))+.17*wave;
      vec3 night=base*vec3(.28,.31,.57)+signLight*glow*(.19+.57*film)*(1.-rough);
      return reflectedPose(night*ao*(1.-.44*rut.b),tilt*.017,.54*(1.-rough));
    }
    float shade;
    if(slab || id==17.){
      float shadow=sin(p.y*.392699+p.x*.27)+.41*cos(p.y*1.178097-.25*p.x);
      shade=smoothstep(.41,.77,shadow)*.75;
    }else if(biome==12.)shade=.24*film;
    else shade=canopy(p)*(id==7.?.58:.78);
    vec3 sunlight=mix(vec3(1.13,1.065,.96),vec3(.65,.74,.86),shade);
    if(winter) {
      sunlight=mix(vec3(1.07,1.09,1.1),vec3(.54,.68,.87),shade);
      if(biome==12.)sunlight*=vec3(.69,.87,1.08);
    }
    float wrap=dot(n,vec3(.72,.46,.41))-.41;
    float relief=1.+wrap*(hard?.34:.65)+.27*(field.a-.5);
    float shine=pow(max(0.,dot(n,normalize(vec3(.13,.08,1.)))),24.)*(1.-rough);
    if(id==10.){
      base+=vec3(.16,.26,.27)*(.3+.7*film);
      base+=vec3(.24,.31,.39)*rut.b;
      return reflectedPose((base*sunlight+.27*shine)*ao,tilt*.006,.65-.24*rough);
    }
    float track=1.-(hard?.23:winter?.18:.32)*rut.b+.21*depth*rut.a;
    if(id==9.)base=mix(base,vec3(.35,.59,.78),.5*rut.b);
    if(loaded.x>.5 && (id==23. || id==24. || id==25. || id==15.)){
      vec3 grass=tile(p*.5,vec2(1.,0.));
      base=mix(base,grass,smoothstep(2.16,2.86,abs(p.x)+.47*(grass.g-.3)+.65*(field.a-.45)));
    }
    return (base*relief*sunlight+vec3(1.,.95,.87)*shine*.115)*m.w*ao*track;
  }
`;
