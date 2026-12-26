'use strict';

const Scores = (function () {
  const titles=[
    ['回收新星','成功回收 1 关',p=>p.done.size>=1],
    ['港口领航员','通过第 1 至 5 关',p=>chapter(p,0)],
    ['逐浪船长','通过第 6 至 10 关',p=>chapter(p,5)],
    ['极光猎手','第 11 关穿环并着陆',p=>p.aurora],
    ['雪峰飞行家','通过第 11 至 15 关',p=>chapter(p,10)],
    ['定点专家','3 个不同关卡偏差小于 1 米',p=>p.precise.size>=3],
    ['双收王牌','第 20 关两枚均一次成功',p=>p.double],
    ['传奇指挥官','通过全部 20 关',p=>p.done.size===20]
  ];
  function chapter(p,start) {
    for (let i=start;i<start+5;i++) if (!p.done.has(i)) return false;
    return true;
  }
  function create() {
    return {done:new Set(),precise:new Set(),best:Array(20).fill(0),aurora:false,double:false,pin:-1};
  }
  function total(p) { return p.best.reduce((a,b)=>a+b,0); }
  function owned(p) { return titles.filter(t=>t[2](p)); }
  function active(p) {
    const chosen=titles[p.pin], earned=owned(p);
    if(chosen && chosen[2](p)) return chosen[0];
    return earned.length?earned[earned.length-1][0]:'见习飞行员';
  }
  function serialize(p) {
    return JSON.stringify({done:Array.from(p.done),best:p.best,precise:Array.from(p.precise),
      aurora:p.aurora,double:p.double,pin:p.pin});
  }
  function restore(p,raw) {
    const data=JSON.parse(raw);
    // The first version only saved completed level indices. Never invent scores.
    const saved=Array.isArray(data)?{done:data}:data;
    const valid=n=>Number.isInteger(n) && n>=0 && n<20;
    if(!saved || !Array.isArray(saved.done)) return;
    saved.done.filter(valid).forEach(i=>{
      p.done.add(i);
      const points=Array.isArray(saved.best) && saved.best[i];
      if(Number.isInteger(points) && points>=500 && points<=1000) p.best[i]=Math.max(p.best[i],points);
    });
    if(Array.isArray(saved.precise)) saved.precise.filter(valid).forEach(i=>{if(p.done.has(i)) p.precise.add(i);});
    p.aurora=p.aurora || (p.done.has(10) && saved.aurora===true);
    p.double=p.double || (p.done.has(19) && saved.double===true);
    if(Number.isInteger(saved.pin) && titles[saved.pin] && titles[saved.pin][2](p)) p.pin=saved.pin;
  }
  function grade(s) {
    const m=s.m;
    const quality=n=>Math.max(0,1-Math.abs(n));
    const error=Math.abs(s.x-m.target);
    const points=500+Math.round(240*quality(error/m.margin)+120*quality((s.v+s.up)/m.speed)
      +80*quality(s.angle/m.tilt)+60*Math.min(1,s.fuel/(m.tank||1)*2));
    return {points,exact:error<1};
  }
  function record(p,s,first,perfect) {
    if(s.result!=='safe' || (s.index===19 && (!s.phase || !first))) return null;
    const i=s.index, prior=owned(p), last=grade(s);
    const points=i===19?Math.round((first.points+last.points)/2):last.points;
    const previous=p.best[i];
    p.best[i]=Math.max(points,previous);
    p.done.add(i);
    if(last.exact && (i!==19 || first.exact)) p.precise.add(i);
    if(i===10 && s.aurora) p.aurora=true;
    if(i===19 && perfect) p.double=true;
    return {points,improved:points>previous,earned:owned(p).filter(t=>!prior.includes(t)).map(t=>t[0])};
  }
  function local(p) {
    return p.best.map((score,i)=>({i,score})).filter(row=>row.score>0)
      .sort((a,b)=>b.score-a.score || a.i-b.i);
  }
  function rankTitle(rank) {
    if(rank===1) return '回收之王';
    if(rank<=3) return '巅峰机长';
    if(rank<=10) return '十强飞行员';
    if(rank<=100) return '百强先锋';
    return '';
  }
  return {titles,create,total,owned,active,serialize,restore,grade,record,local,rankTitle};
}());

// Public scores use one lifetime board. Keep its response in memory only.
function createBoard(mini,version) {
  let enabled=!!(mini && version>=9510 &&
    ['submitScore','getRankList','getMyRank'].every(k=>typeof mini[k]==='function'));
  let cache,expires=0,pending,submitting=false,submitted=0,uncertain=0;
  const options={board:1,period:'all'};
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function failed(e) {
    if(e && [1005,1006,10002,10003].includes(e.errCode)) enabled=false;
    throw e;
  }
  async function read(name) {
    for(let n=0;;n++) {
      try {return await mini[name](options);}
      catch(e) {
        if(e.errCode===2002 && n<3) await delay(500*Math.pow(2,n));
        else if((e.errCode===2008 || e.errCode===2999) && !n) await delay(900);
        else failed(e);
      }
    }
  }
  async function load() {
    const pair=await Promise.all([read('getRankList'),read('getMyRank')]);
    const rows=pair[0].data, me=pair[1];
    if(!Array.isArray(rows) || !me || !['EXACT','OVER_LIMIT','NO_SCORE','NOT_PARTICIPATING'].includes(me.status))
      throw new Error('榜单格式错误');
    if(me.status==='EXACT') {
      submitted=Math.max(submitted,me.score);
      if(submitted>=uncertain) uncertain=0;
    }
    cache={rows,me};
    expires=Date.now()+45000;
    return cache;
  }
  async function list() {
    if(!enabled) return null;
    if(cache && Date.now()<expires) return cache;
    if(!pending) pending=load();
    try {return await pending;} finally {pending=null;}
  }
  async function submit(score) {
    if(!enabled || pending || submitting || !Number.isInteger(score) || score<=Math.max(submitted,uncertain) || score>20000) return;
    submitting=true;
    try {
      const result=await mini.submitScore({board:1,score});
      submitted=Math.max(score,result.score);
      cache=null;
    } catch(e) {
      if(e.errCode===2004) {
        uncertain=score;
        cache=null;
        await list();
      } else failed(e);
    } finally {submitting=false;}
  }
  return {list,submit,get enabled(){return enabled;},get busy(){return submitting;},
    get best(){return submitted;},get uncertain(){return uncertain;}};
}
