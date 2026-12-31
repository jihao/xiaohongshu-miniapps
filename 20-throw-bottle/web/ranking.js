// Each all-time leaderboard has its own high-water mark, reads and write queue.
(function (root) {
  'use strict'
  const boards=[
    {id:1,name:'闯关星级',unit:'星',rule:'十关累计星数，最高 30 星'},
    {id:2,name:'五投',unit:'分',rule:'完成五投后，按单局最高总分排名'},
    {id:3,name:'远抛',unit:'次',rule:'按连续立住的最高次数排名'}
  ]
  function starCount(stars) {
    return stars.reduce((sum,bits)=>sum+(bits&1)+((bits>>1)&1)+((bits>>2)&1),0)
  }
  function version(options) {
    const n=options && options.miniToolEnv && options.miniToolEnv.buildVersion
    return /^[1-9]\d{6,}$/.test(String(n)) && Number.isSafeInteger(Number(n)) ? Math.floor(n/1000) : 0
  }
  function timed(call) {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('timeout')),8000)
      Promise.resolve().then(call).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})
    })
  }
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  function connect(xhs,onAccess,wait=delay) {
    const api=xhs && xhs.miniTool
    let enabled=false
    // A completed five-throw game can legitimately score zero.
    const state=boards.map(()=>({best:-1,pending:-1,unknown:-1,failed:-1,revision:0}))
    function access(value) {
      enabled=value
      if (onAccess) onAccess(value)
    }
    async function init() {
      if (!api || !['submitScore','getRankList','getMyRank'].every(k=>typeof api[k]==='function')) return
      let v=version(xhs.launchOptions)
      if (!v && typeof api.getLaunchOptions==='function') {
        try { v=version(await timed(()=>api.getLaunchOptions())) } catch (_) {return}
      }
      if (v>=9510) access(true)
    }
    const ready=init()
    async function request(method,params) {
      for (let retry=0;;retry++) {
        if (!enabled) throw new Error('unavailable')
        try { return await timed(()=>api[method](params)) }
        catch (e) {
          const code=e && e.errCode
          if (code===1005 || code===10003) access(false)
          if (code===2002 && method!=='submitScore' && retry<3) await wait(500*Math.pow(2,retry))
          else if ((code===2008 || code===2999) && !retry) await wait(1000)
          else throw e
        }
      }
    }
    function remember(s,mine) {
      if (mine && mine.status==='EXACT' && Number.isFinite(mine.score)) {
        s.best=Math.max(s.best,mine.score)
        if (s.best>=s.unknown) s.unknown=-1
      }
    }
    async function send(board,s) {
      while (enabled && s.pending>Math.max(s.best,s.unknown)) {
        const score=s.pending
        s.pending=-1
        try {
          const result=await request('submitScore',{board,score})
          if (!result || !Number.isFinite(result.score)) throw new Error('unconfirmed')
          s.best=Math.max(s.best,result.score)
          s.unknown=-1
        } catch (e) {
          s.failed=Math.max(s.failed,score)
          if (!e || !e.errCode || e.errCode===2004) {
            // A write may already have succeeded. Reconcile instead of replaying.
            s.unknown=score
            try { remember(s,await request('getMyRank',{board,period:'all'})) } catch (_) {}
          }
        }
        s.revision++
        s.cache=null
        s.reading=null
        if (s.pending<=score) s.pending=-1
      }
    }
    async function record(board,score) {
      await ready
      const s=state[board-1]
      if (!enabled || !s || !Number.isSafeInteger(score) || score<=Math.max(s.best,s.unknown) || score>1000000) return
      s.pending=Math.max(s.pending,score)
      if (s.writing) return s.writing
      s.writing=send(board,s)
      try { await s.writing } finally { s.writing=null }
    }
    async function read(board) {
      await ready
      const s=state[board-1]
      if (!enabled || !s) throw new Error('unavailable')
      if (s.writing) await s.writing
      if (s.cache && Date.now()<s.cache.until) return s.cache
      if (s.reading) return s.reading
      const revision=s.revision, params={board,period:'all'}
      const reading=Promise.all([request('getRankList',params),request('getMyRank',params)]).then(([list,mine])=>{
        if (!list || !Array.isArray(list.data) || !mine ||
            !['EXACT','NOT_PARTICIPATING','OVER_LIMIT','NO_SCORE'].includes(mine.status)) throw new Error('invalid')
        if (revision!==s.revision) return read(board)
        remember(s,mine)
        const rows=list.data.filter(r=>r && Number.isInteger(r.rank) && r.rank>0 && r.rank<=100 && Number.isFinite(r.score)).slice(0,100)
        s.cache={rows,mine,until:Date.now()+45000,unsynced:s.failed>s.best}
        return s.cache
      })
      s.reading=reading
      try { return await reading } finally { if (s.reading===reading) s.reading=null }
    }
    return {record,read,ready,enabled:()=>enabled}
  }
  root.Ranking={boards,starCount,connect}
})(typeof window==='undefined'?module.exports:window)
