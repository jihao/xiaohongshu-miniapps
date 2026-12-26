const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:1120,height:1030}});
    const url=new URL(process.argv[2]);
    assert.equal(url.hostname,'127.0.0.1');
    page.on('pageerror',e=>console.error(e.message));
    await require('./range.cjs')(page);
    await page.goto(url.href);
    const frame=page.frameLocator('iframe').first().frameLocator('iframe').first();
    const get=id=>frame.locator('#'+id);
    // The simulator scales the inner device canvas to fit the phone bezel.
    const tap=async el=>{
      await el.waitFor({state:'visible',timeout:8500});
      const box=await el.boundingBox(), screen=await get('field').boundingBox();
      const scale=page.viewportSize().width===1120?.966:1;
      await page.mouse.click(screen.x+(box.x-screen.x+box.width/2)*scale,
        screen.y+(box.y-screen.y+box.height/2)*scale);
      await page.waitForTimeout(200);
    };
    const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs/simulator-'+name+'.png')});
    await frame.getByText('按住拖动',{exact:false}).waitFor({timeout:18000});
    const level=await get('level').innerText();
    for (const [id,label] of [[6,'机枪手'],[5,'迫击炮组'],[7,'坦克增援']]) {
      await tap(get('switchGun'));
      await tap(get('tryDrop'));
      await get('banner').waitFor({state:'visible',timeout:8000});
      await page.waitForTimeout(300);
      await tap(frame.locator('[data-pick="'+id+'"]'));
      await get('banner').waitFor({state:'hidden',timeout:2500});
      assert.ok((await get('buff').innerText()).includes(label));
      await page.waitForTimeout(id===5?2750:1150);
      if(id!==6) await shot(id===5?'salvo':'tank');
    }
    await tap(get('missions'));
    assert.equal(await get('level').innerText(),level);
    console.log('小红书手机模拟器通过三次增援选择和战役恢复',level);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
