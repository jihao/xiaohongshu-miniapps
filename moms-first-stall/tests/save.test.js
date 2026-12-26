const test=require('node:test')
const assert=require('node:assert/strict')
const Save=require('../app/save')
const Rank=require('../app/rank')
const G=Save.game
const meta={previous:null,practice:false,round:1,board:[],sound:true,tutorial:0}
const save=(s,fields={})=>Save.pack(s,{...meta,...fields})
function restore(s,fields) {
  const data=Save.unpack(save(s,fields))
  assert.deepEqual(data.s,s)
  return data
}
function container(storage={},version='9460000') {
  return {launchOptions:{miniToolEnv:{buildVersion:version}},miniTool:{
    getStorage:async()=>({data:''}),setStorage:async()=>({errMsg:'setStorage:ok'}),...storage}}
}
test('从引导中断点恢复，再次开局前保留现有账目和个人记录',()=>{
  const s=G.start(11), a=G.starter(s)
  G.chooseStart(s,1)
  G.chooseStart(s,a.source)
  G.trade(s,a.item,a.qty,'buy')
  const shopping=restore(s,{tutorial:2})
  assert.equal(shopping.s.moves.length,2)
  assert.deepEqual(shopping.starter,a)
  G.travel(s,a.place)
  const ready=restore(s,{tutorial:3})
  assert.equal(ready.s.day,2)
  G.trade(ready.s,a.item,a.qty,'sell')
  assert.equal(ready.s.cash,500-12+a.gain)
  assert.equal(ready.evenings[0].bag[a.item],a.qty)
  assert.equal(ready.mornings[0].moves.length,1)
  const board=[{seed:11,profit:12345,round:1}]
  const fresh=restore(G.start(12),{board,round:2,sound:false})
  assert.deepEqual(fresh.meta.board,board)
  assert.equal(fresh.meta.sound,false)
})
test('夜校、帮工、借款、还款、存折、分红恢复无重复，重做截断后续交易',()=>{
  const s=G.start(7)
  G.bank(s,'borrow',320)
  G.bank(s,'save',210)
  G.act(s,'work')
  G.travel(s,2)
  G.bank(s,'withdraw',35)
  G.bank(s,'repay',200)
  restore(s)
  while(s.day<5) G.travel(s,0)
  G.decide(s,0)
  while(s.day<7) G.travel(s,1)
  const {s:round,evenings}=restore(s)
  assert.equal(round.log.filter(e=>e.delta===28).length,1)
  assert.equal(round.debt,0)
  const retry=Save.clone(evenings[3])
  G.travel(retry,2)
  G.decide(retry,1)
  const data=restore(retry,{previous:round.cash,practice:true})
  assert.equal(data.meta.practice,true)
  assert.equal(data.mornings.length,5)
  assert.equal(data.s.log.filter(e=>e.memory).length,1)
  assert.equal(data.s.log.find(e=>e.memory).memory,'shop')
})
test('保存梅姐改兜中的货，次日只送回一次',()=>{
  const s=G.start(12)
  G.trade(s,0,1,'buy')
  G.travel(s,1)
  G.alter(s,1)
  const {s:next}=restore(s)
  G.travel(next,1)
  assert.equal(restore(next).s.bag[3],1)
})
test('整月重放可重建每日快照和结算，最高战绩保留，已提交状态跨重开',async()=>{
  for(let seed=0;seed<50;seed++) {
    const s=G.start(seed), plan=G.example(s.month)
    for(const a of plan.route) {
      if(a.buy===1) G.chooseStart(s,a.source)
      while(s.day<a.buy) G.travel(s,a.source)
      G.trade(s,a.item,a.qty,'buy')
      G.travel(s,a.place)
      G.trade(s,a.item,a.qty,'sell')
    }
    while(s.day<30) G.travel(s,0)
    G.finish(s,true)
    const board=[{round:1,profit:s.cash-500,seed}]
    const d=restore(s,{board,rank:'sending'})
    assert.equal(d.meta.rank,'unknown')
    assert.equal(d.meta.board[0].profit,plan.cash-500)
    assert.deepEqual(G.outcome(d.s),G.outcome(s))
    assert.equal(d.evenings.length,29)
    assert.equal(d.mornings.length,30)
    assert.ok(Rank.eligible(d.s,false))
    assert.ok(!Rank.eligible(d.s,true))
    const rank=Rank.connect()
    rank.restore(d.s,d.meta.rank)
    assert.equal(rank.status(d.s),'unknown')
    assert.ok(Buffer.byteLength(save(s))<1024*1024)
    for(const day of [1,6,15,25,30]) {
      const m=d.mornings[day-1]
      assert.equal(m.day,day)
      assert.equal(Save.unpack(save(m)).s.cash,m.cash)
    }
  }
})
test('借满停业、到期欠款和破产结局恢复一致',()=>{
  const s=G.start(323)
  while(!s.finished) {
    if(G.credit(s)) G.bank(s,'borrow',G.credit(s))
    G.travel(s,0)
  }
  const d=restore(s)
  assert.equal(d.s.shortfall,81)
  assert.equal(G.outcome(d.s).key,'debt')
  assert.equal(d.mornings.length,d.s.day)
})
test('9.46 起正常读写，兼容空值和异步启动参数，未知版本不写',async()=>{
  let calls=0
  for(const version of [9459999,0,'bad']) {
    const db=Save.connect(container({getStorage:()=>{calls++}},version))
    await db.load()
    assert.equal(db.status(),'unsupported')
  }
  assert.equal(calls,0)
  const x=container({getLaunchOptions:async()=>container().launchOptions,getStorage:async()=>({data:null})},0)
  const db=Save.connect(x)
  assert.equal(await db.load(),null)
  assert.equal(db.status(),'ready')
  await db.write(G.start(45),meta)
  assert.equal(db.status(),'saved')
})
test('网络或存储错误、格式损坏、错误金额均锁定旧档，重试后才允许写',async()=>{
  const s=G.start(8), good=save(s)
  let writes=0
  for(const raw of ['{',JSON.stringify({...JSON.parse(good),cash:80000}),undefined,JSON.stringify({...JSON.parse(good),moves:[['finish',true]]})]) {
    const x=container({getStorage:async()=>({data:raw}),setStorage:async()=>{writes++;return {errMsg:'setStorage:ok'}}})
    const db=Save.connect(x)
    await db.load()
    await db.write(s,meta)
    assert.equal(db.status(),'blocked')
    assert.equal(writes,0)
  }
  const x=container({getStorage:async()=>{throw Error('failed')}})
  const db=Save.connect(x)
  await db.load()
  assert.equal(db.status(),'blocked')
  x.miniTool.getStorage=async()=>({data:good})
  assert.deepEqual((await db.load()).s,s)
})
test('仅接受确认成功的回执，失败可重试；连续操作串行保存末次快照',async()=>{
  const s=G.start(123)
  let resolve,raw
  const x=container({setStorage:async()=>({errMsg:'setStorage:fail'})})
  const db=Save.connect(x)
  await db.load()
  await db.write(s,meta)
  assert.equal(db.status(),'failed')
  const calls=[]
  x.miniTool.setStorage=({data})=>{
    calls.push(JSON.parse(data).day)
    if(calls.length===1) return new Promise(r=>{resolve=r})
    raw=data
    return {errMsg:'setStorage:ok'}
  }
  const first=db.write(s,meta)
  G.travel(s,1)
  db.write(s,meta)
  G.travel(s,2)
  db.write(s,meta)
  assert.deepEqual(calls,[1])
  resolve({errMsg:'setStorage:ok'})
  await first
  assert.deepEqual(calls,[1,3])
  assert.deepEqual(Save.unpack(raw).s,s)
  assert.equal(db.status(),'saved')
})
