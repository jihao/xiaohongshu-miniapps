// Capture real gameplay using a deterministic clock. Supply an output directory for the JPEG frames.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const dir=process.argv[2];
if(!dir) throw Error('Provide a frame directory.');
async function capture(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
  const start=new Date('2026-11-01T10:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(start.getTime()+1000));
  await page.goto(pathToFileURL(path.join(__dirname,'../web/index.html')).href);
  const click=sel=>page.locator(sel).click({force:true});
  let frame=0;
  async function record(n) {
    for(let i=0;i<n;i++){
      await page.clock.runFor(40);
      await page.screenshot({path:path.join(dir,String(frame++).padStart(4,'0')+'.jpg'),quality:93});
    }
  }
  async function launch(dx) {
    await page.mouse.move(195,653);
    await page.mouse.down();
    for(let j=1;j<=9;j++){
      await page.mouse.move(195+dx*j/9,653+11.6*j);
      await record(1);
    }
    await record(6);
    await page.mouse.up();
  }
  if(process.argv[3]==='boss') {
    await record(16);
    for(const level of [6,11,16,20]) {
      await click('#level');
      await record(level===6?22:7);
      await click('[data-level="'+level+'"]');
      await record(level===20?15:23);
    }
    await launch(-15);await record(6);
    await page.mouse.click(195,590);await record(19);
    assert.equal(await page.locator('#health').innerText(),'3 / 6');
    await click('nav button:last-child');
    await launch(2);await record(62);
    assert.equal(await page.locator('#title').innerText(),'击败狐狸王！');
    return;
  }
  await record(13);
  await launch(0);await record(45);
  await click('#reset');
  await click('nav button:nth-child(2)');await record(8);
  await launch(0);await record(11);
  await page.mouse.click(185,420);await record(54);
  assert.equal(await page.locator('#count').innerText(),'4/4');
  await click('#actions .primary');await record(12);
  await launch(0);await record(52);
  assert.equal(await page.locator('#count').innerText(),'4/4');
}
(async()=>{
  const b=await chromium.launch();
  try{await capture(b);} finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
