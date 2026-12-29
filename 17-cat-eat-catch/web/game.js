(() => {
  'use strict';
  const C = window.Cases;
  const $ = id => document.getElementById(id);
  const game = $('game'), clock = $('time'), pepper = $('sneeze');
  const cats=[];
  let progress, rating=0, windowInfo;
  const noteImages={chefs:'assets/chefs.webp',shops:'assets/shops.webp',harbor:'assets/harbor.webp',treats:'assets/treats.webp',bistro:'assets/bistro.webp'};
  let scene, info, picks, past, open, revealed, sound = true, hold, mistakes;
  const clips={
    curious:'assets/curious.mp3',soft:'assets/soft.mp3',startled:'assets/startled.mp3',
    protest:'assets/protest.mp3',caught:'assets/caught.mp3',relief:'assets/relief.mp3'
  };
  const voice=new Audio();
  function meow(mood='curious') {
    if(!sound) return;
    voice.pause();
    voice.src=clips[mood];
    voice.play().catch(()=>{});
  }
  function fit() {
    const scale=Math.min($('stage').clientWidth/390,$('stage').clientHeight/655);
    if(!scale) return;
    const height=Math.min(886,$('stage').clientHeight/scale);
    const mini=!!(window.xhs && window.xhs.miniTool);
    game.classList.toggle('mini',mini);
    const menus=windowInfo && windowInfo.menuButtons;
    const top=menus?['capsule','back','me','share'].reduce((v,k)=>Math.max(v,menus[k] && menus[k].bottom || 0),0):0;
    const reserve=mini?Math.max(0,(top||90)-$('stage').offsetTop)/scale:0;
    // Extend the scenery into the insets and any letterbox space on tall phones.
    const extra=($('stage').clientHeight/scale-height)/2;
    const topInset=$('stage').offsetTop;
    const topBleed=topInset/scale+extra;
    const bottomBleed=Math.max(0,(innerHeight-topInset-$('stage').clientHeight)/scale+extra);
    game.style.top=(innerHeight/2-topInset)+'px';
    game.style.paddingTop=(topBleed+reserve)+'px';
    game.style.setProperty('--bottom',bottomBleed+'px');
    game.classList.toggle('compact',height-reserve<650);
    const t=(height-655)/231;
    game.style.height=(height+topBleed+bottomBleed)+'px';
    game.style.transform='translate(-50%,-50%) scale('+scale+')';
    game.style.setProperty('--header',63+t*21+'px');
    game.style.setProperty('--ticket',76+t*15+'px');
    game.style.setProperty('--footer',96+t*16+'px');
  }
  function sizeCats(){
    const row=$('back');
    if(row.clientHeight) game.style.setProperty('--size',Math.min(164,row.clientHeight-(game.classList.contains('compact')?71:81))+'px');
  }
  function resize(){fit();sizeCats();}
  window.addEventListener('resize',resize);
  if(window.ResizeObserver) new ResizeObserver(resize).observe($('stage'));
  fit();

  const stain = '<svg viewBox="0 0 40 30" class="stain" aria-hidden="true"><path d="M2 12Q3 5 10 8Q13 -2 20 5Q30 1 31 11C40 9 41 21 33 21Q32 30 25 25Q20 30 17 22Q8 25 9 18Q1 19 2 12Z"/><circle cx="13" cy="13" r="3.2"/><circle cx="25" cy="17" r="3"/><circle cx="21" cy="9" r="1.5"/><ellipse cx="10" cy="12" rx="4.5" ry="8" transform="rotate(38 10 12)"/><ellipse cx="24" cy="10" rx="8" ry="4.5" transform="rotate(30 24 10)"/><ellipse cx="21" cy="21" rx="8" ry="4.5" transform="rotate(-30 21 21)"/></svg>';
  C.names.forEach((name,id)=>{
    const cat=document.createElement('button');
    cat.className='cat';
    cat.dataset.id=name;
    cat.style.setProperty('--x',id%3*50+'%');
    cat.style.setProperty('--y',id<3?'0%':'100%');
    cat.style.setProperty('--offset',[-7,-2,7,-9,-2,7][id]+'%');
    cat.style.setProperty('--mouth',[40,42,43,39,41,43][id]+'%');
    cat.style.setProperty('--delay',(-id*.52)+'s');
    cat.innerHTML='<span class="body"><i class="coat"></i>'+stain+
      '<span class="stash"></span><i class="flag"><svg><use href="#check"/></svg></i></span><span class="name">'+name+'</span><span class="claim"></span>';
    cat.onclick=()=>choose(id);
    cats.push(cat);
  });

  function food(el,n) {
    el.classList.toggle('bistro',info.shop>=3);
    el.style.backgroundPosition=(n%3)*50+'% '+(info.shop%3)*50+'%';
  }
  function begin(index) {
    if(!progress.unlocked(index)) return;
    scene=C.create(index);
    rating=0;
    $('back').textContent=$('front').textContent='';
    info=C.cases[index];
    game.classList.remove('n3','n4','n5','n6');
    game.classList.add('n'+info.n);
    $('front').hidden=info.n===3;
    $('story').textContent=info.story;
    $('lineup').setAttribute('aria-label','现场的 '+info.n+' 只猫');
    past=open=revealed=false;
    mistakes=0;
    picks=[];
    $('play').hidden=false;
    $('verdict').hidden=true;
    game.classList.toggle('rice',info.mark==='米粒');
    game.classList.toggle('hats',!!info.hidden);
    $('shop').classList.toggle('harbor',info.shop>=3);
    $('shop').style.backgroundPosition=(info.shop%3)*50+'% center';
    $('number').textContent='第 '+(index+1)+' 关';
    $('missing').textContent=info.dish+'失踪了';
    $('clue').textContent=info.clue;
    $('clue').style.fontSize=Math.min(21,Math.floor(243/info.clue.length))+'px';
    $('evidence').textContent='';
    const facts=C.observations(scene);
    $('evidence').classList.toggle('dense',facts.length>1 && !info.pair);
    for(const {label,ids} of facts){
      const line=document.createElement('span');
      line.textContent=label+'：'+ids.map(id=>C.names[id]).join(' ');
      $('evidence').appendChild(line);
    }
    for(const claim of scene.claims) cats[claim.speaker].querySelector('.claim').textContent=claim.text;
    food($('food'),1);
    const [frost,crumb]=info.colors||[];
    game.style.setProperty('--frost',frost||'white');
    game.style.setProperty('--crumb',crumb||'red');
    render();sizeCats();
  }
  function hint() {
    $('instruction').textContent=past?'案发前的旧照 · 记录和口供以案发后为准':
      picks.length ? (picks.length<required()?'已选 '+C.label(picks)+'，再选一只同伙':'点已选的猫可取消，点「指认」提交'):
      info.n===3?'点猫咪或口供，选出说谎的猫':info.story;
  }
  function required(){return info.pair?2:1;}
  function render() {
    const photo=past?scene.before:scene.after;
    const truth=revealed?C.solve(scene)[0]:[];
    game.classList.toggle('past',past);
    game.classList.toggle('open',open);
    game.classList.toggle('revealed',revealed);
    $('when').hidden=!revealed;
    $('when').textContent=rating===3?'金爪奖':'已结案';
    $('rule').textContent=info.pair?'两只同伙说谎，其余说真话':'只有偷吃的那只说谎';
    $('notes').textContent=revealed?'看复盘':'口供簿';
    clock.hidden=revealed;
    clock.querySelector('span').textContent=past?'回现场':'看旧照';
    pepper.hidden=!info.hidden;
    pepper.setAttribute('aria-pressed',String(open));
    pepper.querySelector('span').textContent=open?'收帽子':'撒胡椒';
    const ready=picks.length===required();
    $('accuse').querySelector('span').textContent=past?'返回现场':ready?'指认 '+C.label(picks):info.pair?'选出两只同伙':'点选嫌疑猫';
    $('accuse').disabled=!past && !ready;
    const cols=C.width(info.n);
    photo.seats.forEach((id,i)=>{
      const cat=cats[id], marked=photo.face[id], hasItem=photo.hat[id];
      const row=$(i<cols?'back':'front');
      if(row.children[i%cols]!==cat) row.insertBefore(cat,row.children[i%cols]||null);
      cat.classList.toggle('selected',!revealed && picks.includes(id));
      cat.classList.toggle('culprit',truth.includes(id));
      cat.setAttribute('aria-pressed',String(picks.includes(id)));
      cat.setAttribute('aria-label',C.names[id]+(marked?'，嘴边有'+info.mark:'')+
        (open?(hasItem?'，帽里有'+info.hidden:'，空帽子'):'')+'说，'+scene.claims[id].text);
      cat.disabled=revealed || past;
      cat.querySelector('.stain').toggleAttribute('hidden',!marked);
      const stash=cat.querySelector('.stash');
      if(open && hasItem && !stash.firstChild) {
        const item=document.createElement('i');
        item.className=info.hidden==='竹签'?'stick':'item';
        if(info.hidden!=='竹签') food(item,[1,5].includes(info.shop)?0:2);
        stash.append(item);
      } else if(!hasItem || !open) stash.textContent='';
    });
    hint();
  }
  function choose(id) {
    if(revealed || hold || past) return;
    meow(picks.includes(id)?'soft':'curious');
    if(picks.includes(id)) picks=picks.filter(p=>p!==id);
    else {
      if(picks.length===required()) picks.shift();
      picks.push(id);
    }
    render();
  }
  // Tap switches the picture. Holding previews the opposite picture until release.
  clock.onpointerdown=e=>{
    if(e.button!==0 || hold) return;
    clock.setPointerCapture(e.pointerId);
    hold={id:e.pointerId,was:past,start:performance.now()};
    past=!past; render();
  };
  function release(e) {
    if(!hold || e.pointerId!==hold.id) return;
    if(e.type!=='pointerup'||performance.now()-hold.start>=320) past=hold.was;
    hold=null;
    render();
  }
  clock.onpointerup=clock.onpointercancel=clock.onlostpointercapture=release;
  clock.onclick=e=>{if(!e.detail && !hold){past=!past;render();}};
  pepper.onclick=()=>{
    open=!open;
    render();
    if(!open) return;
    meow('startled');
    if(cats[0].animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cats.forEach((cat,id)=>cat.animate([
        {transform:'translateY(0)'},{transform:'translateY(4px) rotate(3deg)'},
        {transform:'translateY(-9px) rotate(-4deg)'},{transform:'translateY(0)'}
      ],{duration:350,delay:id*29}));
    }
  };
  $('accuse').onclick=()=>{
    if(revealed || hold) return;
    if(past){past=false;render();return;}
    if(picks.length!==required()) return;
    rating=C.rate(scene,picks,mistakes);
    if(!rating){
      mistakes++;
      picks=[];
      render();meow('protest');
      popup('再查查，店长！','「冤枉喵！」证据对不上。'+(info.pair?'两只同伙都说了假话。':'偷吃的猫说了假话。')+'有猫偷偷松了口气。','继续推理',()=>meow('relief'));
      return;
    }
    progress.complete(scene.index,rating);
    revealed=true;
    open=!!info.hidden;
    const {truth,lie}=C.explain(scene);

    $('play').hidden=true;
    $('verdict').hidden=false;
    $('outcome').textContent='抓到了！'+C.label(truth);
    $('reason').textContent=info.pair?'这两只都在说谎。点「看复盘」核对口供。':
      lie+' 这句是假话。';
    $('next').textContent=scene.index===C.cases.length-1?'查看成绩':'下一关';
    $('missing').textContent=C.label(truth)+'的狡辩';
    $('clue').textContent='“'+info.excuse+'”';
    $('clue').style.fontSize='15px';
    meow('caught');
    render();
  };
  $('notes').onclick=()=>{
    popup(revealed?'案情复盘':'口供簿','',revealed?'知道了':'继续查案');
    const book=$('message');
    book.className='book';
    const details=revealed?C.explain(scene):null;
    for(const id of scene.after.seats) {
      const row=document.createElement('p'),name=document.createElement('b');
      name.textContent=C.names[id];
      const lie=revealed && details.truth.includes(id);
      row.className=lie?'false':'';
      row.append(name,(lie?'【假】':'')+scene.claims[id].text);
      book.append(row);
    }
    const extra=document.createElement('small');
    extra.textContent=revealed?info.clue+'。\n'+details.report.join('\n'):
      (info.pair?'两只同伙说假话，其余猫说真话。':'一只偷吃的猫说假话，其余猫说真话。')+
      '\n'+info.clue+'。\n'+Array.from($('evidence').children,line=>line.textContent).join(' · ');
    book.append(extra);
    book.scrollTop=0;
  };
  function popup(title,message,button,action) {
    $('title').textContent=title;
    $('message').className='';
    $('message').scrollTop=0;
    $('message').textContent=message;
    $('ok').textContent=button;
    $('modal').hidden=false;
    for (const el of game.children) if(el!==$('modal')) el.inert=true;
    $('ok').onclick=()=>{
      $('modal').hidden=true;
      for (const el of game.children) el.inert=false;
      if(action) action();
    };
    $('ok').focus({preventScroll:true});
  }
  function levels() {
    popup('选关 · 已破 '+progress.items.length+' / 50','', '返回现场');
    const book=$('message');
    book.className='levels';
    const legend=document.createElement('p');
    legend.textContent=progress.local?'金色为金爪奖，灰色关卡待解锁':'当前仅本次试玩保留进度';
    book.appendChild(legend);
    C.cases.forEach((level,i)=>{
      const b=document.createElement('button');
      b.textContent=i+1;
      b.disabled=!progress.unlocked(i);
      b.className=progress.items[i]===3?'medal':progress.items[i]?'passed':'';
      if(scene.index===i) b.classList.add('here');
      b.setAttribute('aria-label','第'+(i+1)+'关');
      b.onclick=()=>{ $('ok').click(); if(scene.index!==i || revealed) begin(i); };
      book.appendChild(b);
    });
    book.scrollTop=Math.max(0,Math.floor(scene.index/5)*41-170);
  }
  $('number').onclick=levels;
  $('next').onclick=()=>{
    if(scene.index+1<C.cases.length) return begin(scene.index+1);
    const count=progress.items.filter(r=>r===3).length;
    popup('50 关全部告破！','六只猫一致决定，下次聚餐一定要邀请你。\n\n共获得 '+count+' 枚金爪奖。可以回到任意一关，挑战一次指认成功。','回到选关',levels);
  };
  $('help').onclick=()=>popup('店长查案手册',
    '前 30 关一只偷吃，从第 31 关起有两只同伙。偷吃的一定说假话，其他猫一定说真话。\n\n题面已列出照片中的关键变化。想核对时，点「看旧照」或长按回看。撒胡椒能看到帽里藏的东西。\n\n点猫咪或口供选中，再点可取消。确认指认后，答对开下一关。本轮第一次就答对可获金爪奖。点关号可以重玩。\n\n「发笔记」会带上本关全部口供和线索，邀请朋友推理。','继续查案');
  const api=window.xhs && window.xhs.miniTool;
  let shareId=0;
  $('share').onclick=async()=>{
    const turn=++shareId;
    const board=CatNote.capture(game,scene),n=board.note;
    const native=api && typeof api.postNote==='function';
    popup('分享第 '+n.num+' 关','', '返回游戏',()=>{shareId++;});
    const el=$('message');
    el.className='preview';
    const canvas=document.createElement('canvas'),copy=document.createElement('textarea');
    const zoom=document.createElement('button');
    zoom.className='zoom';
    zoom.setAttribute('aria-label','放大查看本关题面');
    zoom.setAttribute('aria-expanded','false');
    zoom.appendChild(canvas);
    zoom.onclick=()=>{
      const large=zoom.classList.toggle('large');
      zoom.setAttribute('aria-expanded',String(large));
      zoom.setAttribute('aria-label',large?'缩小题面':'放大查看本关题面');
      el.scrollTop=0;
    };
    copy.readOnly=true;
    copy.value=n.title+'\n\n'+n.content;
    copy.setAttribute('aria-label','笔记标题和正文');
    const hint=document.createElement('p');
    hint.textContent='正在制作本关配图…';
    el.append(zoom,copy,hint);
    el.scrollTop=0;
    const send=document.createElement('button');
    send.className='key gold';
    send.textContent='去小红书写笔记';
    send.disabled=true;
    send.id='send';
    send.hidden=!native;
    el.after(send);
    const close=$('ok').onclick;
    $('ok').onclick=()=>{send.remove();close();};
    try {
      const data=await CatNote.draw(canvas,board,noteImages);
      if(shareId!==turn) return;
      hint.textContent=native?'已含全部线索和口供，不含答案。发布前可编辑。':'可选中正文复制，在小红书内可带图写笔记。';
      send.disabled=false;
      send.onclick=async()=>{
        send.disabled=true;
        try {
          await CatNote.send(api,n,data);
          hint.textContent='请在小红书编辑页确认，或返回继续游戏。';
        } catch(e) {
          hint.textContent='未打开编辑页。图文已保留，可以重试。';
        } finally {send.disabled=false;}
      };
    } catch(e){zoom.hidden=true;hint.textContent='图片生成失败，文案已保留，请重试。';}
  };
  $('audio').onclick=()=>{
    sound=!sound;
    $('audio').classList.toggle('muted',!sound);
    $('audio').setAttribute('aria-label',sound?'关闭声音':'打开声音');
    if(sound) meow(); else voice.pause();
  };
  async function start(){
    game.style.visibility='hidden';
    progress=await CatProgress.open(window.xhs,C.cases.length,window.catOffline);
    begin(Math.min(progress.items.length,C.cases.length-1));
    game.style.visibility='visible';
    if(progress.version>=9490 && api && typeof api.getWindowInfo==='function'){
      try{windowInfo=await api.getWindowInfo();fit();sizeCats();}catch(e){}
    }
  }
  start();
})();
