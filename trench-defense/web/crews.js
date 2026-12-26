'use strict';

// Distances inside each mount are relative to its width. Keep recoil on the
// moving parts, and retain a separate clock after a round leaves the field.
const Crews=(()=>{
  function shadow(x,y,w) {
    pen.save();
    pen.translate(x,y);
    pen.scale(1,.2);
    disc(0,0,w*.48,'#241409ac');
    pen.restore();
  }
  function impulse(t,peak,end) {
    return t<peak?Math.sin(t/peak*Math.PI*.5):1-ease((t-peak)/(end-peak));
  }
  function smoke(x,y,w,t,dir) {
    if (t>=.54) return;
    pen.save();
    pen.globalAlpha*=.45*(1-t/.54);
    for(let i=0;i<6;i++) {
      const dx=w*(t*.38*dir+.09*Math.sin(i*3+t*4));
      disc(x+dx,y-w*t*(.4+i*.19),w*(.032+.23*t)*(1+i%3*.2),'#e9ddd1a2');
    }
    pen.restore();
  }
  function gunner(b,c,x,y,w) {
    const t=b.time-c.shotAt;
    const kick=impulse(t,.031,.119);
    shadow(x,y+.42*w,w);
    pen.save();
    pen.translate(x,y);
    pen.scale(w/240,w/240);
    // The ammunition box and tripod stay planted. The cradle pivots above
    // the legs and the gunner rocks back at the shoulder with the receiver.
    pen.drawImage(art.supply,0,112,240,128,-120,-8,240,128);
    pen.save();
    pen.translate(22-9*kick,-13+3*kick);
    pen.rotate(-.132*kick);
    pen.drawImage(art.supply,0,0,240,120,-142,-107,240,120);
    pen.restore();
    if (t<.35) {
      const u=t/.35;
      pen.save();
      pen.translate(24+u*86,-44-110*u+265*u*u);
      pen.rotate(t*28);
      pen.fillStyle='#743c15';pen.fillRect(-9,-4,18,8);
      pen.fillStyle='#ffc555';pen.fillRect(-9,-3,17,4);
      pen.restore();
    }
    pen.restore();
    const sx=x+w*(.427-.075*kick),sy=y-w*(.34+.028*kick);
    if (t<.07) burst(sx,sy,w*(.29-t*2.7),c.burst*2.1);
    smoke(sx,sy,w*.45,t,1);
    if (c.round) {
      const k=clamp(t/c.round.life,0,1);
      const dx=c.round.x*W-sx,dy=c.round.y*H-sy;
      const end=Math.min(1,k+.12),start=Math.max(0,end-.27);
      line(sx+dx*start,sy+dy*start,sx+dx*end,sy+dy*end,'#ff8c2dce',2.5*unit);
      line(sx+dx*k,sy+dy*k,sx+dx*end,sy+dy*end,'#fff8ab',1.4*unit);
    }
  }

  // The barrel slides in the mantlet independently of the baked armor.
  // Use continuous yaw here so the muzzle never jumps between atlas frames.
  const reach=.693;
  function barrel(yaw,projection,kick) {
    const dx=Math.sin(yaw),dy=-projection*Math.cos(yaw);
    const foreshortening=Math.hypot(dx,dy);
    const length=(reach-.098*kick)*foreshortening;
    pen.save();
    pen.rotate(Math.atan2(dy,dx));
    function sleeve(start,end,r) {
      const steel=pen.createLinearGradient(0,-r,0,r);
      steel.addColorStop(0,'#2b1b10');
      steel.addColorStop(.12,'#ab7e44');
      steel.addColorStop(.25,'#e9bd7a');
      steel.addColorStop(.38,'#8e6d3e');
      steel.addColorStop(.62,'#503f27');
      steel.addColorStop(.91,'#1e160e');
      steel.addColorStop(1,'#302315');
      pen.fillStyle=steel;
      pen.fillRect(start,-r,end-start,2*r);
    }
    sleeve(.14*foreshortening,length,.023);
    sleeve(.14*foreshortening,.344*foreshortening,.037);
    sleeve(.312*foreshortening,.33*foreshortening,.041);
    sleeve(length-.074*foreshortening,length,.028);
    for(const pos of [.35,.373,.52]) {
      const x=pos*foreshortening;
      line(x,-.019,x,.022,'#21130399',.006);
      line(x+.004,-.019,x+.004,-.003,'#f9ca82b0',.003);
    }
    sleeve(length-.018*foreshortening,length,.032);
    pen.fillStyle='#251809';pen.fillRect(length-.005,-.032,.006,.064);
    pen.restore();
  }

  function tank(b,c) {
    const {w:width,x:cx,y:cy,px,py,progress,dir,hullHeight,ring,axis,foreshortening}=b.tankPose(c);
    const x=cx*H,y=cy*H,w=width*H,h=w*hullHeight;
    const age=b.time-c.arrived,t=b.time-c.shotAt;
    const kick=impulse(t,.046,.39);
    const roll=(1-progress)*.018*Math.sin(age*32)+.021*kick;
    // Pitch around the center of the hull; the ring and turret ride with it.
    pen.save();
    pen.translate(x,y+.012*kick*w);
    pen.rotate(roll*dir);
    pen.scale(w,w);
    pen.save();
    pen.scale(dir,hullHeight);
    const shade=pen.createRadialGradient(0,0,0,0,0,.54);
    shade.addColorStop(0,'#1e1207f0');shade.addColorStop(.7,'#251407a6');shade.addColorStop(1,'#2d160400');
    pen.save();pen.translate(-.038,.354);pen.scale(1,.32);disc(0,0,.54,shade);pen.restore();
    pen.drawImage(art.barrage,0,0,304,304,-.5,-.5,1,1);
    if (progress<1) {
      for (let i=0;i<5;i++){
        const v=(i*.2+progress*3.6)%1;
        const ty=.123+.21*v;
        for(const tx of [-.423,.088]) line(tx,ty,tx+.134,ty-.004,'#efbe7f99',.013);
      }
    }
    pen.restore();
    pen.translate(dir*.09,-ring);
    // Soft occlusion on the deck, strongest at the bearing and under the bustle.
    pen.save();
    pen.translate(-.025*Math.sin(c.yaw),.035);
    pen.scale(.61,.222);
    disc(0,0,.54,shade);
    pen.restore();
    pen.translate(0,-axis);
    barrel(c.yaw,foreshortening,kick);
    const frame=clamp(Math.round(24+c.yaw*48/Math.PI),0,48);
    pen.drawImage(art.turret,frame%7*136,Math.floor(frame/7)*76,136,76,
      -68/224,axis-56/224,136/224,76/224);
    pen.restore();
    if (age<1.4) {
      dust(x-dir*.36*w,y+.33*h,w,age/1.4);
      dust(x+dir*.21*w,y+.39*h,w*.54,age/1.4);
    }
    if (t<.54) {
      // The shot and smoke stay at the pre-recoil muzzle as the turret slews.
      const sx=px*H+w*Math.sin(c.shotYaw)*reach;
      const sy=py*H-w*Math.cos(c.shotYaw)*foreshortening*reach;
      if(t<.106) burst(sx,sy,w*(.5-t*3),t*12);
      smoke(sx,sy,w,t,dir);
      if(c.round) {
        const k=clamp(t/c.round.life,0,1);
        const dx=c.round.x*W-sx,dy=c.round.y*H-sy;
        const tail=Math.max(0,k-.15);
        line(sx+dx*tail,sy+dy*tail,sx+dx*k,sy+dy*k,'#ff9d29c9',4*unit);
        disc(sx+dx*k,sy+dy*k,2.7*unit,'#fffacb');
      }
    }
  }

  function shell(p,t,sx,sy) {
    const k=t/p.life;
    const dx=p.x*W-sx,dy=p.y*H-sy;
    const loft=H*(.253+.022*p.index);
    const x=sx+dx*k,y=sy+dy*k-4*loft*k*(1-k);
    const angle=Math.atan2(dy-4*loft*(1-2*k),dx);
    // Keep the fins trailing the instantaneous velocity through the apex.
    const scale=unit*(1.32-.72*k-.27*Math.sin(Math.PI*k));
    pen.save();
    pen.translate(x,y);pen.rotate(angle);pen.scale(scale,scale);
    pen.fillStyle='#28231a';
    pen.beginPath();pen.moveTo(-5,-1.6);pen.lineTo(-12,-4);pen.lineTo(-11,4);pen.lineTo(-5,1.6);pen.fill();
    line(-12,0,-4,0,'#cab687',1.5);
    pen.beginPath();pen.moveTo(-7,-1.5);
    pen.quadraticCurveTo(1,-7,9,-1.3);pen.lineTo(9,1.3);
    pen.quadraticCurveTo(1,7,-7,1.5);
    const metal=pen.createLinearGradient(0,-4,0,4);
    metal.addColorStop(0,'#ffdf95');metal.addColorStop(.28,'#9f8848');
    metal.addColorStop(.57,'#4d4b29');metal.addColorStop(1,'#161310');
    pen.fillStyle=metal;pen.fill();pen.strokeStyle='#211707';pen.lineWidth=1.25;pen.stroke();
    line(5,-2.6,5,2.6,'#ffb734',1.7);line(8,0,11,0,'#ede1b0',2.6);
    pen.restore();
  }

  function mortar(b,c,x,y,w) {
    const t=b.time-c.shotAt;
    const kick=impulse(t,.038,.19);
    shadow(x,y+.359*w,w);
    pen.save();
    pen.translate(x,y);
    pen.scale(w/304,w/304);
    // Reverse the tube towards the battlefield independently of its loader.
    pen.save();
    pen.translate(-148,-152);
    pen.translate(150,0);pen.scale(-1,1);
    pen.beginPath();
    pen.moveTo(0,0);pen.lineTo(148,0);pen.lineTo(148,115);
    pen.lineTo(125,156);pen.lineTo(153,242);
    pen.lineTo(153,304);pen.lineTo(0,304);
    pen.closePath();pen.clip();
    pen.drawImage(art.barrage,304,0,154,304,0,7*kick,154,304);
    pen.restore();
    pen.translate(73,92);
    pen.rotate(.054*kick);
    pen.drawImage(art.barrage,458,0,150,304,-74,-244,150,304);
    // Keep the front of the loader's sleeve on his side of the tube.
    pen.drawImage(art.barrage,439,131,19,63,-93,-113,19,63);
    pen.restore();
    const sx=x-.38*w,sy=y-.345*w;
    if (t<.1) burst(sx,sy,w*(.32-t*2.6),t*32);
    smoke(sx,sy,w*.88,t,-1);
    for (const p of c.round?.shells||[]) {
      const elapsed=b.time-p.born;
      if (elapsed>=0 && !p.hit) shell(p,elapsed,sx,sy);
    }
  }

  function draw(b,c) {
    if (c.id===7) return tank(b,c);
    const intro=ease((b.time-b.deployed)/.51);
    const w=Math.min(W*.247,H*.15);
    const x=(c.left?0:W)+(c.left?1:-1)*w*(.48-1.03*(1-intro));
    const y=H*.599;
    if (intro<1) dust(x,y+w*.38,w,intro);
    if (c.id===6) gunner(b,c,x,y,w);
    else mortar(b,c,x,y,w);
  }
  return {draw};
})();
