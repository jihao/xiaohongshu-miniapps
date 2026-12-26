const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const fs=require('node:fs'),path=require('node:path')
const out=process.env.OUT,art=process.env.GAME+'/app/art/',coords=require('./stills/coords.json')
const W=1080,H=1920,FPS=30,T=28
const can=createCanvas(W,H), c=can.getContext('2d'),I={}
const ink='#092e30',dark='#091e28',cream='#fff7da',gold='#ffdb61',chili='#c64324',mint='#8aefc8'
const sans='Hiragino Sans GB',serif='Songti SC',num='Arial Black',mono='DIN Alternate'
const pi=Math.PI,sin=Math.sin,cos=Math.cos
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3,smooth=x=>clamp(x)**2*(3-2*clamp(x))
const pop=x=>1+2.45*(clamp(x)-1)**3+1.45*(clamp(x)-1)**2
const wrap=f=>{c.save();f();c.restore()}
function alpha(a,f){if(a>0)wrap(()=>{c.globalAlpha*=clamp(a);f()})}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function stamp(x,y,w,h,col,step=12){
 rect(x+step,y,w-2*step,h,col);rect(x,y+step,step,h-2*step,col);rect(x+w-step,y+step,step,h-2*step,col)
}
function tx(text,x,y,size,fill=cream,font=sans,align='center',sw=0,outline=null,max=1020){
 c.font=(font===num||font===serif?'900 ':'700 ')+size+'px "'+font+'"'
 c.textAlign=align;c.textBaseline='middle'; c.lineJoin='round'
 const width=c.measureText(text).width
 wrap(()=>{c.translate(x,y);c.scale(Math.min(max/width,1),1)
 if(outline){c.strokeStyle=outline;c.lineWidth=sw+14;c.strokeText(text,0,5);c.strokeText(text,0,0)}
 if(sw){c.lineWidth=sw;c.strokeStyle=fill;c.strokeText(text,0,0)}
 c.fillStyle=fill;c.fillText(text,0,0)})
}
function black(y,ey,op=.9,rgb='5,17,29'){
 const g=c.createLinearGradient(0,y,0,ey);g.addColorStop(0,'rgba('+rgb+',0)');g.addColorStop(1,'rgba('+rgb+','+op+')')
 rect(0,0,W,H,g)
}
function glow(x,y,r,a,col='255,196,76'){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');rect(x-r,y-r,r*2,r*2,g)
}
function pos(x,y,s,f,angle=0){wrap(()=>{c.translate(x,y);c.scale(s,s);c.rotate(angle);f()})}
function rise(time,start,x,y,f,duration=.3,from=70){
 const u=(time-start)/duration
 if(u<=0)return
 alpha(u*2,()=>pos(x,y+(1-ease(u))*from,.95+.05*pop(u),f))
}
function bg(img,z=1,ax=.5,ay=.5){
 let k=Math.max(W/img.width,H/img.height)*z
 c.drawImage(img,(W-img.width*k)*ax,(H-img.height*k)*ay,img.width*k,img.height*k)
}
function spr(name,x,y,w,r=0){const im=I[name],h=w*im.height/im.width
 pos(x,y,1,()=>{c.imageSmoothingEnabled=false;c.drawImage(im,-w/2,-h/2,w,h)},r)}
function sparkle(x,y,r,col=cream){
 const n=Math.max(1,r/5);rect(x-n,y-r,2*n,r*2,col);rect(x-r,y-n,2*r,n*2,col);rect(x-2*n,y-2*n,n*4,n*4,col)
}
function beams(t){
 for(const [x,y,off] of [[203,700,0],[860,395,.4],[755,886,.7],[784,221,.1],[128,380,.8],[838,650,.9],[181,1040,.2]]){
 let k=Math.max(0,sin(pi*(t*1.1+off)))**4
 alpha(k,()=>sparkle(x,y-10*k,7+23*k))
 }
}
function dust(t,night=false){
 for(let i=0;i<42;i++){
  const x=((i*311+37)%1080)+20*sin(i*77+t*.55),y=((i*151+500-t*(10+i%6*3)+4000)%2000)-50
  const a=(.45+.42*Math.sin(i*41.6+t*(1.4+i%3*.16)))**2
  if(night && y<1090&&x<500) continue
  alpha(a,()=>{if(i%3===0)glow(x,y,27,.7);rect(x,y,4+i%5,4+i%5,cream)})
 }
}
function tag(label,x,y,w,color=gold){
 stamp(x+3,y+7,w,74,ink,10);stamp(x,y,w,74,color,10)
 rect(x+19,y+30,13,13,chili);tx(label,x+44,y+37,38,ink,sans,'left',1,null,w-58)
}
function underline(x,y,w,p,color=gold){
 const n=Math.ceil(w*clamp(p)/7)
 for(let i=0;i<n;i++)rect(x+i*7,y+Math.floor(sin(2.8+i*7/w*3.3)*2)*4,7,9+Math.round(3*sin(i*7/w*3)),color)
}
function titleTop(label,time){
 const k=ease(time/.23)
 alpha(k,()=>{tx(label,526,259-(1-k)*35,68,cream,sans,'center',2,null,930)})
}
function cover(t,still=false) {
 const k=still?.045:.12*(1-ease(t/1.35))+.035*smooth((t-1.4)/1.6)
 bg(I.marketArt,1.026+k,.43,.32)
 black(855,1530,.93)
 beams(t)
 tag('榕江  ·  1998 年 7 月',76,still?314:218,435,cream)
 const y=still?1120:1140
 tx('我妈24岁那年',518,y,99,cream,sans,'center',4,dark,956)
 const b=still?1:clamp((t-.22)/.4)
 alpha(b*3,()=>pos(509,y+175+40*(1-ease(b)),.85+.15*pop(b),()=>{
  tx('我替她花了',-386,6,85,cream,sans,'left',3,dark)
  tx('18',161,-16,166,gold,num,'center',3,dark)
  tx('块',331,7,110,gold,sans,'center',5,dark)
 }))
 underline(557,y+280,358,still?1:ease((t-.55)/.52))
 if(still||t>.92)rise(still?2:t,.92,515,y+391,()=>{tx('我妈去拿货了   /   像素经营游戏',0,0,40,cream,sans,'center',1.2,null,810)},.33,28)
}
const cursor=['....XXX.........','...XWWWX........','...XWWWX........','...XWWWX........','...XWWWXXX......','...XWWWXWWXXX...','...XWWWXWWXWWXX.','.XXXWWWXWWXWWXWX','XWWXWWWWWWWWWWWX','XWWWWWWWWWWWWWWX','.XWWWWWWWWWWWWWX','..XWWWWWWWWWWWX.','...XWWWWWWWWWWX.','....XWWWWWWWWX..','....XXXXXXXXXX..','....XYYYYYYYYX..','....XXXXXXXXXX..']
function hand(x,y,scale=1){
 pos(x,y,scale,()=>{
  for(let pass=0;pass<2;pass++) for(let row=0;row<cursor.length;row++) for(let col=0;col<16;col++){
    const code=cursor[row][col]
    if(code!=='.')rect((col-5)*7,row*7+(pass?0:8),7.3,7.3,!pass?'#10242c77':code==='X'?dark:code==='Y'?gold:'#fffefa')
  }
 },-.18)
}
function tap(t,end,x,y,w,h,delay=.77){
 const u=t-end
 if(u< -delay)return
 const p=ease((u+delay)/.25)
 alpha(p,()=>{
  if(u<-.08){
    const e=5+4*sin(t*14)
    wrap(()=>{c.lineWidth=8;c.strokeStyle='#ef5935';c.strokeRect(x-e,y-e,w+2*e,h+2*e)
    c.lineWidth=3;c.strokeStyle=cream;c.strokeRect(x-e-6,y-e-6,w+2*e+12,h+2*e+12)})
  }
  const cx=x+w*(w>380?.73:.58),cy=y+h*.56
  const z=1-.24*Math.exp(-(((u+.095)*20)**2))
  const a=clamp((u+.2)/.22)
  if(a>0)for(let j=0;j<10;j++){
   const r=30+62*a,th=j*pi/5
   alpha(1-a,()=>rect(cx+r*cos(th),cy+r*sin(th),12,12,gold))
  }
  hand(cx+64*(1-p),cy+90*(1-p)+sin(t*8)*6,z)
 })
}
function mat(t){
 rect(0,0,W,H,'#083e3d')
 for(let i=-2;i<37;i++){
   rect(i*60+Math.floor(12*t)%60,0,2,H,'#24524b')
   rect(0,i*60+Math.floor(12*t)%60,W,2,'#24524b')
 }
 black(950,1920,.66,'2,28,33')
 for(let i=0;i<14;i++){let x=-42+i*88;const col=i%2===0?'#f8906e':'#ffeece';stamp(x,0,88,84,col,18);rect(x,0,88,62,col);rect(x,60,88,6,'#482e302b')}
}
function demo(t,id,caption,start,end,kind='shop',still=false){
 mat(t)
 const q=coords[id],m=q.modal,img=I[id],local=t-start,full=kind==='shop'
 const bw=full?834:kind==='go'?830:906
 const sy=full?(id==='bag'?215:0):m.y-2,srcW=full?390:m.width+4,srcH=full?591:m.height+4
 const sx=full?0:m.x-2
 const factor=bw/srcW, h=srcH*factor
 let x=(W-bw)/2-9,y=full?349:kind==='go'?340:445
 if(kind==='deal')y=475
 if(still)y=Math.max(y,410)
 titleTop(caption,still?2:local+.1)
 const k=still?1:ease(local/.19)
 y+=48*(1-k)
 if(kind==='deal'){
  const where=id==='purchase'?'第 1 天   /   纺织厂门口':'第 2 天   /   文化宫夜市'
  tx(where,529,369,43,gold,sans,'center',1)
 }
 stamp(x-9,y-9,bw+18,h+26,dark,24)
 stamp(x-6,y-6,bw+12,h+12,'#ffeac1',22)
 c.drawImage(img,sx*3,sy*3,srcW*3,srcH*3,x,y,bw,h)
 if(q.rect && id!=='profit'&&!still){
  const r=q.rect
  tap(t,end,x+(r.x-sx)*factor,y+(r.y-sy)*factor,r.width*factor,r.height*factor,id==='bag'?.49:.81)
 }
 if(kind==='deal'){
  const txt=id==='purchase'?'进货花了 147 元':'卖出收回 287 元'
  const yy=y+h+109
  rise(local,.05,519,yy,()=>{spr('skirt',-263,0,110,-.13);tx(txt,58,0,64,gold,sans,'center',2)})
 }
}
function coins(t){
 for(let i=0;i<17;i++){
  const p=t-i*.032
  if(p<0||p>1.25)continue
  const x=520+Math.sin(i*31.32)*p*780,y=1350-(1080+630*sin(i*96))*p+1280*p*p
  const sx=.15+.85*Math.abs(cos(p*10+i))
  pos(x,y,1,()=>{c.scale(sx,1);stamp(-29,-32,58,64,'#ba6b14',10);stamp(-28,-34,56,60,gold,10);stamp(-19,-26,38,44,'#ffad27',7);tx('¥',0,0,36,cream,mono,'center',1)},p*.5)
 }
}
function profit(t,still=false){
 const a=t-10.2
 demo(t,'profit','7 条花裙，全卖光了',10.2,12,'shop',still)
 black(745,1480,.90)
 coins(a)
 const z=still?1:pop(a/.38)
 pos(524,1260,Math.max(.01,z),()=>{
  stamp(-381,-155,762,310,ink,24);stamp(-373,-146,746,292,gold,22)
  tx('第 一 单 毛 利',0,-80,50,ink,sans,'center',1)
  tx('+ '+Math.round(140*ease(a/.55))+' 元',0,41,119,chili,sans,'center',6)
 },-.034)
 for(let j=0;j<5;j++)sparkle(j%2===0?137:910,1100+80*j,22+11*sin(t*9+j))
}
function outside(t,still=false){
 const a=t-12
 bg(I.window,1.008+.086*smooth(a/4),.38,.38)
 black(998,1510,.8);glow(924,440,201,.17+.04*sin(6*t));dust(t,true)
 tag('第 5 天   /   榕江夜校',71,still?326:215,446)
 rise(a,.08,82,1258,()=>tx('妈站在窗外',0,0,90,cream,serif,'left',2),.44,48)
 rise(a,.65,82,1397,()=>tx('听完了一整堂珠算课',0,0,82,gold,serif,'left',2,null,888),.47,44)
}
function choice(t,still=false){
 let a=t-15.6
 bg(I.window,1.095+.03*smooth(a/5),.38,.38);dust(t,true)
 const p=still?1:ease(a/.37)
 alpha(.78*p,()=>rect(0,0,W,H,dark))
 const m=coords.choice.modal,bw=865,h=bw*(m.height+4)/(m.width+4),x=93,y=(still?477:421)+(1-p)*1000
 rise(a,0,525,still?344:243,()=>tx('两天后，要交 130 元房租',0,0,64,cream,sans,'center',2))
 if(still) tx('夜班，还是夜校？',525,424,60,gold,sans,'center',2)
 else if(a<2.38) rise(a,.56,525,341,()=>tx('接夜班，多挣 45 元',0,0,64,gold,sans,'center',2),.25,24)
 else rise(a,2.38,525,341,()=>tx('报夜校，要花 18 元',0,0,64,gold,sans,'center',2),.22,20)
 stamp(x-6,y-6,bw+12,h+18,ink,17)
 c.drawImage(I.choice,(m.x-2)*3,(m.y-2)*3,(m.width+4)*3,(m.height+4)*3,x,y,bw,h)
 const r=coords.choice.rect,k=bw/(m.width+4),xx=x+(r.x-m.x+2)*k,yy=y+(r.y-m.y+2)*k
 if(!still){
   const cold=clamp((a-.8)/.3)
   const py=yy+(1-smooth((a-2.05)/.55))*(r.height+10)*k
   if(a<3.36)alpha(cold,()=>{c.lineWidth=8;c.strokeStyle=chili;c.strokeRect(xx-3,py-3,r.width*k+6,r.height*k+6)
   hand(xx+570,py+111+sin(a*7)*7)})
   tap(t,20,xx,yy,r.width*k,r.height*k,1.04)
 }
}
function study(t,still=false){
 const a=t-20
 bg(I.study,1.085-.082*ease(a/5),.52,.37)
 glow(160,129,270,.15+.025*sin(t*5));dust(t)
 black(1070,1510,.74)
 const yy=still?1262:1287
 rise(a,.02,80,yy-117,()=>{stamp(0,-36,264,72,gold,9);tx('妈在账本里写',132,0,35,ink,sans,'center',1)})
 rise(a,.23,78,yy,()=>tx('“第一次，作业本上',0,0,79,cream,serif,'left',1.5,null,900),.48,40)
 rise(a,.86,78,yy+132,()=>tx('写的是我自己的名字。”',0,0,78,gold,serif,'left',1.5,null,902),.48,40)
 underline(354,yy+198,475,ease((a-1.56)/.87))
}
function outro(t,still=false) {
 let a=t-24.5
 bg(I.marketArt,1.12-.095*ease(a/4),.48,.34);beams(t)
 black(768,1520,.93)
 rise(a,.025,519,1070,()=>{tx('换成你，会怎么选？',0,0,84,cream,sans,'center',3,dark,932)})
 rise(a,.28,521,1288,()=>{
  stamp(-428,-103,856,219,ink,22);stamp(-415,-92,830,188,gold,16)
  spr('brandBag',-303,0,139);spr('title',65,0,594)
 },.35,48)
 rise(a,.58,515,1492,()=>{tx('点开小工具，陪她过完这 30 天',0,0,50,cream,sans,'center',2,null,907)})
}
function render(t,still=false){
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low'
 rect(0,0,W,H,dark)
 if(!still && t>=2.8 && t<3.2){
  cover(t)
  const u=smooth((t-2.8)/.4)
  wrap(()=>{c.beginPath()
  for(let j=0;j<32;j++)c.rect(0,j*60,Math.max(0,(u*1.4-.2)*W+Math.floor(j/2)*15-110),61)
  c.clip();demo(t,'shop','500 块，陪妈去摆摊',2.9,4.5,'shop')
  })
  for(let j=0;j<32;j++){const x=(u*1.4-.2)*W+Math.floor(j/2)*15-110
  rect(x-64,j*60,80,60,ink);rect(x-24,j*60,46,60,gold);rect(x+22,j*60,15,60,chili)}
 }
 else if(t<3)cover(t,still)
 else if(t<4.5)demo(t,'shop','500 块，陪妈去摆摊',3,4.5,'shop',still)
 else if(t<6)demo(t,'purchase','花裙 21 块，我拿了 7 条',4.5,6,'deal',still)
 else if(t<6.6)demo(t,'bag','收摊，换站！',6,6.6,'shop',still)
 else if(t<8)demo(t,'go','下一站，文化宫夜市',6.6,8,'go',still)
 else if(t<9)demo(t,'market','赶集日，花裙涨价了',8,9,'shop',still)
 else if(t<10.2)demo(t,'sale','一条卖 41 块，清仓！',9,10.2,'deal',still)
 else if(t<12)profit(t,still)
 else if(t<15.6)outside(t,still)
 else if(t<20)choice(t,still)
 else if(t<24.5)study(t,still)
 else outro(t,still)
 if(!still){

  if(t>=11.7&&t<12.31)alpha((1-Math.abs(t-12)/.31)**2,()=>rect(0,0,W,H,'#111829'))
  for(const time of [20,24.5])if(t>time-.13&&t<time+.44)alpha(t<time?smooth((t-time+.13)/.13):1-ease((t-time)/.44),()=>rect(0,0,W,H,'#fff4d6'))
 }
}
async function main(){
 for (const id of Object.keys(coords))I[id]=await loadImage('stills/'+id+'.png')
 for (const id of ['window','study','market'])I[id==='market'?'marketArt':id]=await loadImage(out+'/source/'+id+'.png')
 for (const id of ['title','bag','skirt'])I[id==='bag'?'brandBag':id]=await loadImage(art+id+'.png')
 if(process.argv[2]==='movie')return movie()
 const times=[1.55,4.25,5.6,6.47,7.8,8.76,9.95,11.15,14,17,19.65,22.7,26.75]
 const sheet=createCanvas(5*265,3*471),g=sheet.getContext('2d')
 times.forEach((t,i)=>{render(t);g.drawImage(can,i%5*265,Math.floor(i/5)*471,265,471)})
 fs.writeFileSync('samples.jpg',sheet.toBuffer('image/jpeg',92))
 if(process.argv[2]==='posters')posters()
}
async function movie(){
 const f=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','pipe:0','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','veryfast','-crf','16','-threads','5','-movflags','+faststart','silent.mp4'],{stdio:['pipe','ignore','inherit']})
 for(let i=0;i<T*FPS;i++){
  render(i/FPS)
  if(!f.stdin.write(Buffer.from(can.data())))await once(f.stdin,'drain')
  if(i%120===0)console.log(i)
 }
 f.stdin.end();const [code]=await once(f,'exit');if(code)throw Error('encoder failed')
}
main().catch(e=>{console.error(e);process.exitCode=1})
function posters(){
 const card=createCanvas(1080,1440),g=card.getContext('2d')
 const save=(name)=>{
  g.drawImage(can,0,240,1080,1440,0,0,1080,1440)
  fs.writeFileSync(out+'/carousel/'+name+'.jpg',card.toBuffer('image/jpeg',96))
 }
 cover(1.5,true)
 fs.writeFileSync(out+'/视频封面-9x16.jpg',can.toBuffer('image/jpeg',95))
 save('01-那年七月')
 for(const day of [1,2]){
  const first=day===1
  mat(1.3)
  for(let i=0;i<14;i++){let xx=-42+i*88;const col=i%2===0?'#f8906e':'#ffeece';stamp(xx,240,88,55,col,16);rect(xx,240,88,32,col)}
  tag(first?'7 月 1 日   /   纺织厂门口':'7 月 2 日   /   文化宫夜市',76,350,505)
  tx(first?'500 块，陪妈去摆摊':'隔了一夜，花裙涨价了',68,526,84,cream,sans,'left',3,null,946)
  const sc=first?'shop':'market'
  const src=I[sc],k=934/374
  c.drawImage(src,8*3,59*3,374*3,220*3,73,627,934,220*k)
  const top=1171
  stamp(73,top,934,428,ink,20)
  stamp(73,top,934,415,cream,20)
  spr('skirt',201,top+124,174,-.09)
  tx(first?'红花裙  ·  进货':'红花裙  ·  卖出',334,top+87,55,ink,sans,'left',1)
  tx(first?'每条 21 元 × 7 条':'每条 41 元 × 7 条',334,top+170,47,ink,sans,'left',1)
  for(let i=115;i<951;i+=28)rect(i,top+240,17,4,'#819d89')
  tx(first?'一共花了':'第一单毛利',128,top+322,55,ink,sans,'left',1.7)
  tx(first?'147 元':'+ 140 元',951,top+314,91,chili,sans,'right',3)
  save(first?'02-拿货':'03-卖光')
 }
 outside(14.9,true)
 save('04-夜校窗外')
 choice(18.2,true)
 save('05-你会怎么选')
 study(23.75,true)
 tx('《我妈去拿货了》   你会怎么选？',527,1575,43,cream,sans,'center',1)
 save('06-作业本')
}
