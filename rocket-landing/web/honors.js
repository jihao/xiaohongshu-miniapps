'use strict';

function createHonors(profile,save) {
  const el=id=>document.getElementById(id);
  const hall=el('hall'),list=el('ranking'),note=el('hallNote'),status=el('boardStatus'),submit=el('publishScore');
  const tabs=['online','local','badges'];
  let board,tab,saveMessage='',unavailable='',revision=0,posting=false;

  function node(parent,tag,css,text) {
    const element=document.createElement(tag);
    element.className=css;
    element.textContent=text || '';
    parent.appendChild(element);
    return element;
  }
  function header() {
    el('worn').textContent=Scores.active(profile);
    el('pilotStats').textContent='已过 '+profile.done.size+' / 20 关';
    el('sum').textContent=Scores.total(profile);
  }
  function row(rank,name,extra,score) {
    const item=node(list,'div','rankLine'+(rank<=3?' top'+rank:''));
    node(item,'span','place',String(rank).padStart(2,'0'));
    node(item,'span','who',name);
    if(extra) node(item,'span','ribbon',extra);
    node(item,'strong','',String(score));
  }
  function local() {
    note.textContent='按本机单关最高分排序 · 每关满分 1,000';
    const rows=Scores.local(profile);
    rows.forEach((r,i)=>row(i+1,Flight.missions[r.i].name,'第 '+(r.i+1)+' 关',r.score));
    if(!rows.length) node(list,'div','empty',profile.done.size?'已保留旧版通关记录，重飞即可计分':'完成一次回收，就能留下第一条成绩');
    status.textContent=[unavailable,'安全回收 500 分，精准度、降速、姿态和余油最多再得 500 分。总分取各关最高分之和。',saveMessage].filter(Boolean).join(' ');
  }
  function badges() {
    note.textContent='已获得 '+Scores.owned(profile).length+' / '+Scores.titles.length+' 个称号 · 点击已获得的称号佩戴';
    const active=Scores.active(profile);
    Scores.titles.forEach((a,i)=>{
      const unlocked=a[2](profile), equipped=a[0]===active;
      const b=node(list,'button','badge'+(unlocked?' earned':'')+(equipped?' equipped':''));
      node(b,'span','medal',unlocked?'★':'◇');
      const label=node(b,'span','badgeLabel',a[0]);
      node(label,'span','condition',a[1]);
      node(b,'span','choice',equipped?'佩戴中':unlocked?'佩戴':'未获得');
      b.disabled=!unlocked;
      b.onclick=()=>{
        profile.pin=i;
        save();
        const y=list.scrollTop;
        select('badges');
        list.scrollTop=y;
      };
    });
    status.textContent=saveMessage || '称号保留在本机。公开榜称号随排名变化。';
  }
  function rankLabel(me) {
    if(me.status==='EXACT') return '我的排名  '+me.rank+'　'+me.score+' 分　'+Scores.rankTitle(me.rank);
    if(me.status==='OVER_LIMIT') return '我的排名  500+';
    return me.status==='NO_SCORE'?'暂无公开成绩':'尚未参加公开排名';
  }
  async function online(id,message) {
    note.textContent='正在读取公开总榜…';
    try {
      const data=await board.list();
      if(id!==revision || !data) return;
      note.textContent=rankLabel(data.me);
      data.rows.slice(0,100).forEach(r=>row(r.rank,r.nickname || '飞行员',Scores.rankTitle(r.rank),r.score));
      if(!data.rows.length) node(list,'div','empty','还没有人上榜，来争夺首席吧');
      const score=Scores.total(profile);
      const eligible=score>Math.max(board.best,board.uncertain);
      status.textContent=message || (board.uncertain?'提交结果待确认，请稍后重看榜单。':
        eligible?'提交后，小红书昵称和总分将公开展示。':score?'已保留最高成绩。前 100 名享有排名称号。':'完成任意一关后即可提交总分。');
      if(eligible && !board.busy && !posting) {
        submit.hidden=false;
        submit.textContent='提交 '+score+' 分';
        submit.onclick=()=>publish(score);
      }
    } catch(e) { showError(id,e); }
  }
  function showError(id,e) {
    if(!board.enabled) {
      unavailable='当前环境暂不支持公开榜。';
      el('onlineTab').hidden=true;
    }
    if(id!==revision) return;
    if(!board.enabled) {
      select('local');
      return;
    }
    note.textContent=e.errCode===2002?'榜单仍在准备中':'暂时无法更新公开榜';
    list.textContent='';
    node(list,'div','empty','可以先挑战自己的单关最高分');
    node(list,'button','goLocal','查看本机关卡榜').onclick=()=>select('local');
    status.textContent=e.errCode===2009?'访问较多，请稍后再来。':'请稍后再试。公开榜需小红书开放内测权限。';
    submit.hidden=true;
  }
  async function publish(score) {
    if(posting || board.busy || hall.hidden) return;
    posting=true;
    submit.hidden=true;
    status.textContent='正在提交成绩…';
    try {
      await board.submit(score);
      posting=false;
      if(!hall.hidden && tab==='online') select('online',board.uncertain?'':'已提交 · 公开最高分 '+board.best);
    } catch(e) {
      posting=false;
      if(!hall.hidden && tab==='online') showError(revision,e);
    }
  }
  function select(next,message) {
    revision++;
    el('onlineTab').hidden=!board || !board.enabled;
    tab=next==='online' && el('onlineTab').hidden?'local':next;
    tabs.forEach(t=>el(t+'Tab').setAttribute('aria-pressed',String(t===tab)));
    header();
    list.textContent='';
    list.scrollTop=0;
    status.textContent='';
    submit.hidden=true;
    if(tab==='local') local();
    else if(tab==='badges') badges();
    else online(revision,message);
  }
  tabs.forEach(t=>{el(t+'Tab').onclick=()=>select(t);});
  return {
    configure(mini,version) {
      board=createBoard(mini,version);
      if(!hall.hidden) select(tab);
    },
    storage(message) {
      saveMessage=message;
      if(!hall.hidden && tab!=='online') {
        const y=list.scrollTop;
        select(tab);
        list.scrollTop=y;
      }
    },
    open(preferred) {
      hall.hidden=false;
      select(preferred || 'local');
      el('closeHall').focus();
    },
    close() { revision++; hall.hidden=true; },
    get visible(){return !hall.hidden;}
  };
}
