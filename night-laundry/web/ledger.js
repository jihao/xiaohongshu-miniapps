(function(root){
  'use strict';
  // Six outcome/shadow tiers, each with 0..16 investigations. The last
  // 9000 values break ties by foreground seconds, within the SDK's 1M cap.
  function score(end,shadows,seen,seconds){
    if(end!==0 && end!==1)return null;
    return ((end*3+2-shadows)*17+seen)*9000+8999-Math.min(8999,seconds);
  }
  function decode(value){
    if(!Number.isInteger(value) || value<0 || value>=6*17*9000)return null;
    const group=Math.floor(value/9000),tier=Math.floor(group/17);
    return {end:tier>=3?1:0,shadows:2-tier%3,seen:group%17,seconds:8999-value%9000};
  }
  function clock(seconds){
    if(seconds===null)return '未计时';
    return String(Math.floor(seconds/60)).padStart(2,'0')+':'+('0'+seconds%60).slice(-2);
  }
  function elapsed(saved,now){
    let start=null,ms=saved;
    function read(){return start===null?ms:ms+Math.max(0,now()-start);}
    return {
      read,
      run(){if(ms!==null && start===null)start=now();},
      stop(){ms=read();start=null;},
      seconds(){return ms===null?null:Math.max(1,Math.ceil(read()/1000));}
    };
  }
  // Each account has just one entry in board 2. A full list is truncated.
  function census(list,mine){
    const minimum=mine.status==='OVER_LIMIT'?501:mine.status==='EXACT'?mine.rank:0;
    const count=Math.max(minimum,list.length);
    return (count>=100 || minimum>list.length?'至少 ':'')+count+' 人';
  }
  function connect(sdk,version,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
    let enabled=version>=9510 && !!sdk && ['submitScore','getRankList','getMyRank'].every(key=>typeof sdk[key]==='function');
    let denied=false;
    const cache={},pending={},writes={};
    async function call(method,args){
      for(let n=0;enabled;n++){
        let timer;
        try{
          const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),6000);});
          const result=await Promise.race([sdk[method](args),timeout]);
          if(!result || result.errCode)throw result||new Error('no response');
          return result;
        }catch(error){
          const code=error && error.errCode;
          if([1005,1006,10003].includes(code))denied=true;
          if(denied || code===10002 && /adapter is unavailable/.test(error.errMsg||''))enabled=false;
          if(method!=='submitScore' && ((code===2002 && n<3) || ([2008,2999].includes(code) && !n))){
            await wait(500*Math.pow(2,n));
          }else throw error;
        }finally{clearTimeout(timer);}
      }
      throw new Error('unavailable');
    }
    function submit(board,value){
      if(!enabled)return Promise.resolve(false);
      delete cache[board];
      delete pending[board];
      // Do not retry unconfirmed writes. The next read asks the host for my rank.
      const task=call('submitScore',{board,score:value}).then(r=>Number.isFinite(r.score),()=>false);
      writes[board]=task;
      return task;
    }
    function read(board){
      if(!enabled)return Promise.reject(new Error('unavailable'));
      if(cache[board] && Date.now()-cache[board].at<45000)return Promise.resolve(cache[board].value);
      if(pending[board])return pending[board];
      const args={board,period:'all'};
      const task=Promise.resolve(writes[board]).then(()=>Promise.all([
        call('getRankList',args),call('getMyRank',args)
      ])).then(([list,mine])=>{
        if(!Array.isArray(list.data) || !['EXACT','NO_SCORE','NOT_PARTICIPATING','OVER_LIMIT'].includes(mine.status) ||
          (mine.status==='EXACT' && (!Number.isInteger(mine.rank) || mine.rank<1 || mine.rank>500)))throw new Error('invalid board');
        const value=board===2?census(list.data,mine):{rows:list.data,mine};
        if(pending[board]===task)cache[board]={at:Date.now(),value};
        return value;
      });
      pending[board]=task;
      function clear(){if(pending[board]===task)delete pending[board];}
      task.then(clear,clear);
      return task;
    }
    return {available:()=>enabled,denied:()=>denied,submit,read};
  }
  root.ledger={score,decode,elapsed,clock,census,connect};
})(typeof window==='undefined'?globalThis:window);
