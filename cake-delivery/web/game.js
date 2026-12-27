'use strict';
(function () {
  const byId = id => document.getElementById(id);
  const game=byId('game'), canvas=byId('scene'), action=byId('action');
  const sound=byId('sound'), pause=byId('pause'), reset=byId('reset');
  const status=byId('status');
  const music=byId('music'), theme=byId('theme');
  const cheer=new Audio('./cheer.mp3');
  cheer.preload='auto';
  let musicEnabled=true;
  let paint, state=Drive.create(), mode='ready', audio, enabled=true;
  let last=0, pending=0, frame=0, reveal=1, steer=0, pedal=0, pointer=null;
  const keys = {};
  const orders=byId('orders'), next=byId('next'), saved=byId('saved');
  const records=Records(window.xhs,refreshScores);
  const social=Social(window.xhs && window.xhs.miniTool,records);
  const hub=byId('hub'), boost=byId('boost'), prize=byId('prize'), afterRank=byId('afterRank');
  let club, cardData, homeLevel=0;
  const rows=[],tabs=[];
  const card=byId('card'), postcard=byId('postcard'), saveCard=byId('saveCard');
  const album=byId('album');
  let chapter=0, browsing=false, cardPaint, cardSerial=0;
  const number=i=>('0'+(i+1)).slice(-2);
  function refreshScores() {
    const completed=records.best.filter(Boolean);
    const stars=completed.reduce((sum,r)=>sum+Drive.starsFor(r.score),0);
    byId('badge').textContent='旅程 '+completed.length+' / 20 ›';
    byId('honor').textContent=stars===100?'满星派送员':completed.length===20?'全程送达！':completed.length>=10?'王牌骑手':completed.length>=5?'熟练骑手':'见习派送员';
    byId('summary').textContent='已送达 '+completed.length+' / 20　★ '+stars+' / 100';
    byId('resumeOrder').textContent=stars===100?'回顾满星相册':completed.length===20?'挑战下一颗星':'继续未送订单';
    tabs.forEach((tab,i)=>{
      const group=records.best.slice(i*5,i*5+5).filter(Boolean);
      const points=group.reduce((sum,r)=>sum+Drive.starsFor(r.score),0);
      const stamp=byId('stamps').children[i];
      stamp.querySelector('small').textContent=group.length+' / 5 单　★ '+points+' / 25';
      stamp.querySelector('b').textContent=points===25?'满星':group.length===5?'送达':'第'+'一二三四'[i]+'章';
      stamp.classList.toggle('complete',group.length===5);
    });
    let total=0, count=0;
    rows.forEach((row,index)=>{
      const i=chapter*5+index;
      const best=records.best[i];
      const level=Drive.levels[i];
      const earned=best ? Drive.starsFor(best.score) : 0;
      total+=earned;
      if(best) count++;
      row.setAttribute('aria-current',String(i===state.level && !browsing));
      row.querySelector('strong').textContent=number(i)+'  '+level.name;
      row.querySelector('small').textContent=Drive.cakes[level.cake].name+' · '+(level.fork?'双路线':level.length+'m');
      row.querySelector('.earned').textContent='★'.repeat(earned);
      row.querySelector('.empty').textContent='★'.repeat(5-earned);
      const locked=!browsing && !records.unlocked(i);
      row.classList.toggle('sealed',locked);
      row.disabled=browsing ? !(best && best.photo) : locked;
      row.querySelector('.score').textContent=locked?'通过第 '+i+' 关解锁':
        best ? best.score+'分 · '+best.time.toFixed(1)+'s' : '待派送';
      if(browsing) row.querySelector('small').textContent=row.disabled ? (best?'旧成绩无照片':'送达后收录') : '查看纪念卡 ›';
      if(row.dataset.order!==String(i) || browsing || row.dataset.album==='true') {
        row.painter.thumbnail(i,browsing && records.photo(i));
        row.dataset.order=String(i);
        row.dataset.album=String(browsing);
      }
    });
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===chapter)));
    byId('title').textContent=browsing?'最佳相册':Drive.chapters[chapter];
    byId('total').textContent='已送达 '+count+' / 5　★ '+total+' / 25';
    album.textContent=browsing?'返回选关':'最佳相册';
    byId('storage').textContent='★ '+stars+' / 100　'+records.message();
    saved.textContent=state.daily && state.daily.day!==Drive.today().day?'今日赛程已更新':records.message();
    if(club) club.refresh();
  }
  function select(i) {
    if(!records.unlocked(i)) return;
    homeLevel=i;
    state=Drive.create(i,records.garage.car,null,records.garage.gold);
    chapter=state.chapter;
    change('ready');
  }
  const trip=byId('trip'), details=byId('tripDetails');
  function showStats(result) {
    const t=Drive.tripStats(state);
    const values=[t.brakes,t.drift.toFixed(1),t.bumps];
    trip.querySelectorAll('b').forEach((e,i)=>{e.textContent=values[i];});
    trip.setAttribute('aria-label','刹车'+t.brakes+'次，漂移'+values[1]+'秒，颠簸'+t.bumps+'次，查看驾驶报告');
    byId('tripTitle').textContent=result.title+' · '+result.score+' 分';
    byId('tripOrder').textContent=Drive.levels[state.level].name+' · '+Drive.cars[state.car].name+' · '+state.time.toFixed(1)+' 秒';
    byId('tripAdvice').textContent=result.advice;
    const grid=byId('tripGrid');
    grid.textContent='';
    for(const [name,value] of [
      ['刹车',t.brakes+' 次'],['其中急刹',t.hard+' 次'],
      ['漂移时长',values[1]+' 秒'],['最大侧倾',t.tilt.toFixed(1)+'°'],
      ['颠簸',t.bumps+' 次'],['其中碰撞',t.crashes+' 次'],
      ['最高时速',t.peak+' km/h'],['掉落装饰',result.fallen+' 个']
    ]) {
      const cell=document.createElement('div'), n=document.createElement('strong');
      cell.textContent=name;n.textContent=value;
      cell.appendChild(n);grid.appendChild(cell);
    }
  }
  trip.onclick=()=>{details.hidden=false;byId('closeTrip').focus();};
  byId('closeTrip').onclick=()=>{details.hidden=true;trip.focus();};
  function openCard(s,score) {
    if(!s) return;
    cardSerial++;
    postcard.hidden=false;
    cardData={s,score,invite:false};
    drawCard();
    cardControls();
  }
  function drawCard() {
    const {s,score,invite}=cardData;
    cardPaint.postcard(s,score,invite);
    const order=(s.daily?s.daily.date+' 每日挑战':'第 '+(s.level+1)+' 单')+' · '+Drive.levels[s.level].name;
    const caption=invite?'同一单，你能比我送得更稳吗？':score>=90?'蛋糕完好送达！':score<52?'出发是生日蛋糕，送到变成了水果沙拉。':'今天也把甜蜜送到了！';
    cardData.caption=order+'，'+Drive.cars[s.car].name+'，'+s.time.toFixed(1)+' 秒，'+score+' 分。'+caption;
    byId('invite').textContent=invite?'纪念卡':'挑战卡';
  }
  byId('invite').onclick=()=>{
    cardData.invite=!cardData.invite;
    cardSerial++;
    drawCard();
    cardControls();
  };
  function cardControls() {
    byId('shareImage').hidden=byId('shareGame').hidden=!social.sharing();
    byId('postNote').hidden=!social.canNote();
    byId('shareActions').hidden=!social.sharing() && !social.canNote();
    Array.from(byId('shareActions').children).forEach(button=>{button.disabled=false;});
    saveCard.hidden=!records.canSave();
    saveCard.disabled=false;
    byId('cardMessage').textContent=saveCard.hidden?'可截屏留作纪念':'保存或分享这张卡片';
    byId('closeCard').focus();
  }
  ['shareImage','shareGame','postNote'].forEach(id=>{
    const button=byId(id);
    button.onclick=async()=>{
      const serial=cardSerial;
      const group=Array.from(byId('shareActions').children);
      group.forEach(b=>{b.disabled=true;});
      let message='';
      try {
        if(id==='postNote') await social.note(byId('print'),cardData.caption);
        else await social.share(id==='shareGame'?null:byId('print'));
        message=id==='postNote'?'请在小红书确认发布状态':'分享面板已关闭';
      } catch(e) {
        const errors={15502:'请在小红书全屏打开后分享',15503:'分享次数已达上限，可截屏留念'};
        message=errors[e && e.errCode] || '已取消或暂不可用，可截屏留念';
      }
      if(serial===cardSerial){group.forEach(b=>{b.disabled=false;});byId('cardMessage').textContent=message;}
    };
  });
  function closeCard() {
    cardSerial++;
    postcard.hidden=true;
  }
  card.onclick=()=>openCard(state,Drive.result(state).score);
  byId('closeCard').onclick=closeCard;
  saveCard.addEventListener('click',async event=>{
    if(!event.isTrusted || postcard.hidden || saveCard.disabled || !records.canSave()) return;
    const serial=cardSerial;
    saveCard.disabled=true;
    let ok=false;
    try {
      const filePath=byId('print').toDataURL('image/jpeg',.88);
      const response=await window.xhs.miniTool.saveImageToPhotosAlbum({filePath});
      ok=!!response && response.errMsg==='saveImageToPhotosAlbum:ok';
    } catch (_) {}
    if(serial!==cardSerial) return;
    byId('cardMessage').textContent=ok?'已保存到相册':'未能保存，可截屏留念';
    saveCard.disabled=ok;
  });
  function buildMenu(images) {
    cardPaint=Painter(byId('print'),...images);
    Drive.chapters.forEach((name,i)=>{
      const tab=document.createElement('button');
      tab.textContent=name.slice(0,2);
      tab.setAttribute('aria-label',name);
      tab.onclick=()=>{chapter=i;refreshScores();};
      byId('tabs').appendChild(tab);
      tabs.push(tab);
      const stamp=document.createElement('button');
      stamp.innerHTML='<span><strong></strong><small></small></span><b></b>';
      stamp.querySelector('strong').textContent=name;
      stamp.onclick=()=>{byId('progress').hidden=true;chapter=i;browsing=false;refreshScores();};
      byId('stamps').appendChild(stamp);
    });
    for(let index=0;index<5;index++) {
      const row=document.createElement('button');
      row.className='order';
      row.innerHTML='<canvas width="150" height="150"></canvas><span class="description"><strong></strong><small></small></span>'+
        '<span class="rating"><span class="earned"></span><span class="empty"></span><small class="score"></small></span>';
      row.onclick=()=>{
        const i=chapter*5+index;
        if(browsing) openCard(records.photo(i),records.best[i].score);
        else select(i);
      };
      byId('list').appendChild(row);
      row.painter=Painter(row.querySelector('canvas'),...images);
      rows.push(row);
    }
    for(let i=0;i<2;i++){
      const row=document.createElement('button');
      row.innerHTML='<b></b><strong></strong><small></small>';
      row.querySelector('b').textContent=i?'↱':'↰';
      row.onclick=()=>{
        if(mode!=='fork') return;
        Drive.choosePath(state,i);
        change('playing');
      };
      byId('routes').appendChild(row);
    }
    refreshScores();
  }
  function forkMenu() {
    const level=Drive.levels[state.level];
    byId('destination').textContent=level.name;
    byId('cold').textContent='冰袋还剩 '+Math.ceil(state.ice-state.time)+' 秒';
    level.paths.forEach((path,i)=>{
      const row=byId('routes').children[i];
      row.querySelector('strong').textContent=path.name+' · '+(path.length-state.fork)+' 米';
      row.querySelector('small').textContent=path.tip || (i?'近路颠簸，留意三条减速带':'远路平坦，直道记得提速');
    });
  }
  orders.onclick=()=>{chapter=state.chapter; change('orders');};
  album.onclick=()=>{browsing=!browsing;refreshScores();};
  byId('back').onclick=()=>change('ready');
  next.onclick=()=>{
    if(state.daily) {select(homeLevel);return;}
    if(state.level<Drive.levels.length-1) select(state.level+1);
    else {
      select(state.level);
      change('orders');
    }
  };
  const guide=byId('guide'), progress=byId('progress');
  byId('help').onclick=()=>{guide.hidden=false;};
  byId('gotIt').onclick=()=>{guide.hidden=true;};
  byId('badge').onclick=()=>{progress.hidden=false;};
  byId('closeProgress').onclick=()=>{progress.hidden=true;};
  byId('resumeOrder').onclick=()=>{
    progress.hidden=true;
    let i=records.best.findIndex(b=>!b);
    if(i<0) i=records.best.findIndex(b=>b.score<90);
    if(i<0) {browsing=true;refreshScores();}
    else select(i);
  };
  function audioStart(){
    const Engine=window.AudioContext || window.webkitAudioContext;
    if (!Engine) return;
    try {
      if (!audio) audio=new Engine();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    } catch (_) { audio=null; }
  }
  function effect(freq,end,duration) {
    if (!audio || !enabled || audio.state!=='running') return;
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
    osc.frequency.setValueAtTime(freq,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.105,t);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain); gain.connect(audio.destination);
    osc.start(); osc.stop(t+duration);
  }
  function setMusic(on){
    musicEnabled=on;
    music.classList.toggle('muted',!on);
    music.setAttribute('aria-pressed',String(on));
    music.setAttribute('aria-label',on?'关闭配乐':'开启配乐');
  }
  function syncMusic(){
    if (mode!=='playing' || !musicEnabled || document.hidden) {
      theme.pause();
      return;
    }
    // Play directly in the start/resume gesture, independently of Web Audio.
    const playback=theme.play();
    if(playback && playback.catch) playback.catch(error=>{
      if(error.name!=='AbortError' && mode==='playing') setMusic(false);
    });
  }
  function resize(){
    const css=getComputedStyle(document.body);
    const h=window.innerHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
    const w=Math.min(window.innerWidth,h/1.89), height=Math.min(w*2.34,h);
    game.style.width=w+'px';
    game.style.height=height+'px';
    game.style.fontSize=w/20+'px';
    const scale=Math.min(window.devicePixelRatio||1,2.5,1080/w);
    canvas.width=Math.round(w*scale); canvas.height=Math.round(height*scale);
    paint.size(Math.round(911*height/w));
    draw();
  }
  function draw(){ paint.draw(state,mode,pedal,reveal,steer); }
  function clear(){
    pointer=null; steer=0; pedal=0;
    Object.keys(keys).forEach(k=>delete keys[k]);
  }
  function change(nextMode){
    clear();
    mode=nextMode;
    game.dataset.mode=mode;
    last=pending=0;
    reveal=['opening','arrived','receipt'].includes(mode)?0:1;
    action.hidden=!['ready','paused','arrived'].includes(mode);
    hub.hidden=mode!=='ready';
    boost.hidden=mode!=='playing' || state.car!==5;
    if(!boost.hidden) updateBoost();
    orders.hidden=mode!=='ready';
    byId('chapter').hidden=mode!=='orders';
    byId('fork').hidden=mode!=='fork';
    details.hidden=trip.hidden=next.hidden=saved.hidden=card.hidden=prize.hidden=afterRank.hidden=true;
    if(mode==='ready') {
      const level=Drive.levels[state.level];
      byId('selected').textContent=number(state.level)+'  '+level.name;
      byId('hint').textContent=level.tip;
    }
    if(mode==='orders') {browsing=false;refreshScores();}
    if(mode==='fork') forkMenu();
    if(mode==='receipt') {
      next.textContent=state.daily?'返回旅程':state.level===Drive.levels.length-1?'查看旅程':state.fork?'下一章 ›':'下一关 ›';
      refreshScores();
    }
    byId('help').hidden=mode!=='ready' && mode!=='paused';
    reset.hidden=mode!=='paused';
    byId('hint').hidden=mode!=='ready';
    pause.hidden=mode!=='playing';
    sound.hidden=music.hidden=['playing','orders','fork'].includes(mode);
    if(mode!=='receipt') cheer.pause();
    syncMusic();
    action.textContent=({ready:'开始派送',paused:'继续派送',arrived:'开盒验收',receipt:'再送一次'})[mode]||'';
    if(mode==='receipt') {
      const result=Drive.result(state);
      showStats(result);
      status.textContent=result.title+'，'+result.score+' 分。'+result.review;
    } else status.textContent=mode==='playing'?Drive.levelLabel(state):action.textContent;
    cancelAnimationFrame(frame);
    draw();
    if(mode==='playing'||mode==='receipt'||mode==='opening') frame=requestAnimationFrame(tick);
  }
  function tick(now){
    const dt=last ? Math.min(.1,(now-last)/1000):0;
    last=now;
    if(mode==='opening') {
      reveal=Math.min(1,reveal+dt*.8);
      if(reveal===1) {change('receipt');return;}
    } else if(mode==='receipt') {
      reveal=Math.min(1,reveal+dt*2.7);
      if(reveal===1) {
        trip.hidden=action.hidden=next.hidden=saved.hidden=card.hidden=afterRank.hidden=false;
        prize.hidden=!!state.daily;
        club.reveal();
      }
    } else if(mode==='playing'){
      pending+=dt;
      const hit=state.hit, notice=state.until;
      while(pending>=1/60) {
        Drive.step(state,steer,pedal);
        pending-=1/60;
      }
      if(state.car===5) updateBoost();
      if(state.waiting) {
        change('fork');
        return;
      }
      // Fade over the final stretch. The offline mix is already at background
      // level for devices where the media element has fixed output volume.
      const remaining=state.length-state.d;
      if(remaining<20 && musicEnabled) theme.volume=remaining/20;
      if (state.done) {
        effect(630,1140,.38);
        const first=!records.best[state.level];
        const perfect=records.best.every(b=>b && b.score>=90);
        const before=records.stars();
        records.record(state);
        club.earned(state,before);
        if(!perfect && records.best.every(b=>b && b.score>=90)) state.milestone='百星达成！';
        else if(first && records.best.every(Boolean)) state.milestone='全程送达！';
        else if(first && records.best.slice(state.chapter*5,state.chapter*5+5).every(Boolean)) state.milestone='本章送达！';
        change('arrived');
        return;
      }
      if(state.hit>hit) effect(165,43,.26);
      else if(state.until>notice) effect(620,990,.18);
    } else return;
    draw();
    if(mode==='playing'||reveal<1) frame=requestAnimationFrame(tick);
  }
  function updateBoost() {
    const text=state.boost?'冲刺 '+(state.boost/60).toFixed(1)+'s':'氮气 ×'+state.charges;
    if(boost.textContent!==text) boost.textContent=text;
    boost.disabled=!!state.boost || !state.charges;
  }
  boost.onclick=()=>{
    if(mode==='playing' && Drive.nitro(state)) {updateBoost();effect(230,920,.33);}
  };
  function start(daily=state.daily){
    if(!daily && !records.unlocked(homeLevel)) return;
    audioStart();
    effect(390,840,.22);
    if(mode!=='paused') {
      if(daily && daily.day!==Drive.today().day) daily=Drive.today();
      state=Drive.create(homeLevel,records.garage.car,daily,records.garage.gold);
      theme.currentTime=0;
      theme.volume=1;
    }
    change('playing');
  }
  function stop(){
    cheer.pause();
    if(mode==='playing') change('paused');
  }
  action.onclick=()=>{
    if (mode==='arrived') {
      effect(420,1130,.38);
      change('opening');
    } else if(mode!=='playing') start();
  };
  pause.onclick=stop;
  reset.onclick=()=>select(homeLevel);
  music.onclick=()=>setMusic(!musicEnabled);
  sound.onclick=()=>{
    enabled=!enabled;
    if(!enabled) cheer.pause();
    sound.classList.toggle('muted',!enabled);
    sound.setAttribute('aria-label',enabled?'关闭音效':'开启音效');
    if(enabled){audioStart(); effect(380,720,.17);}
  };
  function stickMove(e) {
    if (!pointer || pointer.id!==e.pointerId) return;
    const input=Drive.axes((e.clientX-pointer.x)*pointer.unit,(e.clientY-pointer.y)*pointer.unit);
    steer=input.steer;
    pedal=input.pedal;
  }
  canvas.addEventListener('pointerdown',e=>{
    if (mode!=='playing'||pointer) return;
    e.preventDefault();
    const rect=canvas.getBoundingClientRect(), unit=911/rect.width;
    const cx=rect.left+rect.width/2, cy=rect.top+paint.stickY()/unit;
    const onStick=Math.hypot(e.clientX-cx,e.clientY-cy)*unit<155;
    pointer={id:e.pointerId,x:onStick?cx:e.clientX,y:onStick?cy:e.clientY,unit};
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    stickMove(e);
  });
  canvas.addEventListener('pointermove',stickMove);
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>{
    window.addEventListener(name,e=>{if(pointer&&pointer.id===e.pointerId) clear();});
  });
  function keyboard(e){
    if(e.key==='Escape'&&e.type==='keydown'&&!e.repeat){
      if(!details.hidden) byId('closeTrip').click();
      else if(!postcard.hidden) closeCard();
      else if(club && club.visible()) club.close();
      else if(!progress.hidden) progress.hidden=true;
      else if(!guide.hidden) guide.hidden=true;
      else if(mode==='orders') change('ready');
      else if(mode==='paused') start();
      else stop();
      return;
    }
    if(mode==='playing' && e.key.toLowerCase()==='n' && e.type==='keydown' && !e.repeat) boost.onclick();
    if(mode!=='playing'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) return;
    e.preventDefault();
    keys[e.key]=e.type==='keydown';
    steer=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
    pedal=(keys.ArrowDown||keys[' ']?1:0)-(keys.ArrowUp?1:0);
  }
  window.addEventListener('keydown',keyboard);
  window.addEventListener('keyup',keyboard);
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  function image(src){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=reject;
      img.src=src;
    });
  }
  Promise.all(['./coast.jpg','./pieces.webp','./stickers.webp','./sweets.webp','./views.webp','./bases.webp','./cars-a.webp','./cars-b.webp','./scooter.webp'].map(image)).then(images=>{
    paint=Painter(canvas,...images);
    club=Club(images,records,social,{
      onChoose:()=>{if(mode==='ready') select(homeLevel);},
      race:d=>start(d),
      trial:()=>{select(homeLevel);start();},
      cheer:()=>{
        if(!enabled || document.hidden) return;
        effect(520,1220,.44);effect(660,1660,.53);
        cheer.currentTime=0;
        const play=cheer.play();
        if(play && play.catch) play.catch(()=>{});
      }
    });
    buildMenu(images);
    records.ready.then(()=>{
      if(mode==='ready') {
        const first=records.best.findIndex(b=>!b);
        select(first<0?homeLevel:first);
      }
    });
    window.addEventListener('resize',resize);
    resize();
    change('ready');
    action.disabled=false;
  }).catch(()=>{action.textContent='加载失败，请重开';});
})();
