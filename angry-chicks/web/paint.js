'use strict';
function painter(art,canvas,wings,props,king) {
  const c=canvas.getContext('2d');
  const frames=[
    [49,38,350,345],[449,79,351,301],[855,40,349,343],
    [69,485,317,292],[451,453,352,346],[923,513,249,245],
    [70,893,296,320],[476,893,296,321],[880,893,301,322]
  ];
  const colors=['#ff515d','#ffdc22','#c682ff'];
  const quiet=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sprite(ctx,id,x,y,w,h,angle) {
    if(!art.naturalWidth) return;
    const [u,v,sw,sh]=frames[id];
    ctx.save();
    ctx.translate(x,y);
    if(angle) ctx.rotate(angle);
    ctx.drawImage(art,u,v,sw,sh,-w/2,-h/2,w,h);
    ctx.restore();
  }
  function icon(el,id) {
    const w=el.width,h=el.height;
    const ctx=el.getContext('2d');
    ctx.clearRect(0,0,w,h);
    if(id==='king') {
      if(king.naturalWidth) ctx.drawImage(king,378,477,168,139,0,4,w,h-8);
      return;
    }
    sprite(el.getContext('2d'),id,w/2,h/2,w,id===1?h*.88:h);
  }
  function flagship(k,time) {
    if(!king.naturalWidth || !k.hp) return;
    c.save();
    c.translate(k.x,k.y);
    const impact=effects.find(e=>e.type==='hurt' && e.age<.18);
    if(impact && !quiet) c.translate(Math.sin(impact.age*90)*4,-6);
    if(k.shield) {
      circle(0,-43,118,'#95faff55');
      circle(0,-43,118,'#caffff',4);
    }
    c.drawImage(king,69,6,502,446,-120,-158,240,213);
    if(k.hp<=3) circle(0,0,27+Math.sin(time*9)*3,'#fff39b',2);
    star(-13,-11,5+Math.sin(time*5)*2,'white');
    c.restore();
    for(const p of k.spikes) {
      c.save();c.translate(p.x,p.y);c.rotate(time*2);
      c.drawImage(king,100,481,145,135,-21,-20,42,40);
      c.restore();
    }
  }
  function line(points,color,width) {
    c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.lineWidth=width;
    c.strokeStyle=color;
    c.stroke();
  }
  function circle(x,y,r,color,stroke) {
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
    if(stroke){
      c.strokeStyle=color; c.lineWidth=stroke; c.stroke();
    } else {
      c.fillStyle=color; c.fill();
    }
  }
  function star(x,y,size,color) {
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, r=i%2?size*.32:size;
      c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*1.17);
    }
    c.fillStyle=color; c.fill();
  }
  function target(t,time) {
    c.save(); c.translate(t.x,t.y);
    c.scale(t.scale,t.scale);
    const swing=quiet?0:Math.sin(time*2.3+t.id*3)*.04;
    c.rotate(swing);
    for(const sign of [-1,1]) {
      const rope=[[10*sign,28],[15*sign,64]];
      line(rope,'#3a180d',4);line(rope,'#ae5a28',1.3);
    }
    sprite(c,6+t.color,0,2,71,74);
    sprite(c,3,1,74,70,63,-swing*.55);
    c.restore();
  }
  const parts=[
    [116,113,432,420],[722,173,413,334],[136,751,396,414],[732,650,388,539],
    [43,174,358,464],[445,222,361,416],[847,174,365,465],
    [46,827,328,256],[456,827,332,256],[866,827,339,256]
  ];
  function part(id,x,y,w,h) {
    const image=id<4?props:wings;
    if(!image.naturalWidth) return;
    const [u,v,sw,sh]=parts[id], k=image.naturalWidth/1254;
    c.drawImage(image,u*k,v*k,sw*k,sh*k,x-w/2,y-h/2,w,h);
  }
  function prop(p,time) {
    c.save();c.translate(p.x,p.y);
    if(p.type==='stars'){
      const size=57+Math.sin(time*4)*3;
      c.shadowColor='#fff9aa';c.shadowBlur=10;
      part(0,0,0,size,size);
      for(let i=0;i<5;i++){
        const a=i*1.257+time*.45;
        star(35*Math.cos(a),35*Math.sin(a),4+Math.sin(time*5+i)*2,'#fffde8');
      }
    } else if(p.type==='pads') {
      const kick=effects.find(e=>e.type==='pads' && e.x===p.x && e.y===p.y);
      const amount=kick ? Math.sin(kick.age*36)*Math.exp(-kick.age*9) : 0;
      c.rotate(p.angle);
      part(1,0,amount*7,46,36-amount*14);
      const end=-45-Math.sin(5*time)*2;
      for(const [color,width] of [['#64230c',6],['#ffda20',3]]) {
        line([[0,-26],[0,end]],color,width);
        line([[-6,end+6],[0,end],[6,end+6]],color,width);
      }
    } else if(p.type==='boxes') part(2,0,0,43,43);
    else {
      part(3,0,-6,38,52);
      star(4,-26,4+Math.sin(time*13)*2,'#fffdda');
    }
    c.restore();
  }
  function sling(s,drag,time) {
    const y=drag ? drag.y : Flight.anchor+Math.sin(time*3)*1.2;
    const x=drag ? drag.x : 200, ready=s.stage==='ready';
    c.save();c.translate(200,665);c.scale(1,.17);
    circle(0,0,38,'rgba(59,77,12,.36)');c.restore();
    sprite(c,4,200,629,103,83);
    const dip=ready?y+16:600;
    const belt=[[163,601],[x-12,dip],[x,dip+4],[x+12,dip],[237,601]];
    line(belt,'#471606',6);line(belt,'#e43b25',3);
    if(!ready) return;
    line([[x-16,dip-3],[x,dip+5],[x+16,dip-3]],'#49180b',10);
    line([[x-16,dip-3],[x,dip+5],[x+16,dip-3]],'#b32a1c',7);
    sprite(c,s.kind,x,y-1,54,s.kind===1?44:51,drag ? drag.vx/1600 : 0);
    if(!drag){
      for(let i=0;i<3;i++){
        const a=i*.42+.32;
        const end=36+Math.sin(time*5)*1.4;
        const ray=[[x+28*Math.sin(a),y-28*Math.cos(a)],[x+end*Math.sin(a),y-end*Math.cos(a)]];
        line(ray,'#4b200e',4);line(ray,'#ffe423',2);
      }
    }
  }
  function bird(b) {
    const color=b.hot?'#ffce16':['#fff7a6','#fff','#ff9140'][b.kind];
    b.trail.forEach((p,i)=>{
      c.globalAlpha=(i+1)*.065;
      circle(p.x,p.y,(i+1)*(b.hot?1.25:.82),color);
      if(b.hot && i%2===0) star(p.x+(i%4?14:-14),p.y,5,'white');
    });
    c.globalAlpha=1;
    const flap=Math.sin(b.phase),size=b.r*2.02;
    c.save();
    c.translate(b.x,b.y);
    c.rotate(Math.atan2(b.vx,Math.abs(b.vy)+160)*.56);
    if(b.hot) {
      c.shadowColor='#ffbe00';c.shadowBlur=10;
      circle(0,0,size*.62,'#ffed6288');
      c.shadowBlur=0;
    }
    // Shoulder pivots stay fixed to the body. The wing tip traces a circular arc.
    const sweep=.36+.93*flap;
    for(const side of [-1,1]){
      c.save();
      c.scale(side,1);
      c.translate(size*.375,size*.09);
      c.rotate(-sweep);
      part(7+b.kind,size*.28,0,size*.7,size*.49);
      c.restore();
    }
    part(4+b.kind,0,-size*(.08+.035*flap),size,size*(b.kind===1?1.08:1.21));
    c.restore();
  }
  let effects=[];
  function add(e) {
    if(e.x==null) return;
    effects.push(Object.assign({age:0},e));
    if(e.combo>=2 || e.type==='stars' || e.type==='hurt') {
      const damage=(e.critical?'弱点击破 ':'')+'−'+e.loss+(e.hp===3?'  加速！':'');
      effects=effects.filter(f=>f.type!=='label');
      effects.push({type:'label',age:0,x:Math.min(345,Math.max(55,e.x)),y:Math.max(102,e.y-25),
        text:e.type==='hurt'?damage:e.combo ? e.combo+' 连击！' : '闪电穿透！'});
    }
  }
  function effect(e) {
    const t=e.age;
    if(e.type==='label'){
      c.save();
      c.globalAlpha=Math.min(1,(.72-t)*4);
      c.translate(e.x,e.y-t*45);
      c.rotate(-.08);
      c.font='900 18px sans-serif';c.textAlign='center';
      c.strokeStyle='#59220e';c.lineWidth=4;c.fillStyle='#fff074';
      c.strokeText(e.text,0,0);c.fillText(e.text,0,0);c.restore();
    } else if(e.type==='boxes'){
      for(let i=0;i<9;i++){
        const angle=i*2.4, distance=t*142;
        c.save();
        c.translate(e.x+Math.cos(angle)*distance,e.y+Math.sin(angle)*distance+t*t*240);
        c.rotate(angle+t*10);
        c.globalAlpha=1-t/.72;
        line([[-5,0],[6,0]],'#753413',7);line([[-4,0],[5,0]],'#ffae4b',4);
        c.restore();
      }
    } else if(e.type==='hit'){
      const x=e.x,y=e.y+73*e.scale;
      if(t<.48){
        c.globalAlpha=1-t/.48;
        sprite(c,3,x,y-115*t+680*t*t,68*e.scale,62*e.scale,t*7);
        c.globalAlpha=1;
      }
      if(t<.32) circle(x,e.y,t*178,'rgba(255,255,255,'+(1-t/.32)+')',5);
      for(let i=0;i<14;i++){
        const a=i*2.4, d=18+t*(100+(i%3)*54);
        star(x+Math.cos(a)*d,e.y+Math.sin(a)*d+t*t*220,8*(1-t/.72),i%2?'white':colors[e.color]);
      }
    } else if(t<.34) {
      const large=e.type==='blast', r=(large?e.radius:34)*Math.sqrt(t/.34);
      c.globalAlpha=1-t/.34;
      circle(e.x,e.y,r,'#fff9b5',large?14:4);
      if(large) {
        circle(e.x,e.y,r+8,'#ff9824',5);
        circle(e.x,e.y,r,'#ffcd4855');
        for(let i=0;i<12;i++) star(e.x+Math.sin(i*2.4)*r,e.y+Math.cos(i*2.4)*r,15,'white');
      }
      c.globalAlpha=1;
    }
  }
  function draw(s,drag,delta) {
    const time=quiet?0:s.time;
    c.setTransform(canvas.width/400,0,0,canvas.height/777,0,0);
    c.clearRect(0,0,400,777);
    c.lineCap=c.lineJoin='round';
    [[44,147],[18,161],[280,49],[386,190],[279,361],[303,356],[38,307]].forEach(([x,y],i)=>{
      star(x,y,(i%2?2.3:4.5)+Math.sin(time*2+i)*1.3,'white');
    });
    s.props.forEach(p=>prop(p,time));
    if(s.boss) flagship(s.boss,time);
    s.targets.forEach(t=>target(t,time));
    if(drag) {
      Flight.path(drag,s).forEach((p,i)=>{
        if(p.hit){
          circle(p.x,p.y,11,'#512a19',5);
          circle(p.x,p.y,11,p.critical?'#ff294f':'#ffdf34',3);
          if(p.critical) star(p.x,p.y,8,'#fff6a3');
        } else if(p.blocked) {
          for(const d of [-1,1]) line([[p.x-7,p.y-7*d],[p.x+7,p.y+7*d]],'#8a32b9',5);
        } else {
          circle(p.x,p.y,3.7,'rgba(27,113,116,.4)',1.6);
          circle(p.x,p.y,3.4+Math.sin(i*.75+time*9)*.6,p.hot?'#ffde26':'white');
        }
      });
    } else if(s.stage==='ready' && !s.index && s.available.length===3) {
      for(let i=0;i<7;i++) circle(200,376+i*16.8,2.5+Math.sin(time*4+i)*.35,'white');
    }
    sling(s,drag,time);
    s.birds.forEach(bird);
    effects=effects.filter(e=>(e.age+=delta)<.72);
    effects.forEach(e=>{if(e.type!=='label') effect(e);});
    effects.forEach(e=>{if(e.type==='label') effect(e);});
  }
  return {icon,add,draw,clear:()=>{effects=[];}};
}
