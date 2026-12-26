const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
async function play(browser) {
  const page=await browser.newPage({viewport:{width:1120,height:1030}});
  const url=new URL(process.argv[2]);
  assert.equal(url.hostname,'127.0.0.1');
  await page.goto(url.href);
  const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs',name+'.png')});
  const gameFrame=page.frameLocator('iframe').first().frameLocator('iframe').first();
  const get=id=>gameFrame.locator('#'+id);
  // The phone iframe is scaled to fit the simulator's 1120 px workspace.
  const tap=async id=>{
    await get(id).waitFor({state:'visible',timeout:4500});
    const field=await get('field').boundingBox();
    const box=await get(id).boundingBox();
    await page.mouse.click(field.x+(box.x-field.x+box.width/2)*.966,
      field.y+(box.y-field.y+box.height/2)*.966);
    await page.waitForTimeout(200);
  };
  const text=id=>get(id).innerText({timeout:2000});
  await gameFrame.getByText('按住拖动',{exact:false}).waitFor({timeout:18000});
  await get('missions').click();
  await get('book').waitFor({timeout:3000});
  console.log(await text('saveState'));
  await shot('simulator-map');
  await get('back').click();
  await get('book').waitFor({state:'hidden'});
  const {x,y,width,height}=await get('field').boundingBox();
  const aim=(u,v)=>page.mouse.move(x+width*u,y+height*v);
  const chosen=[],seen=new Set();
  let drops=0;
  for(let i=0;i<48;i++) {
    await aim(.08,.4);
    await page.mouse.down();
    for (let j=0;j<2;j++) {
      for (let k=0;k<21;k++) {
        await aim(.06+.044*(j?20-k:k),.39+.025*Math.sin(k/4));
        await page.waitForTimeout(24);
      }
      if (await get('banner').isVisible() || await get('cover').isVisible()) break;
    }
    await page.mouse.up();
    if (await get('cover').isVisible()) break;
    if (await get('banner').isVisible()) {
      drops++;
      await page.waitForTimeout(400);
      console.log(await text('banner'));
      await shot('simulator-loot'+drops);
      const cards=await get('offers').locator('button').evaluateAll(buttons=>buttons.map(b=>({
        id:Number(b.dataset.pick),tier:b.querySelector('em').textContent,name:b.querySelector('strong').textContent
      })));
      assert.equal(new Set(cards.map(c=>c.id)).size,3);
      assert.ok(cards.filter(c=>['史诗','传奇'].includes(c.tier)).length<=1);
      assert.ok(cards.every(c=>!chosen.some(item=>item.id===c.id)));
      for (const item of cards.filter(c=>['普通','稀有'].includes(c.tier))) {
        assert.ok(!seen.has(item.id));
        seen.add(item.id);
      }
      const card=cards.find(c=>c.tier==='普通');
      const pick=card.id;
      chosen.push(card);
      await gameFrame.locator('[data-pick="'+pick+'"]').click({timeout:3000});
      await get('banner').waitFor({state:'hidden',timeout:4500});
      if (drops===2) {
        await page.waitForTimeout(1100);
        await shot('simulator-support');
        const buffs=await text('buff');
        for (const card of chosen) assert.ok(buffs.includes(card.name));
      }
    }
  }
  await page.waitForTimeout(400);
  await shot('simulator-result');
  console.log(await text('title'),await text('stats'));
  assert.equal(await text('title'),'阵地守住了');
  assert.equal(drops,3);
  await tap('makePoster');
  await get('reportImage').waitFor({state:'visible',timeout:4000});
  await shot('simulator-report');
  await tap('closePoster');
  await tap('ranks');
  assert.equal(await get('rankRows').locator('button').count(),1);
  await shot('simulator-ranks');
  await tap('closeRanks');
  await tap('resume');
  await get('cover').waitFor({state:'hidden'});
  console.log(await text('level'),await text('buff'));
  assert.equal(await text('level'),'第 2 关');
  assert.equal(await text('currentName'),'轻机枪');
  await get('missions').click();
  await get('book').waitFor({timeout:3000});
  console.log(await text('saveState'));
  await page.reload();
  await gameFrame.getByText('按住拖动',{exact:false}).waitFor({timeout:18000});
  await page.waitForTimeout(300);
  console.log('Reloaded',await text('level'));
  await shot('simulator-return');
  assert.ok((await text('buff')).includes(chosen[2].name));
  await tap('missions');
  await tap('bookRanks');
  assert.equal(await get('rankRows').locator('button').count(),1);
  console.log('排行榜、战报图、跨关存档恢复通过');
  assert.equal(await text('level'),'第 2 关');
  assert.equal(await text('currentName'),'轻机枪');
}
(async()=>{
  const browser=await chromium.launch();
  try {await play(browser)} finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
