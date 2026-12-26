const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const url = pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
async function play(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#hint').innerText.includes('按住'));
  const shot=name=>page.screenshot({path:path.join(__dirname,'../docs',name+'.png')});
  assert.equal(await page.title(),'打鬼子');
  assert.equal(await page.locator('#gameName').innerText(),await page.title());
  assert.ok(await page.locator('#motto').isVisible());
  assert.ok((await page.locator('#motto').innerText()).length<=14);
  await shot('phone');
  await page.setViewportSize({width:1280,height:720});
  await shot('desktop');
  await page.setViewportSize({width:320,height:568});
  await shot('small');
  await page.setViewportSize({width:390,height:844});
  await page.touchscreen.tap(82,383);
  await page.locator('#reload').tap();
  await page.waitForSelector('#reload.loading');
  assert.ok(await page.locator('#opening').isHidden());
  await page.locator('#pause').tap();
  await shot('pause');
  await page.locator('#sound').tap();
  assert.equal(await page.locator('#sound').innerText(),'音效关');
  await page.locator('#resume').tap();
  await page.waitForSelector('#reload.loading',{state:'detached'});
  assert.equal(await page.locator('#count').innerText(),'60');
  await page.locator('#pause').tap();
  await page.locator('#restart').tap();
  assert.equal(await page.locator('#hp').innerText(),'100');
  const session=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
  await touch('touchStart',210,615);
  await touch('touchMove',136,620);
  await page.waitForTimeout(450);
  await touch('touchEnd');
  const count=await page.locator('#count').innerText();
  assert.ok(Number(count)<59);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#count').innerText(),count);
  await page.mouse.move(280,373);
  await page.mouse.down();
  await shot('fire');
  await page.mouse.up();
  assert.deepEqual(errors,[]);
  console.log('Touch, reload, sound, pause, restart, drag, desktop and compact layouts passed.');
}
(async()=>{
  const browser=await chromium.launch();
  try {
    if (process.argv[2]==='--final') await campaign(browser,true);
    else { await play(browser); await campaign(browser); }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});

async function campaign(browser,final=false) {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const start=new Date('2026-10-04T10:00:00Z');
  if(final) await page.addInitScript(()=>{
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:JSON.stringify({v:1,stars:Array(99).fill(3)})}),
      setStorage:async()=>({errMsg:'setStorage:ok'})
    }};
  });
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(url);
  const advance=ms=>page.clock.runFor(ms);
  await advance(80);
  const shot=name=>page.screenshot({path:path.join(__dirname,'../docs',name+'.png'),scale:'css'});
  const dir=final ? null : process.argv[2];
  let held=false;
  let captured=false;
  let boss=false;
  for (let i=0; i<2600; i++) {
    const state=await page.evaluate(()=>{
      const result={mode:game.mode,reload:game.reload,air:game.planes && !game.flight && game.enemies.length>=5,
        boss:game.enemies.some(e=>e.kind==='boss'),grenade:game.canArm() && !game.flight && (game.enemies.length>=4 || game.reload)};
      const target=game.enemies.slice().sort((a,c)=>(c.warning?1:c.depth)-(a.warning?1:a.depth))[0];
      if (target) {
        const box=game.bounds(target,game.aspect);
        result.x=box.x*W;
        result.y=box.y*H;
      }
      return result;
    });
    if (state.mode==='rest') {
      if (held) {await page.mouse.up();held=false}
      await advance(1980);
      if(!captured && !final) await shot('supply');
      captured=true;
      await page.locator('#offers button').nth(final ? 1 : 0).click({force:true});
      continue;
    }
    if (state.boss && !boss) {await shot('boss');boss=true;}
    if (state.mode==='win' || state.mode==='loss') break;
    if (final && state.x && (state.air || state.grenade)) {
      if (held) {await page.mouse.up();held=false;}
      await page.keyboard.press(state.air?'a':'g');
      if(!state.air) await page.mouse.click(state.x,state.y);
    }
    if (i>10 && state.x && !state.reload) {
      if (i%(final?5:8)===3 || !held) await page.mouse.move(state.x,state.y,{steps:3});
      if (!held) { await page.mouse.down(); held=true; }
    } else if (held) { await page.mouse.up(); held=false; }
    await advance(40);
    if (dir && i<250) await page.screenshot({path:path.join(dir,String(i).padStart(4,'0')+'.jpg'),quality:89});
  }
  await page.mouse.up();
  if(final) {
    await shot('victory');
    assert.ok(boss);
    assert.equal(await page.locator('#title').innerText(),'百关大捷');
    await page.locator('#restart').click({force:true});
    assert.equal(await page.locator('#count').innerText(),'90');
    assert.deepEqual(errors,[]);
    console.log('Level 100, heavy tank, last reward and veteran replay passed.');
    return;
  }
  await shot('win');
  assert.equal(await page.locator('#title').innerText(),'阵地守住了');
  await page.locator('#resume').click({force:true});
  assert.equal(await page.locator('#level').innerText(),'第 2 关');
  await page.mouse.click(190,355);
  await advance(1500);
  await shot('warning');
  await advance(20000);
  await shot('loss');
  assert.equal(await page.locator('#title').innerText(),'防线失守');
  await page.locator('#resume').click({force:true});
  assert.equal(await page.locator('#level').innerText(),'第 2 关');
  assert.equal(await page.locator('#hp').innerText(),'100');
  assert.deepEqual(errors,[]);
  console.log('Three waves, victory, defeat and retry passed.');
}
