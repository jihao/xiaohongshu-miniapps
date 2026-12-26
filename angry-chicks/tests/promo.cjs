// Render the in-game guide and social carousel outside the upload package.
// The first slide is a separate key visual in docs/promo/01-cover.jpg.
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const out=path.resolve(__dirname,'../docs/promo');
const names=['01-cover','02-combo','03-team','04-worlds','05-boss'];
async function capture(page) {
  const start=new Date('2026-12-24T08:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  const tick=ms=>page.clock.runFor(ms);
  const click=sel=>page.locator(sel).click({force:true});
  const shot=async()=>'data:image/png;base64,'+(await page.screenshot()).toString('base64');
  await tick(250);
  await click('nav button:nth-child(2)');
  await page.mouse.move(195,653);await page.mouse.down();await page.mouse.move(195,757);
  await tick(80);await page.mouse.up();await tick(456);
  await page.mouse.click(195,434);await tick(240);
  const split=await shot();
  await tick(1700);
  assert.equal(await page.locator('#count').innerText(),'4/4');
  assert.match(await page.locator('#summary').innerText(),/用了 1 只鸡/);
  await click('#actions button:nth-child(3)');await click('[data-level="20"]');
  await tick(180);
  assert.equal(await page.locator('#health').innerText(),'6 / 6');
  return [split,await shot()];
}
async function layout(screens) {
  const load=async url=>{const img=new Image();img.src=url;await img.decode();return img;};
  const [split,boss,farm,bay,maple,aurora]=await Promise.all([...screens,...['farm','bay','maple','aurora'].map(i=>i+'.webp')].map(load));
  const art=document.querySelector('#art'),king=document.querySelector('#king'),props=document.querySelector('#props');
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1440;canvas.style.position='relative';
  document.body.replaceChildren(canvas);
  const c=canvas.getContext('2d'),paint=painter(art,canvas,null,props,king);
  c.lineJoin='round';c.lineCap='round';c.textBaseline='middle';c.imageSmoothingQuality='high';
  const ink='#411808',ivory='#fff9e2',gold='#ffe340';
  const place=(x,y,a,fn)=>{c.save();c.translate(x,y);c.rotate(a);fn();c.restore();};
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  function fill(color,x=0,y=0,w=1080,h=1440){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function poly(points,color){
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill();
  }
  function box(x,y,w,h,r,col){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();
  }
  function letter(str,x,y,size,col=ivory,outline=ink,w=.16,align='center'){
    c.font='1000 '+size+'px "PingFang SC",sans-serif';c.textAlign=align;
    if(w){c.strokeStyle=outline;c.lineWidth=size*w;c.strokeText(str,x,y);}
    c.fillStyle=col;c.fillText(str,x,y);
    c.lineWidth=size*.018;c.strokeStyle=col;c.strokeText(str,x,y);
  }
  function headline(str,x,y,size,accent){
    place(x,y,-.042,()=>{
      const n=str.length;
      for(const [i,ch] of [...str].entries()){
        const p=i-(n-1)/2;
        const color=accent.includes(ch)?grad(-size*.36,size,'#fffba1','#ffe21a','#ff961b'):grad(-size*.36,size,'#fff','#fffbea','#ffddb2');
        place(p*size*1.01,p*p*2,.025*p,()=>{
          letter(ch,0,10,size,ink,ivory,.36);
          letter(ch,0,14,size,ink,'#852708',.23);
          letter(ch,0,0,size,color,ink,.2);
        });
      }
    });
  }
  function sparkle(x,y,r,color=ivory){
    let pts=[];for(let j=0;j<8;j++){const t=j*Math.PI/4,d=j%2?r*.26:r;pts.push([x+d*.78*Math.cos(t),y+d*Math.sin(t)]);}
    poly(pts,color);
  }
  function stars(list){list.forEach(([x,y,r])=>sparkle(x,y,r));}
  function badge(n){
    place(0,0,-.034,()=>{
      poly([[0,42],[392,42],[358,86],[395,131],[0,131]],ink);
      poly([[0,46],[379,46],[346,85],[376,120],[0,120]],'#ef3b24');
      letter('天高任鸡飞',185,83,52,'white','#901e0b',.085);
    });
    letter('0'+n+' / 05',936,77,45,ivory,ink,.15);
  }
  function chick(kind,x,y,sz,a=0){
    const img=document.createElement('canvas');img.width=img.height=sz;
    paint.icon(img,kind);
    place(x,y,a,()=>{c.shadowColor='#66170052';c.shadowBlur=10;c.shadowOffsetY=13;c.drawImage(img,-sz/2,-sz/2);});
  }
  function rays(x,y,col){
    place(x,y,0,()=>{for(let i=0;i<30;i++){
      c.rotate(Math.PI/15);poly([[0,0],[2000,-95],[2000,95]],col);
    }});
  }
  function screen(img,x,y,w,a){
    const h=w*img.height/img.width;
    place(x,y,a,()=>{
      c.shadowColor='#32170c65';c.shadowBlur=25;c.shadowOffsetY=20;
      box(-w/2-19,-h/2-19,w+38,h+38,67,ink);
      c.shadowColor='transparent';box(-w/2-13,-h/2-13,w+26,h+26,61,ivory);
      c.beginPath();c.roundRect(-w/2,-h/2,w,h,50);c.clip();
      c.drawImage(img,-w/2,-h/2,w,h);
    });
  }
  function step(n,y,a,b){
    place(98,y,0,()=>{
      box(-42,-42,84,87,42,ink);box(-36,-36,72,70,35,gold);
      letter(String(n),0,1,50,ink,ink,0);
      letter(a,63,-2,60,'white',ink,.16,'left');
      letter(b,62,72,42,ivory,ink,.17,'left');
    });
  }
  function combo(){
    c.drawImage(farm,0,0,1080,1440);
    rays(195,1040,'#ffffff14');badge(2);
    headline('一发拿下四连击',540,221,125,'四连击');
    screen(split,777,865,467,.052);
    step(1,442,'先选白鸡','戴蓝色护目镜的');
    step(2,647,'向下拉满','对准星星，松手！');
    step(3,852,'轻点屏幕','飞到半路就分身');
    chick(1,253,1178,410,-.21);
    stars([[80,1010,29],[469,1092,46],[445,1205,16],[72,1350,21],[993,290,25]]);
  }
  function team(){
    fill(grad(0,1440,'#0180ef','#23cafa','#bcf8ff'));rays(467,519,'#ffffff18');
    badge(3);headline('你会先派谁？',553,210,141,'谁');
    const roster=[
      ['黄鸡','冲刺','飞起来再点狐狸','拐个弯，直冲目标！',['#fff7ae','#ffbf22']],
      ['白鸡','分身','空中一点，一变三','越早点，飞得越散',['#bcfaff','#41ceff']],
      ['黑鸡','爆破','飞进狐狸堆再点','一炸就是一片！',['#ffd6a8','#ff805a']]
    ];
    roster.forEach(([name,action,l1,l2,colors],i)=>{
      const y=527+352*i,x=i===1?754:266;
      place(540,y,-.056,()=>{
        fill(ink,-650,-183,1300,372);
        fill(ivory,-650,-177,1300,360);
        fill(grad(-166,340,...colors),-650,-168,1300,344);
        c.beginPath();c.rect(-650,-168,1300,344);c.clip();
        rays(x-540,0,'#ffffff39');
        for(let j=0;j<11;j++)for(let k=0;k<=7;k++){
          c.beginPath();c.arc((i===1?1:-1)*(542-j*19),-151+k*42,6-j*.48,0,Math.PI*2);c.fillStyle='#62282221';c.fill();
        }
      });
      const tx=i===1?319:731;
      place(tx,y+(i===1?8:-13),-.04,()=>{
        letter(name+' · '+action,0,-77,79,'#fffdf3',ink,.155);
        letter(l1,0,26,52,ink,ink,0);
        letter(l2,0,91,48,ink,ink,0);
      });
      chick(i,x,y+(i===1?-16:4),i===1?407:366,i===1?.15:-.14);
    });
    stars([[76,504,34],[395,365,37],[587,900,22],[941,817,44],[68,1148,41],[443,1250,24]]);
  }
  function worlds(){
    fill(grad(0,340,'#0087ee','#31d5fb'));rays(540,250,'#ffffff22');
    const rows=[[farm,'晴风牧场','01–05'],[bay,'灯塔海湾','06–10'],[maple,'晚霞枫谷','11–15'],[aurora,'极光雪堡','16–20']];
    rows.forEach(([img,name,lv],i)=>{
      const y=323+i*278;
      place(540,y,-.047,()=>{
        fill(ink,-620,-13,1240,340);fill(ivory,-620,-7,1240,339);
        c.beginPath();c.rect(-620,0,1240,341);c.clip();
        const width=1136,h=width*img.height/img.width;
        c.drawImage(img,-width/2,144-h*(i===2?.758:.734),width,h);
      });
      const x=i===2?812:248;
      place(x,y+137+(i===2?-14:12),-.05,()=>{
        box(-126,-99,252,69,28,ink);box(-120,-95,240,58,26,gold);
        letter(lv+' 关',0,-63,40,ink,ink,0);
        letter(name,0,32,87,'white',ink,.155);
      });
    });
    badge(4);headline('每五关换片天',540,194,136,'五关');
    chick(0,727,434,215,.18);chick(1,611,749,202,-.18);chick(2,362,997,200,.13);
    place(675,1277,-.08,()=>c.drawImage(king,69,6,502,446,-155,-138,310,276));
    stars([[899,400,36],[566,460,23],[493,686,26],[759,751,29],[497,1003,33],[234,918,27],[887,1256,40],[518,1188,23]]);
  }
  function finale(){
    c.drawImage(aurora,0,0,1080,1440);badge(5);
    headline('两发能赢吗？',565,211,145,'两发');
    screen(boss,309,862,466,-.055);
    place(814,533,.08,()=>{c.shadowColor='#70f2ff99';c.shadowBlur=28;c.drawImage(king,69,6,502,446,-233,-207,466,414);});
    stars([[600,392,29],[1010,366,23],[976,735,32],[616,772,23],[778,647,17]]);
    place(805,801,-.055,()=>{
      letter('第 20 关',0,0,59,gold,ink,.165);
      letter('狐狸王',0,105,109,'white',ink,.14);
    });
    letter('盯紧红宝石',807,1039,66,gold,ink,.15);
    letter('半血后它会加速！',807,1121,48,ivory,ink,.165);
    place(805,1276,-.03,()=>{
      box(-220,-78,440,159,36,ink);box(-213,-71,426,139,30,'#fff4d0');
      letter('点左上角关卡号',0,-30,45,ink,ink,0);
      letter('直接挑战狐狸王',0,24,45,'#b92b16','#b92b16',0);
    });
  }
  window.guide=[combo,team,worlds,finale];
}
(async()=>{
  const b=await chromium.launch();
  try{
    const game=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
    const shots=await capture(game);
    const page=await b.newPage({viewport:{width:1080,height:1440}});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    await page.evaluate(layout,shots);
    for(let i=0;i<4;i++){
      await page.evaluate(i=>window.guide[i](),i);
      await page.locator('canvas').screenshot({path:path.join(out,names[i+1]+'.jpg'),quality:96});
    }
    await page.setViewportSize({width:1368,height:1210});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    await page.setContent('<style>body{margin:32px;display:flex;flex-wrap:wrap;gap:16px;background:#fff5dc}img{width:424px;height:565px}div{width:424px;height:565px;color:#4d1d10;display:grid;place-content:center;text-align:center;font:900 54px PingFang SC}small{font:600 28px PingFang SC}</style>'+names.map(n=>'<img src="../docs/promo/'+n+'.jpg">').join('')+'<div>天高任鸡飞<small>小红书图文 · 5 张</small></div>');
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    await page.screenshot({path:path.join(out,'overview.jpg'),quality:95});
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
