const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  // Same-origin local assets are required to export canvas JPEGs.
  const url='http://127.0.0.1:8765/';
  const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs',name+'.jpg'),quality:93});
  const click=(sel,i=0)=>page.locator(sel).nth(i).click({timeout:3000});
  const mode=async m=>assert.equal(await page.locator('#game').getAttribute('data-mode'),m);
  await page.goto(url);
  await page.locator('#game[data-mode="ready"]').waitFor({timeout:10000});
  await mode('ready');await shot('home');
  await click('#garageBtn');
  assert.equal(await page.locator('#carName').innerText(),'草莓小摩托');
  assert.ok(await page.locator('#gold').isHidden());
  await shot('scooter');
  assert.equal(await page.locator('#carCard,#stats').count(),0);
  await click('#carStrip button',1);
  assert.equal(await page.locator('#carName').innerText(),'草莓小红车');
  await click('#carStrip button',2);await shot('garage-locked');
  assert.ok(await page.locator('#equip').isDisabled());
  await click('#garage .exit');
  await click('#dailyBtn');await shot('daily');
  await click('#goRace');await mode('playing');
  await click('#pause');await click('#reset');await mode('ready');
  await click('#rankBtn');await shot('personal');
  assert.equal(await page.locator('#totalScore').innerText(),'0');
  assert.equal(await page.locator('#completed').innerText(),'0 / 20');
  assert.equal(await page.locator('#leaders div').count(),0);
  assert.ok(await page.locator('#submit').isHidden());
  await click('#boards .exit');
  let save=await page.evaluate(()=>{
    const r=Records(null,()=>{});
    r.record(Object.assign(Drive.create(),{time:34,done:true}));
    return JSON.stringify([r.best[0],...Array.from({length:19},()=>({score:99,time:34}))]);
  });
  await page.exposeFunction('save',s=>{save=s;});
  await page.exposeFunction('read',()=>save);
  await page.addInitScript(()=>{
    window.calls=[];window.photos=[];
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9600000}},miniTool:{
      setStorage:async({data})=>{await window.save(data);return {errMsg:'setStorage:ok'};},
      getStorage:async()=>({data:await window.read()}),
      getRankList:async()=>({data:Array.from({length:11},(_,i)=>({
        rank:i+1,nickname:i?['','奶油骑手','小熊送货中','草莓汽水','橘子海'][i]||'测试车手'+i:null,
        score:2000-i*8
      }))}),
      getMyRank:async()=>{
        if(window.offline) throw {errCode:10002};
        return window.mine||{status:'NO_SCORE'};
      },
      submitScore:async p=>{window.calls.push(['score',p]);window.mine={status:'EXACT',rank:4,score:p.score};return {score:p.score};},
      postNote:async p=>window.calls.push(['note',p.mediaInfo.image_resources[0].url.length]),
      share:async p=>window.calls.push([p.type,p.image_resource && p.image_resource.length]),
      saveImageToPhotosAlbum:async({filePath})=>{
        window.photos.push(filePath);
        return {errMsg:window.photos.length===1?'saveImageToPhotosAlbum:fail':'saveImageToPhotosAlbum:ok'};
      }
    }};
  });
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#summary').textContent.includes('100 / 100'));
  await click('#garageBtn');
  for(let i=0;i<7;i++){
    await click('#carStrip button',i);
    assert.ok(await page.locator('#equip').isEnabled());
    if(i===5) await shot('garage');
  }
  await click('#gold');
  await shot('gold');
  await click('#equip');
  await click('#orders');await click('#album');await click('.order');
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  await click('#shareImage');await click('#shareGame');await click('#postNote');
  const calls=await page.evaluate(()=>calls);
  assert.deepEqual(calls.map(c=>c[0]),['image','card','note']);
  assert.ok(calls[0][1]>50000);
  await click('#invite');await click('#invite');
  await page.locator('#saveCard').evaluate(e=>e.click());
  assert.equal(await page.evaluate(()=>photos.length),0);
  await click('#saveCard');
  assert.match(await page.locator('#cardMessage').innerText(),/未能保存/);
  await click('#saveCard');
  assert.match(await page.locator('#cardMessage').innerText(),/已保存/);
  assert.ok(await page.locator('#saveCard').isDisabled());
  assert.ok(await page.evaluate(()=>photos.length===2 && photos.every(x=>x.startsWith('data:image/jpeg;base64,'))));
  await click('#closeCard');await click('#back');
  await page.waitForTimeout(150);
  assert.equal(JSON.parse(save)[20].car,5);
  await page.reload();await page.waitForFunction(()=>document.querySelector('#summary').textContent.includes('100 / 100'));
  await click('#action');await page.waitForTimeout(2350);await click('#boost');await page.waitForTimeout(910);await shot('nitro');
  assert.ok(await page.locator('#boost').isDisabled());
  await page.keyboard.down('ArrowDown');await page.waitForTimeout(120);await page.keyboard.up('ArrowDown');
  assert.match(await page.locator('#boost').innerText(),/1/);
  await click('#pause');await click('#reset');
  await page.evaluate(()=>{window.offline=true;});
  await click('#rankBtn');
  await page.waitForSelector('#submit');
  assert.equal(await page.locator('#submit').innerText(),'重新加载');
  assert.equal(await page.locator('#totalScore').innerText(),'1981');
  await page.evaluate(()=>{window.offline=false;});
  await click('#submit');
  await page.waitForSelector('#leaders div');await shot('boards');
  assert.deepEqual(await page.evaluate(()=>calls),[]);
  assert.equal(await page.locator('#leaders div').count(),11);
  const box=await page.locator('#leaders').boundingBox();
  const cdp=await page.context().newCDPSession(page);
  const swipe=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dy?[{x:195,y:box.y+dy,id:1}]:[]});
  await swipe('touchStart',210);
  for(let y=190;y>=50;y-=20) await swipe('touchMove',y);
  await swipe('touchEnd');
  await page.waitForFunction(()=>document.querySelector('#leaders').scrollTop>0,null,{timeout:2000});
  assert.equal(await page.locator('#boardTabs,#carPicker').count(),0);
  assert.equal(await page.locator('#totalScore').innerText(),'1981');
  assert.equal(await page.locator('#completed').innerText(),'20 / 20');
  assert.equal(await page.locator('#leaders strong').first().innerText(),'2000 分');
  await click('#submit');
  await page.waitForSelector('#leaders div');
  assert.ok(await page.locator('#submit').isHidden());
  assert.equal(await page.locator('#boardMessage').innerText(),'我的排名 · 第 4 名');
  assert.deepEqual(await page.evaluate(()=>calls),[['score',{board:1,score:1981}]]);
  assert.equal(await page.locator('#leaders').evaluate(e=>e.scrollTop),0);
  await click('#boards .exit');
  await page.setViewportSize({width:320,height:568});
  await click('#garageBtn');await shot('garage-small');
  for(const sel of ['#garage','#boards','#race']) {
    if(sel!=='#garage') await click(sel==='#boards'?'#rankBtn':'#dailyBtn');
    const fits=await page.locator(sel+' .folio').evaluate(e=>{
      const r=e.getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight && e.scrollWidth<=e.clientWidth;
    });
    assert.ok(fits,sel);
    await click(sel+' .exit');
  }
  assert.deepEqual(errors,[]);
  console.log('Garage, unlocks from V1.0, daily, nitro, persistent paint, card, mock share and opt-in ranking passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
