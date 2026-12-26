// Run with Playwright installed on the development machine. No browser code ships in the ZIP.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(3500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text());});
  const click=s=>page.locator(s).first().click();
  const snap=async name=>{if(process.env.SNAP) await page.screenshot({path:path.join(process.env.SNAP,name+'.png')});};
  const content=s=>page.locator(s).textContent();
  const load=async()=>{await page.goto(url);await page.waitForSelector('.tile');assert.equal(page.url(),url);assert.equal(await page.title(),'2027 目标 Bingo');};
  await load();
  assert.match(await content('#status'),/仅本次/);
  await click('#poster');
  await page.waitForSelector('#picture:not([hidden])');
  assert.equal(await page.locator('#picture').evaluate(im=>im.naturalWidth),1080);
  await click('#close');
  for(const [width,height] of [[320,568],[390,480],[1280,900],[390,844]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(120);
    assert.equal(await page.locator('.tile').count(),9);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await snap('board'+width+'x'+height);
  }
  const store={raw:'',reads:0,writes:0};
  await page.exposeFunction('readGoals',()=>{store.reads++;return store.raw;});
  await page.exposeFunction('writeGoals',data=>{store.writes++;store.raw=data;});
  await page.addInitScript(()=>{
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560001}},miniTool:{
      getStorage:async()=>({data:await window.readGoals()}),
      setStorage:async({data})=>window.writeGoals(data),
      saveMediaToPhotosAlbum:async({items})=>({results:[{errCode:items[0].filePath.startsWith('data:image/jpeg')?0:1}]})
    }};
  });
  await page.clock.setFixedTime(new Date(2027,0,15,13));
  await load();
  await click('#edit');await click('.tile');await snap('icons');
  assert.equal(await page.locator('#icons button').count(),20);
  await click('#icons button:last-child');
  await page.fill('#name','学会自己做一顿好吃的晚饭');
  await click('#apply');await click('#poster');
  await click('.tile');await click('.ticks button:nth-child(2)');
  await page.fill('#note','学会了做蛋炒饭');await snap('progress');await click('#record');
  assert.equal(await content('.tile em'),'25%');
  await click('.tile');await click('#rename');await click('#icons button:nth-child(9)');await click('#apply');
  await click('#close');
  assert.equal(await content('.tile em'),'25%');
  for(const i of [1,2,3]) {await click('.tile:nth-child('+i+')');await click('#finish');}
  assert.equal(await content('#wins'),'1 / 8');
  await page.waitForTimeout(2500);await snap('bingo');
  await click('#poster');await page.waitForSelector('#picture:not([hidden])');await snap('poster');
  await page.evaluate(()=>{
    window.albumCalls=0;
    const api=window.xhs.miniTool,save=api.saveMediaToPhotosAlbum;
    api.saveMediaToPhotosAlbum=opts=>{window.albumCalls++;return save(opts);};
    document.getElementById('album').click();
  });
  assert.equal(await page.evaluate(()=>window.albumCalls),0);
  await click('#album');await page.getByText('海报已存入相册').waitFor();await click('#close');
  assert.equal(await page.evaluate(()=>window.albumCalls),1);
  await page.evaluate(()=>{
    const api=window.xhs.miniTool;
    delete api.saveMediaToPhotosAlbum;
    api.saveImageToPhotosAlbum=async()=>{window.albumCalls++;throw {errCode:20001};};
  });
  await click('#poster');await page.waitForSelector('#picture:not([hidden])');
  assert.equal(await page.evaluate(()=>window.albumCalls),1);
  await click('#album');await page.getByText('相册权限未开启').waitFor();
  assert.equal(await page.evaluate(()=>window.albumCalls),2);
  await click('#close');
  await click('.tile');await click('#finish');assert.equal(await content('.tile em'),'25%');
  assert.equal(await content('#wins'),'0 / 8');
  await click('#month');await page.fill('#thought','学会了炒饭');await page.fill('#next','做一碗面');await click('#write');
  await page.getByText('已保存在本机').waitFor();
  await page.clock.setFixedTime(new Date(2027,1,22,13));
  await load();assert.match(await content('#plan'),/做一碗面/);
  assert.match(await content('#board'),/一顿好吃/);
  await click('#year');await snap('review');
  assert.match(await content('#summary'),/学会了炒饭/);
  await page.fill('#thought','开始喜欢做饭了');
  await click('[data-month="1"]');assert.equal(await page.inputValue('#next'),'做一碗面');
  await click('#close');assert.equal(await page.inputValue('#thought'),'开始喜欢做饭了');
  await click('#write');await page.getByText('已保存在本机').waitFor();
  await load();await click('#year');assert.equal(await page.inputValue('#thought'),'开始喜欢做饭了');
  await page.clock.setFixedTime(new Date(2027,1,27,12));
  await load();assert.match(await content('#plan'),/写一句小结/);
  await click('#plan');assert.match(await content('#content'),/做一碗面/);
  await click('#close');
  const count=store.writes;
  store.raw='corrupt';await load();await click('.tile');await click('#finish');assert.match(await content('#status'),/暂停保存/);
  assert.equal(store.writes,count);
  assert.deepEqual(errors,[]);
  console.log('Passed check-in, edit, undo, poster, monthly and annual reviews, persistence and invalid storage.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
