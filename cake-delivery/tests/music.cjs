const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    const tap=id=>p.locator('#'+id).tap({timeout:3000});
    const position=()=>p.locator('#theme').evaluate(t=>t.currentTime);
    const paused=()=>p.locator('#theme').evaluate(t=>t.paused);
    await p.waitForSelector('main[data-mode="ready"]');
    assert.equal(await paused(),true);
    await tap('sound');
    await tap('action');
    await p.waitForFunction(()=>document.querySelector('audio').currentTime>.55,null,{timeout:5000});
    await tap('pause');
    assert.equal(await paused(),true);
    const saved=await position();
    await tap('music');
    assert.equal(await p.locator('#music').getAttribute('aria-pressed'),'false');
    await tap('action');
    await p.waitForTimeout(300);
    assert.equal(await paused(),true);
    assert.equal(await position(),saved);
    await tap('pause');
    await tap('music');
    await tap('action');
    await p.waitForTimeout(400);
    assert.ok(await position()>saved);
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert.equal(await paused(),true);
    await tap('reset');
    await tap('action');
    await p.waitForTimeout(250);
    assert.ok(await position()<saved);
    assert.deepEqual(errors,[]);
    console.log('Music plays independently, pauses, resumes, stops on blur and restarts with a new delivery.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
