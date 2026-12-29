'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const safe=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const today=()=>Bingo.dateKey(new Date());
  const current=()=>Bingo.period(today());
  const monthTitle=m=>m===0?'年初计划':m===13?'年后回顾':m+' 月小结';
  let state,editing=false,draft,toastTimer,back,trigger,viewMonth;
  $('logo').src=ART[0];

  function layout() {
    const root=document.documentElement;
    const viewport=window.visualViewport;
    const height=viewport ? viewport.height : window.innerHeight;
    root.style.setProperty('--h',height+'px');
    $('shade').style.top=(viewport?viewport.offsetTop:0)+'px';
    if ($('shade').hidden) {
      const width=Math.min(452,root.clientWidth,Math.max(320,window.innerHeight*.485));
      root.style.setProperty('--u',width/100+'px');
    }
  }
  layout();
  window.addEventListener('resize',layout);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize',layout);
    window.visualViewport.addEventListener('scroll',layout);
  }
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent=message;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>{$('toast').hidden=true;},2300);
  }
  function show(markup,previous,theme) {
    $('toast').hidden=true;
    if ($('shade').hidden) trigger=document.activeElement;
    back=previous;
    $('sheet').className=theme||'';
    $('content').innerHTML=markup;
    $('shade').hidden=false;
    $('home').setAttribute('aria-hidden','true');
    document.body.classList.add('modal');
    $('sheet').focus();
    $('sheet').scrollTop=0;
  }
  function hide() {
    $('shade').hidden=true;
    $('home').removeAttribute('aria-hidden');
    document.body.classList.remove('modal');
    $('content').textContent='';
    layout();
    if (trigger && trigger.isConnected) trigger.focus();
  }
  function close() { if(back) back(); else hide(); }
  $('close').onclick=close;
  document.addEventListener('keydown',e=>{
    if ($('shade').hidden) return;
    if(e.key==='Escape') close();
    if(e.key==='Tab') {
      const buttons=$('sheet').querySelectorAll('button:not(:disabled),input,textarea');
      const last=buttons[buttons.length-1];
      if(e.shiftKey && (document.activeElement===buttons[0] || document.activeElement===$('sheet'))) {
        e.preventDefault();last.focus();
      } else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();buttons[0].focus();}
    }
  });
  function render() {
    const goals=editing?draft.goals:state.goals;
    const score=Bingo.stats(editing?draft:state);
    $('lit').textContent=score.done+' / 9';
    $('wins').textContent=score.wins.length+' / 8';
    const board=$('board');
    board.textContent='';
    goals.forEach((g,i)=>{
      const button=document.createElement('button');
      button.className='tile'+(g.progress===100?' done':'')+(g.name.length>6?' long':'');
      button.setAttribute('aria-label',(editing?'编辑':'记录')+g.name+'，'+g.progress+'%');
      const badge=editing?'<b class="editing">'+svg('pen')+'</b>':g.progress===100?
        '<b><svg viewBox="0 0 32 32"><path d="M6 16l7 7 13-14"/></svg></b>':
        g.progress?'<em>'+g.progress+'%</em>':'';
      button.innerHTML='<img alt="" src="'+ART[g.icon]+'"><span>'+safe(g.name)+'</span>'+badge;
      button.onclick=()=>editing?editor(i):progress(i);
      board.appendChild(button);
    });
    if(score.wins.length && !editing) {
      const coord=i=>[16.17+(i%3)*33.83,15.98+Math.floor(i/3)*34.02].join(',');
      board.insertAdjacentHTML('beforeend','<svg class="line" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+
        score.wins.map(line=>'<polyline points="'+line.map(coord).join(' ')+'"/>').join('')+'</svg>');
    }
    $('edit').innerHTML=editing?'取消修改':svg('pen')+'编辑目标';
    $('poster').innerHTML=editing?'保存目标':svg('compose')+'写笔记';
    $('month').hidden=$('year').hidden=editing;
    viewMonth=current();
    $('month').querySelector('span').textContent=viewMonth===0?'年初计划':viewMonth===13?'年后回顾':'本月小结';
    const plan=Bingo.lastPlan(state,viewMonth);
    const reviewDue=viewMonth>=1 && viewMonth<=12 && new Date().getDate()>=25;
    $('plan').hidden=editing || (!plan && !reviewDue) || !!state.reviews[viewMonth];
    if(reviewDue) {
      const count=state.log.filter(e=>Bingo.period(e.day)===viewMonth && !e.rename).length;
      $('plan').textContent=(count?'本月记了 '+count+' 次进展，':'这个月，')+'写一句小结吧 ›';
      $('plan').onclick=()=>review(viewMonth);
    } else if(plan) {
      $('plan').textContent='上次写的下一步 · '+plan.text;
      $('plan').onclick=()=>review(viewMonth);
    }
    const next=Bingo.nextGoal(state);
    $('hint').textContent=editing?'点任意一格，改目标或换图标':score.done===9?'全盘点亮！去年度复盘看看这一年的足迹吧':
      next!==undefined?'点亮「'+state.goals[next].name+'」就能连线！':
      '点格子记进度，横竖斜连成一线即 Bingo！';
  }
  function commit() {
    Platform.save(state);
    render();
    hide();
  }
  function editor(i,previous) {
    const model=editing?draft:state;
    const g=model.goals[i];
    let icon=g.icon;
    const hasHistory=model.log.some(e=>e.i===i);
    show('<h2 id="heading">'+svg('pen')+'编辑第 '+(i+1)+' 格</h2>'+
      '<label for="name">我的目标 <small>最多 12 个字</small></label><input id="name" maxlength="12" value="'+safe(g.name)+'">'+
      '<div class="label">挑一个图标 <small>共 20 个</small></div><div id="icons">'+
      Bingo.icons.map((name,j)=>'<button aria-label="'+name+'" aria-pressed="'+(j+1===icon)+'"><img src="'+ART[j+1]+'" alt=""></button>').join('')+'</div>'+
      '<div hidden id="resetRow"><label class="switch"><input type="checkbox" id="reset">从 0% 重新开始</label><small>原来的进度记录仍会保留在复盘中。</small></div>'+
      '<button class="wide gold" id="apply">'+(editing?'应用到棋盘':'保存修改')+'</button>',previous);
    $('name').oninput=()=>{$('resetRow').hidden=!hasHistory || $('name').value.trim()===g.name;};
    Array.from($('icons').children).forEach((btn,j)=>{
      btn.onclick=()=>{
        $('icons').children[icon-1].setAttribute('aria-pressed','false');
        icon=j+1;btn.setAttribute('aria-pressed','true');
      };
    });
    $('apply').onclick=()=>{
      const name=$('name').value.trim();
      if (!name) return toast('给这一格写个目标吧');
      Bingo.edit(model,i,name,icon,$('reset').checked,today());
      if (editing) {render();hide();}
      else {
        Platform.save(state);
        render();
        previous(true);
      }
    };
  }
  function history(entries,empty) {
    const list=$('entries');
    if (!entries.length) {list.textContent=empty;list.className='muted';return;}
    let cursor=entries.length;
    function more() {
      const stop=Math.max(0,cursor-8);
      while(cursor>stop) {
        const e=entries[--cursor];
        const label=e.rename?e.name+' → '+e.rename:e.name;
        const row=document.createElement('div');
        row.className='entry';
        row.innerHTML='<small>'+safe(e.day)+'</small><strong>'+safe(label)+'</strong> · '+e.to+'%'+
          (e.note?'<p>'+safe(e.note)+'</p>':'');
        list.appendChild(row);
      }
      if(cursor) {
        const button=document.createElement('button');
        button.className='plain link';button.textContent='更早的记录';
        button.onclick=()=>{button.remove();more();};list.appendChild(button);
      }
    }
    more();
  }
  function progress(i) {
    const goal=state.goals[i];
    let note='',value=goal.progress;
    function draw() {
      const done=goal.progress===100;
      const items=state.log.filter(e=>e.i===i);
      const prev=items.slice().reverse().find(e=>!e.rename && e.to===100 && e.from<100);
      show('<h2 id="heading"><img alt="" src="'+ART[goal.icon]+'">'+safe(goal.name)+
        '<button class="plain" aria-label="编辑此目标" id="rename">'+svg('pen')+'</button></h2>'+
        '<label class="row" for="number">完成进度<span><input id="number" type="number" min="0" max="100" step="1" inputmode="numeric"> %</span></label>'+
        '<input type="range" id="range" min="0" max="100" aria-label="完成进度">'+
        '<div class="ticks" id="ticks">'+[0,25,50,75,100].map(p=>'<button class="plain">'+p+'%</button>').join('')+'</div>'+
        '<label for="note">这次有什么进展？ <small>选填，最多 200 字</small></label>'+
        '<textarea id="note" maxlength="200" placeholder="写下一件做过的小事，年底再回来看"></textarea>'+
        '<div class="pair"><button id="record" class="gold">记进度</button><button id="finish">'+svg('check')+(done?'取消点亮':'已完成')+'</button></div>'+
        '<div class="history"><h3>'+svg('calendar')+'进度记录</h3><div id="entries"></div></div>');
      $('note').value=note;
      function adjust(p,typing) {
        value=p;
        if(!typing) $('number').value=p;
        $('range').value=p;
        $('range').style.background='linear-gradient(to right,#ffca04 '+p+'%,#d3deee '+p+'%)';
      }
      adjust(value);
      $('range').oninput=()=>adjust(Number($('range').value));
      $('number').oninput=()=>adjust(Math.min(100,Math.max(0,Math.round(Number($('number').value)))),true);
      Array.from($('ticks').children).forEach((b,j)=>{b.onclick=()=>adjust(j*25);});
      $('rename').onclick=()=>{
        note=$('note').value;
        const prior=goal.progress;
        editor(i,changed=>{
          if(changed && prior!==goal.progress) value=goal.progress;
          draw();
        });
      };
      function submit(p) {
        const before=Bingo.stats(state).wins.length;
        if (!Bingo.checkIn(state,i,p,$('note').value,today())) return toast('调一下进度，或写一句话');
        const score=Bingo.stats(state);
        commit();
        toast(score.wins.length>before?'Bingo！已连成 '+score.wins.length+' 条线':
          p===100 && !done?'又点亮了一格！':'已记录这次进展');
      }
      $('record').onclick=()=>{
        if (!$('number').value || !$('number').validity.valid) return toast('请输入 0 到 100 的整数');
        submit(value);
      };
      $('finish').onclick=()=>submit(done?(prev?prev.from:0):100);
      history(items,'还没有记录。今天走到了哪一步？');
    }
    draw();
  }
  function fields(annual,m) {
    return '<label for="thought">'+(annual?'今年，哪件事最值得为自己鼓掌？':m===0?'2027 年，最想做成什么？':'这段时间，你做到了什么？')+
      '</label><textarea id="thought" maxlength="360" placeholder="哪怕只是一个小小的开始"></textarea>'+
      '<label for="next">'+(annual?'明年，想继续做什么或换个做法？':m===0?'一月份，先迈出哪一步？':m>=12?'明年，先做哪一步？':'下个月，先做哪一步？')+
      '</label><textarea id="next" maxlength="240" placeholder="写一件具体、容易开始的小事"></textarea>';
  }
  function bindReview(key,data,previous) {
    const saved=data || state.reviews[key] || {};
    $('thought').value=saved.text||'';$('next').value=saved.next||'';
    $('write').onclick=()=>{
      const text=$('thought').value.trim(),next=$('next').value.trim();
      if(!text && !next) return toast('先写下一句话吧');
      state.reviews[key]={text,next};
      Platform.save(state);
      render();
      if(previous) previous();else hide();
      toast(key==='year'?'已更新年度复盘':'已更新'+monthTitle(key));
    };
  }
  function review(m,previous) {
    const plan=Bingo.lastPlan(state,m);
    const entries=state.log.filter(e=>Bingo.period(e.day)===m);
    show('<h2 id="heading">'+svg('calendar')+monthTitle(m)+'</h2>'+
      (plan?'<p class="note">上次写的下一步 · '+safe(plan.text)+'</p>':'')+
      '<h3>这段时间的记录 · '+entries.length+' 条</h3><div id="entries"></div>'+
      fields(false,m)+'<button class="gold wide" id="write">保存'+(m===0?'计划':'小结')+'</button>',previous);
    history(entries,'没有打卡也可以写下收获和下一步。');
    bindReview(m,null,previous);
  }
  function annual(saved) {
    const score=Bingo.stats(state);
    const entries=state.log.filter(e=>Bingo.period(e.day)>=1 && Bingo.period(e.day)<=12);
    const months=new Set(entries.map(e=>Bingo.period(e.day)));
    let buttons='';
    for(let m=1;m<=12;m++) {
      const written=!!state.reviews[m],marked=written||months.has(m);
      buttons+='<button data-month="'+m+'" class="'+(marked?'active ':'')+(m===current()?'current':'')+'"'+
        (m>current()&&!marked?' disabled':'')+'>'+m+'月'+(written?' ✓':marked?' •':'')+'</button>';
    }
    show('<h2 id="heading">'+svg('cup')+'2027 年度复盘</h2><div class="block numbers">'+
      '<div><strong>'+score.done+'</strong>点亮目标</div><div><strong>'+score.wins.length+'</strong>达成连线</div>'+
      '<div><strong>'+Math.round(score.done/9*100)+'%</strong>目标完成率</div></div>'+
      '<div class="block"><h3>'+svg('calendar')+'月度进展</h3><div class="months">'+buttons+'</div>'+
      '<p class="muted">点月份查看或补写小结　• 有记录　✓ 已写小结</p>'+
      '<button class="plain link" data-month="0">回看年初计划</button>'+
      (current()===13?'<button class="plain link" data-month="13">年后回顾</button>':'')+'</div>'+
      '<div class="block"><h3>'+svg('chart')+'这一年的足迹</h3><div id="summary"></div><div id="entries"></div></div>'+
      '<div class="block"><h3>'+svg('pen')+'写给自己</h3>'+fields(true)+'</div><button id="write" class="gold wide">保存复盘</button>',null,'annual');
    for(let m=1;m<=12;m++) {
      const r=state.reviews[m];
      if(r) $('summary').insertAdjacentHTML('beforeend','<div class="entry"><strong>'+m+' 月</strong> '+safe(r.text)+(r.next?'<p>下一步 · '+safe(r.next)+'</p>':'')+'</div>');
    }
    history(entries,'2027 年的打卡会按时间出现在这里。');
    bindReview('year',saved);
    $('content').querySelectorAll('[data-month]').forEach(btn=>{
      btn.onclick=()=>{
        const draftText={text:$('thought').value,next:$('next').value};
        review(Number(btn.dataset.month),()=>annual(draftText));
      };
    });
  }
  $('edit').onclick=()=>{
    if(!state) return;
    editing=!editing;
    draft=editing?JSON.parse(JSON.stringify(state)):null;
    render();
  };
  async function prepareNote() {
    const caption=Bingo.note(state);
    const canPost=Platform.canPost();
    const album=Platform.hasAlbum();
    show('<h2 id="heading">'+svg('compose')+'笔记预览</h2>'+
      '<canvas width="1080" height="1440" id="paper" hidden></canvas>'+
      '<img id="picture" hidden alt="2027 目标 Bingo 海报">'+
      '<div class="caption"><h3 id="noteTitle"></h3><p id="noteBody"></p></div>'+
      '<p id="noteStatus" role="status" class="muted">正在生成目标海报…</p>'+
      '<div class="'+(album && canPost?'pair':'')+'">'+
      (album?'<button id="album" class="wide" disabled>存入相册</button>':'')+
      (canPost?'<button id="retry" class="wide gold" disabled>打开编辑器</button>':'')+'</div>',null,'composer');
    $('noteTitle').textContent=caption.title;
    $('noteBody').textContent=caption.content;
    const picture=$('picture'),status=$('noteStatus'),retry=$('retry');
    let url;
    try {
      url=await drawPoster(state,$('paper'));
    } catch (_) {
      status.textContent='海报生成失败，请关闭后重试。';
      return;
    }
    if(!picture.isConnected) return;
    picture.src=url;
    picture.hidden=false;
    if(album) Platform.bindAlbum($('album'),url,toast);
    if(!canPost) {
      status.textContent=window.xhs?'当前客户端暂不支持写笔记，请更新小红书。':
        '浏览器仅预览，可长按或右键保存海报。在小红书内打开即可写笔记。';
      return;
    }
    return {retry,status,payload:Platform.notePayload(caption,url)};
  }
  $('poster').addEventListener('click',async function(event) {
    if(!state || !event.isTrusted || !$('shade').hidden) return;
    if(editing) {state=draft;draft=null;editing=false;commit();toast('目标已更新');return;}
    const note=await prepareNote();
    if(!note) return;
    const {retry,status,payload}=note;
    const hint='发布前请检查目标内容和「2027目标Bingo」关联入口。打卡随笔和复盘不会带入。';
    const cancelled='笔记预览已保留，可以重新打开编辑器。';
    retry.addEventListener('click',async function(e) {
      if(!e.isTrusted || retry.disabled) return;
      retry.disabled=true;
      status.textContent=hint;
      try {
        await window.xhs.miniTool.postNote(payload);
      } catch (_) {
        status.textContent=cancelled;
      } finally { retry.disabled=false; }
    });
    status.textContent=hint;
    try {
      await window.xhs.miniTool.postNote(payload);
    } catch (_) {
      status.textContent=cancelled;
    } finally { retry.disabled=false; }
  });
  $('month').onclick=()=>{if(state) review(current());};
  $('year').onclick=()=>{if(state) annual();};
  $('status').onclick=()=>{if($('status').textContent.indexOf('重试')!==-1) Platform.save(state);};
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && state && viewMonth!==current()) render();
  });
  Platform.open().then(s=>{state=s;render();});
})();
