const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
    const start=new Date('2026-10-04T10:00:00Z');
    await page.clock.install({time:start});
    await page.clock.pauseAt(new Date(+start+1000));
    await require('./range.cjs')(page);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    const step=t=>page.clock.runFor(t);
    const tap=async id=>{await page.locator(id).tap({force:true,timeout:3000});await step(32)};
    const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs/'+name+'.jpg'),quality:94});
    const pick=async id=>{
      await tap('#switchGun');
      await tap('#tryDrop');
      await step(1900);
      await tap('[data-pick="'+id+'"]');
    };
    await step(180);
    await pick(6);
    await step(946);
    await shot('braced');
    await step(110);
    await shot('recoil');
    await pick(5);
    await step(1440);
    await shot('mortar');
    await step(504);
    await shot('salvo');
    assert.equal(await page.evaluate(()=>game.crews[1].round.shells.filter(p=>p.launched && !p.hit).length),3);
    await step(473);
    await shot('barrage');
    await step(434);
    await shot('barrage-end');
    await pick(7);
    await step(524);
    await shot('arrival');
    await step(425);
    await shot('tracking');
    await step(112);
    await shot('fire-support');
    await step(470);
    await shot('artillery');
    await step(680);
    await shot('turret-turn');
    // The fourth drill adds the gunner on the left and brings the tank in
    // on the right. Check both mount directions at the real phone size.
    await pick(6);
    await step(950);
    await shot('right-flank');
    const pose=await page.evaluate(()=>{
      const c=game.crews.find(c=>c.id===7);
      const {w,x,py,y,hullHeight}=game.tankPose(c);
      return [c.left,x>game.aspect-w,py<y,hullHeight<.8,art.turret.width,art.turret.height];
    });
    assert.deepEqual(pose,[false,true,true,true,952,532]);
    await step(190);
    await shot('right-fire');
    await tap('#missions');
    assert.equal(await page.evaluate(()=>game.practice),false);
    assert.deepEqual(errors,[]);
    console.log('Gunner, mortar salvo, tank entry, firing, tracking, restore passed.');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
