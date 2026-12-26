'use strict';
const Flight = (function () {
  // 400 × 777 playfield. For each fox: balloon x, y, optional horizontal drift.
  const levels = [
    {foxes:[[200,95],[71,159],[329,159],[200,211]],
      stars:[[200,326]], pads:[[72,382,.52],[328,382,-.52]]},
    {foxes:[[70,106],[155,159],[245,159],[330,106]],
      barrels:[[111,211],[200,248],[289,211]], boxes:[[140,344],[260,344]]},
    {foxes:[[102,108,41],[298,108,41],[91,247,-41],[309,247,-41]],
      pads:[[60,410,.65],[340,410,-.65]], boxes:[[177,278],[223,278]],stars:[[127,360],[273,360]]},
    {foxes:[[60,122],[200,94],[340,122],[109,255],[291,255]],
      boxes:[[129,195],[271,195],[200,365]],pads:[[55,376,.82],[345,376,-.82]],stars:[[200,238]]},
    {foxes:[[58,101,24],[200,114,-42],[342,101,24],[70,278,37],[330,278,37]],
      boxes:[[177,326],[223,326]],barrels:[[91,213],[309,213]],stars:[[200,231]],pads:[[70,408,.55],[330,408,-.55]]},
    {foxes:[[54,100],[200,99],[346,100],[54,240],[200,240],[346,240]],
      stars:[[200,391]],boxes:[[125,273],[275,273]],barrels:[[54,198],[346,198]],pads:[[55,392,.68],[345,392,-.68]]},
    {foxes:[[85,89,41],[285,89,41],[115,211,-40],[315,211,-40],[85,324,39],[285,324,39]],
      pads:[[55,450,.72],[345,450,-.72]],stars:[[200,275]],barrels:[[200,165]],boxes:[[177,401],[223,401]]},
    {foxes:[[48,100],[150,100],[250,100],[352,100],[99,243,39],[200,243,39],[301,243,39]],
      barrels:[[65,190],[200,190],[335,190]],boxes:[[152,330],[200,330],[248,330]],
      stars:[[92,409],[308,409]],pads:[[47,322,.63],[353,322,-.63]]},
    {foxes:[[96,87,40],[200,87,40],[304,87,40],[110,224,-39],[290,224,-39],[96,323,40],[200,323,40],[304,323,40]],
      barrels:[[96,174],[200,174],[304,174]],stars:[[200,253]],pads:[[62,424,.84],[338,424,-.84]],
      boxes:[[151,412],[249,412]]},
    // 10–12: angled lanes and consecutive springboards.
    {foxes:[[56,95],[139,95],[262,95],[345,95],[92,246],[308,246]],
      barrels:[[96,187],[304,187]],boxes:[[176,265],[224,265]],
      pads:[[62,408,.86],[338,408,-.86]],stars:[[200,350]]},
    {foxes:[[66,101],[150,101],[84,245],[316,105],[316,204],[316,303]],
      barrels:[[99,192]],stars:[[316,400]],pads:[[46,376,.79],[164,236,-.49]],
      boxes:[[216,320],[216,368],[216,416]]},
    {foxes:[[65,100],[200,100],[335,100],[65,225],[200,225],[335,225],[200,325]],
      stars:[[61,325],[339,325]],barrels:[[131,179],[269,179]],pads:[[128,436,-.52],[272,436,.52]],
      boxes:[[200,411]]},
    // 13–16: moving cover. A box's third coordinate is signed travel in each direction.
    {foxes:[[65,111],[150,111],[250,111],[335,111],[90,255],[310,255]],
      barrels:[[101,197],[299,197]],boxes:[[200,367,135]],stars:[[200,278]]},
    {foxes:[[64,100,22],[198,100,-32],[336,100,22],[110,258,-40],[290,258,-40],[201,354]],
      barrels:[[95,188],[305,188]],stars:[[200,222]],
      boxes:[[106,423,52],[294,423,-52]],pads:[[42,366,.85],[358,366,-.85]]},
    {foxes:[[48,104],[127,104],[273,104],[352,104],[55,253],[345,253],[200,283]],
      barrels:[[83,199],[317,199]],boxes:[[145,202],[255,202],[200,415,143]],
      pads:[[105,347,.19],[295,347,-.19]]},
    {foxes:[[75,94,27],[200,94,27],[325,94,27],[109,235,-49],[291,235,-49],[80,331],[320,331]],
      stars:[[200,340]],barrels:[[69,182],[331,182]],
      boxes:[[124,442,44],[276,442,-44],[200,258]]},
    // 17–19: mixed formations with two independent attack routes.
    {foxes:[[55,90],[128,90],[269,90],[345,90],[90,231],[290,231],[174,325],[255,325]],
      barrels:[[96,180],[302,180],[238,260]],stars:[[56,360]],
      boxes:[[178,178],[224,178],[200,420,136]],pads:[[344,362,-.87]]},
    {foxes:[[62,96,21],[200,96,-31],[338,96,21],[62,222,-21],[200,222,31],[338,222,-21],
        [62,340,21],[200,340,-31],[338,340,21]],
      barrels:[[130,171],[270,171],[130,300],[270,300]],stars:[[200,437]],
      boxes:[[84,437,42],[316,437,-42]]},
    {foxes:[[49,92],[124,92],[276,92],[351,92],[200,153,42],[81,245],[319,245],[130,339],[270,339]],
      barrels:[[79,185],[321,185],[200,283]],boxes:[[144,239],[256,239],[200,415,95]],
      pads:[[43,438,.44],[357,438,-.44]],stars:[[43,347],[357,347]]},
    {boss:true,foxes:[],barrels:[[78,365],[322,365]],stars:[[200,382]],
      pads:[[48,445,.48],[352,445,-.48]]}
  ];
  const dt=1/120, gravity=215, anchor=601;
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  function create(index) {
    const level=levels[index], scale=index<4 ? .55 : .49;
    const targets=level.foxes.map(([x,y,drift],id)=>({
      id,x,y,base:x,drift:drift||0,scale,color:id%3
    }));
    const props=[];
    for(const type of ['stars','pads','boxes','barrels']){
      for(const [x,y,param] of level[type]||[]) {
        const prop={type,x,y,angle:type==='pads' ? param : 0};
        if(type==='boxes' && param) Object.assign(prop,{base:x,drift:param});
        props.push(prop);
      }
    }
    const boss=level.boss ? {hp:6,x:200,y:250,phase:0,cooldown:1.25,shield:0,
      spikes:[{x:130,y:327,vx:24},{x:270,y:327,vx:-24}]} : null;
    return {index,targets,props,boss,total:targets.length,available:[0,1,2],kind:0,
      time:0,missed:false,stage:'ready',birds:[],used:false,events:[],delay:0,stars:0,
      combo:0,bestCombo:0};
  }
  function aim(dx,dy) {
    const angle=clamp(Math.atan2(-dx*.78,Math.max(1,dy)),-1.05,1.05);
    const power=Math.min(1,Math.hypot(dx,dy)/88);
    const speed=132+power*408;
    return {x:200-61*power*Math.sin(angle), y:anchor+59*power*Math.cos(angle),
      vx:speed*Math.sin(angle),vy:-speed*Math.cos(angle),power,valid:dy>=12};
  }
  function touches(t,b,r) {
    const dx=t.x-b.x,dy=t.y-b.y;
    return Math.hypot(dx,dy)<=34*t.scale+r || Math.hypot(dx,dy+74*t.scale)<=31*t.scale+r;
  }
  const remaining=s=>s.boss?s.boss.hp:s.targets.length;
  function moveBoss(k) {
    if(!k.hp) return;
    const fast=k.hp<=3;
    k.phase+=dt*(fast?2.23:1.36);
    k.x=200+64*Math.sin(k.phase);
    k.y=250+6*Math.sin(k.phase*2);
    k.shield=Math.max(0,k.shield-dt);
    k.cooldown-=dt;
    if(k.cooldown<=0) {
      for(const side of [-1,1]) k.spikes.push({x:k.x+side*71,y:k.y+29,vx:-side*25});
      k.cooldown=fast?1.14:1.86;
    }
    for(const p of k.spikes) {
      p.x+=p.vx*dt;
      p.y+=(fast?165:128)*dt;
    }
    k.spikes=k.spikes.filter(p=>p.y<472);
  }
  function damage(s,amount,critical) {
    const k=s.boss;
    if(!k.hp || k.shield) return;
    // The phase change briefly shields the ship from simultaneous split hits.
    const loss=Math.min(amount,k.hp>3?k.hp-3:k.hp);
    k.hp-=loss;
    s.combo+=loss;
    s.bestCombo=Math.max(s.bestCombo,s.combo);
    s.events.push({type:'hurt',x:k.x,y:k.y,loss,critical,hp:k.hp});
    if(k.hp===3) {
      k.shield=.5;
      k.cooldown=.35;
    } else if(!k.hp) {
      k.spikes=[];
      s.events.push({type:'blast',x:k.x,y:k.y-48,radius:139});
    }
  }
  function intercept(s,b) {
    const k=s.boss;
    for(const p of k.spikes) {
      if(Math.hypot(b.x-p.x,b.y-p.y)>b.r+16) continue;
      k.spikes.splice(k.spikes.indexOf(p),1);
      s.events.push({type:'spike',x:p.x,y:p.y});
      if(!b.hot) {
        if(b.kind===2) blast(s,b,115);
        b.blocked=b.done=true;
        return;
      }
      break;
    }
    if(Math.hypot((b.x-k.x)/(99+b.r),(b.y-k.y+12)/(47+b.r))>1) return;
    const gem=Math.abs(b.x-k.x)<=28 && b.y>=k.y-25;
    if(b.kind===2) blast(s,b,115,gem);
    else damage(s,1+Number(b.hot)+Number(gem),gem);
    b.done=true;
  }
  function moveTargets(s) {
    if(s.boss) moveBoss(s.boss);
    const offset=Math.sin(s.time*(s.index>5?1.53:1.19));
    s.targets.forEach(t=>{t.x=t.base+t.drift*offset;});
    const shift=Math.sin(s.time*1.8);
    for(const p of s.props) if(p.drift) p.x=p.base+p.drift*shift;
  }
  function chick(kind,p) {
    return Object.assign({kind,r:15,age:0,trail:[],phase:0,hot:false},p);
  }
  function fire(s,p) {
    if(!p.valid || s.stage!=='ready' || s.available.indexOf(s.kind)<0) return;
    s.stage='air';
    s.combo=0;
    s.used=false;
    s.available.splice(s.available.indexOf(s.kind),1);
    s.birds=[chick(s.kind,p)];
    s.events.push({type:'launch'});
  }
  function hit(s,t) {
    s.targets.splice(s.targets.indexOf(t),1);
    s.combo++;
    s.bestCombo=Math.max(s.bestCombo,s.combo);
    s.events.push({type:'hit',x:t.x,y:t.y,scale:t.scale,color:t.color,combo:s.combo});
  }
  function remove(s,p) {
    s.props.splice(s.props.indexOf(p),1);
    s.events.push({type:p.type,x:p.x,y:p.y});
  }
  // Queue barrels after removing them, so a chain can never trigger the same one twice.
  function blast(s,origin,radius,gem=false) {
    const queue=[{x:origin.x,y:origin.y,radius}];
    for(const center of queue) {
      s.events.push({type:'blast',x:center.x,y:center.y,radius:center.radius});
      if(s.boss) {
        const k=s.boss;
        const within=(p,r)=>Math.hypot(p.x-center.x,p.y-center.y)<=center.radius+r;
        k.spikes=k.spikes.filter(p=>!within(p,16));
        if(within(k,57)) {
          const direct=center===queue[0] && gem;
          damage(s,center.radius===103?1:direct?3:2,direct);
        }
      }
      for(const t of s.targets.slice()) if(touches(t,center,center.radius)) hit(s,t);
      for(const p of s.props.slice()) {
        if(p.type!=='boxes' && p.type!=='barrels') continue;
        if(Math.hypot(center.x-p.x,center.y-p.y)>center.radius+16) continue;
        remove(s,p);
        if(p.type==='barrels') queue.push({x:p.x,y:p.y,radius:103});
      }
    }
  }
  function skill(s,point) {
    const b=s.birds[0];
    if(s.stage!=='air' || !b || s.used || !remaining(s)) return;
    s.used=true;
    s.events.push({type:'skill',x:b.x,y:b.y});
    if(!s.kind) {
      // Tap a fox for a new heading. Tapping below the action boosts straight ahead.
      const aimed=point && point.y<490 && Math.hypot(point.x-b.x,point.y-b.y)>12;
      const angle=aimed ? Math.atan2(point.x-b.x,b.y-point.y) : Math.atan2(b.vx,Math.max(200,-b.vy));
      b.vx=740*Math.sin(angle);
      b.vy=-740*Math.cos(angle);
      b.hot=true;
      b.r=20;
    } else if(s.kind===1) {
      b.r=12;
      b.vy=Math.min(-380,b.vy);
      for(const side of [-1,1]) {
        s.birds.push(Object.assign({},b,{vx:b.vx+side*253,phase:b.phase+side*.64,trail:[]}));
      }
    } else {
      blast(s,b,115);
      b.done=true;
    }
  }
  function interact(s,b,p) {
    const dx=Math.abs(b.x-p.x),dy=Math.abs(b.y-p.y);
    if(p.type==='pads'){
      if(b.pad===p || dx>23+b.r || dy>15+b.r) return;
      b.pad=p;
      b.x=p.x;b.y=p.y-19;
      b.vx=515*Math.sin(p.angle);b.vy=-515*Math.cos(p.angle);
      s.events.push({type:'pads',x:p.x,y:p.y});
    } else if(p.type==='stars'){
      if(Math.hypot(dx,dy)>b.r+24) return;
      remove(s,p);
      b.hot=true;
      b.vy=-580;
      b.r+=3;
    } else if(p.type==='boxes'){
      if(Math.hypot(Math.max(0,dx-20),Math.max(0,dy-20))>b.r) return;
      remove(s,p);
      if(b.kind===2) blast(s,b,115);
      if(!b.hot || b.kind===2) b.done=true;
    } else if(dx<=17+b.r && dy<=19+b.r){
      remove(s,p);
      blast(s,p,103);
      if(!b.hot || b.kind===2) b.done=true;
    }
  }
  function advance(s,b,preview) {
    if(b.done) return;
    if(!preview && b.age%2===0){
      b.trail.push({x:b.x,y:b.y});
      if(b.trail.length>11) b.trail.shift();
    }
    b.phase+=dt*(b.hot?39:b.age<38?34:b.vy<0?24:17);
    b.age++;
    b.x+=b.vx*dt;b.y+=b.vy*dt+gravity*dt*dt/2;b.vy+=gravity*dt;
    if((b.x<b.r && b.vx<0) || (b.x>400-b.r && b.vx>0)){
      b.vx*=-.91;b.x=clamp(b.x,b.r,400-b.r);
      s.events.push({type:'bounce',x:b.x,y:b.y});
    }
    if(b.pad && Math.hypot(b.x-b.pad.x,b.y-b.pad.y)>54) b.pad=null;
    for(const p of s.props.slice()) {
      if(s.props.indexOf(p)>=0) interact(s,b,p);
      if(b.done) return;
    }
    if(s.boss) intercept(s,b);
    for(const t of s.targets.slice()){
      if(!touches(t,b,b.r)) continue;
      if(b.kind===2) {blast(s,b,115);b.done=true;break;}
      hit(s,t);
      if(!b.hot) {b.done=true;break;}
    }
    if(b.y<32 || (b.vy>0 && b.y>678) || b.age>480) b.done=true;
  }
  // Use the same interactions as live flight, with private arrays for consumable items.
  function path(shot,s) {
    if(!shot.valid) return [];
    const sim=Object.assign({},s,{events:[],props:s.props.map(p=>p.drift?Object.assign({},p):p),
      targets:s.targets.map(t=>Object.assign({},t))});
    if(s.boss) sim.boss=Object.assign({},s.boss,{spikes:s.boss.spikes.map(p=>Object.assign({},p))});
    const b=chick(s.kind,shot), points=[];
    let distance=0;
    while(!b.done && remaining(sim)) {
      sim.time+=dt;moveTargets(sim);
      const count=remaining(sim);
      advance(sim,b,true);
      distance+=Math.hypot(b.vx,b.vy)*dt;
      const hit=count!==remaining(sim);
      if(hit || b.blocked || distance>=17) {
        const critical=hit && sim.boss && sim.events.some(e=>e.type==='hurt' && e.critical);
        points.push({x:b.x,y:b.y,hit,hot:b.hot,critical,blocked:b.blocked});
        distance=0;
      }
      if(b.y<55 || b.vy>0 && b.y>anchor) break;
    }
    return points;
  }
  function tick(s) {
    s.time+=dt;
    moveTargets(s);
    if(s.stage==='settle'){
      s.delay-=dt;
      if(s.delay>0) return;
      if(!remaining(s)){
        s.stars=s.missed?1:(s.available.length?3:2);
        s.stage='won';
      } else if(s.available.length) {
        s.kind=s.available[0];s.stage='ready';
      } else s.stage='lost';
      return;
    }
    if(s.stage!=='air') return;
    s.birds.forEach(b=>advance(s,b,false));
    s.birds=s.birds.filter(b=>!b.done);
    if(!s.birds.length || !remaining(s)) {
      s.birds=[];
      s.stage='settle';
      if(!s.combo) s.missed=true;
      s.delay=remaining(s) ? .35 : .88;
    }
  }
  return {create,levels,anchor,dt,aim,path,fire,skill,tick};
})();
if(typeof module!=='undefined') module.exports=Flight;
