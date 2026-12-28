(function(root){
  'use strict';
  const {shops,challenge}=typeof module==='object'?require('./shops'):root.Menu;
  const key='snack-cat-ladder-v1';
  const valid=n=>Number.isSafeInteger(n) && n>=0 && n<=1000;
  const fresh=()=>({records:shops.map(()=>0),paws:shops.map(()=>false),cleared:0,muted:false,pending:0});
  function legacy(read) {
    const data=fresh();
    shops.forEach((shop,i)=>{
      const n=Number(read('snack-cat-best'+(i?'-'+i:'')));
      if (valid(n) && n>0) {
        data.records[i]=n;
        data.paws[i]=read('snack-cat-paw-'+i)==='yes';
        if (i===data.cleared) data.cleared++;
      }
    });
    data.muted=read('snack-cat-muted')==='yes';
    return data;
  }
  function parse(raw) {
    const d=JSON.parse(raw);
    if (!d || !Number.isInteger(d.cleared) || d.cleared<0 || d.cleared>shops.length ||
      !Array.isArray(d.records) || !Array.isArray(d.paws) ||
      d.records.length!==shops.length || d.paws.length!==shops.length ||
      !d.records.every((n,i)=>valid(n) && (i>=d.cleared || n>0)) ||
      !d.paws.every(v=>typeof v==='boolean') || typeof d.muted!=='boolean' ||
      !Number.isInteger(d.pending) || d.pending<0 || d.pending>1000000) throw Error('invalid save');
    return d;
  }
  const total=d=>d.records.slice(0,d.cleared).reduce((sum,n)=>sum+n,0);
  const unlocked=(d,i)=>Number.isInteger(i) && i>=0 && i<shops.length && i<=d.cleared;
  function finish(d,s) {
    const i=s.shop;
    if (!unlocked(d,i) || s.result!=='off' || !valid(s.score) || !s.score || !s.bites.some(n=>n>0)) return null;
    const before=total(d), first=i===d.cleared, record=s.score>d.records[i];
    if (first) d.cleared++;
    if (record) d.records[i]=s.score;
    if (challenge(s).done) d.paws[i]=true;
    return {first,record,gain:total(d)-before};
  }

  function timed(call,ms=7000) {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('timeout')),ms);
      Promise.resolve().then(call).then(r=>{clearTimeout(timer);resolve(r)},e=>{clearTimeout(timer);reject(e)});
    });
  }
  async function version(xhs) {
    const read=o=>{
      const v=Number(o && o.miniToolEnv && o.miniToolEnv.buildVersion);
      return Number.isSafeInteger(v) && v>0?Math.floor(v/1000):0;
    };
    let v=read(xhs && xhs.launchOptions);
    const api=xhs && xhs.miniTool;
    if (!v && api && typeof api.getLaunchOptions==='function') {
      try {v=read(await timed(()=>api.getLaunchOptions(),2300));} catch {}
    }
    return v;
  }
  async function open(xhs,web,notify) {
    const api=xhs && xhs.miniTool, build=await version(xhs);
    const native=api && build>=9460 && typeof api.getStorage==='function' && typeof api.setStorage==='function';
    let data=fresh(), writable=false, writes=Promise.resolve(), migrate=false;
    try {
      if (xhs && !native) throw Error('no storage');
      const raw=native?(await timed(()=>api.getStorage({key}),3500)).data:web.get(key);
      if (raw==='' || raw===null) {
        // Only an empty, successfully read container may import the pre-ladder keys.
        data=legacy(web.get);
        migrate=data.records.some(Boolean) || data.muted;
      } else data=parse(raw);
      writable=true;
    } catch {notify('存档不可用，本次进度仅在当前页面保留');}
    function save() {
      if (!writable) return;
      const serialized=JSON.stringify(data);
      if (!native) {
        try {web.set(key,serialized);} catch {notify('保存失败，本次进度仅在当前页面保留');}
        return;
      }
      writes=writes.then(()=>timed(()=>api.setStorage({key,data:serialized})))
        .catch(()=>notify('保存失败，请稍后重试'));
      return writes;
    }
    if (migrate) save();
    return {data,save,rank:connect(api,build,data,save)};
  }

  // Leaderboard requests run only on user actions. Never persist player names.
  function connect(api,build,data,save,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))) {
    let enabled=!!(build>=9510 && api && ['getRankList','getMyRank','submitScore'].every(k=>typeof api[k]==='function'));
    let cache,loading,sending=false,confirmed=0;
    function checkError(e) {
      if (e && [1005,1006,10002,10003].includes(e.errCode)) {enabled=false;cache=null;}
    }
    async function query(method) {
      for (let n=0;;n++) {
        if (!enabled) throw Error('unavailable');
        try {return await timed(()=>api[method]({board:1,period:'all'}));}
        catch(e) {
          checkError(e);
          if (e && e.errCode===2002 && n<3) await wait(500*(2**n));
          else if (e && [2008,2999].includes(e.errCode) && n===0) await wait(1000);
          else throw e;
        }
      }
    }
    function confirm(score) {
      confirmed=Math.max(confirmed,score);
      if (data.pending && confirmed>=data.pending) {data.pending=0;save();}
    }
    async function fetchBoard() {
      const [list,me]=await Promise.all([query('getRankList'),query('getMyRank')]);
      if (!list || !Array.isArray(list.data) || !me ||
          !['EXACT','OVER_LIMIT','NO_SCORE','NOT_PARTICIPATING'].includes(me.status) ||
          (me.status==='EXACT' && (!Number.isInteger(me.rank) || me.rank<1 || me.rank>500 || !Number.isFinite(me.score)))) throw Error('invalid rank');
      if (me.status==='EXACT') confirm(me.score);
      const rows=list.data.filter(r=>r && Number.isInteger(r.rank) && r.rank>0 && r.rank<=100 && Number.isFinite(r.score))
        .slice(0,100).sort((a,b)=>a.rank-b.rank);
      if (rows.length!==list.data.length) throw Error('invalid rows');
      cache={rows,me,until:Date.now()+45000};
      return cache;
    }
    async function read() {
      if (!enabled || sending) return null;
      if (cache && cache.until>Date.now()) return cache;
      if (!loading) loading=fetchBoard().finally(()=>{loading=null;});
      return loading;
    }
    const canSend=()=>enabled && !sending && !loading && total(data)>Math.max(confirmed,data.pending);
    async function submit() {
      if (!canSend()) return;
      const score=total(data);
      sending=true;
      try {
        const result=await timed(()=>api.submitScore({board:1,score}));
        if (!result || !Number.isFinite(result.score) || result.score<score) throw Error('unknown');
        confirm(result.score);
      } catch(e) {
        checkError(e);
        if (e && e.errCode && e.errCode!==2004) throw e;
        // A timeout or 2004 can mean the write succeeded. Reconcile by reading only.
        data.pending=score;save();
      } finally {sending=false;cache=null;}
      return read();
    }
    return {read,submit,canSend,get enabled(){return enabled},get confirmed(){return confirmed}};
  }
  const api={fresh,legacy,parse,total,unlocked,finish,open,connect};
  if (typeof module==='object') module.exports=api;
  else root.Ladder=api;
})(globalThis);
