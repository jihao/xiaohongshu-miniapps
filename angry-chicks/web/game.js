'use strict';
(function () {
  const el=id=>document.getElementById(id);
  const game=el('game'), sky=el('sky'), art=el('art'), shade=el('shade');
  const picks=Array.from(document.querySelectorAll('nav button'));
  const paint=painter(art,sky,el('wings'),el('props'),el('king'));
  const scenes=[['晴风牧场','farm'],['灯塔海湾','bay'],['晚霞枫谷','maple'],['极光雪堡','aurora']];
  const sceneImage=i=>'url('+scenes[Math.floor(i/5)][1]+'.webp)';
  const mini=window.xhs && window.xhs.miniTool;
  const skills=['冲刺','分身','爆破'];
  const hints=[
    '下拉瞄准，松手发射','击中红桶，连环引爆','借弹板绕过木箱','吃星星，穿透木箱',
    '冲刺破箱，引爆红桶','分身同时打两侧','借弹板拐弯','瞄准星星，加速穿透','找准时机，一发连击',
    '穿过星星，分身打两翼','左边连弹，右边穿透','借双弹板向两侧分身',
    '等木箱移开再出手','瞄准两边的红桶','借弹板越过横移木箱','冲刺穿过中间的木箱',
    '借右侧弹板引爆红桶','瞄准星星，分身打两列','从两侧穿过星星','躲开刺球，瞄准红宝石'
  ];
  const best=Flight.levels.map(()=>0);
  const recordKey='angry-chicks-stars-v2';
  let s=Flight.create(0), drag=null, finger=null, modal='', back='', selected=false;
  let version=0, nativeTop=0, nativeBottom=0, sound=true, audio;
  const music=el('music');
  let musicEnabled=true, started=false;
  function syncMusic() {
    if(!musicEnabled || !started || document.hidden || modal==='pause' || modal==='levels') {
      music.pause();
    } else if(music.paused) {
      const play=music.play();
      if(play) play.catch(()=>{}); // A new gesture retries if autoplay was blocked.
    }
  }
  function layout() {
    const safe=el('safe').getBoundingClientRect();
    const top=Math.max(nativeTop,safe.top), bottom=Math.max(nativeBottom,innerHeight-safe.bottom);
    const h=Math.max(1,innerHeight-top-bottom), w=Math.min(innerWidth,h*(innerWidth>h*.7 ? .515 : .59));
    game.style.top=top+'px';
    game.style.height=h+'px';
    game.style.width=w+'px';
    game.style.fontSize=w/400+'px';
    game.style.setProperty('--top',-top+'px');
    game.style.setProperty('--bottom',-bottom+'px');
    const dpr=Math.min(2.5,window.devicePixelRatio||1,Math.sqrt(2300000/(w*h)));
    sky.width=Math.round(w*dpr); sky.height=Math.round(h*dpr);
    paint.draw(s,drag,0);
  }
  async function insets() {
    if(version<9490 || typeof mini.getWindowInfo!=='function') return;
    try {
      const info=await mini.getWindowInfo();
      const area=info.safeArea, b=info.menuButtons||{};
      const shown=r=>r && r.height>0 && r.width>0;
      const rects=shown(b.capsule)?[b.capsule]:[b.back,b.me,b.share].filter(shown);
      nativeTop=rects.reduce((n,r)=>Math.max(n,r.bottom),area.top)||0;
      nativeBottom=Math.max(0,info.windowHeight-area.bottom)||0;
      layout();
    } catch (_) { /* Keep CSS safe-area insets. */ }
  }
  async function initPlatform() {
    if(!mini) return;
    const build=o=> {
      const n=Number(o && o.miniToolEnv && o.miniToolEnv.buildVersion);
      return Number.isSafeInteger(n) && n>=1000000 ? Math.floor(n/1000) : 0;
    };
    try {
      version=build(window.xhs.launchOptions);
      if(!version && typeof mini.getLaunchOptions==='function') version=build(await mini.getLaunchOptions());
      insets();
      if(version>=9460 && typeof mini.getStorage==='function') {
        const data=JSON.parse((await mini.getStorage({key:recordKey})).data);
        if(Array.isArray(data)) best.forEach((n,i)=>{
          if(Number.isInteger(data[i]) && data[i]<=3) best[i]=Math.max(n,data[i]);
        });
        if(modal==='levels') show('levels');
      }
    } catch (_) { /* Session-only progress. */ }
  }
  const loaded=initPlatform();
  async function save() {
    await loaded;
    try {
      if(version>=9460 && typeof mini.setStorage==='function')
        await mini.setStorage({key:recordKey,data:JSON.stringify(best)});
    } catch (_) {}
  }
  async function pulse() {
    try {
      if(version>=9500 && typeof mini.vibrateShort==='function') await mini.vibrateShort({type:'light'});
    } catch (_) {}
  }
  function unlock() {
    started=true;
    syncMusic();
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context || !sound) return;
    try {
      if(!audio) audio=new Context();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    } catch (_) {}
  }
  function note(start,end,duration,delay) {
    if(!audio || !sound) return;
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+(delay||0);
    osc.type='sine';
    osc.frequency.setValueAtTime(start,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.115,t+.012);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+duration);
  }
  function event(e) {
    paint.add(e);
    if(e.type==='launch') note(310,1020,.21);
    if(e.type==='hit') {note(1260,370,.13);note(660+e.combo*130,960+e.combo*130,.15,.07);if(e.combo===1) pulse();}
    if(e.type==='stars') {note(550,1100,.16);note(1100,1760,.18,.09);}
    if(e.type==='pads') note(180,890,.26);
    if(e.type==='boxes') note(240,80,.13);
    if(e.type==='skill') note(620,1490,.16);
    if(e.type==='blast') note(180,32,.35);
    if(e.type==='bounce') note(360,650,.08);
    if(e.type==='spike') note(280,96,.14);
    if(e.type==='hurt') {
      note(220,65,.23);pulse();
      if(e.critical) note(880,1320,.22,.05);
      if(e.hp===3) note(180,460,.4,.13);
    }
  }
  function icons() {
    paint.icon(document.querySelector('#level canvas'),5);
    paint.icon(document.querySelector('#goal canvas'),s.boss?'king':3);
    picks.forEach((b,i)=>paint.icon(b.firstElementChild,i));
  }
  function hud() {
    el('number').textContent='第 '+(s.index+1)+' 关';
    el('count').textContent=s.boss?'狐狸王':(s.total-s.targets.length)+'/'+s.total;
    el('health').hidden=!s.boss;
    if(s.boss) {
      el('health').firstElementChild.style.width=(s.boss.hp/6*100)+'%';
      el('health').lastElementChild.textContent=s.boss.hp+' / 6';
    }
    picks.forEach((b,i)=>{
      const spent=s.available.indexOf(i)<0;
      b.setAttribute('aria-pressed',String(i===s.kind && !spent));
      b.classList.toggle('spent',spent);
      b.disabled=spent || s.stage!=='ready' || !!drag;
    });
    const air=s.stage==='air';
    el('hint').hidden=!!drag || (air ? s.used || s.birds[0].y>=501 : s.stage!=='ready');
    el('hint').classList.toggle('air',air);
    const tips=[s.boss?'点宝石，冲刺穿过刺球':'点狐狸，转向冲刺','轻点屏幕，一分为三','轻点屏幕，立即爆破'];
    el('tip').textContent=air?tips[s.kind]:
      selected || s.available.length<3 ? skills[s.kind]+'鸡 · '+tips[s.kind]:
      hints[s.index];
  }
  function cancel() {
    drag=null;
    finger=null;
    hud();
  }
  function start(index) {
    s=Flight.create(index);selected=false;
    document.body.style.setProperty('--scene',sceneImage(index));
    icons();
    paint.clear();cancel();close();
    paint.draw(s,null,0);
  }
  function close() {
    modal='';back='';shade.hidden=true;
    last=performance.now();
    syncMusic();
  }
  function addButton(label,fn,primary) {
    const btn=document.createElement('button'), text=document.createElement('span');
    if(primary) btn.className='primary';
    text.textContent=label;
    btn.appendChild(text);
    btn.onclick=()=>{unlock();fn();};
    el('actions').appendChild(btn);
  }
  function levels() {
    best.forEach((n,i)=>{
      if(i%5===0) {
        const chapter=document.createElement('h2');
        chapter.textContent=scenes[i/5][0];
        chapter.style.backgroundImage='linear-gradient(#271c3330,#271c334d),'+sceneImage(i);
        el('choices').appendChild(chapter);
      }
      const btn=document.createElement('button');
      btn.dataset.level=i+1;
      const num=document.createElement('b'),stars=document.createElement('small');
      num.textContent=String(i+1);
      stars.textContent='★'.repeat(n)+'☆'.repeat(3-n);
      btn.setAttribute('aria-label','第 '+(i+1)+' 关，'+(Flight.levels[i].boss?'狐狸王，':'')+n+' 星');
      if(i===s.index) btn.className='primary';
      btn.appendChild(num);btn.appendChild(stars);
      btn.onclick=()=>{unlock();start(i);};
      el('choices').appendChild(btn);
    });
  }
  function goLevels() {back=modal;show('levels');}
  function goBack() {if(modal==='levels' && back) show(back);else if(modal==='pause'||modal==='levels') close();}
  function show(type) {
    cancel();
    modal=type;
    syncMusic();
    shade.hidden=false;
    const summary=el('summary'), title=el('title');
    el('actions').textContent='';el('choices').textContent='';
    summary.className='';
    const again=()=>start(s.index);
    if(type==='levels') {
      title.textContent='选择关卡';
      summary.textContent='已过 '+best.filter(Boolean).length+' / '+best.length+' 关　'+best.reduce((a,b)=>a+b,0)+' / '+best.length*3+' 星';
      levels();addButton('返回',goBack,true);
    } else if(type==='pause') {
      title.textContent='游戏暂停';
      summary.textContent='点头像换鸡，下拉瞄准，松手发射\n黄鸡点狐狸转向冲刺\n白鸡轻点分身，黑鸡轻点爆破\n吃星星能穿透，碰弹板会转向\n木箱会挡路，红桶能连环引爆';
      if(s.boss) summary.textContent='红色准星指向弱点，紫叉表示被拦截\n冲刺或吃星星能穿过刺球\n分身打多处，爆破能清除刺球\n半血时狐狸王会短暂开盾并加速\n抓准时机，击中红宝石！';
      addButton('继续游戏',close,true);
      addButton(musicEnabled?'音乐：开':'音乐：关',()=>{
        musicEnabled=!musicEnabled;show('pause');
      });
      addButton(sound?'音效：开':'音效：关',()=>{
        sound=!sound;unlock();note(510,730,.1);show('pause');
      });
      addButton('选择关卡',goLevels);
    } else if(type==='won'){
      const end=s.index===best.length-1;
      title.textContent=best.every(Boolean)?'20 关全部通关！':s.boss?'击败狐狸王！':'第 '+(s.index+1)+' 关成功！';
      summary.className='win';
      summary.textContent='★'.repeat(s.stars)+'☆'.repeat(3-s.stars);
      const combo=document.createElement('small');
      combo.textContent=(s.boss?'单发最高 '+s.bestCombo+' 点伤害':'最高 '+s.bestCombo+' 连击')+' · 用了 '+(3-s.available.length)+' 只鸡';
      summary.appendChild(combo);
      if(!end) addButton('下一关',()=>start(s.index+1),true);
      else addButton('查看全部关卡',goLevels,true);
      addButton('再玩一次',again);
      if(!end) addButton('选择关卡',goLevels);
    } else {
      title.textContent='差一点！';
      summary.textContent='还有 '+s.targets.length+' 只狐狸带着蛋逃走了\n试试在空中轻点，发动技能';
      if(s.boss) summary.textContent='狐狸王还剩 '+s.boss.hp+' 格血\n瞄准红宝石，冲刺穿过刺球';
      addButton('再来一次',again,true);
      addButton('选择关卡',goLevels);
    }
    shade.querySelector('button').focus();
  }
  function result() {
    if(s.stage==='won'){
      best[s.index]=Math.max(best[s.index],s.stars);
      save();[523,659,784,1047].forEach((hz,i)=>note(hz,hz,.25,i*.09));
    } else note(380,165,.34);
    show(s.stage);
  }
  let origin;
  function point(e) {
    const r=sky.getBoundingClientRect();
    return {x:(e.clientX-r.left)*400/r.width,y:(e.clientY-r.top)*777/r.height};
  }
  function down(e) {
    if(modal || finger!==null || e.button!==0) return;
    unlock();
    if(s.stage==='air') {Flight.skill(s,point(e)); hud();return;}
    if(s.stage!=='ready') return;
    origin=point(e);
    if(origin.y<330 || origin.y>687) return;
    sky.setPointerCapture(e.pointerId);
    finger=e.pointerId;
    drag=Flight.aim(0,0);
    hud();
  }
  function move(e) {
    if(finger!==e.pointerId) return;
    const p=point(e);
    drag=Flight.aim(p.x-origin.x,p.y-origin.y);
  }
  function up(e) {
    if(finger!==e.pointerId) return;
    move(e);
    if(drag.valid) {Flight.fire(s,drag); selected=false;}
    cancel();
  }
  sky.addEventListener('pointerdown',down);
  sky.addEventListener('pointermove',move);
  sky.addEventListener('pointerup',up);
  for(const type of ['lostpointercapture','pointercancel']){
    sky.addEventListener(type,e=>{if(finger===e.pointerId) cancel();});
  }
  picks.forEach((btn,i)=>{
    btn.onclick=()=>{
      if(modal || drag || s.stage!=='ready') return;
      unlock();s.kind=i;selected=true;hud();note(430+120*i,780+120*i,.1);
    };
  });
  el('reset').onclick=()=>start(s.index);
  el('pause').onclick=()=>show('pause');
  el('level').onclick=goLevels;
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape') {if(modal) goBack();else show('pause');}
    if(modal && e.key==='Tab'){
      const btns=Array.from(shade.querySelectorAll('button'));
      const n=btns.indexOf(document.activeElement);
      e.preventDefault();btns[(n+(e.shiftKey?-1:1)+btns.length)%btns.length].focus();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && !modal && (drag || s.stage!=='ready' || s.available.length<3)) show('pause');
    syncMusic();
  });
  window.addEventListener('resize',()=>{cancel();layout();insets();});
  let last=performance.now(),pending=0;
  function frame(now) {
    requestAnimationFrame(frame);
    if(modal || document.hidden) {last=now;return;}
    const delta=Math.min(.075,Math.max(0,(now-last)/1000));
    if(!drag && s.stage==='ready' && delta<.03) return;
    last=now;
    const stage=s.stage;
    pending+=delta;
    while(pending>=Flight.dt) {Flight.tick(s);pending-=Flight.dt;}
    if(s.events.length || stage!==s.stage) {
      s.events.splice(0).forEach(event);
      hud();
    } else if(s.stage==='air' && !s.used) {
      const hidden=s.birds[0].y>=501;
      if(el('hint').hidden!==hidden) el('hint').hidden=hidden;
    }
    paint.draw(s,drag,delta);
    if(s.stage==='won'||s.stage==='lost') result();
  }
  if(art.complete) icons(); else art.onload=icons;
  el('king').onload=icons;
  layout();hud();requestAnimationFrame(frame);
})();
