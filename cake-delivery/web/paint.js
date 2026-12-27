'use strict';
// Each row contains five angles. Mirror the intermediate views for a full turn.
function vehicleSprite(c,sheets,index,angle,x,y,width,height,gold) {
  const rects=[
    [[54,24,226,272],[343,24,300,276],[663,24,336,273],[1023,24,300,277],[1360,23,243,269]],
    [[40,335,253,287],[335,335,300,287],[656,335,342,287],[1025,335,302,287],[1367,335,232,287]],
    [[37,703,258,207],[309,703,320,208],[637,703,367,206],[1011,703,324,208],[1341,703,270,208]],
    [[44,60,245,236],[340,56,300,244],[654,55,346,244],[1019,58,305,242],[1360,56,242,238]],
    [[41,348,255,259],[325,347,323,262],[650,347,347,259],[1014,347,318,267],[1350,347,256,262]],
    [[28,700,270,211],[307,700,330,211],[638,700,363,211],[1014,700,321,211],[1345,700,266,211]],
    [[132,24,253,434],[567,24,375,433],[1028,64,472,372],[89,552,384,443],[624,556,285,441]]
  ];
  const image=sheets[Math.floor(index/3)], k=image.naturalWidth/(index===Drive.scooter?1536:1620);
  const r=rects[index][angle>4?8-angle:angle];
  const scale=Math.min(width/r[2],height/r[3]), w=scale*r[2], h=scale*r[3];
  c.save();
  c.translate(x,y);
  if(angle>4) c.scale(-1,1);
  if(gold && 'filter' in c) c.filter='sepia(1) saturate(3.8) brightness(1.13)';
  c.drawImage(image,r[0]*k,r[1]*k,r[2]*k,r[3]*k,-w/2,-h/2,w,h);
  c.restore();
}
function Painter(canvas, coast, pieces, stickers, sweets, views, bases, carsA, carsB, scooter) {
  const sheets=[carsA,carsB,scooter];
  const c = canvas.getContext('2d');
  const cream = '#fff3d9', brown = '#612e1d', red = '#ea503d', teal = '#14565a';
  const sprites = {
    berry:[140,81,350,450], blue:[780,165,300,300],
    plaque:[51,760,518,387], car:[680,660,490,554]
  };
  let H, top, cakeScale;
  function size(h) {
    H = h;
    c.setTransform(canvas.width/911,0,0,canvas.height/H,0,0);
    c.lineJoin = c.lineCap = 'round';
  }
  function sprite(key,x,y,w,h) {
    if(key==='chip') {
      const k=sweets.naturalWidth/700;
      c.drawImage(sweets,322*k,139*k,56*k,73*k,x-w/2,y-h/2,w,h);
      return;
    }
    const a = sprites[key], k = pieces.naturalWidth/1254;
    c.drawImage(pieces,a[0]*k,a[1]*k,a[2]*k,a[3]*k,x-w/2,y-h/2,w,h);
  }
  function sticker(x,y,w,h,dx,dy,dw,dh) {
    const k = stickers.naturalWidth/1774;
    c.drawImage(stickers,x*k,y*k,w*k,h*k,dx,dy,dw,dh);
  }
  function label(text,x,y,size,color,outline) {
    c.font = '900 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textBaseline='middle';
    c.textAlign='center';
    if (outline) {
      c.strokeStyle=outline;
      c.lineWidth=size*.14;
      c.strokeText(text,x,y);
    }
    c.fillStyle=color;
    c.fillText(text,x,y);
  }
  function box(x,y,w,h,r,color,stroke,weight) {
    c.beginPath();
    c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);
    c.arcTo(x,y,x+w,y,r);
    c.fillStyle=color;
    c.fill();
    if (stroke) {
      c.strokeStyle=stroke;
      c.lineWidth=weight||4;
      c.stroke();
    }
  }
  function oval(x,y,w,h,color) {
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
  }
  function polygon(pts,color) {
    c.beginPath();
    pts.forEach(p=>c.lineTo(p[0],p[1]));
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  function sugar(kind) {
    if(kind==='galaxy') {
      sticker(1050,510,362,332,-58,-56,116,110);
      return;
    }
    if(kind==='sakura') {
      for(let i=0;i<5;i++) {
        c.rotate(2*Math.PI/5);
        oval(0,-33,27,38,'#be3653');
        oval(0,-37,25,33,'#ff7387');
        oval(-3,-44,20,23,'#ffacb9');
        oval(-8,-52,7,9,'#ffe3d7');
      }
      circle(0,0,17,'#ffd34c');
      circle(-4,-4,8,'#fff4ad');
    } else {
      for(let i=0;i<6;i++){
        c.rotate(Math.PI/3);
        polygon([[-10,0],[-10,-28],[-25,-41],[-17,-47],[0,-38],[17,-47],[25,-41],[10,-28],[10,0]],'#458ad9');
        box(-7,-58,14,60,7,'#fff7ee');
        polygon([[-20,-46],[0,-34],[20,-46],[20,-36],[0,-22],[-20,-36]],'#d2faff');
      }
      circle(0,0,17,'#66ccff');
      circle(-3,-4,8,'#fff');
    }
  }
  function cake(s,seatHeight) {
    if(s.cake==='cream') {
      c.drawImage(coast,0,486,911,944,0,0,911,944);
    } else {
      c.drawImage(coast,0,1430,911,296,0,0,911,944);
      const index=['sakura','snow','galaxy'].indexOf(s.cake);
      if(index>=0) {
        const w=bases.naturalWidth/3;
        c.drawImage(bases,index*w,0,w,bases.naturalHeight,-44,37,988,925);
      } else {
        const k=sweets.naturalWidth/700;
        const left=s.cake==='cheese' ? 3 : 380;
        c.drawImage(sweets,left*k,39*k,316*k,294*k,-27,73,948,857);
      }
    }
    if (seatHeight) c.drawImage(coast,0,1430,911,296,0,944,911,seatHeight-944);
    c.save();
    c.translate(446,421);
    c.scale(1,.875);
    if (s.melt) {
      for(let i=0;i<11;i++){
        const a = i*.25+.32;
        oval(306*Math.cos(a),323*Math.sin(a),16,16+s.melt*(40+14*Math.cos(i*7)), '#fff3dd');
      }
    }
    // Frosting furrows only appear under pieces that have actually moved.
    s.items.forEach(p=>{
      if (!p.trail.length) return;
      c.beginPath();
      c.moveTo(p.x0,p.y0);
      p.trail.forEach(q=>c.lineTo(q.x,q.y));
      c.lineWidth=p.r*.83;
      c.strokeStyle='rgba(181,106,44,.19)';
      c.stroke();
      c.lineWidth=p.r*.65;
      c.strokeStyle=s.cake==='cocoa'?'#b86c51':s.cake==='cheese'?'#ffcef1':'rgba(255,250,231,.88)';
      c.stroke();
      c.lineWidth=p.r*.24;
      c.strokeStyle=p.kind==='berry'?'rgba(235,73,47,.28)':'rgba(157,98,62,.16)';
      c.stroke();
    });
    s.items.forEach(p=>{
      c.save();
      c.translate(p.x,p.y);
      c.rotate(p.angle);
      if (p.fell) c.scale(.81,.81);
      if(p.kind===s.cake) {
        oval(4,9,p.r,p.r,'rgba(75,32,77,.22)');
        sugar(p.kind);
        c.restore();
        return;
      }
      if(s.cake==='sakura' && p.kind==='berry') c.scale(.81,.81);
      const w=p.kind==='berry'?165:p.kind==='blue'?p.r*2.25:p.kind==='chip'?105:272;
      const h=p.kind==='berry'?210:p.kind==='blue'?w*1.11:p.kind==='chip'?137:212;
      c.translate(0,p.kind==='berry'?-20:0);
      for(let i=1;i<5;i++) oval(4,h*.13,w*(.36+.033*i),h*(.34+.03*i),'rgba(112,50,22,.08)');
      sprite(p.kind,0,0,w,h);
      c.restore();
    });
    c.restore();
  }
  function cone(x) {
    c.save();
    c.translate(x,0);
    oval(6,1,32,7,'#41262562');
    box(-26,-7,52,10,4,'#793624');
    box(-25,-11,50,9,4,'#f98125');
    polygon([[-18,-9],[-5,-60],[5,-60],[18,-9]],'#ed4f16');
    polygon([[-15,-21],[-12,-33],[12,-33],[15,-21]],'#fff6ce');
    polygon([[-9,-43],[-7,-51],[7,-51],[9,-43]],cream);
    polygon([[-13,-9],[-4,-58],[-2,-58],[-6,-9]],'#ffffff62');
    c.restore();
  }
  function barricade(s) {
    oval(5,0,110,11,'#30253766');
    for(const x of [-69,69]) {
      box(x-8,-91,16,88,4,'#6d4539');
      box(x-22,-10,44,11,4,'#3f3233');
      const flash=Math.sin(10*s.time)>0;
      if(flash) circle(x,-96,25,'#ffaa2259');
      circle(x,-96,15,'#863623');
      circle(x,-96,11,flash?'#fff678':'#ff761d');
      circle(x-3,-99,4,cream);
    }
    box(-97,-79,194,49,6,'#fff2cc','#743720',5);
    for(let x=-89;x<72;x+=40)
      polygon([[x,-34],[x+17,-34],[x+35,-75],[x+18,-75]],'#ee5022');
    box(-54,-142,108,66,12,'#593730','#ffb523',6);
    polygon([[-42,-109],[-6,-133],[-6,-119],[35,-119],[35,-99],[-6,-99],[-6,-85]],'#ffe876');
  }
  function roadUsers(s,point) {
    const project=(distance,side,draw)=>{
      if(distance>44 || distance< -7) return;
      const p=point(distance);
      c.save();
      c.translate(p.x+side*p.z,p.y);
      c.scale(p.z,p.z*Math.min(1,570/top));
      draw();
      c.restore();
    };
    for(const r of s.route) {
      if(r.kind!=='works' || r.end<s.d-7 || r.start>s.d+44) continue;
      for(let m=r.end;m>r.start;m-=3) {
        project(m-s.d,43,()=>{cone(0);cone(151);});
      }
      project(r.start-s.d,114,()=>barricade(s));
    }
    const v=s.oncoming;
    if(!v) return;
    project(v.distance,-Drive.rightLane,()=>{
      oval(4,-5,91,14,'#2e213766');
      if(s.chapter===3) {
        for(const side of [-1,1]) {
          const x=side*53;
          const beam=c.createLinearGradient(0,-31,0,76);
          beam.addColorStop(0,'#fff7ac9e');
          beam.addColorStop(1,'#fff6a100');
          polygon([[x-11,-35],[x+11,-35],[x+42,76],[x-42,76]],beam);
        }
      }
      const h=[196,192,100,160,172,131][v.type];
      vehicleSprite(c,sheets,v.type,0,0,-h/2,167,h,false);
    });
  }
  function road(s,pan) {
    const spring=s.chapter===1, snow=s.chapter===2, night=s.chapter===3;
    const point=Drive.roadView(s.d,s.x,s.route,s.twoWay);
    const far=44, near=-4.65;
    // Fill continuous strips rather than individual quads to avoid seams.
    const rows=[];
    for(let i=0;i<=80;i++) {
      const z=10/(10+far)+(10/(10+near)-10/(10+far))*i/80;
      rows.push(point(10/z-10));
    }
    function strip(lo,hi,color,lift,lower) {
      c.beginPath();
      rows.forEach(p=>c.lineTo(p.x+lo*p.z,p.y-(lift||0)*p.z));
      for(let i=rows.length-1;i>=0;i--) {
        const p=rows[i];
        c.lineTo(p.x+hi*p.z,p.y-(lower||0)*p.z);
      }
      c.closePath();
      c.fillStyle=color;
      c.fill();
    }
    function segment(a,b,lo,hi,color) {
      polygon([[a.x+lo*a.z,a.y],[b.x+lo*b.z,b.y],
        [b.x+hi*b.z,b.y],[a.x+hi*a.z,a.y]],color);
    }
    function along(spacing,draw) {
      for(let index=Math.floor((s.d+far)/spacing);index*spacing-s.d>near;index--){
        const distance=index*spacing-s.d;
        draw(point(distance),distance,index);
      }
    }
    function shade(y1,y2,sky,ground) {
      const g=c.createLinearGradient(0,y1,0,y2);
      g.addColorStop(0,sky);
      g.addColorStop(1,ground);
      return g;
    }
    c.save();
    // Leave the windshield frame in the foreground, hide the painted road.
    c.beginPath();
    c.moveTo(0,289); c.lineTo(911,289);
    c.lineTo(846,469); c.lineTo(426,473); c.lineTo(340,450);
    c.lineTo(170,440); c.lineTo(43,461); c.closePath();
    c.clip();
    c.fillStyle=night?shade(290,460,'#142667','#364786'):snow?shade(290,460,'#4589a9','#75cede'):shade(290,460,'#038fcd','#46e6df');
    c.fillRect(0,289,911,200);
    for(let i=0;i<105;i++) {
      const x=(i*131+Math.sin(s.time+i)*5)%910, y=291+(i*i*17)%167;
      oval(x,y,1+i%16,.4+i%3*.35,night?(i%4?'#586dd1':'#ffb486'):i%4?'#8ce3ef':'#fffaca');
    }
    // Coastal bank beyond the right shoulder.
    strip(245,5400,night?'#392952':snow?'#bacfea':shade(290,469,'#668146','#a7b446'));
    // Continue the painted hillside behind the wall, stopping before the
    // original vanishing point so the straight roadway can never show.
    c.save();
    c.beginPath();
    c.moveTo(554,289);c.lineTo(911,289);c.lineTo(911,429);c.lineTo(835,397);c.lineTo(695,344);
    c.clip();
    if(s.chapter) {
      c.drawImage(views,0,320*s.chapter-57,960,54,-40+pan,288,991,117);
    } else c.drawImage(coast,550,289,361,140,550+pan,289,361,140);
    c.restore();
    strip(-262,262,'#6d6460');
    strip(-251,251,night?shade(284,473,'#57507d','#282744'):snow?shade(284,473,'#b5cddf','#7294ae'):shade(284,473,'#c1b7b5','#807c87'));
    if (s.level===2 || (s.level===4 && s.path===Drive.paths[1].name) || s.path==='石桥巷') {
      strip(-251,251,shade(284,473,'#dbb59c','#a1776a'));
      along(1.25,(p,d,i)=>{
        const seam=point(d+.055);
        segment(p,seam,-251,251,'#896456');
        const offset=i%2 ? 0 : 63;
        for (let x=-190+offset;x<240;x+=126) segment(p,point(d+1.25),x,x+3,'#896456');
      });
    }
    strip(-208,208,'rgba(255,232,205,.13)');
    strip(173,203,'rgba(77,70,92,.07)');
    strip(-203,-173,'rgba(77,70,92,.07)');
    // Broken shadows from the row of flowering bushes.
    along(4,(p,d,i)=>{
      const n=Math.sin(i*31);
      c.save();
      c.translate(p.x+224*p.z,p.y);
      c.scale(p.z,p.z);
      c.fillStyle='rgba(57,56,81,.13)';
      c.beginPath();
      for(let k=0;k<18;k++) {
        const x=-14-k*4*(1+n*.73),y=11*Math.sin(k*2.2+i)+k*.6;
        const r=6+3*Math.sin(k+i);
        c.moveTo(x+r,y);
        c.ellipse(x,y,r,r*.46,0,0,Math.PI*2);
      }
      c.fill();
      c.restore();
    });
    for (let side=-1;side<=1;side+=2) {
      strip(side*228,side*237,night?'#9af7ff':'#fff6da');
      strip(side*250,side*300,snow?'#d6f2ff':night?'#8962bb':'#e0bd94');
      strip(side*250,side*266,'#f6dfb9');
      strip(side*290,side*299,'#f8e5c8');
    }
    along(3,(a,d)=>{
      const b=point(d+1.5);
      if(!s.twoWay) segment(a,b,-6,6,'#fff7df');
      else if(!Drive.detour(s.d+d,s.route)) {
        segment(a,point(d+3.01),-10,-3,'#ffcf4b');
        segment(a,point(d+3.01),3,10,'#ffcf4b');
      }
      for(const side of [-1,1]) {
        segment(a,b,side*250,side*266,'#d86e54');
        segment(a,point(d+.09),side*266,side*299,'#aa805f');
      }
    });
    if(s.twoWay) {
      along(14,(p,d)=>{
        if(d<0 || Drive.detour(s.d+d,s.route)) return;
        const q=point(d+1.55), l=Drive.rightLane;
        segment(q,point(d+3.5),-l-10,-l+10,'#fff9dfbf');
        polygon([[p.x-l*p.z,p.y],[q.x-(l+41)*q.z,q.y],[q.x-(l-41)*q.z,q.y]],'#fff9dfbf');
      });
      for(const r of s.route) {
        if(r.kind!=='works' || r.end<s.d+near || r.start>s.d+far) continue;
        const start=Math.max(near,r.start-s.d), end=Math.min(far,r.end-s.d);
        segment(point(start),point(end),12,225,'#513b37a6');
        for(let m=r.start;m<r.end;m+=2) {
          const t=m-s.d;
          if(t<near || t>far) continue;
          const a=point(t), b=point(t+1);
          polygon([[a.x+48*a.z,a.y],[a.x+106*a.z,a.y],[b.x+188*b.z,b.y],[b.x+130*b.z,b.y]],'#ffb73eb0');
        }
      }
    }
    function pathPoint(d) {
      const p=point(d);
      if(s.twoWay) {
        const site=Drive.detour(s.d+d,s.route);
        p.x+=Drive.rightLane*(1+2*site)*p.z;
      }
      return p;
    }
    // Chevrons are projected on the same ground plane as the lane markings.
    along(3,(p,d)=>{
      if (s.done || !s.d || d>30 || d<0) return;
      p=pathPoint(d);
      const a=pathPoint(d+1.95), b=pathPoint(d+.28);
      polygon([[p.x-45*p.z,p.y],[a.x,a.y],[p.x+45*p.z,p.y],
        [p.x+45*p.z,p.y+5*p.z],[b.x,b.y+5*b.z],[p.x-45*p.z,p.y+5*p.z]],'#15695e');
      polygon([[p.x-42*p.z,p.y],[a.x,a.y],[p.x+42*p.z,p.y],
        [b.x,b.y]],'#92ffcd');
    });
    s.route.forEach(r=>{
      const d=r.start-s.d;
      if (d<near || d>far) return;
      if(r.kind==='gate') return;
      if(r.dir) return;
      const a=point(d), b=point(d+1.4);
      for(let i=-7;i<7;i++) segment(a,b,i*33,(i+1)*33,i%2?'#ffbf37':'#493b39');
    });
    // Sunlit stone wall to the right, open railings to the left.
    strip(292,292,night?'#594173':snow?'#bcdff8':'#c09a75',0,58);
    strip(292,301,'#fff1ce',58,66);
    strip(292,292,'#855d4b',50,54);
    strip(-293,-293,'#2b5d69',42,48);
    strip(-293,-293,night?'#fa8de9':'#fff0ca',48,51);
    strip(-293,-293,'#2e6467',12,16);
    along(4,p=>{
      const x=p.x+292*p.z, z=p.z;
      box(x,p.y-48*z,z*1.5,47*z,.5*z,'#ad8460');
      box(x+2*z,p.y-47*z,z*1.5,46*z,.5*z,'#f5d7a6');
    });
    along(1.5,(p,d,i)=>{
      const z=p.z, x=p.x-293*z;
      box(x-2*z,p.y-44*z,4*z,42*z,z,'#29515a');
      if(i%3===0) {
        box(x-10*z,p.y-61*z,20*z,62*z,2*z,'#b38d73');
        box(x-10*z,p.y-59*z,13*z,57*z,2*z,'#ffe2ad');
        box(x-13*z,p.y-62*z,26*z,9*z,2*z,'#ffedce');
      }
    });
    c.restore();
    // Detail in front of the sky is not clipped at the horizon.
    c.save();
    c.beginPath(); c.rect(0,184,911,283); c.clip();
    along(1.5,(p,d,i)=>{
      if (p.x+209*p.z>915) return;
      c.save();
      c.translate(p.x+307*p.z,p.y-60*p.z);
      c.scale(p.z,p.z);
      const h=17+9*Math.cos(i*4.8);
      if(snow) {
        oval(0,-3,51,13,'#deebf9');
        if(i%3===0) {
          const a=48+16*Math.cos(i*19);
          for(let t=0;t<3;t++) {
            const w=41-t*9, y=-t*a*.54;
            polygon([[-w,y],[0,y-a],[w,y],[0,y-11]],'#1c6469');
            polygon([[-w*.9,y-11],[0,y-a],[w*.9,y-11],[0,y-23]],'#a4daea');
            polygon([[-w*.64,y-a*.46],[0,y-a],[w*.64,y-a*.46],[0,y-a*.59]],'#fffafa');
          }
        }
        c.restore();
        return;
      }
      if(night) {
        oval(0,-8,51,22,'#342a62');
        box(-2,-65,4,70,2,'#593467');
        oval(0,-55,23,29,'rgba(255,161,128,.32)');
        oval(0,-55,13,21,i%2?'#ffc361':'#fe7db9');
        oval(-4,-60,4,10,'#fffbc1');
        c.restore();
        return;
      }
      if(spring) {
        for(let j=0;j<6;j++) {
          const x=j*13-32, y=-h+10*Math.sin(i+j*11);
          circle(x,y,17,'#c35a78');
          circle(x+2,y-5,15,j%2?'#f99cb4':'#ffbed4');
          circle(x-3,y-11,8,'#ffdfdb');
          circle(x+5,y-14,4,'#fff6e9');
        }
        c.restore();
        return;
      }
      const flower=i%5!==0;
      // Small leaf clusters grow over the wall cap. World indices keep their
      // colours and spacing stable as the camera advances.
      oval(18,0,60,h,'#214d43');
      for(let j=0;j<6;j+=d>18?2:1) {
        const x=j*16-30, y=-h*.6+8*Math.cos(j*7+i*33);
        circle(x,y,17,'#366338');
        if (d>18) {
          if(flower) circle(x,y-8,8,'#ff8084');
          continue;
        }
        circle(x+3,y-5,13,j%2?'#699337':'#89a338');
        oval(x-4,y-11,7,4,'#aec651');
        if (flower && (j+i)%3!==0) {
          const fy=y+7*Math.sin(j*2+i);
          circle(x,fy,9,'#bd3651');
          circle(x+4,fy-6,7,'#ff7b83');
          circle(x-3,fy-8,5,'#ffb8a3');
          circle(x-3,fy,4,'#f96b7a');
          circle(x+2,fy-4,2,'#ffd37c');
        }
      }
      c.restore();
    });
    s.route.forEach(r=>{
      const d=r.start-s.d;
      if (d<0 || d>far) return;
      if(r.kind==='gate') {
        const p=point(d);
        c.save();
        c.translate(p.x,p.y);
        c.scale(p.z,p.z);
        for(const x of [-230,230]) {
          box(x-10,-204,20,210,7,'#fb5bc4');
          box(x-5,-202,10,203,4,'#ffe6b2');
        }
        box(-245,-225,490,43,21,'#c358be','#ffdc74',5);
        for(let i=-2;i<=2;i++) sticker(1050,510,362,332,i*85-34,-237,68,64);
        box(-229,-3,458,8,4,'#ffe268');
        c.restore();
        return;
      }
    });
    if (s.fork && !s.path) {
      const p=point(s.fork-s.d);
      c.save();
      c.translate(p.x-273*p.z,p.y);
      c.scale(p.z,p.z);
      box(-5,-102,10,102,3,'#876549');
      box(-58,-153,116,94,12,teal,cream,5);
      polygon([[-7,-71],[-7,-100],[-32,-122],[-32,-107],[-45,-107],[-45,-143],[-9,-143],[-9,-130],[-20,-130],[0,-111],[20,-130],[9,-130],[9,-143],[45,-143],[45,-107],[32,-107],[32,-122],[7,-100],[7,-71]],cream);
      c.restore();
    }
    along(6,(p,d)=>{
      const dir=Drive.aim(s.d+d,s.route);
      const wind=dir && !Drive.lane(s.d+d,s.route);
      if (Math.abs(dir)<.38 || d< -2.6) return;
      const side=dir>0?1:-1;
      c.save();
      c.globalAlpha=Drive.clamp((far-d)/5,0,1);
      c.translate(p.x-side*275*p.z,p.y);
      c.scale(side*p.z,p.z);
      box(-4,-95,8,95,2,'#554337');
      box(-30,-123,60,59,6,wind?'#7af0ee':'#ffcd49','#fff5d7',4);
      polygon([[-19,-116],[-1,-116],[21,-94],[-1,-71],[-19,-71],[2,-94]],'#572f25');
      c.restore();
    });
    if(s.twoWay && !s.done) roadUsers(s,point);
    c.restore();
  }
  function car(s,arrived,brake,home) {
    const x=arrived?461:Drive.carX(s.x), y=arrived?359:443-74*Math.min(1,590/top);
    c.save();
    c.translate(x,y);
    if(!arrived) c.scale(.87,.87);
    const bike=s.car===Drive.scooter;
    oval(5,85*Math.min(1,590/top),bike?56:101,14,'rgba(41,31,35,.42)');
    c.scale(1,Math.min(1,590/top));
    if(bike) {
      c.translate(0,88);
      // Keep the helmet below the order button on short and tall screens.
      if(home) c.scale(.82,.61/Math.min(1,590/top));
    }
    c.rotate(arrived?0:s.roll*Math.PI/180);
    if(bike) c.translate(0,-88);
    if(!arrived) c.translate(0,Math.sin(s.d*3)*1.7-s.shake*13);
    if(s.gold || s.boost) {
      for(let i=0;i<10;i++) {
        const a=(s.time*2+i*.31)%1, x=(i%2?1:-1)*(32+60*a);
        if(s.gold) sticker(1050,510,362,332,x-11,47+a*51,18,18);
        if(s.boost) oval(x*.8,45+a*57,7*(1-a),22*(1-a),i%2?'#75faff':'#b884fa');
      }
    }
    if(bike) {
      // Keep the contact patch fixed as the rider leans into the turn.
      const k=scooter.naturalWidth/1536;
      c.drawImage(scooter,1130*k,478*k,295*k,516*k,-63,-129,126,220);
      if(brake>.1) {
        circle(1,31,14,'rgba(255,47,18,.6)');
        circle(1,31,7,'#ffef95');
        circle(1,31,4,'#fffcdb');
      }
    } else if(!s.car) sprite('car',0,0,174,194);
    else {
      const h=[194,198,133,178,172,131][s.car];
      vehicleSprite(c,sheets,s.car,4,0,88-h/2,180,h,s.gold);
      if(s.gold) label('♛',0,87-h,54,'#ffdc54','#93431c');
    }
    if (!bike && brake>.1) {
      [-60,60].forEach(tx=>{
        oval(tx,42,13,14,'rgba(255,40,18,.55)');
        oval(tx,42,6,7,'#fff5ab');
      });
    }
    c.restore();
  }
  function stickY() { return Math.round(H*.882); }
  function circle(x,y,r,fill) { oval(x,y,r,r,fill); }
  function metal(y,r) {
    const g=c.createLinearGradient(0,y-r,0,y+r);
    g.addColorStop(0,'#fff8d9');
    g.addColorStop(.52,'#d59756');
    g.addColorStop(.89,'#ffe3a0');
    g.addColorStop(1,'#9b5b36');
    return g;
  }
  function speedometer(s,x,y) {
    const speed=Math.round(s.speed*3.6);
    circle(x,y+6,127,'#092c2f');
    circle(x,y,126,metal(y,126));
    circle(x,y,116,'#12393c');
    const sweep=Math.PI*1.48;
    for(let i=0;i<=32;i++) {
      c.save();
      c.translate(x,y);
      c.rotate((i/32-.5)*sweep);
      c.fillStyle=i>24?'#ff8366':cream;
      c.fillRect(-2,-106,i%4===0?6:3,i%4===0?19:10);
      c.restore();
    }
    c.beginPath();
    c.arc(x,y,81,Math.PI*.76,Math.PI*.76+sweep*speed/Math.max(80,s.car===5?115:Drive.cars[s.car].top));
    c.strokeStyle=speed>55?'#ff8258':'#6fe6c5';
    c.lineWidth=9;
    c.stroke();
    label('速度',x,y-38,29,'#ffe4a9');
    label(String(speed),x,y+12,67,cream);
    label('km/h',x,y+67,29,'#a9e6d6');
  }
  function meter(title,value,amount,x,y) {
    label(title,x,y,31,'#ffdfa7');
    label(value,x,y+48,value.length>9?33:38,cream);
    box(x-102,y+79,204,12,6,'#467174');
    const width=99*Math.min(1,Math.abs(amount));
    if (width>2) box(x+(amount<0?-width:0),y+79,width,12,1,amount<0?'#ff906f':'#78edc3');
    box(x-2,y+74,4,22,1,cream);
  }
  function joystick(s,steer,pedal) {
    const norm=Math.max(1,Math.hypot(steer,pedal));
    const dx=76*steer/norm, dy=76*pedal/norm;
    c.save();
    c.translate(455,stickY());
    circle(0,8,151,'#082d30');
    circle(0,0,150,metal(0,150));
    circle(0,0,139,'#173a3b');
    circle(0,2,128,'#286061');
    circle(0,4,100,'#124649');
    circle(0,4,87,'#0a3639');
    [pedal<0,steer>0,pedal>0,steer<0].forEach(active=>{
      polygon([[-20,-107],[0,-127],[20,-107]],active?'#85ffcb':cream);
      c.rotate(Math.PI/2);
    });
    c.translate(dx,dy);
    circle(0,12,67,'rgba(0,18,21,.48)');
    circle(0,5,67,'#80372c');
    circle(0,0,67,cream);
    const ball=c.createRadialGradient(-17,-29,3,0,0,61);
    ball.addColorStop(0,s.car?'#fff7df':'#ffb692');
    ball.addColorStop(.6,s.gold?'#ffd338':Drive.cars[s.car].color);
    ball.addColorStop(1,s.gold?'#bb6c16':['#c03629','#b8584b','#cd7019','#247da4','#11816b','#5637a8','#bc3826'][s.car]);
    circle(0,0,60,ball);
    oval(-17,-32,15,7,'#ffe3c0');
    c.restore();
  }
  function panelBase() {
    const panel=Math.round(.765*H);
    const leather=c.createLinearGradient(0,panel,0,H);
    leather.addColorStop(0,'#226363');
    leather.addColorStop(1,'#0b373b');
    box(-6,panel,923,H-panel+30,52,leather,'#dfa763',7);
    c.save();
    c.setLineDash([13,11]);
    box(9,panel+15,893,H-panel+30,42,'rgba(0,0,0,0)','#dbb786',2);
    c.restore();
  }
  function dashboard(s,steer,pedal) {
    const y=stickY();
    panelBase();
    speedometer(s,156,y);
    if(s.car) {
      const accent=s.gold?'#ffe13a':Drive.cars[s.car].color;
      for(const x of [156,758]) box(x-90,y-168,180,8,4,accent);
    }
    box(639,y-146,239,292,41,'#103d40','#d7b67f',4);
    const a=Math.round(s.acceleration*10)/10;
    meter('加速度',(a>0?'+':'')+a.toFixed(1)+' m/s²',a/12,758,y-110);
    const tilt=Math.round(s.roll*10)/10;
    meter('侧倾角',(tilt===0?'':tilt<0?'左 ':'右 ')+Math.abs(tilt).toFixed(1)+'°',tilt/12,758,y+25);
    joystick(s,steer,pedal);
    label('加速',455,y-174,31,cream);
    label('刹车',455,y+178,31,cream);
  }
  function hud(s,steer,pedal) {
    const left=Math.max(0,Math.ceil(s.ice-s.time));
    box(138,27,525,94,42,'rgba(255,248,220,.97)',brown,5);
    const choosing=s.fork && !s.path;
    label(Drive.levelLabel(s),244,64,33,teal);
    label(choosing?'岔路口':Math.ceil(s.length-s.d)+' m',404,64,33,brown);
    label('保冷 '+left+'s',555,64,33,left<9?red:teal);
    box(182,93,437,11,6,'#e5c7a3');
    box(182,93,11+426*s.d/(choosing?s.fork:s.length),11,6,'#f56647');
    const next = s.route.find(r=>r.end>s.d);
    const dist = next ? next.start-s.d : Infinity;
    const slow = s.speed<=9.2;
    const gate=next && next.kind==='gate';
    const danger = !gate && dist<(s.chapter===2?26:20) && !slow;
    const works=next && next.kind==='works';
    const meet=s.oncoming && s.oncoming.distance> -1.4;
    const warn=meet && s.x<-.25;
    let cue=s.twoWay?'沿右侧车道行驶':'沿路中间行驶';
    if (choosing) cue=s.waiting?'到达岔路口':Math.ceil(s.fork-s.d)+'米后选择路线';
    else if (meet) cue='对向来车 · '+(warn?'松手靠右':danger?'靠右减速':gate?'靠右加速':'保持右道');
    else if (works && dist<38) cue=dist>0?Math.ceil(dist)+'米后施工 · 左下绕行':'施工区 · 保持左侧';
    else if (s.path && s.d<s.fork+10) cue='驶入'+s.path;
    else if (!next) cue='快到啦！';
    else if (gate) cue='星门 '+Math.max(0,Math.ceil(dist))+'m · '+(s.speed*3.6>=60?'保持速度':'上推到 60');
    else if (dist<(s.chapter===2?38:30)) cue=(dist>0?Math.ceil(dist)+'米后 ':'')+
        (next.kind==='wind'?(next.dir===1?'横风 右推':'横风 左推'):next.dir===1?'右转 →':next.dir===-1?'← 左转':'减速带')+
        (danger?'  下拉刹车':slow?'  保持慢速':'');
    if (s.time<s.until && (s.shake>.02 || (!danger && !meet && !(works && dist<30) && !(gate && dist<18)))) cue=s.notice;
    box(455-cue.length*21-26,143,cue.length*42+52,78,38,(danger || warn || s.shake>.02)?'#c64a35':works && dist<38?'#a54519':'#175459',cream,5);
    label(cue,455,184,43,cream);
    // The guide stays above the box, visible even under a thumb on the stick.
    const y=top+32;
    box(158,y-13,594,26,13,'#103e40','#eec988',3);
    const target=455+(meet?0:Drive.guide(s.d+1.8,s.route))*204;
    box(target-81,y-10,162,20,10,'#6ee9b1');
    circle(455+s.x*204,y,20,cream);
    circle(455+s.x*204,y,14,red);
    dashboard(s,steer,pedal);
  }
  function photo(s,x,title,angle) {
    c.save();
    c.translate(x,487);
    c.rotate(angle);
    box(-190,-190,380,410,12,'#fffbec','#e6c098');
    c.save();
    c.beginPath();
    c.rect(-178,-178,356,356); c.clip();
    c.scale(.42,.42);
    c.translate(-451,-447);
    cake(s);
    c.restore();
    box(-114,152,228,72,6,'#ffe9bb','#efc594',2);
    label(title,0,189,40,brown);
    c.restore();
  }
  function receipt(s) {
    const result=Drive.result(s);
    c.save();
    c.translate(0,top+5);
    c.scale(1,(H-top-5)/1280);
    box(29,12,853,1225,23,'#fff6df');
    box(46,35,819,1180,23,'#fff7e4','#f0b995',3);
    polygon([[121,85],[790,85],[771,136],[790,186],[121,186],[141,136]],'#ce3e31');
    box(197,52,517,124,23,red);
    label(s.milestone || result.title,455,116,67,cream);
    for(let i=0;i<5;i++){
      c.globalAlpha=i<result.stars?1:.19;
      sticker(1050,510,362,332,103+i*65,190,61,57);
    }
    c.globalAlpha=1;
    label(result.score+' 分',542,219,50,'#c5402a');
    label(s.time.toFixed(1)+' 秒',729,220,39,teal);
    c.save();
    c.translate(46,5);
    c.scale(.9,.855);
    photo(Drive.create(s.level),252,'出发时',-.045);
    photo(s,658,'送达后',.045);
    c.restore();
    sticker(323,448,498,438,87,621,188,165);
    box(286,627,552,150,48,'#fff0d1','#e8b889',3);
    result.lines.forEach((line,i)=>label(line,562,676+i*52,39,brown));
    c.restore();
  }
  function draw(s,mode,pedal,reveal,steer) {
    const ready=mode==='ready'||mode==='orders', end=mode==='receipt';
    // Keep the camera and seat fixed through launch. Only the delivery
    // receipt needs extra space for the two cake photos.
    top=Math.round(H*(s.done ? .34 : .40));
    cakeScale=Math.min(.94,(H*.765-top-16)/938);
    const zoom=1+(top/486-1)*(s.done ? .53 : .34);
    c.save();
    c.translate(455,0);
    c.scale(zoom,top/486);
    c.translate(-455,0);
    const pan=s.done ? 0 : -Drive.lane(s.d,s.route)*38;
    c.drawImage(coast,0,0,911,486,0,0,911,486);
    if (pan) c.drawImage(coast,0,0,911,290,pan,0,911,290);
    if(s.chapter) {
      const offset=320*(s.chapter-1);
      c.drawImage(views,0,offset+3,960,261,-40+pan,0,991,292);
    }
    if (!s.done || s.chapter) road(s,pan);
    if(s.chapter===1 || s.chapter===2) {
      const snow=s.chapter===2;
      for(let i=0;i<46;i++) {
        const y=(i*83+s.time*(snow?48:31)+s.d*1.3)%460;
        const x=(i*359+940+26*Math.sin(i+y*.025)+s.time*12)%920;
        if(snow) circle(x,y,1.6+i%4,'rgba(255,255,255,.86)');
        else oval(x,y,4+i%6,2+i%3,i%2?'#ff95b8':'#ffdeed');
      }
    }
    car(s,s.done,pedal,ready);
    c.restore();
    if (!s.chapter && s.level>0) {
      const light=c.createLinearGradient(0,0,0,top);
      light.addColorStop(0,[null,'#695ac14d','#ffb34352','#0d789947','#9e3c8b80'][s.level]);
      light.addColorStop(.56,[null,'#f8d6f425','#ffcd5333','#ffef9526','#ff914773'][s.level]);
      light.addColorStop(1,'rgba(255,170,120,0)');
      c.fillStyle=light;
      c.fillRect(0,0,911,top);
    }
    if (ready) {
      const width=Math.min(824,top*1.16);
      const height=width*448/1387;
      sticker(215,0,1387,448,(911-width)/2,top*.31-height/2,width,height);
    }
    c.save();
    c.translate(0,top);
    const margin=(911-911*cakeScale)/2;
    const shake=Math.sin(s.time*60)*s.shake*8;
    c.fillStyle='#123638';
    c.fillRect(0,0,911,H-top);
    c.save();
    c.translate(455,shake);
    c.scale(cakeScale,cakeScale);
    c.translate(-455,0);
    cake(s,(H-top+12)/cakeScale);
    c.restore();
    // The rolled leather bolsters conceal both cut ends of the ribbon.
    for (let side=0;side<2;side++) {
      c.save();
      if (side) {c.translate(911,0);c.scale(-1,1);}
      const w=margin+6;
      const leather=c.createLinearGradient(0,0,w,0);
      leather.addColorStop(0,'#195052');
      leather.addColorStop(.52,'#327577');
      leather.addColorStop(.88,'#17494b');
      leather.addColorStop(1,'#0a292b');
      box(-60,6,w+60,H-top+60,32,leather,'#0b3031',4);
      c.beginPath();
      c.moveTo(w-13,28);
      c.lineTo(w-13,H-top);
      c.setLineDash([11,10]);
      c.lineWidth=2.5;
      c.strokeStyle='#d1a970';
      c.stroke();
      c.restore();
    }
    c.restore();
    if (end) {
      c.save();
      c.translate(0,(1-reveal)*(H-top));
      receipt(s);
      c.restore();
    } else if(mode==='arrived'||mode==='opening') {
      box(165,top+1,581,56,28,teal,cream);
      label(mode==='opening'?'开盒啦！':'到啦！看看蛋糕吧',455,top+30,36,cream);
      c.save();
      c.translate(455,top+76*cakeScale);
      c.scale(cakeScale,cakeScale);
      c.translate(-455,0);
      c.scale(1,Math.max(.001,1-reveal*2.8));
      box(21,0,869,822,32,'#faaca1','#ffe9d8',8);
      box(397,0,116,821,0,'#e5514a');
      box(21,337,869,116,0,'#e5514a');
      oval(455,397,135,135,cream);
      sticker(215,0,1387,448,242,319,426,137);
      c.restore();
    } else if(ready) {
      panelBase();
    } else {
      hud(s,steer,pedal);
      if(mode==='paused') {
        c.fillStyle='rgba(28,26,21,.54)';
        c.fillRect(0,0,911,H);
        box(68,H*.31,775,H*.39,52,cream,brown,6);
        label('派送暂停',455,H*.384,69,brown);
        label('左右跟绿标，上推加速，下拉刹车',455,H*.45,38,teal);
      }
    }
  }
  function thumbnail(level,delivered) {
    c.setTransform(canvas.width/790,0,0,canvas.height/790,-canvas.width*.07,-canvas.height*.045);
    cake(delivered || Drive.create(level));
  }
  function postcard(s,score,invite=false) {
    size(1190);
    const level=Drive.levels[s.level];
    c.fillStyle='#fff3d7';
    c.fillRect(0,0,911,1190);
    if(s.chapter) c.drawImage(views,0,320*(s.chapter-1)+2,960,315,0,0,911,300);
    else c.drawImage(coast,0,0,911,293,0,0,911,300);
    sticker(215,0,1387,448,188,6,535,172);
    const tag=invite?'同一单，你能更稳吗？':s.daily?'每日挑战 · '+s.daily.date:s.gold?'黄金甜点师':score>=90?'完美送达':score<52?'翻车现场':'甜蜜签收';
    box(206,178,499,54,27,'rgba(81,39,29,.88)');
    label(tag,455,206,36,'#fffadb');
    box(126,245,659,101,48,teal,cream,8);
    label(Drive.chapters[s.chapter]+' · '+level.name,455,297,53,cream);
    c.save();
    c.translate(0,121);
    photo(Drive.create(s.level),252,'出发时',-.045);
    photo(s,658,'送达后',.045);
    c.restore();
    for(let i=0;i<5;i++) {
      c.globalAlpha=i<Drive.starsFor(score)?1:.19;
      sticker(1050,510,362,332,218+i*96,855,91,84);
    }
    c.globalAlpha=1;
    label(score+' 分   ·   '+s.time.toFixed(1)+' 秒',455,1003,66,brown);
    label('第 '+(s.level+1)+' 单 · '+Drive.cars[s.car].name+' · '+(s.path||s.length+' 米'),455,1090,37,teal);
    const t=s.done?Drive.tripStats(s):s.savedTrip;
    const note=t?'刹车 '+t.brakes+' 次   ·   漂移 '+t.drift.toFixed(1)+' 秒   ·   颠簸 '+t.bumps+' 次':Drive.cakes[s.cake].name+'  /  '+(s.gold?'黄金典藏':'甜蜜旅程');
    label(invite?(s.daily?s.daily.date+' · 每日挑战':'来《蛋糕派送员》挑战我的成绩'):note,455,1149,30,brown);
  }
  return {size,draw,stickY,thumbnail,postcard};
}
