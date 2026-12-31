(function () {
  'use strict'
  const $ = id => document.getElementById(id)
  const main = document.querySelector('main')
  const sdk = window.xhs && window.xhs.miniTool
  if (sdk) main.style.setProperty('--menu','43px')
  const key = 'flip-desk-v1'
  const ranking=Ranking.connect(window.xhs,enabled=>{ $('rank').hidden=!enabled })
  let rankView=0, cheersOn=true, audioChanged=false
  const MATCH=0, FAR=1, STORY=2
  const best = [0,0]
  // Local results contain only scores and times, never other players' details.
  const personal=[[],[],[]]
  let sequence=0
  function logScore(board,score) {
    const rows=personal[board-1]
    const time=Date.now()
    if (board===3 && score>1) {
      const index=rows.findIndex(r=>r[1]===sequence)
      if (index>=0) rows.splice(index,1)
    }
    if (board===3) sequence=time
    if (board!==1 || !rows.length || score>rows[0][0]) {
      rows.push([score,time])
      rows.sort((a,b)=>b[0]-a[0] || b[1]-a[1])
      rows.splice(5)
    }
    ranking.record(board,score)
    storage(false)
  }
  // Keep the former practice and demo records separate from the new streak.
  let legacy=[0,0]
  const farPlan=Campaign.plan(Campaign.start(7))
  let farIntro=true
  let mode = STORY, scores = [], streak = 0, record = false
  const stars=Campaign.restore()
  let run=Campaign.start(1), plan=Campaign.plan(run), intro=true, touched=false
  const story=()=>mode===STORY
  const twoDesks=()=>mode===FAR || (story() && run.level.id>=7)
  const hasWater=()=>Campaign.cleared(stars)
  let fill = 'classic', b, drag = null, trace = [], playing = false
  let previous = 0, accumulator = 0, sound = true, audio, noise, dialog
  const cheers=[]
  const voices=new Set()
  const points = () => scores.reduce((n,v) => n+Flip.value(v),0)

  async function storage(read) {
    if (!sdk) return
    try {
      if (read && typeof sdk.getStorage==='function') {
        const saved = JSON.parse((await sdk.getStorage({key})).data)
        if (Array.isArray(saved)) {
          best[0]=Math.max(best[0],Number(saved[0])||0)
          best[FAR]=Math.max(best[FAR],Number(saved[4])||0)
          legacy=[saved[1]||0,saved[2]&7]
          if (!audioChanged && Array.isArray(saved[5])) {
            sound=saved[5][0]!==false
            cheersOn=saved[5][1]!==false
            soundControls()
          }
          if (Array.isArray(saved[6])) personal.forEach((rows,i)=>{
            const old=saved[6][i]
            if (!rows.length && Array.isArray(old)) {
              for (const row of old.slice(0,5)) {
                if (Array.isArray(row) && Number.isSafeInteger(row[0]) && Number.isSafeInteger(row[1])) rows.push([row[0],row[1]])
              }
            }
          })
          Campaign.restore(saved[3]).forEach((v,i)=>{stars[i]|=v})
          const next=stars.indexOf(0)
          if (!touched && story() && !dialog && next>0) enter(next+1)
          else hud()
        }
      } else if (!read && typeof sdk.setStorage==='function') {
        await sdk.setStorage({key,data:JSON.stringify([best[MATCH],...legacy,stars,best[FAR],[sound,cheersOn],personal])})
      }
    } catch (_) { /* Keep records for this session when storage is unavailable. */ }
  }
  function unlock() {
    if (!sound && !cheersOn) return
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        audio = new Audio()
        window.cheerClips.forEach((clip,i)=>{
          const bytes=Uint8Array.from(atob(clip),ch=>ch.charCodeAt(0))
          audio.decodeAudioData(bytes.buffer,buffer=>{cheers[i]=buffer},()=>{})
        })
        noise = audio.createBuffer(1,Math.floor(audio.sampleRate*.24),audio.sampleRate)
        const data = noise.getChannelData(0)
        for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1
      }
      if (audio.state==='suspended') audio.resume().catch(()=>{})
    } catch (_) { audio=null }
  }
  // Short decaying resonances and filtered splashes, generated on impact.
  function effect(freq, end, seconds, volume, splash) {
    if (!audio || !sound || audio.state!=='running') return
    const now = audio.currentTime, gain=audio.createGain()
    const src = splash ? audio.createBufferSource() : audio.createOscillator()
    if (splash) {
      src.buffer = noise
      const filter = audio.createBiquadFilter()
      filter.type='bandpass'
      filter.frequency.value=freq
      filter.frequency.exponentialRampToValueAtTime(end,now+seconds)
      src.connect(filter)
      filter.connect(gain)
    } else {
      src.frequency.value=freq
      src.frequency.exponentialRampToValueAtTime(end,now+seconds)
      src.connect(gain)
    }
    gain.gain.setValueAtTime(volume,now)
    gain.gain.exponentialRampToValueAtTime(.0001,now+seconds)
    gain.connect(audio.destination)
    src.start()
    src.stop(now+seconds)
  }

  function stopCheers() {
    for (const source of voices) source.stop()
    voices.clear()
  }
  function cheer(i,volume,delay) {
    if (!cheersOn || !audio || audio.state!=='running' || !cheers[i]) return
    const src=audio.createBufferSource(), gain=audio.createGain()
    src.buffer=cheers[i]
    gain.gain.value=volume
    src.connect(gain)
    gain.connect(audio.destination)
    voices.add(src)
    src.onended=()=>voices.delete(src)
    src.start(audio.currentTime+delay)
  }
  function celebrate() {
    const spectacular=b.inverted || b.turns>=3
    const big=spectacular || b.turns>=2
    effect(700,1450,.16,.055)
    cheer(0,big?.48:.72,0)
    if (big) cheer(1,.52,.14)
    if (spectacular) {
      $('fans').classList.toggle('frontDesk',Flip.onTarget(b.z))
      $('fans').hidden=false
    }
  }
  function landingText() {
    return b.inverted?'瓶盖倒立！':b.turns+' 圈立住！'
  }

  function stamp(el, values, limit=5) {
    el.textContent=''
    for (let i=0;i<limit;i++) {
      const spot = document.createElement('span')
      const set = i<values.length
      spot.className='stamp'+(set ? values[i]?' hit':' miss':'')
      spot.textContent=set? values[i] || '×':''
      el.appendChild(spot)
    }
  }
  function hud() {
    const id=run.level.id
    main.classList.toggle('campaign',story())
    main.classList.toggle('far',twoDesks())
    $('map').disabled=!story()
    $('slots').classList.toggle('twoRows',story() && run.level.limit>5)
    $('water').hidden=!hasWater() || (story() && run.end)
    $('story').setAttribute('aria-pressed',String(story()))
    $('match').setAttribute('aria-pressed',String(mode===MATCH))
    $('far').setAttribute('aria-pressed',String(mode===FAR))
    if (story()) {
      $('mode').textContent='第 '+id+' 关'
      $('name').textContent=run.level.name
      stamp($('slots'),run.attempts,run.level.limit)
      $('stars').innerHTML=[1,2,4].map(bit=>'<svg viewBox="0 0 32 32" class="'+
        (stars[id-1]&bit?'earned':'')+'"><path d="M16 2L20 11L30 12L23 19L25 29L16 24L7 29L9 19L2 12L12 11Z"/></svg>').join('')
      return
    }
    $('mode').textContent=mode===FAR?'远抛':'五投挑战'
    if (mode===FAR) $('slots').textContent='连续立住'
    else stamp($('slots'),scores)
    const score = mode===FAR?streak:points()
    $('score').textContent=score
    $('score').dataset.value=score
    $('record').textContent=(mode===FAR?'最长 ':'最佳 ')+best[mode]
  }
  function caption(text, inFlight) {
    $('callout').className=inFlight ? (b.x>0?'left':'right') : ''
    $('callout').hidden=!text
    $('callout').textContent=text
  }
  function newBottle() {
    b=Flip.ready(fill)
    if (plan) Campaign.place(b,plan,Paint.size.edge)
    b.fluid=Liquid.create(b.water)
  }
  function enter(id) {
    if (!Campaign.unlocked(stars,id)) return
    run=Campaign.start(id)
    intro=true
    reset()
  }
  function reset() {
    if (story() && run.end) {
      const id=run.level.id
      run=Campaign.start(run.award && id<10?id+1:id)
      intro=true
    }
    plan=story()?Campaign.plan(run):mode===FAR?farPlan:null
    hud()
    Paint.resize(twoDesks())
    newBottle()
    drag=null
    trace=[]
    caption('')
    main.classList.remove('busy')
    $('advance').hidden=true
    $('fans').hidden=true
    main.classList.toggle('nearStart',story() && plan.from[0]==='近')
    main.classList.toggle('returning',story() && plan.dz<0)
    main.classList.toggle('leftStart',story() && plan.from==='近左')
    $('arrow').removeAttribute('hidden')
    $('objective').hidden=mode===FAR?!farIntro:!(story() && run.level.id===7 && intro)
    const mission=$('mission')
    mission.hidden=true
    if (story()) {
      const id=run.level.id
      if (id===2 || id===3) {
        mission.innerHTML=(id===2?'累计':'连续')+'立住 <b>'+run.step+' / 2</b>'
        mission.hidden=false
      } else if (id===10) {
        mission.innerHTML='<b>'+'给我站住'.slice(0,run.step)+'</b>'+'给我站住'.slice(run.step)
        mission.hidden=false
      }
    }
    $('hint').textContent=plan?plan.goal:'上划远抛，下划近抛'
    $('game').setAttribute('aria-label',$('hint').textContent)
    if (!$('objective').hidden) $('game').setAttribute('aria-describedby','objective')
    else $('game').removeAttribute('aria-describedby')
    Paint.draw(b,trace)
  }
  function change(next) {
    if (playing || dialog || drag!==null || next===mode) return
    touched=true
    mode=next
    if (mode===FAR) farIntro=true
    reset()
  }
  function levelList() {
    const list=$('list')
    list.textContent=''
    for (const level of Campaign.levels) {
      const btn=document.createElement('button'),id=level.id
      const earned=[1,2,4].filter(bit=>bit&stars[id-1]).length
      btn.disabled=!Campaign.unlocked(stars,id)
      btn.setAttribute('aria-current',String(id===run.level.id))
      btn.dataset.id=id
      btn.innerHTML=id+' · '+level.name+'<span>'+(btn.disabled?'未解锁':earned?'★'.repeat(earned)+'☆'.repeat(3-earned):'待挑战')+'</span>'
      btn.onclick=()=>{
        if (dialog!=='map' || btn.disabled) return
        closeDialog()
        if (id!==run.level.id || run.end) enter(id)
      }
      list.appendChild(btn)
    }
    $('title').textContent='选关  '+Ranking.starCount(stars)+' / 30 ★'
    $('reward').textContent=hasWater()?'已解锁半瓶水和满瓶水':'通关全部 10 关，解锁半瓶水和满瓶水'
  }
  function soundControls() {
    $('effects').setAttribute('aria-checked',String(sound))
    $('voices').setAttribute('aria-checked',String(cheersOn))
    $('audio').classList.toggle('off',!sound && !cheersOn)
  }
  function displayRank(mine) {
    if (mine.status==='EXACT' && Number.isInteger(mine.rank) && mine.rank>=1 && mine.rank<=500) return '第 '+mine.rank+' 名'
    if (mine.status==='OVER_LIMIT') return '500+'
    if (mine.status==='NOT_PARTICIPATING' || mine.status==='NO_SCORE') return '暂未上榜'
    return '排名待确认'
  }
  async function viewBoard(board) {
    const view=++rankView
    const spec=Ranking.boards[board-1]
    const local=[Ranking.starCount(stars),best[MATCH],best[FAR]][board-1]
    for (const tab of $('rankTabs').children) tab.setAttribute('aria-pressed',String(Number(tab.dataset.board)===board))
    $('rankRule').textContent=spec.rule
    const mine=$('myRank'),rows=$('rankRows')
    function appendRank(rank,nick,total) {
      const row=document.createElement('div')
      row.className='rankRow'
      for (const [tag,text] of [['b',rank],['span',nick],['strong',total+' '+spec.unit]]) {
        const el=document.createElement(tag)
        el.textContent=text
        row.appendChild(el)
      }
      rows.appendChild(row)
    }
    mine.textContent='本机最佳  '+local+' '+spec.unit
    rows.innerHTML='<p>正在读取排行榜…</p>'
    rows.scrollTop=0
    $('syncNote').textContent='成绩自动记录'
    try {
      const result=await ranking.read(board)
      if (dialog!=='rank' || view!==rankView) return
      const me=result.mine
      mine.textContent='我 · '+displayRank(me)
      const value=document.createElement('strong')
      value.textContent=(me.status==='EXACT' && Number.isFinite(me.score)?me.score:'本机 '+local)+' '+spec.unit
      mine.appendChild(value)
      rows.textContent=''
      if (!result.rows.length) rows.innerHTML='<p>还没有人上榜</p>'
      for (const item of result.rows) appendRank(item.rank,item.nickname || '匿名同学',item.score)
      $('syncNote').textContent=result.unsynced?'本机成绩已保存，榜单同步待确认':'总榜 · 自动记分'
    } catch (_) {
      if (dialog!=='rank' || view!==rankView) return
      rows.textContent=''
      const history=personal[board-1]
      if (!history.length && !local) rows.innerHTML='<p>本机还没有成绩</p>'
      if (!history.length && local) appendRank(1,'个人最佳',local)
      history.forEach(([score,time],i)=>{
        const d=new Date(time)
        const stamp=[d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0'))
        appendRank(i+1,stamp[0]+' 月 '+stamp[1]+' 日  '+stamp[2]+':'+stamp[3],score)
      })
      if (ranking.enabled()) {
        const retry=document.createElement('button')
        retry.textContent='重试联网'
        retry.onclick=()=>viewBoard(board)
        rows.appendChild(retry)
      }
      $('syncNote').textContent='线上榜暂不可用，当前仅显示本机成绩'
    }
  }
  function show(which) {
    dialog=which
    const rules=which==='help', water=which==='water', map=which==='map'
    $('title').textContent=water?'选择水量':rules?(story()?'第 '+run.level.id+' 关 · '+run.level.name:mode===FAR?'远抛练习':'翻瓶小技巧'):record?'刷新纪录！':'五投成绩单'
    $('soundPanel').hidden=which!=='sound'
    $('leaderboard').hidden=which!=='rank'
    if (which==='sound') $('title').textContent='声音设置'
    if (which==='rank') {
      $('title').textContent='排行榜'
      viewBoard(story()?1:mode===MATCH?2:3)
    }
    $('chapter').hidden=!map
    if (map) levelList()
    if (rules && story()) {
      const id=run.level.id
      $('limit').textContent=run.level.limit
      $('task').textContent=run.level.goal+'。'+(id===3?'失手后需要重新连立。':id===10?'本桌左 → 前桌右 → 前桌左 → 本桌中。':'')
      const lateral='斜着上划，横向划过约六分之一屏宽移一格，三分之一屏宽跨两格。'
      const far='按住越久，抛得越远。出手越快，翻的圈数越多。上甩送远，下甩接回。'
      $('how').textContent=id<=3?'用约 0.2 秒向上划过屏高的五分之一，试着翻一圈。':id<=6?lateral:
        id===7?'按住屏幕，向上甩出。按住越久，抛得越远。出手越快，翻的圈数越多。整张前桌都算目标。':
        far+(id>=9?'横向划幅控制左右，'+(id===10?'同桌短传直接斜向上划。':'回抛时向右多划一点。'):'')
    }
    $('waterOptions').hidden=!water
    $('rules').hidden=!rules || mode!==MATCH
    $('farRules').hidden=!rules || mode!==FAR
    $('capTip').hidden=!rules
    $('levelRules').hidden=!rules || !story()
    $('summary').hidden=which!=='end'
    $('close').textContent=water?'取消':rules?'知道了':which==='end'?'再来一局':'返回'
    if (which==='end') {
      $('total').textContent=points()+' 分'
      stamp($('stamps'),scores)
      const hits=scores.filter(Boolean).length
      $('comment').textContent=hits===5?'五投全立！手感绝了':hits?'立住 '+hits+' 次，最高翻了 '+Math.max(...scores)+' 圈':'今天瓶子有自己的想法'
    }
    $('overlay').hidden=false
  }
  function closeDialog() {
    if (story() && b.done && !run.end) reset()
    if (dialog==='end') {
      scores=[]
      record=false
      reset()
    }
    dialog=null
    $('overlay').hidden=true
    previous=0
  }
  $('close').onclick=closeDialog
  function openMap() {
    if (story() && !playing && !dialog && drag===null) show('map')
  }
  $('map').onclick=openMap
  $('water').onclick=()=>{ if (hasWater() && !playing && !dialog && drag===null) show('water') }
  const choices=$('waterOptions').querySelectorAll('button')
  for (const choice of choices) {
    choice.onclick=()=>{
      if (dialog!=='water' || !hasWater()) return
      closeDialog()
      if (fill===choice.dataset.fill) return
      fill=choice.dataset.fill
      for (const option of choices) option.setAttribute('aria-pressed',String(option===choice))
      const label=choice.querySelector('b').textContent
      $('waterLevel').textContent=label.split(' ')[0]
      $('water').setAttribute('aria-label','切换水量，当前 '+label)
      reset()
    }
  }
  $('help').onclick=()=>{ if (!drag) show('help') }
  $('match').onclick=()=>change(MATCH)
  $('far').onclick=()=>change(FAR)
  $('story').onclick=()=>story()?openMap():change(STORY)
  $('rank').onclick=()=>{if (!dialog && drag===null && !playing) show('rank')}
  for (const tab of $('rankTabs').children) {
    tab.onclick=()=>{ if (dialog==='rank') viewBoard(Number(tab.dataset.board)) }
  }
  $('audio').onclick=()=>{if (!dialog && drag===null) show('sound')}
  function toggleSound(voicesOnly) {
    audioChanged=true
    if (voicesOnly) {
      cheersOn=!cheersOn
      if (!cheersOn) stopCheers()
    } else sound=!sound
    unlock()
    soundControls()
    if (!voicesOnly) effect(760,950,.08,.09)
    storage(false)
  }
  $('effects').onclick=()=>toggleSound(false)
  $('voices').onclick=()=>toggleSound(true)

  function missReason() {
    if (Math.abs(b.x)>b.edge+.17) return '飞出桌面了'
    if (b.fell && plan.dz) return b.z>Flip.desks.end || b.z<-.42?'抛过头了！':'掉进桌缝了'
    if (b.win && plan.dz && !Campaign.inDepth(plan,b)) {
      return (b.z-Campaign.depth(plan.to))*plan.dz>0?'抛远了，早点松手':'抛近了，多按一会儿'
    }
    if (b.win) {
      if (plan.side) return '再往左或右划一点'
      return b.x<Campaign.lane(plan.to)*Campaign.spacing(b.edge)?'落点偏左了':'落点偏右了'
    }
    if (!b.turns) return '没翻够，再甩快点'
    return '没站稳'
  }
  function finishStage() {
    const hit=Campaign.score(run,b)
    const id=run.level.id
    const unlock=run.award && id===10 && !hasWater()
    if (hit) celebrate()
    if (run.award) {
      stars[id-1]|=run.award
      logScore(1,Ranking.starCount(stars))
      caption(id===10 && !b.inverted?'给我站住！通关！':landingText()+'过关')
      if (id===10) effect(1540,1510,.95,.15)
    } else caption(hit?landingText():missReason())
    hud()
    if (run.end) {
      $('hint').textContent=''
      $('advance').hidden=false
      $('advance').textContent=!run.award?run.level.limit+' 投用完 · 重新挑战':id<10?'下一关  ›':unlock?'半瓶、满瓶已解锁  ›':'选择水量，重新挑战'
      $('advance').onclick=()=>{
        if (dialog || playing) return
        if (!run.award) enter(id)
        else if (id<10) enter(id+1)
        else { enter(1); show('water') }
      }
      return
    }
    const landed=b
    const next=Campaign.plan(run)
    $('hint').textContent=next.goal
    plan=next
    setTimeout(()=>{
      if (b===landed && !dialog && !playing && drag===null && story()) reset()
    },!$('fans').hidden?1900:hit?900:1400)
  }
  function finish() {
    playing=false
    main.classList.remove('busy')
    if (!b.fell) settle(b)
    if (story()) return finishStage()
    if (mode===FAR) streak=b.win?streak+1:0
    else scores.push(b.win?b.turns:0)
    const total=mode===FAR?streak:points()
    const complete=mode===FAR || scores.length===5
    if (complete && total>best[mode]) {
      best[mode]=total
      if (mode===MATCH) record=true
    }
    if (complete && (mode===MATCH || total>0)) logScore(mode===FAR?3:2,total)
    hud()
    const near = b.contact && Math.abs(b.contact.x)>b.edge-.22
    if (b.win) {
      caption((near && !b.inverted?'这也能立！':landingText())+(mode===FAR?'':' +'+b.points))
      celebrate()
      $('hint').textContent='再划一次，继续投'
    } else if (mode===FAR) {
      caption(missReason())
      $('hint').textContent=b.fell?(b.z>Flip.desks.end?'早点松手试试':'多按一会儿再甩'):'向上甩，再试一次'
    } else {
      const short = !b.turns || (b.contact && b.contact.angle < 0)
      caption(b.fell?'飞出桌面了':!b.turns?'没翻够一圈': '倒了！')
      $('hint').textContent=b.fell?'下次往正上方划':short?'再划长一点试试':'甩过头了，收慢一点'
    }
    if (mode===MATCH && scores.length===4) {
      const gap=best[0]-total
      const need=gap<1?1:gap<3?3:gap<6?6:0
      if (total>best[MATCH]) $('hint').textContent='已破纪录，还剩最后一投'
      else if (need) $('hint').textContent='最后一投，再拿 '+need+' 分破纪录'
    }
    if (mode===MATCH && scores.length===5) show('end')
  }
  function sample(e) {
    const rect=$('game').getBoundingClientRect()
    trace.push({x:e.clientX-rect.left,y:e.clientY-rect.top,t:e.timeStamp})
  }
  const canvas=$('game')
  canvas.oncontextmenu=e=>e.preventDefault()
  // The liquid keeps moving after the hand stops or the bottle comes to rest.
  // A new pointer sample replaces the pose and cancels the old animation.
  function settle(pose) {
    if (pose.fluid.full) return
    let previous=performance.now(), elapsed=0
    function rest(t) {
      if (b!==pose || playing || dialog || document.hidden) return
      const dt=Math.max(0,Math.min(.05,(t-previous)/1000))
      if (dt>=1/150) {
        previous=t
        elapsed+=dt
        pose.vx=pose.vy=pose.vz=pose.w=0
        for(let i=0;i<Math.round(dt*150);i++) Liquid.advance(pose.fluid,pose,Flip.gravity)
        Paint.draw(pose,trace,drag!==null)
      }
      if (elapsed<1.1) requestAnimationFrame(rest)
    }
    requestAnimationFrame(rest)
  }
  function follow() {
    const first=trace[0],last=trace[trace.length-1]
    const {w,h}=Paint.size
    const rise=(first.y-last.y)/h
    const drift=(last.x-first.x)/w
    const pose=Flip.grip(rise,plan && (!plan.lateral || plan.dz)?0:drift,fill)
    if (plan) {
      Campaign.place(pose,plan,Paint.size.edge)
      if (!plan.dz && plan.lateral) pose.aim=Campaign.lanes(drift)
    } else $('hint').textContent=rise>0?'松手，向远处抛':'松手，向近处抛'
    const dt=Math.max(.008,Math.min(.05,(last.t-trace[trace.length-2].t)/1000))
    pose.vx=Math.max(-2,Math.min(2,(pose.x-b.x)/dt))
    pose.vy=Math.max(-2,Math.min(2,(pose.y-b.y)/dt))
    pose.vz=(pose.z-b.z)/dt
    pose.fluid=b.fluid
    for(let i=0;i<Math.round(dt*150);i++) Liquid.advance(pose.fluid,pose,Flip.gravity)
    b=pose
    settle(pose)
  }
  canvas.onpointerdown=e=>{
    if (playing || drag || dialog || !e.isPrimary || e.button!==0) return
    if (story() && run.end) return
    touched=true
    if (story()) intro=false
    if (mode===FAR) farIntro=false
    $('fans').hidden=true
    stopCheers()
    $('mission').hidden=true
    unlock()
    canvas.setPointerCapture(e.pointerId)
    drag=e.pointerId
    newBottle()
    trace=[]
    sample(e)
    caption('')
    $('arrow').setAttribute('hidden','')
    $('objective').hidden=true
    $('hint').textContent=plan && plan.dz?'':'松手抛出'
    Paint.draw(b,trace,true)
  }
  canvas.onpointermove=e=>{
    if (drag!==e.pointerId) return
    sample(e)
    follow()
    Paint.draw(b,trace,true)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if (drag===e.pointerId) reset()
  }
  canvas.onpointerup=e=>{
    if (drag!==e.pointerId) return
    sample(e)
    drag=null
    const first=trace[0], last=trace[trace.length-1]
    const {w,h,edge}=Paint.size
    let rise, speed, elapsed
    rise=(first.y-last.y)/h
    if (plan && rise*(plan.dz || 1)<-.045) {
      reset()
      $('hint').textContent=plan.dz<0?'向下甩，接回本桌':'向上划，再松手'
      return
    }
    if (plan && plan.dz) {
      const gesture=Flip.farGesture(plan.dz<0?trace.map(p=>({y:-p.y,t:p.t})):trace,h)
      if (gesture.elapsed<140 && gesture.rise<.045) {
        reset()
        return
      }
      elapsed=gesture.elapsed
      rise=gesture.rise*plan.dz
      speed=gesture.speed
    } else {
      if (Math.abs(rise)<.055) {
        reset()
        $('hint').textContent=story()?'向上划一段再松手':'上下划一段再松手'
        return
      }
      let i=trace.length-2
      while(i>0 && last.t-trace[i].t<85) i--
      const endSpeed=(trace[i].y-last.y)/h*1000/Math.max(32,last.t-trace[i].t)
      const average=rise*1000/Math.max(45,last.t-first.t)
      speed=Math.max(0,Math.sign(rise)*(.55*endSpeed+.45*average))
    }
    const fluid=b.fluid
    const drift=(last.x-first.x)/w
    b=plan?Campaign.launch(plan,rise,speed,drift,edge,elapsed,fill):
      Flip.launch(rise,speed,drift,edge,elapsed,fill)
    b.fluid=fluid
    fluid.time=0
    fluid.vy=b.vy*.75
    if (!(story() && run.level.id===2)) trace=[]
    main.classList.add('busy')
    playing=true
    previous=0
    accumulator=0
    $('hint').textContent=''
    effect(620,1850,.18,.21,true)
    requestAnimationFrame(frame)
  }
  function frame(t) {
    if (dialog || document.hidden) previous=0
    else {
      if (previous) accumulator+=Math.min(.065,(t-previous)/1000)
      previous=t
      const before=b.turns, touched=b.contact
      while(accumulator>=Flip.step && !b.done) {
        Flip.tick(b)
        Liquid.update(b.fluid,b,Flip.gravity)
        accumulator-=Flip.step
      }
      if (b.turns>before && !b.contact) {
        caption(b.turns+' 圈',true)
        effect(690+b.turns*110,1150,.12,.06)
      }
      if (b.contact && !touched && (Math.abs(b.contact.angle)<.6 || b.capGrip)) $('hint').textContent='稳住…'
      if (b.contact || b.fell) $('callout').hidden=true
      if (b.sound) {
        const v=Math.min(1,b.sound/5)
        const pitch=b.water.lift
        effect(227*pitch,92*pitch,.18,.26*v)
        effect(620,300,.08,.1*v)
        if (!b.fluid.full) effect(2700,640,.24,.42*v,true)
        b.sound=0
      }
      Paint.draw(b,trace)
      if (b.done) finish()
    }
    if (playing) requestAnimationFrame(frame)
  }
  window.addEventListener('resize',()=>{
    Paint.resize()
    if (drag!==null || (story() && !playing && !b.t)) reset()
    else Paint.draw(b,trace)
  })
  document.addEventListener('visibilitychange',()=>{previous=0})
  Paint.resize()
  reset()
  storage(true)
})()
