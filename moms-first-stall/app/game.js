// 金额单位为元，商品编号在所有地点共用，编号 3 的深兜长裤只能由梅姐改制。
const Stall = (function () {
  'use strict'
  const goods=['深蓝长裤','红花裙','黄雨披','深兜长裤','帆布包','电子表','随身听','皮夹克','胶卷相机','大哥大']
  const short=['长裤','花裙','雨披','深兜裤','帆布包','电子表','随身听','皮夹克','相机','大哥大']
  const normal=[22,28,13,26,45,88,180,320,650,2800]
  const clearance=normal.map((p,i)=>i===3?16:Math.floor(p*0.65))
  const places=['火车站批发街','纺织厂门口','文化宫夜市','师专后街','百货大楼','南港商贸城']
  const districts=['批发街','厂门口','夜市','师专','百货楼','南港']
  const specialties=[[1,4,7,9],[0,2,3,5],[1,2,6,7],[4,5,6,8],[1,5,7,8,9],[2,6,7,8,9]]
  // 各地货源与常收品类分开配置，进货和出货都不依赖固定站点。
  const sources=[[0,2,4,6,8],[1,4,7,8],[0,5,8,9],[1,2,5,7,9],[0,2,4,6],[0,1,5,9]]
  const groups=[[0,1,2],[4,5,6],[7,8,9]]
  const days=30, stall=3000, goal=10000, initial=500, jackpot=500000
  const stage=d=>d<7?0:d<15?1:d<23?2:3
  const capacity=d=>[20,36,72,150][stage(d)]
  const openPlaces=d=>places.slice(0,[3,5,6,6][stage(d)])
  const available=d=>groups.slice(0,stage(d)+1).reduce((a,b)=>a.concat(b),[])
  const total=a=>a.reduce((v,n)=>v+n,0)
  const used=s=>total(s.bag)+s.pending
  const rain=(s,d)=>s.month[d].rain
  const empty=()=>goods.map(()=>0)
  // 一次抽完本局行情。查看早报、分批成交、返回重选都不消耗随机数。
  function randomInt(seed) {
    let state=seed>>>0
    return function(lo,hi) {
      state=(state+0x6D2B79F5)>>>0
      let t=Math.imul(state^(state>>>15),state|1)
      t^=t+Math.imul(t^(t>>>7),t|61)
      return lo+Math.floor(((t^(t>>>14))>>>0)/4294967296*(hi-lo+1))
    }
  }
  // 商品、地点、可兑现的消息、落空时的原因。末位标志表示暴雨。
  const stories=[
    [0,0,'搬运队订工裤','车站发了工服'],[1,0,'外地客商包货','客商误车'],
    [2,0,'旅行团补雨具','导游自备雨具'],[4,0,'返乡客买行李袋','列车停运'],
    [5,0,'铁路招乘务员','招工推迟'],[6,0,'长途车加班次','班车停开'],
    [7,0,'北上列车加开','乘客改签'],[8,0,'游客团购相机','游客改道'],
    [9,0,'货运站配新机','车队改用传呼机'],
    [0,1,'厂里发薪','厂里改发工装'],[0,2,'夜市招工','同行整车到货'],
    [0,1,'骑行队订裤','骑行赛停办'],[0,2,'剧团缺戏服','剧团借到旧裤'],
    [1,2,'舞团招新','花裙撞款了'],[1,2,'周末舞会','舞厅整修'],
    [1,1,'厂庆汇演','厂庆改穿制服'],[1,1,'女工拍合影','拍照改期'],
    [2,1,'暴雨压城','工会发雨衣',true],[2,2,'露天电影遇雨','夜市提前散场',true],
    [2,1,'车队出远门','车队取消行程'],[2,2,'剧团下乡','领队自备雨披'],
    [4,3,'新生报到','学校统一发包'],[4,1,'女工夜校开班','夜校改期'],
    [4,3,'写生队出发','写生队留校'],[4,4,'帆布包上杂志','仿款铺满街'],
    [5,3,'校队要计时','教练借来秒表'],[5,1,'车间发奖金','奖金延期'],
    [5,4,'电子表登广告','柜台撤广告'],[5,2,'舞队练节拍','领队换节拍器'],
    [6,3,'听力班扩招','教室装了音响'],[6,2,'新磁带发售','唱片店断货'],
    [6,4,'商场送耳机','赠品已送完'],[6,1,'宿舍流行听歌','厂里发收音机'],
    [7,4,'皮衣走秀','时装秀延期'],[7,5,'北方客商补货','货车掉头'],
    [7,2,'乐队巡演','乐队换造型'],[7,5,'骑手团购','骑手自带外套'],
    [8,3,'摄影社招新','学校借出相机'],[8,4,'婚庆旺季','影楼取消团购'],
    [8,5,'旅行社包团','旅行团改线'],[8,4,'冲印店送胶卷','胶卷断货'],
    [9,5,'船队换新机','船队推迟出海'],[9,4,'通信柜台开张','柜台手续延误'],
    [9,5,'外贸团签约','外商航班取消'],[9,4,'公司配新机','公司改发传呼机']
  ]
  const visitors=['裁缝铺补货','照相馆拍片','车队临时加人','小琴帮工友带货','画室订包','田径队加单','唱片行补货','摩托队加单','影楼找现货','货轮临时配机']
  const price=(base,percent)=>Math.max(1,Math.round(base*percent/100))
  const pools=groups.map(ids=>stories.filter(row=>ids.includes(row[0])))
  function draw(roll,list) {return list[roll(0,list.length-1)]}

  function makeEvent(roll,d,risky,other) {
    // 新货从进货日开放，次日才可触发对应的求购消息。
    const tier=Math.min(2,stage(d-1))
    let pool=pools[tier]
    if(tier && !risky && roll(1,100)<=28) pool=pools[roll(0,tier-1)]
    if(other) pool=pool.filter(row=>row[0]!==other.item && row[1]!==other.place)
    const [item,place,title,bust,storm]=draw(roll,pool)
    const rumor=risky || roll(1,100)<=30
    const failed=rumor && roll(1,3)===1
    const rush=risky && tier===2 && roll(1,100)<=14
    const large=roll(0,1)===1
    const scale=capacity(d-1)
    const low=Math.ceil(scale*(large?0.7:0.35))
    const high=Math.ceil(scale*(large?0.9:0.55))
    const n=failed?roll(1,Math.ceil(scale/6)):roll(low,high)
    const pct=failed?roll(52,83):rush?roll(285,425):risky?roll(145,191):
      roll(120,149)+(rumor?12:0)+(large?0:10)
    return {item,place,title,low,high,rumor,rush,failed,actual:failed?bust:title,
      rain:!!storm && !failed,quote:[price(normal[item],pct),n]}
  }

  // 每行依次为玩家卖价、市场收量、玩家进价和市场供量。缺货用供量 0 表示。
  function market(roll,d,p,events,wet) {
    const size=capacity(d), ids=available(d)
    const event=events.find(e=>e.place===p)
    const local=sources[p].filter(i=>ids.includes(i))
    const candidates=ids.filter(i=>!event || event.item!==i)
    const deals=local.filter(i=>candidates.includes(i))
    const deal=draw(roll,deals.length?deals:candidates)
    const stock=[deal]
    const count=d===1 && p===0?3:Math.min(ids.length,roll(2,3)+Math.min(2,stage(d)))
    while(stock.length<count) {
      const rest=ids.filter(i=>!stock.includes(i))
      const typical=rest.filter(i=>local.includes(i))
      stock.push(draw(roll,typical.length && roll(1,100)<=60?typical:rest))
    }
    const prices=normal.map((base,i)=>{
      const popular=specialties[p].includes(i)
      let bid=price(base,popular?roll(96,115):roll(75,101))
      let demand=Math.ceil(size*(popular?roll(23,47):roll(5,20))/(wet?200:100))
      if(wet && i===2) {bid=roll(21,24); demand=Math.ceil(size/2)}
      if(d===2 && p===1 && i===0) {bid=roll(24,29); demand=20}
      if(d===3 && p===1 && i===3) {bid=roll(39,47); demand=wet?roll(4,7):roll(10,18)}
      if(event && i===event.item) {bid=event.quote[0]; demand=event.quote[1]}
      if(!stock.includes(i) || d===days) return [bid,demand,0,0]
      const common=local.includes(i)
      const ask=price(base,i===deal?roll(74,89):common?roll(88,108):roll(98,123))
      const qty=Math.ceil(size*(i===deal?roll(15,40):common?roll(30,57):roll(12,36))/100)
      const spread=Math.max(1,price(base,roll(5,10)))
      if((event && event.item===i) || (wet && i===2) || (d===2 && p===1 && i===0))
        return [bid,demand,Math.max(ask,bid+spread),qty]
      return [Math.min(bid,ask-spread),demand,ask,qty]
    })
    return {prices,deal:d<days && prices[deal][2]<normal[deal]?deal:null}
  }
  function generate(roll) {
    const month=[null], orderDays=[]
    for(let i=2;i<days;i+=3) orderDays.push(roll(i,Math.min(days-1,i+2)))
    for(let d=1;d<=days;d++) {
      const events=[]
      if(d>1) events.push(makeEvent(roll,d,false))
      if(d>=8) events.push(makeEvent(roll,d,true,events[0]))
      const wet=events.some(e=>e.rain)
      const markets=openPlaces(d).map((_,p)=>market(roll,d,p,events,wet))
      let call=null
      if(orderDays.includes(d)) {
        const i=draw(roll,available(d))
        call={name:visitors[i],item:i,price:price(normal[i],roll(123,155)),count:Math.ceil(capacity(d)*roll(18,40)/100)}
      }
      month.push({quotes:markets.map(m=>m.prices),deals:markets.map(m=>m.deal),events,rain:wet,call})
    }
    return month
  }
  // 每站共用赶集日。独立抽签，不改变进货、原有消息和临单的随机序列。
  function fairs(seed,month) {
    const roll=randomInt(seed^0xcfa7d409)
    for(let d=2;d<=14;d++) {
      if(roll(1,4)!==1) continue
      const day=month[d]
      day.bonus=day.quotes.map((market,p)=>{
        const event=day.events.find(e=>e.place===p)
        return market.map((q,i)=>{
          // 落空的求购仍有风险；梅姐的定制货按原约定收购。
          if(i===3 || (event && event.item===i && event.failed)) return 0
          const old=q[0]
          q[0]=Math.min(Math.floor(old*130/100),q[3]?q[2]-1:Infinity)
          if(event && event.item===i) event.quote[0]=q[0]
          return q[0]-old
        })
      })
    }
  }
  // 开销单独抽取，改动费用不会挪动原有行情的随机序列。
  const rents={7:130,14:200,21:360,28:600}
  const living=12
  const surprises=[
    ['车胎扎了，补胎换内胎','扁担裂了，换根新的','水管漏了，分摊修理费'],
    ['摊布被风刮破了','自行车掉链，修车换齿轮','临时搭车运货'],
    ['货架松动，找师傅加固','发烧去了一趟诊所','小推车换轮子'],
    ['库房进水，垫高货架','房东让换防盗锁','货车抛锚，临时转运'],
    ['赶集加收临时摊位费','仓库漏雨，补屋顶','托运箱破损，重新打包'],
    ['月底补交仓库电费','搬货磕坏了邻摊的玻璃','回乡车票和行李托运']
  ]
  function bills(seed) {
    const roll=randomInt(seed^0x9e3779b9)
    const calendar=[null]
    for(let d=1;d<=days;d++) {
      const rent=rents[d]||0
      calendar.push({living,rent,extra:0,reason:'',total:living+rent})
    }
    const ranges=[[18,38],[30,65],[45,100],[70,160],[120,260],[160,360]]
    surprises.forEach((stories,k)=>{
      const options=[]
      for(let d=k*5+1;d<=k*5+5;d++) if(d>1 && !rents[d]) options.push(d)
      const bill=calendar[draw(roll,options)]
      bill.reason=draw(roll,stories)
      bill.extra=roll(ranges[k][0],ranges[k][1])
      bill.total+=bill.extra
    })
    return calendar
  }
  // 欠款以元为单位，每次收摊只滚息一次，最后一天必须清账。
  const term=4
  const maturity=s=>Math.min(days,s.day+term)
  const rate=s=>s.debt?s.loanRate:s.rep>=75?5:6
  const interest=(n,p)=>Math.ceil(n*p/100)
  const tonight=s=>s.debt && s.dueDay>s.day?interest(s.debt,s.loanRate):0
  const payable=s=>s.debt && s.dueDay<=s.day?s.debt:0
  const daily=s=>s.month[s.day].bill.total
  const due=s=>daily(s)+payable(s)
  const budget=s=>Math.max(0,Math.min(s.cash,s.cash+s.savings-due(s)))
  const net=s=>s.finished?s.cash-s.shortfall:s.cash+s.savings-s.debt-tonight(s)-daily(s)
  const room=s=>capacity(s.day)+s.extraSpace
  function projected(n,p,nights) {
    for(let i=0;i<nights;i++) n+=interest(n,p)
    return n
  }
  function credit(s) {
    if(s.finished || s.day===days || s.debt || s.closedDay===s.day || s.rep<40 || s.energy<20) return 0
    const cap=[500,1800,8000,30000][stage(s.day)]
    return s.rep>=75?cap*1.25:cap
  }
  function bankLimit(s,action) {
    if(s.finished) return 0
    switch(action) {
      case 'borrow': return credit(s)
      case 'repay': return Math.max(0,Math.min(s.debt,s.cash,s.cash+s.savings-daily(s)))
      case 'save': return s.day<days?budget(s):0
      case 'withdraw': return s.savings
      default: return 0
    }
  }
  function repay(s,n) {
    s.debt-=n
    record(s,'归还本息',-n)
    if(!s.debt) {
      if(s.day>s.borrowDay && s.loanAmount>=100) s.rep=Math.min(100,s.rep+3)
      s.closedDay=s.day
      s.dueDay=0
    }
  }
  function bank(s,action,n) {
    check(Number.isInteger(n) && n>0 && n<=bankLimit(s,action))
    switch(action) {
      case 'borrow':
        s.loanRate=rate(s)
        s.debt=s.loanAmount=n
        s.borrowDay=s.day
        s.dueDay=maturity(s)
        record(s,'借款 · 第'+s.dueDay+'天到期',n)
        break
      case 'repay': repay(s,n); break
      case 'save': s.savings+=n; record(s,'存入存折',-n); break
      case 'withdraw': s.savings-=n; record(s,'取出存款',n); break
    }
  }
  // 街头见闻独立抽取。途中只会损失随身零钱，存折和货物安全。
  function neighborhood(seed,month) {
    const roll=randomInt(seed^0x67a371d1)
    for(const range of [[8,14],[18,26]]) month[roll(range[0],range[1])].loss=roll(6,12)
    const stories=['邻摊阿姨赶去接孩子，想把摊子交给你看一会儿。','雨棚的绳子松了，几个姑娘正在找人搭把手。','小琴要给夜班姐妹送饭，少了一辆推车。','梅姐在收旧衣，想找个人帮忙分拣尺码。','老乡的展销会缺人写价签。','车队卸货晚了，女工们赶不上末班车。']
    for(let d=3;d<=28;d+=5) {
      const i=roll(0,stories.length-1)
      month[roll(d,Math.min(29,d+3))].story=stories.splice(i,1)[0]
    }
  }
  const lost=(month,d,cash)=>Math.min(3000,Math.floor(Math.max(0,cash-500)*(month[d].loss||0)/100))
  function chores(s) {
    const k=stage(s.day), cost=[120,480,1500,5000][k], slots=[8,12,25,50][k]
    const choices=[]
    if(s.month[s.day].story) {
      choices.push(['help','留下帮忙',0,-8,15],['rush','抢接她的客单',[90,240,600,1500][k],-10,-18])
    }
    if(s.jobs<3) choices.push(['work','去打字店录单',55,-15,0])
    if(s.energy<100) choices.push(['clinic','去诊所休整',-60,40,0])
    if(s.rep<100) choices.push(['charity','给夜校捐书',-80,0,8])
    if(s.expanded!==k && s.day<days) choices.push(['space','加租货架至月底',-cost,0,0,slots])
    return choices.map(([key,label,money,energy,rep,space])=>({
      key,label,money,energy,rep,space,
      ok:!s.finished && !s.acted && budget(s)+money>=0 && s.energy+energy>=0
    }))
  }
  function act(s,key) {
    const a=chores(s).find(c=>c.key===key)
    check(a && a.ok)
    s.energy=Math.min(100,s.energy+a.energy)
    s.rep=Math.max(0,Math.min(100,s.rep+a.rep))
    if(key==='work') s.jobs++
    if(key==='space') {s.extraSpace+=a.space; s.expanded=stage(s.day)}
    s.acted=true
    record(s,a.label,a.money,a.money<0?'service':undefined)
  }
  // 事后复盘只选每两天利润最高的一种货，逐笔满足两地供需和现金约束。
  function example(month) {
    const route=[]
    let cash=initial
    for(let buy=1;buy<days;buy+=2) {
      const sell=buy+1
      cash-=lost(month,buy,cash)
      const availableCash=cash-month[buy].bill.total
      if(availableCash<0) return {route,cash:0}
      let best={gain:-lost(month,sell,availableCash)}
      month[buy].quotes.forEach((from,source)=>{
        from.forEach((q,item)=>{
          if(!q[3]) return
          const cost=q[2], count=Math.min(q[3],Math.floor(availableCash/cost))
          if(!count) return
          month[sell].quotes.forEach((to,place)=>{
            const qty=Math.min(count,to[item][1]), margin=to[item][0]-cost
            if(item===0 && qty<10 && bulk(month,sell,place)) return
            const gain=qty*margin-lost(month,sell,availableCash-qty*cost)
            if(gain>best.gain) best={buy,sell,source,place,gain,item,qty,cost,margin}
          })
        })
      })
      if(best.qty) route.push(best)
      cash=availableCash+best.gain-month[sell].bill.total
    }
    return {route,cash}
  }
  // 号外占用独立的随机序列和摊位，不覆盖常规预报。传闻的结果只在到站后公布。
  function extras(seed,month) {
    const roll=randomInt(seed^0x5c4278bd)
    for(const [kind,dates,chance] of [['sale',[9,11,12,13],55],['order',[16,17,18,19,21],42],['bubble',[23,24,26,27,28,29],38]]) {
      if(roll(1,100)>chance) continue
      const valid=dates.filter(d=>!month[d].bonus)
      if(!valid.length) continue
      const d=draw(roll,valid), day=month[d], sale=kind==='sale'
      const options=[]
      day.quotes.forEach((market,place)=>{
        if(day.events.some(e=>e.place===place)) return
        available(d-1).forEach(item=>{
          if(day.events.some(e=>e.item===item) || (day.rain && item===2)) return
          if(sale?!market[item][3]:!month[d-1].quotes.some(q=>q[item][3])) return
          options.push({item,place})
        })
      })
      if(!options.length) continue
      const {place,item}=draw(roll,options), q=day.quotes[place][item]
      const failed=kind==='bubble' && roll(1,3)===1
      const title=sale?'老铺清盘':kind==='order'?'剧组包场':'港商扫货'
      const unit=price(normal[item],sale?roll(45,59):failed?42:kind==='order'?220:360)
      const count=sale?Math.min(q[3],10):kind==='order'?8:6
      if(sale) {
        q[0]=Math.min(q[0],unit-1)
        q[2]=unit
        q[3]=count
        day.deals[place]=item
      } else {
        q[0]=unit
        q[1]=failed?1:count
        if(q[3]) q[2]=Math.max(q[2],unit+1)
        if(day.deals[place]===item) day.deals[place]=null
      }
      day.rare={kind,title,place,item,count,failed}
    }
  }
  function specialReport(s,d) {
    const day=s.month[d], r=day.rare
    if(!r) return ''
    const q=day.quotes[r.place][r.item], sale=r.kind==='sale'
    const name=districts[r.place]+short[r.item]
    if(r.kind==='bubble' && d>s.day) return r.title+'传闻 · '+name+'按常价 3.6 倍收 6 件，约 1/3 会撤单暴跌'
    return (r.failed?'港商撤单':r.title)+' · '+name+(sale?'进':'收')+' ¥'+q[sale?2:0]+' × '+q[sale?3:1]
  }
  // 只报一条可实际成交的小单。用真实供需、隔夜和十件起收规则，不给引导玩家额外现金。
  function starter(s) {
    if(s.day!==1 || s.log.length || s.finished) return null
    let best=null
    s.month[1].quotes.forEach((from,source)=>from.forEach((q,item)=>{
      if(!q[3]) return
      s.month[2].quotes.forEach((to,place)=>{
        const min=item===0 && bulk(s.month,2,place)?10:1
        const qty=Math.min(q[3],Math.max(min,7),to[item][1],Math.floor(budget(s)/q[2]))
        const gain=qty*(to[item][0]-q[2])
        if(qty>=min && gain>0 && (!best || gain>best.gain))
          best={source,place,item,qty,gain,cost:q[2],price:to[item][0]}
      })
    }))
    return best
  }
  const scenes={
    5:['玻璃窗里的夜校','妈在窗外听完了一整堂珠算。下课铃一响，老师递出来一张报名表。',[
      ['报名学珠算','study',-18,-4,10,0,'第一次，作业本上写的是我自己的名字。'],
      ['接下夜班盘点','shop',45,-10,0,0,'数完三百只搪瓷杯，我也会打算盘了。']]],
    10:['小琴的后座','小琴想跟妈搭伙。她出一辆三轮车，妈出修车钱。可两个人一起，去哪儿都得商量。',[
      ['修好车一起跑','friend',-45,0,5,9,'两个人蹬车，上坡也能说笑。'],
      ['一个人去看场电影','self',-8,12,0,0,'散场了，我把票根夹进账本。']]],
    15:['寄到南港的信','外婆寄来厂里的招工表。妈把信翻过来，给自己写了两条出路。',[
      ['跟老师傅学裁剪','study',-90,-5,9,5,'往后我也能给自己裁条合身的裙子。'],
      ['替厂里跑一趟样衣','shop',135,-14,0,0,'这次，厂里来问我开多少价。']]],
    20:['礼堂最后一排','女工们借了礼堂办周末集市。台上缺个教记账的人，台下还空了两个摊位。',[
      ['上台教大家记账','friend',0,-8,15,0,'几十个人喊我老师，我差点忘了词。'],
      ['租下两个连摊','shop',-320,0,0,20,'把两张桌子拼在一起，像间小店了。']]],
    25:['照相馆的灯还亮着','老板问是拍证件照，还是去河边拍张彩色的。妈从包里摸出一支口红。',[
      ['留张入学照','study',-20,0,6,0,'下回填表，职业那栏我想写学生。'],
      ['穿花裙去河边','self',-60,18,0,0,'这张照片不寄给谁，我自己留着看。']]]
  }
  const weekly=path=>path==='study'?28:path==='friend'?20:0
  function life(s) {
    const scene=scenes[s.day]
    if(!scene || s.finished || s.log.some(e=>e.day===s.day && e.memory)) return null
    return {title:scene[0],text:scene[1],options:scene[2].map(([label,path,money,energy,rep,space,line])=>({
      label,path,money,weekly:weekly(path),energy:Math.min(100-s.energy,energy),rep:Math.min(100-s.rep,rep),space,line,
      ok:budget(s)+money>=0 && s.energy+energy>=0
    }))}
  }
  function decide(s,index) {
    const scene=life(s), a=scene && scene.options[index]
    check(Number.isInteger(index) && a && a.ok)
    s.energy+=a.energy
    s.rep+=a.rep
    s.extraSpace+=a.space
    record(s,a.label,a.money,a.money<0?'personal':undefined)
    const e=s.log[s.log.length-1]
    e.memory=a.path
    e.line=a.line
  }
  function outcome(s) {
    check(s.finished)
    const history=s.log.filter(e=>e.memory)
    const counts={}
    let path='', most=0
    for(const e of history) {
      const n=counts[e.memory]=(counts[e.memory]||0)+1
      if(n>=most) {most=n;path=e.memory}
    }
    const profit=net(s)-initial
    const endings={
      debt:['欠条背面','妈把欠条翻过来，写下每笔货款最晚该收回的日子。'],
      closed:['暂别榕江','妈收起摊布，把空编织袋叠得方方正正。她说，秋天再来。'],
      modest:['末班车的车票','最后一班车开走时，妈又在地图上圈出了三个新集市。'],
      stall:['第一把铺门钥匙','钥匙只有小拇指长，妈却把它挂在了最显眼的地方。'],
      rich:['万元户的折叠椅','过了万元那天，妈给站了一个月的自己买了把折叠椅。'],
      big:['南港来信','南港寄来一摞订货单，收件人一栏第一次写着妈妈的全名。'],
      legend:['榕江头版','那张印着“净赚五十万”的晚报，外婆一口气买了十份。'],
      study:['夜校的第一排','白天的账本算得清清楚楚，晚上的课本也翻到了下一章。'],
      friend:['两个人的招牌','新招牌挂起来了。妈和小琴的名字一样大，谁也没排在后头。'],
      self:['相册里的二十四岁','很多年后我才知道，妈那么爱穿花裙，也那么爱看电影。'],
      shop:['榕江小掌柜','妈给自己印了第一盒名片，还在背面画了来店里的路线。']
    }
    const key=s.debt?'debt':s.shortfall?'closed':profit>=jackpot?'legend':
      most>=2 && (path!=='shop' || s.cash>=stall) && (path!=='friend' || s.cash>=stall)?path:
      s.cash>=100000?'big':s.cash>=goal?'rich':s.cash>=stall?'stall':'modest'
    const titles=[]
    const sales=s.log.filter(e=>e.soldItem!==undefined)
    if(profit>=jackpot) titles.push('五十万传奇')
    if(s.log.some(e=>e.rare)) titles.push('号外捕手')
    if(sales.some(e=>e.soldItem===3)) titles.push('巧手裁缝')
    if(new Set(sales.map(e=>e.place)).size===6) titles.push('六站通')
    if(s.rep>=90) titles.push('街坊红人')
    if(profit>0 && !s.borrowDay) titles.push('白手起家')
    if(profit>0 && s.borrowDay && !s.debt) titles.push('周转高手')
    if(sales.some(e=>e.delta>=10000)) titles.push('一单破万')
    if(!titles.length) titles.push(s.shortfall?'东山再起':sales.length?'走街串巷':'榕江过客')
    const memory=history.slice().reverse().find(e=>e.memory===key)||history[history.length-1]
    return {key,title:endings[key][0],story:endings[key][1],titles,profit,history,
      quote:memory?memory.line:s.shortfall?'下次得给房租留个信封。':'做买卖这事，多跑一趟就多懂一点。'}
  }
  function start(seed) {
    if(seed===undefined) seed=Math.floor(Math.random()*4294967296)
    const roll=randomInt(seed)
    const calendar=bills(seed)
    let month
    do {
      month=generate(roll)
      neighborhood(seed,month)
      fairs(seed,month)
      extras(seed,month)
      for(let d=1;d<=days;d++) month[d].bill=calendar[d]
    } while(example(month).cash<goal)
    return {seed,month,shortfall:0,debt:0,loanAmount:0,dueDay:0,borrowDay:0,closedDay:0,loanRate:0,
      accrued:0,savings:0,earned:0,rep:60,energy:100,extraSpace:0,expanded:-1,acted:false,jobs:0,
      bought:empty(),avg:empty(),cash:initial,bag:empty(),pending:0,day:1,place:0,
      sold:empty(),log:[],finished:false,answered:false}
  }
  function forecast(s,d) {
    return s.month[d].events.map(({title,item,place,low,high,rumor,rush})=>
      ({title,item,place,low,high,rumor,rush}))
  }
  function headline(e) {
    return (e.rush?'急单传闻':e.rumor?'传闻':'确讯')+' · '+e.title+'，'+districts[e.place]+'缺'+short[e.item]
  }
  function news(s) {
    if(s.day<days) {
      const r=s.month[s.day+1].rare
      if(r) return '明日号外 · '+r.title+(r.kind==='bubble'?'传闻':'')+'，'+districts[r.place]+short[r.item]
      const f=forecast(s,s.day+1)
      if(f.length===1) return '明日'+headline(f[0])
      return f.map(e=>(e.rush?'急单':e.rumor?'传闻':'确讯')+'·'+districts[e.place]+short[e.item]).join(' / ')
    }
    const list=s.month[s.day].events
    const e=list.find(x=>x.place===s.place)||list[0]
    return e.actual+'，'+districts[e.place]+short[e.item]+(e.failed?'跌价':'走俏')
  }
  const quotes=s=>s.month[s.day].quotes[s.place]
  const carried=(s,i)=>s.bag[i]-s.bought[i]
  function chooseStart(s,p) {
    check(s.day===1 && !s.log.length && Number.isInteger(p) && p>=0 && p<openPlaces(1).length)
    s.place=p
  }
  // 明日只公开各地的一款特价货，其他供需和消息结果到场才揭晓。
  function special(s,d,p) {
    const day=s.month[d], item=day.deals[p]
    if(item===null) return null
    const q=day.quotes[p][item]
    return {item,cost:q[2],count:q[3]}
  }
  function bulk(month,d,place) {
    return d===2 && place===1 && !month[2].events.some(e=>e.place===1 && e.item===0)
  }
  function order(s) {
    const c=s.month[s.day].call
    if(!c || s.answered || s.finished) return null
    return Object.assign({quantity:Math.min(c.count,carried(s,c.item))},c)
  }
  function accept(s) {
    const c=order(s)
    check(c && c.quantity>0)
    s.answered=true
    s.bag[c.item]-=c.quantity
    record(s,c.name+' · '+short[c.item]+' × '+c.quantity,c.price*c.quantity)
    s.log[s.log.length-1].soldItem=c.item
  }
  function limit(s,i,side) {
    const q=quotes(s)[i]
    if(!q || s.finished) return 0
    if(side==='buy' && q[3]) return Math.min(q[3]-s.bought[i],room(s)-used(s),Math.floor(budget(s)/q[2]))
    if(side==='sell') return Math.min(carried(s,i),q[1]-s.sold[i])
    return 0
  }
  const minimum = (s,i,side) => side==='sell' && i===0 && bulk(s.month,s.day,s.place) ? 10 : 1
  function record(s,label,delta,expense) {
    s.cash+=delta
    s.log.push({day:s.day,place:s.place,label,delta,cash:s.cash,expense})
  }
  function check(ok) {
    if(!ok) throw new Error('交易条件不符')
  }
  function trade(s,i,n,side) {
    check(Number.isInteger(i) && Number.isInteger(n) && n>=minimum(s,i,side) && n<=limit(s,i,side))
    const buy=side==='buy', unit=quotes(s)[i][buy?2:0]
    s.bag[i]+=buy?n:-n
    if(buy) s.bought[i]+=n
    else s.sold[i]+=n
    record(s,(buy?'进':'卖')+goods[i]+' × '+n+' @ '+unit,(buy?-1:1)*unit*n)
    const entry=s.log[s.log.length-1], r=s.month[s.day].rare
    if(!buy) entry.soldItem=i
    if(r && r.place===s.place && r.item===i && !r.failed && buy===(r.kind==='sale')) entry.rare=true
  }
  function alterLimit(s) {
    if(s.finished || s.place!==1 || s.day!==2) return 0
    return Math.min(carried(s,0), Math.floor(budget(s)/4))
  }
  function alter(s,n) {
    check(Number.isInteger(n) && n>0 && n<=alterLimit(s))
    s.bag[0]-=n
    s.pending+=n
    record(s,'缝深兜 × '+n,-4*n)
  }
  // 先按低单价处理旧货，只凑今晚的缺口。预览无副作用，确认收摊才成交。
  function rescue(s,all=false) {
    const withdrawal=s.day===days?s.savings:Math.min(s.savings,Math.max(0,due(s)-s.cash))
    let cash=s.cash+withdrawal
    const items=[]
    const ids=goods.map((_,i)=>i).sort((a,b)=>clearance[a]-clearance[b] || a-b)
    for(const i of ids) {
      if(!all && cash>=due(s)) break
      const qty=all?carried(s,i):Math.min(carried(s,i),Math.ceil((due(s)-cash)/clearance[i]))
      if(!qty) continue
      const amount=qty*clearance[i]
      items.push({i,qty,amount})
      cash+=amount
    }
    return {items,withdrawal,income:cash-s.cash-withdrawal,after:cash-due(s)}
  }
  function settle(s,all) {
    const preview=rescue(s,all)
    if(preview.withdrawal) bank(s,'withdraw',preview.withdrawal)
    for(const {i,qty,amount} of preview.items) {
      s.bag[i]-=qty
      record(s,(all?'清仓':'应急折卖')+short[i]+' × '+qty,amount)
    }
    const b=s.month[s.day].bill
    for(const [key,label] of [['living','生活费'],['rent','房租（含仓租）'],['extra',b.reason]]) {
      if(!b[key]) continue
      const paid=Math.min(s.cash,b[key])
      if(paid) record(s,label,-paid,key)
      s.shortfall+=b[key]-paid
    }
    if(payable(s)) {
      if(s.cash) repay(s,Math.min(s.debt,s.cash))
      if(s.debt) s.shortfall+=s.debt
    } else if(s.shortfall) s.shortfall+=s.debt
    if(s.shortfall) {s.finished=true; return}
    const charge=tonight(s)
    if(charge) {
      s.debt+=charge
      s.accrued+=charge
      record(s,'借息 +'+charge+' · 欠 '+s.debt,0)
    }
    if(!s.debt && s.day<days && s.savings>=200) {
      const income=Math.floor(s.savings/200)
      s.savings+=income
      s.earned+=income
      record(s,'存折结息 +'+income,0)
    }
  }
  function travel(s,p) {
    check(!s.finished && s.day<days && Number.isInteger(p) && p>=0 && p<openPlaces(s.day+1).length)
    settle(s,false)
    if(s.finished) return
    // 只有隔夜货可售，收摊时才把新货并入库存均价，避免同日反复倒手。
    if(s.pending) s.avg[3]=s.avg[0]+4
    s.bought.forEach((n,i)=>{
      if(n) s.avg[i]=(carried(s,i)*s.avg[i]+n*quotes(s)[i][2])/s.bag[i]
    })
    s.bought.fill(0)
    record(s,'收摊',0)
    s.day++
    s.place=p
    s.acted=false
    s.energy=Math.max(0,s.energy-(rain(s,s.day)?4:2))
    const loss=lost(s.month,s.day,s.cash)
    if(loss) record(s,'挤车时丢了零钱',-loss,'loss')
    if(rents[s.day]) {
      const income=s.log.reduce((sum,e)=>sum+weekly(e.memory),0)
      if(income) record(s,'夜校接活与搭伙分红',income)
    }
    s.sold.fill(0)
    s.answered=false
    if(s.pending) {
      record(s,'梅姐送回 × '+s.pending,0)
      s.bag[3]+=s.pending
      s.pending=0
    }
  }
  const salvage = s => total(s.bag.map((n,i)=>n*clearance[i]))
  function finish(s,sell) {
    check(!s.finished && s.day===days)
    settle(s,sell)
    s.finished=true
  }
  return {starter,life,decide,outcome,specialReport,term,maturity,rate,tonight,payable,net,room,projected,credit,bankLimit,bank,chores,act,goods,places,rents,living,due,budget,rescue,specialties,districts,groups,stage,available,openPlaces,initial,jackpot,stall,goal,days,capacity,used,start,example,news,rain,forecast,headline,short,normal,bulk,order,accept,quotes,carried,chooseStart,special,minimum,limit,trade,alterLimit,alter,travel,salvage,finish}
})()
if (typeof module !== 'undefined') module.exports=Stall
