(function(G) {
  'use strict'
  const $=id=>document.getElementById(id)
  // 复用已加载的节点。模拟器闲置后重新创建同一路径的图片有时会取图失败。
  const icons=new Map()
  function icon(key) {
    if(!icons.has(key)) {
      const image=new Image()
      image.alt=''
      image.src='./art/'+key.split('-')[0]+'.png'
      icons.set(key,image)
    }
    return icons.get(key)
  }
  const img=(key,cls)=>'<span class="'+(cls||'')+'" data-icon="'+key+'"></span>'
  function paint(id,html) {
    const container=$(id)
    container.innerHTML=html
    const slots=container.querySelectorAll('[data-icon]')
    for(let i=0;i<slots.length;i++) {
      const slot=slots[i]
      const image=icon(slot.dataset.icon)
      image.className=slot.className
      slot.parentNode.replaceChild(image,slot)
    }
  }
  const btn=(action,text,cls,attrs)=>'<button data-act="'+action+'" class="'+(cls||'')+'" '+(attrs||'')+'>'+text+'</button>'
  const arrow='<svg viewBox="0 0 16 14" width="22" height="18" aria-hidden="true"><path fill="currentColor" d="M0 5h9V3H7V1h4v2h2v2h2v4h-2v2h-2v2H7v-2h2V9H0z"/></svg>'
  const sprites=['pants','skirt','coat','pants-deep','satchel','watch','player','jacket','camera','phone']
  const cash=n=>'¥'+n.toLocaleString('en-US')
  const sign=n=>(n>0?'+':'−')+cash(Math.abs(n))
  const clone=StallSave.clone
  let s=G.start(), mornings=[clone(s)], evenings=[], audio, sound=true, notice, previous=null
  let current='', origin, page=0, ids=[], side='buy'
  function tone(high) {
    if(!sound) return
    try {
      const Context=window.AudioContext||window.webkitAudioContext
      if(!Context) return
      if(!audio) audio=new Context()
      if(audio.state==='suspended') audio.resume().catch(()=>{})
      const wave=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
      wave.type='square'
      wave.frequency.setValueAtTime(high?659:440,t)
      if(high) wave.frequency.setValueAtTime(988,t+.065)
      gain.gain.setValueAtTime(.032,t)
      gain.gain.exponentialRampToValueAtTime(.001,t+(high ? .25 : .08))
      wave.connect(gain)
      gain.connect(audio.destination)
      wave.start(t)
      wave.stop(t+.26)
    } catch (_) { /* WebView 未提供音频时静默游戏。 */ }
  }
  function tip(text) {
    clearTimeout(notice)
    $('toast').textContent=text
    $('toast').hidden=false
    notice=setTimeout(()=>$('toast').hidden=true,1900)
  }
  function show(kind,title,body,lock) {
    if(!current) origin=document.activeElement
    current=kind
    $('dialog').classList.toggle('rankpanel',kind==='ranking')
    $('toast').hidden=true
    paint('dialog','<div class="heading"><h2 id="heading" tabindex="-1">'+title+'</h2>'+
      (lock?'':btn('close','×','close','aria-label="关闭"'))+'</div>'+body)
    $('shade').hidden=false
    document.body.classList.add('popup')
    $('heading').focus()
    $('dialog').scrollTop=0
  }
  function hide() {
    if(s.finished) return result()
    $('shade').hidden=true
    document.body.classList.remove('popup')
    current=''
    if(origin && document.contains(origin)) origin.focus()
  }
  function outlook(d) {
    return G.forecast(s,d).map(e=>'<b>'+G.headline(e)+'</b><br>预计收 '+e.low+'–'+e.high+' 件，'+
      (e.rumor?'约 1/3 会落空。':'消息可靠。')).join('<br>')
  }
  function extraBid(i) {
    const bonus=s.month[s.day].bonus
    return bonus?bonus[s.place][i]:0
  }
  function bulletin() {
    const today=s.month[s.day]
    let body=today.events.map(e=>'<h3>今日 · '+e.actual+'</h3><p>'+G.places[e.place]+'收'+G.goods[e.item]+'，每件 '+cash(e.quote[0])+'，全天收 '+e.quote[1]+' 件。'+(e.failed?'传闻落空了。':'')+'</p>').join('')
    if(today.rare) body='<div class="order">今日号外 · '+G.specialReport(s,s.day)+'</div>'+body
    if(today.bonus) body='<div class="closing"><b>今天赶集</b><br>客车把乡亲们送进城，各站部分货品收价最多涨三成。绿色卖价已经算上加价。</div>'+body
    if(s.day<G.days) {
      if(s.month[s.day+1].rare) body+='<div class="order">明日号外 · '+G.specialReport(s,s.day+1)+'</div>'
      body+='<h3>明日风声</h3><p>'+outlook(s.day+1)+'</p>'
      body+='<h3>明日各地特价</h3><p>'+specials(s.day+1)+'</p>'
      if(s.day>=15) body+='<p>急单传闻若兑现，出价约为平常进价的 2.85–4.25 倍。落空就会价跌量减。</p>'
    }
    show('news','榕江早报 · 7 月 '+s.day+' 日',body+
      '<h3>平常进价（元）</h3><p>'+G.available(s.day).map(i=>G.short[i]+' '+G.normal[i]).join('，')+'。各站都能进货和卖货。特价货数量有限，今天进的货明天起能卖。</p>'+
      btn('close','回摊位','primary'))
  }
  function scene() {
    const wet=G.rain(s,s.day)
    $('scene').className='panel place'+s.place+(wet?' rain':'')
    paint('scene','<div class="badge">'+img('pin')+G.places[s.place]+'</div><div class="badge weather">'+
      (wet?'暴雨':img('sun')+'晴')+'</div>'+btn('news',img('radio')+'<span>'+G.news(s)+'</span>'+arrow,'broadcast'))
  }
  function billLine() {
    const b=s.month[s.day].bill
    return '生活费 '+cash(b.living)+(b.rent?' · 房租 '+cash(b.rent):'')+(b.extra?'<br>'+b.reason+' '+cash(b.extra):'')
  }
  const board=[]
  const verbs={borrow:'借钱',repay:'还债',save:'存钱',withdraw:'取钱'}
  function debtLine() {
    if(!s.debt) return '暂无欠款'
    if(s.finished) return '未还本息 '+cash(s.debt)
    return G.payable(s)?'今晚到期 · 本息 '+cash(s.debt):
      '欠 '+cash(s.debt)+' · 今晚加息 '+cash(G.tonight(s))+'<br>不提前还，第 '+s.dueDay+' 天要还 <b>'+cash(G.projected(s.debt,G.rate(s),s.dueDay-s.day))+'</b>'
  }
  function balances() {
    return '<div class="closing">现金 '+cash(s.cash)+'　存折 '+cash(s.savings)+'<br>'+debtLine()+'</div>'
  }
  function costSummary() {
    const totals={living:0,rent:0,extra:0,loss:0,service:0,personal:0}
    for(const e of s.log) if(e.expense) totals[e.expense]-=e.delta
    return '<p>已付开支及损失 <b>'+cash(Object.keys(totals).reduce((v,k)=>v+totals[k],0))+'</b><br>生活 '+cash(totals.living)+' · 房租 '+cash(totals.rent)+' · 突发 '+cash(totals.extra)+
      '<br>街坊花费 '+cash(totals.service)+' · 遗失 '+cash(totals.loss)+'<br>个人花费 '+cash(totals.personal)+'<br>累计借息 '+cash(s.accrued)+' · 存息 '+cash(s.earned)+'</p>'
  }
  function bank() {
    const available=G.credit(s)
    const option=k=>btn('money:'+k,verbs[k],(k==='repay' && s.debt)||k==='borrow' && available?'gold':'',G.bankLimit(s,k)?'':'disabled')
    const rule=available?'可借 <b>'+cash(available)+'</b>，每晚 '+G.rate(s)+'% 复利，最晚第 '+G.maturity(s)+' 天收摊还。':
      s.debt?'每晚 '+G.rate(s)+'% 复利。提前还一部分，剩下的才计息。还清次日可再借。':
      s.day===G.days?'今天结清存款和欠款，不能再借。':s.closedDay===s.day?'今天已还清，明天可重新申请。':'体力需满 20，口碑需满 40。去街坊看看吧。'
    show('bank','榕江信用社',balances()+
      '<div class="quick finance">'+option('borrow')+option('repay')+'</div><p>'+rule+'</p>'+
      '<div class="quick finance">'+option('save')+option('withdraw')+'</div>'+
      '<p>存折里的钱不会在路上丢。无债过夜，每满 200 元得 1 元存息。结账缺钱自动取款，月底全部取出。</p>'+
      '<h3>今晚结账后预计净额 '+cash(G.net(s))+'</h3><p>已扣全部欠款、今晚借息和开支，未计存息和库存。到期若折卖旧货还不够还债，就会破产。</p>'+
      btn('neighbors','街坊 · 体力 '+s.energy+' / 口碑 '+s.rep,'full'))
  }
  function money(k) {
    const max=G.bankLimit(s,k)
    if(!max) return bank()
    show('money',verbs[k]+' · 最多 '+cash(max),balances()+
      '<input id="amount" aria-label="金额（元）" placeholder="输入整元金额" maxlength="9" inputmode="numeric" value="'+max+'">'+
      '<div class="quick">'+btn('fill:'+Math.max(1,Math.floor(max/2)),'一半')+btn('fill:'+max,'全部')+'</div>'+
      '<p id="estimate"></p>'+btn('process:'+k,k==='borrow'?'核对借据':'确认'+verbs[k],'primary')+btn('bank','返回信用社','full'))
    $('amount').oninput=()=>{
      const n=Number($('amount').value)
      const valid=/^[0-9]+$/.test($('amount').value) && n>0 && n<=max
      const balance=k==='repay'?s.debt-n:n
      const last=k==='repay'?s.dueDay:G.maturity(s)
      const estimate=G.projected(balance,G.rate(s),last-s.day)
      $('estimate').textContent=!valid?'请输入 1 至 '+max+' 的整数。':
        '办理后现金 '+cash(s.cash+(['save','repay'].includes(k)?-n:n))+'。'+
        (k==='borrow'||k==='repay'?(balance?'若不再提前还，第 '+last+' 天应还 '+cash(estimate)+'。':'本笔欠款全部还清。'):'存折余额 '+cash(s.savings+(k==='save'?n:-n))+'。')
      $('dialog').querySelector('.primary').disabled=!valid
    }
    $('amount').oninput()
  }
  function processMoney(k,n,confirmed) {
    if(!Number.isInteger(n) || n<=0 || n>G.bankLimit(s,k)) return money(k)
    if(k==='borrow' && !confirmed) {
      const nights=G.maturity(s)-s.day, rate=G.rate(s), total=G.projected(n,rate,nights)
      return show('iou','借据 · 第 '+s.day+' 天','<p>今天到账 <b>'+cash(n)+'</b>，每晚 '+rate+'% 复利，利息向上取整。今晚不还就加 '+cash(G.projected(n,rate,1)-n)+'。</p>'+
        '<div class="closing">借满 '+nights+' 夜，利息 '+cash(total-n)+'<br><b>第 '+G.maturity(s)+' 天收摊还 '+cash(total)+'</b></div>'+
        '<p>可提前还款。到期先付生活开销，再用现金、存款和折卖旧货的钱还债。还不上就破产，不能续借。</p>'+
        btn('sign:'+n,'确认借入 '+cash(n),'primary')+btn('money:borrow','再想想','full'))
    }
    G.bank(s,k,n)
    hide()
    render()
    tip(verbs[k]+' '+cash(n)+(s.debt?' · 第 '+s.dueDay+' 天还清':k==='repay'?' · 已还清':''))
  }
  function neighbors() {
    const effect=(value,name)=>value?name+(value>0?'+':'')+value:''
    const options=G.chores(s).map(c=>{
      const detail=[c.money?sign(c.money):'',effect(c.energy,'体力'),effect(c.rep,'口碑'),effect(c.space,'仓位')].filter(Boolean)
      return btn('act:'+c.key,'<span>'+c.label+'<small>'+detail.join('　')+'</small></span>'+arrow,'place'+(c.key==='help'?' hot':''),c.ok?'':'disabled')
    }).join('')
    show('neighbors','街坊 · 第 '+s.day+' 天','<div class="closing">体力 '+s.energy+'　口碑 '+s.rep+'　仓位 '+G.room(s)+'</div>'+
      (s.acted?'<p>今天已经帮完工或办过事了，明天再来。</p>':'<p>'+(s.month[s.day].story||'收摊前还能办一件事。')+'</p>'+options)+
      '<p>每天任选一项。录单全月限三次，货架每阶段可加租一次。出门耗 2 体力，暴雨耗 4。</p>'+
      '<p>体力低于 20 或口碑低于 40 暂停放款。口碑满 75，新借款每晚降至 5%，额度增加四分之一。</p>'+btn('bank','去信用社','full'))
  }
  const ranks=StallRank.connect(window.xhs,undefined,round=>{if(s===round) checkpoint()})
  let practice=false, view=0, roundNumber=1
  const rankLabel=()=>ranks.available()?'赚钱榜':'我的战绩'
  let tutorial=0
  const saveLabels={
    saved:'已存到本机',ready:'自动存档已开启',loading:'正在读取账本…',saving:'正在保存…',
    unsupported:'这里无法存档，关闭后进度会丢失。请在小红书 9.46 或更高版本打开。',
    blocked:'旧存档读取失败，未覆盖。本次进度仅在当前页面保留。',
    delayed:'还没有收到保存确认，请先不要退出。',
    failed:'保存未确认，请在关闭前重试。'
  }
  const archive=StallSave.connect(window.xhs,state=>{
    if($('saveState')) $('saveState').textContent=saveLabels[state]
    if($('saveRetry')) $('saveRetry').hidden=state!=='failed'
    if(state==='failed'||state==='delayed') tip(saveLabels[state])
  })
  function checkpoint() {
    archive.write(s,{round:roundNumber,previous,practice,sound,board,tutorial,rank:ranks.status(s)})
  }
  function saveLine() {
    return '<div class="closing"><b id="saveState">'+saveLabels[archive.status()]+'</b>'+
      btn('saveRetry','重试保存','gold full','id="saveRetry"'+(archive.status()==='failed'?'':' hidden'))+'</div>'
  }
  function settings() {
    show('settings','设置',saveLine()+'<p>交易、选择和收摊后自动保存。只留最近一局和个人前十名，清除小工具缓存会丢失记录。</p>'+
      (G.starter(s)?btn('guide','妈妈的第一单 · 新手引导','full'):'')+
      btn('personal','我的战绩'+(board.length?' · 最高 '+cash(board[0].profit):''),'gold full')+
      (ranks.available()?btn('board','赚钱榜','full'):'')+btn('reset','本局行情，从头重来','full')+btn('restart','开新局，换行情','full'))
  }
  function replaceGame(reset) {
    if(s.finished || (!s.moves.length && !practice)) return restart(reset?s.seed:undefined)
    const back=current==='welcome'?'welcome':'settings'
    show('replace',reset?'从头重来？':'放下这本账？',
      '<p>第 '+s.day+' 天的进度将被替换，个人战绩保留。'+
      (reset?'同一行情重玩只计个人战绩。':'新局会从 500 元开始，行情也会更新。')+'</p>'+
      btn(back,'保留这局','primary')+btn(reset?'resetNow':'newNow',reset?'确认从头重来':'确认开新局','full'),true)
  }
  function welcome() {
    const status=s.finished?(s.shortfall?'停业 · 缺口 '+cash(s.shortfall):'已结算 · 净利润 '+cash(s.cash-G.initial)):
      '现金 '+cash(s.cash)+'　存货 '+G.used(s)+' 件'+(s.debt?'<br>欠款 '+cash(s.debt)+' · 第 '+s.dueDay+' 天到期':'')
    show('welcome',s.finished?'翻开上回的账本':'接着上回的生意',
      '<div class="snapshot place'+s.place+'"><b>1998 年 7 月 '+s.day+' 日</b></div>'+
      '<div class="closing"><b>第 '+s.day+' / 30 天 · '+G.places[s.place]+(practice?' · 练习':'')+'</b><br>'+status+'</div>'+
      (board.length?'<p>我的最高净利润　<b>'+cash(board[0].profit)+'</b></p>':'')+
      btn('resume',s.finished?'查看上局结算':'继续游戏 · 第 '+s.day+' 天','primary')+
      btn('restart','开新局，换行情','full'),true)
  }
  function resume() {
    if(s.finished) return result()
    hide()
    if(tutorial===2) showTrip()
    else if(tutorial===3) showSale()
    else if(G.life(s)) diary()
    else if(s.day===2 && s.place===1 && s.bag[0] && !s.pending) tailor()
  }
  async function boot() {
    show('loading','七月账本','<p>正在读取本机进度…</p>',true)
    const data=await archive.load()
    if(archive.status()==='blocked') {
      return show('blocked','账本暂时打不开','<p>'+saveLabels.blocked+'</p>'+
        btn('loadAgain','重新读取','primary')+btn('temporary','先玩一局，不存档','full'),true)
    }
    if(!data) return guide()
    const v=data.meta
    s=data.s
    mornings=data.mornings
    evenings=data.evenings
    previous=v.previous
    practice=v.practice
    sound=v.sound
    roundNumber=v.round
    board.push.apply(board,v.board)
    ranks.restore(s,v.rank)
    firstOrder=data.starter
    tutorial=v.tutorial
    const audioButton=document.querySelector('button[data-act="sound"]')
    audioButton.classList.toggle('muted',!sound)
    audioButton.setAttribute('aria-label',sound?'关闭音效':'开启音效')
    render()
    welcome()
  }
  function personal(note) {
    view++
    show('board','我的战绩',(note?'<div class="closing">'+note+'</div>':'')+
      (ranks.available()?btn('board','查看小红书赚钱榜','gold full'):'')+
      (board.length?'<h3>最高净利润　'+cash(board[0].profit)+'</h3>':'')+
      '<p>做满 30 天的净利润前十名，包含练习局。相同行情只记最高分。</p>'+saveLine()+
      (board.map((r,i)=>'<div class="entry">'+(i+1)+'　第 '+r.round+' 局<b>'+cash(r.profit)+'</b></div>').join('')||'<p>还没有人做满三十天。</p>')+btn('close',s.finished?'返回结算':'回摊位','primary'))
  }
  function myRank(mine) {
    const {place,profit}=StallRank.standing(mine)
    return '<div class="myrank" role="status"><strong>我的排名</strong><span>'+place+'</span><b>'+
      (profit===null?'—':cash(profit))+'</b></div>'
  }
  // 只滚动公开榜名单，分批显示；本人排名留在列表之外，始终可见。
  function renderLeaders(rows,mine) {
    const list=$('leaders')
    if(!rows.length) {
      list.innerHTML='<p>本期还没有人上榜。</p>'
      return
    }
    let shown=0
    function more() {
      const batch=rows.slice(shown,shown+20)
      const fragment=document.createDocumentFragment()
      for(const r of batch) {
        const item=document.createElement('div')
        const me=mine.status==='EXACT' && mine.rank===r.rank
        item.className='entry rankrow'+(me?' self':'')
        const place=document.createElement('b'),name=document.createElement('span'),profit=document.createElement('b')
        place.textContent=r.rank
        name.dir='auto'
        name.textContent=r.nickname||'匿名摊主'
        profit.textContent=cash(StallRank.yuan(r.score))
        item.appendChild(place)
        item.appendChild(name)
        item.appendChild(profit)
        fragment.appendChild(item)
      }
      list.appendChild(fragment)
      shown+=batch.length
      if(shown>=rows.length) list.removeEventListener('scroll',onScroll)
    }
    function onScroll() {
      if(list.scrollHeight-list.clientHeight-list.scrollTop<240) more()
    }
    list.addEventListener('scroll',onScroll)
    more()
  }
  function rankFailure(e) {
    if(!ranks.available()) return personal('当前无法使用公开榜，游戏和个人战绩不受影响。')
    const code=e && e.errCode
    const msg=code===2002?'榜单还在更新，稍后再看。':code===2009?'看榜的人太多，请稍后再试。':'暂时连不上赚钱榜，稍后再试。'
    personal(ranks.status(s)==='unknown'?'成绩待确认。稍后查看本人排名，本局不会重复提交。':msg)
  }
  async function ranking(tab=0) {
    const id=++view
    const title='赚钱榜 · TOP '+StallRank.top
    show('board',title,'<p>正在读取榜单…</p>')
    await ranks.ready
    if(current!=='board' || view!==id) return
    if(!ranks.available()) return personal('当前客户端或预览环境未开放公开榜。')
    const tabs=['总榜','月榜','周榜','日榜'].map((name,i)=>btn('period:'+i,name,i===tab?'gold':'','aria-pressed="'+(tab===i)+'"')).join('')
    const header='<div class="ranktabs">'+tabs+'</div>'
    show('board',title,header+'<p>正在读取榜单…</p>')
    try {
      const {rows,mine}=await ranks.read(StallRank.periods[tab])
      if(view!==id || current!=='board') return
      if(!ranks.available()) return personal()
      const state=ranks.status(s)
      const publish=state==='unknown'?'<p>成绩待确认，请稍后核对本人排名。本局不会重复提交。</p>':
        state==='done'?'<p>本局已提交，每期只保留最高净利润。</p>':
        state==='sending'?'<p>正在提交成绩…</p>':
        StallRank.eligible(s,practice)?btn('publish','用小红书昵称上榜 · '+cash(s.cash-G.initial),'primary')+
          '<small>点击后公开昵称和净利润，同时参加四个榜单。</small>':
        '<p>'+(practice?'这是练习局，仅记入我的战绩。':'随机新局做满 30 天，清债后净赚的钱就能上榜。')+'</p>'
      const labels='<div class="entry rankrow rankhead"><b>排名</b><span>摊主</span><b>净利润（元）</b></div>'
      show('ranking',title,header+'<div class="ranknotice">'+publish+'</div>'+labels+
        '<div id="leaders" tabindex="0" role="region" aria-label="净利润前一百名"></div>'+
        '<div class="quick rankactions">'+btn('personal','我的战绩')+btn('close',s.finished?'返回结算':'回摊位')+'</div>'+myRank(mine))
      renderLeaders(rows,mine)
    } catch(e) {if(current==='board' && view===id) rankFailure(e)}
  }
  async function publish() {
    if(current!=='ranking' || !ranks.available() || !StallRank.eligible(s,practice) || ranks.status(s)) return
    const id=++view, round=s
    show('board','赚钱榜','<p>正在提交净利润 '+cash(s.cash-G.initial)+'…</p>')
    try {
      await ranks.submit(round,practice)
      if(current==='board' && view===id) ranking()
    } catch(e) {
      if(current==='board' && view===id) {
        if(ranks.status(round)==='unknown') ranking()
        else rankFailure(e)
      }
    }
  }
  function billDetails() {
    const schedule=Object.keys(G.rents).map(d=>'<div class="entry">第 '+d+' 天　'+(d<s.day?'已付':Number(d)===s.day?'今晚付':'待付')+'<b>'+cash(G.rents[d])+'</b></div>').join('')
    const gap=G.due(s)-s.cash-s.savings
    show('bill','今晚要付 '+cash(G.due(s)),'<p>'+billLine()+'</p>'+balances()+'<p>'+
      (gap>0?'还差 <b>'+cash(gap)+'</b>，先卖货、接临单或去街坊录单。':'预留今晚应付后，还能用 <b>'+cash(G.budget(s))+'</b> 现金进货。')+'</p>'+btn('bank','去信用社','gold full')+
      '<h3>房租日历 · 含仓租</h3>'+schedule+
      '<p>仓位越大，租金越高。每天生活费 '+cash(G.living)+'，每五天还有一笔突发开支，当天早上揭晓。</p>'+
      '<p>收摊时钱不够，可折价卖旧货。仍付不清就停业，可以选一天重做。</p>'+costSummary()+btn('close','回摊位','primary'))
  }
  function stats() {
    const finalGoal=G.initial+G.jackpot, free=Math.max(0,G.net(s)), b=s.month[s.day].bill
    const target=[G.goal,100000,finalGoal].find(t=>t>free)
    const label=!target?'净赚 50 万达成':target===finalGoal?'冲刺净赚 50 万':target===G.goal?'月底留 '+cash(target):'冲刺 '+cash(target)
    const next=Object.keys(G.rents).find(d=>Number(d)>s.day)
    const gap=G.due(s)-s.cash-s.savings
    const hint=s.debt?(G.payable(s)?'今晚还债 ':'第 '+s.dueDay+' 天还 · 现欠 ')+cash(s.debt):gap>0?'还差 '+cash(gap)+'，先卖货':b.extra?b.reason:b.rent?'今天交房租':next?'第 '+next+' 天房租 '+cash(G.rents[next]):'本月房租已付清'
    const bill=btn('bill','<b>今晚付 '+cash(G.due(s))+'</b><span>'+hint+'  〉</span>','bill'+(gap>0||G.payable(s)?' danger':s.debt||b.extra||b.rent?' special':''))
    paint('stats','<div class="date">'+img('calendar')+'第 '+s.day+' / '+G.days+' 天<time>1998.07.'+String(s.day).padStart(2,'0')+'</time><div class="links">'+
      btn('bank','信用社','gold')+btn('neighbors','街坊'+(s.month[s.day].story && !s.acted?' •':''))+
      btn('ledger',img('book')+'账本'+(G.life(s)?' •':''))+'</div></div><div class="status"><div>'+img('wallet')+'现金<strong>'+cash(s.cash)+
      '</strong></div><div>'+img('bag')+(s.day<7?'编织袋':'货仓')+'<b>'+G.used(s)+' / '+G.room(s)+'</b></div></div>'+
      bill+'<div class="goal"><div class="meter"><div style="width:'+(target?free*100/target:100)+'%"></div></div>'+label+'</div>')
  }
  function line(i) {
    const q=G.quotes(s)[i], stock=q[3]-s.bought[i], demand=q[1]-s.sold[i]
    const name=G.goods[i], owned=s.bag[i], carry=G.carried(s,i)
    const deal=s.month[s.day].deals[s.place]===i
    const buy=G.limit(s,i,'buy')>0, sell=G.limit(s,i,'sell')>=G.minimum(s,i,'sell')
    const buyText=stock?'进 '+cash(q[2]):q[3]?'售罄':s.day===G.days?'收尾日':'缺货'
    const sellText='卖 '+cash(q[0])
    const gain=q[0]-s.avg[i]
    const bonus=extraBid(i), boosted=carry && sell && bonus
    const desc=boosted?'赶集 +'+cash(bonus):carry?(s.bought[i]?'可卖 '+carry+' 件':'均价 '+cash(Math.round(s.avg[i]))):owned?'明日可卖':deal?'本站特价':'常价 '+cash(G.normal[i])
    const note=carry && sell?(Math.abs(gain)<0.5?'约保本':(gain>=0?'赚 ':'亏 ')+cash(Math.round(Math.abs(gain)))+' /件'):demand?'收 '+demand+' 件':'已收满'
    return '<div class="line">'+img(sprites[i],'product')+
      '<div class="item"><span>'+(owned?G.short[i]+' ×'+owned:name)+'</span><small class="'+((deal && !owned) || boosted?'down':'')+'">'+desc+'</small></div>'+
      btn('buy:'+i,'<b>'+buyText+'</b><small>'+(stock?'余 '+stock+' 件':'—')+'</small>','quote '+(buy?'gold':'off'),'aria-label="'+name+' '+buyText+'"')+
      btn('sell:'+i,'<b>'+sellText+'</b><small>'+note+'</small>','quote '+(sell?'sell':'off'),'aria-label="'+name+' '+sellText+'"')+'</div>'
  }
  function market() {
    const pages=Math.ceil(ids.length/3)
    const pager=btn('page:'+((page+pages-1)%pages),'◀','','aria-label="上一页"')+
      (page+1)+' / '+pages+btn('page:'+((page+1)%pages),'▶','','aria-label="下一页"')
    let right=pages>1?'<div class="pager">'+pager+'</div>':'<span>今日进，明日卖</span>'
    if(s.day===1 && !s.log.length) right=btn('startList','换起点 ↗','gold')
    if(s.day===2 && s.place===1) right=btn('tailor',s.pending?'已送改 '+s.pending+' 件':'找梅姐改兜','gold')
    if(s.day===G.days && pages===1) right='<span>收摊可清仓</span>'
    paint('market','<div class="bar">'+img('shop')+(s.day===G.days?'本月收官':s.month[s.day].bonus?'赶集日':'本地买卖')+right+'</div>'+
      ids.slice(page*3,page*3+3).map(line).join('')+btn('next',(s.day===G.days?'收摊，结算本月':'收摊，去下一天')+arrow,'primary'))
  }
  function render() {
    page=0
    const stock=G.available(s.day)
    if(s.bag[3]) stock.push(3)
    const local=G.quotes(s)
    const tomorrow=s.day<G.days?G.forecast(s,s.day+1).map(e=>e.item):[]
    const deal=s.month[s.day].deals[s.place]
    const today=s.month[s.day].events.filter(e=>e.place===s.place).map(e=>e.item)
    const rare=s.month[s.day].rare
    const featured=rare && rare.place===s.place?[rare.item]:[]
    const next=s.day<G.days && s.month[s.day+1].rare
    if(next && next.kind!=='sale') tomorrow.unshift(next.item)
    const focus=featured.concat(stock.filter(i=>s.bag[i])).concat(tomorrow.filter(i=>local[i][3]),[deal],today,stock.filter(i=>local[i][3]),G.specialties[s.place],stock)
    ids=focus.filter((i,k)=>stock.includes(i) && focus.indexOf(i)===k)
    scene()
    stats()
    market()
  }
  function unavailable(i) {
    if(G.limit(s,i,side)>=G.minimum(s,i,side)) return false
    const q=G.quotes(s)[i]
    if(side==='buy') {
      if(s.day===G.days) tip('今天只卖货，收摊可清仓。')
      else if(!q[3] || q[3]===s.bought[i]) tip('本站今天没有更多'+G.goods[i]+'了。')
      else tip(G.used(s)>=G.room(s)?'货仓满了，先卖一些旧货吧。':'已预留今晚的 '+cash(G.due(s))+'，先卖些旧货吧。')
    } else if(!G.carried(s,i)) tip(s.bag[i]?'今天进的货，明天才能卖。':'手里没有'+G.goods[i]+'。')
    else tip(G.minimum(s,i,side)>1?'同行只收十条起，可以找梅姐改兜。':'今天的客人都买够了。')
    return true
  }
  function quantity(i,n) {
    const alter=i===G.goods.length, buy=side==='buy' && !alter
    if(!alter && unavailable(i)) return
    const price=alter?4:G.quotes(s)[i][buy?2:0], max=alter?G.alterLimit(s):G.limit(s,i,side), min=alter?1:G.minimum(s,i,side)
    n=Math.min(max,Math.max(min,n||min))
    const verb=alter?'送改':buy?'进货':'卖出'
    const f=buy?G.forecast(s,s.day+1).find(e=>e.item===i):null
    const hint=f?'<p>'+G.headline(f)+'<br>预计收 '+f.low+'–'+f.high+' 件'+(f.rumor?'，约 1/3 落空':'')+'</p>'+
      '<div class="quick">'+btn('qty:'+i+':'+Math.round((f.low+f.high)/2),'预报中值')+btn('qty:'+i+':'+f.high,'预报上限')+'</div>':''
    const detail=alter?'':buy?'常价 '+cash(G.normal[i])+'，今天进的货明天可卖。':
      (extraBid(i)?'每件已含赶集加价 '+cash(extraBid(i))+'。<br>':'')+'持货均价 '+cash(Math.round(s.avg[i]))+'，本站还收 '+(G.quotes(s)[i][1]-s.sold[i])+' 件。'+(min>1?'十件起收。':'')
    const rare=buy && s.month[s.day+1].rare
    const alert=rare && rare.item===i?'<div class="order">明日号外 · '+G.specialReport(s,s.day+1)+'</div>':''
    show('number',alter?'梅姐的裁缝摊':G.goods[i]+' · '+verb,
      alert+'<p>'+(alter?'每条 4 元，明早送回，仍占袋子。':cash(price)+' / 件，最多'+verb+' '+max+' 件。<br>'+detail)+'</p>'+
      '<div class="adjust">'+btn('qty:'+i+':'+Math.max(min,n-1),'−')+'<b>'+n+' 件</b>'+btn('qty:'+i+':'+(n+1),'+')+btn('qty:'+i+':'+max,'最大','gold')+'</div>'+
      (max>min?'<input type="range" aria-label="选件数" data-item="'+i+'" min="'+min+'" max="'+max+'" value="'+n+'">':'')+hint+
      '<p>现金 '+cash(s.cash)+' → <b>'+cash(s.cash+(buy||alter?-1:1)*price*n)+'</b><br>'+
      (buy||alter?'已预留今晚开销 '+cash(G.due(s))+'，可再用 '+cash(G.budget(s)-price*n):'今晚开销 '+cash(G.due(s)))+'</p>'+
      btn('confirm:'+i+':'+n,'确认'+verb+' · '+cash(n*price),'primary'))
  }
  $('dialog').addEventListener('change',e=>{
    if(e.target.type==='range') quantity(Number(e.target.dataset.item),Number(e.target.value))
  })
  $('dialog').addEventListener('input',e=>{
    if(e.target.type==='range') $('dialog').querySelector('.adjust b').textContent=e.target.value+' 件'
  })
  function commit(i,n) {
    if(i===G.goods.length) G.alter(s,n)
    else G.trade(s,i,n,side)
    const entry=s.log[s.log.length-1]
    hide()
    stats()
    market()
    tip(entry.label+'　'+sign(entry.delta))
  }
  function tailor() {
    const max=G.alterLimit(s)
    const tomorrow=s.month[3].quotes[1][3][0], quote=G.quotes(s)[0]
    show('tailor','小琴试了试裤子',
      '<p>「这裤兜是假的呀？我骑车上夜班，钥匙往哪儿搁？」</p>'+
      '<p>梅姐能缝深兜，每条 4 元，明早送回。小琴说，明天厂里姐妹愿出 <b>'+tomorrow+' 元</b>。遇上暴雨，只来四五个人也说不准。</p>'+
      '<p>今天原版每条 '+quote[0]+' 元，'+(G.minimum(s,0,'sell')===10?'同行十条起收。':'全天收 '+quote[1]+' 条。')+(s.pending?'已有 '+s.pending+' 条送改。':'')+'</p>'+
      '<p>'+outlook(3)+'</p>'+
      (max?btn('num:'+G.goods.length,'挑几条缝深兜','gold full'):'')+btn('close','回摊位','full'))
  }
  function inventory() {
    const list=s.bag.map((n,i)=>n?G.goods[i]+' × '+n:'').filter(Boolean)
    if(s.pending) list.push('缝兜中 × '+s.pending)
    return list.join('，')||'空袋'
  }
  function ledger() {
    let html=balances()+costSummary()+btn('board',rankLabel(),'gold full')+'<p>'+inventory()+'</p>'
    if(G.life(s)) html=btn('diary','妈妈的选择 · '+G.life(s).title,'gold full')+html
    for(let d=s.day;d>0;d--) {
      const items=s.log.filter(e=>e.day===d && e.label!=='收摊')
      html+='<h3>第 '+d+' 天 · '+G.places[mornings[d-1].place]+'</h3>'
      const day=s.month[d]
      if(day.rare) html+='<small>号外 · '+G.specialReport(s,d)+'</small>'
      if(day.bonus) html+='<small>赶集日 · 部分商品收价上涨</small>'
      for(const e of day.events) html+='<small>'+e.actual+' · '+G.districts[e.place]+G.short[e.item]+' '+cash(e.quote[0])+(e.failed?'（传闻落空）':'')+'</small>'
      html+=items.map(e=>'<div class="entry">'+e.label+'<b>'+(e.delta?sign(e.delta):'')+'</b></div>').join('')||'<p>没有交易</p>'
    }
    show('ledger','七月账本 · '+cash(s.cash),html)
  }
  function specials(d) {
    return G.openPlaces(d).map((name,p)=>{
      const deal=G.special(s,d,p)
      return deal?name+' · '+G.short[deal.item]+' '+cash(deal.cost)+' × '+deal.count:''
    }).filter(Boolean).join('<br>')||'暂无特价'
  }
  function startList() {
    const choices=G.openPlaces(1).map((name,p)=>{
      const stock=s.month[1].quotes[p].map((q,i)=>q[3]?G.short[i]+cash(q[2]):'').filter(Boolean)
      return btn('start:'+p,'<span>'+name+'<small>'+stock.join('　')+'</small></span>'+arrow,'place')
    }).join('')
    show('start','第一天，从哪儿出发？','<p>办事、借存或买卖前可换起点。每站都能进货、卖货，新货明天起能卖。</p><p>'+outlook(2)+'</p>'+choices)
  }
  function closing(preview) {
    const sale=preview.items.map(x=>G.short[x.i]+' × '+x.qty).join('、')
    return '<div class="closing">'+billLine()+
      (s.debt?'<br>'+debtLine():'')+(preview.withdrawal?'<br>取出存款 '+cash(preview.withdrawal):'')+
      (sale?'<br>应急折卖 '+sale+'，收 '+cash(preview.income):'')+
      '<br><b>'+(preview.after<0?'全部折卖仍差 '+cash(-preview.after):'付完 '+cash(G.due(s))+'，剩 '+cash(preview.after))+'</b></div>'
  }
  function choose() {
    const preview=G.rescue(s)
    if(s.day===G.days) {
      const all=G.rescue(s,true)
      return show('end','最后一次收摊','<p>'+inventory()+'</p><p>'+billLine()+'</p>'+balances()+
        (G.used(s)?'<p>同行清仓可收 '+cash(all.income)+'，今晚要付 '+cash(G.due(s))+'。</p>':'')+
        (all.after<0?'<p>还差 '+cash(-all.after)+'，回摊位看看还能不能多卖些钱。</p>'+btn('close','回去卖货','primary')+
          btn('finish:1','付不清，结束本局','full'):
        (G.used(s)?btn('finish:1','清仓后结余 '+cash(all.after),'primary'):'')+
        (s.cash+s.savings>=G.due(s)?btn('finish:0',(G.used(s)?'留下余货，':'')+'结余 '+cash(preview.after),G.used(s)?'full':'primary'):'')))
    }
    const d=s.day+1
    const note=G.used(s)?inventory():'袋子空了。'+(d===G.days?'明天不再进货。':'各站都能进货，留意当地特价。')
    const c=G.order(s)
    const offer=c?'<div class="order"><b>收摊前 · '+c.name+'</b><br>每件 '+cash(c.price)+'，最多收 '+c.count+' 件'+G.goods[c.item]+'。'+
      (c.quantity?btn('accept','卖 '+c.quantity+' 件，收 '+cash(c.price*c.quantity),'gold full'):s.bag[c.item]?'今天的新货不能接单。':'袋里没货。')+'</div>':''
    if(preview.after<0) return show('short','今晚的钱还没凑齐',offer+closing(preview)+
      '<p>可先按市价卖货、接临单或去街坊录单。'+(s.debt?'付不清会提前清算全部债务并破产。':'付不清就得停业。')+'</p>'+
      '<div class="quick">'+btn('neighbors','找街坊')+btn('bank','去信用社')+'</div>'+
      btn('close','回摊位想办法','primary')+btn('go:'+s.place,'付不清，结束本局','full'))
    const forecast=G.forecast(s,d)
    const choices=G.openPlaces(d).map((name,i)=>{
      const f=forecast.find(x=>x.place===i)
      const hot=G.specialties[i].filter(k=>G.available(d).includes(k)).map(k=>G.short[k])
      const deal=G.special(s,d,i)
      const supply=deal?'特价 '+G.short[deal.item]+' '+cash(deal.cost)+' × '+deal.count:''
      const target=f?(f.rush?'急单传闻':f.rumor?'传闻':'确讯')+'收'+G.short[f.item]+' '+f.low+'–'+f.high+' 件':''
      const extra=d===2 && i===1?(G.bulk(s.month,d,1)?'可改兜 · 长裤十条起收':'梅姐可改兜'):''
      const rare=s.month[d].rare
      const special=rare && rare.place===i?'号外 · '+G.specialReport(s,d):''
      const note=[special,target,extra,special && rare.kind==='sale'?'':supply].filter(Boolean).join('<br>')
      return btn('go:'+i,'<span>'+name+(s.place===i?' · 留下':'')+
        (note?'<small class="offer">'+note+'</small>':'')+'<small>常收 '+hot.join('、')+'</small></span>'+arrow,'place'+(special||f?' hot':''))
    }).join('')
    const expansion=G.capacity(d)>G.capacity(s.day)?'<p><b>明日扩仓至 '+(G.capacity(d)+s.extraSpace)+' 件'+(d===7?'，师专和百货开市':d===15?'，南港开市':'')+'。</b></p>':''
    show('choose','第 '+d+' 天，去哪儿？',offer+closing(preview)+(preview.items.length?btn('close','先回摊位按市价卖','gold full')+'<p>选站后按上方价格折卖旧货，凑齐开支。</p>':'<p>'+note+'</p>')+expansion+choices)
  }
  let firstOrder
  function guide() {
    const a=firstOrder=G.starter(s)
    if(!a) return hide()
    show('guide','妈妈的第一单 · 1 / 3',
      '<div class="snapshot place'+a.source+'"><b>榕江　1998.07</b></div>'+
      '<p>那年妈才 24 岁。她揣着 <b>500 元</b>，想用 30 天当上万元户。翻开账本，第一笔是这样做的。</p>'+
      '<div class="closing"><b>'+G.places[a.source]+'进'+G.goods[a.item]+'</b><br>今天进 '+cash(a.cost)+' × '+a.qty+' 件，明天去'+G.districts[a.place]+'，每件能卖 '+cash(a.price)+'。</div>'+
      (archive.status()==='unsupported'||archive.status()==='blocked'?'<p class="caption">'+saveLabels[archive.status()]+'</p>':'')+
      btn('learnBuy','进 '+a.qty+' 件 · 付 '+cash(a.qty*a.cost),'gold full')+btn('close','跳过引导，自己做买卖','full'))
  }
  function learnBuy() {
    const a=firstOrder
    G.chooseStart(s,a.source)
    mornings[0]=clone(s)
    G.trade(s,a.item,a.qty,'buy')
    render()
    showTrip()
  }
  function showTrip() {
    tutorial=2
    const a=firstOrder
    show('guide','收摊选站 · 2 / 3','<p>黄色按钮进货，<b>新货隔天才能卖</b>。每天只去一站，也可以留在原地。</p>'+
      closing(G.rescue(s))+'<p>明天，'+G.places[a.place]+'的客人等着收'+G.goods[a.item]+'。</p>'+
      btn('learnGo','收摊，明天去'+G.districts[a.place],'primary')+btn('close','留在今天，自己逛逛','full'))
  }
  function learnSell() {
    const a=firstOrder
    go(a.place,true)
    showSale()
  }
  function showSale() {
    tutorial=3
    const a=firstOrder
    show('guide','卖掉隔夜货 · 3 / 3','<p>到'+G.places[a.place]+'了。绿色按钮卖货，先卖出，再用回款进新货。</p>'+
      '<div class="closing">'+G.goods[a.item]+' × '+a.qty+' 件<br>进 '+cash(a.cost)+' → 卖 '+cash(a.price)+'，<b>毛利 '+cash(a.gain)+'</b></div>'+
      btn('learnDone','全部卖出 · 收 '+cash(a.qty*a.price),'primary')+btn('close','自己决定怎么卖','full'))
  }
  function learnDone() {
    tutorial=0
    const a=firstOrder
    G.trade(s,a.item,a.qty,'sell')
    render()
    show('guide','第一单毛利 '+cash(a.gain),'<p>这是买卖差价。昨天已付 '+cash(G.living)+' 生活费，今晚还要留 '+cash(G.due(s))+'。</p>'+
      '<div class="closing">收音机里正说着明天的行情<br><b>'+G.news(s)+'</b></div>'+
      '<p>接下来自己选货，点收音机看早报。确讯可靠，传闻可能落空。</p>'+btn('close','回到第 2 天，继续拿货','primary'))
  }
  function diary() {
    const scene=G.life(s)
    const signed=n=>(n>0?'+':'')+n
    const choices=scene.options.map((a,i)=>{
      const terms=[a.money?sign(a.money):'',a.energy?'体力 '+signed(a.energy):'',a.rep?'口碑 '+signed(a.rep):'',
        a.space?'仓位 +'+a.space:'',a.weekly?'每逢交租 +'+cash(a.weekly):''].filter(Boolean)
      return btn('decide:'+i,'<span>'+a.label+'<small>'+terms.join(' · ')+'</small>'+
        (a.ok?'':'<small>'+(a.energy+s.energy<0?'体力不足':'留好今晚的钱，先去卖货')+'</small>')+'</span>'+(a.ok?arrow:''),'place',a.ok?'':'disabled')
    }).join('')
    show('diary',scene.title,'<div class="journal">7 月 '+s.day+' 日　·　妈妈的选择</div><p>'+scene.text+'</p>'+
      '<div class="closing">可用 '+cash(G.budget(s))+'　体力 '+s.energy+'　口碑 '+s.rep+'</div>'+choices+
      btn('close','先出摊，今天可从账本回来','full'))
  }
  const scenes=[]
  const poster=StallPoster.connect(window.xhs)
  function showPoster() {
    const o=G.outcome(s)
    show('poster','七月留影','<canvas id="print" width="900" height="1200" role="img" aria-label="'+o.title+'，'+o.titles.join('、')+'"></canvas>'+
      '<div id="sharing"></div><p class="caption" id="caption">可截图留念</p>')
    const canvas=$('print')
    try {StallPoster.draw(canvas,s,o,scenes[s.place])} catch(_) {
      canvas.hidden=true
      $('caption').textContent='暂时画不了海报，请返回结算页截图。'
      return
    }
    poster.ready.then(()=>{
      if($('print')!==canvas) return
      const buttons=[['share','分享海报'],['note','发笔记'],['save','存相册']].filter(x=>poster.supports(x[0]))
      if(!buttons.length) return
      $('sharing').innerHTML=buttons.map(([action,label],i)=>btn('send:'+action,label,i?'':'gold')).join('')
      buttons.forEach(([action],i)=>{
        poster.bind($('sharing').children[i],action,canvas,o,kind=>{
          if($('print')===canvas && kind==='save') tip('已保存到相册')
        },e=>{
          if($('print')===canvas) $('caption').textContent=StallPoster.message(e)
        })
      })
      $('caption').textContent=poster.supports('share')?'私信发原图，站外分享当前屏幕。也可截图。':'可截图留念，笔记发布前还能编辑。'
    })
  }
  function go(p,guided) {
    evenings[s.day-1]=clone(s)
    G.travel(s,p)
    if(s.finished) return result()
    mornings.push(clone(s))
    hide()
    render()
    window.scrollTo(0,0)
    const local=s.month[s.day].events.find(e=>e.place===s.place)
    const loss=s.log.find(e=>e.day===s.day && e.expense==='loss')
    if(loss) tip(loss.label+' '+sign(loss.delta)+' · 存折里的钱没事')
    else if(G.payable(s)) tip('今晚还款 '+cash(s.debt)+'，记得先卖货。')
    else if(s.month[s.day].bonus) tip('今天赶集！部分货品收价涨了，看看手里的货。')
    else if(local) tip(local.actual+' · '+G.short[local.item]+(local.failed?'传闻落空，只收 ':'收 ')+cash(local.quote[0])+' /件')
    else if(G.capacity(s.day)>G.capacity(s.day-1)) tip('货仓扩大到 '+G.room(s)+' 件'+(s.day===23?'':'，各地有新货了！'))
    const rare=s.month[s.day].rare
    if(guided) return
    if(G.life(s)) diary()
    else if(rare && rare.place===p) tip(G.specialReport(s,s.day))
    else if(s.day===2 && p===1 && s.bag[0]) tailor()
    else if(s.day===3 && s.bag[3] && p===1) tip(G.rain(s,s.day)?'大雨赶散了人，只能卖 '+G.quotes(s)[3][1]+' 条。':'小琴蹦了两下，钥匙没掉！')
  }
  function result() {
    const won=s.cash>=G.stall
    if(!s.shortfall && s.day===G.days) {
      const old=board.find(r=>r.seed===s.seed)
      const profit=s.cash-G.initial
      if(old) old.profit=Math.max(old.profit,profit)
      else board.push({seed:s.seed,round:roundNumber,profit})
      board.sort((a,b)=>b.profit-a.profit)
      if(board.length>10) board.pop()
    }
    const balances=mornings.map((m,i)=>i===mornings.length-1?s.cash:mornings[i+1].cash)
    const low=Math.min.apply(null,balances)
    const best=s.log.reduce((top,e)=>e.delta>top.delta && e.label.includes(' × ')?e:top,{delta:0})
    const bestLine=best.delta?'<p>最大一笔回款 · 第 '+best.day+' 天<br>'+best.label+'　'+sign(best.delta)+'</p>':''
    const compare=previous===null?'':'<p>上次 '+cash(previous)+' · 本次'+(previous===s.cash?'持平':sign(s.cash-previous))+'</p>'
    const title=s.debt?'第 '+s.day+' 天，还不上债，破产了':s.shortfall?'第 '+s.day+' 天，周转不开了':s.cash>=G.jackpot+G.initial?'净赚五十万，妈做到了！':s.cash>=100000?'十万元大户！':s.cash>=G.goal?'成了万元户！':won?'租下了第一个摊位！':'离摊位还差 '+cash(G.stall-s.cash)
    const summary=s.shortfall?'<p>'+billLine()+'<br>变卖余货后总缺口 <b>'+cash(s.shortfall)+'</b>'+(s.debt?'，其中未还本息 '+cash(s.debt):'')+'，只能停业。</p>':
      '<p>扣完开支，净盈亏 '+(s.cash===G.initial?'¥0':sign(s.cash-G.initial))+'<br>收摊时最少只剩 '+cash(low)+'。'+
      (won && s.cash<G.goal?'离万元户还差 '+cash(G.goal-s.cash)+'。':'')+'</p>'
    const o=G.outcome(s)
    const memories=o.history.map(e=>'<p><b>7 月 '+e.day+' 日 · '+e.label+'</b><br>'+e.line+'</p>').join('')
    show('result',o.title,'<div class="journal">'+title+'</div><div class="total">'+img('wallet-total')+cash(s.cash)+'</div>'+
      '<div class="awards">'+o.titles.map(t=>'<span>'+t+'</span>').join('')+'</div>'+
      '<p>'+o.story+'</p><div class="closing">妈说，「'+o.quote+'」</div>'+
      btn('poster','生成结算海报 · 分享','primary')+
      saveLine()+summary+costSummary()+bestLine+compare+(memories?'<h3>妈妈的七月</h3>'+memories:'')+
      '<div class="quick finance">'+btn('ledger','本月账本')+btn('board',rankLabel(),'gold')+'</div>'+btn('reference','看看本局还有哪些机会','full')+btn('rewind','同一局，选一天重做','gold full')+
      btn('restart','开新局，换行情','primary'),true)
  }
  function reference() {
    if(!s.finished) return
    const plan=G.example(s.month)
    const trades=plan.route.map(r=>{
      return '<h3>第 '+r.buy+' 天 · '+G.places[r.source]+'进货<br>第 '+r.sell+' 天 · '+G.places[r.place]+'卖出</h3><p>'+G.goods[r.item]+' × '+r.qty+'　'+cash(r.cost)+' → '+cash(r.cost+r.margin)+'<br>毛利 '+cash(r.gain)+'</p>'
    }).join('')
    show('reference','本局参考路线 · '+cash(plan.cash),'<p>结余已扣整月开支。按本局实际报价倒推。按下表跨日进出货，首日可换起点，没列出的日子直接收摊。全程不借钱，不办街坊事务，跳过人生选择，不改兜，不接临时订单。</p>'+trades+btn('rewind','选一天重做','primary'))
  }
  function rewind() {
    show('rewind','从哪天重新出发？','<p>保留事件和价格，之后的账会重记。重做只计个人战绩。</p>'+
      mornings.map((m,i)=>btn('retry:'+i,'第 '+(i+1)+' 天　'+cash(m.cash)+(m.debt?' 欠'+cash(m.debt):'')+' '+G.districts[m.place],'full')).join(''))
  }
  function restart(seed) {
    tutorial=0
    practice=seed!==undefined
    if(!practice) roundNumber++
    s=G.start(seed)
    previous=null
    evenings=[]
    mornings=[clone(s)]
    hide()
    render()
    window.scrollTo(0,0)
  }
  function retry(i) {
    practice=true
    previous=s.cash
    if(i===0) {
      s=clone(mornings[0])
      mornings.length=1
      hide()
      render()
    } else {
      // 恢复前一天收摊前的状态，使玩家也能重新选站。
      s=clone(evenings[i-1])
      mornings.length=i
      render()
      choose()
    }
  }
  document.addEventListener('click',function(event) {
    const el=event.target.closest('button')
    if(!el || (current && !$('dialog').contains(el))) return
    const keys=el.dataset.act.split(':'), a=keys[0], i=Number(keys[1]), n=Number(keys[2])
    const before=s,moves=s.moves,lesson=tutorial
    if(a==='sound') {
      sound=!sound
      el.classList.toggle('muted',!sound)
      el.setAttribute('aria-label',sound?'关闭音效':'开启音效')
      tip(sound?'音效已开启':'音效已关闭')
    }
    tone(a==='confirm'||a==='finish')
    switch(a) {
      case 'loadAgain': boot(); break
      case 'temporary': case 'guide': guide(); break
      case 'welcome': welcome(); break
      case 'resume': resume(); break
      case 'saveRetry': checkpoint(); break
      case 'learnBuy': learnBuy(); break
      case 'learnGo': learnSell(); break
      case 'learnDone': learnDone(); break
      case 'diary': diary(); break
      case 'decide': G.decide(s,i); hide(); render(); tip(s.log[s.log.length-1].line); break
      case 'poster': showPoster(); break
      case 'page': page=i; market(); break
      case 'close': tutorial=0; hide(); break
      case 'startList': startList(); break
      case 'start': G.chooseStart(s,i); mornings[0]=clone(s); hide(); render(); break
      case 'buy': case 'sell': side=a; quantity(i); break
      case 'num': case 'qty': quantity(i,n); break
      case 'confirm': commit(i,n); break
      case 'bank': bank(); break
      case 'money': money(keys[1]); break
      case 'fill': $('amount').value=i; $('amount').oninput(); break
      case 'process': processMoney(keys[1],Number($('amount').value)); break
      case 'sign': processMoney('borrow',i,true); break
      case 'neighbors': neighbors(); break
      case 'act': G.act(s,keys[1]); hide(); render(); tip(s.log[s.log.length-1].label+' · 体力 '+s.energy+'　口碑 '+s.rep); break
      case 'period': ranking(i); break
      case 'personal': personal(); break
      case 'publish': publish(); break
      case 'board': ranking(); break
      case 'bill': billDetails(); break
      case 'ledger': ledger(); break
      case 'tailor': tailor(); break
      case 'next': choose(); break
      case 'go': go(i); break
      case 'finish': G.finish(s,!!i); result(); break
      case 'reference': reference(); break
      case 'rewind': rewind(); break
      case 'retry': retry(i); break
      case 'news': bulletin(); break
      case 'accept': G.accept(s); render(); choose(); tip('临时订单已收款 '+cash(s.log[s.log.length-1].delta)); break
      case 'restart': replaceGame(false); break
      case 'reset': replaceGame(true); break
      case 'newNow': restart(); break
      case 'resetNow': restart(s.seed); break
      case 'settings': settings(); break
      case 'help': show('help','我妈去拿货了','<p>1998 年，妈妈二十四岁，拿着 500 元到榕江做生意。月底付清开销后留够 <b>10,000 元</b>，成为万元户。攒到 3,000 元就能租下摊位，还可以冲净赚五十万。</p><h3>只靠买卖也能赚钱</h3><p>每天去一站，买特价货，明天去常收它的地方卖。第 2 至 14 天每天有四分之一机会赶集，各站部分商品收价最多涨三成。信用社和街坊都可跳过。</p><h3>号外与日记</h3><p>老铺清盘能低价拿货，剧组包场按常价 2.2 倍收货，港商可能加价也可能撤单。点收音机看详情。从第 5 天到第 25 天，每五天妈妈会遇到一次人生选择，当天可以从账本再打开。夜校和搭伙的收入会在交租日到账，选择还会改变结局。</p><h3>先留好今晚的钱</h3><p>生活费每天 12 元，每周交房租，每五天有一笔突发开销。点「今晚付」看账单。进货和改兜会自动预留今晚的钱。付不起可折卖旧货，仍付不清就停业。</p><h3>借钱压货，也要算利息</h3><p>点信用社借钱，最多四夜，每晚按欠款的 6% 计复利，向上取整。可以随时还一部分或提前还清。到期先付日常开销，再还债。存款和折卖旧货也不够就破产。进度条扣除欠款和今晚开支，月底必须清账。</p><h3>街坊有事找你</h3><p>街坊旁亮点提示当天有新故事。每天可办一件事，录单、加租货架、看病或帮邻摊。照顾好体力和口碑，信用社会给好街坊优惠。</p><h3>赚钱榜怎么算？</h3><p>清债后结余减去本金 500 元，按净利润排名。每期只记最高分，日、周、月榜按北京时间更新。从头重来和选日重做只计个人战绩。</p><h3>拿货，出摊，再补货</h3><p>每天只能去一站。办事和交易前可以换起点。每站都能买卖。点黄色进货，点绿色卖出。先卖旧货，再用回款进特价货。新货隔天才能卖，临时订单也只收旧货。选站前看看各地常收什么、哪款特价。点收音机看早报，确讯可靠，传闻约有 1/3 会落空。收摊时有临时订单，选下一站就错过了。</p><p>第二天带长裤去厂门口找梅姐改兜。第 7 天师专和百货开市，第 15 天南港开市，留意各地的新货和急单。第 23 天扩仓至 150 件。最后一天可以折价清仓。</p>'+btn('close','知道了','primary')); break
    }
    if(s!==before || moves!==s.moves || lesson!==tutorial || a==='sound') checkpoint()
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && current && $('dialog').querySelector('[data-act="close"]')) {
      hide()
      if(tutorial) {tutorial=0;checkpoint()}
    }
  })
  render()
  boot()
  // 首屏绘制后保留反复使用的图片，换站时无需重新向离线容器取图。
  window.addEventListener('load',function() {
    const art=document.createElement('div')
    art.hidden=true
    icon('wallet-total')
    sprites.forEach(icon)
    for(let i=0;i<G.places.length;i++) {
      const picture=document.createElement('picture')
      picture.innerHTML=(i<3?'<source media="(min-width:760px)" srcset="./art/wide'+i+'.webp">':'')+
        '<img alt="" src="./art/street'+i+'.webp">'
      scenes.push(picture.querySelector('img'))
      art.appendChild(picture)
    }
    document.body.appendChild(art)
  })
})(StallSave.game)
