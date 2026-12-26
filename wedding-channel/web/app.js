(function(){
'use strict';
const by = id=>document.getElementById(id);
const game=by('game'), scene=by('scene'), surface=by('surface'), overlay=by('overlay');
const N=STORY.names, cast=N.slice(0,8).concat(['方桃']);
const jobs=['体育老师','建筑师','餐厅主理人','魔术师','摄影师','船长','乐队主唱','面馆老板','新娘'];
const ages=[28,30,33,24,29,31,27,28];
const bios=[
  '小学同桌，今天的伴郎。他能把每一句真心话都说得像玩笑。除了那年生日，他没说出口的那个愿望。',
  '十四个月前分手的前男友，今天的另一位伴郎。他惯于替两个人安排好一切。包括离开。',
  '新郎的亲哥哥。昨天我们才相过一次亲，彼此都告诉介绍人没戏。',
  '方桃的表弟。上一次见他，剧场停电，我举着手电筒替他撑了半小时。',
  '合作六次，吵过五次。剩下那次他发烧，没力气。今天他的镜头总在往我这里转。',
  '负责岛上的婚礼接驳。他很快就要交船，去南方从头学怎么造一艘船。',
  '美国来的乐队主唱，陆遥是他的中文艺名。走红以前，我们在地下排练室里差一点就亲上了。那张沙发到底是谁赔的？',
  '影院隔壁的夜班面馆老板。我的一天快结束的时候，他的白天才刚开始。'
];
const icons={
  mail:'M3 4h18v14H8l-5 3zM4 6l8 6 8-6',
  map:'M5 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6M5 22a3 3 0 1 0 0-6 3 3 0 1 0 0 6M19 22a3 3 0 1 0 0-6 3 3 0 1 0 0 6M5 8v8m0-6q0 2 4 2h6q4 0 4 4',
  picture:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  back:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7', close:'M5 5l14 14M5 19L19 5',
  menu:'M4 6h16M4 12h16M4 18h10', skip:'M5 6l7 6-7 6zM16 6v12',
  cast:'M8 13a4 4 0 1 0 0-8 4 4 0 1 0 0 8M1 21a7 7 0 0 1 14 0M15 5a4 4 0 0 1 0 8M17 15q5 1 5 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>';
// Packaged art shares one directory. The editable tree keeps the original paths.
const image=i=>(typeof FLAT_ART!=='undefined' ? String(i).split('/').pop() : 'art/'+i)+'.jpg';
const btn=(action,label,cls)=>'<button class="'+(cls||'')+'" data-act="'+action+'">'+label+'</button>';
const round=(action,id,label)=>'<button class="circle" data-act="'+action+'" aria-label="'+label+'">'+icon(id)+'</button>';
let data={format:11,mail:{},games:{},answers:[],index:0,started:false,found:{},prints:{}}, pages=route([]), mode='cover', currentArt='cover';
let closeup;
let control, version=0, win={}, storeOK=false, warning=false, dirty=false, writing=false, loading=true;
const saveKey='wedding.channel.1';
function tip(text){
  by('toast').textContent=text;
  by('toast').hidden=false;
  clearTimeout(tip.timer);
  tip.timer=setTimeout(()=>{by('toast').hidden=true;},2600);
}
function layout(){
  const root=document.documentElement, style=game.style;
  const insets=win.safeArea||{}, menu=win.menuButtons||{};
  const rect=r=>r && r.width>0 && r.height>0;
  const blocks=rect(menu.capsule)?[menu.capsule]:[menu.back,menu.me,menu.share].filter(rect);
  const top=blocks.reduce((v,r)=>Math.max(v,r.bottom),insets.top||0);
  const gap=Math.max(0,(innerWidth-game.clientWidth)/2);
  const units={top:top,bottom:insets.bottom ? win.windowHeight-insets.bottom : 0,
     left:Math.max(insets.left||0,(win.gestureArea||{}).right||0)-gap,
     right:insets.right ? win.windowWidth-insets.right-gap : 0};
  Object.keys(units).forEach(k=>{
    const prop='--'+(k==='bottom'?'base':k);
    const fallback='var(--safe-area-inset-'+k+', env(safe-area-inset-'+k+', 0px))';
    const envOK=window.CSS && CSS.supports('padding-top','env(safe-area-inset-top, 0px)');
    style.setProperty(prop,units[k]>0?units[k]+'px':(envOK?fallback:'var(--safe-area-inset-'+k+', 0px)'));
  });
  const w=game.clientWidth-Math.max(0,units.left)-Math.max(0,units.right);
  root.style.setProperty('--size',Math.min(19, Math.max(14,w/23.5))+'px');
  game.classList.toggle('tall',innerHeight/game.clientWidth>1.78);
  if(closeup)closeup.fit();
}
async function measure(){
  if(version>=9490 && control && typeof control.getWindowInfo==='function'){
    try{win=await control.getWindowInfo()||win;}catch(e){}
  }
  layout();
}
function timed(p){
  return Promise.race([p,new Promise((_,reject)=>setTimeout(reject,1600))]);
}
async function launch(){
  layout();
  try{
    const x=window.xhs||{};
    control=x.miniTool;
    let launch=x.launchOptions||{};
    if(control && !(launch.miniToolEnv||{}).buildVersion && control.getLaunchOptions){
      launch=await timed(control.getLaunchOptions());
    }
    const env=launch.miniToolEnv||{};
    version=Math.floor(Number(env.buildVersion)/1000)||0;
    win=env.windowInfo||{};
    layout();
    measure();
    if(version>=9460 && control && control.getStorage && control.setStorage){
      const info=control.getStorageInfo ? await timed(control.getStorageInfo({})) : null;
      const empty=info && Array.isArray(info.keys) && info.keys.indexOf(saveKey)<0;
      const value=empty?null:await timed(control.getStorage({key:saveKey}));
      if(value && value.data){
        const saved=JSON.parse(value.data);
        if(!Array.isArray(saved.answers)||!Number.isInteger(saved.index)||!saved.found) throw Error();
        saved.legacy=saved.format>=6 ? !!saved.legacy : saved.answers.length>0;
        if(saved.format!==11)migrateFinales(saved);
        if(!saved.mail)saved.mail={};
        if(!saved.games)saved.games={};
        if(saved.format===8 || saved.format===9){
          upgradeRomance(saved,saved.format);
          if(saved.previous)upgradeRomance(saved.previous,saved.format);
        }else if(saved.format!==10 && saved.format!==11){
          upgradePosition(saved);
          if(saved.previous)upgradePosition(saved.previous);
        }
        saved.format=11;
        if(!saved.prints) saved.prints={};
        const restored=route(saved.answers,saved.legacy);
        if(!restored[saved.index]) throw Error();
        data=saved;
        pages=restored;
      }
      storeOK=true;
    }
  }catch(e){storeOK=false;}
  loading=false;
  home();
}
async function save(){
  if(!storeOK){
    if(!warning){warning=true;tip('当前仅保留本次打开的进度');}
    return;
  }
  dirty=true;
  if(writing) return;
  writing=true;
  try{
    while(dirty){
      dirty=false;
      const result=await timed(control.setStorage({key:saveKey,data:JSON.stringify(data)}));
      if(!result||result.errMsg!=='setStorage:ok') throw Error();
    }
  }catch(e){storeOK=false;warning=true;tip('本次未存档，仍可继续阅读');}
  writing=false;
}
function art(id){
  game.style.setProperty('--light','url('+image(id)+')');
  if(currentArt===id)return;
  currentArt=id;
  scene.src=image(id);
  scene.classList.remove('fade');
  void scene.offsetWidth;
  scene.classList.add('fade');
}
function display(type,html,duet){
  mode=type;
  game.classList.toggle('cover',type==='cover');
  game.classList.toggle('story',type==='story');
  game.classList.toggle('two-shot',!!duet);
  surface.innerHTML=html;
  overlay.hidden=true;
}
function links(){
  return '<div class="links">'+btn('cast',icon('cast')+'人物册')+'<b></b>'+btn('map',icon('map')+'剧情地图')+'<b></b>'+btn('album',icon('book')+'结局簿')+'</div>';
}
// A single, quiet Web Audio bus. Only create it in response to a gesture.
const AudioBus=window.AudioContext||window.webkitAudioContext;
let audio,output;
const tones={card:[330],peek:[660,880],step:[392],turn:[494],pulse:[105,90],warn:[523,392],win:[523,659,784],chat:[784,988]};
function sound(key){
  if(!AudioBus||data.muted||document.hidden)return;
  try{
    if(!output){
      audio=new AudioBus();
      output=audio.createGain();
      output.connect(audio.destination);
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const t=audio.currentTime;
    tones[key].forEach((hz,i)=>{
      const note=audio.createOscillator(),gain=audio.createGain();
      const at=t+i*(key==='pulse' ? .14 : .085),end=at+(key==='card' ? .055 : .17);
      note.frequency.value=hz;
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(hz<150 ? .095 : .043,at+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,end);
      note.connect(gain);
      gain.connect(output);
      note.start(at);
      note.stop(end);
    });
  }catch(e){/* Audio may be disabled by the host. */}
}
function soundLabel(){
  return data.muted?'音效关':'♫ 音效开';
}
const soundButton=()=>AudioBus?btn('sound',soundLabel(),'circle sound'):'';
const play=arcade(overlay,sheet,btn,image,cast,sound);
function home(){
  refreshFeed();
  art('cover');
  display('cover','<span class="dust">✦</span><span class="dust second">✦</span>'+
    '<h1 class="title"><span>完蛋！我被</span><em>帅哥</em>包围了<i>♡</i></h1>'+
    soundButton()+btn('arcade','♡ 婚礼小游戏','circle play-link')+'<div class="season">婚礼请关麦</div>'+
    btn('start',(data.started?'继续故事':'开始故事')+icon('next'),'cta')+links());
}
function chapter(p){
  if(p.stop==='lift')return p.place+'修罗场';
  if(sideStops[p.stop] || ['dance','chat','pursuit'].includes(p.stop))return mapStop(p.stop).place;
  return p.scene<12?STORY.titles[p.scene].slice(3):N[p.scene-12]+' · 散场以后';
}
let feed;
function refreshFeed(){
  feed=pursuitState(pages,data.index,data.answers,data.games,data.mail);
}
function keepMail(path,end,answers){
  const kept={};
  const until=Math.min(data.index,end);
  for(let i=0;i<=until;i++){
    const p=path[i];
    if(!p || !pages[i] || p.stop!==pages[i].stop || p.step!==pages[i].step ||
       (p.step && data.answers[p.step-1]!==answers[p.step-1])){end=i-1;break;}
  }
  for(const key of Object.keys(data.mail)){
    const r=data.mail[key],last=Math.min(until,end);
    if(r.read<=last)kept[key]=r.at<=last?r:{read:r.read};
  }
  return kept;
}
const mailLabels={hello:'他先开口',jealous:'藏不住的醋意',morning:'早安',public:'当众偏爱'};
function mailIcon(){
  const n=feed.events.filter(e=>!e.read).length;
  return btn('inbox',icon('mail')+'私信'+(n?'<i>'+n+'</i>':''),'inbox');
}
function banner(p){
  const e=feed.events.find(v=>v.active&&!v.read&&v.stop===p.stop);
  if(!e||(!p.options&&e.i!==data.index)||p.mini||p.thread||p.end||p.options&&p.options.length>4)return '';
  return btn('dm:'+e.id,'<img alt="" src="'+image(e.id)+'"><strong>'+cast[e.id]+'</strong><span>'+e.line+'</span>'+icon('next'),'ping');
}
function nativeThread(){
  for(let i=data.index;i>=0;i--)if(pages[i].thread)return pages[i];
}
function inbox(){
  const native=nativeThread();
  const rows=feed.men.map(m=>{
    const id=m.id,last=m.last,unread=feed.events.filter(e=>e.id===id&&!e.read).length;
    const night=native&&native.face===id&&(!last||last.i<pages.indexOf(native));
    const text=night?native.thread[native.thread.length-1][1]:last?last.choice===2?'好，我不再发了。':last.choice===1?last.reply:last.choice===0?'你们见了一面':last.extra||last.line:'还没有消息';
    const order=night?pages.indexOf(native):last?last.i:-1;
    const badge=unread?'<i>'+unread+'</i>':'';
    const row='<img alt="" src="'+image(id)+'"><div><strong>'+cast[id]+'</strong>'+heart(id,undefined,0)+
      '<small>'+(night?'23:48':last?mapStop(last.stop).time:'')+'</small><p>'+text+'</p></div>'+badge;
    return {order:order+(unread?1000:0),html:order<0?'<div class="contact empty">'+row+'</div>':btn('dm:'+id,row,'contact')};
  }).sort((a,b)=>b.order-a.order);
  sheet('私信','<p class="mail-note">消息随故事送达。可以先不回，过了这一幕也能翻看。</p>'+rows.map(r=>r.html).join(''));
}
let mapLetter='';
function letterView(id,focus,delta=0){
  const messages=feed.events.filter(e=>e.id===id&&(!focus||e.key===focus));
  const native=nativeThread();
  const history=[];
  const bubble=(t,me)=>'<div class="bubble '+(me?'me':'him')+'">'+(me?'':'<img src="'+image(id)+'" alt="">')+'<span>'+t+'</span></div>';
  if(!focus&&native&&native.face===id){
    history.push([pages.indexOf(native),'<div class="stamp">周五 · 夜聊</div>'+native.thread.map(([who,line])=>who==='recalled'?
      '<details class="notification"><summary>对方撤回了一条消息</summary><p>'+line+'</p></details>':bubble(line,who==='me')).join('')]);
  }
  let active,changed=false;
  for(const e of messages){
    if(!e.read){
      const old=data.mail[e.key]||{};
      data.mail[e.key]=Object.assign({},old,{read:data.index});
      changed=true;
    }
    const place=mapStop(e.stop);
    let html='<div class="stamp">'+(place.day<3?'周五':'周六')+' '+place.time+' · '+(e.rival!==undefined?'你选了'+cast[e.rival]:mailLabels[e.kind])+'</div>'+
      bubble(e.line)+(e.extra?bubble(e.extra):'');
    if(e.choice===2)html+=bubble('以后别再私信我了。',true)+bubble('好，我不再发了。');
    else if(e.choice!==undefined){
      html+=bubble(e.choices[e.choice],true)+(e.choice===0?btn('sceneMail:'+e.key,'<img src="'+image('moments/'+id+'-warm')+'" alt="">那次见面 · 再看一遍'+icon('next'),'keepsake'):bubble(e.reply));
    }else if(e.active)active=e;
    history.push([e.i,html]);
  }
  if(changed)draw();
  const event=messages[messages.length-1];
  const back=btn(focus?'mapBack':'inbox',icon('back')+(focus?'剧情地图':'全部私信'));
  const title='<div class="head">'+back+'<strong>'+cast[id]+heart(id,undefined,delta)+'</strong>'+round('close','close','收起私信')+'</div>';
  let actions='';
  if(active){
    actions=active.choices.map((t,i)=>btn('send:'+active.key+':'+i,t,'pick')).join('')+
      '<div class="dm-links">'+btn('decline:'+active.key,'不再接收他的私信')+btn('close','先不回')+'</div>';
  }else if(focus&&event){
    actions=btn('revisitMail:'+focus,'回到来信时，重新回应','pick');
  }else if(native&&native.face===id&&pages[data.index]===native&&native.options){
    actions=btn('close','继续夜聊','pick');
  }
  mapLetter=focus||'';
  overlay.innerHTML=title+'<div class="thread dm">'+history.sort((a,b)=>a[0]-b[0]).map(r=>r[1]).join('')+'</div>'+
    (actions?'<div class="replies">'+actions+'</div>':'');
  overlay.hidden=false;
  const log=overlay.querySelector('.thread');
  log.scrollTop=log.scrollHeight;
}
function sceneMail(e,delta=0){
  sheet('他来见我','<div class="cameo"><img alt="'+cast[e.id]+'" src="'+image('moments/'+e.id+'-warm')+'"><div class="paper">'+
    '<div class="kicker">'+cast[e.id]+heart(e.id,undefined,delta)+'</div><p>'+e.meet+'</p></div></div>'+
    '<div class="dm-links">'+btn('letter:'+e.key,'返回对话')+btn('close','继续故事 '+icon('next'))+'</div>');
}
function handleLetter(act,key,n){
  const e=feed.events.find(v=>v.key===key);
  if(!e)return;
  if(act==='mailMap'){
    mapOffset=overlay.querySelector('.scroll').scrollTop;
    letterView(e.id,key);
  }else if(act==='letter')letterView(e.id,mapLetter);
  else if(act==='sceneMail')sceneMail(e);
  else if(act==='revisitMail'){
    const pos={answers:data.answers.slice(0,pages[e.i].step),index:e.i,started:true,legacy:data.legacy};
    pos.mail=keepMail(pages,e.i,pos.answers);
    delete pos.mail[key];
    enterPosition(pos);
    letterView(e.id);
  }else if(e.active&&act==='decline'){
    sheet('不再接收私信？','<p class="paper">本局里，'+cast[e.id]+'会停止主动私信。婚礼照常进行，你仍可以主动找他。</p>'+
      btn('letter:'+key,'再想想','pick')+btn('send:'+key+':2','告诉他，以后别再发了','pick'));
  }else if(e.active&&act==='send'){
    const before=score(e.id,pages[data.index]);
    data.mail=keepMail(pages,data.index,data.answers);
    data.mail[key]={read:e.seenAt,at:data.index,choice:n};
    draw();
    const delta=score(e.id,pages[data.index])-before;
    if(n===0)sceneMail(feed.events.find(v=>v.key===key),delta);
    else letterView(e.id,mapLetter,delta);
  }
}
function bar(p){
  const part=chapter(p);
  return '<div class="topbar">'+round('menu','menu','故事菜单')+'<span>'+part+'</span>'+mailIcon()+
    (p.options||p.end?round('cast','cast','人物册'):round('skip','skip','跳到下个选择'))+'</div>';
}
function score(id,p){
  let value=p.hearts[id]+(feed.men[id]?feed.men[id].bonus:0);
  for(const key of Object.keys(data.games)){
    const win=data.games[key];
    if(win.id===id && win.index<=pages.indexOf(p))value+=3;
  }
  return Math.min(100,value);
}
// Only keep rewards earned on the shared part of the timeline.
function carry(path,index,answers=data.answers){
  const kept={};
  for(const k of Object.keys(data.games)){
    const w=data.games[k],q=path[w.index];
    if(w.index<=index && w.index<=data.index && q && (k==='touch'?q.near&&q.face===w.id:q.mini?q.mini.key===k && q.mini.ids.includes(w.id):q.stop===k) &&
      data.answers.slice(0,q.step).every((v,i)=>answers[i]===v))kept[k]=w;
  }
  return kept;
}
function invitation(p,win){
  const {key,ids,line}=p.mini;
  if(win)return btn('challenge:'+win.id,'重玩'+games[key],'rematch');
  return '<div class="aside">'+line+'<div>'+ids.map(id=>
    btn('challenge:'+id,cast[id]+' · '+games[key],'invitation')).join('')+'</div></div>';
}
function challenge(p,id){
  const {key,ids,other}=p.mini;
  play.open(key,id,i=>{
    const before=score(id,p);
    data.games[key]={id,index:data.index,choice:i};
    draw(score(id,p)-before);
  },ids.length===2?ids.find(n=>n!==id):other);
}
function memory(id){
  const key=Object.keys(data.games).sort((a,b)=>data.games[b].index-data.games[a].index).find(k=>{
    const win=data.games[k];
    return win.index<data.index && win.id===id && win.choice!==undefined;
  });
  if(key==='touch')return closeupEcho(id,data.games.touch.choice);
  return key?play.memory(key,data.games[key].choice):'';
}
function heart(id,p=pages[data.index],bonus){
  if(!Number.isInteger(id) || id<0 || id>=8)return '';
  const diff=bonus!==undefined?bonus:p.gain && p.gain.id===id?p.gain.value:0;
  const value=score(id,p);
  return '<b class="love" aria-label="'+cast[id]+'亲密度 '+value+'">♥ '+value+
    (diff?'<i>'+(diff>0?'+':'')+diff+'</i>':'')+'</b>';
}
function heartLine(p){
  const ids=p.rivals||[p.face];
  if(p.faces || (p.face>=8 && !p.rivals))return '';
  return '<div class="relations">'+ids.map(id=>'<span>'+cast[id]+heart(id,p)+'</span>').join('')+'</div>';
}
function crown(done){
  const complete=done.length===8;
  return '<section class="crown'+(complete?' won':'')+'"><div class="royal">'+
    '<svg viewBox="0 0 40 32" aria-hidden="true"><path fill="currentColor" d="M3 7l10 7 7-12 7 12 10-7-4 17H7zm4 20h26v3H7z"/><path fill="#79324c" d="M20 13l3 4-3 4-3-4z"/></svg>'+
    '<div><small>'+(complete?'成就已解锁':'恋爱成就')+'</small><h3>花心女王</h3></div><em>'+done.length+' / 8</em></div>'+
    '<div class="court">'+ages.map((_,i)=>'<div class="'+(done.includes(i)?'lit':'')+'"><img src="'+image(i)+'" alt="">'+cast[i]+
      '<strong>'+(done.includes(i)?'♥':'♡')+'</strong></div>').join('')+'</div>'+
    '<p>'+(complete?'八个人都选过你。这一次，想把心留给谁？':'每位男主解锁一张约会插画，点亮一颗心。梁朔的两种约会计为一人。')+'</p></section>';
}
function chatView(p){
  const echo=memory(p.face);
  const rows=(echo?[['him',echo]].concat(p.thread):p.thread).map(row=>{
    if(row[0]==='recalled')return '<div class="withdrawn">对方撤回了一条消息</div>'+
      '<details class="notification"><summary>刚才的锁屏预览</summary><p>'+row[1]+'</p></details>';
    const me=row[0]==='me';
    return '<div class="bubble '+row[0]+'">'+(me?'':'<img src="'+image(p.face)+'" alt="">')+
      '<span>'+row[1]+'</span></div>';
  }).join('');
  const reply=p.options?p.options.map((line,i)=>btn('pick:'+i,line,'pick')).join(''):
    btn('next','收起手机，去睡觉 '+icon('next'),'cta');
  const recall=data.returnTo!==undefined?btn('resume','不改了，回到刚才','resume'):'';
  display('story',bar(p)+'<section class="phone"><header><img src="'+image(p.face)+'" alt="">'+
    '<strong>'+cast[p.face]+'</strong>'+heart(p.face,p)+'<small>周五　'+mapStop(p.stop).time+'</small></header>'+
    '<div class="thread">'+rows+'</div><div class="replies">'+recall+reply+'</div>'+
    '<div class="foot">'+btn('back',icon('back')+'上一步')+btn('journal','回看选择')+btn('map','剧情地图')+'</div></section>');
  const log=surface.querySelector('.thread');
  if(p.thread.length>3)log.scrollTop=log.scrollHeight;
  save();
}
function draw(bonus){
  refreshFeed();
  const p=pages[data.index];
  const saved=p.mini && data.games[p.mini.key];
  // Map visits and seating replays need the original partner buttons.
  const showReply=bonus!==undefined || (data.returnTo===undefined && saved && p.mini.ids.length===1);
  const win=showReply && saved && saved.index===data.index && saved.choice!==undefined?saved:null;
  const frame=win?'moments/'+win.id+'-warm':p.cg ? dateArt(p.cg) : p.look ? 'moments/'+p.face+'-'+p.look : p.face;
  art(frame);
  if(p.thread)return chatView(p);
  let pair=[];
  if(p.options && (p.stop==='dance'||p.stop==='pursuit'))pair=p.faces.filter(id=>id<8).sort((a,b)=>a-b);
  if(p.options && p.stop==='lift')pair=p.rivals;
  const rivals=pair.length===2;
  const portrait=rivals?'<div class="duet">'+pair.map(id=>'<img src="'+image(id)+'" alt="'+cast[id]+'">').join('')+'</div>':'';
  const full=p.cg || p.look==='booth';
  const expand=full?btn('enlarge',icon('picture')+'看全图','expand'):'';
  let body='';
  if(p.end){
    const before=conquered(data.found).length;
    data.found[p.end]=p.face;
    if(p.cg==="E17")data.snow=true;
    const unlocked=before<8 && conquered(data.found).length===8;
    if(p.print!==undefined){
      data.prints[p.face]=(data.prints[p.face]||0)|(1<<p.print);
    }
    body='<div class="end">'+(unlocked?btn('album','♛　成就解锁 · 花心女王','award'):'')+'<p>Ending &nbsp; '+p.end.slice(1)+' / 10</p><h2>'+p.text+'</h2>'+
      (p.print!==undefined?btn('flip','翻看相纸背面 '+icon('next'),'flip'):'')+
      btn('rewind','回到上个选择','cta')+links()+
      '<div class="endnav">'+btn('journal','回看选择')+btn('home','返回封面')+'</div></div>';
  }else{
    if(p.options){
      const recall=data.returnTo!==undefined?btn('resume','不改了，回到刚才','resume'):'';
      body=recall+heartLine(p)+(p.near?btn('near:date','♡ 靠近他 · 轻触互动','near-invite'):'')+'<div class="prompt'+(p.stop==='repair'?' jealous':'')+'">'+p.text+'</div>'+(feed.duel?'<div class="crossfire">'+feed.duel+'</div>':'')+'<div class="options'+(p.options.length===8?' heroes':p.options.length===9?' nine':'')+'">';
      p.options.forEach(function(option,i){
        const id=p.faces && p.faces[i];
        const label=id==null || (p.stop==='pursuit'&&id===8)?'':'<img src="'+image(id)+'" alt="'+cast[id]+'">';
        if(p.stop==='chat'){
          body+=btn('pick:'+i,(i===8?'':label)+heart(id,p)+'<span>'+option+'</span>','photo guest'+(i===8?' sleep':''));
          return;
        }
        if(p.options.length===9){
          body+=btn('invite:'+i,label+heart(id,p)+'<span>'+cast[id]+'</span>','photo guest');
          return;
        }
        const tag=id!==undefined&&id===feed.waiting?'<small class="waiting">在等你</small>':'';
        const line=p.details?'<span>'+option+'<small>'+p.details[i]+'</small></span>':option;
        body+=btn('pick:'+i,label+line+tag+heart(id,p),id<8?'pick scored':'pick');
      });
      body+='</div>';
    }else{
      if(win){
        const [line,response]=play.exchange(p.mini.key,win.id,win.choice);
        body='<div class="kicker">'+cast[win.id]+heart(win.id,p,bonus||0)+'</div><div class="copy" data-act="next"><small>'+line+'</small>'+response+'</div>';
      }else{
        const name=p.stop==='dinner'&&p.face===10?'婚宴厅':cast[p.face]||['海岛婚礼','南汐码头','露天影院','照相亭'][p.face-8]||'婚礼合影';
        body='<div class="kicker">'+name+heart(p.face,p)+'</div><div class="copy" data-act="next">'+p.text+(feed.visit?'<div class="crossfire">'+feed.visit+'</div>':'')+'</div>'+
          (p.memo?btn('journal',p.memo,'memo'):'');
      }
    }
    if(p.mini&&!win)body+=invitation(p,win);
    body+='<div class="foot">'+(data.index?btn('back',icon('back')+'上一步'):btn('home','返回封面'))+
        (p.options&&p.step?btn('journal','回看选择'):p.mini&&data.returnTo!==undefined?btn('resume','回到刚才'):win?invitation(p,win):'')+
        (p.options&&p.step?btn('rewind','上一选择'):p.options?'':btn('next',(p.mini&&!win?'先不玩':'继续')+icon('next')))+'</div>';
  }
  display('story',bar(p)+banner(p)+expand+'<div class="hit"'+(!p.end&&!p.options?' data-act="next"':'')+'>'+portrait+'</div>'+
    '<section class="deck'+(p.mini?' has-game':p.options&&p.options.length>4?' long':'')+'">'+body+'</section>',rivals);
  save();
}
function sheet(title,html,exit){
  overlay.innerHTML='<div class="head"><h2>'+title+'</h2>'+((exit==='quit'||title==='婚礼请关麦'||title==='婚礼小游戏')?soundButton():'')+round(exit||'close','close','关闭')+'</div><div class="scroll">'+html+'</div>';
  overlay.hidden=false;
}
// Map previews stay in memory. Entering a route is the only operation that
// changes the active story. A single previous route survives opening the app again.
let mapDay=0, mapOffset=0, visit=null;
const mapDays=['抵岛','晚宴','夜聊','雨后','婚礼'];
function storyPosition(){
  return {mail:Object.assign({},data.mail),games:Object.assign({},data.games),answers:data.answers.slice(),index:data.index,legacy:!!data.legacy,started:data.started,returnTo:data.returnTo};
}
function enterPosition(pos){
  const path=route(pos.answers,pos.legacy);
  if(!path[pos.index])return;
  const wins=pos.games||(pos===data.previous?{}:carry(path,pos.index,pos.answers));
  const mail=pos.mail||(pos===data.previous?{}:keepMail(path,pos.index,pos.answers));
  data.previous=data.started?storyPosition():undefined;
  data.games=wins;
  data.mail=mail;
  data.answers=pos.answers.slice();
  data.index=pos.index;
  data.started=pos.started;
  data.legacy=!!pos.legacy;
  data.returnTo=pos.returnTo;
  pages=path;
  visit=null;
  draw();
}
let shortcut=[2,6],draftPair=[];
function pairCard(){
  const [a,b]=shortcut;
  const photos=shortcut.map(id=>'<img src="'+image(id)+'" alt="">').join('');
  const header='<div class="couple">'+photos+'</div><div><b>'+cast[a]+' × '+cast[b]+'</b><small>换组合　›</small></div>';
  return '<section class="pair-card">'+btn('choosePair',header,'pair-change')+
    '<div class="pair-links">'+(a<4 && b>=4?btn('pair:dance','争舞伴'):'')+btn('pair:pursuit','双邀约')+'</div></section>';
}
function choosePair(){
  const [a,b]=draftPair;
  const key=b===undefined?'':cast[a]+' × '+cast[b];
  const title=key?(STORY.duo.碰面[key]||['电梯'])[0]+' · '+key:'点选两位男主';
  const options=ages.map((_,id)=>{
    const chosen=draftPair.includes(id);
    return btn('partner:'+id,'<img src="'+image(id)+'" alt="">'+
      (chosen?'<i>✓</i>':'')+'<b>'+cast[id]+'</b>'+heart(id),'candidate'+(chosen?' chosen':''));
  }).join('');
  const note=key && !(a<4 && b>=4)?'两人负责同一段录音。用晚安和夜聊分别约他们，明早见。':
    '任意两人都能双邀约。不同录音场次的搭档还能一起争舞伴。';
  sheet('选择双人路线','<div class="partner-grid">'+options+'</div><div class="meeting"><h3>'+title+
    '</h3><p>'+note+'</p></div>','mapBack');
  const action=key?btn('usePair','选好这两位','cta'):'<span>还差 '+(2-draftPair.length)+' 人</span>';
  overlay.insertAdjacentHTML('beforeend','<div class="depart">'+btn('mapBack','返回地图')+action+'</div>');
}
function mapView(day,keep){
  visit=null;
  const current=pages[data.index];
  const now=mapStop(current.stop);
  const earlier=pages.slice(0,data.index+1);
  mapDay=day===undefined?now.day:day;
  if(!keep)mapOffset=0;
  by('toast').hidden=true;
  const tabs=mapDays.map((t,i)=>btn('day:'+i,t,mapDay===i?'selected':'')).join('');
  const graph=ITINERARY.filter(s=>s.day===mapDay).map(s=>{
    const question=earlier.find(p=>p.stop===s.id && p.options);
    const passed=earlier.some(p=>p.stop===s.id);
    const here=now.id===s.id && data.started;
    const marked=question && question.step<current.step?data.answers[question.step]:-1;
    let status=here?'此刻':passed&&data.started?'前情':s.faces?s.faces.length+' 选 1':'';
    let faces=s.faces,labels=s.labels;
    if(['dinner','dance','pursuit'].includes(s.id)){
      let offer=question;
      if(!offer){
        const tentative=planVisit(s.id,-1,data.answers.slice(0,current.step),data.legacy);
        const path=route(tentative.answers,tentative.legacy);
        offer=path[path.length-1];
        if(tentative.answers.length>current.step&&!here)status='推荐前情';
      }
      faces=offer.faces;
      if(s.id==='dinner')labels=['收晚安','收晚安'];
      if(s.id==='dance')labels=['一起跳','一起跳','闺蜜舞'];
      if(s.id==='pursuit')labels=faces.map(id=>id===8?'留给自己':STORY.dates[cast[id]][0]);
    }
    if(s.id==='film' && question){faces=[7,8];labels=['问问他','去抢花'];}
    let fork='';
    if(faces){
      const choices=faces.map((id,k)=>{
        const title=labels?labels[k]:id===8?'吃冰':'邀约';
        const byPlace=s.id==='night'||s.id==='bell';
        const solo=id===8&&['chat','pursuit','mic'].includes(s.id);
        const line1=solo?(s.id==='mic'?'打个圆场':s.id==='chat'?'关灯睡觉':'自己待会儿'):byPlace||s.id==='pier'?title:cast[id];
        const line2=byPlace?cast[id]:s.id==='pier'||(solo&&s.id!=='mic')?'':title;
        return btn('visit:'+s.id+':'+k,(solo&&s.id!=='mic'?'':'<img src="'+image(id)+'" alt="">')+'<span>'+line1+
          (line2?'<small>'+line2+'</small>':'')+'</span>'+(k===marked?'<i>✓</i>':''),'twig'+(k===marked?' taken':''));
      });
      // Last branch in a group of nine gets a full row.
      fork='<div class="fork">'+choices.join('')+'</div>';
    }
    const key={soda:'soda',dinner:'horn',dance:'night',pursuit:'bell'}[s.id];
    const index=key?earlier.findIndex(q=>q.mini && q.mini.key===key):-1;
    const title=s.title+(key && index<0?' · '+games[key]:'');
    if(index>=0)fork+=btn('jump:'+index,games[key]+(data.games[key]?'　✓':'　›'),'invitation');
    if(s.id==='pursuit'){
      const at=earlier.findIndex(p=>p.near);
      if(at>=0)fork+=btn('jump:'+at,'♡ 靠近'+cast[earlier[at].face]+' · 轻触互动'+(data.games.touch?'　✓':''),'postmark');
    }
    for(const e of feed.events)if(e.stop===s.id)fork+=btn('mailMap:'+e.key,icon('mail')+cast[e.id]+' · '+mailLabels[e.kind]+(e.read?'':'　●')+icon('next'),'postmark');
    const extra=Object.keys(sideStops).filter(id=>sideStops[id].parent===s.id).map(id=>{
      const node=sideStops[id], seen=earlier.find(p=>p.stop===id);
      if(!seen)return '';
      const title=id==='date'?STORY.dates[cast[seen.face]][0]:id==='lift'?seen.rivals.map(i=>cast[i]).join(' × '):cast[seen.face]+(id==='repair'?' · 吃醋与挽回':'');
      return btn('visit:'+id+':-1','<time>'+node.time+'</time><span>'+(seen.place?seen.place+'修罗场':node.place)+'<small>'+title+'</small></span>'+icon('next'),
        'station-head side-node'+(now.id===id?' active':''));
    }).join('');
    const special=s.id==='pursuit' && faces.length===1?'<p class="map-tip">这次没人来约。舞伴、私聊和雨后的回应会改变来找你的人。</p>':'';
    return '<div class="station'+(here?' here':passed&&data.started?' passed':'')+'" data-stop="'+s.id+'">'+
      (s.id==='ceremony'?extra:'')+btn('visit:'+s.id+':-1','<time>'+s.time+'</time><span>'+s.place+'<small>'+title+'</small></span>'+
        (status?'<em>'+status+'</em>':'')+icon('next'),'station-head')+special+fork+(s.id==='ceremony'?'':extra)+'</div>';
  }).join('');
  let tail='';
  if(mapDay<mapDays.length-1)tail=btn('day:'+(mapDay+1),'前往'+mapDays[mapDay+1]+icon('next'),'map-next');
  else{
    const personal=earlier.map((p,i)=>p.stop==='after' && p.options?
      btn('jump:'+i,p.text,'pick'):'').join('');
    tail='<section class="destination">'+(personal?'<h3>本局 · '+cast[current.scene-12]+'</h3>'+personal:
      '<p>邀请发出后，回应会随你们的经历改变。</p>')+
      btn('album','已收集结局　'+Object.keys(data.found).length+' / 10 '+icon('next'),'map-next')+'</section>';
  }
  const help=['周五下午 · 点时间看整幕，点头像走分支','周五晚宴 · 两位录音搭档会争最后一支舞','周五深夜 · 先选夜游去处，再选聊天对象','周六上午 · 谁主动来找你，取决于此前的互动','周六婚礼 · 亮灯后，选一个人留下'][mapDay];
  sheet('剧情地图','<p class="map-help">'+help+'</p>'+
    (mapDay===1?pairCard():'')+
    '<div class="graph">'+graph+'</div>'+tail);
  const scroll=overlay.querySelector('.scroll');
  scroll.classList.add('map-scroll');
  scroll.insertAdjacentHTML('beforebegin','<div class="day-tabs">'+tabs+'</div>');
  if(data.previous){
    const prev=route(data.previous.answers,data.previous.legacy)[data.previous.index];
    const title=prev.end?prev.text:prev.stop==='after'?chapter(prev):mapStop(prev.stop).place;
    scroll.insertAdjacentHTML('afterend',btn('restore',icon('back')+'回到跳转前 · '+title,'restore'));
  }
  if(keep)scroll.scrollTop=mapOffset;
  else if(day===undefined && data.started){
    const active=scroll.querySelector('.active,.here');
    if(active)scroll.scrollTop+=active.getBoundingClientRect().top-scroll.getBoundingClientRect().top-34;
  }
}
function previewVisit(id,branch){
  mapOffset=overlay.querySelector('.scroll').scrollTop;
  const prefix=data.answers.slice(0,pages[data.index].step);
  visit={id,branch,fixed:prefix.length,plan:planVisit(id,branch,prefix,data.legacy)};
  showVisit();
}
function showVisit(){
  const {id,branch,plan,fixed}=visit;
  const s=mapStop(id);
  const rows=plan.prior.slice(fixed);
  const first=route(plan.answers,plan.legacy)[plan.index];
  const face=branch<0?(sideStops[id]?first.face:s.art):id==='film'&&branch===1?8:first.face;
  const destination=id==='lift'?first.place+'修罗场':branch>=0&&id==='pursuit'&&branch===0?'我自己的十分钟':
    branch>=0&&id==='chat'&&branch===8?'关灯睡觉':branch<0?s.place:s.id==='night'||s.id==='bell'?s.labels[branch]+' · '+cast[face]:
    s.id==='pier'||(s.id==='mic'&&branch===3)?s.labels[branch]:s.place+' · '+cast[face];
  const label=id==='lift'?first.rivals.map(i=>cast[i]).join(' × '):branch<0?s.title:id==='pursuit'&&branch>0?STORY.dates[cast[face]][1]:
    id==='dance'?STORY.duels[plan.prior.filter(p=>p.stop==='dinner')[0].options.join(' × ')][0]:
    id==='chat'&&branch<8?'打开和'+cast[face]+'的对话框':plan.selected;
  const edits=rows.map(p=>{
    const answer=plan.answers[p.step];
    const stop=mapStop(p.stop);
    const line=p.options[answer];
    return btn('editPlan:'+p.step,'<span><small>'+stop.time+'　'+p.text+'</small>'+line+'</span>','pick');
  }).join('');
  const carried=plan.prior.length-rows.length;
  const desc=(visit.pair?'从抵岛重排前情。':'')+(visit.changed?'前情已变，请进场重新选择。':'')+(carried?'沿用本局前 '+carried+' 次选择。':'')+
    (rows.length?'以下 '+rows.length+' 项前情为推荐选择，点开可改。':'')+
    (id==='invite'?'邀约结果由前情决定。':'');
  const castIds=visit.pair?route(plan.answers,plan.legacy).filter(p=>p.stop===id && p.options)[0].faces.filter(i=>i<8):[];
  const picture=castIds.length===2?'<section class="pair-preview">'+castIds.map(i=>'<img src="'+image(i)+'" alt="'+cast[i]+'">').join('')+'</section>':
    '<img src="'+image(face)+'" alt="">';
  sheet('前往剧情','<div class="trip">'+picture+
    '<div><small>'+mapDays[s.day]+'　'+s.time+'</small><h3>'+(castIds.length===2?castIds.map(i=>cast[i]).join(' × '):destination)+'</h3><p>'+label+'</p></div></div>'+
    (desc?'<p class="sub">'+desc+'</p>':'')+'<div class="prior">'+edits+'</div>'+
    (data.started?'<p class="sub">地图会保留跳转前的进度，直到下次跳转。</p>':''),'mapBack');
  overlay.insertAdjacentHTML('beforeend','<div class="depart">'+btn('mapBack','返回地图')+
    btn('depart',branch<0?'从这里开始':'进入这条分支','cta')+'</div>');
}
function editPlan(step){
  const plan=visit.plan;
  const p=plan.prior[step];
  const path=route(plan.answers,plan.legacy);
  const preceding=path[path.findIndex(page=>page.options&&page.step===step)-1];
  const lines=p.options.map((line,i)=>btn('planChoice:'+step+':'+i,
    '<span>'+line+(p.details?'<small>'+p.details[i]+'</small>':'')+'</span>',
    'pick'+(plan.answers[step]===i?' taken':''))).join('');
  sheet('调整前情','<div class="kicker">'+mapStop(p.stop).place+'</div><p class="read">'+preceding.text+'</p>'+
    '<h3 class="prompt">'+p.text+'</h3><div class="options">'+lines+'</div>'+
    '<p class="sub">更改后会按新路线重新推荐后面的选择。</p>','planBack');
}
function handleMap(act,arg,choice){
  switch(act){
    case 'map':mapView();break;
    case 'day':mapView(+arg);break;
    case 'mapBack':mapView(mapDay,true);break;
    case 'choosePair':
      draftPair=[];choosePair();break;
    case 'partner':{
      const id=Number(arg);
      if(draftPair.includes(id))draftPair=draftPair.filter(n=>n!==id);
      else if(draftPair.length<2)draftPair.push(id);
      else {tip('先点一下要换掉的人');break;}
      draftPair.sort((a,b)=>a-b);
      choosePair();break;
    }
    case 'usePair':shortcut=draftPair.slice();mapView(1);break;
    case 'pair':{
      mapOffset=overlay.querySelector('.scroll').scrollTop;
      // Re-enter via normal decisions, keeping the whole recommendation editable.
      const plan=pairVisit(arg,shortcut);
      visit={id:arg,branch:-1,fixed:0,plan,pair:true};
      showVisit();break;
    }
    case 'visit':previewVisit(arg,+choice);break;
    case 'depart':enterPosition(Object.assign({started:true},visit.plan));break;
    case 'restore':enterPosition(data.previous);break;
    case 'editPlan':editPlan(+arg);break;
    case 'planBack':showVisit();break;
    case 'planChoice':{
      const prefix=visit.plan.answers.slice(0,+arg).concat(+choice);
      if(['dance','dinner','pursuit'].includes(visit.id)&&visit.branch>=0){
        visit.branch=-1;
        visit.changed=true;
      }
      visit.plan=planVisit(visit.id,visit.branch,prefix,visit.plan.legacy);
      showVisit();break;
    }
  }
}

function journal(){
  const clues=[],choices=[];
  const visited=pages.slice(0,data.index+1);
  visited.forEach((page,i)=>{
    if(page.clue && clues.indexOf(page.clue)<0) clues.push(page.clue);
    if(!page.options || i===data.index)return;
    const n=data.answers[page.step];
    const who=page.stop==='invite' && page.faces?cast[page.faces[n]]+' · ':'';
    const selected=who+page.options[n];
    const face=page.faces?page.faces[n]:page.face;
    const label=page.thread?cast[page.face]+' · '+page.text:page.scene===1?'码头连拍':page.text==='我怎么回应？'?chapter(page)+' · '+cast[face]:page.text;
    choices.push(btn('jump:'+i,'<img alt="" src="'+image(face)+'"><span><small>'+
      (page.step<9?'0':'')+(page.step+1)+'　'+label+'</small>'+selected+'</span>','pick record'));
  });
  let note='';
  if(visited.some(p=>p.memo)){
    const evidence=clues.filter(c=>c!=='钥匙');
    const found=visited.some(p=>p.scene===10);
    const status=found?'已相认':evidence.length+' / 2';
    note='<section class="paper"><h3>十七号的线索 <small>'+status+'</small></h3>'+
      evidence.map(c=>'<p>'+STORY.hints[c][2]+'</p>').join('')+
      (evidence.length<2?'<p>同一条线索只算一次，还可以换个方向找。</p>':'')+
      (clues.includes('钥匙')?'<p class="promise">'+STORY.hints['钥匙'][2]+'</p>':'')+'</section>';
  }
  sheet('回看选择',btn('map',icon('map')+' 按时间和地点选剧情','pick map-link')+(data.returnTo!==undefined?btn('resume','不改了，回到刚才','pick'):'')+note+(choices.length?
    '<p class="sub">点一项回到当时。改选会重写后续剧情，保留已收藏的结局和相纸。</p>'+
    choices.reverse().join(''):'<p class="read">做出第一次选择后，就能在这里回看。</p>'));
}
function inscription(id,k){
  return '<div class="writing">'+STORY.backs[N[id]][k]+'<p>—— '+N[id]+'</p></div>';
}
function gallery(){
  sheet('人物册','<p class="sub">♥ 本局亲密度 · 满分 100。回看时显示当时的数值。即使满分，他也有自己的底线。</p><div class="album">'+ages.map((a,i)=>btn('profile:'+i,'<img alt="" src="'+image(i)+'">'+heart(i)+'<span>'+N[i]+'<small>'+a+' 岁 · '+jobs[i]+'</small></span>','photo')).join('')+'</div>');
}
function profile(i){
  const moods=['初见','心动','吃醋'].map((name,k)=>btn('mood:'+k,name,k?'':'active')).join('');
  sheet('赴约的人','<div class="profile" data-person="'+i+'"><div class="profile-art"><img alt="'+N[i]+'" src="'+image(i)+'">'+btn('near:'+i,'♡ 靠近他','circle')+'</div><div class="moods">'+moods+'</div><div class="bio"><h2>'+N[i]+heart(i)+'<small>'+ages[i]+' 岁 · '+jobs[i]+'</small></h2><p>'+bios[i]+'</p></div></div>'+
    '<div class="nav">'+btn('profile:'+((i+7)%8),icon('back')+'上一位')+btn('cast','全部人物')+btn('profile:'+((i+1)%8),'下一位'+icon('next'))+'</div>','cast');
}
function hasPhoto(c){
  return c==='E17'?data.snow:data.found[endingCode(c)]!==undefined;
}
function album(){
  const total=Object.keys(DATES).filter(hasPhoto).length;
  const dates=btn('dates',icon('picture')+' 约会相册 · '+total+' / 9','pick open-dates');
  const count=Object.keys(data.prints).reduce((n,i)=>n+Number(!!(data.prints[i]&1))+Number(!!(data.prints[i]&2)),0);
  const prints=btn('prints','相纸背面 · '+count+' / 16','pick');
  sheet('结局簿 · '+Object.keys(data.found).length+' / 10',crown(conquered(data.found))+dates+prints+Object.keys(STORY.endings).sort().map(function(c){
    const num='<span class="number">'+c+'</span>';
    if(data.found[c]===undefined)return '<div class="pick lock">'+num+'未解锁</div>';
    return btn('ending:'+c,num+STORY.endings[c][0],'pick');
  }).join(''));
}
function dateAlbum(){
  const cards=Object.keys(DATES).map(function(c){
    const entry=DATES[c];
    if(!hasPhoto(c))
      return '<div class="sealed">'+icon('picture')+'<span>'+(c==='E17'?'隐藏':N[entry[0]])+' · 未解锁</span></div>';
    return btn('memory:'+c,'<img alt="" src="'+image(dateArt(c))+'"><span>'+N[entry[0]]+'<small>'+entry[1]+'</small></span>','photo');
  });
  sheet('约会相册','<div class="album">'+cards.join('')+'</div>','album');
}
function readEnding(code){
  if(data.found[code]===undefined)return;
  const photos=Object.keys(DATES).filter(c=>endingCode(c)===code && hasPhoto(c));
  const still=c=>btn('memory:'+c,'<img src="'+image(dateArt(c))+'" alt="查看约会插画">','still');
  const bonus=photos.length>1?'<h3>彩蛋 · 亮灯以后</h3>'+still('E17')+'<div class="read">'+STORY.snow+'</div>':'';
  sheet(STORY.endings[code][0],(photos.length?still(photos[0]):'')+'<div class="read">'+STORY.endings[code][1]+'</div>'+bonus,'album');
}
function enlarge(src,title){
  const zoom=by('zoom');
  zoom.innerHTML='<button data-act="shrink" aria-label="收起全图"><img alt="'+title+'" src="'+src+'"><span>'+title+'　·　轻触返回</span></button>';
  zoom.hidden=false;
}
function jump(index){
  if(index>data.index && pages[index].thread && !pages[data.index].thread)sound('chat');
  const from=data.index;
  data.index=index;
  draw();
  if(index>from&&feed.events.some(e=>!e.read&&e.i>from&&e.active))sound('chat');
}
function rewind(){
  let i=data.index-1;
  while(i>0&&!pages[i].options)i--;
  jump(Math.max(0,i));
}
game.addEventListener('click',function(e){
  const el=e.target.closest('[data-act]');
  if(!el||loading)return;
  const parts=el.dataset.act.split(':'), act=parts[0], arg=parts[1];
  const p=pages[data.index];
  switch(act){
    case 'near':{
      const dated=arg==='date',id=dated?p.face:+arg;
      by('toast').hidden=true;
      closeup=openCloseup(id,dated,{panel:overlay,btn,image,icon,cast,heart,sound,visited:!!data.games.touch,award(choice){
        if(!p.near||data.games.touch)return 0;
        const before=score(id,p);
        data.games.touch={id,index:data.index,choice};
        refreshFeed();
        save();
        return score(id,p)-before;
      }});
      break;
    }
    case 'leaveDate':closeup.stop();closeup=null;draw();break;
    case 'inbox':mapLetter='';inbox();break;
    case 'dm':letterView(+arg);break;
    case 'letter':case 'sceneMail':case 'mailMap':case 'send':case 'decline':case 'revisitMail':handleLetter(act,arg,+parts[2]);break;
    case 'arcade':play.hub();break;
    case 'mate':play.hub(+arg);break;
    case 'practice':play.open(arg);break;
    case 'challenge':challenge(p,+arg);break;
    case 'sound':
      data.muted=!data.muted;
      if(output)output.gain.value=data.muted?0:1;
      game.querySelectorAll('.sound').forEach(b=>b.textContent=soundLabel());
      sound('chat');
      save();
      break;
    case 'again':play.replay();break;
    case 'quit':play.quit();break;
    case 'home': home();break;
    case 'close': overlay.hidden=true;break;
    case 'cast':gallery();break;
    case 'profile':if(closeup){closeup.stop();closeup=null;}profile(Number(arg));break;
    case 'album':album();break;
    case 'journal':journal();break;
    case 'jump':
      if(data.returnTo===undefined)data.returnTo=data.index;
      jump(Number(arg));break;
    case 'resume':{
      const index=data.returnTo;
      delete data.returnTo;
      if(pages[index])jump(index);
      break;
    }
    case 'flip':
      sheet('相纸背面','<div class="print"><img alt="" src="'+image('moments/'+p.face+'-booth')+'">'+inscription(p.face,p.print)+'</div>'+btn('close','收好相纸','cta'));break;
    case 'prints':{
      let rows='';
      ages.forEach((_,i)=>{
        for(let k=0;k<2;k++){
          if(data.prints[i]&(1<<k))rows+='<section class="paper">'+inscription(i,k)+'</section>';
        }
      });
      sheet('相纸背面','<p class="sub">照相亭倒计时里，换一个动作，就能读到他当时的另一句心里话。抵达结局后收藏。</p>'+rows,'album');break;
    }
    case 'ending':readEnding(arg);break;
    case 'dates':dateAlbum();break;
    case 'memory':
      if(hasPhoto(arg))enlarge(image(dateArt(arg)),DATES[arg][1]);
      break;
    case 'enlarge':enlarge(image(currentArt),p.cg?DATES[p.cg][1]:cast[p.face]+'的照相亭');break;
    case 'shrink':by('zoom').hidden=true;by('zoom').innerHTML='';break;
    case 'mood':{
      const view=overlay.querySelector('.profile');
      const id=view.dataset.person;
      view.querySelector('img').src=image(arg==='0'?id:'moments/'+id+(arg==='1'?'-warm':'-hurt'));
      Array.prototype.forEach.call(view.querySelectorAll('.moods button'),b=>b.classList.toggle('active',b===el));
      break;
    }
    case 'menu':
      sheet('婚礼请关麦',links()+btn('arcade','婚礼小游戏','pick')+btn('journal','回看选择与线索','pick')+btn('home','返回封面','pick')+btn('rewind','回到上一选择','pick')+
        btn('reset','从头开始','pick')+'<p class="sub">'+(storeOK?'本机自动存档':'仅保留本次打开的进度')+' · 可随时返回重选</p>');break;
    case 'reset': sheet('重新开麦？','<p class="read">将从第一幕开始，保留已解锁的结局。</p>'+btn('fresh','重新开始','cta'));break;
    case 'fresh':data.mail={};data.games={};delete data.previous;delete data.returnTo;data.legacy=false;data.answers=[];pages=route([]);data.index=0;draw();break;
    case 'start':data.started=true;draw();break;
    case 'rewind':rewind();break;
    case 'back':jump(Math.max(0,data.index-1));break;
    case 'next':if(data.index+1<pages.length)jump(data.index+1);break;
    case 'skip':{
      let i=data.index;
      while(i<pages.length-1&&!pages[i].options&&(i===data.index||!pages[i].mini))i++;
      jump(i);break;
    }
    case 'invite':{
      const last=feed.events.slice().reverse().find(e=>e.id===+arg&&e.choice<2);
      const pending=feed.events.find(e=>e.id===+arg&&e.kind==='public'&&e.active);
      sheet(cast[Number(arg)]+'　♥ '+score(Number(arg),p),'<div class="profile"><img alt="" src="'+image(arg)+'"><div class="bio">'+
        (pending?'<div class="recall">他刚发来的私信<br>'+pending.line+'</div>':'')+
        (last?'<div class="recall">'+(last.choice===0?'他来见我的时候<br>'+last.meet:'我还记得他回的那句<br>'+last.reply)+'</div>':'')+
        (memory(+arg)?'<div class="recall">他悄悄发来的消息<br>'+memory(+arg)+'</div>':'')+
        (p.details[arg]?'<div class="recall">我记得那一刻<br>'+p.details[arg]+'</div>':'')+'<p>'+p.options[arg]+'</p></div></div><div class="nav">'+btn('close','再想想')+btn('pick:'+arg,'向'+cast[arg]+'开口 '+icon('next'))+'</div>');
      break;}
    case 'pick':
      delete data.returnTo;
      data.mail=keepMail(pages,data.index,data.answers);
      data.games=carry(pages,data.index);
      data.answers=data.answers.slice(0,p.step).concat(Number(arg));
      if(p.step===0)data.legacy=false;
      pages=route(data.answers,data.legacy);
      jump(data.index+1);break;
    default:handleMap(act,arg,parts[2]);break;
  }
});
window.addEventListener('resize',measure);
launch();
})();
