'use strict';
const DownhillRank=(()=>{
  const key='downhill-total-v1';
  const points=(stars,time,tricks)=>1000*stars+Math.max(0,12000-Math.round(time*100))+tricks;
  function restore(data,medals){
    let saved;
    try { saved=JSON.parse(data); } catch(e) { saved=null; }
    // Older saves have stars, but no time and trick score from the same run.
    return medals.map((stars,i)=>{
      const n=Array.isArray(saved) && saved[i];
      return Number.isInteger(n) && n>=1000 && n<=90000?Math.max(n,stars*1000):stars*1000;
    });
  }
  function online(api,version,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
    let enabled=!!(version>=9510 && api && ['getRankList','getMyRank','submitScore'].every(k=>typeof api[k]==='function'));
    let cache,until=0,reading,writing,revision=0,uncertain=false;
    const query={board:1,period:'all'};
    function denied(error){
      if(error && [1005,1006,10002,10003].includes(error.errCode))enabled=false;
    }
    async function request(name,args){
      let timer;
      try{
        const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),7000);});
        return await Promise.race([api[name](args),timeout]);
      }finally{clearTimeout(timer);}
    }
    async function read(name){
      for(let i=0;;i++){
        try{return await request(name,query);}
        catch(e){
          denied(e);
          if(!enabled || !e || e.errCode!==2002 || i>=3)throw e;
          await delay(500*2**i);
        }
      }
    }
    async function refresh(ticket){
      const [list,me]=await Promise.all([read('getRankList'),read('getMyRank')]);
      const valid=row=>row && Number.isInteger(row.rank) && row.rank>0 && Number.isFinite(row.score);
      if(!list || !Array.isArray(list.data) || !list.data.every(valid) || !me ||
        !['EXACT','NO_SCORE','OVER_LIMIT','NOT_PARTICIPATING'].includes(me.status) ||
        (me.status==='EXACT' && !valid(me)))throw Error('榜单数据不完整');
      const result={rows:list.data.slice(0,100),me};
      if(ticket===revision){
        cache=result;
        until=Date.now()+45000;
      }
      return result;
    }
    async function list(){
      if(writing)await writing;
      if(!enabled)return null;
      if(cache && Date.now()<until)return cache;
      if(reading)return reading;
      const task=reading=refresh(revision);
      try{return await task;}finally{if(reading===task)reading=null;}
    }
    // One write per real finish. Unknown outcomes are checked by reading the
    // standings, never by repeating the write from a replay or a screen redraw.
    async function submit(score){
      if(!enabled || !Number.isInteger(score) || score<=0 || score>1000000)return;
      const ticket=++revision;
      cache=reading=null;
      writing=(async()=>{
        try{
          const result=await request('submitScore',{board:1,score});
          if(!result || !Number.isFinite(result.score))throw Error('缺少回执');
          if(ticket===revision)uncertain=false;
        }catch(e){
          denied(e);
          if(ticket===revision)uncertain=enabled;
        }
      })();
      await writing;
      if(ticket===revision)writing=null;
    }
    return {list,submit,get enabled(){return enabled},get uncertain(){return uncertain}};
  }
  return {key,points,restore,online};
})();
