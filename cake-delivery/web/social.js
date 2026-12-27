'use strict';
function Social(api,records,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))) {
  let forbidden=false;
  let cache, pending, sent;
  const params={board:1,period:'all'};
  const valid=score=>Number.isInteger(score) && score>=0 && score<=Drive.levels.length*100;
  const has=name=>!!api && typeof api[name]==='function';
  const online=()=>!forbidden && records.version()>=9510000 &&
    ['getRankList','getMyRank','submitScore'].every(has);
  const sharing=()=>records.version()>=9530000 && has('share');
  function board() {
    const rows=records.best.filter(Boolean);
    return {completed:rows.length,score:rows.reduce((sum,r)=>sum+r.score,0)};
  }
  async function request(method,params,attempt=0) {
    try { return await api[method](params); }
    catch(e) {
      const code=e && e.errCode;
      if(code===1005 || code===10003) forbidden=true;
      if((code===2002 && attempt<3) || ((code===2008 || code===2999) && attempt===0)) {
        await delay(500*Math.pow(2,attempt));
        return request(method,params,attempt+1);
      }
      throw e;
    }
  }
  function read() {
    if(!online()) throw Error();
    if(cache && Date.now()-cache.at<45000) return Promise.resolve(cache);
    if(pending) return pending;
    const task=Promise.all([request('getRankList',params),request('getMyRank',params)])
      .then(([list,mine])=>{
        if(!online() || !list || !Array.isArray(list.data) || !mine ||
          !['EXACT','NO_SCORE','OVER_LIMIT','NOT_PARTICIPATING'].includes(mine.status)) throw Error();
        if(mine.status==='EXACT' && (!Number.isInteger(mine.rank) || mine.rank<1 || !valid(mine.score))) throw Error();
        const data=list.data.filter(r=>r && Number.isInteger(r.rank) && r.rank>0 && valid(r.score));
        const result={data,mine,at:Date.now()};
        if(pending===task) {
          cache=result;
          if(mine.status==='EXACT' && (!sent || mine.score>=sent.score)) sent={score:mine.score,state:'已上榜'};
        }
        return result;
      });
    pending=task;
    const clear=()=>{if(pending===task) pending=null;};
    task.then(clear,clear);
    return task;
  }
  const submitted=b=>!!sent && sent.score>=b.score;
  async function submit(b) {
    if(!online()) throw Error();
    const current=board();
    if(!current.completed || !valid(b.score) || submitted(b) || b.score!==current.score) return;
    const entry=sent={score:b.score,state:'正在提交'};
    try {
      const result=await api.submitScore({board:params.board,score:b.score});
      entry.state=result && valid(result.score)?'已提交':'待确认';
    } catch(e) {
      const code=e && e.errCode;
      if(code===1005 || code===10003) forbidden=true;
      if(code && code!==2004) {if(sent===entry) sent=null;throw e;}
      entry.state='待确认';
    }
    cache=pending=null;
    if(entry.state==='待确认') {
      try {
        const mine=await request('getMyRank',params);
        if(mine.status==='EXACT' && valid(mine.score) && mine.score>=b.score) entry.state='已上榜';
      } catch(_) {}
    }
    return entry.state;
  }
  function error(e) {
    if(!online()) return '公开榜暂不可用，仍可查看个人成绩';
    const code=e && e.errCode;
    return code===10002?'暂时无法读取公开排名':code===2002?'榜单准备中，请稍后查看':code===2009?'请求频繁，请稍后再试':
      '暂时无法连接，请稍后再试';
  }
  function share(canvas) {
    if(!sharing()) throw Error();
    return api.share(canvas?{type:'image',image_resource:canvas.toDataURL('image/jpeg',.88)}:{type:'card'});
  }
  function note(canvas,caption) {
    if(!has('postNote')) throw Error();
    return api.postNote({title:'蛋糕派送员 · 甜蜜旅程',content:caption,
      mediaInfo:{image_resources:[{url:canvas.toDataURL('image/jpeg',.88)}]}});
  }
  return {online,board,read,submit,submitted,error,sharing,share,note,canNote:()=>has('postNote'),
    state:b=>submitted(b)?sent.state:''};
}
if(typeof module!=='undefined') module.exports=Social;
