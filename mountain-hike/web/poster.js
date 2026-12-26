'use strict'
function badge(falls){
 return falls===0?'踏云无痕':falls<4?'山路不倒翁':falls<10?'滚石派掌门':'松风岭滚滚王'
}
function challengePoster(id){
 const card=id('card'),c=card.getContext('2d'),hint=id('shareHint')
 const pine='#163f36',red='#af391e',paper='#fff4da'
 let api,data,variant=0,posting=false
 function connect(host,version){
  if(version>=9430&&typeof host.postNote==='function')api=host
 }
 function open(s,practice,sharing){
  const done=s&&!practice&&s.stage==='done',invite=!s||(!practice&&!s.steps&&!s.falls&&!s.level)
  const time=s?raceTime(s.raceMs):'',falls=s?s.falls:0
  const distance=s?Math.max(0,s.meters-(practice?s.l.from:0)).toFixed(1):0
  const place=practice?'练习 · '+s.l.name:s?s.l.name:''
  const lines=invite?[
   ['这山非爬不可吗？','说好散散步，怎么还要跳悬崖？'],
   ['我在山顶等你！','一根手指，谁先爬完十关？'],
   ['先摔的请奶茶！','敢不敢来一局零跌落挑战？']
  ]:done?[
   falls===0?['一次都没摔！','这双鞋，今天有点争气。']:
   ['摔了 '+falls+' 次，登顶了！',falls<4?'我只是下去看看风景。':'上山靠腿，下山全靠滚。'],
   ['山顶的风，真香！','说好只走两步，结果走了 '+s.steps+' 步。'],
   ['嘴上说着不爬了','腿倒是挺诚实，十关全走完了。']
  ]:[
   [s.stage==='lost'?'脚一滑，人没了！':'这山有点东西！',place+'，我走到了 '+distance+' 米。'],
   ['今天就爬到这儿','再往前一步，换你来！'],
   ['谁说爬山很轻松？','才走了 '+s.steps+' 步，已经想坐缆车了。']
  ]
  data={invite,done,place,lines,time,falls,steps:s?s.steps:0,distance,sharing}
  variant=0
  id('post').hidden=!api
  const img=id(done?'summitArt':'coverArt')
  if(img.complete&&img.naturalWidth)paint()
  else {hint.textContent='正在绘制海报…';img.onload=paint}
 }
 function label(text,x,y,size,color,maxWidth=815,font='"Songti SC", STSong, serif'){
  c.fillStyle=color;c.font='900 '+size+'px '+font;c.textAlign='center'
  c.fillText(text,x,y,maxWidth)
 }
 function seal(text){
  c.save();c.translate(766,975);c.rotate(.18)
  c.strokeStyle=red
  for(const r of [86,77]){
   c.lineWidth=r===86?6:2;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  label(text.slice(0,2),0,-7,47,red,105)
  label(text.slice(2),0,44,46,red,105)
  c.restore()
 }
 function paint(){
  const {invite,done,lines,time,falls,steps,distance,place,sharing}=data
  const [title,sub]=lines[variant]
  const art=id(done?'summitArt':'coverArt')
  c.fillStyle=paper;c.fillRect(0,0,900,1200)
  if(done)c.drawImage(art,0,-63,900,1200)
  else {
   c.drawImage(art,0,-146,900,1360)
   const sky=c.createLinearGradient(0,0,0,380)
   sky.addColorStop(0,'#ffe4cd');sky.addColorStop(.65,'#ffe4cdf5');sky.addColorStop(1,'#ffe4cd00')
   c.fillStyle=sky;c.fillRect(0,0,900,380)
  }
  c.save()
  c.translate(450,148);c.rotate(-.048)
  label('山 行   /   好 友 挑 战 书',0,-77,27,red)
  c.fillStyle='#ffb04cbb'
  c.beginPath();c.moveTo(-308,10);c.quadraticCurveTo(52,-5,333,16);c.lineTo(312,34);c.lineTo(-320,36);c.fill()
  label(title,0,23,83,pine,810)
  label(sub,0,90,38,pine,815)
  c.restore()
  // Torn edge across the souvenir ticket.
  c.beginPath();c.moveTo(0,933)
  for(let x=0;x<=906;x+=6)c.lineTo(x,933+Math.sin(x*7)*3+Math.sin(x*.13)*2)
  c.lineTo(900,1200);c.lineTo(0,1200);c.fillStyle=paper;c.fill()
  const tag=invite?'等你应战':done?'登顶认证':'未完待续'
  seal(tag)
  const caption=invite?'十关 · 320 米 · 单指登山':done?'登顶用时    /    '+badge(falls):place+'    /    '+distance+' 米'
  label(caption,347,991,34,pine,590)
  const main=invite?'谁先到听风亭？':time+'   ·   跌落 '+falls+' 次'
  label(main,347,1061,57,red,607)
  c.setLineDash([8,8]);c.beginPath();c.moveTo(52,1101);c.lineTo(848,1101);c.lineWidth=2;c.strokeStyle='#b190648c';c.stroke();c.setLineDash([])
  const challenge=invite?'@ 你的爬山搭子，晒出你们的登顶时间！':done?variant===1?'你能比我少走几步？晒成绩，评论区见！':'能比我快一秒吗？评论区晒出你的时间！':'换你上场！这段山路你能走多远？'
  label(challenge,450,1165,36,pine,804)
  data.note={title,content:sub+'\n《山行》松风岭 · '+caption+'，'+main+(invite?'':'，一共走了 '+steps+' 步。')+'\n'+challenge+'\n#山行 #单指登山挑战'}
  hint.textContent=api?'点「发小红书」可编辑笔记，发布前还能修改。':sharing?'邀请好友发送游戏卡片，图片可发给站内好友。':'截图保存挑战书，和好友比一比。'
 }
 id('switchLine').onclick=()=>{variant=(variant+1)%data.lines.length;paint()}
 id('post').onclick=async()=>{
  if(!api||posting||!data.note)return
  posting=id('post').disabled=true
  try{
   await api.postNote({title:data.note.title.slice(0,20),content:data.note.content,pageType:'photo_publish',
    mediaInfo:{image_resources:[{url:card.toDataURL('image/jpeg',.91)}]}})
  }catch(e){hint.textContent='未能打开笔记，仍可以截图保存。'}
  finally{posting=id('post').disabled=false}
 }
 return {connect,open}
}
