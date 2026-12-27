const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch();
 try {
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  await p.addInitScript(()=>{
    const frames=new Map();
    let count=0,now=0;
    window.requestAnimationFrame=fn=>{frames.set(++count,fn);return count;};
    window.cancelAnimationFrame=id=>frames.delete(id);
    window.advance=ms=>{
      for(let t=0;t<ms;t+=80) {
        now+=80;
        const callbacks=Array.from(frames.values());
        frames.clear();
        callbacks.forEach(fn=>fn(now));
      }
    };
  });
  const run=t=>p.evaluate(t=>window.advance(t),t);
  const mode=async expected=>assert.equal(await p.locator('main').getAttribute('data-mode'),expected);
  const click=(selector,n=0)=>p.locator(selector).nth(n).click({force:true,timeout:3000});
  const shot=name=>p.screenshot({path:path.resolve(__dirname,'../docs',name+'.jpg'),quality:94});
  await require('./saved-orders.cjs')(p,[5,10,15,19]);
    await p.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  await mode('ready');
  await click('#help');await shot('guide');await click('#gotIt');
  await click('#orders');
  await shot('orders');
  await click('#badge');await shot('progress');await click('#closeProgress');
  for(let i=1;i<=3;i++){
    await click('#tabs button',i);
    await click('.order',0);
    await shot(['','sakura','snow','galaxy'][i]);
    await click('#action');
    if(i===3) await p.keyboard.down('ArrowUp');
    await run(i===3?3700:4400);
    await shot('view'+i);
    if(i===3) await p.keyboard.up('ArrowUp');
    await run(27000);
    await mode('arrived');
    await click('#action');await run(2000);await mode('receipt');
    await shot('arrived'+i);
    await click('#card');
    await shot('postcard'+i);
    assert.ok(await p.locator('#saveCard').isHidden());
    await click('#closeCard');
    await click('#next');await click('#orders');
    await click('#album');
    assert.ok(await p.locator('.order').nth(0).isEnabled());
    await click('.order',0);
    assert.ok(await p.locator('#postcard').isVisible());
    await click('#closeCard');await click('#album');
  }
  await click('.order',4);await click('#action');await run(5200);
  await mode('fork');await shot('last-fork');
  await click('#routes button',1);
  await run(27000);await click('#action');await run(2000);await mode('receipt');
  await click('#next');await mode('orders');
  await shot('last-chapter');
  await click('#badge');await click('#resumeOrder');await mode('ready');
  assert.match(await p.locator('#selected').innerText(),/01/);
  assert.deepEqual(errors,[]);
  console.log('Chapters, weather, gates, album, postcard, final fork and return passed.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
