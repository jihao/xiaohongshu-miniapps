const G=require('../app/game')
const assert=require('node:assert/strict')
const strategies=['stay','shuttle','street','deals','follow','flex','single']
function trade(s,item,side,qty=Infinity) {
  const n=Math.min(qty,G.limit(s,item,side))
  if(n<G.minimum(s,item,side)) return 0
  G.trade(s,item,n,side)
  return n
}
function unload(s,orders) {
  s.bag.forEach((n,i)=>{if(n) trade(s,i,'sell')})
  const c=G.order(s)
  if(orders && c && c.quantity) G.accept(s)
}
// 只用本地报盘、常收品类和公开风声。没有预知下一日的报价。
function plan(s,strategy) {
  const day=s.day+1, quotes=G.quotes(s), f=G.forecast(s,day)
  let places=G.openPlaces(day).map((_,i)=>i)
  // 固定双站对照组在第 15 天所有地点解锁后，才开始限制选站。
  if(Array.isArray(strategy) && day>=15) places=[strategy[(day-15)%2]]
  if(strategy==='stay') places=[0]
  if(strategy==='shuttle') places=[s.place===0?2:0]
  if(strategy==='street' && s.place!==0) return {place:0,items:[]}
  // 只看手头这站的特价货和各地常收品类，不接临单。
  if(strategy==='simple') {
    const deal=G.special(s,s.day,s.place)
    const next=deal && places.find(p=>p!==s.place && G.specialties[p].includes(deal.item))
    return {place:next==null?(s.place+1)%places.length:next,items:deal?[deal]:[]}
  }
  if(strategy==='follow') {
    const hot=f.slice().reverse().find(e=>G.limit(s,e.item,'buy'))
    if(hot) return {place:hot.place,items:[{item:hot.item}]}
    const deal=G.special(s,s.day,s.place)
    if(!deal) return {place:(s.place+1)%places.length,items:[]}
    const place=places.find(p=>p!==s.place && G.specialties[p].includes(deal.item))
    return {place:place===undefined?(s.place+1)%places.length:place,items:[deal]}
  }
  let best=null
  for(const place of places) {
    const news=f.find(e=>e.place===place), local=G.specialties[place]
    const items=[]
    let score=0
    for(let i=0;i<quotes.length;i++) {
      const cost=quotes[i][2], available=G.limit(s,i,'buy')
      if(!available && !s.bag[i]) continue
      const event=strategy!=='deals' && news && news.item===i
      const ratio=event?(news.rush?2.3:news.rumor?1.34:1.38):local.includes(i)?1.06:.88
      const estimate=G.normal[i]*ratio
      const volume=event?Math.round((news.low+news.high)/2):Math.ceil(G.capacity(day)*(local.includes(i) ? .31 : .11))
      const n=Math.min(available,volume-s.bag[i])
      score+=Math.min(volume,s.bag[i])*(estimate-.72*G.normal[i])
      if(n<=0 || estimate<=cost || (strategy==='deals' && cost>=G.normal[i]*.9)) continue
      const gain=(estimate-cost)*n
      items.push({item:i,n,gain,event})
    }
    items.sort((a,b)=>b.gain-a.gain)
    if(strategy==='single') items.splice(1)
    score+=items.reduce((v,x)=>v+x.gain,0)
    if(!best || score>best.score) best={place,items,score}
  }
  return best
}
// 每个融资组使用相同的商品挑选算法，只改变资金决策。
function finance(s,mode) {
  if(mode==='cash') return
  if(mode==='max') {
    const n=G.credit(s)
    if(n) G.bank(s,'borrow',n)
    return
  }
  const pay=G.bankLimit(s,'repay')
  if(pay) G.bank(s,'repay',pay)
  if(!G.credit(s)) return
  const options=G.forecast(s,s.day+1)
  const f=options.slice().reverse().find(e=>!e.rumor || e.rush)
  if(!f || (!f.rush && G.quotes(s)[f.item][2]>G.normal[f.item]*1.1)) return
  const [,,cost,stock]=G.quotes(s)[f.item]
  if(!cost) return
  const needed=cost*Math.min(stock,Math.max(0,f.low-s.bag[f.item]),G.room(s)-G.used(s))-G.budget(s)
  if(needed<=0) return
  const n=Math.min(needed,Math.floor(G.credit(s)*.65),Math.max(100,G.budget(s)))
  if(n) G.bank(s,'borrow',n)
}
// 街坊组只使用当日信息。尽量保护次日的借款资格，闲钱过夜存入存折。
function neighbor(s) {
  if(s.savings) G.bank(s,'withdraw',s.savings)
  const options=G.chores(s).filter(c=>c.ok)
  const pick=options.find(c=>c.key==='work' && G.budget(s)<200)
    || options.find(c=>c.key==='clinic' && s.energy<28 && s.day<29)
    || options.find(c=>c.key==='help' && s.rep<75)
    || options.find(c=>c.key==='space' && G.net(s)>-c.money*6 && G.used(s)>=G.room(s)*.5)
  if(pick) G.act(s,pick.key)
}
function play(seed,strategy,trace=false,base=G.start(seed),stats,mode='cash') {
  const s=Object.assign({},base,{bag:base.bag.slice(),bought:base.bought.slice(),sold:base.sold.slice(),avg:base.avg.slice(),log:[]})
  if(stats && stats.guide) {
    const a=G.starter(s)
    if(a) {
      G.chooseStart(s,a.source)
      G.trade(s,a.item,a.qty,'buy')
      G.travel(s,a.place)
      G.trade(s,a.item,a.qty,'sell')
      stats.orders++
      stats.gain+=a.gain
    }
  }
  const rows=[]
  for(;;) {
    const first=s.log.length
    const scene=stats && stats.path && G.life(s)
    if(scene) {
      const index=scene.options.findIndex(a=>a.ok && stats.path.includes(a.path))
      if(index>=0) G.decide(s,index)
    }
    unload(s,strategy!=='simple')
    if(mode==='local') neighbor(s)
    finance(s,mode)
    let dest=s.day<G.days?plan(s,strategy):null
    if(dest && stats && stats.rare) {
      const r=s.month[s.day+1].rare
      if(r && r.kind==='sale') dest={place:r.place,items:[]}
      else if(r && (G.limit(s,r.item,'buy') || s.bag[r.item]))
        dest={place:r.place,items:[{item:r.item,n:Math.max(0,r.count-s.bag[r.item])}]}
    }
    if(dest) for(const x of dest.items) trade(s,x.item,'buy',x.n)
    if(stats && stats.at && s.bought.some(Boolean)) {
      stats.at[s.place]++
      if(s.sold.some(Boolean)) stats.both++
      if(s.place!==dest.place) stats.transfers.add(s.place+'-'+dest.place)
    }
    if(mode==='local' && G.bankLimit(s,'save')) G.bank(s,'save',G.bankLimit(s,'save'))
    const day=s.day,place=s.place
    if(dest) G.travel(s,dest.place)
    else G.finish(s,true)
    if(trace) rows.push([day,G.districts[place],s.log.slice(first).filter(e=>e.delta || e.label.startsWith('借息')).map(e=>e.label+(e.delta?' '+e.delta:'')).join('，'),s.cash].join(' | '))
    if(s.finished) break
  }
  if(stats) {
    if(stats.loans) {
      if(s.borrowDay) stats.borrowers++
      if(s.debt) stats.defaults++
      stats.interest+=s.accrued
      assert.equal(s.debt,s.accrued+s.log.filter(e=>e.label.startsWith('借款') || e.label==='归还本息').reduce((v,e)=>v+e.delta,0))
      assert.equal(s.savings,s.earned-s.log.filter(e=>['存入存折','取出存款'].includes(e.label)).reduce((v,e)=>v+e.delta,0))
      if(s.finished && !s.shortfall) assert.equal(s.debt+s.savings,0)
    }
    if(s.shortfall) stats.broke[s.day]++
    if(s.log.some(e=>e.label.startsWith('应急折卖'))) stats.discounted++
  }
  assert.equal(s.cash,G.initial+s.log.reduce((sum,e)=>sum+e.delta,0))
  if(trace) console.log(rows.join('\n'),{debt:s.debt,interest:s.accrued,short:s.shortfall})
  return s.cash
}
function witness(seed,base=G.start(seed)) {
  const s=base
  const plan=G.example(s.month)
  for(const leg of plan.route) {
    if(leg.buy===1) G.chooseStart(s,leg.source)
    while(s.day<leg.buy) G.travel(s,leg.source)
    G.trade(s,leg.item,leg.qty,'buy')
    G.travel(s,leg.place)
    G.trade(s,leg.item,leg.qty,'sell')
    assert.equal(G.used(s),0)
  }
  while(s.day<G.days) G.travel(s,2)
  G.finish(s,true)
  assert.equal(s.cash,plan.cash)
  assert.ok(s.cash>=G.goal)
  return s.cash
}
function report(count,first) {
  const results=Object.fromEntries(strategies.map(k=>[k,[]]))
  const examples={}, pressure=Object.fromEntries(strategies.map(k=>[k,{broke:Array(G.days+1).fill(0),discounted:0}]))
  Object.assign(pressure.flex,{at:G.places.map(()=>0),both:0,transfers:new Set()})
  let viable=0,low=Infinity,high=0,sum=0
  for(let seed=first;seed<first+count;seed++) {
    const s=G.start(seed)
    const costs=s.month.slice(1).reduce((v,d)=>v+d.bill.total,0)
    low=Math.min(low,costs)
    high=Math.max(high,costs)
    sum+=costs
    for(const k of strategies) {
      const cash=play(seed,k,false,s,pressure[k])
      results[k].push(cash)
      if(cash>=G.jackpot+G.initial && !examples[k]) examples[k]={seed,cash}
    }
    if(witness(seed,s)>=G.goal) viable++
  }
  const {at,both,transfers}=pressure.flex
  console.log({first,count,viable,examples,low,high,average:sum/count,followFailures:pressure.follow.broke,at,both,transfers:transfers.size})
  console.table(strategies.map(strategy=>{
    const a=results[strategy].sort((a,b)=>a-b)
    const pct=x=>a[Math.ceil(x*count)-1]
    const hit=goal=>a.filter(v=>v>=goal).length
    const {broke,discounted}=pressure[strategy]
    return {strategy,broke:broke.reduce((a,b)=>a+b),early:broke.slice(0,8).reduce((a,b)=>a+b),discounted,stall:hit(G.stall),tenK:hit(G.goal),hundredK:hit(100000),
      halfMillion:hit(G.jackpot),net500k:hit(G.jackpot+G.initial),
      p10:pct(.1),median:pct(.5),p90:pct(.9),p99:pct(.99),max:a.at(-1)}
  }))
}
// 同一局只去掉日常开销，保持货源、事件及选站算法不变。
function compareBills(count,first) {
  const rows=strategies.map(strategy=>({strategy,before3k:0,after3k:0,before10k:0,after10k:0,before500k:0,after500k:0}))
  for(let seed=first;seed<first+count;seed++) {
    const s=G.start(seed)
    const free={...s,month:s.month.map(d=>d && {...d,bill:{living:0,rent:0,extra:0,total:0}})}
    for(const row of rows) {
      for(const [key,base] of [['before',free],['after',s]]) {
        const v=play(seed,row.strategy,false,base)
        if(v>=G.stall) row[key+'3k']++
        if(v>=G.goal) row[key+'10k']++
        if(v>=G.jackpot+G.initial) row[key+'500k']++
      }
    }
  }
  console.table(rows)
}
function comparePairs(count,first) {
  const pairs=[]
  for(let i=0;i<G.places.length;i++) for(let j=0;j<G.places.length;j++) {
    if(i!==j) pairs.push({path:[i,j],cash:[],wins:0,losses:0})
  }
  for(let seed=first;seed<first+count;seed++) {
    const s=G.start(seed), free=play(seed,'flex',false,s)
    for(const pair of pairs) {
      const value=play(seed,pair.path,false,s)
      pair.cash.push(value)
      if(value>free) pair.wins++
      if(value<G.initial) pair.losses++
    }
  }
  console.table(pairs.map(({path,cash,wins,losses})=>({
    path:path.map(i=>G.districts[i]).join('→'),
    median:cash.sort((a,b)=>a-b)[Math.ceil(count/2)-1],wins,losses,
    net500k:cash.filter(v=>v>=G.initial+G.jackpot).length
  })).sort((a,b)=>b.median-a.median))
}
// 去掉赶集加价，按相同价格底表、开销与公开预报比较。只改卖价和相应的现场报道。
function withoutFairs(s) {
  const month=s.month.map(day=>{
    if(!day || !day.bonus) return day
    const quotes=day.quotes.map((market,p)=>market.map(([bid,n,ask,qty],i)=>[bid-day.bonus[p][i],n,ask,qty]))
    const events=day.events.map(e=>({...e,quote:quotes[e.place][e.item].slice(0,2)}))
    return {...day,quotes,events,bonus:undefined}
  })
  return {...s,month}
}
function compareFairs(count,first) {
  const rows=[]
  for(const strategy of ['simple','deals','follow','flex']) for(const fairs of [false,true]) {
    rows.push({strategy,fairs,cash:[],broke:Array(G.days+1).fill(0),discounted:0})
  }
  for(let seed=first;seed<first+count;seed++){
    const s=G.start(seed), original=withoutFairs(s)
    for(const row of rows){
      const cash=play(seed,row.strategy,false,row.fairs?s:original,row)
      row.cash.push(cash)
    }
  }
  console.table(rows.map(({strategy,fairs,cash,broke})=>{
    const hit=n=>cash.filter(v=>v>=n).length
    return {strategy,fairs,failed:broke.reduce((a,b)=>a+b),profit:hit(G.initial+1),stall:hit(G.stall),
      goal:hit(G.goal),net500k:hit(G.initial+G.jackpot),median:cash.sort((a,b)=>a-b)[Math.ceil(count/2)-1]}
  }))
}
function compareCredit(count,first) {
  const rows=[]
  for(const strategy of ['follow','flex']) for(const mode of ['cash','bridge','max','local']) {
    rows.push({strategy,mode,loans:true,borrowers:0,defaults:0,interest:0,broke:Array(G.days+1).fill(0),discounted:0,cash:[]})
  }
  for(let seed=first;seed<first+count;seed++) {
    const base=G.start(seed)
    for(const row of rows) {
      const v=play(seed,row.strategy,false,base,row,row.mode)
      row.cash.push(v)
      if(!row.example && v>=G.jackpot+G.initial) row.example=seed
    }
    witness(seed,base)
  }
  console.table(rows.map(r=>{
    const a=r.cash.sort((a,b)=>a-b)
    const hit=n=>a.filter(v=>v>=n).length
    return {strategy:r.strategy,mode:r.mode,borrowers:r.borrowers,defaults:r.defaults,
      failed:r.broke.reduce((x,y)=>x+y),avgInterest:Math.round(r.interest/(r.borrowers||1)),
      goal:hit(G.goal),median:a[Math.ceil(count/2)-1],p90:a[Math.ceil(.9*count)-1],
      net500k:hit(G.initial+G.jackpot),max:a.at(-1),example:r.example}
  }))
}
if(require.main===module) {
  const run=process.argv[4]==='fairs'?compareFairs:process.argv[4]==='credit'?compareCredit:process.argv[4]==='pairs'?comparePairs:process.argv[4]==='compare'?compareBills:report
  run(Number(process.argv[2]||10000),Number(process.argv[3]||1))
}
module.exports={play,strategies,witness,withoutFairs}
