(function(){
  'use strict';
  const {score,decode,clock,elapsed,connect}=window.ledger;
  const page=document.querySelector('#ledger'),main=document.querySelector('#game');
  const now=()=>performance.now();
  let board=connect(),timer=elapsed(0,now),lost=0,best=null,done=false,away=false;
  let ticket=null,submitted='',fromMenu=false,visible=false;
  const active=()=>board.available();
  function tick(){
    if(done || away || document.hidden)timer.stop();
    else timer.run();
  }
  function open(data,platform){
    board=platform && platform.ranking?platform.ranking():connect();
    const record=data && data.record || {};
    best=decode(record.best)?record.best:null;
    lost=Number.isSafeInteger(record.lost) && record.lost>=0?record.lost:0;
    const ms=record.ms;
    timer=elapsed(Number.isFinite(ms) && ms>=0?ms:data && data.state.path.length?null:0,now);
    const end=data?window.night.view(window.night.restore(data.state)).end:null;
    done=end!==null;
    if(done && data.record && !record.registered)ticket=entry(data.state,end);
    tick();
  }
  function back(n){
    if(n===0)timer=elapsed(0,now);
    done=false;submitted='';ticket=null;tick();
  }
  function snapshot(){
    const ms=timer.read();
    return {ms:ms===null?null:Math.floor(ms),best,lost,registered:done && !ticket};
  }
  function metrics(state){
    return {seconds:timer.seconds(),seen:state.path.filter(e=>e.seen).length};
  }
  function entry(state,end){
    if(end===2)return {id:2,value:1};
    const {seconds,seen}=metrics(state);
    const value=seconds===null?null:score(end,window.night.view(state).shadows,seen,seconds);
    return value===null?null:{id:1,value};
  }
  function finish(state,end){
    done=true;tick();
    ticket=entry(state,end);
    if(end===2)lost++;
    if(ticket && ticket.id===1 && (best===null || ticket.value>best))best=ticket.value;
  }
  async function register(){
    if(!ticket || !active() || !visible)return;
    const current=ticket;
    ticket=null;
    submitted='正在登记…';
    const button=page.querySelector('[data-do=register]');
    if(button)button.hidden=true;
    refreshLabels();
    const ok=await board.submit(current.id,current.value);
    if(!done || ticket || submitted!=='正在登记…')return;
    submitted=ok?'本次已登记':'登记未确认，请以全服记录为准';
    if(visible)show(fromMenu);
    else refresh();
  }
  function refreshLabels(){
    document.querySelectorAll('.boardName').forEach(el=>el.textContent=board.denied()?'我的纪录':'守夜榜');
    document.querySelectorAll('.submitState').forEach(el=>el.textContent=active()?submitted:'');
  }
  function summary(state){
    const m=metrics(state);
    return '<div class="hud results"><span>调查 '+m.seen+' / 16</span><span>'+clock(m.seconds)+'</span></div>';
  }
  function count(){
    return '<div class="toll"><i aria-hidden="true"></i><span class="victims" role="status">正在清点夜班人数…</span></div>';
  }
  function refresh(){
    refreshLabels();
    const fields=document.querySelectorAll('.victims');
    if(!fields.length)return;
    const write=text=>fields.forEach(el=>el.textContent=text);
    const local=()=>write('本机记录 · 被幽灵留下 '+lost+' 次');
    if(!active()){local();return;}
    board.read(2).then(n=>write('全服失踪 · '+n+' 被困在玻璃里'),()=>{
      refreshLabels();
      if(active())write('全服暂不可用 · 本机失踪 '+lost+' 次');
      else local();
    });
  }
  function row(rank,name,value,me){
    const s=decode(value);
    const el=document.createElement('div');
    el.className='rankLine'+(me?' mine':'');
    const fields=[rank,name,s?s.end?'同行':'独自':'—',s?s.shadows:'—',s?s.seen:'—',s?clock(s.seconds)+(s.seconds===8999?'+':''):'—'];
    fields.forEach(text=>{
      const span=document.createElement('span');
      span.textContent=text;
      el.appendChild(span);
    });
    return el;
  }
  function show(menu){
    fromMenu=menu;
    visible=true;
    main.hidden=true;page.hidden=false;
    const online=active();
    page.innerHTML='<header><button data-do="unrank" aria-label="返回">‹ 返回</button><b>规则怪谈洗衣店</b></header>'+
      '<div class="ledgerBody"><small>值 班 室　 /　 交 班 档 案</small><h2 class="boardName"></h2>'+count()+
      (online && ticket?'<div class="join"><button class="primary" data-do="register">'+(ticket.id===1?'登记本次交班':'登记本次失踪')+'</button><small>自愿参加，使用小红书昵称</small></div>':'')+
      '<div class="rankPaper"><h3>'+(online?'全服总榜':'本机最佳交班')+'</h3>'+
      '<div class="rankLine fields"><span>位次</span><span>值班员</span><span>离店</span><span>幽灵</span><span>调查</span><span>用时</span></div>'+
      '<div id="standing" role="status">正在翻阅交班记录…</div></div>'+
      '<div class="submitState"></div><div class="rankNote"><b>怎样排位</b>只有成功离店才计入。与小满同行优先，再比幽灵少、调查多，最后比用时短。回看重选也计时，切到后台暂停。'+
      (online?'同分先达成者优先。全服只统计被第三只幽灵留下并登记失踪的账号，每人只记一次。':'这里仅展示这台设备的纪录。')+
      '</div></div>';
    page.scrollTop=0;
    page.querySelector('button').focus();
    refresh();
    const box=page.querySelector('#standing');
    if(!online){
      box.textContent='';
      if(best!==null)box.appendChild(row('—','我',best,true));
      else box.textContent='还没有成功交班的记录';
      return;
    }
    board.read(1).then(({rows,mine})=>{
      if(!page.contains(box))return;
      box.textContent='';
      const own=mine.status==='EXACT';
      box.appendChild(row(own?mine.rank:mine.status==='OVER_LIMIT'?'500+':'—',
        own || mine.status==='OVER_LIMIT'?'我':'我 · 未上榜',own?mine.score:null,true));
      if(!rows.length)box.appendChild(document.createTextNode('还没有人成功交班'));
      rows.forEach(r=>box.appendChild(row(r.rank,r.nickname || '匿名值班员',r.score,false)));
    },()=>{
      if(!page.contains(box))return;
      if(!active()){show(menu);return;}
      box.innerHTML='榜单暂时无法读取 <button data-do="reloadRank">重试</button>';
    });
  }
  function hide(){
    page.hidden=true;visible=false;page.innerHTML='';main.hidden=false;
    return fromMenu;
  }
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pagehide',()=>{away=true;tick();});
  window.addEventListener('pageshow',()=>{away=false;tick();});
  window.shiftBook={open,back,snapshot,summary,metrics,finish,register,show,hide,refresh,count,
    reload:()=>show(fromMenu),visible:()=>visible};
})();
