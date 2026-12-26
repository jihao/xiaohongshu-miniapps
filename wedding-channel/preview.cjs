const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const out=process.env.WEDDING_SHOTS||require('node:fs').mkdtempSync(require('node:os').tmpdir()+'/wedding-');
 console.log('Screenshots',out);
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  let page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{
   const saved={};window.mockStore=saved;
   window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
    getWindowInfo:async()=>({windowWidth:innerWidth,windowHeight:innerHeight,safeArea:{top:0,bottom:innerHeight},menuButtons:{}}),
    setStorage:async({key,data})=>{saved[key]=data;return {errMsg:'setStorage:ok'}},
    getStorage:async({key})=>({data:saved[key]})
   }};
  });
  const url=pathToFileURL(path.resolve(process.env.WEDDING_WEB||'web','index.html')).href;
  page.on('console',msg=>{if(['warning','error'].includes(msg.type()))errors.push(msg.text())});
  await page.goto(url);
  assert.equal(page.url(),url);
  assert.match(await page.title(),/婚礼请关麦/);
  assert.match(await page.locator('#surface').innerText(),/开始故事/);
  assert.equal(await page.locator('vite-error-overlay,nextjs-portal').count(),0);
  const click=async a=>{
   const el=page.locator('[data-act="'+a+'"]:visible').last();
   await el.click({timeout:3500});
   if(a==='skip')while(await page.locator('.has-game').count())await el.click({timeout:3500});
  };
  const shot=async name=>{
   await page.waitForTimeout(330);
   await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  };
  await shot('home');await click('cast');await shot('cast');await click('profile:3');
  await click('mood:1');
  assert.match(await page.locator('.profile img').getAttribute('src'),/3-warm/);
  await click('mood:2');
  await shot('profile-mood');
  await click('cast');await click('close');
  await click('start');await shot('scene');
  for(let i=0;i<4;i++)await click('next');
  await shot('chen');await click('skip');await shot('choice');
  async function select(path){
   for(const d of path){
    const skip=page.locator('[data-act=skip]');
    if(await skip.count())await click('skip');
    if(await page.locator('[data-act="invite:0"]').count())await click('invite:'+(Number(d)-1));
    await click('pick:'+(Number(d)-1));
   }
  }
  await select("4");await click('skip');await shot('camera');
  await select('441422339');await click('skip');await shot('rain');
  await select('821');await click('skip');
  assert.match(await page.locator('.options').innerText(),/昨晚查过这条线/);
  await shot('bell');
  await select('3');await click('skip');
  await click('journal');await shot('journal');
  assert.match(await page.locator('.paper').innerText(),/1 \/ 2/);
  await page.locator('.record').first().click();
  assert.match(await page.locator('.prompt').innerText(),/散场铃/);
  await click('resume');await click('journal');
  await page.locator('.record').first().click();
  await select('111');await click('skip');await shot('invite');
  for(const [width,height] of [[320,568],[390,844],[430,932]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>{
    window.xhs.miniTool.getWindowInfo=async()=>({windowWidth:innerWidth,windowHeight:innerHeight,
      safeArea:{top:29,right:innerWidth,bottom:innerHeight-25,left:0},menuButtons:{capsule:{bottom:76,width:80,height:32}}});
    window.dispatchEvent(new Event('resize'));
   });
   await page.waitForTimeout(80);
   const metrics=await page.evaluate(()=>{
     const guest=document.querySelector('[data-act="invite:8"]').getBoundingClientRect();
     return [guest.bottom,innerHeight-25,document.querySelector('.topbar').getBoundingClientRect().top];
   });
   console.log('guest bottom/safe bottom/top bar',width,metrics);
   assert(metrics[0]<=metrics[1]&&metrics[2]>=76);
  }
  await page.setViewportSize({width:390,height:844});
  await select('8');await click('skip');
  assert.match(await page.locator('#scene').getAttribute('src'),/7-booth/);
  await shot('booth');
  await select('13');await click('skip');await shot('ending');
  await click('flip');await shot('print');
  assert.match(await page.locator('.writing').innerText(),/口袋/);
  await click('close');await click('enlarge');await shot('winter');await click('shrink');
  await click('album');await click('dates');
  assert.equal(await page.locator('.sealed').count(),7);
  await click('memory:E17');await click('shrink');await click('album');
  await click('ending:E08');await click('memory:E17');await click('shrink');
  await click('album');await click('close');
  assert.match(await page.locator('.end').textContent(),/夜班结束以前/);
  await click('rewind');await select('2');await click('skip');
  assert.match(await page.locator('.end').textContent(),/今天我最好看/);
  await click('menu');await click('home');
  for(const [width,height] of [[320,568],[375,667],[430,932]]){
   await page.setViewportSize({width,height});
   await shot('test-'+width);
  }
  const saved=await page.evaluate(()=>window.mockStore);
  assert.equal(Object.keys(JSON.parse(saved['wedding.channel.1']).found).length,2);
  const restored=await browser.newPage({viewport:{width:375,height:667}});
  await restored.addInitScript(state=>{
   window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
    getStorageInfo:async()=>({keys:Object.keys(state)}),getStorage:async({key})=>({data:state[key]}),
    setStorage:async()=>({errMsg:'setStorage:ok'})
   }};
  },saved);
  await restored.goto(page.url());
  await restored.locator('[data-act=start]').click();
  assert.match(await restored.locator('.end').textContent(),/今天我最好看/);
  const plain=await browser.newPage({viewport:{width:320,height:568}});
  await plain.goto(page.url());
  await plain.locator('[data-act=start]').click();
  await plain.locator('[data-act=skip]').click();
  assert.equal(await plain.locator('.pick').count(),4);
  // Simulate an existing 0.4 collection, before date pictures were available.
  const old=await browser.newPage({viewport:{width:390,height:844}});
  await old.addInitScript(()=>{
   const found={E01:0,E03:1,E05:2,E07:3,E09:4,E11:5,E13:6,E15:7,E17:7};
   window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
    getStorage:async()=>({data:JSON.stringify({answers:[],started:false,index:0,found})}),
    setStorage:async()=>({errMsg:'setStorage:ok'})
   }};
  });
  await old.goto(page.url());
  await old.locator('[data-act=album]').click();
  await old.locator('[data-act=dates]').click();
  assert.equal(await old.locator('.sealed').count(),0);
  assert.equal(await old.locator('.album img').count(),9);
  await old.locator('.album img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  await old.screenshot({path:path.join(out,'date-album.png')});
  for(const [hero,choices] of [[2,'13321113493114311'],[6,'12123123497114711']]){
   await page.reload();
   await click('start');
   await select(choices);
   await click('skip');
   assert.match(await page.locator('#scene').getAttribute('src'),new RegExp(hero+'-date'));
   await shot('date-'+hero);
   await click('flip');await shot('print-'+hero);await click('close');
   await click('enlarge');
   await page.locator('#zoom img').evaluate(img=>img.decode());
   await click('shrink');
  }
  await click('journal');
  await page.locator('.record').filter({hasText:'倒计时'}).click();
  await select('21');await click('skip');await click('album');
  await click('prints');
  assert.equal(await page.locator('.writing').count(),2);
  await click('album');await click('close');
  await click('journal');await page.locator('.record').filter({hasText:'十点半'}).click();
  await click('journal');
  assert.match(await page.locator('.paper').innerText(),/0 \/ 2/);
  assert.doesNotMatch(await page.locator('.scroll').innerText(),/放映室钥匙|南汐初雪|倒计时/);
  await click('close');await select('3');await click('skip');
  await click('journal');assert.match(await page.locator('.paper').innerText(),/南汐初雪/);
  await click('close');
  // 0.5 Lu Yao at the original end-card index, before the pier choice existed.
  const legacy=await browser.newPage({viewport:{width:320,height:568}});
  await legacy.addInitScript(()=>{
    const value={answers:Array.from('4123124714711',d=>Number(d)-1),index:96,started:true,found:{E13:6}};
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:JSON.stringify(value)}),setStorage:async()=>({errMsg:'setStorage:ok'})
    }};
  });
  await legacy.goto(url);
  const tap=action=>legacy.locator('[data-act="'+action+'"]:visible').last().click({timeout:2500});
  await tap('start');
  assert.match(await legacy.locator('.end').innerText(),/两张普通票/);
  await tap('menu');await tap('reset');await tap('fresh');
  await tap('skip');await tap('pick:0');await tap('skip');
  assert.match(await legacy.locator('.prompt').innerText(),/连拍/);
  assert.match(await legacy.locator('#scene').getAttribute('src'),/^(art\/)?4\.jpg$/);
  await legacy.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  await legacy.waitForTimeout(330);
  await legacy.screenshot({path:path.join(out,'small-camera.png')});
  const desktop=await browser.newPage({viewport:{width:1280,height:900}});
  await desktop.goto(url);await desktop.locator('[data-act=start]').click();
  await desktop.locator('[data-act=skip]').click();
  assert.equal(await desktop.locator('.pick').count(),4);
  await desktop.screenshot({path:path.join(out,'desktop.png')});
  // A private thread, two simultaneous invitations, and a different response on replay.
  await page.reload();
  await page.setViewportSize({width:390,height:844});
  await click('start');
  await select('3232311');await click('skip');await shot('dance');
  assert.match(await page.locator('.options').innerText(),/贺闻/);
  await select('23');await click('skip');await shot('contacts');
  await select('7');await page.locator('summary').click();await shot('chat');
  assert.match(await page.locator('.thread').innerText(),/尾奏/);
  await select('1');await shot('reply');await select('1');await shot('secret');await select('2');await shot('complete');
  await click('next');await select('31');await click('skip');
  assert.match(await page.locator('.options').innerText(),/贺闻/);
  assert.match(await page.locator('.options').innerText(),/陆遥/);
  await shot('offers');await click('journal');await click('map');await shot('map-pursuit');
  await click('visit:pursuit:1');await click('depart');
  assert.match(await page.locator('.copy').innerText(),/台下的灯一排排暗下去/);
  await click('menu');await click('map');await click('day:2');await click('visit:chat:6');await click('depart');
  await page.setViewportSize({width:320,height:568});
  await select('2');await shot('chat-small');await select('2');await click('next');
  await select('31');await click('skip');
  assert.doesNotMatch(await page.locator('.options').innerText(),/陆遥/);
  // Plan from a clean game. Editing and cancelling previews must not commit an answer.
  await page.reload();
  await page.setViewportSize({width:390,height:844});
  await click('map');await shot('map-friday');
  assert.equal(await page.locator('.day-tabs button').count(),5);
  await click('day:1');await shot('map-dance');
  await click('day:2');await shot('map-chat');
  await click('day:3');await shot('map-saturday');
  await click('day:4');await shot('map-after');
  await click('visit:invite:6');await shot('map-plan');
  await click('editPlan:0');await click('planChoice:0:1');
  assert.match(await page.locator('.prior').innerText(),/以前你可没少躲/);
  await click('mapBack');await click('close');
  assert.equal(await page.evaluate(()=>Object.keys(window.mockStore).length),0);
  await click('map');await click('day:2');await click('visit:night:2');await click('depart');
  const broth=await page.locator('.copy').innerText();
  assert.match(broth,/最舍不得卖的/);
  await click('menu');await click('map');
  assert.equal(await page.locator('.here.taken,.here .taken').count(),1);
  await shot('map-night');await click('day:3');await click('visit:bell:0');await click('depart');
  assert.match(await page.locator('.copy').innerText(),/陈放拆下/);
  await click('skip');assert.match(await page.locator('.prompt').innerText(),/他们都看向我/);
  await select('3');await click('skip');assert.match(await page.locator('.prompt').innerText(),/红线/);
  await click('menu');await click('map');
  await click('visit:film:0');await click('depart');
  assert.match(await page.locator('.copy').innerText(),/能把手给我/);
  await click('menu');await click('map');await click('restore');
  assert.match(await page.locator('.prompt').innerText(),/红线/);
  await click('journal');await click('map');await click('day:2');
  await click('visit:night:2');await click('depart');
  assert.equal(await page.locator('.copy').innerText(),broth);
  const savedMap=await page.evaluate(()=>JSON.parse(window.mockStore['wedding.channel.1']));
  assert.equal(Object.keys(savedMap.found).length,0);
  assert(savedMap.previous);
  await page.close();
  page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',msg=>{if(['warning','error'].includes(msg.type()))errors.push(msg.text())});
  await page.addInitScript(snapshot=>{
   const cache=JSON.stringify(snapshot);
   window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
    getStorage:async()=>({data:cache}),setStorage:async()=>({errMsg:'setStorage:ok'})
   }};
  },savedMap);
  await page.goto(url);await click('start');await click('menu');await click('map');await click('restore');
  assert.match(await page.locator('.prompt').innerText(),/红线/);
  await click('menu');await click('map');await click('day:4');await click('visit:invite:6');
  await click('depart');assert.match(await page.locator('.topbar').innerText(),/陆遥/);
  await click('menu');await click('map');await click('day:3');
  for(const [width,height] of [[320,568],[375,667],[430,932]]){
    await page.setViewportSize({width,height});
    await shot('map-'+width);
    assert(await page.locator('.map-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert(await page.locator('.twig').evaluateAll(nodes=>nodes.every(el=>el.clientHeight>=42)));
  }
  await click('visit:rain:7');await click('depart');
  assert.match(await page.locator('.copy').innerText(),/泳镜/);
  assert.deepEqual(errors,[]);
  console.log('Preview OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e); process.exitCode=1});
