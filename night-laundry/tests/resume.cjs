const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=file=>pathToFileURL(path.resolve(__dirname,'..',file)).href;
async function story(browser,native){
  const context=await browser.newContext({viewport:{width:375,height:740},reducedMotion:'reduce'});
  let raw='',p;
  if(native){
    await context.exposeFunction('readSave',()=>raw);
    await context.exposeFunction('writeSave',async data=>{
      await new Promise(r=>setTimeout(r,10));
      raw=data;
      return {errMsg:'setStorage:ok'};
    });
    await context.addInitScript(()=>{
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000}},miniTool:{
        getStorage:async()=>({data:await window.readSave()}),
        setStorage:o=>window.writeSave(o.data)
      }};
    });
  }
  const errors=[];
  const open=async()=>{
    p=await context.newPage();
    p.setDefaultTimeout(3600);
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url(native?'web/index.html':'play.html'));
    await p.waitForTimeout(100);
  };
  const reopen=async()=>{
    if(native)await p.waitForTimeout(150);
    await p.close();
    await open();
  };
  const click=key=>p.locator('[data-do="'+key+'"]').last().click();
  const check=async (selector,expected)=>assert.match(await p.locator(selector).innerText(),expected);
  await open();
  await click('score');await p.waitForSelector('#musicToggle[data-status="playing"]');
  await click('score');await reopen();
  await p.waitForSelector('#musicToggle[data-status="off"]');
  await click('menu');assert.equal(await p.locator('[data-do="music"]').getAttribute('aria-pressed'),'false');await click('close');
  await click('score');await reopen();await p.waitForSelector('#musicToggle[data-status="ready"]');
  await click('inspect');await reopen();await check('.caption h2',/看交班照/);
  await click('return');await click('pick:0');await reopen();await check('.caption h2',/关掉监控/);
  await click('next');
  const picks=[0,1,0,1,0,1,1,0,0,0,1,0,1,1,0,0,1,0,0];
  for(let i=1;i<19;i++){
    if(![4,8,14,18].includes(i))await click('inspect');
    if(i===12){
      await click('rub');await click('rub');await reopen();
      await check('#options',/2 \/ 3/);await click('rub');
    }
    if(i===1){await reopen();await check('#script',/缺角旧币/);}
    if(i===5)await check('#script',/两道大小不同/);
    if([3,7,13,17].includes(i)){
      await reopen();await check('#script',/守则/);
      await click('hint');await reopen();
      assert.equal(await p.locator('[data-do="hint"]').getAttribute('aria-pressed'),'true');
      await click('hint');
    }
    await click('pick:'+picks[i]);
    if([4,8,14,18].includes(i))await reopen();
    assert.ok(await p.locator('#shade').isHidden());
    await click('next');
  }
  await check('#bag',/3\/3/);
  await click('boat');await click('place:1');await reopen();await check('#fit',/太轻/);
  await click('place:0');await reopen();await check('#fit',/脚步声/);await click('pick:2');
  await reopen();await check('.caption h2',/纸船靠岸/);await check('#script',/本人/);
  await click('menu');await click('rewind:6');await click('back:6');await reopen();
  await check('#bag',/1\/3/);await click('menu');
  assert.equal(await p.locator('[data-do^="memory:"]').count(),1);
  await click('memory:4');await check('#panel',/合照/);await click('menu');await click('close');
  await click('menu');await click('new');await click('back:0');
  for(const n of [1,0,1]){await click('pick:'+n);await click('next');}
  await click('write');await reopen();await check('.caption h2',/给下一班/);
  await click('letter:1');await reopen();await check('.writeLink',/那个女孩没有撒谎/);
  await click('new');await click('back:0');await reopen();await check('.handover',/那个女孩没有撒谎/);
  await click('inspect');await reopen();await check('#script',/你的工牌/);
  assert.ok(await p.locator('.oldPhoto').isVisible());
  for(const n of [0,1,0,1,0]){await click('pick:'+n);await click('next');}
  await click('inspect');await check('#script',/你信我了/);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log((native?'Container mock':'Standalone file')+' close/reopen and inline scene checks passed');
}
async function writeRetry(browser){
  const p=await browser.newPage();
  p.setDefaultTimeout(4000);
  await p.addInitScript(()=>{
    window.writes=0;
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000}},miniTool:{
      getStorage:async()=>({data:null}),
      setStorage:async o=>{
        if(++window.writes===1)return {errMsg:'setStorage:fail'};
        window.confirmed=JSON.parse(o.data);
        return {errMsg:'setStorage:ok'};
      }
    }};
  });
  await p.goto(url('web/index.html'));
  await p.click('[data-do="pick:0"]');
  await p.waitForSelector('#toast:not([hidden])');
  await p.locator('[data-do="menu"]').first().click();
  await p.waitForFunction(()=>window.confirmed && window.confirmed.after);
  assert.equal(await p.evaluate(()=>window.confirmed.state.path[0].pick),0);
  await p.close();
  console.log('Unconfirmed write recovered on the next interaction');
}
async function failures(browser){
  const p=await browser.newPage();
  p.setDefaultTimeout(3500);
  await p.addInitScript(()=>{
    window.writes=0;
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000}},miniTool:{
      getStorage:async()=>{throw new Error('unavailable');},
      setStorage:async()=>{window.writes++;return {errMsg:'setStorage:fail'};}
    }};
  });
  await p.goto(url('web/index.html'));
  await p.click('[data-do="retry"]');await p.click('[data-do="guest"]');
  await p.click('[data-do="pick:0"]');
  assert.equal(await p.evaluate(()=>window.writes),0);
  await p.close();
  console.log('Read failure protected the original save');
}
(async()=>{
  const browser=await chromium.launch();
  try{await Promise.all([story(browser,false),story(browser,true),failures(browser),writeRetry(browser)]);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
