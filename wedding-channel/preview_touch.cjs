// Check real touch coordinates and date replays.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,process.env.WEDDING_WEB||'web','index.html')).href;
const out=process.env.WEDDING_SHOTS||require('node:fs').mkdtempSync(require('node:os').tmpdir()+'/touch-');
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
        getWindowInfo:async()=>({windowHeight:innerHeight,safeArea:{bottom:innerHeight-25},menuButtons:{capsule:{bottom:76,height:32,width:80}}}),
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
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    const tapAt=async k=>{
      const spot=page.locator('.spot').nth(k);
      const rect=await spot.boundingBox();
      const zone=await spot.getAttribute('aria-label');
      await page.touchscreen.tap(Math.round(rect.x+22),Math.round(rect.y+22));
      assert((await text('.near-note small')).startsWith(zone),'missed '+zone);
      return text('.near-note p');
    };
    const checkLayout=async()=>{
      await page.waitForFunction(()=>Array.from(document.querySelectorAll('.near-art img')).every(img=>img.naturalWidth));
      const ok=await page.evaluate(()=>{
        const field=document.querySelector('.near-field').getBoundingClientRect();
        const note=document.querySelector('.near-note');
        return note.scrollHeight<=note.clientHeight+1 &&
          document.querySelector('.near-bar').getBoundingClientRect().top>=76 &&
          note.getBoundingClientRect().bottom<=innerHeight-25 &&
          Array.from(document.querySelectorAll('.spot')).every(el=>{
            const r=el.getBoundingClientRect();
            return r.x>=field.left && r.right<=field.right && r.y>=field.top && r.bottom<=field.bottom;
          });
      });
      assert(ok,'touch target clipped or note overflow');
    };
    await act('cast');
    const client=await page.context().newCDPSession(page);
    const lines=new Set();
    for(let id=0;id<8;id++){
      await act('profile:'+id);
      if(id===2)await shot('profile-access');
      await act('near:'+id);
      await act('tips');
      for(const [width,height] of [[390,844],[320,568],[430,932]]){
        await page.setViewportSize({width,height});await page.waitForTimeout(90);
        await checkLayout();
        if(width===390)await shot('zones-'+id);
        if(width===320&&id===6)await shot('tiny-zones');
        await act('tips');
        if(id===0&&width===430){
          const {x,y}=await page.locator('.spot').first().boundingBox();
          for(const [type,shift] of [['touchStart',-25],['touchMove',25],['touchEnd',25]]){
            await client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+22+shift,y:y+22}]});
          }
          await page.waitForFunction(()=>document.querySelector('.near-note small').innerText.includes('头发'));
        }
        for(let k=0;k<7;k++){
          const a=await tapAt(k);
          if(width===390){
            const b=await tapAt(k);
            assert.notEqual(a,b);
            lines.add(a);lines.add(b);
          }
          assert.equal(await page.locator('.near-art.shy').count(),k===6||k>=2&&k<=4?1:0);
        }
        assert.match(await text('.near-foot'),/7 \/ 7/);
        if(width===390){
          const k=[3,2,4,3,2,4,2,3][id];
          lines.add(await tapAt(k));
          await shot('blush-'+id);
        }
        await act('tips');
      }
      await act('profile:'+id);await act('cast');
    }
    assert.equal(lines.size,120);
    assert.equal(await page.evaluate(()=>window.localCache['wedding.channel.1']),undefined);
    await act('close');
    await page.setViewportSize({width:390,height:844});
    await act('start');await walk('3232311237112313');await skip();
    assert.equal(await page.locator('.options img').count(),0);
    await shot('date-touch');
    await act('near:date');await tapAt(4);
    await shot('date-reward');
    const after=await read();
    assert.equal(after.games.touch.id,2);
    await tapAt(2);await tapAt(3);await act('leaveDate');
    assert.deepEqual((await read()).games,after.games);
    await act('near:date');assert.match(await text('.near-foot'),/已记住/);await tapAt(2);
    assert.equal(await page.locator('.near .love i').count(),0);
    await act('leaveDate');
    await walk('2241311');await skip();
    assert.match(await text('.end p'),/03 \/ 10/);
    await menuMap();await act('day:3');
    const mark=page.locator('.postmark').filter({hasText:'靠近贺闻'});
    await mark.scrollIntoViewIfNeeded();await shot('touch-map');await mark.tap();
    await act('near:date');await tapAt(5);await act('leaveDate');await act('resume');
    assert.match(await text('.end p'),/03 \/ 10/);
    await menuMap();await act('day:3');await act('visit:pursuit:1');await act('depart');await skip();
    assert.equal((await read()).games.touch,undefined);
    await act('near:date');await tapAt(2);await act('leaveDate');
    assert.equal((await read()).games.touch.id,6);
    await menuMap();await act('restore');
    assert.deepEqual((await read()).games,after.games);
    await act('menu');await act('reset');await act('fresh');
    assert.deepEqual((await read()).games,{});
    assert.deepEqual(errors,[]);
    console.log('All 8 portraits, 120 responses, 3 safe-area viewports, date to E03, repeat, map, switch, reset OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
