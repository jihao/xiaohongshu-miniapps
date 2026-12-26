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
  return {create,stats,icons,dateKey,period,checkIn,edit,lastPlan,nextGoal,restore};
})();
if (typeof module!=='undefined') module.exports=Bingo;
