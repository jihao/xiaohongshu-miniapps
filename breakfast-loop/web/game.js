(function () {
  'use strict';
  const K=window.Kitchen, $=id=>document.getElementById(id);
  const game=$('game'), room=$('room'), scene=$('scene'), ctx=scene.getContext('2d');
  const cats=new Image(), food=new Image(), dt=1000/K.FPS;
  const pictures={1:3,2:4,4:5,3:6,5:7,6:8,7:6};
  const chefNames=['橘猫','暹罗猫','蓝猫'];
  const portraits=[], targets=[];
  let tapes,level,round,w,mode,paused=false,elapsed=0,prev=0,auto=0;
  let aspect=1;
  let lastHint='',sound=true,ac=null,layoutInfo=null;
  const show=(el,yes)=>{el.hidden=!yes;};
  const put=(el,key,value)=>{if(el[key]!==value) el[key]=value;};
  const px=n=>n+'px';
  const percent=(a,b)=>a*100/b+'%';

  function layout() {
    const frame=$('viewport');
    const info=layoutInfo||{}, safe=info.safeArea||{}, menus=info.menuButtons||{};
    const controls=menus.capsule && menus.capsule.width>0 && menus.capsule.height>0?
      [menus.capsule]:[menus.back,menus.me,menus.share];
    const top=controls.reduce((n,b)=>b && b.width && b.height?Math.max(n,b.bottom):n,safe.top||0);
    const pad=Math.max(0,top-frame.offsetTop);
    const floor=Math.max(0,(info.windowHeight||0)-(safe.bottom||info.windowHeight||0)-
      (innerHeight-frame.offsetTop-frame.clientHeight));
    const height=frame.clientHeight-pad-floor;
    const scale=Math.min(frame.clientWidth/1024,height/1536);
    if(scale<=0) return;
    const h=Math.min(2330,height/scale),extra=h-1536;
    const deck=410+extra*.32, kitchen=1126+extra*.38, roof=h-deck-kitchen;
    aspect=kitchen/1126;
    game.style.height=px(h);
    game.style.transform='scale('+scale+')';
    game.style.left=px((frame.clientWidth-1024*scale)/2);
    game.style.top=px(pad+(height-h*scale)/2);
    room.style.top=px(roof);
    room.style.height=px(kitchen);
    room.style.backgroundSize='100% '+px(kitchen*1536/1126);
    const awning=$('awning'), edge=roof+1;
    awning.style.height=px(edge);
    awning.style.backgroundSize='100% '+px(Math.max(1536,edge*1536/310));
    awning.style.zIndex='1';awning.style.pointerEvents='none';
    $('deck').style.height=px(deck);
    $('deck').style.backgroundSize='100% '+px(deck*1536/410);
    ['ticket','timer','pause'].forEach((id,i)=>{
      $(id).style.zIndex='2';
      $(id).style.top=px([20,30,25][i]+roof*.32);
    });
  }
  async function measure() {
    const sdk=window.xhs, api=sdk && sdk.miniTool;
    if(!api) return;
    try {
      let env=sdk.launchOptions && sdk.launchOptions.miniToolEnv;
      if(!env || !env.buildVersion) {
        if(typeof api.getLaunchOptions!=='function') return;
        env=(await api.getLaunchOptions()).miniToolEnv;
      }
      if(!env || !/^[1-9]\d{6,}$/.test(String(env.buildVersion))) return;
      const build=Number(env.buildVersion);
      if(!Number.isSafeInteger(build) || Math.floor(build/1000)<9490) return;
      if(env.windowInfo && !layoutInfo) {layoutInfo=env.windowInfo;layout();}
      if(typeof api.getWindowInfo==='function') {layoutInfo=await api.getWindowInfo();layout();}
    } catch(e) {layout();}
  }
  window.addEventListener('resize',()=>{layout();measure();});
  layout();measure();

  // Short, gesture-unlocked kitchen feedback. Gameplay does not depend on audio.
  function unlock() {
    if(!sound) return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio) return;
    try {
      if(!ac) ac=new Audio();
      if(ac.state==='suspended') ac.resume().catch(()=>{});
    } catch(e) {ac=null;}
  }
  function effect(type) {
    if(!ac || !sound || ac.state!=='running') return;
    const p=({take:[520,880,.11],place:[450,220,.13],ready:[1080,1150,.23],
      cook:[190,95,.15],serve:[1460,1450,.55],tap:[330,450,.065]})[type];
    const osc=ac.createOscillator(), amp=ac.createGain(), now=ac.currentTime;
    osc.frequency.setValueAtTime(p[0],now);
    osc.frequency.exponentialRampToValueAtTime(p[1],now+p[2]);
    amp.gain.setValueAtTime(.065,now);
    amp.gain.exponentialRampToValueAtTime(.0001,now+p[2]);
    osc.connect(amp);amp.connect(ac.destination);osc.start();osc.stop(now+p[2]);
  }
  game.addEventListener('click',()=>{unlock();effect('tap');},true);
  function icon(id) {
    const span=document.createElement('span');
    span.className='food';
    span.style.backgroundPosition=(id%3)*50+'% '+Math.floor(id/3)*50+'%';
    return span;
  }
  function dishIcon(item) {
    $('order').textContent='';
    $('order').appendChild(icon(pictures[item]));
    if(item===7) $('order').appendChild(icon(5));
  }
  function load(n) {
    level=n;tapes=[null,null,null];
    $('level').textContent='第 '+(n+1)+' 关';
    $('dish').textContent=K.levels[n].name;
    prepare(0);
  }
  function prepare(i) {
    round=i;
    const tracks=tapes.slice();
    tracks[i]=[];
    w=K.makeWorld(level,i,tracks);
    mode='ready';elapsed=0;lastHint='';
    auto=0;close();refresh();paint(0);
  }
  function start() {
    mode='run';elapsed=0;prev=performance.now();
    refresh();
  }
  function replay() {
    round=2;w=K.makeWorld(level,2,tapes);mode='replay';auto=0;
    elapsed=0;prev=performance.now();close();refresh();
  }
  function input(at) {
    if(paused) return;
    if(mode==='ready') start();
    if(mode!=='run') return;
    const track=w.tapes[round];
    if(track.length && track[track.length-1][0]===w.t) track.pop();
    track.push([w.t,at]);
  }
  function close() {
    paused=false;show($('overlay'),false);
    prev=performance.now();
  }
  function dialog(title,text,actions) {
    paused=true;
    $('title').textContent=title;$('message').textContent=text;
    $('options').textContent='';
    actions.forEach((a,i)=>{
      const b=document.createElement('button');
      b.className=a[2]===undefined?(i===0?'gold':'cream'):'menuItem cream';
      if(a[2]!==undefined) b.appendChild(icon(a[2]));
      b.appendChild(document.createTextNode(a[0]));
      b.onclick=a[1];$('options').appendChild(b);
    });
    show($('overlay'),true);
    $('options').firstChild.focus();
  }
  function selectLevel() {
    const list=K.levels.map((l,i)=>['第 '+(i+1)+' 关　'+l.name,()=>load(i),pictures[l.dishes.reduce((a,b)=>a|b)]]);
    list.push(['返回',close]);
    dialog('今天做什么？','选择关卡会重新开局',list);
  }
  function pause() {
    dialog('厨房小憩','每轮 15 秒，点工位自动走过去。\n前两轮各做一份，放到不同的盘子。\n第三轮和过去的自己合作出餐。\n点下方头像可重录已完成的轮次。\n\n本关 · '+w.level.tip,
      [['继续',close],['重新开局',()=>load(level)],['选择关卡',selectLevel],
       ['音效'+(sound?' 开':' 关'),()=>{sound=!sound;pause();}]]);
  }
  function redo(i) {
    if(!tapes[i] && i!==round) return;
    if(i===round && !tapes[i] && mode!=='run') {prepare(i);return;}
    dialog('重录第 '+(i+1)+' 轮？','这次录好后会替换该轮动作。\n其他轮次的录制会保留。',
      [['重新录制',()=>prepare(i)],['取消',close]]);
  }
  function finish() {
    mode='finished';refresh();
    const time=(w.t/K.FPS).toFixed(1);
    dialog(level===4?'早高峰过关！':'早餐出炉！',
      '三只猫用 '+time+' 秒送出了'+w.level.name+'。\n'+(level===4?'再来一单，挑战更快出餐。':'下一关 · '+K.levels[level+1].name),
      [[level===4?'选择关卡':'下一关',level===4?selectLevel:()=>load(level+1)],['再看回放',replay],['再玩一次',()=>load(level)]]);
  }
  function endRound() {
    if(w.result==='saved') {
      const track=w.tapes[round];
      track.plate=w.chefs[round].placed;track.finish=w.t;
      tapes[round]=track;
      mode='saved';
    } else if(w.result==='won') {
      if(mode==='replay') {finish();return;}
      tapes[2]=w.tapes[2];mode='won';auto=1050;
    } else {
      mode='failed';
      const choices=[['重录本轮',()=>prepare(round)]];
      for(let i=0;i<round;i++) choices.push(['重录第 '+(i+1)+' 轮',()=>prepare(i)]);
      choices.push(['重新开局',()=>load(level)]);
      dialog('再来一次',w.result+'\n'+w.level.tip,choices);
    }
    refresh();
  }
  function primary() {
    if(mode==='ready') start();
    else if(mode==='saved') prepare(round===0 && !tapes[1]?1:2);
    else if(mode==='won') replay();
    else if(mode==='replay') {
      // Skip to the actual last tick so the result and time never depend on the skip point.
      while(!w.result) K.tick(w);
      endRound();
    }
  }
  $('go').onclick=primary;
  $('retry').onclick=()=>redo(round);
  $('ticket').onclick=selectLevel;
  $('pause').onclick=pause;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && !paused && (mode==='run'||mode==='replay')) pause();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !paused) pause();
    if(paused && e.key==='Tab') {
      const btns=$('options').children;
      const next=Array.prototype.indexOf.call(btns,document.activeElement)+(e.shiftKey?-1:1);
      btns[(next+btns.length)%btns.length].focus();e.preventDefault();
    }
  });
  K.names.forEach((name,i)=>{
    const b=document.createElement('button'), a=K.anchors[i];
    const wide=i===8?480:i>=6?204:264,high=i===8?196:i>=6?193:166;
    b.style.left=percent(a[0]-wide/2,1024);b.style.top=percent(a[1]-high/2,1126);
    b.style.width=percent(wide,1024);b.style.height=percent(high,1126);
    b.setAttribute('aria-label',name);b.onclick=()=>input(i);
    $('targets').appendChild(b);targets.push(b);
  });
  chefNames.forEach((name,i)=>{
    if(i) {
      const s=document.createElement('span');s.className='dots';s.textContent='•••';
      $('crew').appendChild(s);
    }
    const b=document.createElement('button');b.onclick=()=>redo(i);
    b.setAttribute('aria-label','重录第 '+(i+1)+' 轮 · '+name);
    $('crew').appendChild(b);portraits.push(b);
  });
  function refresh() {
    portraits.forEach((b,i)=>{
      b.disabled=(!tapes[i] && i!==round) || mode==='replay';
      b.className='cat c'+i+(mode!=='replay' && i===round?' current':tapes[i]?' saved':' locked');
    });
    targets.forEach(b=>{b.disabled=mode!=='ready' && mode!=='run';});
    $('round').textContent=mode==='replay'?'回放':'第 '+(round+1)+' 轮';
    $('retry').disabled=mode==='replay';
    $('go').disabled=mode==='run';
    $('go').textContent=({ready:'开始录制',run:'录制中 · 点工位',saved:round===0&&!tapes[1]?'进入第 2 轮':'进入第 3 轮',
      won:'查看回放',replay:'跳过回放',finished:'回放结束',failed:'录制结束'})[mode];
    dishIcon(round<2 ? w.level.dishes.reduce((a,b)=>a|b) : (w.level.dishes[w.sent] || w.level.dishes[0]));
    hud();
  }
  function hud() {
    const seconds=Math.ceil((K.LIMIT-w.t)/60);
    put($('timer').lastElementChild,'textContent','00:'+(seconds<10?'0':'')+seconds);
    $('timer').classList.toggle('low',seconds<=4 && mode==='run');
    let hint=[-1,''];
    if(mode==='ready' || mode==='run') hint=K.advice(w);
    if(mode==='saved') hint=[-1,K.cooked[w.level.roles[round]]+'已装盘，动作已录好'];
    if(mode==='replay') hint=[-1,'三只猫的配合回放'];
    if(mode==='won' || mode==='finished') hint=[-1,'出餐成功！'];
    if(hint[1]!==lastHint) {
      lastHint=hint[1];$('hint').textContent=lastHint;
      $('hint').style.fontSize=px(Math.min(43,Math.floor(735/Math.max(1,lastHint.length))));
    }
    const m=$('marker'),target=hint[0];
    show(m,target>=0);
    if(target>=0) {
      m.style.left=percent(K.anchors[target][0],1024);
      m.style.top=percent(K.anchors[target][1]-(target===8?56:target>=6?60:84),1126);
    }
    const bubble=$('bubble');
    show(bubble,(mode==='ready' && round>0) || (w.level.dishes.length>1 && mode==='run' && round===2));
    put(bubble,'textContent',round===1?'橘猫会重复第 1 轮的动作':w.level.dishes.length>1 && mode==='run'?
      '第 '+(w.sent+1)+' 趟 · '+(w.sent?(level===2?'煎蛋':'煎蛋吐司'):'拿铁'):w.level.tip);
  }

  function sprite(sheet,index,x,y,size,flip) {
    if(!sheet.naturalWidth) return;
    const side=sheet.naturalWidth/3;
    ctx.save();ctx.translate(x,y);ctx.scale(1,1/aspect);
    if(flip) ctx.scale(-1,1);
    ctx.drawImage(sheet,index%3*side,Math.floor(index/3)*side,side,side,-size/2,-size/2,size,size);
    ctx.restore();
  }
  function plate(mask,x,y,size) {
    if(!mask) return;
    sprite(food,pictures[mask],x-(mask===7?size*.14:0),y,size);
    if(mask===7) sprite(food,5,x+size*.25,y,size*.71);
  }
  function chef(c,now) {
    const active=c.id===round && mode!=='replay';
    const big=round===0 && mode==='ready';
    const size=(big?315:round===0?253:210)*Math.sqrt(aspect);
    const height=size/aspect;
    const bounce=c.walk && !w.result?Math.abs(Math.sin(w.t*.29))*14:0;
    const x=c.x, y=c.y-bounce;
    ctx.save();ctx.translate(x,c.y);ctx.scale(1,.29);
    const radius=size*.4,shade=ctx.createRadialGradient(0,0,2,0,0,radius);
    shade.addColorStop(0,'rgba(92,35,5,.49)');shade.addColorStop(1,'rgba(92,35,5,0)');
    ctx.fillStyle=shade;ctx.fillRect(-radius,-radius,2*radius,2*radius);
    ctx.restore();
    const face=w.result==='saved' && active?0:c.face;
    const side=Math.abs(face)===1;
    sprite(cats,c.id*3+Math.abs(face),x-(side?-face:1)*size*.04,y-height*.46,size,face===-1);
    if(!c.cook && (c.raw!==-1 || c.food)) {
      const dx=side?c.face*size*.34:size*.1;
      if(c.raw!==-1) sprite(food,c.raw,x+dx,y-height*.41,91);
      else plate(c.food,x+dx,y-height*(side?.4:.287),100);
    }
    if(active && !w.result) {
      ctx.save();
      ctx.translate(x,y-height*.98-24+Math.sin(now/210)*6);
      const g=ctx.createLinearGradient(0,-33,0,32);
      g.addColorStop(0,'#ffde2b');g.addColorStop(1,'#ff8800');
      ctx.fillStyle=g;ctx.strokeStyle='#ffffc4';ctx.lineWidth=6;ctx.lineJoin='round';
      ctx.shadowColor='#ff8f00';ctx.shadowBlur=9;
      ctx.beginPath();ctx.moveTo(-15,-32);ctx.lineTo(15,-32);ctx.lineTo(15,-4);
      ctx.lineTo(31,-4);ctx.lineTo(0,30);ctx.lineTo(-31,-4);ctx.lineTo(-15,-4);ctx.closePath();
      ctx.stroke();ctx.fill();ctx.restore();
    }
    if(c.cook) {
      const a=K.anchors[c.raw+3];
      const ratio=1-c.cook/K.durations[c.raw];
      if(!c.raw) sprite(food,3,a[0],a[1]-28,96);
      ctx.lineCap='round';ctx.lineWidth=24;ctx.strokeStyle='#693010';
      ctx.beginPath();ctx.moveTo(a[0]-77,a[1]+64);ctx.lineTo(a[0]+77,a[1]+64);ctx.stroke();
      ctx.lineWidth=14;ctx.strokeStyle='#91ed61';
      ctx.beginPath();ctx.moveTo(a[0]-77,a[1]+64);ctx.lineTo(a[0]-77+154*ratio,a[1]+64);ctx.stroke();
      for(let i=0;i<3;i++) {
        const f=((w.t+17*i)%50)/50;
        ctx.fillStyle='rgba(255,255,255,'+(.78*(1-f))+')';
        ctx.beginPath();ctx.arc(a[0]+(i-1)*24+8*Math.sin(f*5),a[1]-72-f*74,7+12*f,0,Math.PI*2);ctx.fill();
      }
    }
  }
  function paint(now) {
    ctx.clearRect(0,0,1024,1126);
    w.chefs.slice().sort((a,b)=>a.y-b.y).forEach(c=>chef(c,now));
    w.plates.forEach((mask,i)=>plate(mask,K.anchors[i+6][0],881,138));
    if(w.result==='won') plate(w.level.dishes[w.sent-1],512,294,132);
  }
  function frame(now) {
    const delta=Math.max(0,now-prev);prev=now;
    if(!paused && (mode==='run'||mode==='replay')) {
      elapsed+=delta;
      while(elapsed>=dt && !w.result) {
        elapsed-=dt;K.tick(w);
        w.events.forEach(e=>{
          effect(e.type);
          if(e.type==='serve' && !w.result) dishIcon(w.level.dishes[w.sent]);
        });
      }
      if(w.result) endRound();
      hud();paint(now);
    } else if(!paused && mode==='won') {
      auto-=delta;
      if(auto<=0) replay();
    } else if(!paused && mode==='ready' && now-lastPaint>40) {
      paint(now);lastPaint=now;
    }
    requestAnimationFrame(frame);
  }
  let lastPaint=0;
  cats.src='assets/cats.webp';food.src='assets/food.webp';
  load(0);
  requestAnimationFrame(frame);
})();
