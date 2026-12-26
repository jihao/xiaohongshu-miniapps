'use strict';
(function () {
  const el = id => document.getElementById(id);
  const draw = createScene(el('sky'));
  const mini = window.xhs && window.xhs.miniTool;
  let version = 0;
  async function layout() {
    if (!mini) return;
    try {
      const build = options => {
        const n = Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion);
        return Number.isSafeInteger(n) && n >= 1000000 ? Math.floor(n / 1000) : 0;
      };
      version = build(window.xhs.launchOptions);
      if (!version && mini.getLaunchOptions) version = build(await mini.getLaunchOptions());
      if (version < 9490 || !mini.getWindowInfo) return;
      const info = await mini.getWindowInfo();
      const b = info.menuButtons || {};
      const visible = r => r && r.width > 0 && r.height > 0;
      const buttons = visible(b.capsule) ? [b.capsule] : [b.back,b.me,b.share].filter(visible);
      const top = buttons.reduce((y, r) => Math.max(y, r.bottom), info.safeArea.top);
      document.body.style.setProperty('--content-top',top+'px');
    } catch (_) { /* CSS insets remain active when native geometry is unavailable. */ }
  }
  const loaded=layout().then(loadProgress);
  window.addEventListener('resize',layout);

  // Synthesised engine noise and short instrument chimes, unlocked by a gesture.
  let audio, master, engine, muted = false;
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || muted) return;
    if (!audio) {
      audio = new Audio();
      master = audio.createGain();
      master.connect(audio.destination);
      const buffer = audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
      const noise = audio.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = audio.createBiquadFilter();
      filter.frequency.value = 420;
      engine = audio.createGain();
      engine.gain.value = 0;
      noise.connect(filter);
      filter.connect(engine);
      engine.connect(master);
      noise.start();
    }
    if (audio.state === 'suspended') audio.resume().catch(()=>{});
  }
  let lastVolume=0;
  function rumble(value) {
    if (!engine || (value>0 && Math.abs(value-lastVolume)<.012)) return;
    if (value===0 && lastVolume===0) return;
    lastVolume=value;
    engine.gain.setTargetAtTime(value,audio.currentTime,.045);
  }
  function chime(notes) {
    if (!audio || muted) return;
    notes.forEach((freq,i)=>{
      const osc = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime + i*.115;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(.085,t);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.36);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t+.4);
    });
  }
  el('sound').onclick = () => {
    muted = !muted;
    el('sound').setAttribute('aria-label',muted?'开启音效':'关闭音效');
    el('waves').setAttribute('d',muted?'M16 9l6 6m0-6l-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');
    unlock();
    if (master) master.gain.value = muted ? 0 : 1;
    chime([680]);
  };

  let s, mode, previous, elapsed, clock=0, last=0, accumulated=0;
  const held = new Map();
  const stick = el('stick');
  let owner=null, anchorX=0, anchorY=0, radius=1;
  let input={steer:0, throttle:0};
  function fitStick() {
    const area=el('controls');
    const diameter=Math.min(area.clientHeight,area.clientWidth*.44);
    stick.style.setProperty('--stick-size',diameter+'px');
    radius=diameter*.32;
  }
  function moveStick(x,y) {
    const length=Math.max(1,Math.sqrt(x*x+y*y));
    el('knob').style.transform='translate('+(x*radius/length)+'px,'+(y*radius/length)+'px)';
    input=Flight.stick(x,y);

  }
  function keyboardStick() {
    if (owner!==null) return;
    const active = id => Array.from(held.values()).indexOf(id)!==-1;
    moveStick(Number(active('right'))-Number(active('left')),active('fire')?-1:0);
  }
  function releaseAll() {
    held.clear();
    owner=null;
    stick.classList.remove('engaged');
    moveStick(0,0);
    rumble(0);
  }
  function start() {
    if (mode !== 'ready' && mode !== 'flying') return false;
    unlock();
    if (mode==='ready') {
      mode='flying';
      last=performance.now();
      chime([530]);
    }
    return true;
  }
  function grab(id,point) {
    if (owner!==null || !start()) return;
    owner=id;
    stick.classList.add('engaged');
    // The first contact is neutral, even if a thumb misses the exact centre.
    anchorX=point.clientX;
    anchorY=point.clientY;
    moveStick(0,0);
  }
  function drag(id,point) {
    if (id===owner) moveStick((point.clientX-anchorX)/radius,(point.clientY-anchorY)/radius);
  }
  function drop(id) {
    if (id!==owner) return;
    owner=null;
    stick.classList.remove('engaged');
    keyboardStick();
  }
  if (window.PointerEvent) {
    stick.onpointerdown=e=>{
      if (e.button!==0 || owner!==null) return;
      e.preventDefault();
      stick.setPointerCapture(e.pointerId);
      grab(e.pointerId,e);
    };
    stick.onpointermove=e=>drag(e.pointerId,e);
    stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>drop(e.pointerId);
  } else {
    stick.ontouchstart=e=>{
      e.preventDefault();
      const touch=e.changedTouches[0];
      grab(touch.identifier,touch);
    };
    stick.ontouchmove=e=>Array.from(e.changedTouches).forEach(t=>drag(t.identifier,t));
    stick.ontouchend=stick.ontouchcancel=e=>Array.from(e.changedTouches).forEach(t=>drop(t.identifier));
    stick.onmousedown=e=>grab('mouse',e);
    window.onmousemove=e=>drag('mouse',e);
    window.onmouseup=()=>drop('mouse');
  }
  stick.oncontextmenu=e=>e.preventDefault();
  fitStick();
  window.addEventListener('resize',fitStick);
  if (window.ResizeObserver) new ResizeObserver(fitStick).observe(el('controls'));

  const profile=Scores.create(), done=profile.done, key='rocket-landing.v1';
  const honors=createHonors(profile,saveProgress);
  let saving=loaded,firstGrade=null,earned=null,returnMode,returnFocus;
  async function loadProgress() {
    honors.configure(mini,version);
    if (version<9460 || !mini.getStorage || !mini.setStorage) {
      honors.storage('当前环境仅保留本次游戏记录。');
      return;
    }
    try {
      const cached=await mini.getStorage({key});
      if(cached && cached.data) Scores.restore(profile,cached.data);
      if (mode==='paused') showChapter(chapter);
      honors.storage('');
    } catch (_) { /* No prior save on the first flight. */ }
  }
  function saveProgress() {
    saving=saving.then(async()=>{
      if(version<9460 || !mini.setStorage) return;
      try {
        await mini.setStorage({key,data:Scores.serialize(profile)});
        honors.storage('');
      } catch (_) { honors.storage('保存失败，本次成绩暂留在游戏内。'); }
    });
  }
  function openHall(preferred) {
    if(honors.visible || !['ready','flying','result','paused'].includes(mode)) return;
    returnMode=mode;
    returnFocus=document.activeElement;
    releaseAll();
    mode='paused';
    el('overlay').hidden=true;
    honors.open(preferred);
  }
  function closeHall() {
    if(!honors.visible) return;
    honors.close();
    if(returnMode==='result' || returnMode==='paused') {
      mode=returnMode;
      el('overlay').hidden=false;
      if(earned && !earned.earned.length) write('prize','★ '+Scores.active(profile)+'　查看排行榜 ›');
    } else {
      previous=returnMode;
      resume();
    }
    if(returnFocus && returnFocus.focus) returnFocus.focus();
  }
  el('trophy').onclick=()=>openHall();
  el('points').onclick=()=>openHall();
  el('closeHall').onclick=closeHall;

  const number=i=>String(i+1).padStart(2,'0');
  let chapter=0, perfect=true, clips=[],replayTime=0;
  function scenery(index,phase) {
    el('game').classList.toggle('journey',index>0);
    el('game').style.setProperty('--scene','url(sky'+(index+1+phase)+'.jpg)');
    if(index===19) write('goal',phase?'飞船 2/2 · 对准左臂':'助推器 1/2 · 对准右臂');
  }
  function reset(index,phase) {
    wake();
    s=Flight.create(index,phase);
    earned=null;
    if (!phase) { firstGrade=null; clips=[];perfect=true; }
    else s.boosterX=clips[0][clips[0].length-1].x;
    if(index===19) clips[s.phase]=[];
    scenery(index,s.phase);
    const tower=s.m.tower;
    write('method',tower?'箭身夹持':'底部着陆');
    if(index!==19) write('goal',index===0?'让底部支腿落在平台上':index===2?'绿带对准塔臂，自动夹紧':
      s.m.name+(tower?' · 绿带对准塔臂':' · 支腿落台'));
    write('distance',tower?'距夹持点':'距平台');
    write('limitLabel',tower?'夹持限速':'着陆限速');
    write('limit','≤ '+s.m.speed+' m/s');
    el('reserve').hidden=index!==13;
    releaseAll();
    elapsed=accumulated=0;
    mode='ready';
    el('overlay').hidden=true;
    write('stage',number(index)+' / 20');
    el('pause').disabled=false;
    hud();
  }

  function dialog(title,detail,label,action) {
    const paused=mode==='paused',final=s.phase && s.result==='safe';
    write('mission',number(s.index)+' / 20  ·  '+s.m.name+(paused?'　已过 '+done.size+' 关':''));
    write('title',title);
    write('detail',detail);
    write('primary',label);
    el('primary').onclick=action;
    write('retry',s.phase?'从第一枚重新挑战':'重新挑战本关');
    el('retry').hidden=!paused && s.result!=='safe' && !s.phase;
    el('points').hidden=paused || !earned;
    if(!paused && earned) {
      write('runScore',earned.points+' 分'+(earned.improved?' · 新纪录':'')+'　总分 '+Scores.total(profile));
      write('prize',earned.earned.length?'★ 获得「'+earned.earned.join('」「')+'」':'★ '+Scores.active(profile)+'　查看排行榜 ›');
    }
    el('picker').hidden=!paused;
    el('replay').hidden=!final;
    el('memory').hidden=!final;

    el('overlay').classList.toggle('picking',paused);
    el('overlay').hidden=false;
    el('pause').disabled=true;
    el('primary').focus();
    el('overlay').firstElementChild.scrollTop=0;
  }

  function resume() {
    if (mode!=='paused') return;
    wake();
    last=performance.now();
    mode=previous;
    el('pause').disabled=false;
    el('overlay').hidden=true;
  }

  function pause() {
    if (honors.visible) return closeHall();
    if (mode==='paused') return resume();
    if (mode!=='ready' && mode!=='flying') return;
    previous=mode;
    mode='paused';
    releaseAll();
    showChapter(Math.floor(s.index/5));
    dialog('暂停 · 选关',s.m.hint+'\n限速 '+s.m.speed+' m/s　横移 ≤ '+s.m.drift+' m/s　倾角 ≤ '+s.m.tilt+'°','继续飞行',resume);
  }
  el('stage').onclick=el('pause').onclick=pause;
  el('retry').onclick=()=>reset(s.index);
  function showChapter(i) {
    chapter=i;
    Array.from(el('chapters').children).forEach((b,j)=>b.classList.toggle('selected',i===j));
    Array.from(el('levels').children).forEach((b,j)=>{
      b.hidden=Math.floor(j/5)!==chapter;
      b.classList.toggle('current',s.index===j);
      b.classList.toggle('done',done.has(j));
    });
  }
  Flight.chapters.forEach((name,i)=>{
    const b=document.createElement('button');
    b.textContent=name;
    b.onclick=()=>showChapter(i);
    el('chapters').appendChild(b);
  });
  Flight.missions.forEach((m,i)=>{
    const b=document.createElement('button');
    b.textContent=m.name;
    b.dataset.n=number(i);
    b.dataset.method=i===19?'夹持 × 2':m.tower?'箭身夹持':'底部着陆';
    b.onclick=()=>reset(i);
    el('levels').appendChild(b);
  });

  function finish() {
    mode='settling';
    releaseAll();
    el('pause').disabled=true;
    const ok=s.result==='safe';
    if (ok && s.index===19 && !s.phase) firstGrade=Scores.grade(s);
    else if(ok) {
      earned=Scores.record(profile,s,firstGrade,perfect);
      saveProgress();
    }
    if (!ok) perfect=false;
    chime(ok?[523,659,784,1047]:[190,128,76]);
    if (!ok && engine) {
      rumble(1);
      engine.gain.setTargetAtTime(0,audio.currentTime+.14,.14);
      lastVolume=0;
    }
    if (version>=9500 && mini.vibrateShort) {
      mini.vibrateShort({type:ok?'light':'medium'}).catch(()=>{});
    }
  }

  // Record only the last 1.6 seconds of each approach. Replay the actual
  // trajectory with the same camera and the two different capture bands.
  function record() {
    const frames=clips[s.phase];
    if (!s.result && frames.length && s.time-frames[frames.length-1].time<1/32) return;
    frames.push(Object.assign({steer:input.steer},s));
    if(frames.length>52) frames.shift();
  }
  function replay() {
    wake();
    replayTime=0;
    mode='replay';
    el('overlay').hidden=true;
    el('game').classList.add('playing');
  }
  el('replay').onclick=replay;
  function playFrame(dt) {
    replayTime+=dt;
    if (replayTime>=5.4) {
      el('game').classList.remove('playing');
      scenery(19,1);
      hud();
      report();
      return;
    }
    const part=replayTime>=2.7?1:0, local=replayTime-part*2.7;
    const frames=clips[part];
    const frame=frames[Math.min(frames.length-1,Math.floor(local/1.8*frames.length))];
    if(local<=dt+.001) scenery(19,part);
    write('tip',part?'回放  2 / 2　左臂夹住飞船':'回放  1 / 2　右臂夹住助推器');
    draw(frame,'replay',clock,Math.max(0,local-1.8),frame.steer);
  }
  function report() {
    mode='result';
    const m=s.m, dx=Math.abs(s.x-m.target);
    const stats=(m.heave?'相对降速 ':'下降 ')+(s.v+s.up).toFixed(1)+' m/s  ·  偏差 '+dx.toFixed(1)+' m';
    if (s.result==='safe') {
      if(s.phase) {
        const all=done.size===20;
        dialog(perfect?'完美双收':'一塔双收成功',(all?'20 关全部完成':'已过 '+done.size+' / 20 关')+
          (perfect?' · 两枚均一次成功':' · 两次夹持完成'),
          all?'从第一关再飞':'继续 · '+Flight.missions.find((e,i)=>!done.has(i)).name,
          ()=>reset(all?0:Flight.missions.findIndex((e,i)=>!done.has(i))));
        return;
      }
      const medals=[];
      if(s.aurora) medals.push('极光穿环');
      if(dx<1) medals.push('正中靶心');
      if(s.fuel/(m.tank||1)>.5) medals.push('节油');
      dialog(m.tower?'塔架回收成功':'平稳着陆',stats+'\n剩余燃料 '+Math.round(s.fuel*100)+'%'+
        (medals.length?'\n★ '+medals.join('　★ '):''),'下一关 · '+Flight.missions[s.index+1].name,()=>reset(s.index+1));
    } else {
      const reason = {
        outside:['飞出回收区','提前让摇杆回中，给火箭留出回正时间'],
        miss:[m.tower?'错过塔臂':'偏离平台','对准绿色引导线，偏差控制在 '+m.margin+' m 内'],
        fast:['下降太快',s.fuel<=0?'燃料用尽了，等接近落点再点火':'提前上推摇杆，把速度降到 '+m.speed+' m/s 以内'],
        tilt:['箭身倾斜','提前让摇杆回中，让倾角回到 '+m.tilt+'° 以内'],
        drift:['横移过快','让相对横移速度降到 '+m.drift+' m/s 以内'],
        ice:['碰到冰岩',m.hint],crane:['碰到吊机',m.hint],closed:['船坞尚未开放',m.hint],
        rim:['撞到船坞边缘','等绿灯，对准开口中央再进入'],
        supply:['落在补给船上',m.hint],wrong:['错过指定塔',m.hint]
      }[s.result];
      let detail=s.h>0?'':stats+'\n';
      if(s.index===6 && s.result==='fast') detail+='火箭下降 '+s.v.toFixed(1)+' · 甲板'+(s.up>0?'上升 ':'下降 ')+Math.abs(s.up).toFixed(1)+' m/s\n';
      dialog(reason[0],detail+reason[1],s.phase?'重试第二枚':'再试一次',()=>reset(s.index,s.phase));
    }
  }

  function write(id,value) {
    if (el(id).textContent!==value) el(id).textContent=value;
  }
  function hud() {
    const ready=mode==='ready';
    const hint=ready ? (s.index===0?'拖动摇杆开始 · 上推减速，左右横移':s.m.hint) : Flight.cue(s);
    const running=mode==='flying' && !s.result && s.fuel>0;
    const percent=running ? Math.round(s.thrust*100) : 0;
    const idling=running && percent===0;
    const assisted=running && s.assist > 0;
    write('powerLabel',idling?'主引擎':assisted?'辅助推力':'推力');
    if (mode==='flying') rumble(.56*s.thrust);
    write('power',idling?'怠速':percent+'%');
    el('fill').style.transform='scaleX('+(running?flamePower(s,mode):0)+')';
    const speed=s.v+s.up;
    const safe=speed>=0 && speed<=s.m.speed;
    write('wind',Math.abs(s.wind)<.15?'无侧风':s.wind<0?'← 侧风':'侧风 →');
    if(s.index===13) el('reserve').firstElementChild.style.width=(100*s.fuel)+'%';
    write('height',s.h<10?s.h.toFixed(1):String(Math.round(s.h)));
    write('motion',s.m.heave?(speed<0?'相对上升':'相对降速'):speed<0?'上升速度':'下降速度');
    write('speed',Math.abs(speed).toFixed(1));
    write('fuel',String(Math.ceil(s.fuel*100-1e-8)));
    write('tip',s.result ? (s.result==='safe'?'回收成功':'回收失败') : hint);
    if(s.index===19 && s.result==='safe')
      write('tip',s.phase?'左右双臂已锁定':'右臂已锁定 · 下一枚对准左臂');
    el('tip').style.color=hint.includes('减速') && !ready?'#ffce79':'';
    el('speed').style.color=safe?'#74ffdf':s.h<30 && s.v>0?'#ff9a71':'';
    el('fuel').style.color=s.fuel<.2?'#ff9a71':'';

  }

  const keys={ArrowLeft:'left',KeyA:'left',Space:'fire',ArrowUp:'fire',KeyW:'fire',ArrowRight:'right',KeyD:'right'};
  window.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if(honors.visible) {
      if(!e.repeat && (e.code==='Escape' || e.code==='KeyP')) closeHall();
      return;
    }
    if (e.code==='Escape' || e.code==='KeyP') {
      if (!e.repeat) pause();
    } else if (keys[e.code]) {
      e.preventDefault();
      if (e.repeat) return;
      if (e.code==='Space' && mode==='result') el('primary').click();
      else if (e.code==='Space' && mode==='paused') resume();
      else if (start()) {held.set(e.code,keys[e.code]); keyboardStick();}
    }
  });
  window.addEventListener('keyup',e=>{if (held.delete(e.code)) keyboardStick();});
  function leave() {
    releaseAll();
    if (mode==='flying') pause();
  }
  window.addEventListener('blur',leave);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) leave();});

  let lastDrawnMode = '';
  function frame(now) {
    const delta=Math.max(0,Math.min(.1,(now-last)/1000));
    last=now;
    if (mode!=='paused' && mode!=='result') clock+=delta;
    if (mode==='flying') {
      accumulated+=delta;
      while (accumulated>=Flight.dt && !s.result) {
        Flight.step(s,input.steer,input.throttle);
        if(s.index===19) record();
        accumulated-=Flight.dt;
      }
      if (s.result) finish();
      hud();
    } else if (mode==='settling') {
      elapsed+=delta;
      if(s.index===19 && s.result==='safe') {
        if (!s.phase && elapsed>2.35) reset(19,1);
        else if (s.phase && elapsed>2.35) {
          const src=el('sky'), photo=el('photo');
          // Keep the full mast and both hulls in the photo on narrow screens.
          const height=src.height*.315, width=height*photo.width/photo.height;
          const ctx=photo.getContext('2d');
          ctx.clearRect(0,0,photo.width,photo.height);
          ctx.drawImage(src,(src.width-width)/2,src.height*.535-height/2,width,height,
                        0,0,photo.width,photo.height);
          report();
        }
      } else if (elapsed>1.18) report();
    }
    if (mode==='replay') {
      playFrame(delta);
      requestAnimationFrame(frame);
      return;
    }
    const still = mode==='paused' || mode==='result';
    if (!still || mode!==lastDrawnMode) {
      draw(s,mode,clock,elapsed,mode==='flying'?input.steer:0);
      lastDrawnMode=mode;
    }
    if (!still) requestAnimationFrame(frame);
    else last=0;
  }
  function wake() {
    if (!last) {
      last=performance.now();
      lastDrawnMode='';
      requestAnimationFrame(frame);
    }
  }
  window.addEventListener('resize',wake);
  window.addEventListener('load',wake);
  reset(0);
}());
