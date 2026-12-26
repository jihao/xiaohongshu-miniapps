const { chromium } = require('playwright');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const game = resolve(__dirname, '../game');
const home = 'https://game.test/index.html';
const shot = (page,name)=>process.env.SHOTS && page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),fullPage:true});
(async()=>{
 const browser=await chromium.launch();
 try {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  context.setDefaultTimeout(5000);
  context.on('page',page=>page.on('pageerror',err=>errors.push(err.message)));
  // No traffic is sent, all routes resolve to the local bundle.
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if (u.protocol==='file:') return route.continue();
    if(u.origin!=='https://game.test'||!/^\/(art\/)?[\w.-]+$/.test(u.pathname)) return route.abort();
    return route.fulfill({path:resolve(game,u.pathname.slice(1))});
  });
  const local=await context.newPage();
  await local.goto(pathToFileURL(resolve(game,'index.html')).href+'#12');
  await local.click('#B');
  await local.click('#share');
  await local.waitForSelector('#clean');
  await shot(local,'local');
  assert.ok(!await local.isVisible('#link'));
  assert.match(await local.innerText('#hint'),/case-12\.html/);
  assert.doesNotMatch(await local.innerText('body'),/file:|不是蒙面人|答对了/);
  await local.click('#back');
  assert.ok(!await local.isVisible('#shade'));
  const web=await context.newPage();
  await web.addInitScript(()=>Object.defineProperty(navigator,'share',{value:payload=>{window.sent=payload;}}));
  await web.goto(home+'?tracking=private#14');
  await web.click('#next');
  assert.equal(web.url(),home+'?tracking=private#15');
  await web.click('#D');
  await web.click('#invite');
  await web.waitForSelector('#link');
  assert.equal(await web.inputValue('#link'),home+'#15');
  assert.doesNotMatch(await web.innerText('body'),/D 的|答对了|镜子|17:02|tracking/);
  await web.click('#send');
  const shared=await web.evaluate(()=>window.sent);
  assert.deepEqual(shared,{text:'你能找出蒙面人吗？',title:'雾灯酒店 · 第 15 关',url:home+'#15'});
  await shot(web,'weblink');
  const recipient=await context.newPage();
  await recipient.goto(shared.url);
  assert.equal(await recipient.textContent('#name'),'车站理发店');
  assert.equal(await recipient.isVisible('#shade'),false);
  await recipient.click('#menu');
  assert.match(await recipient.textContent('#title'),/已破 0\/20/);
  await recipient.goto(home+'#999');
  await recipient.waitForSelector('#counter:has-text("01 / 20")');
  const native=await context.newPage();
  await native.addInitScript(()=>{
    window.calls=[];
    window.xhs={miniTool:{
      getLaunchOptions:async()=>({miniToolEnv:{buildVersion:9530000}}),
      writeTempFile:async({data})=>{
        const canvas=document.getElementById('paper');
        if (!canvas.width || data!==canvas.toDataURL('image/jpeg',.86)) throw Error('Wrong image');
        return {filePath:'local-test.jpg'};
      },
      share:async payload=>{
        window.calls.push(payload);
        if(window.rejectTest) throw {errCode:15503};
      },
      saveImageToPhotosAlbum:async payload=>{window.saved=payload;}
    }};
  });
  await native.goto(home+'#6');
  await native.click('#share');
  await native.waitForSelector('#send');
  const clean=await native.locator('#paper').screenshot();
  await native.click('#back');
  await native.click('#B');
  await native.click('#invite');
  await native.waitForSelector('#send');
  assert.ok(clean.equals(await native.locator('#paper').screenshot()));
  assert.doesNotMatch(await native.innerText('body'),/答对了|绳|蒙面人是|已破/);
  await native.click('#send');
  await native.click('#card');
  assert.deepEqual(await native.evaluate(()=>window.calls),[{type:'image',image_resource:'local-test.jpg'},{type:'card'}]);
  await shot(native,'native');
  await native.click('#save');
  assert.deepEqual(await native.evaluate(()=>window.saved),{filePath:'local-test.jpg'});
  await native.evaluate(()=>{window.rejectTest=true;});
  await native.click('#send');
  await native.waitForSelector('#hint:has-text("次数")');
  await native.click('#back');
  await native.click('#prev');
  await native.evaluate(()=>{window.xhs.launchOptions={miniToolEnv:{buildVersion:9520000}};});
  await native.click('#share');
  await native.waitForSelector('#save');
  assert.equal(await native.isVisible('#send'),false);
  assert.equal(await native.isVisible('#card'),false);
  const single=await context.newPage();
  const keys='DCABDBBDDABCADDCADBC';
  for(let i=0;i<keys.length;i++){
    const id=String(i+1).padStart(2,'0');
    await single.goto(pathToFileURL(resolve(game,'../challenges/case-'+id+'.html')).href);
    assert.equal(await single.innerText('body'),'点击人物，找出蒙面人');
    assert.ok(await single.locator('img').evaluate(img=>img.naturalWidth>1000));
    if(i===14) await shot(single,'offline');
    const buttons=single.locator('nav button');
    const idx='ABCD'.indexOf(keys[i]);
    await buttons.nth((idx+1)%4).click();
    assert.equal(await single.isVisible('dialog'),false);
    await buttons.nth(idx).click();
    assert.ok(await single.isVisible('dialog'));
    assert.equal(await single.textContent('h2'),'答对了！蒙面人是 '+keys[i]);
    assert.ok((await single.innerText('dialog')).length>50);
    await single.click('dialog button');
    assert.equal(await single.isVisible('dialog'),false);
  }
  console.log('Checked all 20 offline challenge files');
  assert.deepEqual(errors,[]);
  console.log('Passed local preview, web deep link and isolated recipient, simulated native image, card, save, rate limit and version fallback');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
