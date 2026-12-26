const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
    const start=new Date('2026-10-04T10:00:00Z');
    await page.clock.install({time:start});
    await page.clock.pauseAt(new Date(+start+1000));
    await require('./range.cjs')(page);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    const step=t=>page.clock.runFor(t);
    const tap=async id=>{await page.locator(id).tap({force:true,timeout:3000});await step(60)};
    const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs/'+name+'.jpg'),quality:93});
    await step(180);
    await tap('#switchGun');
    await tap('#tryDrop');
    await step(790);
    await shot('airdrop');
    await step(1150);
    await shot('selection');
    for (const [width,height] of [[320,568],[667,320],[390,844]]) {
      await page.setViewportSize({width,height});
      await step(130);
      const boxes=await page.locator('#offers button').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
      assert.equal(boxes.length,3);
      for(const r of boxes) assert.ok(r.x>=0 && r.y>=0 && r.right<=width && r.bottom<=height);
    }
    await tap('[data-pick="6"]');
    await step(1020);
    await shot('gunner');
    await tap('#switchGun');
    await tap('#tryDrop');
    await step(1950);
    await tap('[data-pick="3"]');
    await step(1020);
    await shot('support');
    assert.deepEqual(await page.evaluate(()=>game.supplies),[6,3]);
    await tap('#switchGun');
    await tap('#tryDrop');
    await step(1900);
    await tap('[data-pick="8"]');
    await step(90);
    await shot('mines');
    assert.deepEqual(await page.evaluate(()=>game.supplies),[8]);
    await tap('#switchGun');
    await tap('#tryDrop');
    await step(1850);
    await tap('[data-pick="1"]');
    await step(570);
    await shot('wire');
    for (const [id,name] of [[14,'upgrades'],[15,'radio'],[17,'incendiary']]) {
      await tap('#switchGun');
      await tap('#tryDrop');
      await step(1900);
      assert.equal(await page.locator('#offers .upgradeIcon').count(),3);
      await shot(name);
      await tap('[data-pick="'+id+'"]');
      if (id===15) {
        assert.ok(await page.locator('#air').isVisible());
        await tap('#air');
        assert.equal(await page.evaluate(()=>game.planes),0);
      }
    }
    await tap('#grenade');
    await page.touchscreen.tap(180,340);
    await step(1680);
    assert.equal(await page.evaluate(()=>game.fires.length),1);
    await shot('fire-zone');
    await step(2200);
    assert.equal(await page.evaluate(()=>game.fires.length),0);
    await tap('#missions');
    assert.deepEqual(await page.evaluate(()=>[game.practice,game.wave,game.shots,game.supplies]),[false,0,0,[]]);
    assert.ok(await page.locator('#air').isHidden());
    assert.deepEqual(errors,[]);
    console.log('Drop, layout, stacked gunner and sandbags, trial isolation, wire passed.');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
