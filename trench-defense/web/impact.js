'use strict';

const Impact=(()=>{
  const duration=.64, strike=.23;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  function trigger(b,shot) {
    if (!shot.critical || b.time-(b.lastFocus??-10)<6 ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    b.focus={shot,age:0};
    b.lastFocus=b.time;
  }
  function advance(b,dt) {
    const f=b.focus;
    if (!f) return dt;
    if (!b.playable()) { b.focus=null; return dt; }
    const slow=Math.min(duration-f.age,dt);
    const before=f.age;
    f.age+=slow;
    f.shot.visualOffset=f.age*(1-.085);
    if (before<strike && f.age>=strike) {
      invoke('vibrateShort',9500,{type:'medium'});
      if (f.explode) CombatSound.blast();
    }
    if (f.age>=duration) b.focus=null;
    // Below the shortest automatic fire interval even with all upgrades.
    return dt-slow+slow*.085;
  }
  // Coordinate only the struck enemy and its fragments with the close-up.
  // Keep their visual clocks continuous on returning to normal speed.
  function age(event,b) {
    const f=b.focus;
    const dt=b.time-event.born;
    if (f && (event.point===f.shot || event.enemy===f.shot.target || event.point?.wreck===f.shot.target)) {
      const t=(f.age-strike)*.75;
      event.offset=Math.max(0,t-dt);
      return t;
    }
    return dt+(event.offset||0);
  }
  function camera(b) {
    const f=b.focus;
    if (!f || !b.playable()) return null;
    const {age,shot}=f;
    const amount=smooth(age/.19)*smooth((duration-age)/.19);
    const zoom=1+amount*clamp(.31/shot.targetHeight-1,1.15,3);
    const x=shot.x*W,y=shot.y*H;
    const tx=clamp((W*.5-x)*amount+x-x*zoom,W*(1-zoom),0);
    const ty=clamp((H*.43-y)*amount+y-y*zoom,H*(1-zoom),0);
    pen.translate(tx,ty);
    pen.scale(zoom,zoom);
    return {age,amount,x:tx+x*zoom,y:ty+y*zoom,zoom};
  }

  function closeup(c) {
    const {x,y,age,amount}=c;
    pen.save();
    pen.globalAlpha=amount;
    const edge=pen.createRadialGradient(x,y,H*.06,x,y,H*.59);
    edge.addColorStop(0,'#27170300');
    edge.addColorStop(.62,'#24140570');
    edge.addColorStop(1,'#0c0804ec');
    pen.fillStyle=edge;
    pen.fillRect(0,0,W,H);
    const t=age-strike;
    if (t>=0) {
      pen.translate(x,y);
      pen.scale(unit,unit);
      pen.lineCap='round';
      const d=18+16*smooth(t/.18);
      for(let i=0;i<4;i++){
        line(d,d,d+9,d+9,'#43200f',5);
        line(d,d,d+9,d+9,'#ffce74',2.8);
        pen.rotate(Math.PI*.5);
      }
      pen.textAlign='center';
      pen.font='900 19px sans-serif';
      pen.lineJoin='round';
      pen.lineWidth=4;
      pen.strokeStyle='#3a1b0c';
      pen.fillStyle='#ffe1a2';
      const px=clamp(0,52-x/unit,(W-x)/unit-52),labelY=82+smooth(t/.26)*11;
      pen.strokeText('要害命中',px,labelY);
      pen.fillText('要害命中',px,labelY);
    }
    pen.restore();
  }

  function glow(x,y,r,core,mid,edge) {
    const fill=pen.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,core);
    fill.addColorStop(.46,mid);
    fill.addColorStop(1,edge);
    disc(x,y,r,fill);
  }
  // Ballistic chips and sparks. Seed with the shot so trajectories stay coherent
  // without allocating or updating an object per fragment on every frame.
  function fragments(x,y,r,t,count,metal,seed) {
    const flight=t*(1.85-.85*t);
    for(let i=0;i<count;i++){
      const a=i*2.4+seed,k=.42+(i*13%19)/18;
      const vx=Math.cos(a)*r*k,vy=(Math.sin(a)*.88-.69)*r*k;
      const px=x+vx*flight,py=y+vy*flight+r*1.56*t*t;
      if (py>y+r*.62) continue;
      const size=r*(.015+.009*(i%5));
      if ((metal && i%3!==1) || i%4===0) {
        const length=.22*(1-t);
        const ex=px-vx*length,ey=py-(vy+r*1.9*t)*length;
        line(ex,ey,px,py,'#ff77196b',size*2.3);
        line(ex,ey,px,py,i%2?'#fff6ba':'#ffbb42',Math.max(.7,size*.79));
      } else {
        pen.save();
        pen.translate(px,py);
        pen.rotate(a+12*t*k);
        pen.scale(size,size);
        pen.fillStyle=metal?'#302c28':'#4b301d';
        pen.beginPath();pen.moveTo(-1.8,-.3);pen.lineTo(.2,-1);pen.lineTo(1.65,.42);
        pen.lineTo(.21,.97);pen.closePath();pen.fill();
        line(-1.8,-.3,.2,-1,metal?'#e5ddbe':'#d9a272',.51);
        pen.restore();
      }
    }
  }
  function hit(p,t,zoom,seed) {
    const x=p.x*W,y=p.y*H,r=unit*(p.critical?78:p.armor?53:p.hit?37:22)/Math.sqrt(zoom);
    if (t<.32 && p.hit) burst(x,y,r*(.53-t),seed);
    if (t<.47 && p.armor) glow(x,y,r*.65,'#fff0a6','#ff9b384d','#ee550000');
    if (!p.armor) glow(x,y-r*.53*t,r*(.18+.66*t),'#dba568ad','#b3855973','#94663c00');
    fragments(x,y,r,t,p.critical?38:p.hit?14:6,p.armor || p.helmet,seed);
  }
  // Fire and smoke share the two barrage tiles. These are visual dimensions,
  // independent of the damage radius, projectile travel and the hit test.
  const blasts={
    tank:    {life:1.16,radius:1.08,height:1,    chips:32},
    mortar:  {life:1.16,radius:1.02,height:1,    chips:32},
    follow:  {life:1.16,radius:.85, height:1,    chips:32},
    rocket:  {life:1.06,radius:1.14,height:1.01, chips:44},
    cannon:  {life:1.02,radius:1.24,height:.90,  chips:46},
    wreck:   {life:1.20,radius:.98, height:1.08, chips:34},
    grenade: {life:.83, radius:.79, height:.74,  chips:30},
    mine:    {life:.78, radius:.65, height:1.12, chips:23},
    air:     {life:.94, radius:.80, height:1.04, chips:19}
  };
  function blastStyle(p) {
    if (p.crew===7) return blasts.tank;
    if (p.crew===5) return p.index?blasts.follow:blasts.mortar;
    if (p.weapon===3) return blasts.rocket;
    if (p.weapon===5) return blasts.cannon;
    return blasts[p.source]||blasts.wreck;
  }
  function blast(p,t,style,zoom) {
    const x=p.x*W,y=p.y*H;
    const ground=style===blasts.mine || style===blasts.grenade;
    const air=style===blasts.air;
    const shell=style===blasts.rocket || style===blasts.cannon;
    const r=Math.min(H*.129,W*.25)*style.radius/Math.sqrt(zoom);
    const spread=1-(1-t)**10;
    const seed=x*.015+(p.index||0)*1.8;
    pen.save();
    pen.translate(x,y);
    pen.scale(1,.24);
    glow(0,0,r*(.25+spread*1.55),'#1e1008f5','#402815be','#1c100600');
    if (t<.33) {
      pen.beginPath();pen.arc(0,0,r*(.23+spread*1.5),0,Math.PI*2);
      pen.strokeStyle='rgba(255,210,137,'+(.66-2*t)+')';
      pen.lineWidth=r*(.023+.41*t);pen.stroke();
    }
    pen.restore();
    const size=r*(.54+1.47*spread);
    const lift=r*(t*.93-.24);
    if (t<.34) glow(x,y-.25*r,r*(1.87-t*3),'#fff9c6','#ff8a1380','#ff5b0900');
    pen.save();
    pen.translate(x+r*t*.31,y-lift);
    pen.scale(Math.sin(seed)>0?1:-1,style.height);
    // Successive bombs vary in width and lift. Let the old smoke clear
    // while the next impact is still visible in the same strip of ground.
    if (air) pen.scale(.94+.09*Math.sin(seed),1+.12*Math.cos(seed));
    if (t>.075) {
      pen.save();
      pen.globalAlpha*=ease((t-.075)/.34)*(air?.57:ground?.67:shell?.65:.85);
      pen.drawImage(art.barrage,304,304,304,304,-size*.52,-size*.93,size*1.05,size);
      pen.restore();
    }
    if(t<.68) {
      pen.globalAlpha*=1-ease((t-.235)/.445);
      pen.drawImage(art.barrage,0,304,304,304,-size*.5,-size*.87,size,size);
    }
    pen.restore();
    if (t<.24) {
      const flash=1-t/.24;
      glow(x,y-r*.21,r*flash*.97,'#fffdf5','#ffcb59d2','#ff7d0600');
      burst(x,y-r*.26,r*flash*.86,seed);
    }
    if (t<.74) fragments(x,y,r*1.49,t/.74,style.chips,!ground,seed);
    const skirt=ground?1.22:1;
    for (let i=-4;i<=4;i++) {
      const dx=r*i*.304*spread*skirt;
      glow(x+dx,y-.18*r*t,r*(.14+.22*spread)*skirt,'#ce9055ab','#ba884c6e','#88634000');
    }
    if (p.count && t>.12 && (!p.rx || p.rx>=.2)) {
      pen.textAlign='center';pen.font='bold '+21*unit+'px sans-serif';
      pen.fillStyle='#ffedaf';pen.shadowColor='#331806';pen.shadowBlur=5;
      pen.fillText('击退 × '+p.count,x,y-r*(1.13+t*.55));
    }
  }
  return {trigger,advance,age,camera,closeup,hit,blast,blastStyle,strike,duration};
})();
