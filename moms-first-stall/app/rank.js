// 榜位 1 固定以万元计分，展示时恢复到元。只缓存短期查询结果，不落盘昵称。
const StallRank=(function(){
  'use strict'
  const game=typeof module!=='undefined'?require('./game'):Stall
  const periods=['all','month','week','day']
  const top=100
  const yuan=score=>Math.round(score*10000)
  function standing(mine) {
    if(mine.status==='EXACT' && Number.isInteger(mine.rank) && mine.rank>=1 && mine.rank<=500 && Number.isFinite(mine.score)) {
      return {place:'第 '+mine.rank+' 名',profit:yuan(mine.score)}
    }
    if(mine.status==='OVER_LIMIT') return {place:'500+',profit:null}
    if(mine.status==='NO_SCORE') return {place:'本期暂无成绩',profit:null}
    if(mine.status==='NOT_PARTICIPATING') return {place:'尚未参加',profit:null}
    return {place:'排名暂不可用',profit:null}
  }
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  function build(options) {
    const n=options && options.miniToolEnv && options.miniToolEnv.buildVersion
    return /^[1-9]\d{6,}$/.test(String(n)) && Number.isSafeInteger(Number(n))?Math.floor(n/1000):0
  }
  function eligible(s,practice) {
    return !practice && s.finished && s.day===game.days && !s.shortfall &&
      !s.debt && !s.savings && s.cash>game.initial && Number.isSafeInteger(s.cash)
  }
  function timed(call) {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('timeout')),8000)
      Promise.resolve().then(call).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})
    })
  }
  function connect(xhs,wait=pause,onChange=()=>{}) {
    const api=xhs && xhs.miniTool
    let enabled=false, cache=new Map()
    const pending=new Map(), sent=new WeakMap()
    async function init() {
      if(!api || !['getRankList','getMyRank','submitScore'].every(k=>typeof api[k]==='function')) return
      let version=build(xhs.launchOptions)
      if(!version && typeof api.getLaunchOptions==='function') {
        try {version=build(await timed(()=>api.getLaunchOptions()))} catch(_) {return}
      }
      enabled=version>=9510
    }
    const ready=init()
    async function request(method,params) {
      for(let n=0;;n++) {
        if(!enabled) throw new Error('disabled')
        try {return await timed(()=>api[method](params))}
        catch(e) {
          const code=e && e.errCode
          if(code===1005 || code===10003) {enabled=false;cache.clear()}
          if(method!=='submitScore' && code===2002 && n<3) await wait(500*Math.pow(2,n))
          else if(method!=='submitScore' && (code===2008 || code===2999) && n===0) await wait(1000)
          else throw e
        }
      }
    }
    async function read(period) {
      await ready
      if(!enabled || !periods.includes(period)) throw new Error('unavailable')
      const hit=cache.get(period)
      if(hit && hit.until>Date.now()) return hit
      if(pending.has(period)) return pending.get(period)
      const params={board:1,period}
      const target=cache
      const task=Promise.all([request('getRankList',params),request('getMyRank',params)]).then(([list,mine])=>{
        if(!Array.isArray(list.data) || !mine || !['EXACT','OVER_LIMIT','NO_SCORE','NOT_PARTICIPATING'].includes(mine.status)) throw new Error('invalid')
        const result={rows:list.data.filter(r=>r && Number.isInteger(r.rank) && r.rank>=1 && r.rank<=top && Number.isFinite(r.score)).slice(0,top),mine,until:Date.now()+45000}
        if(enabled) target.set(period,result)
        return result
      })
      pending.set(period,task)
      try {return await task} finally {if(pending.get(period)===task) pending.delete(period)}
    }
    async function submit(s,practice) {
      await ready
      if(!enabled || !eligible(s,practice) || sent.has(s)) return
      const score=(s.cash-game.initial)/10000
      if(score>1000000) return
      sent.set(s,'sending')
      onChange(s)
      try {
        const result=await request('submitScore',{board:1,score})
        sent.set(s,result && Number.isFinite(result.score)?'done':'unknown')
      } catch(e) {
        if(e && e.errCode && e.errCode!==2004) sent.delete(s)
        else sent.set(s,'unknown')
        throw e
      } finally {
        onChange(s)
        cache=new Map()
        pending.clear()
      }
    }
    function restore(s,state) {
      if(state==='done'||state==='unknown') sent.set(s,state)
    }
    return {restore,ready,available:()=>enabled,read,submit,status:s=>sent.get(s)}
  }
  return {connect,eligible,periods,yuan,standing,top}
})()
if(typeof module!=='undefined') module.exports=StallRank
