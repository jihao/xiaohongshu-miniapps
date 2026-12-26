'use strict';

// The plume stays in world space when the launcher recoils. Older exhaust
// widens and drifts up while the hot core follows the tail of the rocket.
function drawRocket(p,age) {
  const sx=p.start.x*W,sy=p.start.y*H,dx=p.x*W-sx,dy=p.y*H-sy;
  const distance=Math.hypot(dx,dy);
  const f=clamp(age/p.life,0,1);
  const k=f*(1.45-.45*f);
  const size=unit*(1.15-.73*k);
  const travel=distance*k;
  const tail=Math.max(0,travel-16*size);
  const fade=1-clamp((age-p.life)/.56,0,1);
  pen.save();
  pen.translate(sx,sy);
  pen.rotate(Math.atan2(dy,dx));
  pen.lineCap='round';
  if (tail>0) {
    const count=clamp(Math.ceil(distance/(4*unit)),12,54);
    const n=Math.ceil(tail/distance*count);
    let lastX=0,lastY=0;
    for(let i=0;i<=n;i++) {
      const x=Math.min(tail,i*distance/count);
      const u=x/distance;
      const spent=Math.max(0,age-p.life*u);
      const curl=Math.sin(i*.63+age*3)+.48*Math.cos(i*1.77);
      const y=unit*spent*(8+curl*6);
      const r=unit*(1.18-.63*u)*(3.1+Math.sqrt(spent)*13);
      pen.globalAlpha=fade*fade*(.91-.63*Math.min(1,spent*1.6));
      if(i) {
        line(lastX,lastY,x,y,'#ccd0d0a8',r*1.75);
        line(lastX,lastY,x,y,'#fffffff0',r*.84);
      }
      disc(x,y+curl*r*.35,r*(.64+.21*Math.sin(i*2.3)),'#ffffffe0');
      disc(x,y-curl*r*.48,r*.76,'#f1f5ffc2');
      lastX=x;lastY=y;
    }
  }
  if (f<1) {
    pen.globalAlpha=1;
    pen.translate(travel,0);
    pen.scale(size,size);
    const glow=pen.createRadialGradient(-16,0,0,-16,0,13);
    glow.addColorStop(0,'#fffbd6');
    glow.addColorStop(.38,'#ffb430c4');
    glow.addColorStop(1,'#ff580000');
    disc(-16,0,13,glow);
    line(-28-2*Math.sin(age*166),0,-12,0,'#ff9828',4.6);
    line(-25,0,-11,0,'#fffde6',2.7);
    line(-16,0,-5,0,'#30281a',4.5);
    line(-15,-1,-6,-1,'#cfaf7d',1.4);
    pen.fillStyle='#302d1b';
    pen.beginPath();pen.moveTo(0,0);pen.lineTo(-7,-4);pen.lineTo(-12,-3);
    pen.lineTo(-12,3);pen.lineTo(-7,4);pen.closePath();pen.fill();
    line(-10,-1.7,-5,-1.7,'#b8b486',2);
    line(-11,-3,-11,3,'#d49d41',1.4);
  }
  pen.restore();
}

function drawMissiles(b,muzzle) {
  for (const p of b.missiles) {
    if (p.id===3) continue;
    if (!p.start) p.start={x:muzzle.x/W,y:muzzle.y/H};
    const f=(b.time-p.born)/p.life;
    const sx=p.start.x*W,sy=p.start.y*H,dx=p.x*W-sx,dy=p.y*H-sy;
    const x=sx+dx*f,y=sy+dy*f;
    pen.save();
    pen.translate(x,y);
    pen.rotate(Math.atan2(dy,dx));
    pen.scale(unit*(1-.56*f),unit*(1-.56*f));
    line(-22,0,0,0,'#ffbc58aa',6);
    line(-18,0,0,0,'#fff7c1',2);
    pen.restore();
  }
}

function scope(b) {
  if (b.gun!==4 || !b.firing || b.armed || b.reload || b.mode==='rest') return;
  const x=W*b.aim.x,y=H*b.aim.y;
  const r=Math.min(W*.225,H*.113);
  pen.save();
  pen.beginPath();
  pen.arc(x,y,r,0,Math.PI*2);
  pen.clip();
  const dx=field.width/W,dy=field.height/H;
  pen.drawImage(field,(x-r*.6)*dx,(y-r*.6)*dy,r*1.2*dx,r*1.2*dy,x-r,y-r,2*r,2*r);
  disc(x,y,r,'#e9cd980d');
  for(let i=0;i<4;i++) {
    pen.save();
    pen.translate(x,y);
    pen.rotate(i*Math.PI/2);
    line(0,r,0,14,'#19160f',2);
    line(0,14,0,0,'#19160f',.9);
    for(let j=1;j<=6;j++) line(-4,r*j/7,4,r*j/7,'#19160f',1);
    pen.restore();
  }
  pen.restore();
  for(const [w,c] of [[7,'#071219'],[2,'#ad946f']]) {
    pen.beginPath();
    pen.arc(x,y,r,0,Math.PI*2);
    pen.strokeStyle=c;
    pen.lineWidth=w;
    pen.stroke();
  }
}
