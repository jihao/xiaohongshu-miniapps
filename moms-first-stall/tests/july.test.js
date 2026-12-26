const test=require('node:test')
const assert=require('node:assert/strict')
const G=require('../app/game')
const P=require('../app/poster')
const click={isTrusted:true,stopPropagation(){}}
function button(p,action,canvas,fail=assert.fail) {
  let listener
  p.bind({isConnected:true,addEventListener(name,f){ assert.equal(name,'click'); listener=f }},
    action,canvas,{title:'榕江头版',story:'妈妈的七月'},()=>{},fail)
  return listener
}
test('首单用正常交易接口，不能跳过隔夜或多拿现金',()=>{
  for(let seed=0;seed<500;seed++) {
    const s=G.start(seed),a=G.starter(s)
    assert.ok(a.gain>0)
    G.chooseStart(s,a.source)
    G.trade(s,a.item,a.qty,'buy')
    assert.equal(G.starter(s),null)
    assert.equal(G.limit(s,a.item,'sell'),0)
    G.travel(s,a.place)
    G.trade(s,a.item,a.qty,'sell')
    assert.equal(s.cash,G.initial-G.living+a.gain)
    assert.equal(G.used(s),0)
  }
})
test('号外可复现，摊位、商品与常规消息错开，撤单结果不提前公布',()=>{
  const kinds=new Set()
  for(let seed=1;seed<=200;seed++) {
    const s=G.start(seed), t=G.start(seed)
    for(let d=2;d<=30;d++) {
      const day=s.month[d], r=day.rare
      assert.deepEqual(r,t.month[d].rare)
      if(!r) continue
      const {item,place,kind,failed}=r
      kinds.add(failed?'crash':kind)
      assert.ok(!day.bonus && day.events.every(e=>e.item!==item && e.place!==place))
      const [bid,n,ask,qty]=day.quotes[place][item]
      s.day=d-1
      if(kind==='bubble') assert.match(G.specialReport(s,d),/3.6 倍收 6 件，约 1\/3 会撤单暴跌/)
      s.day=d
      if(kind==='sale') {
        assert.ok(ask<=Math.round(.59*G.normal[item]) && qty<=10)
        assert.equal(G.special(s,d,place).cost,ask)
      } else {
        assert.equal(n,failed?1:kind==='order'?8:6)
        assert.equal(bid,Math.round(G.normal[item]*(failed ? .42 : kind==='order'?2.2:3.6)))
        assert.ok(G.specialReport(s,d).includes('¥'+bid+' × '+n))
        assert.equal(G.specialReport(s,d).includes('撤单'),failed)
      }
    }
  }
  assert.equal(kinds.size,4)
})
test('人生选择可以推迟，受体力和预留金限制，不重复扣款，分红按交租日到账',()=>{
  const s=G.start(30)
  while(s.day<5) G.travel(s,0)
  const before=s.cash
  assert.equal(G.life(s).options[0].weekly,28)
  s.cash=G.due(s)+17
  assert.throws(()=>G.decide(s,0))
  s.cash=before
  s.energy=9
  assert.throws(()=>G.decide(s,1))
  G.decide(s,0)
  assert.equal(G.life(s),null)
  assert.throws(()=>G.decide(s,0))
  assert.equal(s.cash,before-18)
  while(s.day<7) G.travel(s,0)
  assert.equal(s.log.filter(e=>e.delta===28).length,1)
  s.cash=10000
  s.energy=96
  while(s.day<10) G.travel(s,0)
  G.decide(s,0)
  assert.equal(G.room(s),45)
  while(s.day<14) G.travel(s,0)
  assert.equal(s.log.filter(e=>e.delta===48).length,1)
})
test('11 种结局，人生主线随记忆变化，破产与五十万优先，净利润扣本金',()=>{
  const s=G.start(5)
  s.finished=true
  for(const [cash,key] of [[900,'modest'],[3000,'stall'],[10000,'rich'],[100000,'big'],[500499,'big'],[500500,'legend']]) {
    s.cash=cash
    assert.equal(G.outcome(s).key,key)
    assert.equal(G.outcome(s).profit,cash-500)
  }
  for(const key of ['study','shop','self','friend']) {
    s.cash=5000
    s.log=[{memory:key,line:'第一句'},{memory:key,line:'第二句'}]
    assert.equal(G.outcome(s).key,key)
    assert.equal(G.outcome(s).quote,'第二句')
    s.cash=500500
    assert.equal(G.outcome(s).key,'legend')
  }
  s.cash=0
  s.shortfall=33
  assert.equal(G.outcome(s).key,'closed')
  s.debt=22
  assert.equal(G.outcome(s).key,'debt')
})
test('真实选择和交易走满三十天，现金、库存、称号和人生主线一致',()=>{
  const s=G.start(1033)
  const route=G.example(s.month).route
  for(let d=1;d<=30;d++) {
    const leg=route.find(a=>a.sell===d || a.buy===d)
    const place=!leg?0:leg.buy===d?leg.source:leg.place
    if(d===1) G.chooseStart(s,place)
    else G.travel(s,place)
    if(d===5 || d===15 || d===25) G.decide(s,0)
    if(leg) {
      const side=leg.buy===d?'buy':'sell'
      // 参考路线没有支出学费，实际进货须按扣除学费后的可用现金重算。
      const qty=Math.min(leg.qty,G.limit(s,leg.item,side))
      if(qty) G.trade(s,leg.item,qty,side)
    }
  }
  G.finish(s,true)
  const o=G.outcome(s)
  assert.equal(o.history.length,3)
  assert.ok(o.titles.includes('白手起家'))
  assert.ok(o.key==='study'||o.key==='legend')
  assert.equal(o.profit,s.log.reduce((v,e)=>v+e.delta,0))
  assert.equal(G.used(s),0)
})
test('分享和相册判断客户端版本，不支持时不调用，笔记仅带入本局图文',async()=>{
  const calls=[]
  const api={share:x=>calls.push(x),saveImageToPhotosAlbum:x=>calls.push(x),postNote:x=>calls.push(x)}
  const url='data:image/png;base64,AAAA',canvas={isConnected:true,toDataURL:type=>{assert.equal(type,'image/png');return url}}
  const old=P.connect({miniTool:api,launchOptions:{miniToolEnv:{buildVersion:9529999}}})
  await old.ready
  assert.ok(!old.supports('share') && old.supports('save'))
  assert.equal(button(old,'share',canvas),undefined)
  assert.equal(P.connect().supports('save'),false)
  const p=P.connect({miniTool:{...api,getLaunchOptions:async()=>({miniToolEnv:{buildVersion:'9530000'}})}})
  await p.ready
  assert.deepEqual(calls,[])
  const save=button(p,'save',canvas)
  await save({...click,isTrusted:false})
  assert.deepEqual(calls,[])
  await button(p,'share',canvas)(click)
  await save(click)
  await button(p,'note',canvas)(click)
  assert.deepEqual(calls.slice(0,2),[{type:'image',image_resource:url},{filePath:url}])
  assert.equal(calls[2].mediaInfo.image_resources[0].url,url)
  assert.match(calls[2].title,/榕江头版/)
  assert.match(calls[2].content,/妈妈的七月/)
})
test('重复点击分享只拉起一次，失败后可以截图或再次尝试',async()=>{
  let reject, count=0
  const p=P.connect({miniTool:{share:()=>new Promise((_,fail)=>{count++;reject=fail})},launchOptions:{miniToolEnv:{buildVersion:9530000}}})
  await p.ready
  const canvas={isConnected:true,toDataURL:()=>'data:image/png;base64,AA=='}
  let reason
  const share=button(p,'share',canvas,e=>{reason=P.message(e)})
  const first=share(click)
  await share(click)
  reject({errCode:15503})
  await first
  assert.match(reason,/上限/)
  assert.equal(count,1)
  const retry=share(click)
  reject({errCode:15502})
  await retry
  assert.equal(count,2)
  assert.match(reason,/全屏/)
})
