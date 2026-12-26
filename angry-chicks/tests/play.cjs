const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function play(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-11-01T10:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(start.getTime()+1000));
  await page.goto(pathToFileURL(path.join(__dirname,'../web/index.html')).href);
  const tick=ms=>page.clock.runFor(ms);
  const click=sel=>page.locator(sel).tap({force:true});
  const read=sel=>page.locator(sel).innerText();
  const paused=()=>page.locator('#music').evaluate(m=>m.paused);
  const shot=name=>page.screenshot({path:path.join(__dirname,'../docs',name+'.png'),scale:'css'});
  const session=await page.context().newCDPSession(page);
  const touch=(type,x=200,y=601)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:['touchEnd','touchCancel'].includes(type)?[]:[{x:x*390/400,y:y*844/777,id:1}]
  });
  const drag=async (dx=0,dy=96)=>{
    await touch('touchStart');await touch('touchMove',200+dx,601+dy);await tick(80);
  };
  await tick(250);
  assert.equal(await paused(),true);
  await shot('phone');
  await drag(54);
  await page.locator('#music').evaluate(m=>m.readyState>=2 || new Promise((resolve,reject)=>{
    m.onloadeddata=()=>resolve(true);
    m.onerror=()=>reject(m.error);
  }));
  assert.equal(await paused(),false);
  await shot('aim');
  await touch('touchCancel');
  await tick(100);
  assert.equal(await read('#count'),'0/4');
  await drag();
  await touch('touchEnd');
  await tick(180);await click('#pause');await tick(1500);
  assert.equal(await read('#title'),'游戏暂停');
  assert.equal(await paused(),true);
  assert.equal(await read('#count'),'0/4');
  await shot('pause');
  await click('#actions button:nth-child(2)');
  assert.match(await read('#actions'),/音乐：关/);
  await click('#actions button:nth-child(3)');
  assert.match(await read('#actions'),/音效：关/);
  await click('#actions button:first-child');await tick(1440);
  assert.equal(await paused(),true);
  await click('#pause');
  await click('#actions button:nth-child(2)');
  await click('#actions button:first-child');
  assert.equal(await paused(),false);
  assert.equal(await read('#count'),'2/4');
  await click('#reset');
  await click('nav button:nth-child(2)');
  await drag();await touch('touchEnd');await tick(456);
  await touch('touchStart',200,400);await touch('touchEnd');await tick(210);
  await shot('split');
  await tick(1800);
  assert.equal(await read('#count'),'4/4');
  assert.match(await read('#summary'),/★★★/);
  await shot('win');
  await click('#actions .primary');
  assert.equal(await read('#number'),'第 2 关');
  for(let i=0;i<3;i++){
    await drag(0,17);await touch('touchEnd');await tick(2860);
  }
  assert.equal(await read('#title'),'差一点！');
  await click('#actions .primary');
  assert.equal(await read('#count'),'0/4');
  await click('#level');
  assert.match(await read('#summary'),/3 \/ 60/);
  assert.equal(await page.locator('#choices button').count(),20);
  await shot('levels');
  assert.deepEqual(await page.locator("#choices h2").allInnerTexts(),["晴风牧场","灯塔海湾","晚霞枫谷","极光雪堡"]);
  assert.ok(await page.locator("img").evaluateAll(images=>images.every(i=>i.naturalWidth>0)));
  for(const i of [5,6]) {
    await click('#choices [data-level="'+i+'"]');
    assert.ok(await page.locator("body").evaluate((b,scene)=>b.style.getPropertyValue("--scene").includes(scene),i===5?"farm":"bay"));
    await click("#level");
  }
  await click('#choices [data-level="9"]');
  await tick(470);
  assert.equal(await read('#number'),'第 9 关');
  await shot('level-9');
  await click('nav button:last-child');
  await drag();await touch('touchEnd');await tick(456);
  await touch('touchStart');await touch('touchEnd');await tick(160);
  await shot('blast');
  await tick(600);
  assert.notEqual(await read('#count'),'0/8');
  for(let i=10;i<=20;i++) {
    await click('#level');
    await click('#choices [data-level="'+i+'"]');
    await tick(160);
    assert.equal(await read('#number'),'第 '+i+' 关');
    assert.ok((await read('#tip')).length>=4);
    assert.ok(await page.locator('body').evaluate((b,image)=>b.style.getPropertyValue('--scene').includes(image),['farm','bay','maple','aurora'][Math.floor((i-1)/5)]));
    if(i===16) await shot('snow');
    if(i===13) await shot('moving');
  }
  await shot('final-level');
  assert.equal(await read('#count'),'狐狸王');
  assert.equal(await read('#health'),'6 / 6');
  await drag(-18);await touch('touchEnd');await tick(250);
  await touch('touchStart',200,550);await touch('touchEnd');await tick(455);
  await shot('rage');
  assert.equal(await read('#health'),'3 / 6');
  await tick(325);
  await click('nav button:last-child');
  await drag(25);await shot('gem');await touch('touchEnd');await tick(2200);
  assert.equal(await read('#health'),'0 / 6');
  assert.equal(await read('#title'),'击败狐狸王！');
  assert.match(await read('#summary'),/★★★/);
  await shot('final-win');
  await click('#actions .primary');
  assert.match(await read('#summary'),/6 \/ 60/);
  await click('#choices button:last-child');
  await page.setViewportSize({width:320,height:568});
  await tick(100);
  await click('#level');
  const bounds=await page.locator('.panel').boundingBox();
  assert.ok(bounds.y>=0 && bounds.y+bounds.height<=568);
  await click('#choices button:last-child');
  assert.equal(await read('#number'),'第 20 关');
  await page.setViewportSize({width:390,height:844});
  await tick(100);
  for(let i=0;i<3;i++) {
    await drag(0,17);await touch('touchEnd');await tick(2860);
  }
  assert.match(await read('#summary'),/还剩 6 格血/);
  await click('#actions .primary');
  assert.equal(await read('#health'),'6 / 6');
  await click('#level');
  await click('#choices [data-level="1"]');
  assert.equal(await page.locator('#health').isVisible(),false);
  assert.equal(await read('#count'),'0/4');
  assert.deepEqual(errors,[]);
  console.log('Touch play, cancel, resume, music, sound, win, retry, 20 levels, blast and final clear passed.');
}
(async()=>{
  const b=await chromium.launch();
  try {await play(b);} finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
