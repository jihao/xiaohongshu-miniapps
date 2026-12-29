// Build the breakfast-shop carousel from the local artwork and a reproducible pair of runs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const K=require('../web/shift')
const out=path.resolve(__dirname,'../release/第5口')
function attempt(at){
 const s=K.create(()=>.6,0)
 K.hold(s,1);K.advance(s,at);K.release(s)
 const swallow=s.clearAt,look=s.turnAt
 K.advance(s,6500-at)
 return {at,look,swallow,score:s.score,bonus:s.closeCalls*3,caught:s.result,bites:s.bites[1],gold:s.golden}
}
const [safe,early,late]=[3150,3800,3990].map(attempt)
assert.deepEqual([safe.bites,safe.caught,early.bites,late.bites,early.bonus,late.caught,early.gold],[4,'',5,5,3,'mouth',true])
const names=['01-第5口吃不吃','02-松手派','03-两种结局','04-只差0.07秒','05-隐藏题']
async function render({art,safe,early,late}){
 const imgs={}
 await Promise.all(Object.entries(art).map(async ([n,src])=>{let im=new Image();im.src=src;await im.decode();imgs[n]=im}))
 const w=1080,h=1440,canvas=document.createElement('canvas'),pi=Math.PI
 canvas.width=w*1.5;canvas.height=h*1.5
 const c=canvas.getContext('2d');c.scale(1.5,1.5);c.imageSmoothingQuality='high';c.lineJoin=c.lineCap='round'
 const ink='#461e17',white='#fff9e8',red='#e73720',yellow='#ffdf43',teal='#006b5b'
 const output=[]
 function push(){output.push(canvas.toDataURL('image/jpeg',.966).split(',')[1])}
 function group(x,y,a,fn){c.save();c.translate(x,y);c.rotate(a);fn();c.restore()}
 function fill(col){c.fillStyle=col;c.fill()}
 function stroke(col,l){c.lineWidth=l;c.strokeStyle=col;c.stroke()}
 function path(pts){c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y))}
 function box(x,y,xw,yh,r,col,edge,l=5){
   c.beginPath();c.roundRect(x,y,xw,yh,r);fill(col);if(edge)stroke(edge,l)
 }
 function disk(x,y,r,col,edge,l=4){c.beginPath();c.arc(x,y,r,0,pi*2);fill(col);if(edge)stroke(edge,l)}
 function grad(y,len,...stops){let g=c.createLinearGradient(0,y,0,y+len);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
 function font(size){c.font='900 '+size+'px "PingFang SC","Hiragino Sans GB",sans-serif';c.textAlign='center';c.textBaseline='middle'}
 function txt(str,x,y,size,col=ink,b=.033,max=1020){
   group(x,y,0,()=>{font(size);c.scale(Math.min(1,max/c.measureText(str).width),1);c.strokeStyle=col;c.lineWidth=size*b;if(b)c.strokeText(str,0,0);c.fillStyle=col;c.fillText(str,0,0)})
 }
 function pop(str,x,y,size,col=white,a=0,max=985,border=ink){
   group(x,y,a,()=>{
     font(size);c.scale(Math.min(1,max/c.measureText(str).width),1)
     for(const [s,b,v] of [[white,.236,.045],[border,.181,.074],[border,.15,0]]){c.strokeStyle=s;c.lineWidth=size*b;c.strokeText(str,0,size*v)}
     txt(str,0,0,size,col,.055,1600)
   })
 }
 function star(x,y,r,a=0,col=yellow){
  group(x,y,a,()=>{let pts=[];for(let i=0;i<8;i++){let d=i%2?.31:1;pts.push([Math.cos(pi*i/4)*r*d*.75,Math.sin(pi*i/4)*r*d])}
   path(pts);c.closePath();stroke(ink,8);fill(col)})
 }
 function cheer(x,y,d,a=-.3){
  group(x,y,a,()=>{c.scale(d,1);for(let j=-1;j<=1;j++)group(0,0,j*.52,()=>{
   let m=j?64:90;path([[8,0],[m,-14],[m+5,11]]);c.closePath();stroke(ink,10);fill(j?white:yellow)
  })})
 }
 function sprite(n,id,x,y,size,a=0,flip=false,outline=0){
  let im=imgs[n],t=im.width/(n==='work'?4:3),cols=Math.round(im.width/t)
  group(x,y,a,()=>{
   if(flip)c.scale(-1,1)
   const draw=()=>c.drawImage(im,id%cols*t+2,Math.floor(id/cols)*t+2,t-4,t-4,-size/2,-size/2,size,size)
   if(outline){
    const q=document.createElement('canvas'),b=q.getContext('2d')
    q.width=q.height=Math.ceil(size+outline*2+4)
    b.drawImage(im,id%cols*t+2,Math.floor(id/cols)*t+2,t-4,t-4,outline+2,outline+2,size,size)
    b.globalCompositeOperation='source-in';b.fillStyle=white;b.fillRect(0,0,q.width,q.height)
    for(let i=0;i<32;i++)c.drawImage(q,-q.width/2+outline*Math.cos(i*pi/16),-q.height/2+outline*Math.sin(i*pi/16))
   }
   draw()
  })
 }
 function bg(a,b,cy=790){
   c.fillStyle=grad(0,1440,a,b);c.fillRect(0,0,w,h)
   group(530,cy,0,()=>{for(let i=0;i<32;i++){c.rotate(pi/16);path([[0,0],[1600,-73],[1600,73]]);fill('#ffffff21')}})
   for(let x=0;x<w;x+=20)for(let y=0;y<h;y+=20)disk(x+(y%40?10:0),y,2.5,'#8c1c0711')
 }
 function awning(col=red){
   for(let i=0;i<12;i++){let x=i*90
    box(x,-45,90,122,40,'#83361930')
    box(x,-50,90,118,40,i%2?white:col)
   }
 }
 function label(str,x,y,sz,bgcol=red,fg=white,a=-.04){
  font(sz);let ww=c.measureText(str).width+sz*1.45,hh=sz*1.66
  group(x,y,a,()=>{box(-ww/2,-hh/2+7,ww,hh,hh/2,ink,ink,7);box(-ww/2,-hh/2,ww,hh,hh/2,bgcol,white,7);txt(str,0,0,sz,fg,.045)})
 }
 function bubble(str,x,y,sz,dir=1,a=0){
  font(sz);let ww=c.measureText(str).width+sz*1.68,hh=sz*1.96
  group(x,y,a,()=>{
    box(-ww/2,-hh/2,ww,hh,hh/2,white,ink,7)
    path([[dir*(ww/2-58),28],[dir*(ww/2+16),hh*.81],[dir*(ww/2-98),hh*.45]]);stroke(ink,7);fill(white)
    txt(str,0,0,sz,ink,.042)
  })
 }
 function footer(n,str='',color=ink){
  const y=1370
  if(str)txt(str+'  ›',486,y,42,color,.033,840)
  txt('0'+n+' / 05',962,y,31,color)
 }
 function option(x,y,l,str,bg,fg=white){
  const width=442
  group(x,y,0,()=>{
   box(-width/2,-63,width,145,70,ink,ink,9)
   box(-width/2,-72,width,141,70,bg,white,9)
   disk(-143,0,47,white);txt(l,-143,1,61,bg===yellow?ink:bg,.04)
   txt(str,49,0,63,fg,.046,265)
  })
 }
 function table(top=1030){
  const im=imgs.room;c.drawImage(im,0,1133,1024,402,0,top,w,435)
 }
 function times(ms,n=2){return (ms/1000).toFixed(n)}
 // A reader gets a choice before seeing either outcome.
 bg('#ffe897','#ff981a');awning()
 label('老板要回头了！',528,164,57)
 pop('第5口，吃不吃？',553,330,144,white,-.05,984)
 sprite('cats',4,824,715,545,-.19,true,10)
 pop('?',943,492,139,yellow,.16)
 sprite('reactions',0,389,882,875,.052,true,13)
 sprite('food',6,381,998,354,.13,false,7)
 cheer(116,635,-1,.35);star(857,977,53,.05);star(970,914,26,-.1)
 option(291,1190,'A','现在松手',teal)
 option(785,1190,'B','再吃一口',red)
 footer(1,'先选好，再往左滑')
 push()
 // The working cat is genuinely back at the toast station.
 bg('#fff6d2','#ffca61');awning(teal)
 label('A  /  现在松手',536,163,52,teal)
 pop('秒变优秀员工',550,319,137,white,-.044,928)
 c.save();c.beginPath();c.roundRect(54,440,972,730,45);c.clip()
 c.drawImage(imgs.room,0,0,1024,810,47,440,986,781)
 sprite('cats',3,664,601,348)
 sprite('work',7,405,949,554,0,true)
 sprite('food',1,217,960,158,-.13,true)
 bubble('谁在偷吃？',332,570,47,1,-.06)
 bubble('我在摆吐司呀',758,864,45,-1,.06)
 star(234,862,35);star(122,993,25)
 c.restore()
 c.beginPath();c.roundRect(54,440,972,730,45);stroke(ink,10)
 label('4 口吐司  ·  '+safe.score+' 分  ·  躲过查岗',536,1190,54,teal,white,-.02)
 footer(2,'选 B 的，我替你试了两次')
 push()
 // Run two versions of the same choice.
 bg('#ffedb2','#ffbd5d');awning()
 label('B  /  再吃一口',540,164,52)
 pop('同样吃了5口',540,314,136,white,-.035,923)
 function panel(y,ok){
  const col=ok?teal:red
  c.save();c.beginPath();c.roundRect(55,y,970,397,41);c.clip()
  c.fillStyle=ok?'#acf1db':'#ff9e84';c.fillRect(50,y,980,400)
  group(ok?290:776,y+231,0,()=>{for(let j=0;j<32;j++){c.rotate(pi/16);path([[0,0],[975,-58],[975,58]]);fill('#ffffff33')}})
  if(ok){
    sprite('poses',0,287,y+298,562,-.066,false,7)
    star(114,y+124,40);star(435,y+93,35,.1,white)
  }else{
    sprite('reactions',3,835,y+261,447,.11,false,7)
    sprite('poses',8,577,y+265,421,-.06,false,6)
    pop('啪！',586,y+78,89,yellow,-.14,175)
  }
  c.restore()
  c.beginPath();c.roundRect(55,y,970,397,41);stroke(ink,9)
  let x=ok?764:296
  label(ok?'第 1 次':'第 2 次',x,y+83,43,col,white,0)
  txt(times(ok?early.at:late.at)+' 秒松手',x,y+192,60,ink,.045)
  pop(ok?'极限 +3 分':'当场被抓',x,y+300,76,white,-.047,410,col)
 }
 panel(444,true);panel(875,false)
 footer(3,'明明都松手了，怎么还会被抓？')
 push()
 // Compare the three events in chronological order.
 bg('#ffcf60','#ff9254');awning()
 pop('手松了',535,202,130,white,-.045)
 pop('嘴还没咽完！',550,375,141,yellow,-.04,950)
 box(87,540,920,714,28,'#78250950')
 box(74,521,920,714,28,white,ink,7)
 group(235,526,-.12,()=>box(-90,-24,180,48,4,'#fbca59e8'))
 sprite('poses',4,850,635,295,.095,false,8)
 txt('老板查岗回放',361,625,65,ink,.04)
 c.setLineDash([13,12]);path([[132,736],[933,736]]);stroke('#bb784a',4);c.setLineDash([])
 const rows=[
   [early.swallow,'第 1 次已咽完',teal],
   [late.look,'老板正脸查岗',ink],
   [late.swallow,'第 2 次预计咽完',red]
 ]
 path([[153,823],[153,1033]]);stroke('#cbaa81',6)
 for(let [i,[ms,str,col]] of rows.entries()){
   const y=822+i*106;disk(153,y,16,col,white,4)
   txt(times(ms,3)+' 秒',352,y,55,col,.036)
   txt(str,708,y,50,col,.042)
 }
 label('就差 '+times(late.swallow-late.look)+' 秒！',543,1196,75,red,white,-.05)
 footer(4,'再给你一次机会，换个吃法')
 push()
 // The new fork is deliberately left open. The sparkles are the clue.
 bg('#ffedab','#ffc24d');awning(teal)
 label('加试题  /  只吃一口',536,163,51,teal)
 pop('哪盘分更高？',544,322,149,white,-.034,953)
 sprite('cats',0,502,855,827,.025,false,12)
 pop('?',216,626,161,yellow,-.24)
 pop('?',889,563,119,yellow,.16)
 table(948)
 c.fillStyle=grad(1200,180,'#49150000','#481908bb');c.fillRect(0,1200,w,240)
 for(let x of [297,780]){
   c.beginPath();c.ellipse(x,1021,217,98,0,0,2*pi);fill('#5f24084a')
   c.beginPath();c.ellipse(x,1002,216,99,0,0,2*pi);fill('#f2d3b7')
   c.beginPath();c.ellipse(x,982,216,99,0,0,2*pi);fill('#fffdf3');stroke('#ffdf9d',8)
 }
 sprite('food',3,303,946,348,-.1);sprite('food',6,778,925,376,.02)
 for(let [x,y,r] of [[113,922,54],[192,809,26],[412,810,49],[482,964,32],[370,1064,31]])star(x,y,r,.16)
 label('左  ·  煎蛋',294,1164,54,teal,white,0)
 label('右  ·  吐司',788,1164,54,red,white,0)
 txt('《今天偷偷吃什么》',539,1289,56,white,.044)
 footer(5,'去早餐店试试，留意那道光',white)
 push()
 return output
}
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const art={}
 for(const n of ['cats','poses','room','reactions','work','food'])art[n]='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'../art-source',n+'.png')).toString('base64')
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage()
  const list=await page.evaluate(render,{art,safe,early,late})
  assert.equal(list.length,5)
  list.forEach((s,i)=>fs.writeFileSync(path.join(out,names[i]+'.jpg'),Buffer.from(s,'base64')))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
