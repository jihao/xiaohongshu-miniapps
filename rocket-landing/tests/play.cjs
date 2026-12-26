const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const {route,F} = require('./route.cjs');

async function play(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const start = new Date('2026-01-01T10:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(start.getTime()+5000));
  await page.goto(pathToFileURL(path.join(__dirname,'../web/index.html')).href);
  const tick = t => page.clock.runFor(t);
  const text = id => page.locator('#'+id).textContent();
  const click = id => page.locator('#'+id).click({force:true});
  const shot = name => page.screenshot({path:path.join(__dirname,'../docs/',name+'.png')});
  // Optional silent clip of the real touch test, sampled at 20 fps.
  let frame=0;
  async function advance(level) {
    if (level!==0 || !process.env.FLIGHT_FRAMES) return tick(200);
    for (let n=0;n<4;n++) {
      const filename=String(frame++).padStart(4,'0')+'.jpg';
      await page.screenshot({path:path.join(process.env.FLIGHT_FRAMES,filename),quality:93});
      await tick(50);
    }
  }
  const key = page.keyboard;
  await tick(900);
  await shot('landing');
  const stick = await page.locator('#stick').boundingBox();
  const x=stick.x+stick.width/2, y=stick.y+stick.height/2;
  const session=await page.context().newCDPSession(page);
  const touch=(type,dx=0,dy=0)=>session.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd' || type==='touchCancel'?[]:[{x:x+dx,y:y+dy,id:0}]
  });
  // Export a short, repeatable live-input clip for the lateral jets.
  if (process.env.JET_FRAMES) {
    await touch('touchStart');
    for(const [dx,dy,count] of [[0,0,5],[-48,0,25],[0,0,12],[32,-25,30],[0,0,15]]) {
      await touch('touchMove',dx,dy);
      for(let i=0;i<count;i++) {
        await tick(40);
        const filename=String(frame++).padStart(4,'0')+'.png';
        await page.screenshot({path:path.join(process.env.JET_FRAMES,filename)});
      }
      if (dy===0) assert.equal(await text('power'),'怠速');
      if (dy<0) assert.ok(parseInt(await text('power'))>0);
    }
    await touch('touchEnd');
    assert.deepEqual(errors,[]);
    return;
  }
  assert.equal(await text('method'),'底部着陆');
  await page.touchscreen.tap(x,y);
  await tick(450);
  assert.ok(Number(await text('height')) < 120);
  assert.equal(await text('power'),'怠速');
  assert.equal(await text('fuel'),'100');
  await shot('idle');
  await click('trophy');
  const frozen=await text('height');
  await tick(400);
  assert.equal(await text('height'),frozen);
  assert.equal(await page.locator('#onlineTab').isVisible(),false);
  await click('closeHall');
  await click('pause');
  await tick(150);
  await click('primary');
  await tick(500);
  assert.ok(Number(await text('height')) < 113);
  await click('sound');
  await click('pause');
  await page.getByText('塔架回收',{exact:true}).click({force:true});
  await tick(100);
  await shot('tower');
  assert.equal(await text('method'),'箭身夹持');
  await touch('touchStart');
  await touch('touchMove',30,-24);
  await tick(600);
  const power=parseInt(await text('power'));
  assert.ok(power>0 && power<100);
  await touch('touchCancel');
  await tick(100);
  assert.equal(await text('power'),'怠速');
  assert.ok(Number(await text('fuel')) < 100);
  await key.press('Escape');
  const altitude = await text('height');
  await tick(1200);
  assert.equal(await text('height'),altitude);
  await page.getByText('海上着陆',{exact:true}).click({force:true});
  await key.press('Space');
  await tick(10600);
  assert.equal(await text('title'),'下降太快');
  assert.equal(await text('power'),'0%');
  assert.equal(await page.locator('#points').isVisible(),false);
  await click('primary');
  const fast=async ms=>{while(ms>0){await page.clock.fastForward(Math.min(ms,100)); ms-=100;}};
  const pick=async i=>{
    await click('pause');
    await page.locator('#chapters button').nth(Math.floor(i/5)).click({force:true});
    await page.locator('#levels button').nth(i).click({force:true});
    await tick(100);
  };
  const preview=async i=>{
    await page.screenshot({path:path.join(process.env.ROCKET_SHOTS || '/private/tmp','level'+String(i+1).padStart(2,'0')+'.png')});
  };
  if (process.env.ROCKET_SHOTS) {
    for(let i=0;i<20;i++) {
      await pick(i);
      assert.equal(await text('method'),F.missions[i].tower?'箭身夹持':'底部着陆');
      await preview(i);
    }
    await click('pause');
    await shot('levels');
    await click('primary');
    await pick(0);
  }
  // Track each rendered hull, including canvas translations and rotations.
  await page.evaluate(()=>{
    const ctx=document.getElementById('sky').getContext('2d');
    const {clearRect,drawImage}=ctx;
    ctx.clearRect=function(...args) {
      window.hulls={};
      return clearRect.apply(this,args);
    };
    ctx.drawImage=function(img,x,y,w,h) {
      if (img.src && /\/(rocket|ship)\.png$/.test(img.src)) {
        const point=this.getTransform().transformPoint({x:x+w/2,y:y+h/2});
        window.hulls[img.src.split('/').pop()]=[point.x/this.canvas.width,point.y/this.canvas.height];
      }
      return drawImage.apply(this,arguments);
    };
  });
  let caught;
  async function checkPair() {
    const hulls=await page.evaluate(()=>window.hulls);
    assert.ok(hulls['ship.png'][0]<.5);
    assert.ok(caught[0]>.5);
    for(const i of [0,1]) assert.ok(Math.abs(hulls['rocket.png'][i]-caught[i])<.001);
  }
  async function fly(level,phase=0) {
    const {moves,s}=route(level,phase);
    assert.equal(s.result,'safe');
    assert.equal(await text('stage'),String(level+1).padStart(2,'0')+' / 20');
    if(level===19) assert.match(await text('goal'),phase?/左臂/:/右臂/);
    await touch('touchStart');
    let last='';
    for(let i=0;i<moves.length;i++) {
      const [steer,burn]=moves[i];
      const dx=Math.sign(steer)*(.13+Math.abs(steer)*.74)*stick.width*.32;
      if (process.env.GATE_SHOTS && s.m.gate) {
        const crossing=Math.floor(s.passedAt*5);
        const frame=[crossing-1,crossing+1,crossing+5,moves.length-3].indexOf(i);
        if (frame>=0) await page.screenshot({path:path.join(process.env.GATE_SHOTS,(level+1)+'-'+frame+'.png')});
      }
      if (level===0 && i===32) await shot('burn');
      if (level===0 && i===moves.length-9) await shot('approach');
      if (level===10 && i===Math.ceil(s.passedAt*5)+4) await shot('aurora');
      if (level===17 && i===58) await shot('dock');
      if (last!==moves[i].join()) await touch('touchMove',dx,burn?-55:0);
      last=moves[i].join();
      if(level===0) await advance(level);
      else await fast(200);
      if(phase) await checkPair();
    }
    await touch('touchEnd');
    await fast(580);
    if (level===2) await shot('capture');
    if (level===19 && !phase) {
      caught=await page.evaluate(()=>window.hulls['rocket.png']);
      await fast(2100);
      assert.match(await text('goal'),/飞船/);
      await fast(500);
      assert.equal(await text('height'),'120');
      await checkPair();
      await shot('second');
      if(process.env.ROCKET_SHOTS) await preview(20);
      return;
    }
    if(phase) {
      await fast(850);
      await checkPair();
      await shot('both');
    }
    await fast(phase?1550:900);
    console.log(level+1,await text('title'),await text('detail'));
    assert.match(await text('title'),/平稳着陆|塔架回收成功|完美双收|一塔双收成功/);
  }
  for(let level=0;level<20;level++) {
    await fly(level);
    if(level===0) {
      assert.match(await text('prize'),/回收新星/);
      await shot('award');
      await click('points');
      assert.equal(await page.locator('.rankLine').count(),1);
      await click('closeHall');
    }
    if (level===19) {
      await fly(19,1);
      assert.equal(await text('title'),'完美双收');
      assert.match(await text('detail'),/20 关全部完成/);
      assert.ok(await page.locator('#memory').isVisible());
      await shot('double');
      await click('points');
      assert.equal(await page.locator('.rankLine').count(),20);
      assert.ok(Number(await text('sum'))>10000);
      const total=await text('sum');
      await shot('leaderboard');
      await click('badgesTab');
      assert.equal(await page.locator('.earned').count(),8);
      await shot('badges');
      await page.locator('.earned').first().click({force:true});
      assert.equal(await text('worn'),'回收新星');
      await click('closeHall');
      await click('replay');
      await fast(3600);
      await checkPair();
      await fast(2200);
      assert.equal(await text('title'),'完美双收');
      await click('points');
      assert.equal(await text('sum'),total);
      await click('closeHall');
    }
    await click('primary');
    await tick(100);
  }
  assert.equal(await text('stage'),'01 / 20');
  await pick(19);
  await fly(19);
  await page.touchscreen.tap(x,y);
  await fast(11500);
  assert.equal(await text('primary'),'重试第二枚');
  await click('primary');
  await tick(100);
  await checkPair();
  await fly(19,1);
  assert.equal(await text('title'),'一塔双收成功');
  await click('primary');
  for(const [width,height] of [[320,568],[844,390],[1280,720]]) {
    await page.setViewportSize({width,height});
    await tick(100);
    if (width===1280) await shot('desktop');
    if (width!==1280) await page.screenshot({path:'/private/tmp/rocket-'+width+'.png'});
    for (const id of ['stick','pause','trophy']) {
      const rect=await page.locator('#'+id).boundingBox();
      assert.ok(rect.x>=0 && rect.x+rect.width<=width && rect.y>=0 && rect.y+rect.height<=height);
    }
    await click('trophy');
    assert.equal(await text('worn'),'回收新星');
    await click('closeHall');
  }
  assert.deepEqual(errors,[]);
}
(async()=>{
  const browser=await chromium.launch();
  try {await play(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
