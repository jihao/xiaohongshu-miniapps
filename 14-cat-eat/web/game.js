(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const K = window.Shift, game = $('game'), canvas = $('art'), ctx = canvas.getContext('2d');
  const room = new Image(), cats = new Image(), food = new Image();
  room.src='assets/room.webp'; cats.src='assets/cats.webp'; food.src='assets/food.webp';
  const reactions=new Image();
  reactions.src='assets/reactions.webp';
  const poses=new Image(), treats=new Image(), rooms=new Image();
  poses.src='assets/poses.webp';treats.src='assets/treats.webp';rooms.src='assets/shops.webp';
  const harbor=new Image(),night=new Image(),bistro=new Image(),feast=new Image();
  harbor.src='assets/harbor.webp';night.src='assets/night.webp';
  bistro.src='assets/bistro.webp';feast.src='assets/feast.webp';
  const backgrounds=[rooms,harbor,night], foods=[treats,bistro,feast];
  const sheet=shop=>Math.floor((shop-1)/3), row=shop=>(shop-1)%3;
  const worker=new Image();
  worker.src='assets/work.webp';
  const {shops,report,challenge}=window.Menu;
  let lastBeat=-1, grew=-Infinity, gesture=null, layoutScale=1;
  let s = K.create(), mode = 'ready', prev = 0, clock = 0, finishAt = 0, owner = null;
  let route=Work.create(), motion=route.advance(0,s), joined=0;
  let sound = true, ac, popUntil = 0, flies = [];
  const buttons = [$('small'), $('large')];
  const set = (id, text) => {
    if ($(id).textContent !== String(text)) $(id).textContent = text;
  };
  let profile=Ladder.fresh(), save=()=>{}, refreshRanks=()=>{};
  function notice(text) {
    set('saveNotice',text);
    $('saveNotice').hidden=false;
    setTimeout(()=>$('saveNotice').hidden=true,4000);
  }
  let kitchen=createKitchen(ctx,s);
  function paint() { kitchen.paint(); }
  const notes=CatNote.controls(notice,(paper,shift,art,height)=>{
    const frame={...shift};
    if (art==='feast') {
      // Freeze the last completed mouthful. A later aborted press must not change the dish.
      frame.phase='away';
      frame.held=shift.lastDish;
      frame.golden=false;
      frame.drinkAt=Infinity;
      frame.clearAt=0;
      if (frame.held!==-1) {
        // Give even the smallest cat a mouthful without changing the recorded weight.
        frame.size=Math.max(1,shift.size);
        frame.nextBite=frame.time+K.duration(frame,frame.held)*.42;
        frame.clearAt=frame.time+1;
      }
    }
    createKitchen(paper,frame).highlight(art,height);
  });
  function layout() {
    const view=$('screen'), W=view.clientWidth;
    // Keep controls within the safe rectangle, but paint through both insets.
    const nav=window.xhs && window.xhs.miniTool ? 44:0;
    const H=view.clientHeight-nav;
    const scale=Math.min(W/1024,H/1536);
    if (scale<=0) return;
    layoutScale=scale;
    const height=Math.min(2270,H/scale), extra=height-1536;
    const top=146+extra*.083, deck=365+extra*.305;
    game.style.transform='scale('+scale+')';
    game.style.left=(W-1024*scale)/2+'px';
    const bounds=view.getBoundingClientRect();
    const gap=(H-height*scale)/2;
    const above=(bounds.top+nav+gap)/scale;
    const below=(document.documentElement.clientHeight-bounds.bottom+gap)/scale;
    game.style.top=-bounds.top+'px';
    game.style.setProperty('--above',above+'px');
    game.style.setProperty('--below',below+'px');
    game.style.setProperty('--hud',top+'px');
    game.style.setProperty('--deck',deck+'px');
    $('menu').style.setProperty('--dish',((height-top)*.73-84)*.17+'px');
    canvas.height=Math.round(height-top-deck);
    $('scene').style.height=canvas.height+'px';
    paint();
  }
  function audioReady() {
    if (!sound) return;
    try {
      if (!ac || ac.state==='closed') ac=new (window.AudioContext || window.webkitAudioContext)();
      CatVoices.load(ac);
      if (ac.state==='suspended' || ac.state==='interrupted') ac.resume().catch(()=>{});
    } catch {}
  }
  function meow(name,rate) {
    if (sound) CatVoices.play(name,rate);
  }
  function fx(name) {
    if (!sound || !ac || ac.state!=='running') return;
    const note = {
      bite:[650,190,.085,'triangle'], gulp:[240,750,.115], warn:[390,1250,.21,'triangle'],
      look:[160,92,.18], close:[580,1700,.27], fail:[325,54,.56,'triangle'],
      clean:[530,1340,.13], grow:[165,430,.24], spicy:[900,280,.3,'triangle'],
      leap:[150,1100,.24,'triangle'], swat:[1100,105,.115,'triangle'], bonk:[370,110,.34],
      off:[420,1250,.44], away:[250,560,.09]
    }[name];
    if (!note) return;
    const [f,to,len,type='sine']=note;
    const a=ac.createOscillator(), g=ac.createGain(), now=ac.currentTime;
    a.type=type;
    a.frequency.setValueAtTime(f,now);
    a.frequency.exponentialRampToValueAtTime(to,now+len);
    g.gain.setValueAtTime(.001,now);
    g.gain.linearRampToValueAtTime(.145,now+.008);
    g.gain.exponentialRampToValueAtTime(.0001,now+len);
    a.connect(g);g.connect(ac.destination);a.start();a.stop(now+len);
  }
  function icon(el,shop,i) {
    const n=shop?row(shop)*3+i:i?6:3;
    ['treat','bistro','feast'].forEach((name,k)=>el.classList.toggle(name,k===sheet(shop)));
    el.style.backgroundPosition=(n%3*50)+'% '+(Math.floor(n/3)*50)+'%';
  }
  // Both the live game and exported frame use this renderer and the same sprites.
  function createKitchen(ctx,s) {
    const fight=window.Scuffle(ctx,poses,reactions,sprite,shadow,sparkle,label);
    function sprite(img,n,x,y,width,height=width) {
      if (!img.naturalWidth) return;
      const size=img.naturalWidth/3;
      const pad=img===feast || img===bistro?9:0;
      ctx.drawImage(img,n%3*size+pad,Math.floor(n/3)*size+pad,size-pad*2,size-pad*2,x-width/2,y-height/2,width,height);
    }
    function shadow(x,y,w,h) {
      ctx.save();ctx.translate(x,y);ctx.scale(w,h);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,'#5e20089c');grad.addColorStop(1,'#71360600');
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    function label(text,x,y,size,color,stroke='#8d3207') {
      ctx.font='1000 '+size+'px "PingFang SC",sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
      ctx.strokeStyle=stroke;ctx.lineWidth=size*.145;ctx.strokeText(text,x,y);
      ctx.fillStyle=color;ctx.fillText(text,x,y);
    }
    function sparkle(x,y,size) {
      ctx.save();ctx.translate(x,y);ctx.beginPath();
      for (let j=0;j<8;j++) {
        const r=size*(j%2?.34:1);
        ctx.lineTo(r*Math.cos(j*Math.PI/4),r*Math.sin(j*Math.PI/4));
      }
      ctx.closePath();ctx.fillStyle='#fffbc1';ctx.strokeStyle='#ffad0d';ctx.lineWidth=4;
      ctx.fill();ctx.stroke();ctx.restore();
    }
    function backdrop(h) {
      if (s.shop && backgrounds[sheet(s.shop)].naturalWidth) {
        ctx.drawImage(backgrounds[sheet(s.shop)],row(s.shop)*687+1,0,685,763,0,0,1024,h);
      } else ctx.drawImage(room,0,0,1024,1126,0,0,1024,h);
    }
    function dish(i,x,y,w) {
      if (s.shop) sprite(foods[sheet(s.shop)],row(s.shop)*3+i,x,y,w);
      else sprite(food,i?6:3,x,y,w);
    }
    function orange(x,y,size,canvasCtx=ctx) {
      const img=s.size?poses:cats;
      if (!img.naturalWidth) return;
      const tile=img.naturalWidth/3;
      const id=s.size?s.size-1:0;
      const offset=[-.044,-.012,.01,0][s.size];
      const gap=id===1?7:0;
      canvasCtx.drawImage(img,id*tile+gap,0,tile-gap,tile-4,x-size*.5+offset*size,y-size*.5,size,size);
    }
    function boss(h,t) {
      const away=s.phase==='away', warn=s.phase==='warn';
      const size=Math.min(530,h*.37), x=495+(away?Math.sin(t*1.9)*32:0);
      const y=h*.195+Math.sin(t*5)*5;
      ctx.save();
      ctx.beginPath();ctx.rect(0,0,1024,h*329/1126);ctx.clip();
      ctx.save();ctx.translate(x,y);
      if (away) ctx.rotate(Math.sin(t*3.8)*.055);
      if (warn) ctx.rotate(.08+Math.sin(t*18)*.027);
      sprite(cats,away?5:warn?4:3,away?size*.04:warn?0:-size*.04,0,size);
      if (warn) label('?',-size*.35,-size*.25,152,'#fff45f');
      if (s.phase==='look') {
        // The boss lowers both eyebrows while inspecting the counter.
        ctx.lineCap='round';ctx.lineWidth=size*.022;ctx.strokeStyle='#411804';
        ctx.beginPath();
        ctx.moveTo(-size*.14,-size*.213);ctx.lineTo(-size*.045,-size*.176);
        ctx.moveTo(size*.13,-size*.213);ctx.lineTo(size*.04,-size*.176);ctx.stroke();
        label('!',-size*.39,-size*.27,160,'#ff481c','#fff7c3');
      }
      ctx.restore();
      ctx.restore();
      if (s.shop) return;
      // The service bell and the front lip of the sill sit in front of the boss.
      ctx.save();ctx.scale(1,h/1126);ctx.beginPath();
      ctx.moveTo(332,340);ctx.lineTo(343,313);ctx.lineTo(360,304);
      ctx.lineTo(365,295);ctx.lineTo(375,294);ctx.lineTo(379,304);
      ctx.lineTo(395,315);ctx.lineTo(403,340);ctx.closePath();ctx.clip();
      ctx.drawImage(room,0,0);ctx.restore();
    }
    function cream(width,mouth) {
      if (s.shop===2 && s.evidence) {
        // Clusters of whipped cream on alternate sides of the muzzle.
        for(let k=0;k<Math.ceil(s.evidence/120);k++) {
          ctx.save();ctx.translate([.103,-.106,0][k]*width,mouth+[14,7,45][k]);
          ctx.shadowColor='#974022b8';ctx.shadowBlur=9;ctx.shadowOffsetY=7;
          for(let j=0;j<4;j++) {
            ctx.fillStyle=['#ffdde1','#fff8ed','#fff9f4','#ffffff'][j];
            ctx.beginPath();ctx.arc(17*j-22,12*Math.sin(4*j),26-j*2,0,7);ctx.fill();
          }
          ctx.restore();
        }
      }
    }
    function chore(index,cycle,reach) {
      // The top right station cooks, the lower right is wiped clean.
      if (index===3) {
        ctx.save();ctx.translate(reach+cycle*23,18);
        ctx.rotate(.15*cycle);
        ctx.fillStyle='#fff7db';ctx.strokeStyle='#bc8959';ctx.lineWidth=4;
        ctx.beginPath();ctx.roundRect(-50,-18,100,42,14);ctx.fill();ctx.stroke();
        ctx.fillStyle='#54b5af';ctx.fillRect(-30,-17,9,39);ctx.fillRect(-12,-17,4,39);
        ctx.restore();sparkle(reach+51,-6,11+cycle*7);
      } else if (index===1) {
        ctx.save();ctx.translate(reach-12,2);ctx.rotate(.4*cycle);
        ctx.lineWidth=13;ctx.strokeStyle='#91441a';ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(64,-52);ctx.stroke();
        ctx.fillStyle='#eee4c9';ctx.strokeStyle='#947263';ctx.lineWidth=4;
        ctx.beginPath();ctx.ellipse(70,-56,27,18,-.78,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
        for (let j=0;j<3;j++) {
          const p=(motion.elapsed/920+j/3)%1;
          ctx.fillStyle='rgba(255,254,238,'+(1-p)*.83+')';
          ctx.beginPath();ctx.arc(reach+j*24,-30-90*p,7+12*p,0,Math.PI*2);ctx.fill();
        }
      } else {
        const shift=(cycle+1)*.5;
        const x=reach+38*shift, y=-14-40*Math.sin(shift*Math.PI);
        if (s.shop) dish(index===0?1:0,x,y,96);
        else sprite(food,index===0?0:1,x,y,91);
        if (shift>.79) sparkle(reach+72,-55,18);
      }
    }
    function workPose(h) {
      const m=motion, size=h*m.zoom;
      const cycle=Math.sin(m.elapsed/(s.phase==='look'?82:135));
      const bounce=m.walking?Math.abs(m.stride)*(13-s.size*2):0;
      const lean=m.working?.065*cycle:.035*Math.sin((clock-joined)/(66+9*s.size))*(1+s.size*.35);
      const foot=h*m.y;
      shadow(m.x,foot-2,size*(.31+s.size*.048),size*.065);
      ctx.save();ctx.translate(m.x,foot-bounce);ctx.scale(m.facing,1);ctx.rotate(lean);
      const tile=worker.naturalWidth/4;
      ctx.drawImage(worker,Math.round(m.frame*tile)+2,Math.round(s.size*tile)+2,tile-4,tile-5,
        -size*.5,-size,size,size);
      if (m.working) {
        ctx.save();ctx.translate(0,-size*(.37+.021*s.size));
        chore(m.station,cycle,size*.344);ctx.restore();
      }
      if (s.shop===2 && s.evidence) {
        ctx.save();ctx.translate(size*.23,-size*.569);ctx.scale(.61,.61);
        cream(size*.94,0);ctx.restore();
      }
      if (s.shop===3 && isFinite(s.sneezeAt)) label('!',size*.27,-size*.84,82,'#ff5027','#fff5c9');
      ctx.restore();
    }
    function player(h,t,pos=motion,bounce=Math.max(0,1-(clock-grew)/430)) {
      if (!pos.front && worker.naturalWidth) {
        workPose(h);
        return;
      }
      const eating=s.held!==-1, chewing=s.clearAt>s.time;
      const caught=s.result && s.result!=='off';
      const lift=eating?1-Math.min(1,(s.nextBite-s.time)/K.duration(s,s.held)):0;
      const height=Math.min(h*pos.zoom,840)*(1+Math.sin(Math.PI*bounce)*.07), width=height;
      const hot=s.shop===3 && isFinite(s.sneezeAt);
      const drinking=isFinite(s.drinkAt);
      const center=h*(pos.y-.306*pos.zoom/.625)+(eating?Math.sin(lift*2*Math.PI)*13:Math.sin(t*3.6)*7);
      const x=pos.x;
      ctx.save();ctx.translate(x,center);
      if (eating) ctx.rotate(Math.sin(lift*6.28)*.06);
      if (chewing) ctx.translate(0,Math.sin(t*37)*9);
      if (hot) ctx.translate(Math.sin(44*t)*11,0);
      orange(0,0,height);
      const mouth=-height*[.072,.07,.077,.103][s.size];
      if (eating) {
        const size=(s.held===1?251:185)*(1-lift*.34);
        const side=s.held===1?1:-1;
        ctx.save();ctx.translate(side*110*(1-lift),mouth+110*(1-lift));
        ctx.rotate(side*(.32-lift*.7));dish(s.held,0,0,size);ctx.restore();
      }
      if (chewing || caught || hot) {
        const r=height*(hot?.106:.043);
        for (const dir of [-1,1]) {
          const cx=width*.105*dir;
          const g=ctx.createRadialGradient(cx,mouth,0,cx,mouth,r);
          g.addColorStop(0,'#ff735bbb');g.addColorStop(1,'#ff8a5200');
          ctx.fillStyle=g;ctx.fillRect(cx-r,mouth-r,r*2,r*2);
        }
        if (!eating) label('•',0,mouth,75,'#631f08','#ffe1b0');
      }
      cream(width,mouth);
      if (drinking) dish(2,10,mouth+68,240);
      ctx.restore();
    }
    function counter(h,t) {
      const w=692, k=w/468, top=h*.751;
      if (s.shop && backgrounds[sheet(s.shop)].naturalWidth) {
        // Use the background's own perspective for the counter silhouette.
        ctx.save();
        ctx.scale(1024/685,h/763);
        ctx.beginPath();
        ctx.moveTo(179,675);ctx.lineTo(179,636);
        ctx.lineTo(193,580);ctx.quadraticCurveTo(197,568,211,568);
        ctx.lineTo(483,568);ctx.quadraticCurveTo(501,568,504,580);
        ctx.lineTo(517,636);ctx.lineTo(517,675);ctx.lineTo(507,754);
        ctx.lineTo(186,754);ctx.closePath();ctx.clip();
        ctx.drawImage(backgrounds[sheet(s.shop)],row(s.shop)*687+1,0,685,763,0,0,685,763);
        ctx.restore();
      } else {
        ctx.save();ctx.translate(512,top);ctx.scale(k,Math.min(k,h*.000985));ctx.translate(-508,-838);
        ctx.beginPath();
        ctx.moveTo(275,967);ctx.lineTo(292,857);ctx.quadraticCurveTo(294,838,319,838);
        ctx.lineTo(697,838);ctx.quadraticCurveTo(721,838,724,860);
        ctx.lineTo(741,968);ctx.quadraticCurveTo(741,988,728,992);
        ctx.lineTo(723,1072);ctx.quadraticCurveTo(720,1093,701,1093);
        ctx.lineTo(311,1093);ctx.quadraticCurveTo(290,1093,290,1073);
        ctx.lineTo(286,992);ctx.quadraticCurveTo(274,988,275,967);ctx.clip();
        ctx.drawImage(room,0,0);ctx.restore();
      }
      for (let i=0;i<2;i++) {
        const x=s.shop?(i?620:410):(i?662:364), y=top+h*.046;
        const size=s.shop?(i?177:153):(i?213:184);
        shadow(x,y+38,115,40);
        if (!i && s.golden) {
          ctx.shadowBlur=40;ctx.shadowColor='#ffff00';
          for(let j=0;j<5;j++) sparkle(x+110*Math.cos(j*1.26+t),y+68*Math.sin(j*1.26+t),20);
        }
        const pulse=s.lastMeal===i?Math.max(0,1-(s.time-s.lastBite)/230):0;
        dish(i,x,y-(s.shop?22:7)-pulse*16,size*(1-pulse*.22));
        ctx.shadowBlur=0;
      }
    }
    function specialScene(h,t) {
      if (s.strands) {
        const x=motion.x,y=h*(motion.y-.38*motion.zoom/.625);
        ctx.save();ctx.lineCap='round';
        for(let i=0;i<Math.min(4,s.strands);i++) {
          ctx.beginPath();ctx.moveTo(x+i*9,y);
          ctx.quadraticCurveTo(x+Math.sin(t*4+i)*42+i*45,y+105,612+i*14,h*.77);
          ctx.strokeStyle='#bb5a12';ctx.lineWidth=15;ctx.stroke();
          ctx.strokeStyle='#ffed81';ctx.lineWidth=10;ctx.stroke();
        }
        ctx.restore();
      }
      if (s.phase==='chase') {
        const beat=fight.chase((s.time-s.since)/(s.turnAt-s.since),h,cats,bistro);
        if (beat!==lastBeat && mode==='playing') {
          lastBeat=beat;
          fx(beat===0?'leap':beat===4?'away':'swat');
          if (beat===0) meow('catch',1.28);
          if (beat===2) meow('pain',1.26);
        }
      } else if (s.trick===4 && (isFinite(s.snitchAt)||s.fed)) {
        const x=865,y=h*.60+Math.sin(t*10)*12;
        shadow(x,y+148,145,40);
        sprite(cats,6,x,y,351);
        if (s.fed) sprite(bistro,2,x,y+47,155);
        label(s.fed?'我放哨！':'分我一口！',840,y-175,52,'#fff6ae');
      }
      if (Special.frozen(s)) {
        const x=512+Math.sin(t*44)*8;
        ctx.save();ctx.globalAlpha=.55;
        sprite(bistro,5,x,h*.6,Math.min(660,h*.51));
        ctx.restore();
        for(let i=0;i<4;i++) sparkle(x+246*Math.cos(t+i*1.57),h*.6+171*Math.sin(t+i*1.57),28);
      }
      if (s.trick===8 && s.phase==='look' && !s.boost) {
        const hand=motion.front?-120:motion.facing*h*motion.zoom*.29;
        ctx.save();ctx.translate(motion.x+hand,h*(motion.y-.36*motion.zoom)+28*Math.cos(s.shake*.03));
        ctx.rotate(.36*Math.sin(s.shake*.03));sprite(feast,5,0,0,Math.min(224,h*motion.zoom*.46));ctx.restore();
      }
      if (s.boost) for(let i=0;i<4;i++) sparkle(620+118*Math.cos(t*3+i*1.57),h*.77+55*Math.sin(t*3+i*1.57),26);
    }
    function paint() {
      if (!room.naturalWidth) return;
      const h=canvas.height,t=clock/1000;
      backdrop(h);
      if ((mode==='freeze'||mode==='end') && s.injury>=0) {
        const beat=fight.draw(clock-finishAt+fight.length,h,s.size,s.result,s.injury);
        if (mode==='freeze' && beat!==lastBeat) {
          fx(fight.sounds[beat]);lastBeat=beat;
          if (beat===0) meow('catch',1.24);
          if (beat===5) meow('pain');
        }
        return;
      }
      if (s.phase!=='chase') boss(h,t);
      player(h,t);
      counter(h,t);
      if (s.shop>=4) specialScene(h,t);
      if (s.shop===1) {
        for(let j=0;j<Math.min(6,s.evidence);j++) {
          sprite(treats,2,300+86*Math.floor(j/3),h*.824-25*(j%3),100);
        }
      }
      flies=flies.filter(f=>{
        const p=(clock-f.at)/680;
        if (p>=1) return false;
        crumbs(f,h,p);return true;
      });
    }
    function crumbs(f,h,p) {
      ctx.save();ctx.globalAlpha=Math.min(1,(1-p)*3);
      label('+'+f.points,f.side===1 && s.trick!==4?775:245,h*.571-148*p,88+p*28,'#fff575');
      for (let j=0;j<9;j++) {
        const x=512+Math.sin(j*12.3)*(38+245*p);
        const y=h*.618+(Math.cos(j*9.2)*230-115)*p+300*p*p;
        ctx.fillStyle=['#fff8bf','#ffbb13','#b85b1b'][j%3];
        ctx.beginPath();ctx.arc(x,y,9*(1-p)+2,0,7);ctx.fill();
      }
      ctx.restore();
    }
    function highlight(art,height) {
      const hud=142,h=height-hud;
      const {weight,eaten}=report(s);
      // Use the in-game wooden HUD, without buttons or the result sheet.
      ctx.drawImage(room,0,1133,1024,177,0,0,1024,hud+1);
      dish(s.lastDish===-1?1:s.lastDish,84,73,132);
      const shop=shops[s.shop].name;
      label(shop,273,77,shop.length===4?58:72,'#fff7ce');
      const tag=(x,w,text)=>{
        ctx.fillStyle='#fff1c6';ctx.strokeStyle='#fff8dc';ctx.lineWidth=6;
        ctx.beginPath();ctx.roundRect(x,27,w,88,49);ctx.fill();ctx.stroke();
        ctx.fillStyle='#722b0b';ctx.font='900 46px "PingFang SC",sans-serif';
        ctx.fillText(text,x+w/2,75,w-28);
      };
      tag(424,340,eaten+' 口 · '+weight+' kg');
      tag(791,199,s.score+' 分');
      ctx.translate(0,hud);
      backdrop(h);
      if (art==='swipe') {
        fight.draw(fight.impact,h,s.size,s.result,s.injury);
        return;
      }
      boss(h,.6);
      player(h,.6,{front:true,x:512,y:.966,zoom:.698},.46);
      counter(h,.6);
      if (eaten) {
        crumbs({points:s.lastPoints,side:s.held},h,.54);
        for(const [x,y] of [[205,.58],[838,.62],[282,.71]]) sparkle(x,h*y,23);
      }
      ctx.save();ctx.translate(825,h*.16);ctx.rotate(.07);
      ctx.beginPath();ctx.roundRect(-143,-46,286,92,42);
      ctx.fillStyle='#fff9df';ctx.strokeStyle='#85421b';ctx.lineWidth=6;ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-137,-18);ctx.lineTo(-169,5);ctx.lineTo(-134,19);
      ctx.fill();ctx.stroke();
      ctx.fillStyle='#68290c';ctx.font='900 52px "PingFang SC",sans-serif';
      ctx.fillText('老板在忙',0,4);ctx.restore();
    }
    return {paint,highlight,orange,fight};
  }
  function update() {
    const start=mode==='ready',warn=s.phase==='warn',look=s.phase==='look',chewing=s.time<s.clearAt;
    const stateClass=(s.fed?'covered':s.phase)+(start?' ready':'')+(s.injury>=0?' fight':'');
    if (game.className!==stateClass) game.className=stateClass;
    $('stats').hidden=start;$('brand').hidden=!start;$('pause').hidden=start;
    $('choose').hidden=!start;
    $('sound').classList.toggle('muted',!sound);
    $('sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');
    buttons.forEach((b,i)=>b.classList.toggle('down',s.walkMeal===i || s.held===i || s.queued===i));
    const special=Special.hud(s);
    const flip=s.trick===5?s.lastFlavor:-1;
    $('large').classList.toggle('gold',!!s.boost || flip===0);
    $('small').classList.toggle('gold',s.golden || flip===1);
    set('value',s.golden || flip===1?'+5':'+1');
    const value=shops[s.shop].value;
    set('points','+'+(s.boost?(s.trick===7?10:value*2):value+(flip===0?4:0)));
    set('time',Math.ceil((K.LENGTH-s.time)/1000));
    $('time').classList.toggle('low',K.LENGTH-s.time<=5000);
    set('score',s.score);
    const dirty=s.evidence>0, hot=isFinite(s.sneezeAt), drinking=isFinite(s.drinkAt);
    $('action').hidden=!s.shop || !!s.result;
    $('action').classList.toggle('urgent',!!special.urgent || (dirty && (s.shop!==3 || hot)));
    $('gauge').hidden=!special.gauge;
    $('action').classList.toggle('pot',!!special.gauge);
    if (special.gauge) $('gauge').style.setProperty('--tick',special.needle*100+'%');
    if (s.shop>=4) {
      if ($('action').dataset.trick!==String(s.trick)) {
        icon($('action').querySelector('.snack'),s.trick,2);
        $('action').dataset.trick=s.trick;
      }
      set('task',special.task);
      $('meter').style.transform='scaleX('+(special.meter||0)+')';
    } else if (s.shop) {
      const task=s.shop===1?(dirty?'点按藏骨头 × '+s.evidence:'骨头已藏好'):
        s.shop===2?(dirty?'← 滑动擦奶油 →':'嘴边很干净'):
        drinking?'咕嘟咕嘟…':hot?'长按喝水 '+((s.sneezeAt-s.time)/1000).toFixed(1)+' 秒':'长按喝水 · 辣度 '+s.evidence+'/3';
      set('task',start?['','点这里藏骨头','左右滑动擦嘴','长按这里喝水'][s.shop]:task);
      const meter=drinking?1-(s.drinkAt-s.time)/K.DRINK:hot?(s.sneezeAt-s.time)/K.SNEEZE:s.shop===2?s.evidence/360:0;
      $('meter').style.transform='scaleX('+meter+')';
    }
    set('bubble',s.phase==='chase'?'灰猫！站住！':s.fed && warn?'谁在吃鱼？':warn?'嗯？':look?['看着你呢','在干嘛？','盘子呢？'][s.checks%3]:'老板在忙');
    const msg=start?shops[s.shop].tip:s.injury>=0?report(s).reason:s.result?'下班啦！':
      s.fed?special.msg:
      s.walkMeal!==-1?(warn?'老板要回头，松手折返！':look?'老板正看着，快松手！':'正往餐台走，松手可折返'):
      warn && isFinite(s.snitchAt)?'快点灰猫，帮你挡住老板！':
      warn && s.held!==-1?'快松手！老板要回头了':
      special.msg || (hot?'要打喷嚏了，长按喝水！':drinking?'再喝一口就好！':
      dirty && s.shop===1?'还剩 '+s.evidence+' 根骨头，快藏！':
      dirty && s.shop===2?'左右滑动，擦掉奶油！':
      chewing?(s.queued!==-1?'咽完接着吃…':'快咽下去…'):warn?'嘘… 他要回头了！':
      look?(motion.working?'装忙中 · '+Work.jobs[s.shop][motion.station]+'，别偷吃！':'装忙中，别碰吃的！'):s.golden?'金蛋出现！小口吃 +5 分':
      s.held===-1?'老板在忙，长按偷吃！':s.held?'大口吃着呢，记得早松手':'小口慢慢吃，留意老板');
    set('msg',msg);
    const ratio=s.walkMeal!==-1?motion.progress:chewing?(s.clearAt-s.time)/s.swallowing:warn && !s.fed?(s.turnAt-s.time)/(s.turnAt-s.since):
      s.held!==-1?1-(s.nextBite-s.time)/K.duration(s,s.held):0;
    $('hint').querySelector('i').style.transform='scaleX('+ratio+')';
    const goal=challenge(s);
    set('footer',start?'长按吃一口 · 坚持 30 秒通关':
      (goal.done?'挑战达成！':goal.text)+'  ·  '+report(s).weight+' kg  ·  躲过 '+s.checks+' 次');
    $('pop').hidden=clock>=popUntil;
  }
  function popup(text) {
    set('pop',text);popUntil=clock+700;
  }
  function tick(now) {
    const dt=Math.max(0,now-prev);prev=now;
    if (mode==='pause'||mode==='end'||mode==='menu') return;
    clock+=dt;
    if (mode==='playing') {
      K.advance(s,dt);
      for (const e of s.events) {
        if (e.type==='abort') {
          owner=null;
          popup('还没拿，躲过了！');
          continue;
        }
        if (e.type==='chase') lastBeat=-1;
        if (e.type==='warn' && !s.fed && !s.result) meow('warn',s.checks%2?1.35:1.16);
        if (e.type==='beg' && s.phase==='away') meow('beg',1.25);
        if (e.type==='ice') {owner=null;meow('pain',.87);}
        if (e.type==='bonus') {popup(e.text);fx('clean');}
        fx(e.type);
        if (e.type==='bite') {
          flies.push({at:clock,points:e.points,side:e.meal});
          if (e.gold) popup('金蛋到嘴！');
        } else if (e.type==='close') popup('极限咽下 +3');
        else if (e.type==='grow') {
          grew=clock;
          if (s.phase==='away') meow('grow',1.12-s.size*.09);
          popup(['','脸圆了一圈！','围裙有点紧…','扣子崩了！'][s.size]);
        } else if (e.type==='clean' && !s.evidence) popup(['','藏好啦！','擦干净啦！','降温成功！'][s.shop]);
      }
      if (!s.result && s.events.some(e=>e.type==='paw')) popup('挑战达成！撑到下班');
      s.events.length=0;
      if (s.result) {
        lastBeat=-1;mode='freeze';owner=gesture=null;finishAt=clock+(s.result==='off'?430:kitchen.fight.length);
        if (s.result==='off') {fx('off');meow('win',1.06);}
      }
    }
    if (mode==='playing' || mode==='ready') motion=route.advance(clock-joined,s);
    if (mode==='freeze' && clock>=finishAt) end();
    update();
  }
  function show(title,detail,record,again) {
    set('title',title);set('detail',detail);set('record',record);set('again',again);
    $('reportRanks').hidden=mode!=='end';
    notes.prepare(mode==='end'?s:null);
    $('receipt').hidden=mode!=='end';$('shade').classList.toggle('report',mode==='end');
    $('retry').hidden=false;
    $('scene').inert=true;$('deck').inert=true;
    $('shade').hidden=false;
    $('again').focus({preventScroll:true});
  }
  function photo() {
    const paper=$('photo').getContext('2d');
    paper.clearRect(0,0,440,440);
    if (s.injury===-1) kitchen.orange(220,220,428,paper);
    else if (poses.naturalWidth) paper.drawImage(poses,s.injury*418,418,418,418,6,6,428,428);
  }
  function end() {
    mode='end';
    const pass=Ladder.finish(profile,s);
    if (pass) save();
    const best=profile.records[s.shop];
    const earned=pass && challenge(s).done;
    refreshRanks();
    const r=report(s);
    photo();
    set('shopName',shops[s.shop].name+' · 今日打工报告');
    set('total',s.score+' 分');
    set('reason',(s.result==='off' && !pass?'没吃到，未通关':r.reason)+'\n'+(s.time/1000).toFixed(1)+' 秒 · '+r.eaten+' 口');
    const detail='体重 4.2 → '+r.weight+' kg  ·  躲过 '+s.checks+' 次\n今日工资 · '+r.wage+'\n'+r.joke;
    const next=shops[s.shop+1];
    const stamp=earned?'收获猫爪！已集齐 '+profile.paws.slice(0,profile.cleared).filter(Boolean).length+'/10':'猫爪挑战 · '+challenge(s).text;
    const info=pass?stamp+'\n'+(pass.record?'新纪录！':'')+'本店最高 '+best+' 分 · 总分 +'+pass.gain:
      s.result==='off'?'至少吃一口并平安下班才能通关':'本店最高 '+best+' 分 · 极限咽下 '+s.closeCalls+' 次';
    show(r.title,detail,info,pass?(next?(pass.first?'解锁 · ':'下一站 · ')+next.name:'回到早餐店'):'再来一局');
    $('retry').hidden=!pass;
  }
  function enterShop(shop=s.shop) {
    if (!Ladder.unlocked(profile,shop)) return;
    reset(shop);
    // Resume within the tap that starts the round, including returns from the note editor.
    audioReady();
    meow('enter',1+shop*.012);
  }
  function reset(shop) {
    CatVoices.stop();
    document.body.classList.remove('selecting');
    mode='ready';s=K.create(Math.random,shop);kitchen=createKitchen(ctx,s);
    owner=gesture=null;lastBeat=-1;flies=[];popUntil=0;grew=-Infinity;prev=performance.now();
    joined=clock;route=Work.create();motion=route.advance(0,s);
    $('scene').inert=false;$('deck').inert=false;
    $('menu').hidden=true;$('shade').hidden=true;
    set('choose',shops[shop].name);
    set('points','+'+shops[shop].value);
    $('art').setAttribute('aria-label','橘猫在'+shops[shop].name+'打工，身后是暹罗猫老板');
    buttons.forEach((b,i)=>{
      icon(b.querySelector('.snack'),shop,i);
      set(b.id==='small'?'littleName':'bigName',shop?shops[shop].dishes[i]:i?'大口吃':'小口吃');
      b.setAttribute('aria-label','长按吃'+shops[shop].dishes[i]);
    });
    $('action').dataset.trick='';
    icon($('action').querySelector('.snack'),shop,2);
    icon(document.querySelector('#brand .snack'),shop,1);
    icon(document.querySelector('#stats .snack'),shop,0);
    update();paint();
  }
  const teasers=['躲开老板','点按藏骨头','滑动擦奶油','喝水忍喷嚏','喂鱼拉同伙','换口味连击','一刀切拉丝','掐点捞肥牛','摇杯赚双倍','查岗换玩法'];
  function page(n) {
    $('street').setAttribute('aria-pressed',n===0);
    $('market').setAttribute('aria-pressed',n===1);
    [...$('shops').children].forEach((b,i)=>b.hidden=Math.floor(i/5)!==n);
  }
  $('street').onclick=()=>page(0);
  $('market').onclick=()=>page(1);
  function menu(selected=Math.floor(s.shop/5)) {
    reset(0);
    $('brand').querySelector('.snack').style.removeProperty('background-position');
    document.body.classList.add('selecting');
    mode='menu';$('menu').hidden=false;
    $('scene').inert=true;$('deck').inert=true;
    const {records,paws,cleared}=profile;
    refreshRanks();
    set('passed','通关 '+cleared+'/10');
    set('collection',paws.slice(0,cleared).filter(Boolean).length+'/10');
    $('shops').replaceChildren();
    shops.forEach((shop,i)=>{
      const b=document.createElement('button');
      b.className='shop '+(i?['original','harbor','night'][sheet(i)]:'breakfast');
      b.style.setProperty('--offset',row(i)*50+'%');
      b.innerHTML='<i class="snack"></i><span><b></b><small></small></span><span class="play">开工</span>';
      icon(b.querySelector('.snack'),i,1);
      b.querySelector('b').innerHTML='<span class="num">'+String(i+1).padStart(2,'0')+'</span>'+shop.name;
      b.querySelector('small').textContent=teasers[i]+(records[i]?' · '+records[i]+' 分':'');
      b.disabled=!Ladder.unlocked(profile,i);
      if (b.disabled) {
        b.querySelector('small').textContent='通过第 '+i+' 关解锁';
        b.querySelector('.play').innerHTML='<i class="lock"></i>';
      } else if (paws[i]) b.querySelector('.play').innerHTML='<i class="paw" aria-label="已收集"></i> 开工';
      b.onclick=()=>enterShop(i);
      $('shops').appendChild(b);
    });
    page(selected);
  }
  function pause() {
    if (mode!=='playing') return;
    tick(performance.now());
    if (mode!=='playing') return;
    CatVoices.stop();owner=gesture=null;K.release(s);K.stopDrinking(s);mode='pause';
    const reminder=s.fed?'灰猫在掩护，继续吃！':'老板侧身就松手，正脸时别吃。';
    show('暂停营业',reminder+'\n'+shops[s.shop].rule,'猫爪挑战 · '+challenge(s).text,'继续偷吃');
  }
  function resume() {
    if (mode==='pause') {
      audioReady();
      $('scene').inert=false;$('deck').inert=false;
      $('shade').hidden=true;prev=performance.now();mode='playing';update();
    } else if (mode==='end') enterShop(s.result==='off' && s.score>0?(s.shop+1)%shops.length:s.shop);
  }
  function press(i,id) {
    if (owner!==null || (mode!=='ready' && mode!=='playing')) return;
    audioReady();
    const now=performance.now();
    if (mode==='ready') {mode='playing';prev=now;}
    tick(now);
    if (mode!=='playing') return;
    if (K.hold(s,i,Work.travelMs(motion,s.size))) owner=id;
    tick(now);
  }
  function lift(id) {
    if (owner!==id) return;
    tick(performance.now());owner=null;
    if (mode==='playing') {K.release(s);motion=route.advance(clock-joined,s);update();}
  }
  buttons.forEach((button,i)=>{
    button.addEventListener('pointerdown',e=>{
      if (e.button!==0 || !e.isPrimary) return;
      e.preventDefault();button.setPointerCapture(e.pointerId);press(i,e.pointerId);
    });
    button.addEventListener('pointermove',e=>{
      if (owner!==e.pointerId || !isFinite(s.snitchAt)) return;
      const box=$('action').getBoundingClientRect();
      if (e.clientX>=box.left && e.clientX<=box.right && e.clientY>=box.top && e.clientY<=box.bottom) act(0);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])
      button.addEventListener(name,e=>lift(e.pointerId));
    button.addEventListener('contextmenu',e=>e.preventDefault());
  });
  function act(distance) {
    if (mode!=='playing') return;
    const now=performance.now();
    tick(now);
    if (mode!=='playing') return;
    K.clean(s,distance);
    tick(now);
  }
  for(const el of [$('action'),canvas]) {
    el.addEventListener('pointerdown',e=>{
      // A second thumb can feed the lookout without lifting the food button.
      const feeding=s.trick===4 && isFinite(s.snitchAt);
      if (mode!=='playing'||!s.shop||(!e.isPrimary && !feeding)||e.button!==0) return;
      const pos=(e.clientY-canvas.getBoundingClientRect().top)/(canvas.height*layoutScale);
      if (el===canvas) {
        const x=(e.clientX-canvas.getBoundingClientRect().left)/layoutScale;
        if (s.trick===3 || s.trick===7 || pos<(s.shop===1?.73:.33)) return;
        if (s.trick===4 && x<650) return;
      }
      e.preventDefault();el.setPointerCapture(e.pointerId);
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY,trick:s.trick};
      act(0);
    });
    el.addEventListener('pointermove',e=>{
      if (!gesture || gesture.id!==e.pointerId || gesture.trick!==s.trick) return;
      if (s.trick===2) act((e.clientX-gesture.x)/layoutScale);
      if (s.trick===6 || s.trick===8) act((e.clientY-gesture.y)/layoutScale);
      if (gesture) {gesture.x=e.clientX;gesture.y=e.clientY;}
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']) {
      el.addEventListener(event,e=>{
        if (!gesture || gesture.id!==e.pointerId) return;
        tick(performance.now());K.stopDrinking(s);gesture=null;
      });
    }
    el.addEventListener('contextmenu',e=>e.preventDefault());
  }
  const keys=['KeyA','KeyD'];
  window.addEventListener('keydown',e=>{
    if (!$('notePanel').hidden) {
      if (e.code==='Escape') notes.close();
      return;
    }
    if (e.repeat) return;
    if (e.code==='Escape') {if(mode==='pause')resume();else pause();return;}
    if (e.code==='Space' && s.shop && mode==='playing') {
      e.preventDefault();act(360);return;
    }
    const i=keys.indexOf(e.code);
    if (i>=0) press(i,e.code);
    else if (['Space','Enter'].includes(e.code) && buttons.includes(e.target)) {
      e.preventDefault();press(buttons.indexOf(e.target),e.code);
    }
  });
  window.addEventListener('keyup',e=>{
    lift(e.code);
    if (e.code==='Space' && mode==='playing') {tick(performance.now());K.stopDrinking(s);}
  });
  $('sound').onclick=()=>{sound=!sound;profile.muted=!sound;save();if (sound) {audioReady();meow('enter');} else CatVoices.stop();update();};
  $('pause').onclick=pause;$('choose').onclick=$('back').onclick=()=>menu();
  $('retry').onclick=()=>enterShop();$('again').onclick=resume;
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('resize',layout);
  if (window.ResizeObserver) new ResizeObserver(layout).observe($('screen'));
  for (const img of [room,cats,food,...backgrounds,poses,reactions,...foods,worker]) img.onload=paint;
  layout();menu();
  game.inert=true;
  Ladder.open(window.xhs,{
    get:key=>localStorage.getItem(key),
    set:(key,value)=>localStorage.setItem(key,value)
  },notice).then(session=>{
    profile=session.data;save=session.save;sound=!profile.muted;
    refreshRanks=Standings(session);
    menu(profile.cleared>=5?1:0);
    game.inert=false;
  });
  function frame(now) {
    if (mode!=='end' && mode!=='pause' && mode!=='menu') {
      tick(Math.max(prev,now));paint();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
