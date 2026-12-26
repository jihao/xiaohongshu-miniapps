const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const url = pathToFileURL(resolve(__dirname,'../game/index.html')).href;
const keys = 'DCABDBBDDABCADDCADBC';
async function check(browser,width,height) {
  const mobile = width < 800;
  const page = await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
  const errors = [];
  const seen = new Set();
  page.on('pageerror', error=>errors.push(error));
  page.on('request', req=>{ if(!req.url().startsWith('file:'))errors.push(req.url()); });
  const shot = name => process.env.SHOTS && page.screenshot({path:resolve(process.env.SHOTS,width+name+'.png'),fullPage:true});
  const click = mobile ? page.touchscreen.tap.bind(page.touchscreen) : page.mouse.click.bind(page.mouse);
  page.setDefaultTimeout(6000);
  await page.goto(url);
  const tap = selector => page.locator(selector).click();
  assert.equal(await page.isDisabled('#prev'),true);
  await tap('#next');
  await tap('#prev');
  for(let i=0;i<keys.length;i++) {
    const key=keys[i];
    const src=await page.getAttribute('#poster','src');
    assert.ok(!seen.has(src));
    seen.add(src);
    await page.waitForFunction(()=>document.images[0].complete && document.images[0].naturalWidth>1000);
    const bounds=await page.locator('#poster').boundingBox();
    assert.ok(bounds.height>400);
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    assert.equal(await page.isVisible('#shade'),false);
    if(width===390||width===1366&&i===5) await shot('level'+(i+1));
    const photo=await page.locator('#poster').getAttribute('alt');
    assert.doesNotMatch(photo,/换衣|换装|换了|互换|对调/);
    const choose = async (letter,onBadge) => {
      const j='ABCD'.indexOf(letter);
      const x=i===0? (onBadge?[112,475,868,1201]:[245,622,978,1316])[j]/1584:.015+.97*(j+.5)/4;
      const y=i===0? (onBadge?1438:1710)/2375:onBadge?.96:.734;
      const targetY=bounds.y+pageScrollStart+y*bounds.height;
      await page.evaluate(t=>window.scrollTo(0,Math.max(0,t-innerHeight+45)),targetY);
      const scroll=await page.evaluate(()=>scrollY);
      await click(bounds.x+x*bounds.width,targetY-scroll);
      assert.equal(await page.isVisible('#shade'),letter===key, [width,i+1,letter].join(':'));
      if(letter!==key) assert.equal(await page.textContent('#status'),letter+' 不是蒙面人，再试一次。');
    };
    const pageScrollStart=await page.evaluate(()=>scrollY);
    for(const l of 'ABCD') if(l!==key) await choose(l,false);
    await choose(key,false);
    assert.match(await page.textContent('#title'),new RegExp('蒙面人是 '+key));
    assert.ok((await page.textContent('#report')).length>48);
    assert.equal(await page.isVisible('.compare'),true);
    assert.equal(await page.isVisible('#updates'),i===keys.length-1);
    if(i===keys.length-1) assert.match(await page.textContent('#updates'),/持续更新中/);
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.detail img')).every(img=>img.naturalWidth>1000));
    assert.equal(await page.locator('.detail img').count(),2);
    assert.ok(await page.locator('.detail img').evaluateAll(imgs=>imgs.every(img=>{
      const a=img.getBoundingClientRect(), b=img.parentNode.getBoundingClientRect();
      return img.src === document.getElementById('poster').src && a.left<=b.left+1 &&
        a.right>=b.right-1 && a.top<=b.top+1 && a.bottom>=b.bottom-1 &&
        !img.parentNode.parentNode.textContent.includes('undefined');
    })));
    if(width===390) await shot('report'+(i+1));
    await tap('#again');
    for(const l of 'ABCD') if(l!==key)await choose(l,true);
    await choose(key,true);
    await tap('#proceed');
  }
  assert.ok((await page.textContent('#title')).endsWith(keys.length+'/'+keys.length));
  assert.ok(await page.isVisible('#updates'));
  assert.equal(await page.locator('#list button').count(),keys.length);
  assert.ok(await page.locator('#list button:last-child').evaluate(b=>{
    const a=b.getBoundingClientRect();
    return a.bottom<=innerHeight && a.top>=0;
  }));
  if(width===320 || width===390) await shot('done');
  await tap('#list button:nth-child(4)');
  assert.equal(await page.textContent('#name'),'雪场钱箱');
  await tap('#menu');
  if(width===390) await shot('menu');
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#shade'),false);
  await page.goto(url+'#12');
  await page.locator('#counter', {hasText:'12 / '+keys.length}).waitFor();
  await tap('#menu');
  assert.match(await page.textContent('#updates'),/持续更新中/);
  await tap('#list button:last-child');
  assert.ok(await page.isDisabled('#next'));
  for (const [oldId,id,name] of [[21,6,'雪岭夜行'],[22,15,'车站理发店']]) {
    await page.goto(url+'#'+oldId);
    await page.locator('#name',{hasText:name}).waitFor();
    assert.equal(await page.textContent('#counter'),String(id).padStart(2,'0')+' / 20');
  }
  await page.goto(url+'#8');
  await page.locator('#name', {hasText:'海港金箱'}).waitFor();
  await page.reload();
  assert.equal(await page.textContent('#name'),'海港金箱');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,height,keys.length,'cases passed');
}
(async()=>{
  const images=new Set();
  for(let i=1;i<=keys.length;i++){
    const path=i===1?'puzzle':'case-'+String(i).padStart(2,'0');
    images.add(readFileSync(resolve(__dirname,'../game/art/'+path+'.jpg')).toString('base64'));
  }
  assert.equal(images.size,keys.length);
  const browser=await chromium.launch();
  try{
    await Promise.all([[320,568],[375,667],[390,844],[1366,768],[1440,900]].map(size=>check(browser,...size)));
  }finally{await browser.close();}
})();
