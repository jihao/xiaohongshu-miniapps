// Inbox, message rewind and two runs through the wedding.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,process.env.WEDDING_WEB||'web','index.html')).href;
const out=process.env.WEDDING_SHOTS||require('node:fs').mkdtempSync(require('node:os').tmpdir()+'/dm-');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(String(e)));
    page.setDefaultTimeout(3500);
    await page.addInitScript(()=>{
      const cache=window.localCache={};
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async({key})=>({data:cache[key]}),
        setStorage:async({key,data})=>{cache[key]=data;return {errMsg:'setStorage:ok'}}
      }};
    });
    await page.goto(url);
    const button=a=>page.locator('[data-act="'+a+'"]:visible').last();
    const act=a=>button(a).tap();
    const skip=async()=>{while(await button('skip').count())await act('skip')};
    const shot=async name=>{
      await page.waitForTimeout(300);
      await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
    };
    const walk=async digits=>{
      for(const d of digits){
        await skip();
        if(await button('invite:0').count())await act('invite:'+(d-1));
        await act('pick:'+(d-1));
      }
    };
    const read=()=>page.evaluate(()=>JSON.parse(window.localCache['wedding.channel.1']));
    const text=selector=>page.locator(selector).innerText();
    const menuMap=async()=>{await act('menu');await act('map')};
    const talk=async id=>{await act('inbox');await act('dm:'+id)};
    await act('start');await walk('3');await skip();
    await shot('first-ping');
    await talk(2);await shot('first-letter');
    assert.match(await text('.dm'),/自己追/);
    await act('send:pier2:1');
    assert.match(await text('#overlay .love'),/2/);
    await act('close');
    await walk('232311');await skip();
    await shot('duel');
    await act('inbox');await shot('contacts-private');
    await act('dm:6');await act('close');
    await walk('2');await skip();
    await talk(2);
    assert.match(await text('.dm'),/没那么大方/);
    await shot('jealous');
    await act('send:night2:0');await shot('met');
    assert.match(await text('.cameo'),/衬衫领口/);
    assert.match(await text('.cameo .love'),/36/);
    await act('close');
    const here=await read();
    await menuMap();await act('day:2');await shot('mail-map');
    await act('mailMap:night2');await act('revisitMail:night2');
    assert.equal(await button('send:night2:1').count(),1);
    await act('send:night2:1');
    assert.match(await text('.dm'),/少开口一次/);
    await act('close');await menuMap();await act('restore');
    assert.deepEqual((await read()).mail,here.mail);
    const fresh=await read();
    // Re-enter from a second document with a persisted game.
    const restored=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
    restored.on('pageerror',e=>errors.push(String(e)));
    await restored.addInitScript(v=>{
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async()=>({data:JSON.stringify(v)}),setStorage:async()=>({errMsg:'setStorage:ok'})
      }};
    },fresh);
    await restored.goto(url);
    for(const a of ['start','inbox','dm:2','sceneMail:night2'])await restored.locator('[data-act="'+a+'"]:visible').last().tap();
    assert.equal(await restored.locator('.cameo .love').innerText(),'♥ 36');
    await restored.close();
    await walk('3711231322');await skip();
    await talk(6);
    assert.match(await text('.dm'),/那十分钟/);
    assert.match(await text('.dm'),/尾奏/);
    await act('send:bell6:1');await act('close');
    await walk('41');await skip();
    await talk(2);
    assert.match(await text('.dm'),/报了你的名字/);
    await act('send:group2:0');await shot('public-he');await act('close');
    await walk('311');await skip();
    assert.match(await text('.end p'),/03 \/ 10/);
    await act('menu');await act('reset');await act('fresh');
    assert.deepEqual((await read()).mail,{});
    await page.setViewportSize({width:320,height:568});
    await walk('3');await skip();await talk(2);
    await act('decline:pier2');await act('send:pier2:2');await act('close');
    await walk('2323112');await skip();
    await talk(2);
    assert.doesNotMatch(await text('.dm'),/没那么大方/);
    await act('close');
    await talk(6);await act('send:letter6:0');await act('close');
    await walk('37112');
    for(let n=0;n<10&&!await page.locator('.copy .crossfire').count();n++)await act('next');
    assert.match(await text('.copy .crossfire'),/接你来了/);
    await shot('at-the-door');
    await skip();
    assert.equal(await text('.waiting'),'在等你');
    await shot('rain-tag');await talk(6);
    await shot('morning-small');await act('send:storm6:1');await act('close');
    await walk('313224272111');await skip();
    assert.match(await text('.end p'),/07 \/ 10/);
    assert.deepEqual(errors,[]);
    console.log('He / Lu, mail, private meetings, mute, map rewind, restore & reset OK',out);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
