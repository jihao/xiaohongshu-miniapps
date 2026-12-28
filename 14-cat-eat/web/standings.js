window.Standings=function({data,rank}) {
  const $=id=>document.getElementById(id);
  const panel=$('rankPanel'), rows=$('rankRows'), send=$('publish');
  let local=true, page=0, board=null, busy=false, problem='', origin;
  const count=5;
  function refresh() {
    const total=Ladder.total(data);
    $('sum').textContent=total;
    $('standingLink').textContent=rank.enabled?'总榜 ›':'成绩单 ›';
    $('reportRanks').textContent='总分 '+total+' · '+$('standingLink').textContent;
  }
  function render() {
    refresh();
    if (!rank.enabled) local=true;
    const total=Ladder.total(data);
    $('rankTitle').textContent=local?'我的成绩单':'小红书总分榜';
    $('rankScore').textContent=total+' 分';
    $('rankToggle').hidden=!rank.enabled;
    $('rankToggle').textContent=local?'看总榜':'看明细';
    $('rankStatus').textContent=local?'已通关 '+data.cleared+' / 10 家店':'正在查询名次…';
    const me=board && board.me;
    if (!local && !busy) {
      $('rankStatus').textContent=problem?'暂未查到名次':!me?'暂无名次':me.status==='EXACT'?
        '第 '+me.rank+' 名 · 榜上 '+me.score+' 分':
        {OVER_LIMIT:'我的排名 500+',NO_SCORE:'暂无上榜成绩',NOT_PARTICIPATING:'尚未参加'}[me.status];
    }
    const list=local?Menu.shops.map((shop,i)=>({nickname:shop.name,score:i<data.cleared?data.records[i]:0,i}))
      .sort((a,b)=>b.score-a.score || a.i-b.i):board?board.rows:[];
    rows.replaceChildren();
    const pages=Math.max(1,Math.ceil(list.length/count));
    page=Math.min(page,pages-1);
    if (!local && (busy || problem)) {
      rows.textContent=busy?'正在同步总榜…':problem;
    } else if (!list.length) {
      rows.textContent='还没有人上榜，来争第一吧！';
    } else {
      list.slice(page*count,page*count+count).forEach((r,i)=>{
        const line=document.createElement('div');
        const position=document.createElement('b'),who=document.createElement('span'),score=document.createElement('strong');
        position.textContent=local?page*count+i+1:r.rank;
        who.textContent=typeof r.nickname==='string' && r.nickname.trim()?r.nickname:'匿名小猫';
        if (local && r.i>=data.cleared) {
          position.textContent='–';
          score.textContent=r.i===data.cleared?'待挑战':'未解锁';
          line.className='unplayed';
        } else score.textContent=r.score+' 分';
        line.append(position,who,score);rows.append(line);
      });
    }
    $('rankPager').hidden=pages===1 || (!local && (busy || !!problem));
    $('rankPage').textContent=(page+1)+' / '+pages;
    $('prevRanks').disabled=page===0;
    $('nextRanks').disabled=page+1>=pages;
    $('rankNote').textContent=local?(rank.enabled?'每关只取平安下班的最高分':'当前仅显示本机成绩 · 每关取最高分'):
      problem?'本机成绩已保留':
      data.pending?'上榜结果待确认，请稍后查询。':rank.confirmed>=total && total?'已上榜 · 刷新总分后可以更新':
      '各关最高分相加 · 上榜会公开昵称和总分';
    send.hidden=local || busy || (!problem && !rank.canSend() && !data.pending);
    send.textContent=problem || (data.pending && !rank.canSend())?'重新查询':rank.confirmed?'更新总分':'公开上榜';
  }
  async function sync(publish=false) {
    if (busy || !rank.enabled) return;
    busy=true;problem='';render();
    try {
      board=await (publish?rank.submit():rank.read());
      page=0;
    } catch {
      problem=publish?'暂时无法同步，请先查询名次':'总榜暂时无法加载，稍后再试';
    } finally {busy=false;render();}
  }
  function open(e) {
    origin=e.currentTarget;
    $('game').querySelectorAll('header,#menu,#shade').forEach(el=>el.inert=true);
    panel.hidden=false;local=!rank.enabled;page=0;render();
    $('closeRanks').focus({preventScroll:true});
    if (!local) sync();
  }
  function close() {
    panel.hidden=true;
    $('game').querySelectorAll('header,#menu,#shade').forEach(el=>el.inert=false);
    origin.focus({preventScroll:true});
  }
  $('prevRanks').onclick=()=>{page--;render();};
  $('nextRanks').onclick=()=>{page++;render();};
  $('rankToggle').onclick=()=>{local=!local;page=0;render();if (!local) sync();};
  send.onclick=()=>sync(!problem && rank.canSend());
  $('openRanks').onclick=$('reportRanks').onclick=open;
  $('closeRanks').onclick=close;
  window.addEventListener('keydown',e=>{
    if (panel.hidden) return;
    if (e.code==='Escape') close();
    e.stopImmediatePropagation();
  },true);
  return refresh;
};
