const {test}=require('node:test')
const assert=require('node:assert/strict')
const G=require('../app/game')
const {play,witness,withoutFairs}=require('./routes')

test('拒绝非法数量、超支、爆仓，不能更改现金和库存',()=>{
  const s=G.start(0)
  for(const n of [-1,0,1.2,NaN,G.limit(s,1,'buy')+1]) assert.throws(()=>G.trade(s,1,n,'buy'))
  for(const side of ['sell','hack',undefined]) assert.throws(()=>G.trade(s,1,1,side))
  assert.deepEqual(s,G.start(0))
  const n=G.limit(s,2,'buy')
  G.trade(s,2,1,'buy')
  G.trade(s,2,n-1,'buy')
  assert.throws(()=>G.trade(s,2,1,'buy'))
  assert.throws(()=>G.trade(s,2,1,'sell'))
  assert.equal(s.cash,500-G.quotes(s)[2][2]*n)
  assert.equal(G.used(s),n)
})

test('首日可换起点，交易后锁定。夜市卖旧货并进新货，厂门口接着卖',()=>{
  const s=G.start(323)
  G.chooseStart(s,2)
  assert.equal(s.place,2)
  assert.throws(()=>G.chooseStart(s,3))
  G.chooseStart(s,0)
  G.trade(s,2,4,'buy')
  assert.throws(()=>G.chooseStart(s,1))
  G.travel(s,2)
  G.trade(s,2,4,'sell')
  G.trade(s,1,8,'buy')
  assert.equal(s.cash,312-G.living)
  assert.throws(()=>G.trade(s,1,1,'sell'))
  G.travel(s,1)
  G.trade(s,1,8,'sell')
  assert.equal(s.cash,624-2*G.living)
  assert.throws(()=>G.chooseStart(s,0))
})

test('混合批次只能卖旧货，次日按剩余旧货和新货计算加权成本',()=>{
  const s=G.start(323)
  G.trade(s,2,4,'buy')
  G.travel(s,0)
  const unit=G.quotes(s)[2][2]
  assert.ok(unit>0)
  G.trade(s,2,1,'buy')
  assert.equal(G.carried(s,2),4)
  G.trade(s,2,1,'sell')
  assert.equal(G.carried(s,2),3)
  assert.throws(()=>G.trade(s,2,4,'sell'))
  G.travel(s,1)
  assert.equal(s.avg[2],(30+unit)/4)
  assert.equal(G.carried(s,2),4)
})

test('同一局的报价、预报、临时订单不受交易、查价和选站影响',()=>{
  const a=G.start(), b=G.start(a.seed)
  assert.deepEqual(a,b)
  // 为完整走到最后一天留出测试资金。
  a.cash=b.cash=1000000
  for(let d=1;d<=G.days;d++) {
    if(d>1) {G.travel(a,1);G.travel(b,d%3)}
    G.news(a)
    if(d<G.days) G.forecast(a,d+1)
    for(let i=0;i<3;i++) {
      for(const side of ['sell','buy']) if(G.limit(a,i,side)>=G.minimum(a,i,side)) G.trade(a,i,G.limit(a,i,side),side)
    }
    assert.deepEqual(a.month,b.month)
  }
  assert.notDeepEqual(G.start(101).month,G.start(102).month)
})

test('进货、仓容、地点按阶段解锁，各地末日只收货',()=>{
  const s=G.start(1)
  s.cash=5000
  for(let d=1;d<=30;d++) {
    const [cap,items,places]=d<7?[20,3,3]:d<15?[36,6,5]:d<23?[72,9,6]:[150,9,6]
    assert.equal(G.capacity(d),cap)
    assert.equal(G.openPlaces(d).length,places)
    assert.equal(G.available(d).length,items)
    for(let i=0;i<G.goods.length;i++) {
      if(!G.available(d).includes(i) || d===30) assert.throws(()=>G.trade(s,i,1,'buy'))
    }
    if(d<30) {
      assert.throws(()=>G.travel(s,G.openPlaces(d+1).length))
      G.travel(s,0)
    }
  }
})

test('各站独立报盘，供量有限，卖价低于进价，特价预告可兑现',()=>{
  const baskets=G.places.map(()=>new Set())
  for(let seed=0;seed<80;seed++) {
    const s=G.start(seed)
    for(let d=1;d<=30;d++) {
      s.month[d].quotes.forEach((market,p)=>{
        const stocked=[]
        market.forEach(([bid,demand,ask,count],i)=>{
          assert.ok(bid>0 && demand>0)
          if(!count) return assert.equal(ask,0)
          assert.ok(ask>bid && count<=G.capacity(d) && G.available(d).includes(i))
          stocked.push(i)
        })
        if(d<30) assert.ok(stocked.length>=2)
        else assert.equal(stocked.length,0)
        const special=G.special(s,d,p)
        if(special) {
          assert.deepEqual(market[special.item].slice(2),[special.cost,special.count])
          assert.ok(special.cost<G.normal[special.item])
        }
        if(d>=15 && d<30) baskets[p].add(stocked.join(','))
      })
    }
  }
  for(const list of baskets) assert.ok(list.size>20)
})

test('45 种事件、价格、需求、急单及暴雨，不在预报泄露实际结果',()=>{
  const titles=new Set(), prices=new Set()
  let failed=0, rain=0, confirmed=0, rush=0
  for(let seed=1;seed<=500;seed++) {
    const s=G.start(seed)
    prices.add(G.quotes(s).slice(0,3).map(q=>q[0]).join(','))
    assert.equal(s.month.filter(day=>day && day.call).length,10)
    for(let d=2;d<=G.days;d++) {
      const list=G.forecast(s,d), {events,quotes}=s.month[d]
      assert.equal(list.length,d<8?1:2)
      assert.equal(new Set(list.map(e=>e.item)).size,list.length)
      assert.equal(new Set(list.map(e=>e.place)).size,list.length)
      for(const [i,f] of list.entries()) {
        const e=events[i]
        assert.deepEqual(Object.keys(f).sort(),['high','item','low','place','rumor','rush','title'])
        assert.ok(G.available(d-1).includes(f.item))
        assert.ok(f.place>=0 && f.place<G.openPlaces(d).length)
        titles.add(f.title)
        const [price,n]=quotes[f.place][f.item]
        assert.deepEqual(e.quote,[price,n])
        if(f.rush) {
          assert.ok(i===1 && d>=16 && f.rumor)
          if(!e.failed) {
            assert.ok(price>=Math.round(G.normal[f.item]*285/100) && price<=Math.round(G.normal[f.item]*425/100))
            rush++
          }
        }
        if(e.failed) {
          assert.ok(f.rumor && price<=G.normal[f.item] && n<=Math.ceil(G.capacity(d-1)/6))
          failed++
        } else {
          assert.ok(price>G.normal[f.item] && n>=f.low && n<=f.high)
          confirmed++
        }
      }
      if(G.rain(s,d)) {
        rain++
        assert.ok(events.some(e=>e.item===2 && !e.failed))
        if(d===3) assert.ok(quotes[1][3][1]<=7)
      }
    }
  }
  assert.equal(titles.size,45)
  assert.ok(failed && rain && confirmed && rush && prices.size>100)
})

test('第二天同行十条起收仅适用于非散客行情，改兜受现金和库存限制',()=>{
  const minima=new Set()
  for(let seed=1;seed<=100;seed++) {
    const s=G.start(seed)
    const n=G.limit(s,0,'buy')
    G.trade(s,0,n,'buy')
    G.travel(s,1)
    const min=G.minimum(s,0,'sell')
    minima.add(min)
    if(min===10) assert.throws(()=>G.trade(s,0,9,'sell'))
    const can=Math.min(n,Math.floor(G.budget(s)/4))
    assert.equal(G.alterLimit(s),can)
    assert.throws(()=>G.alter(s,can+1))
    assert.throws(()=>G.alter(s,-1))
    if(can) G.alter(s,can)
    assert.equal(G.used(s),n)
    assert.equal(s.bag[3],0)
    G.travel(s,1)
    assert.equal(s.bag[3],can)
    assert.equal(s.pending,0)
    assert.throws(()=>G.alter(s,1))
    const limit=G.limit(s,3,'sell')
    if(limit>1) {
      G.trade(s,3,1,'sell')
      G.trade(s,3,limit-1,'sell')
      assert.throws(()=>G.trade(s,3,1,'sell'))
    }
  }
  assert.equal(minima.size,2)
})

test('临单只收旧货，不能当日进货转卖或重复收款，过站失效',()=>{
  let matched=0
  for(let seed=0;seed<200;seed++) {
    const s=G.start(seed)
    const c=s.month[2].call
    if(!c) continue
    G.trade(s,c.item,1,'buy')
    G.travel(s,0)
    if(G.limit(s,c.item,'buy')<1) continue
    G.trade(s,c.item,1,'buy')
    const before=structuredClone(s)
    assert.equal(G.order(s).quantity,1)
    G.accept(s)
    assert.equal(s.cash,before.cash+c.price)
    assert.equal(G.used(s),1)
    assert.equal(G.order(s),null)
    assert.throws(()=>G.accept(s))
    G.travel(before,1)
    assert.equal(G.used(before),2)
    assert.equal(G.order(before),null)
    const fresh=G.start(seed)
    G.travel(fresh,0)
    G.trade(fresh,c.item,1,'buy')
    assert.equal(G.order(fresh).quantity,0)
    assert.throws(()=>G.accept(fresh))
    matched++
  }
  assert.ok(matched>20)
})

test('清仓、留货只结算一次，不能通过回收重复赚钱',()=>{
  const s=G.start(33)
  s.cash=5000
  G.trade(s,1,2,'buy')
  let cash=s.cash-s.month.slice(1).reduce((v,d)=>v+d.bill.total,0)
  assert.throws(()=>G.finish(s,true))
  for(let d=2;d<=G.days;d++) G.travel(s,0)
  assert.throws(()=>G.travel(s,1))
  for(const e of s.log) if(e.expense==='loss') cash+=e.delta
  const kept=structuredClone(s)
  G.finish(kept,false)
  assert.equal(kept.cash,cash)
  const bid=G.quotes(s)[1][0]
  G.trade(s,1,1,'sell')
  G.finish(s,true)
  assert.equal(s.cash,cash+bid+18)
  assert.equal(G.used(s),0)
  assert.throws(()=>G.finish(s,true))
  assert.throws(()=>G.trade(kept,1,1,'sell'))
})

test('729 局不同出行序列的成交、改兜、临单、清仓和账本守恒',()=>{
  for(let route=0;route<729;route++) {
    const s=G.start(route)
    let x=route+1
    for(let d=1;d<=G.days;d++) {
      if(d>1) {x=(Math.imul(x,1664525)+1013904223)>>>0; G.travel(s,x%G.openPlaces(d).length)}
      if(s.finished) break
      if(G.alterLimit(s)) G.alter(s,G.alterLimit(s))
      for(let i=0;i<G.goods.length;i++) {
        for(const side of ['sell','buy']) {
          const count=G.limit(s,i,side)
          if(count>=G.minimum(s,i,side)) G.trade(s,i,count,side)
          assert.ok(G.carried(s,i)>=0 && s.bought[i]<=G.quotes(s)[i][3] && s.sold[i]<=G.quotes(s)[i][1])
        }
        assert.ok(s.cash>=0 && G.used(s)<=G.capacity(d) && s.bag.every(n=>n>=0))
      }
      const c=G.order(s)
      if(c && c.quantity) G.accept(s)
    }
    if(!s.finished) G.finish(s,true)
    const planned=s.month.slice(1,s.day+1).reduce((v,d)=>v+d.bill.total,0)
    const paid=s.log.filter(e=>['living','rent','extra'].includes(e.expense)).reduce((v,e)=>v-e.delta,0)
    assert.equal(paid+s.shortfall,planned)
    assert.equal(s.cash,s.log.reduce((sum,e)=>sum+e.delta,500))
    assert.equal(G.used(s),0)
  }
})

test('参考路线真实可成交，追涨与混搭均有单独突破十万的行情',()=>{
  let onlyChase=0,onlySplit=0
  for(let seed=1;seed<=1000;seed++) {
    witness(seed)
    const a=play(seed,'follow')>=100000, b=play(seed,'flex')>=100000
    if(a&&!b) onlyChase++
    if(b&&!a) onlySplit++
  }
  assert.ok(onlyChase && onlySplit)
})

test('生活费每天扣一次，四次租金和六笔意外开支可重演且不叠在同一天',()=>{
  const reasons=new Set()
  for(let seed=0;seed<100;seed++) {
    const s=G.start(seed), costs=s.month.slice(1).map(d=>d.bill)
    assert.deepEqual(costs,G.start(seed).month.slice(1).map(d=>d.bill))
    assert.equal(costs.filter(b=>b.extra).length,6)
    assert.equal(costs[0].total,12)
    for(let i=0;i<30;i++) {
      const b=costs[i]
      assert.equal(b.living,12)
      assert.equal(b.rent,({7:130,14:200,21:360,28:600})[i+1]||0)
      assert.equal(b.total,b.living+b.rent+b.extra)
      if(b.extra) {
        assert.ok(b.extra>0 && b.reason && !b.rent)
        reasons.add(b.reason)
      }
    }
  }
  assert.equal(reasons.size,18)
})

test('进货与改兜预留当晚的生活费，不能动用预留现金',()=>{
  const s=G.start(323)
  s.cash=51
  assert.equal(G.limit(s,2,'buy'),3)
  assert.throws(()=>G.trade(s,2,4,'buy'))
  G.trade(s,0,1,'buy')
  G.travel(s,1)
  s.cash=15
  assert.equal(G.alterLimit(s),0)
  assert.throws(()=>G.alter(s,1))
  s.cash=16
  G.alter(s,1)
  G.travel(s,1)
  assert.equal(s.cash,0)
  assert.equal(s.bag[3],1)
})

test('缺钱先按市价卖货可免折卖，预览和退出预览不扣款，折卖只凑缺口',()=>{
  const s=G.start(323)
  s.cash=52
  G.trade(s,2,4,'buy')
  G.travel(s,2)
  const copy=structuredClone(s)
  assert.equal(G.rescue(s).income,16)
  assert.equal(G.rescue(s).after,4)
  assert.deepEqual(copy,s)
  G.trade(copy,2,1,'sell')
  G.travel(copy,1)
  assert.equal(copy.bag[2],3)
  assert.equal(copy.cash,7)
  G.travel(s,1)
  assert.equal(s.bag[2],2)
  assert.equal(s.cash,4)
  assert.equal(s.log.filter(e=>e.expense).length,2)
})

test('整月不经营，交不起第二次房租会停业，欠款和已付账实相符',()=>{
  const s=G.start(1033)
  while(!s.finished) G.travel(s,0)
  assert.equal(s.day,14)
  assert.equal(s.shortfall,176)
  assert.equal(s.cash,0)
  assert.equal(s.log.reduce((sum,e)=>sum+e.delta,500),0)
  assert.throws(()=>G.travel(s,0))
  assert.throws(()=>G.finish(s,true))
  assert.throws(()=>G.trade(s,1,1,'buy'))
})

test('末日清仓先回款，付完突发账单后再判定结局',()=>{
  const s=G.start(1033)
  s.day=30
  s.cash=300
  s.bag[1]=2
  assert.equal(G.due(s),321)
  const preview=G.rescue(s,true)
  G.finish(s,true)
  assert.equal(s.cash,15)
  assert.equal(s.cash,preview.after)
  assert.equal(s.shortfall,0)
  assert.throws(()=>G.finish(s,true))
})

test('500 元起步，1033 号行情按公开消息和可用余额交易，扣费后净赚超过 50 万',()=>{
  assert.equal(G.initial,500)
  assert.equal(G.goal,10000)
  const cash=play(1033,'follow')
  assert.equal(cash,749047)
  assert.ok(cash-G.initial>=500000)
})

test('六站均可卖旧货再补货，30 天逐笔扣费与开销与损失合计一致',()=>{
  const s=G.start(1033)
  const both=new Set()
  const route=[0,0,1,1,0,1,1,0,2,1,3,1,3,1,3,0,3,0,4,1,5,5,0,2,5,1,4,5,1,0]
  const items=[0,1,1,1,2,2,4,2,5,4,4,4,6,4,2,8,7,9,0,8,8,9,1,8,5,8,9,5,9]
  for(const [idx,place] of route.entries()) {
    if(idx) G.travel(s,place)
    assert.equal(s.day,idx+1)
    s.bag.forEach((_,i)=>{
      const n=G.limit(s,i,'sell')
      if(n>=G.minimum(s,i,'sell')) G.trade(s,i,n,'sell')
    })
    if(idx<items.length) {
      const item=items[idx]
      G.trade(s,item,G.limit(s,item,'buy'),'buy')
      if(s.sold.some(Boolean)) both.add(place)
    }
  }
  G.finish(s,true)
  assert.equal(both.size,6)
  assert.equal(s.cash,749047)
  for(const [key,amount] of [['living',360],['rent',1290],['extra',813],['loss',3000]]) {
    assert.equal(s.log.filter(e=>e.expense===key).reduce((v,e)=>v-e.delta,0),amount)
  }
})

test('借款只增加周转金，四夜逐次进位，到期无第五次计息',()=>{
  const s=G.start(323)
  assert.equal(G.credit(s),500)
  for(const n of [-1,0,1.5,NaN,Infinity,501]) assert.throws(()=>G.bank(s,'borrow',n))
  assert.deepEqual(s,G.start(323))
  const net=G.net(s)
  G.bank(s,'borrow',500)
  assert.equal(G.net(s),net-30)
  assert.equal(G.budget(s),988)
  assert.equal(G.projected(500,6,4),632)
  for(const v of [530,562,596,632]) {
    assert.throws(()=>G.bank(s,'borrow',1))
    G.travel(s,0)
    assert.equal(s.debt,v)
  }
  assert.equal(G.tonight(s),0)
  assert.equal(G.due(s),665)
  assert.equal(G.budget(s),287)
  G.travel(s,0)
  assert.deepEqual([s.accrued,s.cash,s.debt,s.rep],[132,287,0,63])
})

test('提前还款按余额计息，不能叠借、透支或当天续借',()=>{
  const s=G.start(2)
  G.bank(s,'borrow',500)
  G.bank(s,'repay',300)
  assert.equal(G.tonight(s),12)
  assert.throws(()=>G.bank(s,'repay',201))
  G.travel(s,0)
  G.bank(s,'repay',212)
  assert.equal(s.debt,0)
  assert.equal(G.credit(s),0)
  G.travel(s,0)
  assert.equal(G.credit(s),500)
  G.bank(s,'borrow',100)
  G.bank(s,'repay',100)
  assert.equal(s.rep,63)
  assert.equal(G.tonight(s),0)
})

test('到期先取存款再折卖最少旧货，预览无副作用',()=>{
  const s=G.start(323)
  G.bank(s,'borrow',500)
  G.bank(s,'save',400)
  while(s.day<5) G.travel(s,0)
  assert.equal(s.earned,0)
  // 构造到期日：现金加存款差 25 元，两条花裙可补足。
  s.cash=240
  s.bag[1]=4
  const before=structuredClone(s)
  const p=G.rescue(s)
  assert.deepEqual([p.withdrawal,p.income,p.after],[400,36,11])
  assert.deepEqual(s,before)
  G.travel(s,0)
  assert.deepEqual([s.debt,s.savings,s.cash,s.bag[1]],[0,0,11,2])
})

test('第 323 局借满两轮不经营，第十天无力还债，缺口只算一次',()=>{
  const s=G.start(323)
  while(!s.finished && s.day<12) {
    if(G.credit(s)) G.bank(s,'borrow',G.credit(s))
    G.travel(s,0)
  }
  assert.deepEqual([s.day,s.cash,s.shortfall,s.debt,G.net(s)],[10,0,81,81,-81])
  assert.equal(s.accrued,264)
  assert.throws(()=>G.travel(s,0))
  assert.throws(()=>G.bank(s,'borrow',1))
  assert.throws(()=>G.act(s,'work'))
})

test('未到期却付不起日常费用也清算，末日贷款期限压缩且强制清账',()=>{
  const s=G.start(323)
  G.bank(s,'borrow',100)
  s.cash=2
  G.travel(s,0)
  assert.equal(s.shortfall,110)
  const t=G.start(323)
  t.day=29
  G.bank(t,'borrow',1000)
  G.bank(t,'save',400)
  assert.equal(t.dueDay,30)
  G.travel(t,0)
  assert.equal(t.debt,1060)
  assert.equal(G.credit(t),0)
  assert.equal(G.tonight(t),0)
  const expected=G.net(t)
  G.finish(t,true)
  assert.deepEqual([t.debt,t.savings,t.cash],[0,0,expected])
})

test('无债存款有息且途中不失，现金只损失超过五百的部分',()=>{
  const s=G.start(323)
  s.cash=1500
  const t=structuredClone(s)
  G.bank(t,'save',1000)
  assert.throws(()=>G.bank(t,'withdraw',1001))
  assert.throws(()=>G.bank(t,'save',501))
  const d=t.month.findIndex(m=>m && m.loss)
  while(s.day<d) {
    G.travel(s,0)
    G.travel(t,0)
  }
  assert.equal(t.savings,1000+5*(d-1))
  assert.ok(s.log.some(e=>e.expense==='loss'))
  assert.ok(!t.log.some(e=>e.expense==='loss'))
  G.bank(t,'withdraw',t.savings)
  assert.ok(t.cash>s.cash)
})

test('街坊每天一次，口碑决定额度与新借款利率，原借据锁定利率',()=>{
  const s=G.start(323)
  assert.equal(s.month.filter(d=>d && d.story).length,6)
  while(!s.month[s.day].story) G.travel(s,0)
  G.bank(s,'borrow',100)
  G.act(s,'help')
  assert.equal(s.rep,75)
  assert.equal(G.rate(s),6)
  assert.throws(()=>G.act(s,'work'))
  G.bank(s,'repay',100)
  G.travel(s,0)
  assert.equal(G.rate(s),5)
  assert.equal(G.credit(s),s.day<7?625:2250)
  s.energy=19
  assert.equal(G.credit(s),0)
  G.act(s,'clinic')
  assert.equal(s.energy,59)
  s.rep=39
  assert.equal(G.credit(s),0)
})

test('货架随阶段累加，每阶段只可租一次，录单最多三次',()=>{
  const s=G.start(2)
  G.act(s,'space')
  assert.equal(G.room(s),28)
  for(let i=0;i<3;i++) {
    G.travel(s,0)
    G.act(s,'work')
  }
  G.travel(s,0)
  assert.throws(()=>G.act(s,'work'))
  assert.throws(()=>G.act(s,'space'))
  while(s.day<7) G.travel(s,0)
  s.cash=1000
  G.act(s,'space')
  assert.equal(G.room(s),56)
})

test('按需借款第 323 局清债后净赚五十万，账面无存款和负债',()=>{
  const stats={loans:true,borrowers:0,defaults:0,interest:0}
  assert.equal(play(323,'follow',false,undefined,stats,'bridge'),711995)
  assert.deepEqual([stats.interest,stats.defaults,stats.borrowers],[1622,0,1])
})

test('赶集只提高本地收购价，前两周随机出现，落空消息和定制长裤保持原价',()=>{
  let days=0, boosts=0
  for(let seed=0;seed<300;seed++) {
    const s=G.start(seed)
    const original=withoutFairs(s)
    s.month.forEach((day,d)=>{
      if(!day || !day.bonus) return
      days++
      assert.ok(d>=2 && d<=14)
      assert.deepEqual(G.forecast(s,d),G.forecast(original,d))
      day.quotes.forEach((market,p)=>{
        const event=day.events.find(e=>e.place===p)
        market.forEach((q,i)=>{
          const old=original.month[d].quotes[p][i]
          assert.deepEqual(q.slice(1),old.slice(1))
          const exempt=i===3 || (event && event.failed && event.item===i)
          const bid=exempt?old[0]:Math.min(Math.floor(old[0]*1.3),q[3]?q[2]-1:Infinity)
          assert.equal(q[0],bid)
          assert.ok(q[0]>=old[0])
          if(q[0]>old[0]) boosts++
        })
      })
    })
  }
  assert.ok(days>850 && days<1100 && boosts>0)
})

test('一天只去一站，赶集加价计入分批卖货回款，不必借款或办街坊事务',()=>{
  const s=G.start(11)
  G.trade(s,1,6,'buy')
  assert.throws(()=>G.trade(s,1,1,'sell'))
  G.travel(s,2)
  assert.equal(s.day,2)
  assert.equal(s.month[2].bonus[2][1],2)
  assert.equal(G.quotes(s)[1][0],44)
  G.trade(s,1,2,'sell')
  G.trade(s,1,4,'sell')
  assert.equal(s.cash,500-32*6-12+44*6)
  assert.equal(s.debt,0)
  assert.equal(s.acted,false)
  G.travel(s,2)
  assert.equal(s.day,3)
})
