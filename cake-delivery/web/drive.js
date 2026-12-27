'use strict';
const Drive = (function () {
  const length = 360, ice = 43;
  // Distance in metres. Smooth entrances give the driver time to follow each turn.
  const route = [
    {start: 44, end: 86, dir: 1},
    {start: 113, end: 151, dir: -1},
    {start: 183, end: 188, dir: 0},
    {start: 217, end: 252, dir: 1},
    {start: 265, end: 298, dir: -1},
    {start: 329, end: 334, dir: 0}
  ];
  const cars=[
    {name:'草莓小红车',need:0,top:72,tip:'轻松起步，松手保持 54 km/h',color:'#eb5944'},
    {name:'奶油云朵号',need:10,top:68,tip:'空气悬挂，颠簸冲击减少 65%',color:'#ef9c89'},
    {name:'柠檬闪电号',need:25,top:92,tip:'加速提升 40%，入弯前提早刹车',color:'#ffbf23'},
    {name:'极地冰淇淋号',need:45,top:70,tip:'保冷多 10 秒，融化速度减半',color:'#59b9ed'},
    {name:'猫爪弯道王',need:65,top:78,tip:'过弯冲击减 40%，横风影响减 30%',color:'#37c7a4'},
    {name:'银河氮气号',need:85,top:85,tip:'两次氮气冲刺，极速 115 km/h',color:'#ab76f2'},
    {name:'草莓小摩托',need:0,top:66,tip:'车身小巧，绕过围挡更轻松',color:'#ff7354'}
  ];
  // Existing car indices are persisted in scores and photos. Append new vehicles.
  const scooter=6;
  const garageOrder=[scooter,0,1,2,3,4,5];
  function today(now=Date.now()) {
    const day=Math.floor((now+8*3600000)/86400000);
    return {day,date:new Date(day*86400000).toISOString().slice(0,10),
      level:(day*7+3)%20,car:(day+cars.length-1)%cars.length,path:Math.floor(day/5)%2};
  }
  function nitro(s) {
    if(s.done || s.waiting || !s.charges || s.boost) return false;
    s.charges--;
    s.boost=150;
    return true;
  }
  const chapters=['阳光海岸','樱花河畔','雪山湖区','星夜乐园'];
  const cakes = {
    cream:{name:'草莓奶油', piece:'草莓'},
    cheese:{name:'蓝莓芝士', piece:'蓝莓'},
    cocoa:{name:'巧克力脆片', piece:'巧克力片'},
    sakura:{name:'樱花慕斯',piece:'糖花'},
    snow:{name:'初雪香草',piece:'雪花糖'},
    galaxy:{name:'星空镜面',piece:'小星星'}
  };
  const bends = rows => rows.map(([start,end,dir,kind])=>({start,end,dir,kind}));
  // Work sites are controlled stretches with the right lane closed.
  const works=start=>[start,start+12,-1,'works'];
  const paths = [
    {name:'滨海大道', length:370, tip:'左绕施工区，随后三个缓弯',route:bends([works(69),[106,141,-1],[180,218,1],[269,312,-1]])},
    {name:'石板小路', length:270, route:bends([[85,90,0],[105,137,1],[158,163,0],[181,212,-1],[233,238,0]])}
  ];
  const levels = [
    {name:'海风起点', cake:'cream', tip:'左右转向 · 上推加速 · 下拉刹车', length, ice, route},
    {name:'蓝莓湾', cake:'cheese', tip:'蓝莓容易滚动，入弯前先减速', length:310, ice:36,
      route:bends([[46,94,-1],[133,178,1],[208,249,-1],[278,283,0]])},
    {name:'石板花街', cake:'cocoa', tip:'巧克力片怕颠，慢过减速带', length:320, ice:35,
      route:bends([[45,50,0],[78,116,1],[145,150,0],[182,187,0],[212,251,-1],[287,292,0]])},
    {name:'双子海岬', cake:'cheese', tip:'右侧施工 · 摇杆推向左下，过完松手', length:350, ice:44,
      route:bends([works(38),[80,112,1],[129,161,-1],[186,191,0],[214,244,-1],[259,287,1],[303,332,-1]])},
    {name:'灯塔之约', cake:'cocoa', tip:'开到岔路口，选择快路或稳路', length:paths[0].length, ice:39,
      fork:45, paths, route:[]}
  ];
  // Wind is a steering target on a straight. Gates reward speed without a turn.
  const wind=(start,dir)=>[start,start+31,dir,'wind'];
  const gate=start=>[start,start+4,0,'gate'];
  function order(name,cake,tip,length,ice,events) {
    levels.push({name,cake,tip,length,ice,route:bends(events)});
  }
  function split(name,cake,ice,long,short) {
    const paths=[long,short].map(([name,length,tip,events])=>({name,length,tip,route:bends(events)}));
    levels.push({name,cake,tip:'岔路口选路 · 兼顾时间和颠簸',length:long[1],ice,fork:45,paths,route:[]});
  }
  order('初樱桥','sakura','迎风修正，施工区向左绕行',295,36,
    [wind(50,1),works(108),[146,176,-1],wind(195,-1),[246,270,1]]);
  order('花筏小径','cream','对向来车 · 松手靠右，别越过黄线',318,37,
    [[58,87,-1],wind(106,1),[155,160,0],[194,237,1],wind(261,-1)]);
  order('风铃街','cocoa','先过减速带，再迎着风打方向',337,40,
    [[41,46,0],wind(94,-1),[145,169,1],[184,189,0],wind(213,1),[271,312,-1]]);
  order('千本樱','cheese','出弯回正，留意风向变化',350,42,
    [[54,81,1],[96,130,-1],wind(157,1),wind(209,-1),[260,297,1],[321,326,0]]);
  split('花见茶会','sakura',39,
    ['沿河长堤',370,'沿河绕行，留意两段横风',[wind(92,1),[156,195,-1],wind(236,-1),[299,337,1]]],
    ['石桥巷',281,'石桥多弯，有两条减速带',[[92,97,0],[118,141,1],[154,189,-1],[203,208,0],[226,258,1]]]);
  order('山脚木屋','snow','雪地提前刹车 · 会车靠右，施工左绕',304,35,
    [[55,90,1],works(127),[174,204,-1],[260,288,1]]);
  order('松林坡','sakura','看到雪地预告，提前下拉',335,38,
    [[49,54,0],[110,133,-1],[158,188,1],works(224),[271,308,-1]]);
  order('冰湖栈道','snow','雪地遇横风，低速跟随绿标',344,40,
    [wind(56,-1),[118,155,1],works(180),wind(222,1),[278,318,-1]]);
  order('白桦山口','cheese','连续发卡弯，换向时别松刹车',362,43,
    [[55,84,1],[96,128,-1],[143,175,1],works(204),[271,287,-1],[300,335,1]]);
  split('山巅驿站','snow',39,
    ['湖畔公路',372,'平缓长弯，雪地提早刹车',[[108,137,-1],works(166),[207,233,1],[288,324,-1]]],
    ['穿林便道',304,'穿过风口和两条减速带',[wind(105,1),[153,158,0],[179,205,-1],[220,225,0],[243,278,1]]]);
  order('亮灯广场','galaxy','上推过星门，时速达 60 加 3 秒',315,25,
    [gate(55),[106,146,1],[177,205,-1],works(230),gate(275)]);
  order('旋转木马','cocoa','冲过星门后，记得减速',342,28,
    [gate(59),works(119),[154,182,-1],gate(219),[271,300,1],[320,325,0]]);
  order('烟火码头','sakura','加速过星门，迎风稳住方向',355,29,
    [gate(57),wind(115,-1),[165,196,1],gate(238),wind(277,1),[326,331,0]]);
  order('摩天轮','snow','星门之间有连续弯，控好速度',367,31,
    [gate(54),[100,134,-1],[146,181,1],works(205),gate(251),[289,321,1],[340,345,0]]);
  split('午夜庆典','galaxy',31,
    ['星光大道',374,'两座星门，冲刺换保冷时间',[gate(86),[145,172,-1],wind(198,1),works(253),gate(289),[316,352,1]]],
    ['彩灯小巷',314,'一座星门，连续弯和减速带',[gate(85),works(123),[158,187,1],[201,232,-1],[246,251,0],[265,294,1]]]);
  // Distances at which opposing cars enter view, by order and branch.
  const traffic={
    7:[2],8:[47],9:[2],10:[[46],[46]],
    11:[2,205],12:[56],13:[2],14:[2,218],15:[[46,234],[46]],
    16:[60],17:[64,224],18:[62,197],19:[3],20:[[91],[47]]
  };
  levels.forEach((level,i)=>{
    level.chapter=Math.floor(i/5);
    (level.paths || [level]).forEach((path,j)=>{
      const markers=traffic[i+1] || [];
      path.traffic=level.paths ? markers[j] || [] : markers;
    });
  });
  const levelLabel=s=>'第 '+(s.level+1)+'/'+levels.length+' 关';
  function choosePath(s,index) {
    const paths=levels[s.level].paths;
    if (!s.waiting || !paths || !paths[index]) return;
    const path=paths[index];
    s.route=path.route;
    s.traffic=path.traffic;
    s.length=path.length;
    s.path=path.name;
    s.waiting=false;
  }
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // Independent axes let diagonal drags reach full steering and braking together.
  function axes(dx,dy) {
    const deflect = d => Math.abs(d)<=10 ? 0 : Math.sign(d)*Math.min(1,(Math.abs(d)-10)/66);
    return {steer:deflect(dx),pedal:deflect(dy)};
  }
  function aim(d,events=route,road=false) {
    const turn = events.find(r => d > r.start && d < r.end);
    if (!turn || turn.kind==='works' || (road && turn.kind==='wind')) return 0;
    const t = (d - turn.start) / (turn.end - turn.start);
    return turn.dir * Math.min(1, Math.sin(Math.PI * t) * 1.55);
  }
  const lane=(d,events)=>aim(d,events,true);
  const carX = x => 462+84*x;
  // World units across the road. Rendering and contact tests use the same offset.
  const rightLane=112;
  function lateral(d,x,events) {
    const error=x-aim(d,events);
    return clamp(rightLane+error*(error<0?224:72),-208,207);
  }
  function detour(d,events) {
    const site=events.find(r=>r.kind==='works' && d>r.start-16 && d<r.end+11);
    if(!site) return 0;
    return -Math.min(1,(d-site.start+16)/12,(site.end+11-d)/11);
  }
  const guide=(d,events)=>detour(d,events) || aim(d,events);
  function roadView(d,x,events=route,twoWay=false) {
    // Integrate curvature over the visible stretch in half-metre steps.
    // The camera follows the local tangent, so the distance already driven
    // never contributes to the bend still visible through the windshield.
    const offsets=[0];
    let slope=0;
    for(let i=1;i<=96;i++) {
      const delta=2.65*lane(d+(i-.5)*.5,events);
      offsets.push(offsets[i-1]+.5*(slope+delta*.5));
      slope+=delta;
    }
    const shift=carX(x)-462+(twoWay?-lateral(d,x,events):170*(aim(d,events)-x));
    return distance=>{
      const t=clamp(2*distance,0,96), i=Math.min(95,Math.floor(t));
      const lateral=offsets[i]+(offsets[i+1]-offsets[i])*(t-i);
      const z=10/(10+distance);
      const bend=420*Math.tanh(lateral*z/420);
      return {x:462+shift*z+bend,y:255+188*z,z};
    };
  }
  function create(level=0,car=scooter,daily=null,gold=false) {
    if(daily) {level=daily.level; car=daily.car; gold=false;}
    if(!Number.isInteger(car) || !cars[car]) car=scooter;
    if(!cars[car].need) gold=false;
    const {cake,length,ice,route,fork}=levels[level];
    const items = [];
    function put(kind, a, dist, r, angle) {
      const x = Math.sin(a) * dist, y = -Math.cos(a) * dist;
      items.push({kind, x, y, x0:x, y0:y, r, angle, vx:0, vy:0, trail:[], travel:0});
    }
    put('plaque',0,0,102,-0.08);
    if (cake==='sakura' || cake==='snow' || cake==='galaxy') {
      const n=cake==='sakura'?5:cake==='snow'?7:9;
      for(let i=0;i<n;i++) {
        const a=i*2*Math.PI/n;
        put(cake,a,225, cake==='sakura'?64:cake==='galaxy'?49:54,a+.15);
        put(cake==='sakura'?'berry':'blue',a+Math.PI/n,229,cake==='sakura'?64:cake==='galaxy'?27:32,a+Math.PI/n);
      }
    } else if (cake==='cheese') {
      for(let i=0;i<14;i++) put('blue',i*Math.PI/7,239,39,i);
      for(let i=0;i<8;i++) put('blue',(i+.5)*Math.PI/4,157,25,i*.71);
    } else if (cake==='cocoa') {
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        put('chip',a,222,59,a+.65);
        put('blue',a+.39,246,27,a);
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        put('berry', a, 226, 72, a + (i >= 2 && i <= 4 ? Math.PI : 0));
        put('blue', a + 0.40, 240, 24, a);
        put('blue', a + 0.65, 246, 27, a + 1);
      }
    }
    const s={level, car, daily, gold, twoWay:level>=3, traffic:levels[level].traffic || [], passed:0, oncoming:null, crashes:0, charges:car===5?2:0,boost:0, chapter:levels[level].chapter, bonus:0, cake, length, ice, route, fork, path:null, waiting:false, items, d:0, time:0, speed:0, x:0, shake:0, hit:0, notice:'', until:0,
      trip:{brakes:0,hard:0,bumps:0,driftFrames:0,tilt:0,peak:0}, brakeHeld:false, hardHeld:false,
      lastEvent:null, roughTime:0, clean:true, roll:0, acceleration:0, done:false, melt:0};
    if(car===3) s.ice+=10;
    if(daily && fork) {s.waiting=true;choosePath(s,daily.path);}
    return s;
  }
  function bump(s, message, power) {
    s.shake = power;
    s.notice = message;
    s.until = s.time + 1.1;
    s.hit += power;
    s.trip.bumps++;
  }
  function collide(a, b) {
    const dx = b.x-a.x, dy = b.y-a.y;
    const distance = Math.sqrt(dx*dx + dy*dy) || 0.01;
    const overlap = a.r+b.r-distance;
    if (overlap <= 0) return;
    const nx = dx/distance, ny = dy/distance, weight = b.r/(a.r+b.r);
    const v = Math.max(0, (a.vx-b.vx)*nx + (a.vy-b.vy)*ny) * 1.15;
    a.x -= nx*overlap*weight;
    a.y -= ny*overlap*weight;
    b.x += nx*overlap*(1-weight);
    b.y += ny*overlap*(1-weight);
    a.vx -= nx*v*weight;
    a.vy -= ny*v*weight;
    b.vx += nx*v*(1-weight);
    b.vy += ny*v*(1-weight);
  }
  function toppings(s, dt, ax, ay, kick) {
    const items = s.items;
    items.forEach((p,i) => {
      const rolling=s.cake==='cheese' && p.kind==='blue';
      const grip = rolling ? .89 : p.kind === 'blue' ? .77 : p.kind === 'plaque' ? 1.1 : 1;
      const force = Math.sqrt(ax*ax + ay*ay) || 1;
      const slip = Math.max(0, 1 - 0.44*grip*(1-s.melt*0.7)/force);
      const damp = Math.exp(-dt*(rolling ? 3.6 : 5.2)*grip);
      const bounce = p.kind==='chip' ? 1.85*kick : p.kind==='snow' ? 1.5*kick : kick;
      p.vx = (p.vx + ax*slip*dt*690 + bounce*Math.sin(i*12.3)*530) * damp;
      p.vy = (p.vy + ay*slip*dt*690 - bounce*(420+Math.cos(i*17)*280)) * damp;
      p.x += p.vx*dt;
      p.y += p.vy*dt;
      p.angle += (p.vx + p.vy*0.27)*dt/(p.r*2.4);
    });
    for (let i=0; i<items.length; i++) {
      for (let j=0; j<i; j++) collide(items[i],items[j]);
    }
    items.forEach(p => {
      const r = Math.hypot(p.x,p.y);
      if (r > 345 - p.r*.38) p.fell = true;
      // Once a piece is down in the box it cannot climb back over the frosting.
      if (p.fell && r < 350 && r > 0) {
        p.x *= 350/r;
        p.y *= 350/r;
      }
      const bx = 387-p.r*.78, by = 376-p.r*.72;
      if (Math.abs(p.x) > bx) p.vx *= -0.27;
      if (Math.abs(p.y) > by) p.vy *= -0.27;
      p.x = clamp(p.x,-bx,bx);
      p.y = clamp(p.y,-by,by);
      const last = p.trail[p.trail.length-1];
      const dx = p.x - (last ? last.x : p.x0), dy = p.y - (last ? last.y : p.y0);
      if (dx*dx+dy*dy > 144) {
        p.travel += Math.hypot(dx,dy);
        if (p.trail.length < 42 && !p.fell) p.trail.push({x:p.x,y:p.y});
      }
    });
  }
  function hazards(s,event,dt) {
    if(!s.oncoming && s.passed<s.traffic.length && s.d>=s.traffic[s.passed]) {
      const type=(s.level+2*s.passed)%6;
      s.oncoming={type, distance:44, speed:8+type%3, hit:false};
    }
    const vehicle=s.oncoming;
    const offset=lateral(s.d,s.x,s.route);
    const half=s.car===scooter?37:72;
    let crash='';
    if(vehicle) {
      vehicle.distance-=(s.speed+vehicle.speed)*dt;
      if(!vehicle.hit && Math.abs(vehicle.distance)<1.4 && Math.abs(offset+rightLane)<half+76) {
        vehicle.hit=true;
        crash='擦到来车！松手靠右';
      }
      if(vehicle.distance< -7) {
        s.passed++;
        s.oncoming=null;
      }
    }
    if(event && event.kind==='works' && s.struck!==event && offset+half>12) {
      s.struck=event;
      crash='碰到围挡！向左绕行';
    }
    if(!crash) return 0;
    s.crashes++;
    s.clean=false;
    s.boost=0;
    const force=.53+.36*s.speed/15;
    s.speed=Math.max(5,s.speed*.58);
    s.acceleration=-12;
    bump(s,crash,force);
    return force;
  }
  // Fixed 1/60 s steps, independent of screen refresh rate.
  function step(s, steer, pedal) {
    if (s.done || s.waiting) return;
    const dt = 1/60;
    s.time += dt;
    s.melt = clamp((s.time-s.ice)/(s.car===3?18:9),0,1);
    s.shake = Math.max(0,s.shake-dt*1.65);
    // Braking always overrides a boost. The consumed charge isn't refunded.
    if(pedal>.1) s.boost=0;
    const thrust=s.boost>0;
    if(thrust) s.boost--;
    const top=cars[s.car].top/3.6;
    const target=thrust?115/3.6:15-(pedal>0?7:top-15)*pedal;
    const motor=s.car===2?1.4:s.car===3 ? .8 : 1;
    s.acceleration=clamp((target-s.speed)*3,s.chapter===2?-5.5:-12,thrust?23:(pedal<0?7:5)*motor);
    s.speed += s.acceleration*dt;
    s.d = Math.min(s.length, s.d+s.speed*dt);
    if (s.fork && !s.path && s.d>=s.fork) {
      s.d=s.fork;
      s.waiting=true;
    }
    const delta = (steer-s.x)*0.12;
    s.x += delta;
    const bend = aim(s.d,s.route), speed = s.speed/15;
    const approaching = s.route.find(r=>r.dir && r.start-s.d>0 && r.start-s.d<(s.chapter===2?26:20));
    const early = approaching && Math.sign(s.x)===approaching.dir;
    const event = s.route.find(r=>s.d>=r.start && s.d<r.end);
    // The left lane is drivable. Crossing the centre line alone isn't a
    // shoulder impact, even while remaining in a closed-off diversion.
    const changing=s.twoWay && !bend && s.x<0;
    s.roughTime = !changing && !early && Math.abs(s.x-bend) > 0.78 ? s.roughTime+dt : 0;
    const rough = s.roughTime > .40;
    const windy=event && event.kind==='wind';
    logDriving(s,pedal,bend,windy);
    let kick = 0;
    if (event && event !== s.lastEvent) s.clean = true;
    if (rough || (event && s.speed > 9.2)) s.clean = false;
    if (event && event.kind==='gate' && s.lastEvent!==event) {
      const fast=s.speed*3.6>=60;
      if(fast) {s.ice+=3; s.bonus+=3;}
      s.notice=fast?'星门！保冷 +3 秒':'未达 60，下次上推';
      s.until=s.time+1.15;
      s.clean=false;
    } else if (event && !event.dir && s.lastEvent !== event) {
      kick = Math.max(0,(s.speed-8.5)/6.5)*(s.car===1 ? .35 : 1);
      if (kick) bump(s,'减速带！',kick);
    }
    if(s.twoWay) kick=Math.max(kick,hazards(s,event,dt));
    if (rough && s.shake < 0.03 && s.time >= s.until) {
      kick = speed * 0.63*(s.car===1 ? .35 : 1);
      bump(s, '压到路肩了',kick);
    }
    if (s.lastEvent && !event && s.clean && s.time > s.until) {
      s.notice = s.lastEvent.kind==='works'?'已绕过施工 · 松手靠右':'平稳通过！';
      s.until = s.time + 0.82;
    }
    s.lastEvent = event;
    const assist=s.car===4 ? (windy ? .7 : .6) : 1;
    const ax=(-bend*speed*speed*(windy ? .58 : 1.20) - delta*speed*5)*assist;
    const ay = s.acceleration/25;
    // Damped chassis roll in degrees. Positive is right, negative is left.
    // The rider banks into turns, while a car rolls towards the outside.
    const roll=carLean(s,ax,speed);
    s.roll+=(roll-s.roll)*.13;
    s.trip.tilt=Math.max(s.trip.tilt,Math.abs(s.roll));
    toppings(s,dt,ax,ay,kick);
    s.done = s.d >= s.length;
  }
  function carLean(s,ax,speed) {
    if(s.car===scooter) return clamp(s.x*speed*14,-18,18);
    return clamp(ax*6,-12,12);
  }
  function starsFor(score) {
    return score>=90 ? 5 : score>=73 ? 4 : score>=52 ? 3 : score>=30 ? 2 : 1;
  }
  // Count a sustained pull once. The release threshold filters joystick noise.
  function logDriving(s,pedal,bend,windy) {
    const t=s.trip;
    if(pedal<=.05) s.brakeHeld=s.hardHeld=false;
    if(!s.brakeHeld && pedal>.12) {
      s.brakeHeld=true;
      t.brakes++;
    }
    if(s.brakeHeld && !s.hardHeld && s.acceleration<=-5) {
      t.hard++;
      s.hardHeld=true;
    }
    t.peak=Math.max(t.peak,Math.round(s.speed*3.6));
    // Arcade drift estimate from corner load, excluding crosswinds and detours.
    if(!windy && Math.abs(bend)*(s.speed/15)**2>.60) t.driftFrames++;
  }
  function tripStats(s) {
    const t=s.trip;
    return {brakes:t.brakes,hard:t.hard,drift:Math.round(t.driftFrames/6)/10,
      bumps:t.bumps,peak:t.peak,tilt:Math.round(t.tilt*10)/10,crashes:s.crashes};
  }
  function feedback(s,score,fallen) {
    const t=tripStats(s), piece=cakes[s.cake].piece;
    const phrases=[
      ['奶油守护者','奶油尖尖还在！','我都舍不得插蜡烛了。'],
      ['稳稳送达','这一路有风有弯，','连花瓣都没舍得惊动。'],
      ['雪路高手','翻过一座雪山，','奶油还顶着小雪帽！'],
      ['星夜快递员','烟花刚好亮起来，','你把星光也送来啦！']
    ];
    let words;
    if(s.crashes && s.struck) words=['工地历险记','围挡可没点蛋糕，','下次别给它分一口啦！'];
    else if(s.crashes) words=['惊险送达','和来车蹭了个脸熟，','奶油都吓得抖了三抖！'];
    else if(s.melt>.2) words=['奶油要化啦','叉子先放一放，','这单得换勺子吃啦！'];
    else if(score===100) words=['满分送达',piece+'乖乖坐了一路，','连奶油尖都没歪！'];
    else if(score>=90 && s.bonus) words=['追星高手','穿过星门多赚'+s.bonus+'秒，','这一口还冰冰凉！'];
    else if(score>=90 && !fallen) words=phrases[s.chapter];
    else if(t.drift>=1 && t.bumps>2 && t.brakes===0) words=['蛋糕过山车','一路没刹车，','连奶油都想系安全带！'];
    else if(t.drift>=1) words=['弯道舞会','漂移了'+t.drift.toFixed(1)+'秒，',piece+'也跟着跳起舞！'];
    else if(t.bumps>=2) words=['颠簸奇遇','颠了'+t.bumps+'下，','我的蛋糕坐了蹦蹦车！'];
    else if(t.hard) words=['刹车小剧场','急刹了'+t.hard+'次，',piece+'差点冲到前排！'];
    else if(fallen) words=['装饰大逃跑',fallen+'个装饰溜下了蛋糕，','我来抓它们归队！'];
    else if(t.brakes) words=['甜蜜签收','一路刹了'+t.brakes+'次车，','奶油给你留了个手印！'];
    else words=['甜蜜签收',piece+'挪了个座，','刚好离我近了一点！'];
    const advice=score===100?'满分！把这份手感带到下一单吧。':
      s.struck?'左下推摇杆绕行，过完锥桶再松手。':
      s.crashes?'遇到来车，松开摇杆回到右侧车道。':
      s.melt>.2?'直道松开刹车，留点冰袋时间给最后一个弯。':
      t.drift>=.5?'入弯前减到 29 km/h，出弯再加速。':
      t.bumps?'过减速带前先减速，转弯时让红点跟住绿标。':
      t.hard?'轻拉摇杆慢慢减速，装饰就不容易前滑。':
      score>=90?'这一路够稳！下一单也要稳住哦。':
      '把加速和转向分开，等车身回正再上推。';
    return {title:words[0],lines:words.slice(1),review:words[1]+words[2],advice};
  }
  function result(s) {
    let damage = 0, fallen = 0, weight = 0;
    s.items.forEach(p => {
      if (p.fell) fallen++;
      const shift = Math.hypot(p.x-p.x0,p.y-p.y0);
      const value=p.kind==='plaque' ? 12 : p.kind==='berry' ? 7 : p.kind==='chip' ? 6 : p.r>30 ? 4 : 2;
      weight+=value;
      damage += Math.min(1,(shift+p.travel*.18)/210 + (p.fell ? .58 : 0)) *value;
    });
    // Keep the original 78 points of topping damage across different layouts.
    const score = Math.max(0,100-Math.round(damage*78/weight+12*s.crashes+Math.min(19,s.hit*3)+s.melt*56));
    const stars = starsFor(score);
    return Object.assign({score,stars,fallen},feedback(s,score,fallen));
  }
  return {levelLabel,tripStats,guide,detour,lateral,rightLane,cars,scooter,garageOrder,today,nitro,chapters,aim,cakes,levels,paths,choosePath,create,step,starsFor,result,axes,carX,roadView,route,lane,length,ice,clamp};
})();
if (typeof module !== 'undefined') module.exports = Drive;
