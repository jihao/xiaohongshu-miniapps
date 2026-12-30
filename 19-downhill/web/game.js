'use strict';
(function () {
  const byId = id => document.getElementById(id);
  const trail=byId('trail'), island=byId('island');
  let three=null, flat=null, scene, course;
  let blocked=false, lostTimer=0;
  const scores=new Map();
  // Stable route ids keep personal bests separate from menu order.
  const levels=[
    {id:3,solo:5,grade:'入门',task:'踩中 6 块加速带',goal:r=>r.pads>=6},
    {id:4,solo:6,grade:'简单',tip:'入弯斜向后拉，向弯心漂移',task:'完成 2 次漂移',goal:r=>r.drifts>=2},
    {id:7,solo:8,grade:'简单',tip:'起跳后上滑，完成前空翻',task:'完成 1 次特技',goal:r=>r.landed.length>0},
    {id:1,solo:4,grade:'进阶',task:'一次飞跃 50 米',goal:r=>r.distance>=50},
    {id:8,solo:9,grade:'进阶',tip:'试试不同方向，收集三种招式',task:'完成 3 种特技',goal:r=>r.landed.length>=3},
    {id:9,solo:10,grade:'进阶',tip:'绕过积水，瞄准橙色加速带',task:'踩中 9 块加速带',goal:r=>r.pads>=9},
    {id:5,solo:7,grade:'困难',tip:'绕开深色泥浆，少沾泥',task:'沾泥不超过 85 米',goal:r=>r.mudDistance<=85},
    {id:10,solo:11,grade:'困难',tip:'弯前收速，出弯加速',task:'48 秒内完赛',goal:r=>r.t<=48},
    {id:6,solo:0,grade:'高手',tip:'提前刹车，起跳后连滑两招',task:'单跳完成 2 招',goal:r=>r.bestChain>=2},
    {id:11,solo:12,grade:'大师',tip:'蓝冰路段提前减速，十跳攒分',task:'特技达到 1800 分',goal:r=>r.points>=1800},
    {id:0,name:'云巅巡回',grade:'终章',tip:'五段连骑，单次飞跃滑两招算一次连击',task:'完成 3 次连击',goal:r=>r.combos>=3},
    {id:2,name:'兼容模式',task:'960 m · 左右拖动转向'}
  ];
  const medals=levels.filter(l=>l.goal).map(()=>0);
  const starsKey='downhill-stars-v3';
  const number=i=>String(i+1).padStart(2,'0');
  const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
  function levelIndex(){return levels.findIndex(l=>l.id===route);}
  const level=()=>levels[levelIndex()];
  const levelName=l=>l.name || Island.stages[l.solo];
  const total=()=>medals.reduce((a,b)=>a+b,0);
  const owned=id=>total()>=Fleet.list[id].stars;
  // Old free-select saves can have gaps. Honour every finish and its direct successor.
  const openLevel=i=>i===0 || i>=medals.length || medals[i]>0 || medals[i-1]>0;
  const frontier=()=>medals.findIndex(n=>!n);
  let lastOwned=0,interacted=false,loaded=false,pendingSave=false;
  function saveMedals(){
    // Merge late SDK reads before replacing an existing save with a new run.
    if(!loaded){pendingSave=true;return;}
    pendingSave=false;
    call('setStorage',9460,{key:starsKey,data:medals.join('')});
  }
  function refreshMap(){
    const score=total(),next=Fleet.list.find(r=>r.stars>score);
    byId('totalStars').textContent='★ '+score+' / '+medals.length*3;
    byId('nextPrize').textContent=next?'再得 '+(next.stars-score)+' 星解锁'+next.name:'全部载具已解锁';
    byId('mapProgress').textContent=medals.filter(Boolean).length+' / '+medals.length+' 关';
    byId('mapTip').textContent='完赛、零摔车、达成目标各得一星';
    levels.forEach((l,i)=>{
      if(!l.goal)return;
      const b=byId('course'+l.id),open=openLevel(i);
      b.setAttribute('aria-pressed',String(l.id===route));
      b.setAttribute('aria-disabled',String(!open));
      b.setAttribute('data-state',!open?'locked':medals[i]?'won':'open');
      b.setAttribute('aria-label',number(i)+' '+levelName(l)+' · '+l.grade+' · '+l.task+
        (open?' · '+medals[i]+' 星':' · 通过第 '+i+' 关解锁'));
      byId('stars'+i).textContent=stars(medals[i]);
    });
  }
  function updateGarage(){
    const locked=course===Island && !owned(vehicle);
    byId('garage').className=locked?'locked':'';
    byId('trait').textContent=locked?'★ '+total()+' / '+Fleet.list[vehicle].stars+'  ·  再得 '+
      (Fleet.list[vehicle].stars-total())+' 星解锁':Fleet.list[vehicle].tip;
    byId('action').textContent=locked?'换回'+Fleet.list[lastOwned].name:'开始速降';
    byId('go').className=locked?'swap':'';
  }
  const mapScroll=byId('mapScroll');
  function mapEdges(){
    byId('mapUp').disabled=mapScroll.scrollTop<=1;
    byId('mapDown').disabled=mapScroll.scrollTop+mapScroll.clientHeight>=mapScroll.scrollHeight-1;
  }
  mapScroll.addEventListener('scroll',mapEdges);
  function pageMap(direction){
    mapScroll.scrollTop+=direction*mapScroll.clientHeight*.76;
    mapEdges();
  }
  byId('mapUp').addEventListener('click',()=>pageMap(-1));
  byId('mapDown').addEventListener('click',()=>pageMap(1));
  function focusMap(){
    const i=level().goal?levelIndex():Math.max(0,frontier());
    const target=byId('course'+levels[i].id);
    mapScroll.scrollTop=Math.max(0,target.offsetTop+target.offsetHeight*.5-mapScroll.clientHeight*.4);
    mapEdges();
  }
  async function loadMedals(){
    // Stars are portable between route lengths. Old 240 m times are not.
    for(const [key,size] of [[starsKey,11],['downhill-stars-v2',10],['downhill-stars-v1',5]]){
      const record=await call('getStorage',9460,{key});
      if(!record || String(record.data).length!==size || !/^[0-3]+$/.test(record.data))continue;
      Array.from(String(record.data)).forEach((v,j)=>{
        const i=size===5?levels.findIndex(l=>l.id===[3,4,1,5,6][j]):j;
        medals[i]=Math.max(medals[i],Number(v));
      });
      break;
    }
    loaded=true;
    if(pendingSave)saveMedals();
    const i=frontier();
    if(!interacted && mode==='ready' && three && !blocked && i>0)select(levels[i].id);
    else {
      refreshMap();
      if(mode==='ready')updateGarage();
    }
  }
  function resultMedal(){
    const i=levelIndex(),l=levels[i],bonus=l.goal(race);
    const count=1+Number(!race.crashes)+Number(bonus);
    const before=total(),unlocksNext=i+1<medals.length && !openLevel(i+1);
    if(count>medals[i]) {
      medals[i]=count;
      saveMedals();
      refreshMap();
    }
    // Results can reopen after the crash replay or the poster.
    if(!race.reward){
      race.stagePoints=DownhillRank.points(count,race.t,race.points);
      creditFinish(i,race.stagePoints);
      const gift=Fleet.list.find(r=>r.stars>before && r.stars<=total());
      const next=Fleet.list.find(r=>r.stars>total());
      const progress=total()===medals.length*3?'满星通关！':frontier()<0?'十一关已通关':unlocksNext?'已解锁 '+levelName(levels[i+1]):'累计 '+total()+' 星';
      race.reward=progress+(gift?' · 新载具 '+gift.name:next?' · 还差 '+(next.stars-total())+' 星得'+next.name:' · 载具已集齐');
    }
    byId('reward').textContent=race.reward;
    byId('medal').textContent=stars(count)+'  '+(bonus?'已完成':'挑战')+' · '+l.task;
  }
  const keys=['tour','bay','2d','road','lot','mud','snow','sakura','canyon','port','neon','aurora'].map(n=>(n==='tour'?'downhill-surface-v1-':'downhill-km-v1-')+n);
  keys[2]='bear-downhill-bay-v3';
  let route=0,selection=0,previewRace=null,returnMode='ready',previewStart=0;
  let vehicle=0,tape=null,replayStart=0;
  const key=()=>keys[route]+(vehicle && route!==2?'-v'+vehicle:'');
  const label=id=>Tricks.label(id,vehicle);
  async function loadBest(id) {
    const record=await call('getStorage',9460,{key:id});
    if(record && Number(record.data)>0)scores.set(id,Math.min(scores.get(id)||Infinity,Number(record.data)));
  }
  const isTour=()=>route===0;
  function newRace() {
    if(course!==Island)return Downhill.create();
    const r=Island.create(isTour(),vehicle,level().solo);
    r.routeName=levelName(level());
    r.choice=selection;
    return r;
  }
  let frameCount=0,frameSum=0,calls=0,triangles=0;
  const sdk = window.xhs && window.xhs.miniTool;
  let version = 0, race, mode = 'ready';
  let driver=null,swipe=null,steer=0,aim=null;
  const airRate=.72, tick=1/120;
  let frame = 0, last = 0, elapsed = 0;
  const sound=makeRideSound(byId,byId('sound'));
  const rate=()=>race.flight?airRate:1;
  byId('sound').addEventListener('click',()=>sound.toggle(mode==='ride',race,rate()));
  function format(seconds) {
    const ticks=Math.round(seconds*100);
    return Math.floor(ticks/6000)+':'+(ticks%6000/100).toFixed(2).padStart(5,'0');
  }

  async function call(name, minimum, args) {
    if (!sdk || version < minimum || typeof sdk[name] !== 'function') return null;
    try { return await sdk[name](args || {}); } catch (e) { return null; }
  }
  async function layout() {
    const info = await call('getWindowInfo', 9490);
    if (!info) return;
    const buttons = info.menuButtons || {};
    const boxes = buttons.capsule ? [buttons.capsule] : [buttons.me,buttons.share,buttons.back];
    let top = info.safeArea && info.safeArea.top || 0;
    boxes.forEach(b => { if (b && b.bottom > top) top = b.bottom; });
    document.body.style.setProperty('--nav', Math.max(top+12,(info.safeArea && info.safeArea.top || 0)+54)+'px');
    if (info.safeArea && info.windowHeight) {
      document.body.style.setProperty('--bottom', Math.max(18,info.windowHeight-info.safeArea.bottom+12)+'px');
    }
  }
  async function init() {
    let options = window.xhs && window.xhs.launchOptions;
    if (!options || !options.miniToolEnv) options = await call('getLaunchOptions',0);
    if (options && options.miniToolEnv) version = Math.floor(Number(options.miniToolEnv.buildVersion)/1000) || 0;
    layout();
    loadBest(key());
    const [,record]=await Promise.all([loadMedals(),call('getStorage',9460,{key:DownhillRank.key})]);
    stageBests=DownhillRank.restore(record && record.data,medals);
    leaderboard=DownhillRank.online(sdk,version);
    rankLabels();
  }
  let leaderboard,stageBests,rankReturn='ready',rankRequest=0;
  const totalScore=()=>stageBests.reduce((sum,n)=>sum+n,0);
  const digits=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  function rankLabels(){
    const online=leaderboard && leaderboard.enabled;
    byId('rankLabel').textContent=online?'总榜':'总分';
    byId('tip').setAttribute('data-auto',online && course===Island?'yes':'no');
    if(mode==='done' && race.stagePoints){
      byId('rankFinish').textContent='本局 '+digits(race.stagePoints)+'  ·  总分 '+
        (stageBests?digits(totalScore()):'…')+'   '+(online?'总榜':'明细')+' ›';
    }
  }
  async function creditFinish(i,points){
    // The first run can finish before the host has returned an older save.
    await rankReady;
    if(points>stageBests[i]){
      stageBests[i]=points;
      call('setStorage',9460,{key:DownhillRank.key,data:JSON.stringify(stageBests)});
    }
    rankLabels();
    await leaderboard.submit(totalScore());
    rankLabels();
  }
  function rankRow(position,name,score,mine){
    const row=document.createElement('div');
    row.className='rankRow'+(mine?' mine':'');
    for(const [tag,value] of [['b',position],['span',name],['strong',score]]){
      const cell=document.createElement(tag);
      cell.textContent=value;
      row.appendChild(cell);
    }
    byId('rankRows').appendChild(row);
  }
  function personalTotal(){
    byId('rankRows').className='';
    byId('rankTitle').textContent='我的总分';
    byId('rankCaption').textContent='已完成';
    byId('rankMine').textContent=stageBests.filter(Boolean).length+' / '+medals.length;
    byId('rankKind').textContent='赛道';
    byId('rankValue').textContent='最高单局分';
    byId('rankNote').textContent='仅展示本机成绩';
    stageBests.forEach((score,i)=>rankRow(number(i),levelName(levels[i]),score?digits(score):'—',levelIndex()===i));
  }
  async function standings(){
    const id=++rankRequest;
    const current=()=>mode==='ranks' && rankRequest===id;
    const rows=byId('rankRows'),note=byId('rankNote'),mine=byId('rankMine');
    rows.textContent='';
    rows.className='public';
    rows.scrollTop=0;
    byId('rankRetry').hidden=true;
    byId('rankTitle').textContent='速降总榜';
    byId('rankTotal').textContent=mine.textContent='—';
    byId('rankCaption').textContent='我的排名';
    byId('rankKind').textContent='名次　车手';
    byId('rankValue').textContent='历史总分';
    note.textContent='正在加载成绩…';
    await rankReady;
    if(!current())return;
    byId('rankTotal').textContent=digits(totalScore());
    if(!leaderboard.enabled){personalTotal();return;}
    try{
      const data=await leaderboard.list();
      if(!current())return;
      if(!data){rankLabels();personalTotal();return;}
      const {rows:list,me}=data;
      const exact=me.status==='EXACT';
      mine.textContent=exact?'第 '+me.rank+' 名':me.status==='OVER_LIMIT'?'500+':'未上榜';
      for(const item of list){
        const self=exact && item.rank===me.rank;
        rankRow(item.rank,(item.nickname || '匿名车手')+(self?' · 我':''),digits(item.score),self);
      }
      const synced=exact && me.score>=totalScore();
      note.textContent=leaderboard.uncertain && !synced?'提交结果待确认，已保留本机总分':
        !list.length?'还没有人上榜，率先完赛吧！':
        synced?'我的历史总分 '+digits(me.score)+' · 展示前 100 名':'完赛自动提交总分 · 展示前 100 名';
    }catch(e){
      if(!current())return;
      if(!leaderboard.enabled){rankLabels();personalTotal();return;}
      note.textContent='暂时无法加载总榜，本机总分已保留';
      byId('rankRetry').hidden=false;
    }
  }
  function openRanks(){
    if(blocked || course!==Island || !byId('atlas').hidden || (mode!=='ready' && mode!=='done'))return;
    interacted=true;
    rankReturn=mode;
    show('ranks');
    standings();
  }
  function closeRanks(){
    if(mode==='ranks')show(rankReturn);
  }
  byId('rankOpen').addEventListener('click',openRanks);
  byId('rankFinish').addEventListener('click',openRanks);
  byId('rankClose').addEventListener('click',closeRanks);
  byId('rankRetry').addEventListener('click',standings);
  function select(id) {
    const i=levels.findIndex(l=>l.id===id);
    if(i<0 || !openLevel(i))return;
    route=three && !blocked?id:2;
    if(owned(vehicle))lastOwned=vehicle;
    const use3D=route!==2;
    tape=null;
    const rig=Fleet.list[vehicle];
    byId('rideName').textContent=rig.name;
    byId('dots').textContent=Fleet.list.map((_,index)=>index===vehicle?'●':'○').join('');
    moveCaption(byId('choices').children[8],Tricks.list[8],rig.move);
    loadBest(key());
    course=use3D?Island:Downhill;
    island.hidden=!use3D;
    trail.hidden=use3D;
    if(!use3D && !flat) flat=makeScene(trail);
    scene=use3D?three:flat;
    scene.resize();
    race=newRace();
    race.showcase=use3D;
    byId('atlas').hidden=true;
    refreshMap();
    const l=level();
    byId('route').textContent=l.goal?number(levelIndex())+'  '+levelName(l)+' · '+(isTour()?'1.2 km':Island.distance+' m'):'2D 兼容模式 · 960 m';
    byId('switch').hidden=!three;
    byId('tip').textContent=three?l.task:'3D 暂不可用 · 左右拖动转向';
    show('ready');
  }
  function contextStatus(state) {
    if(state==='lost') {
      blocked=true;
      if(course===Island) {
        show('pause');
        byId('heading').textContent='画面恢复中…';
        byId('reset').hidden=byId('go').hidden=true;
      }
      lostTimer=setTimeout(()=>contextStatus('failed'),4500);
      return;
    }
    clearTimeout(lostTimer);
    blocked=false;
    if(state==='restored' && three) {
      if(course===Island) { scene.resize(); show('pause'); }
    } else {
      three=null;
      if(course===Island) select(2);
      else byId('switch').hidden=true;
    }
  }
  function closeMap(){
    byId('atlas').hidden=true;
    request();
  }
  function openMap(){
    if(three && mode==='ready') {
      interacted=true;
      refreshMap();
      byId('atlas').hidden=false;
      focusMap();
    }
  }
  byId('switch').addEventListener('click',openMap);
  byId('closeAtlas').addEventListener('click',closeMap);
  levels.forEach((l,i)=>{
    if(!l.goal)return;
    const b=byId('course'+l.id);
    const title=document.createElement('strong'),desc=document.createElement('small');
    title.textContent=levelName(l);
    desc.textContent=l.task;
    const badge=document.createElement('i');
    badge.textContent=number(i);
    b.appendChild(badge);
    const pin=document.createElement('span');
    pin.className='pin';
    b.appendChild(pin);
    b.style.top=(16+120*i)*100/1352+'%';
    b.appendChild(title);
    b.appendChild(desc);
    b.addEventListener('click',()=>{
      if(mode!=='ready' || byId('atlas').hidden)return;
      if(!openLevel(i)){
        byId('mapTip').textContent='先通过第 '+i+' 关「'+levelName(levels[i-1])+'」解锁';
        return;
      }
      if(!owned(vehicle))vehicle=lastOwned;
      select(l.id);
    });
  });
  function cycle(delta) {
    if(mode!=='ready' || !byId('atlas').hidden)return;
    interacted=true;
    vehicle=(vehicle+delta+Fleet.list.length)%Fleet.list.length;
    select(route);
  }
  byId('prevRide').addEventListener('click',()=>cycle(-1));
  byId('nextRide').addEventListener('click',()=>cycle(1));
  const symbols={
    vertical:'M24 5V43M13 16L24 5L35 16M13 32L24 43L35 32',
    straight:'M24 40V8M9 23L24 8L39 23',
    long:'M24 42V10M12 18L24 6L36 18M12 31L24 19L36 31',
    bend:'M13 40V28Q13 16 25 16H40M30 6L40 16L30 26',
    boost:'M9 25L24 11L39 25M9 38L24 24L39 38',
    jump:'M5 37H42M7 36L25 23M26 16Q35 7 42 14M41 7L42 14L35 16',
    bridge:'M5 29H43M7 38V10M41 38V10M8 13Q24 33 40 13M16 21V28M32 21V28',
    check:'M7 25L19 37L41 11',
    flag:'M9 42V7M10 10Q18 4 25 10T41 10V29Q33 34 25 28T10 28',
    lift:'M24 30V6M14 16L24 6L34 16M8 30V39H40V30',
    coast:'M7 22L16 13L25 22L32 15L42 25M8 35H40'
  };
  const angles=[0,180,-90,-45,90,45,-135,135,-90,90];
  // One set of strokes for the manual, trick picker and flight dial.
  function drawGlyph(path,icon,rotation){
    setAttr(path,'d',symbols[icon]);
    setAttr(path,'transform',rotation==='mirror'?'translate(48 0) scale(-1 1)':'rotate('+rotation+' 24 24)');
  }
  function iconSvg(icon,rotation=0){
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 48 48');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('class','gestureIcon');
    const path=document.createElementNS(ns,'path');
    drawGlyph(path,icon,rotation);
    svg.appendChild(path);
    return svg;
  }
  byId('lessonSteer').appendChild(iconSvg('vertical'));
  byId('lessonDrift').appendChild(iconSvg('straight',-135));
  byId('lessonJump').appendChild(iconSvg('straight',45));
  byId('lessonSwipe').appendChild(iconSvg('straight'));
  byId('lessonLand').appendChild(iconSvg('check'));
  function moveCaption(el,move,text){
    el.textContent=text;
    el.setAttribute('aria-label',move.gesture+' · '+text);
    const icon=iconSvg(move.id>=8?'long':'straight',angles[move.id]);
    el.insertBefore(icon,el.firstChild);
  }
  function previewMove(id) {
    previewRace.choice=id;
    previewStart=0;
    const move=Tricks.list[id];
    const rule=Tricks.stable(id,.5,{vehicle})?'可提前落地 · 完成动作才得分':
      id===8 && !vehicle?'落地前对正前轮 · 完整转把才得分':'贴合坡面落地 · 偏转过大会摔车';
    byId('moveRule').textContent=(id>=8?move.gesture+' · ':'')+rule;
    moveCaption(byId('moveName'),move,label(id)+' · '+move.seconds.toFixed(2)+' 秒 · '+move.points+' 分');
    Array.from(byId('choices').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)));
  }
  for(const move of Tricks.list) {
    const button=document.createElement('button');
    moveCaption(button,move,move.name);
    button.addEventListener('click',()=>previewMove(move.id));
    byId('choices').appendChild(button);
  }
  function gallery() {
    if(course!==Island || race.flight || race.fall || blocked)return;
    previewRace=Island.create(false,vehicle);
    // Keep the real simulation frozen and show each move from a three-quarter angle.
    previewRace.s=159;
    previewRace.y=Island.height(159)+8;
    previewRace.air=8;
    previewRace.preview=true;
    previewRace.pitch=0;
    previewMove(race.choice);
    show('gallery');
  }
  function openGuide(){
    if(!byId('atlas').hidden || (mode!=='ready' && mode!=='ride') || blocked || race.fall || race.air)return;
    returnMode=mode;
    byId('airGuide').hidden=byId('showMoves').hidden=course!==Island;
    byId('rideAdvice').textContent=course===Island?'看到红箭头提前减速。入弯时向弯心斜后拉，保持漂移。':'沿绿色引导线转向，对准橙色跳台自动飞跃。';
    byId('dismiss').textContent=returnMode==='ride'?'继续骑行':'知道了';
    show('guide');
  }
  function closeGuide(){show(returnMode);}
  byId('book').addEventListener('click',openGuide);
  byId('dismiss').addEventListener('click',closeGuide);
  byId('closeGuide').addEventListener('click',closeGuide);
  byId('showMoves').addEventListener('click',gallery);
  byId('backGuide').addEventListener('click',()=>show('guide'));
  byId('useMove').addEventListener('click',()=>{
    race.choice=selection=previewRace.choice;
    show(returnMode);
  });
  const stick=byId('steering');
  const driveKeys=new Set();
  function drawStick(x,y) {
    stick.hidden=mode!=='ride' || !!race.fall;
    stick.className=(driver || driveKeys.size?'engaged ':'')+(race.air?'flying ':'')+
      (race.braking?'braking':race.throttle?'driving':'');
    // The knob spans 34% of the base. A full throw just touches the rim.
    stick.firstElementChild.style.transform='translate('+(-50+97*x)+'%,'+(-50-97*y)+'%)';
  }
  function drive(x,y) {
    const norm=Math.max(1,Math.hypot(x,y));
    x/=norm;y/=norm;
    const axis=(value,dead)=>Math.sign(value)*Math.max(0,Math.abs(value)-dead)/(1-dead);
    // Keep the requested vertical offset on the stick, but engage the
    // throttle or brakes only on the first grounded physics tick.
    steer=axis(x,.10)*(race.air?.45:1);
    const power=race.air?0:axis(y,.18);
    race.throttle=Math.max(0,power);
    const pressure=Math.max(0,-power);
    if(course===Island) {
      Island.brake(race,pressure>0,pressure);
      race.holding=race.throttle>0;
      if(!race.holding)race.charge=0;
    } else {
      race.braking=pressure>0;
      race.brakePower=pressure;
    }
    drawStick(x,y);
  }
  function release() {
    driveKeys.clear();
    driver=null;
    clearSwipe();
    drive(0,0);
  }
  function show(next) {
    mode = next;
    if(next!=='ready')byId('atlas').hidden=true;
    release();
    const paused = mode === 'pause', running = mode === 'ride', finished = mode === 'done';
    const is3D=course===Island;
    sound.setRunning(running,race,rate());
    byId('tools').hidden=!running && mode!=='ready';
    byId('book').hidden=running && !!(race.air || race.fall);
    byId('guide').hidden=mode!=='guide';
    byId('rankOpen').hidden=!is3D || mode!=='ready';
    byId('rankView').hidden=mode!=='ranks';
    byId('rankResult').hidden=!is3D || !finished;
    byId('garage').hidden=!is3D || mode!=='ready';
    byId('postView').hidden=mode!=='poster';
    byId('replayBar').hidden=mode!=='replay';
    byId('rigState').hidden=!(running && is3D && vehicle);
    byId('replay').hidden=!finished || !tape || !tape.clip.length;
    byId('vehicleStats').hidden=byId('poster').hidden=!finished || !is3D;
    byId('gallery').hidden=mode!=='gallery';
    byId('trickPad').className=race.flight?'airborne':'ground';
    byId('trickPad').hidden=!running;
    byId('trickScore').hidden=!is3D || !running;
    byId('turns').hidden=byId('summary').hidden=byId('bestJump').hidden=!is3D || !finished;

    byId('title').hidden = mode !== 'ready';
    byId('home').hidden = !paused && !finished;
    byId('meter').hidden = !paused || !is3D || !frameCount;
    if(is3D && frameCount && (paused||finished)) {
      byId('meter').textContent = Math.round(1000*frameCount/frameSum)+' FPS · '+calls+' 次绘制 · '+triangles+' 三角形';
    }
    byId('hud').hidden = !running;
    byId('go').hidden = !paused && !finished && mode!=='ready';
    byId('legend').hidden=!is3D || !paused;
    byId('tip').hidden = mode!=='ready';
    byId('hint').hidden = true;
    const ranked=finished && !!level().goal;
    byId('reward').hidden=byId('medal').hidden=byId('retry').hidden=!ranked;
    byId('action').textContent = ranked?(levelIndex()===medals.length-1?'返回地图':'下一关'):paused ? '继续骑行' : finished ? '再来一趟' : '开始速降';
    if(mode==='ready')updateGarage();
    else byId('go').className='';
    byId('panel').hidden = !paused && !finished;
    byId('heading').textContent = paused ? '休息一下' : levelName(level())+'完赛！';
    byId('reset').hidden = !paused;
    for (const id of ['stats','record','result']) byId(id).hidden = !finished;
    if (finished) {
      if(ranked)resultMedal();
      const best=scores.get(key()) || Infinity;
      if(is3D)byId('vehicleStats').textContent=Fleet.list[vehicle].name+' · '+Math.round(race.peak*3.6)+' km/h · 离谱指数 '+Fleet.wild(race);
      const improved = race.t < best;
      if(improved)race.record=true;
      if (improved) {
        scores.set(key(),race.t);
        call('setStorage',9460,{key:key(),data:String(race.t)});
      }
      byId('record').textContent = race.record ? '★ 最佳成绩 ★' : '最佳用时  '+format(best);
      byId('result').textContent = format(race.t);
      if(is3D)byId('turns').textContent='漂移 '+race.drifts+' 次 · 冲出赛道 '+race.exits+' 次';
      if(is3D)byId('bestJump').textContent='最远 '+race.distance.toFixed(1)+' m · 最久 '+race.longest.toFixed(2)+' 秒 · 最高 '+race.bestChain+' 招';
      if(is3D)byId('summary').textContent='特技 '+race.points+' 分 · '+race.landed.length+' 招 · 连击 '+race.combos+' 次 · 摔车 '+race.crashes+' 次';
      byId('stats').textContent = is3D ?
        '完美起跳 '+race.pops+' · 完美落地 '+race.perfects+' · 加速 '+race.pads+'/'+race.boosts.length :
        '跳台飞跃 '+race.jumps+' / 6';
    }
    if(finished || mode==='ready')rankLabels();
    if(running)hud();
    last = elapsed = 0;
    request();
  }
  function start() {
    if(!byId('atlas').hidden || blocked || (course===Island && !owned(vehicle)) || !openLevel(levelIndex()))return;
    interacted=true;
    if (mode !== 'pause') {
      tape=course===Island?Fleet.recorder():null;
      race=newRace();
      frameCount=frameSum=calls=triangles=0;
    }
    show('ride');
  }
  byId('go').addEventListener('click',()=>{
    if(!byId('atlas').hidden)return;
    if(mode==='ready' && course===Island && !owned(vehicle)){
      vehicle=lastOwned;
      select(route);
    } else if(mode==='done' && isTour()){
      select(route);
      openMap();
    } else if(mode==='done' && level().goal)select(levels[levelIndex()+1].id);
    else start();
  });
  byId('retry').addEventListener('click',start);
  byId('pause').addEventListener('click', () => show('pause'));
  byId('reset').addEventListener('click', () => { mode='ready'; start(); });
  byId('home').addEventListener('click', ()=>select(route));
  function playback() {
    if(!tape || !tape.clip.length)return;
    replayStart=0;
    show('replay');
  }
  byId('replay').addEventListener('click',playback);
  byId('skip').addEventListener('click',()=>show('done'));
  byId('poster').addEventListener('click',()=>{
    if(!tape || !tape.photo)return;
    show('poster');
    scene.draw({...tape.photo,portrait:true},0,true);
    makePoster(byId('print'),island,race,format(race.t));
    const canSave=version>=9560 && sdk && typeof sdk.saveMediaToPhotosAlbum==='function';
    byId('savePost').hidden=!canSave;
    byId('saveTip').textContent=canSave?'保存到相册，分享本局战绩':'截屏保存本局海报';
  });
  byId('closePost').addEventListener('click',()=>show('done'));
  byId('savePost').addEventListener('click',async()=>{
    const button=byId('savePost');
    button.disabled=true;
    let saved=false;
    try {
      const filePath=byId('print').toDataURL('image/png');
      const res=await call('saveMediaToPhotosAlbum',9560,{items:[{type:'image',filePath}]});
      saved=!!(res && res.results && res.results[0] && res.results[0].errCode===0);
    } catch(e) {saved=false;} finally {
      byId('saveTip').textContent=saved?'已保存到相册':'保存未完成，可截屏保存';
      button.disabled=false;
    }
  });
  // The stick owns its contact until release, even as the physics changes phase.
  // A second contact can aim and commit a trick independently.
  const afterTrick=f=>f && f.moves.length>0 && f.time>=f.moves[f.moves.length-1].end;
  const arrows={ArrowUp:0,ArrowDown:1,ArrowLeft:2,ArrowRight:4};
  const driveCodes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space'];
  function applyDrive() {
    if(driver) {
      drive((driver.x-driver.cx)/driver.radius,(driver.cy-driver.y)/driver.radius);
    } else {
      const held=(a,b)=>driveKeys.has(a)||driveKeys.has(b);
      const x=Number(held('ArrowRight','KeyD'))-Number(held('ArrowLeft','KeyA'));
      const y=held('ArrowDown','KeyS')?-1:Number(held('ArrowUp','KeyW')||driveKeys.has('Space'));
      drive(x,y);
    }
  }
  function clearSwipe() {
    swipe=null;
    aim=null;
  }
  function cancel(id) {
    if(swipe && swipe.id===id)clearSwipe();
    if(driver && driver.id===id) {
      driver=null;
      applyDrive();
    }
  }
  function grab(id,x,y) {
    if(mode!=='ride' || race.fall)return false;
    cancel(id);
    const box=stick.getBoundingClientRect();
    const cx=box.left+box.width/2,cy=box.top+box.height/2;
    const inside=Math.hypot(x-cx,y-cy)<=box.width/2;
    const contact={id,x,y,cx:inside?cx:x,cy:inside?cy:y,
      radius:inside?Math.max(30,box.width*.32):Math.min(78,innerWidth*.19)};
    if(race.flight && !inside) {
      if(swipe)return false;
      swipe=contact;
      swipe.since=race.flight.time;
    } else {
      if(driver)return false;
      driver=contact;
      applyDrive();
    }
    return true;
  }
  function move(id,x,y) {
    if(driver && id===driver.id) {
      driver.x=x;driver.y=y;
      applyDrive();
    } else if(swipe && swipe.id===id) {
      swipe.x=x;swipe.y=y;
      aim=Tricks.swipe(x-swipe.cx,y-swipe.cy,innerWidth);
    }
  }
  function finish(id,x,y) {
    if(swipe && swipe.id===id) {
      move(id,x,y);
      if(aim!==null && race.flight)Tricks.perform(race,aim);
      clearSwipe();
    } else if(driver && driver.id===id) {
      if(course===Island && !race.air)Island.pump(race);
      cancel(id);
    }
  }
  function syncContacts(wasAir,wasFallen) {
    if(wasFallen!==!!race.fall) {
      release();
      return;
    }
    const boundary=wasAir!==!!race.air;
    // A short flick can still queue a combo. A sustained free drag after
    // the last trick becomes a stick with the original touch origin.
    const hold=swipe && afterTrick(race.flight) &&
      race.flight.time-swipe.since>=.20*airRate;
    if(swipe && ((!race.air && boundary) || (hold && !driver && !driveKeys.size))) {
      if(!driver && !driveKeys.size)driver=swipe;
      clearSwipe();
      applyDrive();
    } else if(boundary)applyDrive();
  }
  for(const canvas of [trail,island]) {
    if(window.PointerEvent) {
      canvas.addEventListener('pointerdown',e=>{
        if(grab(e.pointerId,e.clientX,e.clientY) && canvas.setPointerCapture)
          canvas.setPointerCapture(e.pointerId);
      });
    } else {
      for(const [event,handler] of [['touchstart',grab],['touchmove',move],['touchend',finish],['touchcancel',cancel]]) {
        canvas.addEventListener(event,e=>{
          for(let i=0;i<e.changedTouches.length;i++) {
            const t=e.changedTouches[i];
            handler(t.identifier,t.clientX,t.clientY);
          }
        });
      }
    }
  }
  if(window.PointerEvent) {
    window.addEventListener('pointermove',e=>move(e.pointerId,e.clientX,e.clientY));
    window.addEventListener('pointerup',e=>finish(e.pointerId,e.clientX,e.clientY));
    for(const name of ['pointercancel','lostpointercapture']) {
      window.addEventListener(name,e=>cancel(e.pointerId));
    }
  }
  window.addEventListener('keydown',e=>{
    if(course===Island && mode==='gallery' && /^[0-9]$/.test(e.key))previewMove((Number(e.key)+9)%10);
    if(e.key==='Escape' && mode==='ranks'){closeRanks();return;}
    if(e.key==='Escape' && (mode==='guide'||mode==='gallery')){closeGuide();return;}
    if(mode==='ready' && !byId('atlas').hidden && e.key==='Escape')closeMap();
    if(mode!=='ride')return;
    const code=e.code || e.key;
    if(driveCodes.includes(code)) {
      e.preventDefault();
      if(race.fall || e.repeat)return;
      if(race.flight && code in arrows && !afterTrick(race.flight))Tricks.perform(race,arrows[code]);
      else {
        driveKeys.add(code);
        applyDrive();
      }
      return;
    }
    if(course===Island && !e.repeat && /^[0-9]$/.test(e.key)) {
      const id=(Number(e.key)+9)%10;
      if(race.flight)Tricks.perform(race,id);
      else race.choice=id;
    }
    if(e.key==='Escape')show('pause');
  });
  window.addEventListener('keyup',e=>{
    if(!driveKeys.delete(e.code || e.key) || driver)return;
    if(course===Island && race.holding && !driveKeys.has('ArrowUp') &&
      !driveKeys.has('KeyW') && !driveKeys.has('Space'))Island.pump(race);
    applyDrive();
  });
  function arc(id,fraction) {
    const ring=byId(id);
    const offset=String(Math.round(282.744*(1-Downhill.limit(fraction,0,1))));
    if(ring.style.strokeDashoffset!==offset)ring.style.strokeDashoffset=offset;
  }
  function readout(id,text) {
    const el=byId(id);
    if(el.textContent!==text)el.textContent=text;
  }
  function setAttr(el,key,value) {
    if(el.getAttribute(key)!==value)el.setAttribute(key,value);
  }
  function dial(icon,rotation,number,unit,caption,tone,progress,description) {
    const disk=byId('dial'),style=tone+(unit?'':' word');
    if(disk.className!==style)disk.className=style;
    setAttr(disk,'aria-label',description);
    drawGlyph(byId('glyph'),icon,rotation);
    readout('value',String(number));
    readout('unit',unit);
    readout('caption',caption);
    arc('routeArc',progress);
  }
  function groundGuide(plan,bend) {
    const is3D=course===Island;
    if(bend && bend.speed<24) {
      const cue=Island.cue(race.s,Math.round(race.v*3.6)/3.6,vehicle);
      const drift=bend.dir*race.drift>.32 && race.braking;
      const tone=drift?'sky':cue===2?'urgent':cue===1?'prepare':'';
      const label=drift?'漂移中':cue===2?'下拉刹车':cue===1?'准备减速':'建议速度';
      const speed=Math.floor(bend.speed*3.6);
      const d=Math.max(0,Math.ceil(bend.apex-race.s));
      dial('bend',bend.dir>0?0:'mirror',speed,'km/h',label,tone,1-d/40,
        (bend.dir>0?'右弯':'左弯')+' · 建议 '+speed+' km/h · '+label+' · 距弯心 '+d+' m');
      return;
    }
    const bridge=is3D && Island.bridgeLine(race);
    if(bridge) {
      const distance=Math.max(0,Math.ceil(Island.bank-Island.local(race.s)));
      dial('bridge',0,distance,'m',distance?'木桥通行':'回到主路','sky',1-distance/42,'木桥路线 · 剩余 '+distance+' m');
      return;
    }
    if(plan) {
      const d=plan.edge-race.s,lead=d/race.v;
      if(race.holding && lead<=.55) {
        const pop=lead<=.32;
        dial('lift',0,pop?'松手！':'准备', '', '压车起跳',pop?'pop':'prepare',1-lead/.55,pop?'松手！':'准备松手');
        return;
      }
      if(race.push && lead<.5) {
        dial('check',0,'已松手','','等待起跳','',1,'已松手 · 等待起跳');
        return;
      }
      if(race.braking && lead<.55) {
        dial('jump',0,'松刹','','自动起跳','prepare',1-lead/.55,'松开刹车 · 自动起跳');
        return;
      }
    }
    const target=is3D?race.boosts[race.next]:Downhill.gates[race.next];
    if(target && (!is3D || target.s<race.finish) && (!plan || plan.pad) && target.s-race.s<50) {
      const dx=target.x-race.x,d=Math.ceil(target.s-race.s);
      const aligned=Math.abs(dx)<(target.width || 1.18);
      const label=is3D?'加速带':'跳台';
      const direction=aligned?'已对准':dx>0?'靠右':'靠左';
      dial('boost',aligned?0:dx>0?45:-45,d,'m',aligned?'已对准':label,aligned?'':'prepare',1-d/50,
        direction+' · '+label+' '+d+' m');
      return;
    }
    if(plan) {
      const d=Math.ceil(plan.edge-race.s);
      dial('jump',0,d,'m','起跳点','sky',1-d/46,'距起跳 '+d+' m');
      return;
    }
    const left=Math.ceil((race.finish || course.length)-race.s);
    if(left<=52)dial('flag',0,left,'m','终点','prepare',1-left/52,'终点 '+left+' m');
    else dial('coast',0,left,'m','剩余路程','sky',1-left/((race.finish || course.length)-(race.start||0)),'剩余 '+left+' m');
  }
  function airborneGuide(f,current,next,danger,left,advice) {
    const m=aim!==null?next:current?Tricks.list[current.id]:next;
    const name=label(m.id).replace(' 360°','');
    const count=f.moves.length;
    const action=aim!==null?(danger?'可取消':m.seconds.toFixed(2)+' 秒'):
      current?(count>1?count+' 连招':'动作中'):
      left<.55?'准备落地':danger?'时间不足':m.id>=8?'长滑出招':'滑动出招';
    dial(m.id>=8?'long':'straight',angles[m.id],name,'',action,'sky',
      current && aim===null?current.p:Math.min(1,left/m.seconds),m.gesture+' '+label(m.id)+' · '+advice);
    const range=Math.round(f.range);
    readout('range',range+' m');
    readout('seconds',left.toFixed(2));
    byId('flightClock').setAttribute('aria-label','剩余滞空 '+left.toFixed(2)+' 秒 · 预计飞跃 '+range+' m · 已选 '+count+' 招');
    arc('timeArc',left/f.duration);
    byId('trickPad').className=danger?'risk':'airborne';
  }
  function hud() {
    readout('speed',String(Math.round(race.v*3.6)));
    byId('clock').textContent = format(race.t);
    const is3D=course===Island, start=race.start || 0, s=Island.local(race.s);
    readout('remain',(is3D?Island.stages[Island.stage(Math.min(race.s,race.finish-.01))]+' · ':'剩余 ')+Math.ceil((race.finish || course.length)-race.s)+' m');
    const bar=byId('bar'),width=(100*(race.s-start)/((race.finish || course.length)-start)).toFixed(1)+'%';
    if(bar.style.width!==width)bar.style.width=width;
    const f=race.flight;
    const bend=is3D?Island.corner(race):null;
    const plan=is3D && !f && Island.approach(race);
    let airHint='';
    const pad=byId('trickPad');
    pad.hidden=!!race.fall || (!is3D && !!race.air);
    byId('book').hidden=!!(race.air || race.fall);
    byId('flightClock').hidden=!f;
    byId('hint').className=race.fall?'risk':'';
    if(!f && !pad.hidden) {
      pad.className='ground';
      groundGuide(plan,bend);
      arc('powerArc',race.braking?race.brakePower:is3D?race.charge:race.throttle);
    }
    if(is3D) {
      const cue=Tricks.list[race.choice];
      const score=byId('trickScore');
      const drift=Math.abs(race.drift)>.32;
      score.className=f?'slow':race.braking?'braking':'';
      const status=f?'慢动作 ×'+airRate:race.braking?(drift?'漂移 ×'+race.drifts:'刹车中'):
        race.holding?'压车 '+Math.round(race.charge*100)+'%':plan?'台高 '+plan.ramp.rise.toFixed(2)+' m':'';
      byId('rigState').hidden=!!f || !!race.fall;
      const surface=Island.contact(race.s,race.x);
      const terrain=surface===Island.surfaces.ice?'冰面易滑':surface===Island.surfaces.mud?'泥潭减速':surface===Island.surfaces.wet?'积水减速':
        surface===Island.surfaces.snow?'雪地易滑':surface.name;
      const rig=vehicle===4?(race.jet?'喷射中！':'水箱 '+Math.round(100*race.tank)+'%'):Fleet.detail(race);
      const info=isTour()?'连击 '+race.combos+' / 3':route===5?'沾泥 '+Math.ceil(race.mudDistance)+' / 85 m':vehicle===4?rig:
        route===3 || route===9?'加速带 '+race.pads+' / '+race.boosts.length:route===4?'漂移 '+race.drifts+' 次':rig;
      byId('rigState').className=surface.drag>1?'drag':'';
      readout('rigState',terrain+' · '+info);
      readout('trickScore','★ '+race.points+(status?'  ·  '+status:''));
      if(f) {
        const left=Math.max(0,f.duration-f.time),count=f.moves.length;
        const current=Tricks.active(f),free=Tricks.available(f);
        const next=aim===null?cue:Tricks.list[aim];
        const tooLate=free< -1e-8;
        const can=free>1e-8;
        const last=f.moves[count-1];
        const short=can && free+1e-8<(aim!==null || !count?next.seconds:.55);
        const safe=tooLate ? Tricks.stable(last.id,(f.duration-last.start)/(last.end-last.start),f) :
          short && (aim!==null || !count) && Tricks.stable(next.id,free/next.seconds,f);
        const danger=(tooLate || short) && !safe;
        const advice=tooLate?(safe?'稳落 · 本招不计分':'来不及收招！'):!can?'等待落地':
          aim!==null?(safe?'本招来不及计分':danger?'滑回原点取消':'松手出招'):
          free<.55?'别再出招':count?'可接 '+free.toFixed(2)+' 秒':danger?'换短招或停手':'滑动后松手';
        airborneGuide(f,current,next,danger,left,advice);
        airHint=advice==='滑动后松手'?'':advice;
        if(!count && aim===null && f.time<.45 && race.launchGrade)airHint=race.launchGrade;
        if(count && !current && aim===null)airHint=free>=.55?'已完成 '+count+' 招 · '+advice:'摇杆调整落点';
      }
    }
    const msg=f?airHint:race.flash?race.message:
      is3D && level().goal && race.t<2.35?(level().tip || '★ '+level().task):
      is3D && bend && s>110?'':
      is3D && Island.stage(race.s)<5 && s>110 && s<144 && !race.assist ? (s<Island.fork && race.v*3.6<Island.minKmh?'加速到 '+Island.minKmh+' km/h 飞跃':'直行飞跃 · 靠右过桥') :
      Math.abs(race.x)>2.8 && !race.air && !(is3D && ((race.bridge && s<173) || (s>=Island.fork && s<Island.lip))) ?
      (is3D?'路肩减速':'草地减速') : '';
    byId('hint').hidden = !msg;
    readout('hint',msg);
  }
  function request() {
    if (!frame && !document.hidden) frame=requestAnimationFrame(render);
  }
  function render(now) {
    frame=0;
    if(mode==='ranks' || mode==='poster' || mode==='guide' || !byId('atlas').hidden)return;
    if(mode==='replay') {
      if(!replayStart)replayStart=now;
      const shot=tape.clip[Math.floor((now-replayStart)/50)];
      if(!shot)show('done');
      else {scene.draw(shot,shot.t,false);request();}
      return;
    }
    if(mode==='gallery') {
      if(!previewStart)previewStart=now;
      const t=((now-previewStart)/1000)%2.35;
      previewRace.flight={moves:[{id:previewRace.choice,start:.10,end:2.08}],duration:2.35,time:t};
      scene.draw(previewRace,t,false);
      request();
      return;
    }
    if (mode === 'ready' && last && now-last < 48) { request(); return; }
    if (mode === 'ride') {
      if(course===Island && last && now>last) {
        const ms=now-last;
        frameCount++; frameSum+=ms;
        scene.sample(ms);
        const stats=scene.stats();
        calls=Math.max(calls,stats.calls);
        triangles=Math.max(triangles,stats.triangles);
      }
      elapsed += last ? Math.min(.1,(now-last)/1000) : 0;
      const flying=race.air,fallen=!!race.fall;
      // Spend wall time per fixed tick. Recheck at each boundary so the
      // first grounded tick (including a crash) always runs at normal speed.
      while(true) {
        const cost=tick/rate();
        if(elapsed<cost)break;
        const wasAir=!!race.air,wasFallen=!!race.fall;
        course.step(race,steer,tick);
        syncContacts(wasAir,wasFallen);
        if(tape)tape.record(race);
        elapsed-=cost;
      }
      const crashed=!fallen && race.fall;
      if (crashed || (flying && !race.air)) {
        call('vibrateShort',9500,{type:race.fall?'heavy':'light'});
      }
      sound.update(race,rate());
      hud();
      if(race.finished) {show('done');playback();}
    }
    last = now;
    scene.draw(race,mode==='ready'?now/1000:race.t,mode==='ready');
    if (mode==='ride'||mode==='ready') request();
  }
  window.addEventListener('resize', () => { scene.resize(); layout(); if(!byId('atlas').hidden)mapEdges(); last=0; request(); });
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame=0;
      if(mode==='ride') show('pause');
    } else { last=0; request(); }
  });
  try { three=makeIslandScene(island,contextStatus); }
  catch(e) { console.warn('3D 初始化失败',e.message); }
  select(3);
  const rankReady=init();
})();
