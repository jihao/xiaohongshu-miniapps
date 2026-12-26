const {chromium} = require('playwright');
const {resolve} = require('node:path');
const assert = require('node:assert/strict');
const url = 'https://game.test/index.html';
const shot = (page,name)=>process.env.SHOTS && page.screenshot({path:resolve(process.env.SHOTS,name+'.png'),fullPage:true});
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  await page.addInitScript(()=>{
    window.info={windowHeight:852,windowWidth:393,safeArea:{top:59,bottom:818},
      menuButtons:{capsule:{left:292,top:65,bottom:97,right:381,width:89,height:32}}};
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000,windowInfo:window.info}},miniTool:{
      getWindowInfo:async()=>window.info,share:async()=>{},saveImageToPhotosAlbum:async()=>{}
    }};
  });
  page.on('pageerror',e=>{throw e});
  page.setDefaultTimeout(3000);
  // Use a single local test origin. Chromium restricts canvas exports from file: URLs.
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='https://game.test'||!/^\/(art\/)?[\w.-]+$/.test(u.pathname)) return route.abort();
    return route.fulfill({path:resolve(__dirname,'../game/'+u.pathname.slice(1))});
  });
  await page.goto(url);
  // Mock host chrome for visual review only, never part of the shipped game.
  await page.addStyleTag({content:`
   body:before,body:after,html:after {position:fixed;z-index:50;pointer-events:none}
   body:before {content:"16:53";font:600 17px Arial;top:20px;left:48px}
   body:after {content:"•••  │  ◉";top:65px;right:12px;width:87px;text-align:center;border:1px solid #0002;line-height:30px;height:30px;border-radius:20px;font-weight:bold}
   html:after {content:"";bottom:8px;width:140px;height:5px;left:calc(50% - 70px);background:black;border-radius:4px}`});
  const box=selector=>page.locator(selector).boundingBox();
  for(let n=1;n<=20;n++){
    if(n>1) await page.tap('#next');
    await page.waitForFunction(()=>document.images[0].complete && document.images[0].naturalWidth>1000);
    const menu=await box('#menu'), next=await box('#next'), art=await box('#poster');
    assert(menu.x+menu.width<292 && menu.y>=59 && Math.abs(menu.y+menu.height/2-81)<2);
    assert(art.y>=97 && art.width>=370);
    assert(next.y+next.height<=818 && next.height>=44);
    assert(await page.evaluate(()=>document.body.scrollHeight<=852));
    if([1,12,20].includes(n)) await shot(page,'phone'+n);
  }
  await page.tap('#menu');
  assert((await box('section')).y>=97);
  await page.tap('#again');
  await page.tap('#share');
  await page.waitForSelector('#send');
  assert((await box('#back')).y>=97);
  const send=await box('#send');
  assert(send.y+send.height<=818);
  await shot(page,'phoneShare');
  await page.tap('#back');
  await page.evaluate(()=>{
    window.info.menuButtons={capsule:{width:0,height:0},back:{width:30,height:32,bottom:100}};
    window.dispatchEvent(new Event('resize'));
  });
  await page.waitForSelector('main:not(.with-capsule)');
  assert((await box('#menu')).y>=100);
  console.log('20 cases, native capsule, bottom gesture inset, dialog, share and legacy button fallback passed');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
