'use strict';

// Scenery shares the flight projection. Only the striped edges obstruct passage.
function createTerrain(c,line,glow) {
  const mint='#78ffdf',amber='#ffd279',navy='#0a2341';
  function tag(text,x,y,color) {
    c.save();
    c.font='bold 12px sans-serif';
    c.textAlign='center';
    c.textBaseline='middle';
    const r=c.measureText(text).width/2+8;
    c.fillStyle=navy;
    c.fillRect(x-r,y-10,r*2,20);
    line(x-r,y+10,x+r,y+10,2,color);
    c.fillStyle=color;
    c.fillText(text,x,y);
    c.restore();
  }
  function lamp(x,y,on) {
    if(on) glow(x,y,13,on);
    line(x-2,y,x+2,y,4,on?'#fffce3':'#405675');
  }
  function buoy(x,y,on) {
    line(x,y-12,x,y,3,navy);
    line(x-6,y,x+6,y,5,'#e96032');
    line(x-4,y-3,x+4,y-3,2,'#fff7c4');
    lamp(x,y-12,on);
  }
  function edge(a,b,y,ice) {
    if(b<=a) return;
    const fill=c.createLinearGradient(0,y,0,y+38);
    fill.addColorStop(0,ice?'#e3ffff':'#6e8499');
    fill.addColorStop(.35,ice?'#489bdc':navy);
    fill.addColorStop(1,'rgba(13,41,81,0)');
    c.fillStyle=fill;
    c.beginPath(); c.moveTo(a,y);c.lineTo(b,y);
    for(let x=b;x>a;x-=9) c.lineTo(x,y+14+Math.abs(22*Math.sin(x*4.62)));
    c.lineTo(a,y+11); c.fill();
    line(a,y,b,y,7,navy);
    for(let x=a+3;x<b-4;x+=12) line(x,y+3,x+5,y-3,4,amber);
    line(a,y-4,b,y-4,1.6,'#fffce8');
  }
  function snow(t,w,h,storm) {
    c.save();
    c.globalAlpha=storm?.32:.69;
    for(let i=0;i<85;i++){
      const x=((i*.618+2+t*(storm?-.19:.014))%1+1)%1*w;
      const y=((i*.41+t*(storm?.62:.05)*(1+i%3))%1)*h*.76;
      line(x,y,x+(storm?-5:1),y+(storm?10:1),storm?1:1+i%2,'#e3faff');
    }
    c.restore();
  }
  function windSock(x,y,t,strength) {
    line(x,y,x,y+38,3,navy);
    for(let i=0;i<7;i++){
      const a=i*5*strength;
      const b=(1-strength)*i*4+Math.sin(i*.6-t*5)*2;
      line(x+a,y+b,x+a+5*strength,y+b+4*(1-strength),10-i,i%2?'#fff6e3':'#ff6137');
    }
    lamp(x,y-8,amber);
  }
  function draw(s,t,w,h,unit,deck,floor,target,x,y,heightPixels,elapsed,beam) {
    const n=s.index+1, g=s.m.gate, mid=w/2;
    const at=v=>mid+unit*v;
    const time=s.time+(s.result==='safe'?elapsed:0);
    c.save();
    if (n===4) {
      windSock(w*.08,h*.39,t,1);
      windSock(w*.18,h*.594,t,Math.min(1,Math.abs(s.wind)*.24));
    }
    if(n===5 || n===8) {
      const lamps=n===5?[-9,3,15]:[-14,4];
      line(at(lamps[0]),deck-30,at(lamps[lamps.length-1]),deck-30,1.4,'#d5fbff');
      lamps.forEach((a,i)=>{
        const on=n===5?s.m.target>=a-.2:Math.abs(s.m.target-a)<2;
        buoy(at(a),deck-30+Math.sin(t*3+i)*2,n===5?(on?mint:i===2?amber:null):(on && Math.cos(t*9)>0?mint:amber));
      });
    }
    if (n===6) for(let i=0;i<3;i++) buoy(at(i*34-32),deck-28+Math.sin(t*3+i)*2,amber);
    if(n===7) {
      const base=h*.661, px=target-unit*31;
      line(px,base-26,px,base+25,5,navy);
      for(let i=-3;i<=3;i++) line(px-4,base+i*7,px+4,base+i*7,2,'#fff');
      line(px-8,deck,px+8,deck,4,mint);
      tag(s.up>.13?'浪升 ↑':s.up<-.13?'浪降 ↓':s.lift>0?'浪峰':'浪谷',px,base-43,mint);
    }
    if(n===9) {
      const sx=at(Flight.supply(time)),sy=deck+unit*10;
      c.save();c.translate(sx,sy);
      c.fillStyle='#273953';
      c.beginPath();c.moveTo(-unit*30,-10);c.lineTo(unit*30,-10);
      c.lineTo(unit*26,10);c.lineTo(-unit*25,10);c.fill();
      line(-25*unit,6,26*unit,6,4,'#b45031');
      for(let i=0;i<5;i++){
        const a=(i*9-21)*unit;
        line(a,-15,a+8*unit,-15,12,i%2?'#913f2e':'#62728a');
      }
      tag('补给',0,-3,'#e3e9ff');c.restore();
    }
    if(n===10) {
      c.save();if(s.h>0) snow(t,w,h,true);c.restore();
    }
    if(n>=11 && n<=15) snow(t,w,h,false);
    if(s.aurora) {
      c.save(); c.globalCompositeOperation='lighter';
      for(let i=0;i<w;i+=3){
        const base=h*(.37+.042*Math.sin(i*.021+t)+.017*Math.sin(i*.054-t));
        const grad=c.createLinearGradient(0,base,0,base-h*.19);
        grad.addColorStop(0,'rgba(92,255,192,0)');
        grad.addColorStop(.12,'rgba(47,244,171,.6)');
        grad.addColorStop(.57,'rgba(45,107,189,.26)');
        grad.addColorStop(1,'rgba(186,41,221,0)');
        line(i,base,i,base-h*.19,3,grad);
      }
      c.restore();
    }
    if(n===14) {
      line(target-unit*23,deck-38,target-unit*23,deck,4,navy);
      lamp(target-unit*23,deck-38,amber);
      glow(target-unit*23,deck-38,60,'#ffe295aa');
    }
    if(n===16) {
      c.save();
      c.globalAlpha=Math.min(.55,s.h/70);
      for(let i=0;i<13;i++) glow((i*.38+t*.024)%1*w,h*.6+20*Math.sin(i+t),w*.36,'#d5ecff88');
      c.restore();
      for(let i=0;i<3;i++) {
        const ax=at(-13+12*i),ay=floor-heightPixels([66,33,10][i]);
        for(let j=-1;j<=1;j++) lamp(ax+j*9,ay,Math.floor(t*2)%3===i?mint:'#ffba66');
      }
    }
    if(n===17){
      const stop=beam+s.lift*unit*1.6;
      c.setLineDash([6,4]);line(target-12*unit,stop,target+26*unit,stop,2,mint);c.setLineDash([]);
      lamp(target+22*unit,stop,mint);
    }
    if(n===19){
      const cone=c.createLinearGradient(0,beam,0,h*.2);
      cone.addColorStop(0,'rgba(255,240,173,.62)');
      cone.addColorStop(1,'rgba(255,236,155,0)');
      c.fillStyle=cone;
      c.beginPath(); c.moveTo(target,beam);c.lineTo(target-unit*24,h*.2);c.lineTo(target+unit*18,h*.2);c.fill();
      tag('01',at(-16),beam+32,'#bec8d5');tag('02',target,beam+32,mint);
    }
    // The structure stays in the world. Only its approach cues expire.
    if(g){
      const progress=Flight.gateProgress(s);
      const gy=floor-heightPixels(g.h);
      if(g.bonus) {
        c.save();c.shadowBlur=14;c.shadowColor=mint;
        c.globalAlpha=1-.64*progress;
        c.beginPath(); c.ellipse(at(g.x),gy,g.r*unit,unit*3,0,0,Math.PI*2);
        c.strokeStyle=mint;c.lineWidth=3;c.stroke();
        c.restore();
      } else if(g.door){
        // Hold the doors clear of the vehicle until touchdown, even on a slow descent.
        const d=Flight.door(s.passed?s.passedAt:time), half=unit*20*d.progress;
        edge(0,target-half,gy,false);edge(target+half,w,gy,false);
        for(let side=-1;side<=1;side+=2) for(let i=0;i<6;i++) {
          lamp(target+side*(half+9+i*13),gy-11,d.open?mint:d.wait<(i+1)*2.2?amber:null);
        }
        tag(s.passed?'已入坞':d.open?'可进入':Math.ceil(d.wait)+' s',target-32*unit,gy-31,d.open?mint:amber);
      } else {
        const left=g.r?at(g.x-g.r-8):0, right=at(g.max===undefined?g.x+g.r+8:g.max+8);
        c.globalAlpha=1-.33*progress;
        if(n===16) {
          const mast=at(32);
          line(mast,gy-70,mast,deck+8,13,navy);
          line(mast,gy-68,right,gy,3,navy);
          line(mast,gy-68,w,gy,3,navy);
          line(right+6,gy,right+6,gy+22,2,navy);
          lamp(mast,gy-70,amber);
        }
        if(g.r) edge(0,left,gy,true);
        edge(right,w,gy,n!==16);
        c.globalAlpha=1-progress;
        if (n!==16) {
          const dest=at(g.x);
          for (let i=0;i<2;i++) {
            const ay=gy-23+i*10+Math.sin(t*4)*3;
            line(dest-8,ay,dest,ay+6,3,mint);
            line(dest,ay+6,dest+8,ay,3,mint);
          }
        }
        for(let side=-1;side<=1;side+=2) {
          const px=x+unit*8*side;
          const color=px<right && (!g.r || px>left)?mint:'#ff9663';
          c.setLineDash([4,3]);line(px,Math.min(y,gy),px,gy,1.5,color);c.setLineDash([]);
          lamp(px,gy,color);
        }
      }
    }
    c.restore();
  }
  function markers(s,t,unit,x,target,deck,level,elapsed) {
    c.save();
    if (s.index===8) tag('◎ 09',target+unit*15,deck-21,mint);
    if(s.m.moving && !s.result){
      const drift=s.vx-s.tx;
      const dx=Math.min(27,Math.abs(drift)*6)*Math.sign(drift);
      const y=level-34;
      if(Math.abs(dx)>3){
        c.shadowBlur=5;c.shadowColor=navy;
        const color=Math.abs(drift)>s.m.drift?'#ffb371':mint;
        line(target,y,target+dx,y,3,color);
        for(let i=-1;i<=1;i+=2) line(target+dx,y,target+dx-Math.sign(dx)*6,y+5*i,3,color);
      }
    }
    if(s.result==='safe' && !s.m.tower) for(let i=-1;i<=1;i+=2) lamp(x+unit*8*i,deck-2,mint);
    if(s.index===4 && s.result && s.result!=='safe'){
      lamp(target,deck,mint);lamp(x,deck,'#ff7641');
      line(target,deck,x,deck,2,amber);
    }
    if(s.index>=10 && s.index<15 && !s.m.tower && s.h<7 && (!s.result || elapsed<1)){
      for(let i=0;i<54;i++){
        const age=(i*.618+t*1.45)%1;
        const a=x+(i%2?1:-1)*unit*(4+age*26);
        const b=deck-25*age*Math.abs(Math.sin(i));
        c.globalAlpha=1-age;
        line(a,b,a+3,b,3,'#efffff');
      }
    }
    c.restore();
  }
  return {draw,markers};
}
