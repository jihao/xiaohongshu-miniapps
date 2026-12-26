const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
async function play(browser) {
  const page=await browser.newPage({viewport:{width:1120,height:1030}});
  const url=new URL(process.argv[2]);
  assert.equal(url.hostname,'127.0.0.1');
  await page.goto(url.href);
  const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs',name+'.png')});
  const frame=page.frameLocator('iframe').first().frameLocator('iframe').first();
  const get=id=>frame.locator('#'+id);
  const tap=async id=>{await get(id).click({timeout:3500});await page.waitForTimeout(135)};
  const text=id=>get(id).innerText({timeout:2500});
  await frame.getByText('按住拖动',{exact:false}).waitFor({timeout:18000});
  const start=await text('level');
  await tap('switchGun');
  await shot('simulator-weapons');
  assert.equal(await frame.locator('#tryAll,#tryDrop').count(),0);
  assert.match(await text('gunCount'),/1 \/ 6/);
  for(const [id,need] of [[1,1],[2,20],[3,4],[4,12],[5,45]]) {
    const box=await get('weapon'+id).boundingBox(),screen=await get('field').boundingBox();
    await page.mouse.click(screen.x+(box.x-screen.x+box.width/2)*.966,
      screen.y+(box.y-screen.y+box.height/2)*.966);
    assert.ok(await get('locker').isVisible());
    await get('gunDetails').filter({hasText:'守住第 '+need+' 关解锁'}).waitFor({timeout:2500});
  }
  await tap('weapon0');
  assert.ok(await get('locker').isHidden());
  assert.equal(await text('level'),start);
  assert.equal(await text('count'),'60');
  assert.equal(await text('currentName'),'马克沁机枪');
  console.log('小红书模拟器首关锁定五把武器，点选只显示解锁条件');
}
(async()=>{const browser=await chromium.launch();try {await play(browser)}finally{await browser.close()}})().catch(err=>{console.error(err);process.exitCode=1});
