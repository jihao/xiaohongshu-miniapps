'use strict';
const $ = id => document.getElementById(id);
const bridge = window.xhs && window.xhs.miniTool;
let version = 0;
async function invoke(name, min, data) {
  if (!bridge || version < min || typeof bridge[name] !== 'function') return;
  try { return await bridge[name](data); } catch (err) { return null; }
}
async function fit() {
  const info = await invoke('getWindowInfo',9490);
  if (!info) return;
  const buttons = info.menuButtons || {};
  let top = (info.safeArea && info.safeArea.top) || 0;
  for (const rect of [buttons.capsule, buttons.back, buttons.me, buttons.share]) {
    if (rect && rect.width && rect.height) top = Math.max(top,rect.bottom || 0);
  }
  document.documentElement.style.setProperty('--top',top+'px');
  document.querySelector('header').classList.add('native');
}
async function initPlatform() {
  if (!bridge) return;
  let launch = window.xhs.launchOptions;
  if (!launch || !launch.miniToolEnv) launch = await invoke('getLaunchOptions',0);
  version = Math.floor(Number(launch && launch.miniToolEnv && launch.miniToolEnv.buildVersion)/1000) || 0;
  fit();
  if (running()) keep(true);
}
function keep(on) { invoke('setKeepScreenOn',9550,{keepScreenOn:on}); }

// Reuse one noise buffer. Short filtered bursts give the gun a crack and a low tail.
let audio, noise, sound = true;
function unlock() {
  if (!sound) return;
  try {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio = new Context();
      CombatSound.prepare(audio);
      noise = audio.createBuffer(1,audio.sampleRate*.6,audio.sampleRate);
      const values = noise.getChannelData(0);
      for (let i=0; i<values.length; i++) values[i] = Math.random()*2-1;
    }
    if (audio.state==='suspended') audio.resume().catch(()=>{});
  } catch (err) { audio=null; }
}
function note(freq,volume,length,delay,rumble) {
  if (!sound || !audio || audio.state==='closed') return;
  const t=audio.currentTime+delay, gain=audio.createGain();
  const source = rumble ? audio.createBufferSource() : audio.createOscillator();
  if (rumble) {
    source.buffer=noise;
    const filter=audio.createBiquadFilter();
    filter.frequency.value=freq;
    source.connect(filter);
    filter.connect(gain);
  } else {
    source.frequency.setValueAtTime(freq,t);
    source.frequency.exponentialRampToValueAtTime(freq*.62,t+length);
    source.connect(gain);
  }
  gain.gain.setValueAtTime(volume,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  gain.connect(audio.destination);
  source.start(t);
  source.stop(t+length);
}
function feedback(type,data) {
  effect(type,data,game);
  if (type==='shot') {
    CombatSound.shot(data,game.focus?.shot===data);

  } else if (type==='support') {
    CombatSound.support(data);
  } else if (type==='plane') {
    note(190,.21,.58,0,true);
    note(340,.15,.5,.24,true);
  } else if (type==='throw') {
    note(2400,.21,.1,0,true);
    note(560,.21,.4,.08,true);
  } else if (type==='blast') {
    // A destroyed tank emits a wreck event before the actual projectile impact.
    if (data.wreck && data.weapon===3) return;
    if (data.weapon!==3 && game.time-(game.lastBlast??-1)<.14) return;
    game.lastBlast=game.time;
    if (data.wreck && game.focus?.shot.target===data.wreck) { game.focus.explode=true; return; }
    CombatSound.blast(data.crew?'barrage':data.weapon);
    invoke('vibrateShort',9500,{type:'heavy'});
  } else if (type==='damage') {
    note(930,.7,.53,0,true);
    note(87,.3,.46,0,false);
    invoke('vibrateShort',9500,{type:'medium'});
  } else if (type==='load' || type==='loaded') {
    if (type==='load' && game.gun===3) return;
    note(5800,.23,.18,0,true);
    note(1200,.1,.1,.12,false);
    note(3800,.25,.12,.14,true);
  } else if (type==='down') {
    note(920,.08,.135,.02,false);
  }
}

let game = new Battle(feedback);
let loaded=false, paused=false, pointer=null, previous=0, elapsed=0, lastMode='';
function running() { return !paused && $('book').hidden && $('locker').hidden && (game.mode==='play' || game.mode==='rest'); }
function release() {
  pointer=null;
  game.firing=false;
}
function startOver(level=game.m.level) {
  release();
  keep(false);
  const continuing=game.mode==='win' && level===game.m.level+1;
  const from=stars.length===100 ? 100 : level-1;
  const carry=continuing ? game.drop : from ? (supplies[from-1]??Campaign.drop(from,2)) : null;
  const lastCrate=continuing?game.previousCrate:null;
  game=new Battle(feedback,level,stars.length,carry,false,legacyClears);
  if (lastCrate) game.previousCrate=lastCrate;
  const upgrade=Weapons.list.findIndex(w=>level===stars.length+1 && stars.length>0 &&
    milestones.some(([at,name])=>at===stars.length && name===w.name));
  if ((continuing || !lastMode) && upgrade>=0) preferred=upgrade;
  game.switchGun(preferred);
  paused=false;
  effects=[];
  lastShot=null;
  hurtAt=-10;
  lastMode='';
  $('cover').hidden=true;
  resize(game);
  draw(game,elapsed);
  ui();
}
function panel() {
  release();
  keep(false);
  $('cover').hidden=false;
  const won=game.mode==='win', level=game.m.level;
  const final=won && level===100;
  const unlocks=won && level>stars.length ? milestones.filter(p=>p[0]===level) : [];
  const result=Records.result(game);
  const rating=result ? recordResult(result) : 0;
  $('reportActions').hidden=!result;
  $('merit').hidden=!result;
  if (result) label('merit','本关战功　'+Records.score(result)+' 分');
  label('place',game.m.name+' · 第 '+level+' 关'+(won?'　'+'★'.repeat(rating)+'☆'.repeat(3-rating):''));
  label('title',paused ? '战斗暂停' : final ? '百关大捷' : won ? '阵地守住了' : '防线失守');
  const rate=game.shots ? Math.round(game.hits/game.shots*100) : 0;
  $('stats').textContent='最高 '+game.peak+' 连击　击退 '+game.kills+' 人　命中 '+rate+'%';
  $('prize').hidden=!won;
  if (won) reward($('prize'),Campaign.loot[game.drop],final?'返场 · ':'下关 · ');
  const boosts=game.supplies.map(id=>Campaign.loot[id].slice(0,2).join(' · ')).join('。');
  $('tip').textContent=paused ? boosts || '每波补满手榴弹，换弹时也能用。按住战场瞄准，松手投出。' :
    unlocks.length ? '永久解锁「'+unlocks.map(p=>p[1]).join('」和「')+'」'+(unlocks.length===1?' · '+unlocks[0][2]:'') : won ? '剩余耐久 '+game.hp+'。保留 50 点得两星，90 点得三星。' :
    '敌军冲进战壕会扣 20 点耐久。集中短点射，趁空隙换好弹链。';
  $('resume').textContent=paused ? '继续守卫' : final?'查看战役':won?'进入第 '+(level+1)+' 关':'再守一次';
  $('restart').hidden=!paused && !won;
  const next=won && nextGoal();
  $('nextGoal').hidden=!next;
  if (next) {
    label('goalName','第 '+next[0]+' 关 · '+next[1]);
    label('goalLeft','还差 '+(next[0]-stars.length)+' 关');
    const last=milestones.filter(([at])=>at<=stars.length).pop()?.[0]??0;
    $('goalMeter').style.width=100*(stars.length-last)/(next[0]-last)+'%';
  }
  const newGun=Weapons.list.find(w=>unlocks.some(p=>p[1]===w.name));
  if (newGun) $('resume').textContent='装备'+newGun.name+' · 进入第 '+(level+1)+' 关';
  if (paused && !game.armed) $('tip').textContent=Weapons.list[game.gun].info+
    (boosts?' '+boosts:'');
}
function pause() {
  if (!loaded || paused || !['ready','play','rest'].includes(game.mode)) return;
  paused=true;
  panel();
}
function resume() {
  if (!paused) {
    if (game.mode==='win' && game.m.level===100) return openBook();
    return startOver(game.m.level+Number(game.mode==='win'));
  }
  paused=false;
  $('cover').hidden=true;
  previous=0;
  if (running()) keep(true);
}
$('pause').onclick=pause;
$('resume').onclick=resume;
$('restart').onclick=()=>startOver();
$('air').onclick=()=>{
  if (!loaded || paused || !game.playable() || !game.planes || game.flight) return;
  unlock();
  if (game.mode==='ready') keep(true);
  game.airstrike();
};
$('reload').onclick=()=>{ if (running()) { unlock(); game.load(); } };
function selectGrenade() {
  if (!loaded || paused || !game.canArm()) return;
  unlock();
  release();
  game.focus=null;
  game.armed=!game.armed;
  ui();
}
$('grenade').onclick=selectGrenade;
$('sound').onclick=()=>{
  sound=!sound;
  $('sound').textContent=sound ? '音效开' : '音效关';
  if (sound) unlock();
  else CombatSound.stop();
};
function position(e) {
  const aim=game.aim;
  if (pointer && pointer.relative) {
    aim.x=clamp(pointer.ax+(e.clientX-pointer.x)*1.5/W,0,1);
    aim.y=clamp(pointer.ay+(e.clientY-pointer.y)*1.15/H,.29,.635);
  } else {
    aim.x=clamp(e.clientX/W,0,1);
    aim.y=clamp(e.clientY/H,.29,.635);
  }
}
field.addEventListener('pointerdown',e=>{
  if (!loaded || paused || pointer || e.button!==0 || !['ready','play'].includes(game.mode)) return;
  e.preventDefault();
  unlock();
  if (game.mode==='ready' && !game.armed) keep(true);
  game.focus=null;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,ax:game.aim.x,ay:game.aim.y,
    relative:e.pointerType!=='mouse' && e.clientY>H*.64};
  if (field.setPointerCapture) field.setPointerCapture(e.pointerId);
  position(e);
  game.press();
});
field.addEventListener('pointermove',e=>{
  if (!loaded || paused) return;
  if (pointer ? e.pointerId===pointer.id : e.pointerType==='mouse') {
    position(e);
    const shot=game.focus?.shot;
    if (shot && Math.hypot(W*(game.aim.x-shot.x),H*(game.aim.y-shot.y))>24*unit) game.focus=null;
  }
});
for (const ev of ['pointerup','pointercancel','lostpointercapture']) {
  field.addEventListener(ev,e=>{
    if (!pointer || e.pointerId!==pointer.id) return;
    if (ev==='pointerup' && game.armed) {
      position(e);
      if (game.mode==='ready') keep(true);
      game.toss();
    }
    release();
  });
}
field.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if (e.repeat || !loaded) return;
  if (!$('poster').hidden || !$('standings').hidden) {
    if (e.key==='Escape') ($('poster').hidden?$('closeRanks'):$('closePoster')).click();
    return;
  }
  if (!$('locker').hidden) {
    if (e.key==='Escape') closeLocker();
    return;
  }
  if (!$('book').hidden) {
    if (e.key==='Escape') exitBook();
    return;
  }
  if (!paused && game.mode==='rest') {
    if (!game.rest && /^[1-3]$/.test(e.key)) chooseSupply(game.options[+e.key-1]);
    return;
  }
  if (e.key==='Escape' || e.code==='KeyP') paused ? resume() : pause();
  if (e.code==='KeyR' && running()) game.load();
  if (e.code==='KeyG') selectGrenade();
  if (e.code==='KeyA') $('air').click();
  if (e.code==='KeyQ') openLocker();
  if (!paused && /^[1-6]$/.test(e.key) && game.playable() && game.available(+e.key-1)) {
    release();
    setWeapon(+e.key-1);
  }
});
function background() {
  if (running() && game.mode!=='rest') pause();
  release();
}
window.addEventListener('blur',background);
let animation=0;
function scheduleFrame(){
  if (!document.hidden && !animation)animation=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    background();
    cancelAnimationFrame(animation);
    animation=0;
  } else if(loaded) {
    previous=0;
    draw(game,elapsed);
    scheduleFrame();
  }
});
window.addEventListener('resize',()=>{ release(); resize(game); fit(); if (loaded) draw(game,elapsed); });

function label(id,str) {
  if ($(id).textContent!==str) $(id).textContent=str;
}
label('gameName',document.title);
function ui() {
  const opening=game.mode==='ready' && game.m.level===1 && !game.practice && !game.armed;
  if ($('opening').hidden===opening) $('opening').hidden=!opening;
  label('hp',String(game.hp));
  const meter=document.querySelector('#meter i');
  meter.style.width=game.hp+'%';
  meter.style.setProperty('--gold',game.hp<=30 ? '#ff5530' : '#ffb321');
  weaponUI();
  $('air').hidden=game.cleared<5 && !game.has(15);
  $('air').disabled=!game.planes || !game.playable() || !!game.flight;
  label('flights',String(game.planes));
  supplyUI();
  $('reload').disabled=!!game.reload || game.ammo===game.belt;
  $('count').style.color=game.ammo<=game.belt*.2 ? '#ffb321' : '';
  $('reload').classList.toggle('loading',!!game.reload);
  label('stock',String(game.grenades));
  label('throwLabel',game.armed ? '取消' : '手榴弹');
  $('grenade').disabled=!game.canArm();
  $('grenade').setAttribute('aria-pressed',String(game.armed));
  const msg=game.armed ? '按住瞄准 · 松手投弹' : game.mode==='ready' ? '按住拖动 · 左下换枪' : game.reload ? '换弹中  '+game.reload.toFixed(1)+' 秒' : '';
  label('hint',msg);
  $('hint').hidden=!msg;
  if (lastMode!==game.mode) {
    lastMode=game.mode;
    if (game.mode==='rest') release();
    if (game.mode==='win' || game.mode==='loss') {
      panel();
      const tune=game.mode==='win' ? [490,620,740,980] : [370,310,220];
      tune.forEach((pitch,i)=>note(pitch,.15,.45,i*.15,false));
    }
  }
}
function tick(now) {
  animation=0;
  let dt=previous ? Math.min(.1,(now-previous)/1000) : 0;
  previous=now;
  if (!paused && $('book').hidden && $('locker').hidden && (running() || game.mode==='ready')) {
    if (game.mode==='rest' && !game.rest) {scheduleFrame();return}
    dt=Impact.advance(game,dt);
    elapsed+=dt;
    while (dt>0) {
      const step=Math.min(1/120,dt);
      game.step(step);
      dt-=step;
    }
    draw(game,elapsed);
    ui();
  }
  scheduleFrame();
}
