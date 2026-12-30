'use strict';
function makeScene(canvas) {
  const c = canvas.getContext('2d');
  const { center, heading, drop, gates, length } = Downhill;
  const { sin, cos, PI, abs } = Math;
  const ink = '#142f46', white = '#fffcec', gold = '#ffca28';
  let w, h, unit;
  function resize() {
    const scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1500000 / (canvas.clientWidth * canvas.clientHeight)));
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    unit = Math.min(w, h * .61);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.lineJoin = c.lineCap = 'round';
  }
  function paint(fill, stroke, width) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function poly(fill, pts, stroke, width) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    if (fill) c.closePath();
    paint(fill, stroke, width);
  }
  function line(color, width, pts) { poly(null, pts, color, width); }
  function oval(x, y, a, b, fill, stroke, width) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 2 * PI);
    paint(fill, stroke, width);
  }
  function rect(x,y,a,b,color) { c.fillStyle=color; c.fillRect(x,y,a,b); }
  function gradient(y, end, from, to) {
    const g = c.createLinearGradient(0, y, 0, end);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    return g;
  }
  function at(x, y, scale, angle) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    if (angle) c.rotate(angle);
  }
  function cloud(x,y,size) {
    at(x,y,size);
    oval(0,0,66,7,'#e3fbff');
    oval(-20,-8,26,14,'#fffef2');
    oval(7,-16,24,23,'#fffef2');
    oval(30,-7,19,13,'#fffef2');
    oval(0,-4,58,6,'#fffef2');
    c.restore();
  }
  function island(x,y,scale,tower) {
    at(x,y,scale);
    oval(0,0,95,5,'#b2fff1');
    poly('#4186a0',[-85,0,-70,-20,-25,-34,4,-28,38,-42,62,-34,77,0]);
    poly('#286182',[6,0,22,-25,60,-33,69,-4,48,0,40,-12,34,0]);
    poly('#49b28c',[-84,-5,-68,-24,-30,-39,6,-31,38,-49,62,-36,69,-22,48,-30,9,-17,-40,-22]);
    for(let i=0;i<7;i++) {
      const a=-52+i*10,b=-24-6*sin(i*.8);
      rect(a,b-9,9,10, i%2 ? '#fff6d3' : '#ffc285');
      poly('#ed6440',[a-2,b-8,a+4,b-15,a+11,b-8]);
      rect(a+3,b-6,2,4,'#39687c');
    }
    if(tower) {
      at(36,-40,1);
      poly(white,[-12,0,-7,-50,7,-50,12,0]);
      poly('#ff523d',[-11,-8,-10,-22,10,-22,11,-8]);
      rect(-8,-45,16,11,'#ff523d');
      poly('#314e6a38',[4,-50,7,-50,12,0,5,0]);
      rect(-7,-61,14,12,ink);
      rect(-4,-59,8,7,'#ffe45c');
      rect(-11,-51,22,3,ink);
      poly('#fb5838',[-10,-61,0,-70,10,-61]);
      line(ink,1,[0,-68,0,-78]);
      poly('#fd4b33',[0,-78,13,-75,0,-72]);
      c.restore();
    }
    c.restore();
  }
  function coast(r, time, horizon) {
    const yaw = heading(r.s);
    const sea = horizon - h * .08;
    rect(0,0,w,sea+1,gradient(0,sea,'#47b4fa','#c5f7ff'));
    rect(0,sea,w,h-sea,gradient(sea,sea+h*.17,'#319fee','#2ee5da'));
    const k=unit/400;
    oval(w*.77-yaw*unit*.24,sea-h*.094,k*29,k*29,'#fff7ba');
    for(let i=-1;i<=3;i++) {
      const x = ((i*.47 + .13 + time*.006) % 1.88 - yaw*.22)*w;
      cloud(x,sea-h*(.045+.036*(i%3)),k*(1+i%2*.48));
    }
    at(w*.5-yaw*unit*.29,sea,k);
    for(let i=-3;i<=3;i++) {
      const x=i*116;
      poly('#7cc4dc',[x-92,0,x-50,-17,x-25,-11,x+8,-31+sin(i)*15,x+65,0]);
    }
    for(let i=0;i<66;i++) {
      const x=sin(i*83)*365+cos(time+i)*3, y=5+sin(i*35)*39+37;
      oval(x,y,3+(i%7)*2,.8,'#b6f9ff');
    }
    island(-185,36,1.26,false);
    island(111,47,1+r.s/length*.34,true);
    for(let i=0;i<3;i++) {
      at(-81+i*57,14+13*(i%2),.55+i*.12);
      poly(white,[0,0,0,-19,-10,0,2,0,2,-15,9,0]);
      poly('#24567b',[-12,2,10,2,6,6,-8,6]);
      c.restore();
    }
    for(let i=0;i<3;i++) {
      const y = -51+sin(time*2+i)*3-i*9;
      line('#2673a0',2,[-135+21*i,y-4,-129+21*i,y,-123+21*i,y-5]);
    }
    c.restore();
  }

  function pine() {
    oval(.35,0,1.28,.19,'#55994c');
    rect(-.13,-1.7,.26,1.72,'#925539');
    for(let j=0;j<3;j++) {
      const y=-.68-j*.76, a=1.03-.16*j;
      poly(['#12785e','#15946e','#2da86e'][j],[-a,y,0,y-1.95,a,y,.3,y-.13,0,y+.04]);
      poly('#76cc61',[-a,y,0,y-1.95,-.08,y-.58,-.42,y-.73]);
    }
  }
  function flowers(i) {
    const color = i%3===0 ? '#ff7350' : white;
    for(let j=0;j<3;j++) {
      const x=.24*j,y=-.13-.16*(j%2);
      line('#5c9b32',.04,[x,0,x,y]);
      oval(x,y,.106,.09,color);
      oval(x,y,.046,.046,'#ffab0e');
    }
  }
  function ramp() {
    poly('#a9572e',[-1.12,-.73,1.12,-.73,1.12,0,-1.12,0],ink,.04);
    poly('#ff7427',[-1.12,-.73,1.12,-.73,1.25,.43,-1.25,.43],ink,.04);
    for(let j=0;j<2;j++){
      const y=j*.46;
      line('#fff6ac',.17,[-.72,y-.21,0,y-.54,.72,y-.21]);
    }
    for(const x of [-1,1]) line('#ffd232',.09,[x,-.67,x*1.1,.39]);
  }
  function post(i) {
    rect(-.065,-1.22,.13,1.23,'#864b32');
    rect(-.085,-1.23,.17,.34,white);
    rect(-.085,-.9,.17,.27,'#ff542f');
    if(i%3===0) poly('#ff512e',[-.07,-1.94,.87,-1.72,-.07,-1.35]);
    if(i%3===0) rect(-.075,-1.95,.06,.74,'#864b32');
  }
  function finish() {
    for(const x of [-3.4,3.4]) rect(x-.12,-4.8,.24,4.8,ink);
    for(let j=0;j<3;j++) for(let i=0;i<18;i++)
      rect(-3.6+i*.4,-4.9+j*.4,.41,.41,(i+j)%2 ? white : ink);
  }
  const byDistance = {};
  gates.forEach(g => { byDistance[g.s]=g; });
  function road(r,horizon,foot) {
    const base=center(r.s), direction=heading(r.s), height=drop(r.s);
    const f = unit * 1.04, cam = r.x * .68;
    function point(z) {
      const s=r.s+z, k=f/(z+8);
      const rise=(drop(s)-height-.22*z)*.38;
      return {x:w/2+(center(s)-base-direction*z-cam)*k,
        y:horizon+((foot-horizon)*8/f+rise)*k,k};
    }
    function stripe(a,b,left,right,color) {
      poly(color,[a.x+left*a.k,a.y-1,a.x+right*a.k,a.y-1,
        b.x+right*b.k,b.y+1,b.x+left*b.k,b.y+1]);
    }
    // Rounded headlands behind the trail keep the slope distinct from the water.
    for (const side of [-1,1]) {
      const x=w*(.5+side*.55)-direction*unit*.31;
      const y=horizon+h*.112;
      oval(x,y,unit*.62,h*.121,'#48a883');
      oval(x-side*unit*.09,y+h*.018,unit*.51,h*.133,'#74c96c');
    }
    let a=point(133-r.s%1);
    for(let i=132;i>=-4;i--) {
      const s=Math.floor(r.s)+i, z=s-r.s, b=point(z);
      if(b.y<=a.y && i>55) { a=b; continue; }
      const far=i>55;
      if(i>16) {
        const ridge = 13+sin(s*.067)*2;
        stripe(a,b,-ridge,ridge,far?'#71be5e':'#91d246');
        stripe(a,b,-ridge*.74,ridge*.74,far?'#89cc52':'#a2d94c');
      } else {
        rect(0,a.y-1,w,Math.max(1,b.y-a.y+2),'#a2d94c');
      }
      if(!far) {
        for(const side of [-1,1]) {
          const x=side*(3.3+sin(s*.26+side)*.47);
          stripe(a,b,x,side*8,s%6<3?'#8bcd46':'#94d448');
        }
      }
      stripe(a,b,-3.17,3.17,'#bf904a');
      stripe(a,b,-3,3,s%8<4?'#f5bc72':'#f8bf76');
      for(const side of [-1,1]){
        stripe(a,b,side*2.97,side*2.72,'#ffd58c');
        stripe(a,b,side*1.48,side*1.13,'#edaf67');
      }
      if(s%2===0 && z>1 && z<48 && s<length && !byDistance[s] && !byDistance[s+1]) {
        const x=Downhill.lineX(s);
        stripe(a,b,x-.21,x+.21,'#116357');
        stripe(a,b,x-.15,x+.15,'#39ffc0');
      }
      if(!far) {
        oval(b.x+sin(s*5)*2.58*b.k,b.y,b.k*.104,b.k*.029,'#ce844a');
        oval(b.x+sin(s*73)*2.66*b.k,b.y-.08*b.k,b.k*.15,b.k*.032,'#ffe3a5');
        for(const side of [-1,1]) {
          const pos=b.x+side*b.k*(3.75+1.36*(1+sin(s*7+side)));
          if(pos < -2*b.k || pos > w+2*b.k) continue;
          at(pos,b.y,b.k);
          if((s+side*2)%7===0) pine();
          else if(s%3===0) flowers(s);
          else poly('#68b333',[-.24,0,-.35,-.2,0,-.06,.15,-.3,.18,-.08,.48,-.17,.19,0]);
          c.restore();
        }
      }
      if(s%6===0) for(const side of [-1,1]){
        at(b.x+side*b.k*3.65,b.y,b.k);
        post(s/6);
        c.restore();
      }
      if(s===length) {
        at(b.x,b.y,b.k);
        finish();
        c.restore();
      }
      const gate=byDistance[s];
      if(gate && z > -3.5) {
        at(b.x+gate.x*b.k,b.y,b.k);
        c.globalAlpha= Math.min(1, (z+3.5)/2);
        ramp();
        c.restore();
      }
      a=b;
    }
    return w/2 + (r.x-cam)*f/8;
  }
  function rider(r,x,y,time,ready) {
    const size=unit/400*(ready?1.1:.70);
    at(x,y,size);
    oval(4,0,34-r.air*5,8,'rgba(124,65,39,.36)');
    if(r.v>10 && !r.air) for(let i=0;i<12;i++) {
      const t=(r.s*.24+i/12)%1;
      oval((i%2?1:-1)*(6+t*(13+i*2)),t*40,2+t*4,2+t*3,'rgba(255,247,195,'+(.82-t*.8)+')');
    }
    c.translate(0,-r.air*36);
    c.rotate(r.lean*.71+(ready ? .049 : 0));
    // Rear tyre, tread and fork
    oval(0,-26,9,27,ink);
    oval(0,-25,5.2,24,'#44566b');
    for(let i=0;i<8;i++) {
      const y=-48+((r.s*30+i*6)%46);
      line('#112d44',2.4,[-4,y,0,y+2,4,y]);
    }
    line(ink,4,[-7,-23,-12,-48,0,-58,12,-48,7,-23]);
    line('#ee4e27',2,[-7,-23,-12,-48,0,-58,12,-48,7,-23]);
    for(const side of [-1,1]) {
      const pedal=side*sin(r.s*1.65)*5;
      line(ink,4,[side*6,-26,side*16,-27+pedal,side*26,-27+pedal]);
      line(ink,13,[side*10,-56,side*22,-46,side*19,-32+pedal]);
      line('#2c6084',8,[side*10,-56,side*22,-46,side*19,-32+pedal]);
      oval(side*19,-33+pedal,7,5,white,ink,2.6);
    }
    c.translate(r.lean*7,r.kick*6+sin(ready?time*3:r.s*1.65)*1.1);
    line(ink,5,[-41,-68,-30,-68,-17,-64,17,-64,30,-68,41,-68]);
    for(const side of [-1,1]) {
      line(ink,14,[side*15,-77,side*29,-61,side*34,-68]);
      line('#14afc7',9,[side*15,-77,side*29,-61,side*34,-68]);
      oval(side*35,-68,6,5,'#ff6125',ink,2.7);
    }
    oval(0,-51,16,10,'#243551',ink,3);
    oval(0,-69,20,22,'#12bfc1',ink,3);
    oval(0,-84,19,8,'#007985',ink,2);
    for(const side of [-1,1])line(ink,4,[side*14,-81,side*12,-57]);
    poly('#ff641d',[-14,-76,-9,-83,9,-83,14,-76,14,-58,11,-54,-11,-54,-14,-58],ink,2.6);
    poly('#d94021',[-11,-68,11,-68,11,-59,8,-57,-8,-57,-11,-59],ink,2);
    line(gold,2,[-6,-67,-6,-63]);
    poly(white,[-7,-73,-2,-79,1,-75,4,-78,7,-73]);
    c.translate(0,-84);
    c.scale(.55,.55);
    c.translate(0,84);
    oval(0,-100,28,18,'#34202a',ink,2);
    for(const side of [-1,1]) {
      oval(side*27,-97,5,7,'#ffbd88',ink,1.8);
      poly('#34202a',[side*18,-97,side*25,-96,side*14,-82]);
    }
    // Shell with a center stripe and rear vents
    c.beginPath();
    c.moveTo(-32,-103);
    c.bezierCurveTo(-35,-149,35,-149,32,-103);
    c.quadraticCurveTo(0,-91,-32,-103);
    paint(gold,ink,3.4);
    poly('#ff8d18',[-30,-108,-18,-104,14,-105,30,-113,30,-104,16,-100,0,-99,-21,-101]);
    poly(white,[-4,-136,4,-136,6,-99,-6,-99]);
    line('#ff5726',4,[0,-136,0,-99]);
    line(ink,4.5,[-31,-103,-14,-99,0,-98,14,-99,31,-103]);
    for(const side of [-1,1]) {
      line(ink,4,[side*13,-113,side*19,-115]);
      oval(side*24,-97,3,5,ink);
    }
    line('#fff8ae',3,[-23,-120,-18,-126,-12,-129]);
    c.restore();
  }

  function draw(r,time,ready) {
    const horizon=h*(.404-.07*(Downhill.grade(r.s)-.22));
    const foot=h*(ready ? .724 : .756)+r.kick*5;
    coast(r,time,horizon);
    const x=road(r,horizon,foot);
    if(!ready && r.v>21) {
      for(let j=0;j<18;j++) {
        const p=(j*.31+time*1.55)%1,side=j%2?1:-1;
        const a=w/2+side*w*(.31+p*.23),b=h*(.54+p*(.18+j*.024));
        line('#fffce481',1+p,[a,b,a+side*w*.05,b+h*.055]);
      }
    }
    rider(r,x,foot,time,ready);
  }
  resize();
  return { resize, draw };
}
