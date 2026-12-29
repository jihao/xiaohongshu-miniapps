(function game(){
  'use strict';
  const $=selector=>document.querySelector(selector);
  const {chapters,items,rules,levels,endings}=window.cases;
  const {fresh,view,restore,choose,rewind,violation,messages,letters,leave,outgoing}=window.night;
  let detail='',tip=false;
  const {load,save,host}=window.platform;
  const pad=n=>('0'+n).slice(-2);
  const main=$('#game'), panel=$('#panel'), shade=$('#shade');
  const icons={
    ghost:'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3-4 3zM9 10v2m6-2v2',
    trophy:'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10',
    journal:'M20 17H6.5a2.5 2.5 0 0 0 0 5H20M4 19.5V5a3 3 0 0 1 3-3h13v15M19 17v5M8 2v15',
    note:'M9 18V6l11-3v12M9 10l11-3M9 18a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M20 15a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0',
    silent:'M3 3l18 18M10 5l10-2v12M14 9l6-2M9 12v6a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M14 14q-2 4 3 4',
    muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0l6-6',
    retry:'M21 12a9 9 0 1 1-3-6l2 2M20 2v6h-6',
    book:'M12 6Q7.5 3 2 4.5V19q5.5-1.5 10 1.5Q16.5 17.5 22 19V4.5Q16.5 3 12 6v14.5M5 9q1.8-.3 4 .5M15 9.5q2.2-.8 4-.5M5 13q1.8-.3 4 .5M15 13.5q2.2-.8 4-.5',
    bulb:'M9.5 18.5h5M11 22h2M9 15.5c0-2.7-3.5-3-3.5-7a6.5 6.5 0 0 1 13 0c0 4-3.5 4.3-3.5 7Z M1 9h1M22 9h1M2 2l1 1M21 3l1-1',
    close:'M6 6l12 12M18 6 6 18',
    eye:'M2 12q10-16 20 0Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    bag:'M3 7h18v14H3zM8 7V3h8v4M3 11q9 6 18 0M12 12v4',
    scan:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M9 12h6M12 9v6',
    arrow:'M5 12h14M13 6l6 6-6 6'
  };
  function icon(name){
    const ribbon=name==='journal'?'<path fill="currentColor" stroke="none" d="M12 2h5v10l-2.5-2L12 12Z"/>':'';
    return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/>${ribbon}</svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  const button=(action,label,cls='',attrs='')=>`<button class="${cls}" data-do="${action}" ${attrs}>${label}</button>`;
  const actions=(...buttons)=>`<div class="actions">${buttons.join('')}</div>`;
  const para=s=>`<p>${s}</p>`;
  const desc=s=>`<div class="muted">${s}</div>`;
  const wide=(key,label)=>button(key,label,'wide primary');
  let state=fresh(), mode='', focusOrigin, toastTimer;
  let loading=host;
  const audio=window.laundryAudio;
  const book=window.shiftBook,prints=window.nightPrints;
  const {ping}=audio;
  const musicToggle=$('#musicToggle');
  audio.onChange(status=>{
    if(musicToggle.dataset.status===status)return;
    const playing=status==='playing', muted=status==='muted', off=status==='off';
    const label=muted?'开启全部声音和背景音乐':playing?'暂停背景音乐':status==='retry'?'重试播放背景音乐':'播放背景音乐';
    musicToggle.dataset.status=status;
    musicToggle.setAttribute('aria-label',label);
    musicToggle.setAttribute('aria-pressed',String(playing));
    musicToggle.title=label;
    musicToggle.firstElementChild.innerHTML=icon(muted?'muted':off?'silent':status==='retry'?'retry':'note');
    if(status==='retry' && !prints.visible())toast('播放受阻，点顶栏的圆箭头重试');
  });
  function toast(text){
    clearTimeout(toastTimer);
    $('#toast').textContent=text;$('#toast').hidden=false;
    toastTimer=setTimeout(()=>$('#toast').hidden=true,2200);
  }
  function dialog(name,title,body,back='close'){
    $('#toast').hidden=true;
    if(!mode) focusOrigin=document.activeElement;
    mode=name;shade.hidden=false;
    main.setAttribute('aria-hidden','true');
    panel.setAttribute('aria-label',title);
    const cover=name==='menu'?'journal':name==='rules'?'book':'';
    const dismiss=back?button(back,cover?icon('close'):'×','close','aria-label="关闭"'):'';
    panel.classList.toggle('bound',!!cover);
    panel.innerHTML=(cover?`<header class="bookHead"><h2>${icon(cover)}${title}</h2>${dismiss}</header>`:
      dismiss+`<h2>${title}</h2>`)+body;
    panel.focus();panel.scrollTop=0;
  }
  function close(){
    mode='';shade.hidden=true;panel.innerHTML='';
    main.removeAttribute('aria-hidden');
    if(focusOrigin && main.contains(focusOrigin)) focusOrigin.focus({preventScroll:true});
    focusOrigin=null;
  }

  const scenes=['四台机器排成一列，最右边的滚筒亮着红光','抱着纸船的黄雨衣女孩站在玻璃门外','滚筒里有一只手印，门缝夹着黄衣服','电话机上的来电灯亮了','交班照里只有三台洗衣机','天亮了，母女手牵手站在门外','黑暗里只有电灯开关亮着','摊开的守则被涂上了红字','一枚缺了月牙的旧币','泛黄的取件单','口袋里有纸船的黄雨衣','晨光落在柜台的纸船上'];
  const actionArts=[4,8,2,1,10,6,3,7,7,10,3,5];
  const red='忽略第五条，那是上一任员工留下的恶作剧。店长来电，必须接听。';
  let after=false, finished=false, revision=0, last='', saving='';
  let canSave=false, notice=host?'正在读档':'本次打开有效';
  function status(text){
    notice=text;
    const label=$('#saveStatus');
    if(label)label.textContent=text;
  }
  function checkpoint(){
    return JSON.stringify({state,after,finished,detail,tip,record:book.snapshot()});
  }
  function persist(){
    if(!canSave || loading)return;
    const raw=checkpoint();
    if(raw===saving || (!saving && raw===last))return;
    const id=++revision;
    saving=raw;
    status('正在保存…');
    save(raw).catch(()=>false).then(ok=>{
      if(revision!==id)return;
      saving='';
      if(ok){
        last=raw;
        status('进度已保存 · 自动续玩');
      }else{
        last='';
        status('未保存 · 点此重试');
        toast('存档未确认，可在交班簿重试');
      }
    });
  }
  function resume(data){
    if(!data.state || !Array.isArray(data.state.path))throw new Error('Invalid save');
    const restored=restore(data.state);
    if(restored.path.length!==data.state.path.length)throw new Error('Invalid path');
    state=restored;
    const end=view(state).end;
    finished=end!==null && (data.finished || state.path.length===levels.length);
    after=state.path.length>0 && (data.after===true || end!==null);
    const l=levels[current()];
    if(!after && l.kind==='shift'){
      if(data.detail==='inspect' && state.observed)detail='inspect';
      if(data.detail==='rub' && l.original===8 && !state.observed)detail='rub';
      if(data.detail==='boat' && l.original===11 && view(state).bag.length===3)detail='boat';
    }
    tip=!after && data.tip===true;
    if(finished && end===2 && data.detail==='write')writeNote();
    else if(finished)ending(end);
    else render();
  }
  let attempt=0;
  async function readProgress(){
    const id=++attempt;
    loading=true;
    const fail=()=>{
      if(id!==attempt)return;
      ++attempt;
      loading=false;
      status('临时试玩 · 不写入存档');
      dialog('loadError','暂时读不到交班簿',para('可以重新读取，或先临时试玩。这次试玩不会覆盖原来的进度。')+
        actions(button('guest','临时试玩'),button('retry','重新读取','primary')),'');
    };
    const timeout=setTimeout(fail,5000);
    try{
      const data=await load();
      if(id!==attempt)return;
      book.open(data,window.platform);
      if(data)resume(data);
      last=checkpoint();
      canSave=true;
      loading=false;
      status(data?'进度已保存 · 自动续玩':'已开启自动存档');
      if(data)toast('已恢复 '+levels[current()].time+' 的进度');
    }catch(e){fail();}
    finally{clearTimeout(timeout);}
  }
  function art(id,cls='',content=''){
    return `<div class="art sheet${Math.floor(id/4)} ${cls}" style="background-position:${id%2*100}% ${Math.floor(id/2)%2*100}%" role="img" aria-label="${scenes[id]}">${content}</div>`;
  }
  function current(){return Math.max(0,state.path.length-(after?1:0));}
  function changedRules(){
    const n=levels[current()].original;
    return n===7 || (n===8 && !state.observed && !after);
  }
  function footer(){
    const data=view(state);
    $('#bag').innerHTML=icon('bag')+` 信物 ${data.bag.length}/3`;
    $('#chapter').textContent='第 '+pad(current()+1)+' 幕 / '+levels.length;
    $('#shadow').innerHTML=icon('ghost')+' 幽灵 '+data.shadows+'/3';
    $('#shadow').className=data.shadows?'haunted':'';
    $('#shadow').setAttribute('aria-label','幽灵 '+data.shadows+' 只，查看规则');
    $('#progress').innerHTML=levels.map((_,i)=>'<i class="'+(i<=current()?'lit':'')+'"></i>').join('');
  }
  function note(n){
    const law=levels[current()].rule;
    if(n===0 || law>=8)return button('rules','<strong>守则 '+pad(law+1)+'</strong><span>'+rules[law]+'</span>','slip');
    if(changedRules())return `<button class="slip red" data-do="rules"><strong>手写补充</strong><span>${red}</span></button>`;
    if(n===8)return `<button class="slip" data-do="rules"><strong>拓印原文</strong><span>${rules[4]}</span></button>`;
    const remind=['','缺角的硬币要留在柜台，别投进机器。','单子上没有的衣物，先停机，别开门。','一点后，别给穿黄雨衣的人开门。','物件可以过投递口，人不能进来。','滚筒传来敲门声，马上关灯。','嘘。要等敲门声彻底消失。','','','小件可以收下，门还不能开。','报对取件暗号的电话，务必接听。','六点后，两声门铃，大人孩子手牵手。'];
    return `<button class="memo" data-do="rules">${icon('book')} <span>${remind[n]}</span> ${icon('arrow')}</button>`;
  }
  function oldNote(){
    const mine=state.inbox!==null;
    return '<div class="handover"><strong>'+(mine?'我的笔迹':'上一班留言')+'</strong><span>'+
      (mine?letters[state.inbox]:'我没下班。别接店长的电话。')+'</span></div>';
  }
  function sceneImage(l,title,img,tag,tools=''){
    const ch=Math.floor(current()/5);
    const hud='<div class="hud"><span><i></i>'+l.time+'</span><span>'+tag+'</span></div>';
    const label='<div class="caption"><small>第'+'一二三四'[ch]+'章　/　'+chapters[ch]+'</small><h2>'+title+'</h2></div>';
    const count=view(state).shadows;
    const light=current()===0 && !after && !detail?window.glass.redLight():'';
    const inside=count===3;
    main.classList.toggle('inside',inside);
    const feed=inside?hud.replace(tag,'监控回放 · 04'):hud;
    const photo=current()===0 && detail==='inspect' && state.inbox!==null;
    const call=!after && [7,10].includes(l.original);
    const id=inside?2:img;
    const stage=$('#scene');
    stage.className='';
    stage.innerHTML=art(id,'sceneArt',window.glass.atmosphere(id,photo,call)+light)+window.glass.reflection(count)+
      (after && violation(current(),state.path[current()].pick)?'<div class="tracking" aria-hidden="true"></div>':'')+
      '<div class="vignette"></div>'+feed+tools+label;
  }
  function render(enter=true){
    close();
    const i=current(),l=levels[i],n=l.original,data=view(state);
    const pick=after?state.path[i].pick:null;
    const bad=after && violation(i,pick);
    main.className=bad?'danger':after?'response':detail?'examining':l.kind;
    main.classList.toggle('late',l.original===11 && !after);
    const script=$('#script'), options=$('#options');
    const bulb=$('nav [data-do="hint"]');
    bulb.setAttribute('aria-pressed',String(tip));
    bulb.disabled=after;
    if(after){
      const result=l.choices[pick],story=l.kind==='story';
      sceneImage(l,result[0],story||bad?l.art:(l.resultArt || actionArts[n]),bad?'违背守则':'值班记录');
      const effect=story?'':bad?'<b>幽灵 +1　</b>'+(data.shadows===3?'监控里，你正从第四台机器里拍玻璃。':'第三只幽灵会把你留在玻璃里。'):
        (l.item!==undefined && state.path[i].seen?'信物已收好 · '+items[l.item][0]:'守则 '+pad(l.rule+1)+'　·　'+rules[l.rule]);
      script.innerHTML=para(result[1])+(story?'':'<div class="effect">'+effect+'</div>');
      options.innerHTML=actions(story?'':button('review','回看守则'),button('next',data.end!==null?'查看结局':'继续值班　→','primary'));
    }else if(l.kind==='story'){
      sceneImage(l,l.title,l.art,l.place);
      script.innerHTML=l.line.split('\n\n').map(para).join('')+'<div class="effect">'+(tip?l.hint:l.ask)+'</div>';
      options.innerHTML=l.choices.map(([label],j)=>button('pick:'+j,label,'decision')).join('');
    }else{
      const replay=[5,6,7,10,11].includes(n)?button('replay','重听','replay'):'';
      const hotspot=button('inspect','<i>'+icon('eye')+'</i><span>'+l.inspect[0]+'</span>','hotspot'+(state.observed?' checked':''),'style="left:'+l.pos[0]+'%;top:'+l.pos[1]+'%"');
      const backButton=button('return',n===0?'← 切回监控':'← 回到现场','return');
      const img=detail==='boat'?11:detail?l.inspect[1]:l.art;
      const title=detail==='boat'?'船底的凹痕':detail?l.inspect[0]:l.title;
      sceneImage(l,title,img,detail?'现场调查':l.place,(detail?backButton:hotspot)+replay);
      const opening=i===0 && state.found.includes(2)?'又是零点十五分。第四台亮了红灯。玻璃里那只手腕上，戴着你上一班的工牌。':l.line;
      script.innerHTML=para(opening)+(i===0?oldNote():'')+(tip?'<div class="effect">'+l.hint+'</div>':note(n));
      options.innerHTML=l.choices.map(([label],j)=>{
        const missing=j===2 && data.bag.length<3;
        return button(missing?'bag':j===2?'boat':'pick:'+j,missing?'集齐信物，解锁另一种选择':label,
          'decision'+(j===2?' special':''),'aria-label="'+(missing?'查看缺少的信物':label)+'"');
      }).join('');
      if(detail==='boat')boat();
      if(detail==='rub')rubbing();
      if(detail==='inspect'){
        const past=trace(({3:4,6:8,10:14,11:18})[n]);
        const found=l.item===undefined?'':'<div class="paper"><strong>已收好 · '+items[l.item][0]+'</strong>'+para(items[l.item][1])+'</div>';
        const photo=n===0 && state.inbox!==null;
        const clue=photo?'照片里仍然只有三台机器。靠墙多了一个人，胸前挂着你的工牌。照片背面，写着你留给下一班的那句话。':l.inspect[2]+window.night.echo(state,n);
        script.innerHTML=para(clue)+
          (photo?oldNote():'')+found+(tip?'<div class="effect">'+l.hint+'</div>':past?'<div class="effect">'+past[2]+'</div>':n===8 || l.rule>=8?note(n):'');
      }
    }
    if(enter){
      audio.scene(state,n,pick,bad,data.shadows);
      if(!after && !loading && state.sound && [7,10].includes(n))window.glass.ring();
      if(l.rule===10 && pick===1)audio.recording('echo');
    }
    footer();main.scrollTop=0;
  }
  function trace(i){
    const entry=state.path[i];
    return entry && levels[i].kind==='story'?levels[i].choices[entry.pick]:null;
  }
  function observation(){
    const l=levels[current()];
    tip=false;
    if(l.original===8 && !state.observed)detail='rub';
    else{
      if(!state.observed && l.item!==undefined)ping('coin');
      if([5,6].includes(l.original))audio.recording('echo');
      state.observed=true;detail='inspect';
    }
    render(false);
  }
  function rubbing(){
    $('#script').innerHTML=para(tip?levels[current()].hint:'纸上有压痕。用手指来回擦，或点下方的铅笔。')+
      '<div id="carbon" class="paper"><div>05　'+rules[4]+'<i>蓝色店章</i></div></div>';
    $('#options').innerHTML=actions(button('rub','铅笔拓印　'+state.rubbing+' / 3','primary'));
    const paper=$('#carbon');
    if(state.rubbing)paper.firstChild.style.opacity=state.rubbing*.36;
    let x=null;
    paper.addEventListener('pointerdown',e=>{x=e.clientX;});
    paper.addEventListener('pointermove',e=>{
      if(x===null || Math.abs(e.clientX-x)<35)return;
      x=e.clientX;rub();persist();
    });
    ['pointerup','pointercancel','pointerleave'].forEach(k=>paper.addEventListener(k,()=>{x=null;}));
  }
  function rub(){
    if(detail!=='rub')return;
    audio.recording('pencil');
    if(++state.rubbing===3){
      state.rubbing=0;state.observed=true;observation();return;
    }
    $('#carbon div').style.opacity=state.rubbing*.36;
    $('#options [data-do="rub"]').textContent='铅笔拓印　'+state.rubbing+' / 3';
  }
  function boat(){
    const fit=state.placed===0;
    const text=fit?'咔哒。旧币稳稳嵌进纸船。玻璃门外，第一次传来小满的脚步声。':
      state.placed===1?'纸片太轻了，压不住船底。再看看另一件信物。':'点一件信物，放进船底的月牙形凹痕。';
    $('#script').innerHTML=para('「把月亮放回船里，我就能跟妈妈回家了。」')+
      '<div class="effect" id="fit">'+(tip?'缺角的形状与船底的凹痕一致。':text)+'</div>';
    $('#options').innerHTML=fit?actions(button('pick:2','牵着小满走出去','primary')):
      button('place:1','寄存单','decision')+button('place:0','缺角旧币','decision');
  }
  function rulesPage(){
    const n=current();
    dialog('rules','夜班员工守则',desc('蓝章原件 · 每一次违规，玻璃里会多一只幽灵')+
      `<div class="paper">${rules.map((r,i)=>{
        const blank=i===4 && levels[n].original===8 && changedRules();
        const label=blank?'〔这一行被人擦掉了〕':r;
        return `<div class="law ${i===levels[n].rule?'relevant':''}"><strong>${pad(i+1)}</strong><span>${label}</span>${blank?'':'<i>店章</i>'}</div>`+
          (i===4 && changedRules()?`<div class="ink">${red}</div>`:'');
      }).join('')}</div>`+wide('close','收起守则'));
    const target=panel.querySelector('.relevant');
    if(target && target.offsetTop>panel.clientHeight*.5)panel.scrollTop=target.offsetTop-panel.clientHeight*.35;
  }
  function inventory(){
    const data=view(state);
    dialog('bag','柜台里的信物',desc('点现场的眼睛查找信物。集齐三件，可以改变结局。')+
      items.map(([title,info,id],i)=>{
        const found=data.bag.includes(i);
        const location=['00:32 · 旧币背面','01:42 · 雨衣口袋','04:25 · 女孩的纸船'][i];
        return `<div class="object">${found?art(id):'<div class="missing">?</div>'}<div><strong>${found?title:'尚未找到'}</strong>${para(found?info:location)}</div></div>`;
      }).join('')+desc('错过信物，可在交班簿中回到当时。')+actions(button('menu','交班簿'),button('close','返回','primary')));
  }
  function writeNote(){
    if(!finished || view(state).end!==2)return;
    close();detail='write';main.className='writing';
    $('nav [data-do="hint"]').disabled=true;
    $('#scene').className='';
    $('#scene').innerHTML=art(7,'sceneArt',window.glass.atmosphere(7))+'<div class="vignette"></div><div class="caption"><small>交班簿最后一页</small><h2>给下一班留句话</h2></div>';
    $('#script').innerHTML=para('你在玻璃上写字，交班簿上也跟着洇出墨迹。只够留下一句话。')+
      '<div class="effect">选好就会记下，重开第一幕时能读到。</div>';
    $('#options').innerHTML=messages.map((s,i)=>button('letter:'+i,s,'decision','aria-pressed="'+(state.outbox===i)+'"')).join('')+
      button('unwrite','返回结局','wide');
    footer();main.scrollTop=0;
  }
  function ending(id,fromBook=false,play=true){
    if(!fromBook)finished=true;
    const [name,line,img]=endings[id];
    let extra='';
    if(!fromBook && id===1 && trace(8) && trace(18)){
      extra=(state.path[8].pick===0?'小满把手拢在耳边，又放下了。「今晚不用存那一声了。」':'临走前，小满在玻璃外敲了两短一长。你隔着门，也敲了两短一长。')+
        (state.path[18].pick===0?'第二天，取件联上多了一行小字。「小满本人，已回家。」':'第二天，取件联上，妈妈的签名旁又多了一枚小小的手印。');
    }
    if(!fromBook && id===2 && trace(14))extra='电话里传来你留给下一班的话。「'+trace(14)[0]+'。」';
    const message=['你可以回到遗漏信物的时刻，或重选最后一步。','女孩终于等到了她的妈妈。','第三次违规，幽灵替你接了班。','天亮以后，开门的守则变了。'][id];
    const count='结局 '+pad(id+1)+' / 04　·　已找到 '+state.found.length+' 个结局';
    if(fromBook){
      dialog('ending',name,desc(count)+art(img,'detail')+para(line)+wide('menu','回到交班簿'),'menu');
      return;
    }
    close();detail='';main.className='final';
    $('nav [data-do="hint"]').disabled=true;
    $('#scene').className='';
    $('#scene').innerHTML=art(img,'sceneArt',window.glass.atmosphere(img))+'<div class="vignette"></div>'+book.summary(state)+
      '<div class="caption"><small>'+count+'</small><h2>'+name+'</h2></div>'+
      '<div class="stamp '+(id>=2?'lost':'')+'">'+['已交班','已同行','已失踪','未交班'][id]+'</div>';
    const mail=id===2?button('write',icon('journal')+' '+(state.outbox===null?'给下一班留句话':'已留言 · '+messages[state.outbox])+'　›','writeLink'):'';
    $('#script').innerHTML=line.split('\n\n').map(para).join('')+(extra?'<div class="effect">'+extra+'</div>':mail?'':desc(message))+mail;
    const title=window.laundryCards.verdict(state)[0];
    const report=button('report','<strong>'+title+'</strong><span>鉴定报告与分享　›</span>','reportLink');
    $('#options').innerHTML=report+book.count()+actions(button('again','重过这幕'),button('new','重新值班'),rankButton('primary'));
    book.refresh();
    footer();main.scrollTop=0;
    if(play)audio.ending(state,id);
  }
  function rankButton(cls){
    return button('rank',icon('trophy')+' <span class="boardName">守夜榜</span>',cls);
  }
  function menu(){
    const data=view(state);
    const log=levels.map((l,i)=>{
      const e=state.path[i];
      if(!e && (after || i!==state.path.length || data.end!==null))return '';
      return button(e?'rewind:'+i:'close',`${pad(i+1)}　${l.time}　${l.title}<span>${e?(i===levels.length-1?'交班':violation(i,e.pick)?'幽灵 +1':'已过'):'当前'}</span>`,'level');
    }).join('');
    const memories=state.path.map((entry,i)=>trace(i)?button('memory:'+i,levels[i].time+'　'+levels[i].title+'<span>回看</span>','level'):'').join('');
    dialog('menu','交班簿',button('save',notice,'','id="saveStatus" aria-live="polite"')+
      '<div class="shiftSummary"><div><small>第 '+pad(current()+1)+' 幕　 /　20</small><strong>'+levels[current()].title+'</strong></div>'+rankButton('')+'</div>'+
      book.count()+(state.inbox!==null?oldNote():'')+
      actions(button('sound','全部声音 · '+(state.sound?'开':'关')),button('music',icon(state.music && state.sound?'note':'silent')+'<i></i>','musicPref',
        'aria-label="背景音乐" aria-pressed="'+(state.music && state.sound)+'"'+(state.sound?'':' disabled')))+
      actions(button('preview','分享挑战题'),button('bag','信物 '+data.bag.length+'/3'))+
      '<h3>已发现的结局</h3>'+ (state.found.map(id=>button('ending:'+id,endings[id][0],'level')).join('')||desc('这班还有四种结局。'))+
      (memories?'<h3>调查记录</h3>'+memories:'')+
      '<h3>回到过去</h3>'+desc('选择已经历的事件，可以改写此后的决定。')+log+
      wide('new','重新值夜班')+button(data.end!==null?'final':'close',data.end!==null?'回到结局':'回到现场','wide'),data.end!==null?'final':'close');
    book.refresh();
  }
  function back(n){
    if(!rewind(state,n)) return;
    book.back(n);
    finished=false;after=false;detail='';tip=false;render();
  }
  function act(action){
    if(loading){toast('正在读取交班簿');return;}
    const [kind,arg]=action.split(':'), n=Number(arg);
    if(prints.visible()){
      if(kind==='switchPrint')prints.change();
      else if(kind==='menu' || kind==='leavePrint'){
        if(prints.back()==='menu')menu();
      }else if(['printShare','printSave','invite'].includes(kind))prints.send(kind);
      return;
    }
    if(kind==='retry'){close();readProgress();return;}
    if(kind==='guest'){book.open(null);close();return;}
    if(kind!=='sound' && kind!=='music' && kind!=='score'){
      audio.unlock(state);
      if(kind!=='replay' && kind!=='rub')ping();
    }
    switch(kind){
      case 'close':close();break;
      case 'rules':case 'review':rulesPage();break;
      case 'inspect':observation();break;
      case 'return':detail='';tip=false;render(false);break;
      case 'save':if(!canSave)toast('当前为临时试玩');else if(last===checkpoint() && !saving)toast('进度已保存');break;
      case 'memory':{
        const file=levels[n],row=trace(n);
        dialog('memory',file.title,para(file.line)+'<h3>'+row[0]+'</h3>'+para(row[1])+wide('menu','回到交班簿'),'menu');break;
      }
      case 'rub':rub();break;
      case 'hint':tip=!tip;render(false);break;
      case 'menu':menu();break;
      case 'rank':{
        const fromMenu=mode==='menu';
        close();book.show(fromMenu);break;
      }
      case 'unrank':if(book.hide())menu();else $('#options [data-do=rank]').focus();break;
      case 'reloadRank':book.reload();break;
      case 'register':book.register();break;
      case 'score':
        state.music=audio.status()!=='playing';
        state.sound=true;
        audio.unlock(state);
        break;
      case 'sound':case 'music':
        state[kind]=!state[kind];audio.unlock(state);ping();menu();break;
      case 'replay':
        if(!state.sound){toast('声音已关，可在交班簿开启');break;}
        if([7,10].includes(levels[current()].original))window.glass.ring();
        audio.scene(state,levels[current()].original,null,false);break;
      case 'report':case 'preview':
        close();$('#toast').hidden=true;prints.open(state,current(),kind==='report',kind==='preview');break;
      case 'bag':inventory();break;
      case 'boat':detail='boat';tip=false;render(false);break;
      case 'place':
        state.placed=n;tip=false;
        if(n===0){ping('coin');audio.recording('steps');}
        boat();break;
      case 'shadow':dialog('shadow','玻璃里的幽灵',para(`玻璃里有 ${view(state).shadows} 只幽灵。每违反一次守则，就多一只。第三只幽灵会把你留在玻璃里，替你接班。`)+para('点场景中的眼睛调查。守则若有冲突，记住只有盖蓝章的原文可信。')+wide('close','知道了'));break;
      case 'pick':{
        if(after)return;
        if(!choose(state,n)){
          if(levels[current()].original===8)observation();
          return;
        }
        after=true;detail='';tip=false;
        const end=view(state).end;
        if(end!==null)book.finish(state,end);
        if(current()===levels.length-1)ending(view(state).end);
        else render();
        break;
      }
      case 'next':{
        const end=view(state).end;
        if(end!==null)ending(end);
        else{after=false;render();}
        break;
      }
      case 'final':close();break;
      case 'write':writeNote();break;
      case 'letter':
        if(detail==='write' && leave(state,n))ending(2,false,false);
        break;
      case 'unwrite':if(detail==='write')ending(2,false,false);break;
      case 'ending':ending(n,true);break;
      case 'again':back(state.path.length-1);break;
      case 'rewind':case 'new':{
        const start=kind==='new'?0:n;
        const letter=start===0?outgoing(state):null;
        dialog('confirm','改写这班夜晚',para(`将从 ${levels[start].time}「${levels[start].title}」重新开始。此后的选择和信物会重置，已发现的结局会保留。`)+
          (letter===null?'':para('下一班会读到「'+letters[letter]+'」'))+
          actions(button('menu','取消'),button('back:'+start,'确认返回','primary')),'menu');break;
      }
      case 'back':if(state.path.length)back(n);else{book.back(0);state.observed=false;detail='';tip=false;render();}break;
    }
    persist();
  }
  function dismiss(){
    const b=panel.querySelector('.close');
    if(mode && b)act(b.dataset.do);
  }
  document.addEventListener('click',e=>{
    if(e.target===shade){dismiss();return;}
    const b=e.target.closest('button');
    if(!b && !mode && !loading && main.contains(e.target) && audio.status()==='ready')audio.unlock(state);
    if(!b || b.disabled || (mode && !panel.contains(b)))return;
    act(b.dataset.do);
  });
  document.addEventListener('keydown',e=>{
    if(prints.visible()){
      if(e.key==='Escape')act('leavePrint');
      return;
    }
    if(book.visible()){
      if(e.key==='Escape')act('unrank');
      return;
    }
    if(!mode){
      if(e.key==='Escape' && detail)act(detail==='write'?'unwrite':'return');
      return;
    }
    if(e.key==='Escape')dismiss();
    if(e.key==='Tab'){
      const list=panel.querySelectorAll('button:not(:disabled)');
      const first=list[0],last=list[list.length-1];
      if(e.shiftKey && (document.activeElement===first || document.activeElement===panel)){
        last.focus();e.preventDefault();
      }else if(!e.shiftKey && document.activeElement===last){
        first.focus();e.preventDefault();
      }
    }
  });
  render();
  if(host)readProgress();
  else book.open(null);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();});
  window.addEventListener('pagehide',persist);
})();
