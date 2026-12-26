'use strict';

const Records=(()=>{
  // One real result per mission. Scores are derived, never read from storage.
  function score(r) {
    return r.kills*10+r.peak*20+(r.won?1000+r.level*100+r.hp*5:0);
  }
  function result(b) {
    if (b.practice || (b.mode!=='win' && b.mode!=='loss')) return null;
    return {level:b.m.level,won:b.mode==='win',hp:b.hp,kills:b.kills,peak:b.peak,gun:b.gun,
      accuracy:b.shots?Math.round(100*b.hits/b.shots):0};
  }
  function add(rows,r) {
    if (!r) return;
    const index=rows.findIndex(old=>old.level===r.level);
    if (index>=0 && score(rows[index])>=score(r)) return;
    if (index>=0) rows.splice(index,1);
    rows.push(r);
    rows.sort((a,b)=>score(b)-score(a)||b.level-a.level);
  }
  function restore(data,cleared) {
    const rows=[];
    const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
    if (!Array.isArray(data)) return rows;
    for (const r of data.slice(0,100)) {
      if (!r || typeof r.won!=='boolean' || !valid(r.level,Math.min(100,cleared+Number(!r.won))) ||
          !r.level || !valid(r.hp,100) || r.won!==(r.hp>0) || !valid(r.gun,5) ||
          !valid(r.accuracy,100) || !valid(r.kills,200) || !valid(r.peak,r.kills)) continue;
      add(rows,{level:r.level,won:r.won,hp:r.hp,kills:r.kills,peak:r.peak,gun:r.gun,accuracy:r.accuracy});
    }
    return rows;
  }

  // Public names and standings stay in this short-lived cache only.
  function online(api,version) {
    const query={board:1,period:'all'};
    let allowed=!!(version>=9510 && api && ['getMyRank','getRankList','submitScore'].every(k=>typeof api[k]==='function'));
    let cache,until=0,waiting,sending=false,confirmed=0,uncertain=0;
    function fail(error) {
      if (error && [1005,1006,10003].includes(error.errCode)) allowed=false;
      throw error;
    }
    async function read(name) {
      for(let i=0;;i++) {
        try {return await api[name](query)}
        catch(e) {
          if (!e || e.errCode!==2002 || i>=3) fail(e);
          await new Promise(resolve=>setTimeout(resolve,500*(2**i)));
        }
      }
    }
    async function fetchRanks() {
      const [list,me]=await Promise.all([read('getRankList'),read('getMyRank')]);
      if (!list || !Array.isArray(list.data) || !me ||
          !['NO_SCORE','NOT_PARTICIPATING','EXACT','OVER_LIMIT'].includes(me.status) ||
          (me.status==='EXACT' && (!Number.isInteger(me.rank)||!Number.isFinite(me.score)))) throw Error('无效榜单');
      if (me.status==='EXACT') confirmed=Math.max(confirmed,me.score);
      if (confirmed>=uncertain) uncertain=0;
      cache={rows:list.data.slice(0,100),me};
      until=Date.now()+45000;
      return cache;
    }
    async function list() {
      if (!allowed) return null;
      if (cache && Date.now()<until) return cache;
      if (!waiting) waiting=fetchRanks();
      try {return await waiting} finally {waiting=null}
    }
    const canSend=n=>allowed && !waiting && !sending && Number.isInteger(n) && n>Math.max(confirmed,uncertain) && n<=1000000;
    async function submit(n) {
      if (!canSend(n)) return;
      sending=true;
      try {
        const answer=await api.submitScore({board:1,score:n});
        if (!answer || !Number.isFinite(answer.score)) throw {errCode:2004};
        confirmed=Math.max(confirmed,answer.score);
        until=0;
      } catch(e) {
        if (!e || e.errCode!==2004) fail(e);
        uncertain=n;
        until=0;
      } finally {sending=false}
      return list();
    }
    return {list,submit,canSend,get enabled(){return allowed},get pending(){return uncertain>0}};
  }
  return {score,result,add,restore,online};
})();
if (typeof module!=='undefined') module.exports=Records;
