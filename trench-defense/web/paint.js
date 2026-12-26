'use strict';
const field = document.querySelector('#field');
const gunLayer = document.querySelector('#gunView');
const pen = field.getContext('2d', {alpha:false});
const art = {};
function prepare() {
  Viewmodel.prepare();
  return Promise.all(['valley.jpg','ridge.jpg','infantry.png','prone.webp','stance.webp','faces.webp','supply.webp','supplies.webp','barrage.webp','turret.webp','maxim.png','fronts.jpg','gear.png'].concat(Forge.files).map(file => new Promise((resolve,reject) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = reject;
    art[file.split('.')[0]] = img;
    img.src = file;
  })));
}

let W, H, unit, shade, wound;
function resize(b) {
  W = field.clientWidth;
  H = field.clientHeight;
  Viewmodel.fit();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(2700000 / (W*H)));
  field.width = Math.round(W*dpr);
  field.height = Math.round(H*dpr);
  pen.setTransform(field.width/W, 0, 0, field.height/H, 0, 0);
  unit = clamp(H/820, .7, 1.5);
  b.aspect = W/H;
  b.padding = clamp(14/H, .012, .036);
  shade = pen.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#41130042');
  shade.addColorStop(.15,'#150e0400');
  shade.addColorStop(.69,'#150e0400');
  shade.addColorStop(1,'#170c0594');
  wound = pen.createRadialGradient(W/2,H/2,H*.12,W/2,H/2,Math.max(W,H)*.61);
  wound.addColorStop(0,'#e1240700');
  wound.addColorStop(1,'#e12407ee');
}

function disc(x,y,r,color) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x,y,r,0,Math.PI*2);
  pen.fill();
}
function line(x,y,tx,ty,color,width) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  pen.moveTo(x,y);
  pen.lineTo(tx,ty);
  pen.stroke();
}
function burst(x,y,r,spin) {
  pen.save();
  pen.translate(x,y);
  pen.rotate(spin);
  const glow = pen.createRadialGradient(0,0,0,0,0,r*1.4);
  glow.addColorStop(0,'#fffdd6');
  glow.addColorStop(.27,'#ffba28ed');
  glow.addColorStop(1,'#ff690000');
  disc(0,0,r*1.4,glow);
  for (let i=0; i<2; i++) {
    pen.beginPath();
    for (let n=0; n<24; n++) {
      const a = n*Math.PI/12, size = r*(n%2 ? .24 : .76 + .32*Math.sin(n*17));
      pen.lineTo(Math.sin(a)*size,Math.cos(a)*size);
    }
    pen.fillStyle = i ? '#fffef0' : '#ffbc38';
    pen.fill();
    r *= .64;
  }
  pen.restore();
}

const frames = [[45,12,337,644],[427,20,338,597],[822,22,329,633],
  [50,687,337,646],[438,683,263,650],[828,811,286,524]];
function tile(id,x,y,w,h) {
  const s=art.gear.width/3;
  pen.drawImage(art.gear,id%3*s,Math.floor(id/3)*s,s,s,x-w/2,y-h/2,w,h);
}
// Keep the same portrait through every stride, stance and close-up.
const faces=[{x:86,y:0},{x:314,y:0},{x:86,y:160},{x:314,y:160}];
function portrait(e) { return faces[e.id%faces.length]; }
function fieldPack(x,y,w) {
  pen.drawImage(art.faces,77,409,246,113,x-w/2,y,w,w*.46);
}
function uniform(e,x,top,w,h,bare,aiming) {
  const face=portrait(e);
  pen.save();
  pen.translate(x,top);
  pen.scale(w/126,h/158);
  if (aiming) {
    // Notch the portrait around the original rifle sights and hands.
    pen.beginPath();
    pen.moveTo(-65,0);pen.lineTo(65,0);pen.lineTo(65,130);
    pen.lineTo(19,105);pen.quadraticCurveTo(0,78,-19,105);
    pen.lineTo(-65,130);pen.closePath();pen.clip();
  }
  const start=bare?68:0;
  pen.drawImage(art.faces,face.x-63,face.y+start,126,158-start,-63,start,126,158-start);
  if (bare) hair();
  pen.restore();
}
function beforeStrike(b,e) {
  return b.focus?.shot.target===e && b.focus.age<Impact.strike;
}
function uncovered(b,e) {
  return e.bare && !(beforeStrike(b,e) && b.focus.shot.helmet);
}
function hair() {
  // Forehead meets the shaded eyebrows immediately below the old brim.
  const skin=pen.createLinearGradient(0,49,0,70);
  skin.addColorStop(0,'#763d21');skin.addColorStop(.5,'#b46a3b');skin.addColorStop(1,'#351908');
  pen.fillStyle=skin;
  pen.beginPath();pen.moveTo(-39,69);pen.lineTo(-35,44);
  pen.lineTo(35,44);pen.lineTo(39,69);pen.fill();
  const crop=pen.createLinearGradient(-29,29,8,65);
  crop.addColorStop(0,'#93663b');crop.addColorStop(.35,'#38291f');crop.addColorStop(1,'#160f0d');
  pen.fillStyle=crop;
  pen.beginPath();pen.moveTo(-42,78);
  pen.bezierCurveTo(-51,6,49,6,42,78);
  pen.lineTo(35,68);pen.lineTo(30,50);pen.lineTo(17,48);
  pen.lineTo(8,51);pen.lineTo(-24,49);pen.lineTo(-32,54);pen.lineTo(-36,70);
  pen.closePath();pen.fill();
}
// Tight crop, helmet center, and brim for each successive planted pose.
// Draw the sequence backwards when pushing up from the ground.
const planted=[
  [51,4,157,263,134,46],
  [300,30,165,243,389,75],
  [554,48,170,224,642,92],
  [38,303,174,194,131,347],
  [274,327,211,168,384,373],
  [519,352,238,139,640,402]
];
function changeStance(b,e,box,fall) {
  const i=clamp(Math.floor((e.low-.056)*6.48),0,5);
  const [sx,sy,sw,sh,hx,brim]=planted[i];
  const h=box.h*H,w=box.w*W;
  const left=-w*(hx-sx)/sw;
  pen.save();
  pen.translate(box.x*W,box.feet*H);
  pen.globalAlpha=(1-fall)*(.8+.2*e.depth+.2*(1-e.depth)*e.low);
  if (!e.launch) {
    pen.save();
    pen.scale(1,.16);
    disc(-w*.1,-h*.24,w*.53,'#28160791');
    pen.restore();
  }
  if (fall && !e.launch) {
    pen.rotate((e.id%2?1:-1)*fall*(1.43-1.29*e.low));
    pen.translate(0,h*fall*.24);
  }
  if (e.hurt && !beforeStrike(b,e)) pen.translate(-w*.025,h*.024);
  const bare=uncovered(b,e);
  const rim=-h+(brim-sy)*h/sh;
  const r=(28+i)*w/sw;
  fieldPack(0,-h+h*.052,w*.70);
  pen.save();
  if (bare) {
    pen.beginPath();
    pen.rect(-w,-h,2*w,h);
    pen.rect(-r,-h,2*r,h+rim);
    pen.clip('evenodd');
  }
  pen.drawImage(art.stance,sx,sy,sw,sh,left,-h,w,h);
  pen.restore();
  uniform(e,0,-h,r*2.28,(rim+h)*2.02,bare,false);
  pen.restore();
}

function scuff(e,box) {
  const {clock,land,stand}=e.dive;
  const t=clock>=stand?clock-stand:clock-land;
  if (t<0 || t>.29) return;
  const w=box.w*W;
  pen.save();
  pen.translate(box.x*W,box.feet*H);
  pen.scale(1,.41);
  pen.globalAlpha=.45*(1-t/.29);
  for (let i=0;i<6;i++){
    const x=(i%2?1:-1)*w*(.16+t*(.64+i*.28));
    disc(x,-w*t*(1+i%3*.5),w*(.075+t*.48),'#c29763');
  }
  pen.restore();
}

// Each 296 × 174 crop is centered on the helmet. Keep the rifle on the
// same shoulder through reach, pull, raising the stock and aiming.
function crawl(b,e,box,fall) {
  const aiming=e.flash || (e.warning && e.warning<.68);
  const col=aiming || (!e.warning && Math.floor(e.phase)%2);
  const sx=col?356:20,sy=e.flash || e.warning?254:30;
  const w=box.w*W,h=box.h*H;
  const rise=e.flash || e.warning?0:Math.sin(e.phase*Math.PI)*.022*h;
  pen.save();
  pen.translate(box.x*W,box.feet*H);
  pen.globalAlpha=1-fall;
  if (!e.launch) {
    pen.save();pen.scale(1,.14);disc(0,-h*1.02,w*.46,'#28160795');pen.restore();
  }
  pen.translate(0,rise+fall*h*.26+(e.hurt && !beforeStrike(b,e) ? h*.035:0));
  pen.rotate(fall*.14);
  const bare=uncovered(b,e);
  fieldPack(0,-h*.918,w*.53);
  pen.save();
  if (bare) {
    // Clip around the curved brim without cutting away the pack or sleeves.
    pen.beginPath();
    pen.rect(-w,-h,w*2,h*2);
    pen.moveTo(-.149*w,-h);
    pen.lineTo(.149*w,-h);
    pen.lineTo(.149*w,-.69*h);
    pen.quadraticCurveTo(0,-.57*h,-.149*w,-.69*h);
    pen.closePath();
    pen.clip('evenodd');
  }
  pen.drawImage(art.prone,sx,sy,296,174,-w/2,-h,w,h);
  pen.restore();
  uniform(e,0,-h,w*.319,h*.628,bare,aiming && sy===254);
  const muzzleY=-.385*h;
  if (e.flash && !fall) burst(0,muzzleY,h*.48,1);
  if (e.warning && !fall) {
    const r=8*unit;
    line(-r,-h-2*r,0,-h-r,'#ff6016',3*unit);
    line(r,-h-2*r,0,-h-r,'#ff6016',3*unit);
    if (e.warning<.6) disc(0,muzzleY,3*unit,'#ffdc72');
  }
  pen.restore();
}

function throwHelmet(b,p,t) {
  const e=p.target,box=b.bounds(e,b.aspect);
  const z=clamp(t/.71,0,1),h=box.h*H;
  const dir=p.side??(e.x>.5?-1:1);
  const size=h*(.19-.023*e.low)/(1-.66*e.low);
  const origin=box.x*W;
  const arc=4*z*(1-z),distance=clamp(size*4.8,H*.085,H*.21);
  const x=origin+dir*distance*z;
  const y=(box.feet-box.h*(.93-.13*e.low))*H-arc*distance*.67+z*z*h*.94;
  pen.save();
  pen.globalAlpha=clamp((1-z)*6,0,1);
  pen.translate(x,y);
  pen.rotate(dir*(z*8.4+.14));
  const w=size*(1+.63*arc);
  const face=portrait(e);
  pen.drawImage(art.faces,face.x-60,face.y,120,67,-w*.5,-w*.28,w,w*.56);
  pen.restore();
}

function wreckage(b,e,t) {
  const box=b.bounds(e,b.aspect);
  const h=box.h*H,w=box.w*W,dir=e.x>.5?-1:1;
  const z=clamp(t/1.12,0,1);
  const x=box.x*W,y=box.feet*H-h*.81;
  const arc=z*(1-z)*4;
  pen.save();
  pen.globalAlpha=clamp((1-z)*5,0,1);
  // Track links and torn armor plates separate on different ballistic arcs.
  for (let i=0;i<13;i++) {
    const side=i%2?1:-1;
    const dx=side*w*(.09+z*(.53+i%5*.24));
    const dy=h*((i%3)*.1-arc*(.21+i%4*.19)+z*z*.77);
    const k=h*(.048+(i%4)*.021);
    pen.save();pen.translate(x+dx,y+dy);
    pen.rotate(i+side*z*(6+i*.84));
    if (i%3) pen.drawImage(art.gear,18,122+(i%4)*13,35,14,-k,-.47*k,2*k,.94*k);
    else {
      pen.fillStyle='#49351f';
      pen.beginPath();pen.moveTo(-k,-k*.46);pen.lineTo(0,-k);
      pen.lineTo(k,-.27*k);pen.lineTo(k*.69,k);pen.lineTo(-k*.86,.46*k);pen.fill();
      line(-k,-k*.46,0,-k,'#ffc26a',unit*1.4);
    }
    pen.restore();
  }
  const lift=Math.min(h*1.45,H*.23);
  const dx=dir*Math.min(w*.91,W*.38)*z;
  const dy=-lift*arc+h*.73*z*z;
  pen.translate(x+dx,y+dy);pen.rotate(dir*(z*5.7+.06));
  const k=(1+.24*arc)*w*1.16/216;
  pen.scale(k,k);
  pen.fillStyle='#241c15';
  pen.beginPath();pen.ellipse(0,24,50,10,0,0,Math.PI*2);pen.fill();
  pen.drawImage(art.gear,50,23,116,61,-58,-31,116,61);
  line(-42,29,39,29,'#ac7a3f',2.8);
  pen.restore();
}

function vehicle(b,e,fall) {
  const box=b.bounds(e,b.aspect);
  const w=box.w*W,h=box.h*H;
  pen.save();
  pen.translate(box.x*W,box.feet*H);
  pen.globalAlpha=1-fall;
  pen.save();
  pen.scale(1,.18);
  disc(0,0,w*.47,'#271a17ad');
  pen.restore();
  if (fall) {
    const scale=w*1.16/216;
    pen.drawImage(art.gear,0,84,216,132,-w*.58,-h*.65,w*1.16,h*.72);
    pen.fillStyle='#1b1411';
    pen.beginPath();pen.ellipse(0,-h*.64,scale*52,scale*10,0,0,Math.PI*2);pen.fill();
  } else tile(0,0,-h*.52+Math.sin(e.phase*2)*1.4,w*1.16,h*1.18);
  if (e.flash) burst(0,-h*.79,h*.55,1);
  if ((e.hurt && !beforeStrike(b,e)) || e.warning) disc(0,-h*.79,h*.073,e.hurt?'#fff5af':'#fd481d');
  if (!fall) {
    const bar=Math.max(46*unit,w*.76);
    line(-bar/2,-h-7*unit,bar/2,-h-7*unit,'#2b1e15',7*unit);
    line(-bar/2,-h-7*unit,bar*(e.hp/e.max-.5),-h-7*unit,e.warning?'#fa4b28':'#ffc555',3.5*unit);
    if (e.warning || e.kind==='boss') {
      pen.fillStyle='#fff4d0';
      pen.textAlign='center';
      pen.font='bold '+13*unit+'px sans-serif';
      pen.shadowBlur=4;
      pen.shadowColor='#351803';
      pen.fillText(e.warning ? '即将开炮' : '重型坦克',0,-h-15*unit);
    }
  }
  pen.restore();
}
function soldier(b,e,fall) {
  if (e.tank) return vehicle(b,e,fall);
  const box = b.bounds(e,b.aspect);
  if (e.dive && !fall) scuff(e,box);
  if (e.low>=.98) return crawl(b,e,box,fall);
  if (e.low>.055) return changeStance(b,e,box,fall);
  const h = box.h*H, x = box.x*W, y = box.feet*H;
  const pose = e.warning || e.flash ? 4 + e.id%2 : Math.floor(e.phase)%4;
  const frame = frames[pose];
  pen.save();
  pen.translate(x,y);
  pen.globalAlpha = (1-fall)*(.8 + .2*e.depth);
  if (!e.launch) {
    pen.save();
    pen.scale(1,.18);
    disc(-h*.13,0,h*.36,'#40261e75');
    pen.restore();
  }
  if (fall && !e.launch) {
    pen.rotate((e.id%2 ? 1 : -1)*fall*1.43);
    pen.translate(0,h*fall*.24);
  }
  if (e.hurt && !beforeStrike(b,e)) pen.translate(-h*.033, h*.024);
  if (e.lane > .5 && !e.dive) pen.scale(-1,1);
  const ratio = art.infantry.height/1348;
  const w = h*frame[2]/frame[3];
  const dy = pose<4 ? Math.sin(e.phase*Math.PI)*h*.018 : 0;
  // Reverse the lower half of each alternate stride without flipping the rifle.
  const split = pose < 4 ? .51 : 1;
  function part(from,to) {
    pen.drawImage(art.infantry,frame[0]*ratio,(frame[1]+frame[3]*from)*ratio,
      frame[2]*ratio,frame[3]*(to-from)*ratio,-w/2,dy-h*(1-from),w,h*(to-from));
  }
  const bare=uncovered(b,e);
  const cap=[.13,.14,.13,.132,.132,.166][pose];
  const hx=[-.009,-.012,-.009,-.009,0,-.032][pose]*h;
  const scale=h*(pose===5?1.22:1);
  const top=dy-h;
  if (!e.fast) fieldPack(hx,top+scale*.066,scale*.346);
  part(bare?cap:0,split);
  uniform(e,hx,top,scale*.21,scale*.253,bare,pose>=4);
  if (pose<5) {
    pen.save();
    pen.translate(hx,top+scale*(pose<4?.408:.396));
    if (pose<4) {
      pen.rotate(.075);
      // The rifle crosses in front of the belt.
      pen.beginPath();
      pen.moveTo(-.16*h,-.045*h);pen.lineTo(.16*h,.046*h);
      pen.lineTo(.16*h,.06*h);pen.lineTo(-.16*h,.06*h);pen.clip();
    }
    pen.drawImage(art.faces,18,328,364,80,-h*.141,-h*.031,h*.282,h*.062);
    pen.restore();
  }
  if (pose<4) {
    pen.save();
    if (pose>=2) pen.scale(-1,1);
    part(split-.005,1);
    pen.restore();
  }
  if (e.kind==='heavy') tile(6,0,-h*.52,h*.29,h*.34);
  if (e.kind==='sniper') {
    if (!bare) line(hx-scale*.069,top+scale*.092,hx+scale*.069,top+scale*.092,'#7c2921',scale*.016);
    if (e.warning) line(0,-h*.78,0,H*.56,'#ff451567',1.4*unit);
  }
  if (e.fast && !fall) {
    line(-h*.16,-h*.61,-h*.24,-h*.65,'#db3319',h*.052);
    line(-h*.15,-h*.6,-h*.3,-h*.56,'#fa4921',h*.025);
  }
  if (e.flash) burst(0,-h*.78,h*.28,1);
  if (e.warning && !fall) {
    const r = 8*unit;
    pen.translate(0,-h-13*unit);
    for (let i=0; i<2; i++) {
      const color = i ? '#ff4d18' : '#fff7cd';
      line(-r,-r*.5,1,r*.13,color,(i ? 4 : 7)*unit);
      line(r,-r*.5,-1,r*.13,color,(i ? 4 : 7)*unit);
    }
    if (e.warning<.6) disc(0,h*.23+13*unit,3*unit,'#ff4724');
  }
  pen.restore();
}

let effects = [], lastShot = null, hurtAt = -10;
function effect(type,data,b) {
  if (type==='blast') {
    // A tank and the shell destroying it can report the same explosion.
    const near=effects.find(p=>p.kind==='blast' && b.time-p.born<.04 &&
      Math.hypot((data.x-p.point.x)*W,(data.y-p.point.y)*H)<H*.055);
    const style=Impact.blastStyle(data);
    if (near) {
      // Prefer the actual impact over a coincident tank destruction event.
      if (!data.wreck && !near.point.crew) {
        near.point=data;
        near.style=style;
        near.life=style.life;
      }
    } else effects.push({kind:'blast',point:data,style,born:b.time,life:style.life});
  }
  if (type==='pierce') effects.push({kind:'impact',point:data,born:b.time,seed:b.shots*3.1,life:.32});
  if (type==='damage') hurtAt=b.time;
  if (type==='block' || type==='snag') effects.push({kind:type,x:data.x,born:b.time,life:.54});
  if (type==='down') {
    const e=data;
    if (e.launch) {
      e.warning=e.flash=0;
      const {side,force}=e.launch;
      const flight=.78*Math.sqrt(force);
      effects.push({kind:'tumble',enemy:e,born:b.time,flight,life:flight+.23});
      if (!e.bare && force>.79) {
        e.bare=true;
        effects.push({kind:'helmet',point:{target:e,side:-side},born:b.time,life:.71});
      }
    } else effects.push({kind:'fall',enemy:e,born:b.time,life:e.tank?1.12:.52});
  }
  if (type!=='shot') return;
  lastShot = Object.assign(data,{born:b.time});
  if ([0,1,2,4].includes(b.gun)) effects.push({kind:'brass',born:b.time,life:.58, speed: .42+Math.random()*.5});
  if (data.missile) {
    if (data.id===3) {
      // Capture the tube position before recoil, aim changes or weapon switches.
      const m=data.missile;
      const {x,raised}=sight(data,3);
      m.start={x:x/W,y:raised-.039};
      effects.push({kind:'exhaust',missile:m,born:m.born,life:m.life+.56});
    }
    return;
  }
  Impact.trigger(b,data);
  if (data.helmet) effects.push({kind:'helmet',point:data,born:b.time,life:.71});
  if (data.hit || data.y>.35) effects.push({kind:'impact',point:data,born:b.time,
    seed:b.shots*2.4,life:data.critical?.47:.32});
}

// Visual recoil only. The shot has already been resolved at the player's aim.
const muzzleRise=[.021,.023,.03,.066,.04,.038];
const recovery=[.096,.074,.16,.53,.28,.32];
const kickPeak=[.024,.021,.033,.078,.046,.055];
function sight(aim,id) {
  const x=W*.5+clamp(W*(aim.x-.5)*.46,-.215*H,.215*H);
  const rest=.505+(aim.y-.435)*.63;
  const clearance=id===4?.144:id===1?.106:.079;
  // Leave room above the rising launcher for the departing rocket.
  const raised=id===3 ? Math.max(rest+.12,aim.y+.185) : Math.max(rest+.029,aim.y+clearance);
  return {x,rest,raised};
}
function weapon(b,age,shakeX,shakeY,pain) {
  // Stacked loading bonuses shorten only the return stroke, never the rise.
  const end=b.belt===1?Math.min(recovery[b.gun],b.loadTime*.9):recovery[b.gun];
  const peak=kickPeak[b.gun];
  const release=clamp((age-peak)/(end-peak),0,1);
  const kick=age<peak ? .4+.6*Math.sin(age/peak*Math.PI*.5) :
    1-release*release*(3-2*release);
  // Single-round magazines start their reload timer on the shot itself.
  // Wait for the muzzle to settle before animating the reload.
  const dip=Math.sin(Math.PI*b.reload/b.loadTime)*clamp((age-end)/.18,0,1)*(b.gun===5?.2:1);
  const {x,rest,raised:base}=sight(b.aim,b.gun);
  // The launcher stays shouldered through its entire reload. Only roll the tube.
  const offset=(b.gun===3?0:dip*.055)-kick*muzzleRise[b.gun];
  // Apply lift after sight clearance so aiming low cannot cancel the kick.
  const raised=H*(base+offset);
  let y=b.gun===3 ? raised-H*.039 : H*(rest+offset);
  const solid=Viewmodel.draw(b,age,x,raised,kick,dip,shakeX,shakeY,pain);
  if (!solid) {
    const size = H*.526;
    const angle = Math.atan2(x-W*.5,H*.92-y)*.75;
    pen.save();
    pen.translate(x,y);
    pen.rotate(angle + dip*(b.gun===3?.045:.14));
    const length=Math.max(size,(H-y+size*.5*Math.abs(Math.sin(angle)))/Math.cos(angle)+.01*H,
      size+H*kick*muzzleRise[b.gun]);
    pen.scale(size/400,length/400);
    Forge.model(b,age);
    pen.restore();
  } else y=raised-H*(b.gun===3?.039:b.gun===5?.021:.014);
  if (age<.086 && lastShot.id===b.gun) {
    const t=age/.086;
    if (lastShot.tracer && !b.focus) {
      const dx=lastShot.x*W-x,dy=lastShot.y*H-y;
      const a=Math.max(0,t*1.35-.44),z=Math.min(1,t*1.35+.14);
      line(x+a*dx,y+a*dy,x+z*dx,y+z*dy,'#f9852580',5*unit);
      line(x+a*dx,y+a*dy,x+z*dx,y+z*dy,'#fff2aa',1.6*unit);
    }
    if (t<.69) burst(x,y,H*[.026,.021,.033,.035,.027,.044][b.gun]*(1-t),b.shots);
    disc(x+unit*4,y-H*t*.032,unit*(3+t*11),'#d7c8ac44');
  }
  return {x,y};
}
function reticle(b,age) {
  pen.save();
  pen.translate(b.aim.x*W,b.aim.y*H);
  pen.scale(unit,unit);
  const hit = age<.12 && lastShot.hit;
  const r = 12 + Math.max(0,1-age*10)*4;
  pen.shadowColor = '#321f0eb0';
  pen.shadowBlur = 3;
  pen.lineWidth = 1.7;
  pen.strokeStyle = b.armed?'#fff':Weapons.list[b.gun].color;
  pen.beginPath();
  pen.arc(0,0,r,0,Math.PI*2);
  pen.stroke();
  disc(0,0,1.4,'#fff');
  for (let i=0; i<4; i++) {
    line(0,r-2,0,r+10,'#fff',1.8);
    if (hit) line(5,5,10,10,'#ffce50',3);
    pen.rotate(Math.PI/2);
  }
  if (b.reload) {
    pen.beginPath();
    pen.arc(0,0,r+6,-Math.PI/2,Math.PI*(1.5-2*b.reload/b.loadTime));
    pen.strokeStyle = '#ffb720';
    pen.lineWidth = 3;
    pen.stroke();
  }
  pen.restore();
}

function blastRing(p,scale,fill,stroke) {
  pen.beginPath();
  pen.ellipse(p.x*W,p.y*H,(p.rx||BLAST.x)*W*scale,(p.ry||BLAST.y)*H*scale,0,0,Math.PI*2);
  pen.fillStyle=fill;
  pen.fill();
  pen.strokeStyle=stroke;
  pen.lineWidth=2*unit;
  pen.stroke();
}

function grenade(b) {
  const p=b.bomb || b.aim;
  pen.save();
  pen.setLineDash([9*unit,5*unit]);
  blastRing(p,b.grenadeScale,'#ffb80030','#ffec99');
  pen.setLineDash([]);
  const t=b.bomb ? (b.time-p.born)/FLIGHT : 1;
  const x=t=>W*(.69+(p.x-.69)*t);
  const y=t=>H*(.87+(p.y-.87)*t-.255*4*t*(1-t));
  for (let i=1; i<22*t; i++) disc(x(i/22),y(i/22),2*unit,'#fff6b9d9');
  if (b.bomb) {
    pen.translate(x(t),y(t));
    pen.rotate(t*11);
    const s=unit*(1.55-.85*t);
    pen.scale(s,s);
    line(0,-7,0,-16,'#342719',8);
    disc(0,0,12,'#241f16');
    disc(0,-1,10,'#797137');
    line(-9,0,9,0,'#372f1d',2);
    line(0,-10,0,10,'#372f1d',2);
    line(-5,-7,-7,-4,'#ffe590',2);
    burst(1,-16,5,t*12);
  }
  pen.restore();
}

function landscape(m,clock) {
  const wide=W>H*1.2;
  const width=Math.max(W,H*(wide?1.87:.94));
  if (!m.terrain) {
    pen.drawImage(wide?art.ridge:art.valley,(W-width)/2-7,-7,width+14,H+14);
  } else {
    const idx=m.terrain-1,s=art.fronts.width/2;
    pen.drawImage(art.fronts,(idx%2)*s+1,Math.floor(idx/2)*s+1,s-2,s-2,
      (W-width)/2-7,-7,width+14,H+14);
  }
  if (m.chapter>=5) {
    pen.fillStyle=['#b14a1530','#051a4e42','#2010395a','#526f963b','#ff59142a'][m.chapter-5];
    pen.fillRect(-7,-7,W+14,H+14);
  }
  const rain=m.terrain===1, snow=m.terrain===3;
  const n=rain||snow ? (m.chapter>=5?160:92) : 46;
  if (m.weather==='雷雨' && clock%7<.14) {
    pen.fillStyle='#f1fbff55';
    pen.fillRect(-7,-7,W+14,H+14);
  }
  for (let i=0;i<n;i++) {
    const speed=1+(i%9)*.13;
    const x=((i*.618+clock*(snow ? .045 : .018)*speed)%1)*W;
    if (rain) {
      const y=(i*.417+clock*.85*speed)%1*H;
      line(x,y,x+4,y-16,'#d9fbff67',.87*unit);
    } else if (snow) {
      const y=(i*.417+clock*.14*speed)%1*H;
      disc(x+Math.cos(clock+i)*6,y,unit*speed,'#fffdfaab');
    } else {
      const f=(i*.317+clock*.15*speed)%1;
      disc(x,H*(.33-f*.32),unit*speed*(1-f),'#ffcb62');
    }
  }
}

// Keep the shadow on the ground and rotate about the torso in flight.
function tumble(b,p) {
  const e=p.enemy,box=b.bounds(e,b.aspect);
  const {side,force,depth}=e.launch;
  const t=Math.min(1,p.age/p.flight),arc=4*t*(1-t);
  const fade=clamp((p.age-p.flight)/.23,0,1);
  const h=box.h*H,travel=Math.min(W*.30,H*.215)*force;
  // Vary the direction without adding extra range to off-centre hits.
  const dy=depth*.45;
  const x=box.x*W+side*Math.sqrt(1-dy*dy)*travel*t;
  const y=box.feet*H+dy*travel*t;
  const rise=H*.27*p.flight*p.flight*arc;
  const turn=side*(1.45+.16*(e.id%3))*(1-.82*(e.low||0));
  pen.save();
  pen.translate(x,y);
  pen.save();
  pen.scale(1,.16);
  pen.globalAlpha=(1-fade)*(1-.68*arc);
  disc(0,0,h*.39,'#28160799');
  pen.restore();
  if (fade) dust(0,0,h,fade);
  pen.translate(0,-rise-h*.5*(1-.63*t*t*(1-e.low)));
  pen.rotate(turn*t);
  pen.scale(1+depth*t*.13,1+depth*t*.13);
  pen.translate(-box.x*W,h*.5-box.feet*H);
  soldier(b,e,Math.max(.001,fade));
  pen.restore();
}

function draw(b,clock) {
  const age = lastShot ? b.time-lastShot.born+(lastShot.visualOffset||0) : 10;
  const pain = Math.max(0,1-(b.time-hurtAt)*2.8);
  effects=effects.filter(p=>{
    p.age=Impact.age(p,b);
    return p.age<p.life;
  });
  let blast;
  for (const p of effects) if (p.kind==='blast' && p.age>=0) blast=p;
  const shock=blast ? Math.max(0,1-blast.age*3.6) : 0;
  const strike=b.focus ? Math.max(0,1-Math.abs(b.focus.age-Impact.strike)*11):0;
  const shake = Math.min(7,pain*4+Math.max(0,1-age*14)*2+shock*7+strike*5);
  pen.save();
  const motion=b.focus?b.focus.age:clock;
  const shakeX=shake*Math.sin(motion*133),shakeY=shake*Math.cos(motion*107);
  pen.translate(shakeX,shakeY);
  pen.save();
  const camera=Impact.camera(b);
  landscape(b.m,clock);
  if (b.flight) {
    const t=b.time-b.flight.born;
    const x=W*(1.55*t-.17);
    tile(1,x,H*(.256-.08*t),.145*H,.14*H);
    for(let i=0;i<4;i++) {
      const f=(t-.19*i)/.32;
      if (f>0 && f<1) line((.125+i*.25)*W,H*(.24+.17*f),(.125+i*.25)*W,H*(.20+.17*f),'#fff6bc',2.7*unit);
    }
  }
  drawMines(b);
  for (const zone of b.fires) drawFire(zone,b.time-zone.born);
  for (const p of effects) if (p.kind==='fall') soldier(b,p.enemy,clamp(p.age/p.life,0,1));
  let wire=b.has(1);
  for (const e of b.enemies.slice().sort((a,c)=>a.depth-c.depth)) {
    if (wire && e.depth>.51) { drawWire(b); wire=false; }
    soldier(b,e,0);
  }
  if (wire) drawWire(b);
  drawSupport(b);
  for (const p of effects) if (p.kind==='exhaust') drawRocket(p.missile,p.age);
  for (const p of effects) {
    if (p.age<0 || (p.kind!=='impact' && p.kind!=='blast')) continue;
    const t=p.age;
    pen.save();
    pen.globalAlpha=1-t/p.life;
    if (p.kind==='blast') {
      Impact.blast(p.point,t/p.life,p.style,camera?.zoom||1);
    } else if (p.kind==='impact') {
      Impact.hit(p.point,t/p.life,camera?.zoom||1,p.seed);
    }
    pen.restore();
  }
  for (const p of effects) {
    if (p.age<=0) continue;
    if (p.kind==='tumble') tumble(b,p);
    if (p.kind==='helmet') throwHelmet(b,p.point,p.age);
    if (p.kind==='fall' && p.enemy.tank) wreckage(b,p.enemy,p.age);
  }
  pen.restore();
  if (!camera) scope(b);
  const fade=1-(camera?.amount||0);
  if (camera || gunLayer.style.opacity) gunLayer.style.opacity=camera?String(fade):'';
  pen.save();
  pen.globalAlpha=fade;
  const muzzle=weapon(b,age,shakeX,shakeY,pain);
  drawMissiles(b,muzzle);
  for (const p of effects) {
    if (p.kind==='brass') {
      const t=b.time-p.born;
      pen.save();
      pen.globalAlpha=fade*(1-t/p.life);
      pen.translate(W*.57+H*t*p.speed,H*(.76-.49*t+1.95*t*t));
      pen.rotate(t*23);
      pen.scale(unit,unit);
      pen.fillStyle='#995116';
      pen.fillRect(-10,-4,21,8);
      pen.fillStyle='#ffce64';
      pen.fillRect(-9,-3,19,4);
      pen.fillRect(-11,-5,2,10);
      pen.restore();
    }
  }
  pen.restore();
  if (camera) Impact.closeup(camera);
  pen.restore();
  pen.fillStyle = shade;
  pen.fillRect(0,0,W,H);
  if (pain) {
    pen.globalAlpha = pain;
    pen.fillStyle = wound;
    pen.fillRect(0,0,W,H);
    pen.globalAlpha = 1;
  }
  if (b.armed || b.bomb) grenade(b);
  if (b.mode==='rest' && b.rest>0) drawAirdrop(b);
  if (!camera && b.mode!=='rest' && !(b.gun===4 && b.firing && !b.reload)) reticle(b,age);

}
