'use strict';

// Pilot flame is visual only. Never feed this minimum into the flight model.
function flamePower(s,mode) {
  if (s.result || s.fuel<=0) return 0;
  if (mode==='ready') return .6;
  // Blend out the pilot flame as the main engine takes over at 20%.
  return s.thrust + .08*Math.max(0,1-s.thrust/.2);
}

function createScene(canvas) {
  const c = canvas.getContext('2d');
  const rocket = new Image(), pad = new Image();
  const ship = new Image(), terrain=createTerrain(c,line,glow);
  ship.src='ship.png';
  rocket.src = 'rocket.png';
  pad.src = 'pad.png';
  let w, h, unit, size, deck, start, target, floor, altitudeRange, bandHeight, baseSize;
  let clouds=[], flight=null, lastTime=0, spawn=0;
  let vapor=[], ventMission=null, ventTime=0, nextPuff=0, ventSide=0;
  const mint = '#74ffdf';

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2600000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    clouds=[];
    vapor=[];
    unit = Math.min(w, h * .665) / 100;
    baseSize = Math.min(w * .48, h * (w > h ? .205 : .193));
    deck = h * .661;
    start = baseSize + h * (w >= 940 && w > h ? .19 : w > h && h > 520 ? .29 : .236);
  }
  resize();

  function line(x, y, x2, y2, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  }

  function glow(x, y, radius, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, 'rgba(255,145,48,0)');
    c.fillStyle = light;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // The jet stays fixed to the hull. Once emitted, the steam drifts freely
  // even if the pilot reverses direction or centres the stick.
  function sideJet(s,t,x,y,steer) {
    const side=-Math.sign(steer), strength=Math.sqrt(Math.abs(steer));
    const dt=t-ventTime;
    if (s.m!==ventMission || dt>.3 || dt<0) {
      vapor=[];
      ventMission=s.m;
      nextPuff=t;
    }
    ventTime=t;
    if (side!==ventSide) nextPuff=t;
    ventSide=side;
    if (!side && !vapor.length) return;
    c.save();
    if (side) {
      const a=s.angle*Math.PI/180, cos=Math.cos(a), sin=Math.sin(a);
      const portX=side*size*(s.phase?.072:.062);
      const portY=-size*(s.phase?.07:.16);
      const px=x+portX*cos-portY*sin, py=y+portX*sin+portY*cos;
      const reach=size*(.065+.155*strength);
      while (t>=nextPuff) {
        const spread=(Math.random()-.5)*.56;
        const speed=reach*(3.5+Math.random()*1.7);
        vapor.push({
          x:px+side*reach*.28*cos,y:py+side*reach*.28*sin,
          vx:speed*(side*cos-spread*sin)+s.wind*size*.018,
          vy:speed*(side*sin+spread),birth:nextPuff,
          life:.22+Math.random()*.16,r:size*(.035+.043*strength)*(.76+Math.random()*.46)
        });
        nextPuff+=1/(26+22*strength);
      }
      c.save();
      c.translate(px,py);
      c.rotate(a);
      c.scale(side,1);
      const len=reach*(1+.08*Math.sin(t*53));
      const jet=c.createLinearGradient(0,0,len,0);
      jet.addColorStop(0,'#fff');
      jet.addColorStop(.27,'rgba(245,253,255,.96)');
      jet.addColorStop(1,'rgba(203,235,255,0)');
      c.fillStyle=jet;
      c.beginPath();
      c.moveTo(0,-size*.009);
      c.quadraticCurveTo(len*.45,-size*.014,len,-len*.21);
      c.lineTo(len,len*.21);
      c.quadraticCurveTo(len*.45,size*.014,0,size*.009);
      c.fill();
      c.restore();
    }
    for (let i=vapor.length-1;i>=0;i--) {
      const p=vapor[i], age=(t-p.birth)/p.life;
      if (age>=1) {vapor.splice(i,1);continue;}
      const travel=p.life*age*(1-.42*age);
      const cx=p.x+p.vx*travel, cy=p.y+p.vy*travel-size*.045*age*age;
      const r=p.r*(.36+age*1.25);
      const mist=c.createRadialGradient(cx,cy,0,cx,cy,r);
      mist.addColorStop(0,'#fff');
      mist.addColorStop(.5,'rgba(235,247,255,.76)');
      mist.addColorStop(1,'rgba(205,227,248,0)');
      c.globalAlpha=.76*(1-age);
      c.fillStyle=mist;
      c.fillRect(cx-r,cy-r,r*2,r*2);
    }
    c.restore();
  }

  function plume(t, power) {
    c.save();
    c.translate(0, size * .432);
    c.scale(size / 180, size / 180);
    const length = (25 + 83*power) * (1 + .04*Math.sin(t*65) + .035*Math.cos(t*49));
    const width = 8 + power*5;
    glow(0, length*.41, width*3.1, 'rgba(255,98,12,.87)');
    // Each layer has a rippled edge moving away from the nozzle.
    const layers = [
      ['#1d85ff','#ff692c','#ff4e06','rgba(255,82,0,0)'],
      ['#72f6ff','#fff6b4','#ffb222','rgba(255,148,9,0)'],
      ['#ffffff','#ffffff','#fff6b8','rgba(255,255,199,0)']
    ];
    for (let k=0;k<3;k++) {
      const end=length*(1-.19*k);
      const fire=c.createLinearGradient(0,0,0,end);
      layers[k].forEach((color,i)=>fire.addColorStop([0,.18,.55,1][i],color));
      c.fillStyle=fire;
      c.beginPath();
      for (let i=0;i<=48;i++) {
        const side=i<24?-1:1;
        const f=1-Math.abs(i-24)/24;
        const wave=Math.sin(f*25-t*48+side*4)+.6*Math.sin(61*f-t*62);
        const r=(1-.24*k)*(7+Math.sin(f*Math.PI)*width*.5+wave*f*3)*(1-f*f);
        c.lineTo(side*r+f*Math.sin(f*18-t*31)*1.6,end*f);
      }
      c.fill();
    }
    c.globalCompositeOperation='lighter';
    glow(0,4,18,'#4897ff');
    // A blue fringe and travelling compression bands at the nozzle.
    for (let side=-1;side<=1;side+=2) {
      const rim=c.createLinearGradient(0,0,0,length*.52);
      rim.addColorStop(0,'#2b8bff');
      rim.addColorStop(.36,'#7cefff');
      rim.addColorStop(1,'rgba(112,174,255,0)');
      c.globalCompositeOperation='source-over';
      c.beginPath();
      c.moveTo(side*7,0);
      c.quadraticCurveTo(side*(13+power*2),length*.19,side*7,length*.52);
      c.quadraticCurveTo(side*9,length*.13,side*6,0);
      c.fillStyle=rim;
      c.fill();
    }
    c.globalCompositeOperation='lighter';
    for (let j=0;j<4;j++) {
      const y=length*(j*.15+.06);
      glow(0,y,width*(.85-j*.1),'rgba(125,195,255,.75)');
    }
    // Fast, thin embers outside the hot core.
    const embers=Math.round(16*Math.min(1,power/.2));
    for (let j=0;j<embers;j++) {
      const age=(t*(1.6+j*.07)+j*.618)%1;
      const y=age*length*1.18;
      const x=(j%2?1:-1)*(5+age*(9+7*Math.cos(14*j)));
      c.globalAlpha=(1-age)*.95;
      line(x,y,x*1.07,y+4+5*power,1.2,j%3?'#ffad45':'#ffede0');
    }
    c.restore();
  }

  // Keep the exhaust history in scene coordinates, so it trails behind
  // horizontal manoeuvres and keeps dispersing when the engine cuts out.

  function smoke(s,t,x,y,power) {
    if (flight!==s || t-lastTime>.3) {
      clouds=[];
      flight=s;
      lastTime=t;
      spawn=0;
    }
    const dt=t-lastTime;
    lastTime=t;
    const angle=s.angle*Math.PI/180;
    const nozzleX=x-Math.sin(angle)*size*.43;
    const nozzleY=y-size*(.5-.43*Math.cos(angle));
    const clearance=deck-nozzleY;
    const wash=clearance<size*(.22+power*.46);
    spawn+=dt*(24+power*15)*Math.min(1,power/.2);
    while (spawn>=1) {
      spawn--;
      for (let side=-1;side<=1;side+=2) {
        const spread=Math.random();
        const offset=wash?clearance/size-.025:.09+power*.18;
        clouds.push({
          x:nozzleX+size*(side*(.02+.025*spread)-Math.sin(angle)*offset),
          y:nozzleY+size*offset,age:0,life:(wash?1.08:.67)*(.72+Math.random()*.5),
          vx:side*(wash ? .55+spread*.84:.06+spread*.17)-Math.sin(angle)*.68+s.wind*.025,
          vy:wash?-.025-spread*.14:.4+power*.43+Math.random()*.18,
          radius:.10+Math.random()*.14, wash, phase:Math.random()*6.28
        });
      }
    }
    if (clouds.length>72) clouds.splice(0,clouds.length-72);
    c.save();
    for (let i=clouds.length-1;i>=0;i--) {
      const p=clouds[i];
      p.age+=dt;
      const age=p.age/p.life;
      if (age>=1) {clouds.splice(i,1);continue;}
      p.x+=p.vx*size*dt*(1-age*.64);
      p.y+=p.vy*size*dt;
      p.vy-=dt*(p.wash ? .19:.62);
      if (!p.wash && p.y>=deck) {
        p.wash=true;
        p.y=deck;
        p.vy=-.11;
        p.vx=p.vx<0?-.85:.85;
      }
      const r=size*(.032+p.radius*age);
      const swirl=Math.cos(p.phase+age*6)*r*.42;
      const cloud=c.createRadialGradient(p.x,p.y-r*.24,0,p.x,p.y,r);
      cloud.addColorStop(0,age<.26?'#ffe3c0':'#f8faff');
      cloud.addColorStop(.46,age<.26?'#f3b398':'#c5cfe0');
      cloud.addColorStop(.73,'rgba(119,142,181,.58)');
      cloud.addColorStop(1,'rgba(96,114,152,0)');
      c.globalAlpha=(p.wash ? .45 : .28)*Math.min(1,age*8)*(1-age);
      c.save();
      c.translate(swirl,swirl*.66);
      c.fillStyle=cloud;
      c.fillRect(p.x-r,p.y-r,r*2,r*2);
      c.restore();
    }
    if (wash && power>0) {
      c.translate(nozzleX-Math.sin(angle)*clearance,deck);
      c.scale(1,.19);
      c.globalCompositeOperation='lighter';
      glow(0,0,size*(.19+.38*power),'#ff9b3d');
    }
    c.restore();
  }

  function platform(s,t) {
    const width = unit*(s.index<3 ? (s.index?50:70) : (s.m.margin+11)*2);
    c.save();
    c.translate(target, deck);
    c.shadowColor = '#00132f';
    c.shadowBlur = 9;
    c.shadowOffsetY = 5;
    if (pad.naturalWidth) c.drawImage(pad, -width / 2, -width * .132, width, width / 3);
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    if(s.index<10 || s.index>=15) for (let i = 0; i < 27; i++) {
      const x = Math.sin(i * 72) * width * .4;
      const y = width * .098 + (i % 9) * 2;
      const wave = Math.sin(i * 1.8 + t * 3);
      line(x, y, x + wave * 14, y, 1.5, i % 3 ? 'rgba(1,18,47,.55)' : 'rgba(65,245,210,.38)');
    }
    c.restore();
  }

  // Draw in local coordinates with the arm pointing right from the mast.
  function arm(mast,level,span,craftSize,front,closed,elapsed,light) {
    const beam=level-craftSize*.02;
    const gap=closed ? Math.max(.067,.21-elapsed*.35) : .21;
    const y=beam+(front ? craftSize*.04 : 0);
    const end=mast+span+(front ? -1 : 1)*craftSize*gap;
    if (!front) {
      line(mast,beam+craftSize*.32,end,beam,6,'#1e324e');
      line(mast,beam+craftSize*.32-2,end,beam-2,1,'#98a2b9');
      line(mast,beam+craftSize*.32,(mast+end)/2,beam+craftSize*.16,4,'#16203c');
    }
    line(mast-4,y,end,y,13,'#0a172d');
    line(mast-4,y-3,end,y-3,4,'#687689');
    for (let a=mast; a<end-3; a+=10) line(a,y+4,a+4,y-1,3,'#ffae34');
    line(end,y-9,end,y+8,7,'#13233d');
    line(end,y-7,end,y+7,3,light);
  }

  function gantry(s,front,elapsed,other) {
    c.save();
    if(s.m.gate) c.globalAlpha=.2+.8*Flight.gateProgress(s);
    if(other) {c.translate(w,0); c.scale(-1,1);c.globalAlpha=.76;}
    const dual=s.index===19, closed=s.result==='safe';
    const level=floor-bandHeight;
    const mast=dual ? w/2 : target-unit*28;
    if(!dual) {
      c.translate(2*target,0);
      c.scale(-1,1);
    }
    if (!front) {
      const r = unit * 4;
      const base = deck + 5;
      const top = deck-baseSize*(s.index===16?1.5:1.11);
      if(s.index===16) {
        line(mast+r+4,top,mast+r+4,base,5,'#7893ab');
        const y=level-size*.02;
        line(mast+r+4,y-13,mast+r+4,y+13,8,'#ff9b3d');
      }
      for (let a = top; a < base; a += 2*r) {
        line(mast-r,a,mast+r,Math.min(a+2*r,base),3,'#233859');
        line(mast+r,a,mast-r,Math.min(a+2*r,base),3,'#324766');
        line(mast-r-3,a,mast+r+3,a,4,'#112240');
      }
      for (let i = -1; i <= 1; i++) {
        line(mast+i*r,top,mast+i*r,base,5,'#0b1936');
        line(mast+i*r+2,top,mast+i*r+2,base,1,'#ffa360');
      }
      // Service lift, ladders, railings and work lights on the truss.
      const rail = mast - r*.78;
      line(rail,top,rail,base,5,'#24324a');
      for (let a=top;a<base;a+=5) line(rail-2,a,rail+2,a,1,'#8592a9');
      for (let a=top;a<base-10;a+=r*2) {
        line(mast-r-3,a-2,mast+r+4,a-2,1,'#efd3a8');
        line(mast+r-3,a-2,mast+r-3,a+2,2,'#ffae34');
        line(mast-r-3,a-7,mast+r+3,a-7,1,'#33435a');
        for(let k=-1;k<=1;k++) line(mast+k*r,a-7,mast+k*r,a,1,'#142438');
        glow(mast+r-3,a,5,'#ffc05c');
      }
      line(mast,top,mast,top-16,2,'#172b48');
      glow(mast,top-16,8,'#ff2104');
      line(mast-r*2,base,mast+r*2,base,13,'#122441');
      line(mast-2*r,base-5,mast+2*r,base-5,2,'#657595');
      line(mast-r,base,mast+r,base,2,mint);
    }
    if(dual) {
      // Both arms share a mast. Only the empty left arm is on standby.
      const reach=Math.abs(s.m.target)*unit;
      const active=closed ? Math.abs(s.x)*unit : reach;
      arm(mast,level,s.phase?s.boosterX*unit:active,baseSize,front,
          s.phase || closed,s.phase?1:elapsed,mint);
      c.translate(2*mast,0);
      c.scale(-1,1);
      arm(mast,level,s.phase?active:reach,baseSize*.73,front,
          s.phase && closed,elapsed,s.phase?mint:'#a6b3be');
    } else {
      const offset=closed ? (s.m.target-s.x)*unit : 0;
      arm(mast,level,28*unit+offset,size,front,closed,elapsed,other?'#a6b3be':mint);
    }
    c.restore();
  }

  // Reserve more screen travel for the last few metres. The ruler and
  // vehicle share the same projection to keep the pointer on the true height.
  function heightPixels(m) {
    const linear=m/altitudeRange;
    const close=(1-Math.exp(-m/16))/(1-Math.exp(-altitudeRange/16));
    return (floor-start)*(.66*linear+.34*close);
  }

  function scale(s,y) {
    const right = w - Math.min(24,w * .026);
    const bottom = floor - size / 2;

    const ticks = Math.floor(altitudeRange/5)+6;
    c.save();
    c.font = 'bold ' + Math.max(10,Math.min(13,w/36)) + 'px Menlo,monospace';
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.shadowColor = '#032755';
    c.shadowBlur = 4;
    c.fillStyle = '#fff';
    line(right, bottom - heightPixels(ticks*5), right, bottom, 1.2,'#deeeff');
    for (let i=0; i<=ticks; i++) {
      const pos = bottom-heightPixels(i*5);
      const major = i%6 === 0;
      line(right-(major?10:5),pos,right,pos,major?1.5:1,'#f1f8ff');
      if (major) c.fillText(i*5,right-15,pos);
    }
    c.fillStyle = mint;
    c.beginPath();
    c.moveTo(right-7,y);
    c.lineTo(right+6,y-5);
    c.lineTo(right+6,y+5);
    c.fill();
    c.restore();
  }

  function guidance(s,y,t) {
    const level = floor - (s.m.tower ? bandHeight : 0);
    const gap = level-y;
    // Marker brackets remain visible during the last metres of descent.
    if (!s.result && s.index > 0) {
      const r = unit * s.m.margin;
      const valid = Math.abs(s.x-s.m.target) <= s.m.margin;
      const color = valid ? mint : '#ffe392';
      c.save();
      c.shadowBlur = 4;
      c.shadowColor = '#011932';
      for (let dir=-1;dir<=1;dir+=2) {
        const x=target+dir*r;
        line(x,level-8,x,level+8,2,color);
        line(x,level-8,x-dir*6,level-8,2,color);
        line(x,level+8,x-dir*6,level+8,2,color);
      }
      c.restore();
    }
    if (s.result || gap < 6) return;
    c.save();
    c.shadowColor = '#067468';
    c.shadowBlur = 5;
    c.setLineDash([4,6]);
    c.lineDashOffset = -t*19;
    line(target,y+4,target,level-4,2,'#c4ffec');
    c.setLineDash([]);
    if (gap>70) {
      const mid = y + gap * .55 + 4 * Math.sin(t*4);
      for (let k=0;k<2;k++) {
        const cy = mid + k*11;
        c.beginPath();
        c.moveTo(target-8,cy);
        c.lineTo(target,cy+8);
        c.lineTo(target+8,cy);
        c.lineWidth = 4;
        c.strokeStyle = '#b6ffdf';
        c.stroke();
      }
    }
    c.restore();
  }

  function burst(x,y,t,success) {
    c.save();
    c.translate(x,y);
    const p = Math.min(1,t/1.1);
    c.globalAlpha = 1-p;
    if (!success) glow(0,-15,125*Math.sin(Math.sqrt(p)*Math.PI),'#fff78a');
    for (let i=0;i<55;i++) {
      const u = Math.sin(i*26.8);
      const dx = p*u*(80+i*2);
      const dy = success ? -p*(i%14)*2 : -p*(i%12)*34 + p*p*230;
      line(dx,dy,dx+u*8,dy-4,2+i%5,success?'#c5fffa':['#ff4b10','#ffc133','#fffbd7'][i%3]);
    }
    c.restore();
  }

  return function draw(s,mode,t,elapsed,steer=0) {
    if (canvas.clientHeight !== h || canvas.clientWidth !== w) resize();
    if (!w || !h) return;
    c.clearRect(0,0,w,h);
    const idle = mode === 'ready';
    const tower = s.m.tower;
    size=baseSize*(s.phase?.73:1);
    bandHeight=size*(s.phase?.71:.57);
    const success = s.result === 'safe';
    const motion = success ? Flight.course(s.index,s.time+elapsed,s.phase) : s.m;
    const lift = success ? motion.lift : s.lift;
    deck=h*.661-(tower?0:lift*unit*3);
    floor=deck-(tower?baseSize*.85-bandHeight+lift*unit*1.6:0);
    target=w/2+motion.target*unit;
    const x=target+(s.x-s.m.target)*unit;
    altitudeRange=Math.max(120,s.h);
    const y=floor-heightPixels(s.h)+(idle?2*Math.sin(t*2):0);
    const power=flamePower(s,mode);
    const beam=floor-(tower?bandHeight:0);
    terrain.draw(s,t,w,h,unit,deck,floor,target,x,y,heightPixels,elapsed,beam);
    if (tower) {
      if(s.index===18) gantry(s,false,elapsed,true);
      gantry(s,false,elapsed);
      if(s.phase && rocket.naturalWidth) {
        // The locked booster stays at the actual catch point, even on retry.
        c.drawImage(rocket,w/2+s.boosterX*unit-baseSize*.25,beam-baseSize*.43,
          baseSize*.5,baseSize);
      }
    } else platform(s,t);
    smoke(s,t,x,y,power);
    if(!success) scale(s,y-size/2);
    const g=s.m.gate;
    const guideAlpha=g && !g.bonus && !g.door ? Flight.gateProgress(s) : 1;
    if (guideAlpha>0) {
      c.save();
      c.globalAlpha=guideAlpha;
      guidance(s,tower ? y-bandHeight : y+(power ? size*.2 : 0),t);
      c.restore();
    }
    sideJet(s,t,x,y-size/2,s.result?0:steer);
    if (!s.result || success) {
      c.save();
      c.beginPath();
      c.rect(0,0,w,deck+2);
      c.clip();
      c.translate(x,y-size/2);
      c.rotate(s.angle * Math.PI/180 * (success ? Math.max(0,1-elapsed*4) : 1));
      if (power>0) plume(t,power);
      const craft=s.phase?ship:rocket;
      const width=size*(s.phase?.41:.5);
      if (craft.naturalWidth) c.drawImage(craft,-width/2,-size/2,width,size);
      if (tower && !success) {
        // This band on the hull must reach the jaws, not the deck.
        const band = size*.5-bandHeight;
        c.shadowColor = '#002e46';
        c.shadowBlur = 4;
        for (let side=-1;side<=1;side+=2) {
          const edge = size * .09 * side;
          line(edge,band-6,edge,band+6,2,mint);
          line(edge,band,edge+side*8,band,2,mint);
        }
        line(-size*.068,band,size*.068,band,3,mint);
      }
      c.restore();

    }
    if(s.index===18) gantry(s,true,elapsed,true);
    if (tower) gantry(s,true,elapsed);
    terrain.markers(s,t,unit,x,target,deck,beam,elapsed);
    if (s.result && elapsed<1.1) burst(x,tower ? y-bandHeight : y,elapsed,success);
  };
}
