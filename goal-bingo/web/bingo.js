'use strict';
const Bingo = (() => {
  const icons = ['阅读','登山','存钱','旅行','日出','植物','跑步','摄影','做饭','健身',
    '睡眠','陪伴','工作','学业','画画','音乐','家居','语言','宠物','心愿'];
  const defaults = ['读完12本书','爬一次山','存下1万元','去陌生城市','看一次日出','养活一盆花','跑完5公里','拍一张全家福','学会3道菜'];
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function create() {
    return {version:1, goals:defaults.map((name,i)=>({name,icon:i+1,progress:0})), log:[], reviews:{}};
  }
  function stats(state) {
    const lit = i => state.goals[i].progress === 100;
    return {done:state.goals.filter(g=>g.progress===100).length,
      wins:lines.filter(line=>line.every(lit))};
  }
  // Only use what is already visible on the board. Never quote check-ins or reviews.
  function note(state) {
    const {done,wins}=stats(state);
    const active=state.goals.filter(g=>g.progress>0 && g.progress<100)
      .sort((a,b)=>b.progress-a.progress)[0];
    const next=nextGoal(state);
    let title,body;
    if(done===9) {
      title='2027，九格全亮了！';
      body='9 件想做的事，真的一件件做完了。\n从第一格到第九格，一共连成了 8 条线。想把这张图留给当初写下目标的自己。';
    } else if(wins.length) {
      title=wins.length===1?'2027，解锁第一个Bingo！':'我的2027，连成了'+wins.length+'条线！';
      const trio=wins[0].map(i=>'「'+state.goals[i].name+'」').join('、');
      body=trio+'，这三件事刚好排成一条线！\n9 个目标已经点亮了 '+done+' 格，连成了 '+wins.length+' 条线。\n'+
        (next!==undefined?'接下来想试试「'+state.goals[next].name+'」，完成它就能再连一条线。':'剩下的 '+(9-done)+' 格慢慢来，看看下一条线会从哪里冒出来。');
    } else if(done) {
      title='2027目标卡，点亮了'+done+'格';
      body='给 2027 列了 9 个目标，已经点亮了 '+done+' 格。\n'+
        (next!==undefined?'再完成「'+state.goals[next].name+'」，就能拿到第一个 Bingo 了！':'「'+state.goals.find(g=>g.progress===100).name+'」这一格，终于可以打勾啦。');
    } else if(active) {
      title='我的2027目标卡开始动了';
      body='第一格还没亮，但「'+active.name+'」已经走到 '+active.progress+'% 了。\n先把今天的进度存下来，下次翻到这张图，就知道自己又走了多远。';
    } else {
      title='把2027想做的事填进九宫格';
      body='给自己做了一张 2027 年度目标卡。完成一件就点亮一格，横着、竖着、斜着都能连线。\n先把这张图存个档，年底再回来看看，我会连成几条线？';
    }
    const content=body+'\n\n用「2027目标Bingo」做了这张卡。你最想先点亮哪一格？\n#2027目标Bingo #年度目标';
    return {title,content};
  }
  function dateKey(d) {
    const pad = n=>('0'+n).slice(-2);
    return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
  }
  // Keep planning and retrospective entries outside the twelve months of 2027.
  function period(day) {
    if (day < '2027-01-01') return 0;
    if (day >= '2028-01-01') return 13;
    return Number(day.slice(5,7));
  }
  function checkIn(state, i, value, note, day) {
    const goal=state.goals[i];
    if (!validProgress(value)) throw Error('进度应在 0 到 100 之间');
    if (goal.progress===value && !note.trim()) return false;
    state.log.push({day,i,name:goal.name,from:goal.progress,to:value,note:note.trim()});
    goal.progress=value;
    return true;
  }
  function edit(state,i,name,icon,reset,day) {
    const goal=state.goals[i];
    if (!validName(name) || !validIcon(icon)) throw Error('请填写 1 到 12 个字的目标');
    if (goal.name!==name && state.log.some(item=>item.i===i)) {
      state.log.push({day,i,name:goal.name,rename:name,from:goal.progress,to:reset?0:goal.progress,note:''});
      if (reset) goal.progress=0;
    }
    goal.name=name;
    goal.icon=icon;
  }
  function lastPlan(state,month) {
    for(let m=month-1;m>=0;m--) {
      const review=state.reviews[m];
      if (review && review.next) return {month:m,text:review.next};
    }
    return null;
  }
  function nextGoal(state) {
    // Suggest a nearly complete line, favouring goals already in progress.
    const candidates=lines.map(line=>line.filter(i=>state.goals[i].progress<100))
      .filter(todo=>todo.length===1).map(todo=>todo[0]);
    return candidates.sort((a,b)=>state.goals[b].progress-state.goals[a].progress)[0];
  }
  const validProgress = p=>Number.isInteger(p) && p>=0 && p<=100;
  const validIcon = i=>Number.isInteger(i) && i>0 && i<=icons.length;
  const validName = s=>typeof s==='string' && !!s.trim() && s.length<=12;
  function restore(raw) {
    if (raw===null || raw==='') return create();
    const s=JSON.parse(raw);
    if (!s || s.version!==1 || !Array.isArray(s.goals) || s.goals.length!==9 ||
      !s.goals.every(g=>validName(g.name) && validIcon(g.icon) && validProgress(g.progress)) ||
      !Array.isArray(s.log) || !s.log.every(e=>/^\d{4}-\d\d-\d\d$/.test(e.day) &&
        Number.isInteger(e.i) && !!s.goals[e.i] && validName(e.name) &&
        validProgress(e.from) && validProgress(e.to) && typeof e.note==='string' &&
        (e.rename===undefined || validName(e.rename))) ||
      !s.reviews || typeof s.reviews!=='object' || Array.isArray(s.reviews) ||
      !Object.keys(s.reviews).every(k=>typeof s.reviews[k].text==='string' && typeof s.reviews[k].next==='string'))
      throw Error('无法识别存档');
    return s;
  }
  return {create,stats,note,icons,dateKey,period,checkIn,edit,lastPlan,nextGoal,restore};
})();
if (typeof module!=='undefined') module.exports=Bingo;
