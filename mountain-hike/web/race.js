'use strict'
function raceTime(ms,precise=true){
 const ticks=Math.floor(ms/10),sec=Math.floor(ticks/100)
 const two=n=>(n<10?'0':'')+n
 return two(Math.floor(sec/60))+':'+two(sec%60)+(precise?'.'+two(ticks%100):'')
}
function mountainRace(){
 const id=x=>document.getElementById(x),board=id('board'),sheet=id('shareSheet')
 const tabs=id('tabs'),list=id('ranking'),mine=id('mine'),submit=id('submit')
 const recordKey='songfeng.peak.best.v1',record=id('best')
 let ranking,sharing,store,best,epoch=0,cache={},result,busy=false,sending=false,denied=false
 const posters=challengePoster(id)
 const recent=[]
 const methods=(api,names)=>names.every(n=>typeof api[n]==='function')
 function buttons(){
  id('scores').textContent=id('results').lastElementChild.textContent=ranking?'登顶榜':'个人榜'
  board.querySelector('h2').textContent=id('scores').textContent
  tabs.hidden=!ranking
  submit.hidden=!ranking||!result||result.submitted||result.ms>1e9
  id('results').hidden=!submit.hidden
  id('invite').textContent=sharing?'邀请好友':'山行海报'
  id('report').lastElementChild.textContent=result?'晒战绩，挑战好友':'分享战绩'
 }
 function showBest(){
  const label=store?'本机最佳':'本次最佳'
  record.textContent=best?label+'　'+raceTime(best.ms)+' · 跌落 '+best.falls+' 次':label+'　还没有登顶记录'
 }
 async function connect(api,version,storage){
  if(version>=9510&&methods(api,['submitScore','getRankList','getMyRank']))ranking=api
  if(version>=9530&&methods(api,['share']))sharing=api
  posters.connect(api,version)
  store=storage
  buttons()
  if(!store)return
  try{
   const value=JSON.parse((await store.getStorage({key:recordKey})).data)
   if(value&&Number.isSafeInteger(value.ms)&&value.ms>0&&Number.isSafeInteger(value.falls)&&value.falls>=0&&(!best||best.ms>value.ms))best=value
   showBest()
  }catch(e){}
 }
 function finish(s,practice){
  const done=s.stage==='done'&&!practice,ms=Math.floor(s.raceMs/10)*10
  result=done&&ms>0?{ms,falls:s.falls}:null
  id('notice').textContent=''
  id('end').classList.toggle('won',done)
  if(done){
   id('result').textContent=badge(s.falls)
   id('reason').textContent=s.falls===0?'十关一次过，山风都没追上你。':s.falls<4?'摔了 '+s.falls+' 次，山顶的风还是吹到了。':'每次摔下去，你都爬了回来。'
  }
  id('toHome').hidden=practice
  const stats=id('finalStats')
  stats.textContent=''
  for(const [key,value] of [['用时',raceTime(ms)],['步数',s.steps],['跌落次数',s.falls]]){
   const box=document.createElement('span'),number=document.createElement('b')
   number.textContent=value;box.appendChild(number);box.appendChild(document.createTextNode(key));stats.appendChild(box)
  }
  if(result){
   recent.push(result)
   recent.sort((a,b)=>a.ms-b.ms)
   if(recent.length>10)recent.pop()
  }
  if(result&&(!best||ms<best.ms)){
   best={ms,falls:s.falls}
   if(store)store.setStorage({key:recordKey,data:JSON.stringify(best)}).catch(()=>{store=null;showBest()})
  }
  buttons()
 }
 function unavailable(){
  denied=true;ranking=null;cache={};epoch++;buttons()
  mine.textContent='公开榜暂未授权，已保留个人成绩。'
  list.textContent=''
 }
 function status(error){
  const code=error&&Number(error.errCode)
  if(code===1005)unavailable()
  return code===1005?'公开榜暂未授权':code===2009?'操作太频繁，请稍后再试':'榜单暂时不可用，请稍后再试'
 }
 function display(rows,my){
  const place=my.status==='EXACT'?'我排第 '+my.rank+' 名 · '+raceTime(-my.score*1000+.001):
   my.status==='OVER_LIMIT'?'我的排名 500+':'本期暂无个人成绩'
  mine.textContent=rows.length?place:'本期还没有人登顶'
  for(const item of rows)row(item.rank,item.nickname||'山友',-item.score*1000+.001)
 }
 function row(place,name,ms){
  const li=document.createElement('li'),rank=document.createElement('b'),nick=document.createElement('span')
  rank.textContent=place;nick.textContent=name
  li.appendChild(rank);li.appendChild(nick)
  li.appendChild(document.createTextNode(raceTime(ms)))
  list.appendChild(li)
 }
 async function show(period){
  const ticket=++epoch
  board.hidden=false;list.textContent='';showBest()
  if(!ranking){
   mine.textContent=recent.length?'本次打开期间的全程成绩 · 前 10 名':
    denied?'公开榜暂未授权。':'完成十关后，这里会按用时列出本次打开期间的登顶成绩。'
   recent.forEach((run,i)=>row(i+1,'跌落 '+run.falls+' 次',run.ms))
   return
  }
  for(const t of tabs.children)t.setAttribute('aria-pressed',String(t.dataset.period===period))
  const cached=cache[period]
  if(cached&&Date.now()-cached.time<45000)return display(cached.rows,cached.my)
  mine.textContent='正在读取登顶榜…'
  const args={board:1,period}
  for(let i=0;i<4&&epoch===ticket;i++){
   try{
    const [r,my]=await Promise.all([ranking.getRankList(args),ranking.getMyRank(args)])
    if(ticket!==epoch)return
    if(!Array.isArray(r.data))throw Error()
    cache[period]={rows:r.data,my,time:Date.now()};display(r.data,my);return
   }catch(e){
    if(ticket!==epoch)return
    if(Number(e.errCode)!==2002){mine.textContent=status(e);return}
    mine.textContent='榜单正在更新…'
    if(i<3)await new Promise(resolve=>setTimeout(resolve,500*Math.pow(2,i)))
    else mine.textContent='榜单仍在更新，请稍后再看。'
   }
  }
 }
 submit.onclick=async()=>{
  if(busy||!ranking||!result||result.submitted||result.ms>1e9)return
  const run=result
  busy=submit.disabled=true
  id('notice').textContent='正在提交全程用时…'
  try{
   // The service keeps the highest score. Negate seconds to keep the fastest.
   await ranking.submitScore({board:1,score:-run.ms/1000})
   run.submitted=true;cache={}
   if(run===result&&!id('end').hidden){id('notice').textContent='已提交全程用时';buttons();show('all')}
  }catch(e){
   const message=status(e)
   if(run===result)id('notice').textContent=message
  }finally{busy=submit.disabled=false}
 }
 id('homeScores').onclick=id('scores').onclick=id('results').onclick=()=>show('all')
 for(const t of tabs.children)t.onclick=()=>show(t.dataset.period)
 id('closeBoard').onclick=()=>{board.hidden=true;epoch++}
 const card=id('card'),hint=id('shareHint')
 function poster(s,img,practice){
  sheet.hidden=false
  id('sendImage').hidden=id('sendCard').hidden=!sharing
  posters.open(s,practice,!!sharing)
 }
 async function share(image){
  if(!sharing||sending)return
  sending=true
  const msg=sheet.hidden?id('shareNote'):hint
  msg.textContent=''
  try{
   await sharing.share(image?{type:'image',image_resource:card.toDataURL('image/png')}:{type:'card'})
  }catch(e){
   msg.textContent=Number(e.errCode)===15503?'今日分享次数已用完。':'请在小红书全屏打开，或截图保存海报。'
  }finally{sending=false}
 }
 id('closeSheet').onclick=()=>{sheet.hidden=true}
 id('sendCard').onclick=()=>share(false)
 id('sendImage').onclick=()=>share(true)
 buttons()
 return {finish,connect,poster,invite:(s,img,practice)=>sharing?share(false):poster(s,img,practice)}
}
