// 一份本机存档。只存确定性行情的种子和已确认操作，重放时由交易规则重新核算余额与库存。
const StallSave=(function(base){
  'use strict'
  const key='moms-first-stall.july'
  const actions=['chooseStart','trade','alter','accept','bank','act','decide','travel','finish']
  const game=Object.assign({},base,{start:seed=>Object.assign(base.start(seed),{moves:[]})})
  function clone(s) {
    return Object.assign({},s,{bag:s.bag.slice(),bought:s.bought.slice(),avg:s.avg.slice(),sold:s.sold.slice(),log:s.log.slice()})
  }
  for(const name of actions) {
    game[name]=function(s,...args) {
      base[name](s,...args)
      // 快照之间共享的旧操作列表保持不变。反复更换起点只需要最后一次。
      s.moves=(name==='chooseStart'?[]:s.moves).concat([[name].concat(args)])
    }
  }
  function check(ok) {if(!ok) throw new Error('存档格式不符')}
  const integer=n=>Number.isSafeInteger(n) && n>=0
  const seedOK=n=>integer(n) && n<4294967296
  function pack(s,meta) {
    return JSON.stringify({format:1,seed:s.seed,moves:s.moves,day:s.day,cash:s.cash,finished:s.finished,
      practice:meta.practice,round:meta.round,board:meta.board,previous:meta.previous,
      tutorial:meta.tutorial,sound:meta.sound,rank:meta.rank==='sending'?'unknown':meta.rank||null})
  }
  function unpack(raw) {
    const v=JSON.parse(raw)
    check(v && v.format===1 && seedOK(v.seed) && integer(v.round) && v.round>0)
    check(typeof v.practice==='boolean' && typeof v.sound==='boolean' && (v.previous===null || integer(v.previous)))
    check([null,'unknown','done'].includes(v.rank) && (!v.rank || v.finished))
    check([0,2,3].includes(v.tutorial))
    check(Array.isArray(v.board) && v.board.length<=10 && v.board.every(row=>row && seedOK(row.seed) &&
      integer(row.round) && row.round>0 && row.round<=v.round && Number.isSafeInteger(row.profit)))
    check(Array.isArray(v.moves) && v.moves.length<=12000)
    const s=game.start(v.seed)
    function snapshot() {
      const copy=clone(s)
      copy.moves=s.moves.slice()
      return copy
    }
    const mornings=[snapshot()], evenings=[]
    const starter=game.starter(s)
    for(const move of v.moves) {
      check(!s.finished && Array.isArray(move) && actions.includes(move[0]) && move.length<=4)
      const [name,...args]=move
      check(args.every(a=>integer(a) || typeof a==='string' || typeof a==='boolean'))
      if(name==='trade') check(['buy','sell'].includes(args[2]))
      if(name==='finish') check(typeof args[0]==='boolean')
      if(name==='travel') evenings.push(snapshot())
      base[name](s,...args)
      s.moves.push(move)
      if(name==='chooseStart') mornings[0]=snapshot()
      if(name==='travel' && !s.finished) mornings.push(snapshot())
    }
    check(s.day===v.day && s.cash===v.cash && s.finished===v.finished)
    if(v.tutorial) {
      check(starter && !s.finished && s.day===v.tutorial-1 && s.bag[starter.item]===starter.qty &&
        s.place===(v.tutorial===2?starter.source:starter.place))
    }
    return {s,mornings,evenings,starter,meta:v}
  }
  function connect(xhs,changed,delay=5000) {
    const api=xhs && xhs.miniTool
    let state='loading',queued=null,active=false,enabled=false
    function notify(value) {
      state=value
      if(changed) changed(value)
    }
    function read(call) {
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('读取超时')),delay)
        Promise.resolve().then(call).then(r=>{clearTimeout(timer);resolve(r)},e=>{clearTimeout(timer);reject(e)})
      })
    }
    const build=o=>Number(o && o.miniToolEnv && o.miniToolEnv.buildVersion)
    async function load() {
      enabled=false
      notify('loading')
      if(!api || typeof api.getStorage!=='function' || typeof api.setStorage!=='function') {
        notify('unsupported')
        return null
      }
      try {
        let n=build(xhs.launchOptions)
        if(!n && typeof api.getLaunchOptions==='function') n=build(await read(()=>api.getLaunchOptions()))
        if(!Number.isSafeInteger(n) || n<9460000) {notify('unsupported');return null}
        const r=await read(()=>api.getStorage({key}))
        check(r && (!r.errMsg || r.errMsg==='getStorage:ok') && (r.data===null || typeof r.data==='string'))
        const result=r.data?unpack(r.data):null
        enabled=true
        notify(result?'saved':'ready')
        return result
      } catch(_) {
        // 解析、读取失败都不能推断为首次使用，禁止随后用默认局覆盖。
        notify('blocked')
        return null
      }
    }
    async function flush() {
      if(active) return
      active=true
      while(queued!==null) {
        const data=queued
        queued=null
        notify('saving')
        // 写入超时只提示用户，不在未知结果时并发重写同一 key。
        const timeout=setTimeout(()=>notify('delayed'),delay)
        let ok=false
        try {
          const r=await api.setStorage({key,data})
          ok=!!r && r.errMsg==='setStorage:ok'
        } catch(_) { /* 保留当前局供下次操作或手动重试 */ }
        clearTimeout(timeout)
        if(queued===null) notify(ok?'saved':'failed')
      }
      active=false
    }
    function write(s,meta) {
      if(!enabled) return
      try {
        check(s.moves.length<=12000)
        queued=pack(s,meta)
      } catch(_) {notify('failed');return}
      return flush()
    }
    return {load,write,status:()=>state}
  }
  return {game,clone,connect,pack,unpack}
})(typeof module!=='undefined'?require('./game'):Stall)
if(typeof module!=='undefined') module.exports=StallSave
