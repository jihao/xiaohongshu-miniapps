// End-to-end playthroughs from an empty collection with the local mobile SDK mock.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,process.env.WEDDING_WEB||'web','index.html')).href;
const out=process.env.WEDDING_SHOTS||require('node:fs').mkdtempSync(require('node:os').tmpdir()+'/duo-');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(String(e)));
    page.setDefaultTimeout(3500);
    await page.addInitScript(()=>{
      const cache={};
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async({key})=>({data:cache[key]}),
        setStorage:async({key,data})=>{cache[key]=data;return {errMsg:'setStorage:ok'}}
      }};
    });
    await page.goto(url);
    const button=a=>page.locator('[data-act="'+a+'"]:visible').last();
    const act=a=>button(a).click();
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
    const result=async(code,n)=>{
      await skip();
      assert.match(await page.locator('.end p').innerText(),new RegExp('0'+(code==='21'?9:(Number(code)+1)/2)+' / 10'));
      console.log(await page.locator('.end h2').innerText(),n);
      await act('album');
      assert.equal(await page.locator('.court .lit').count(),n);
      await act('close');
    };
    const restart=async()=>{await act('menu');await act('reset');await act('fresh')};
    const pair=async()=>{
      await act('map');await act('day:1');await act('pair:pursuit');await act('depart');await skip();
      assert.deepEqual(await page.locator('.options .love').allTextContents(),['♥ 40','♥ 45']);
    };
    await act('map');await act('day:1');await act('pair:dance');await act('depart');await skip();
    assert.equal(await page.locator('.duet img').count(),2);
    await shot('duet');
    const names=['陈放','周序','贺闻','季阳','白砚','罗峥','陆遥','梁朔'];
    const routes=[[0,4],[1,5],[3,7],[4,1],[5,0],[7,3]];
    for(const [i,[target,other]] of routes.entries()){
      await restart();
      const a=Math.min(target,other),b=Math.max(target,other);
      const side=target===a?1:2,record='21211212',rain='12121212';
      const start='14'+(a+1)+record[a]+(b-3)+record[b]+(3-side)+side+'4'+(target+1)+(1+i%2)+'1';
      await walk(start);
      assert.match(await page.locator('.phone header').innerText(),new RegExp(names[target]));
      await shot('night-'+target);
      await walk('2'+(target+1)+rain[target]);await skip();
      assert.deepEqual(await page.locator('.options .love').allTextContents(),['♥ 55','♥ 30']);
      await walk('2');await skip();await shot('date-choice-'+target);
      await walk('124');await skip();await shot('faceoff-'+target);
      assert.deepEqual(await page.locator('.duet img').evaluateAll(imgs=>imgs.map(n=>n.alt)),[names[a],names[b]]);
      const code=String(2*target+1).padStart(2,'0');
      await walk(''+side+(target+1)+'11');await result(code,i+1);
      await act('map');await act('day:3');await act('visit:pursuit:2');await act('depart');
      await walk('214'+(3-side)+(target+1));await skip();await shot('repair-'+target);
      assert.equal(await page.locator('.options .pick').count(),3);
      await walk('3');await result('21',i+1);
      await act('map');await act('visit:repair:-1');await act('depart');
      await walk('211');await result(code,i+1);
    }
    await pair();await shot('offers-duo');
    await walk('3');await skip();await shot('dessert');
    await walk('224');await skip();await shot('elevator');
    await page.setViewportSize({width:320,height:568});await shot('lift-small');
    await page.setViewportSize({width:390,height:844});
    await walk('1311');await result('05',7);
    await act('album');await shot('almost');await act('close');
    await pair();await walk('211413');await skip();await shot('repair-he');
    await walk('211');await result('05',7);
    await pair();await walk('311423');await skip();
    assert.match(await page.locator('.options').innerText(),/按回一楼/);
    await walk('211');await result('05',7);
    await pair();await walk('211417');await skip();
    assert.match(await page.locator('.options').innerText(),/故意弄歪/);
    await walk('3');await result('21',7);
    await pair();await walk('322427');await skip();await shot('repair-lu');
    await walk('3');await result('21',7);
    await act('map');await shot('map-repair');await act('visit:repair:-1');await act('depart');
    await walk('2111');await skip();
    assert.match(await page.locator('.award').innerText(),/花心女王/);
    await shot('award');await result('13',8);await act('album');await shot('queen');await act('close');
    await act('map');await act('restore');await result('21',8);
    await act('map');await act('day:3');await act('visit:date:-1');await act('depart');
    await skip();assert.match(await page.locator('.prompt').innerText(),/焦糖/);
    await act('journal');await act('map');await act('day:2');await act('visit:secret:-1');await act('depart');
    assert.match(await page.locator('.phone header').innerText(),/40/);
    await page.setViewportSize({width:320,height:568});
    await walk('13121242');await skip();
    assert.match(await page.locator('.prompt').innerText(),/今晚/);
    await walk('711');await result('13',8);
    await restart();await skip();await act('cast');
    assert.equal(await page.locator('.album .love').count(),8);
    assert((await page.locator('.album .love').allTextContents()).every(n=>n==='♥ 0'));
    await act('close');await act('menu');await act('album');
    assert.equal(await page.locator('.court .lit').count(),8);
    await shot('queen-small');await act('close');
    for(const [a,b] of [[0,1],[5,7],[3,4]]){
      await act('menu');await act('map');await act('day:1');await act('choosePair');
      await act('partner:'+a);await act('partner:'+b);
      await shot('picker-'+a);await act('usePair');
      assert.equal(await button('pair:dance').count(),a<4&&b>=4?1:0);
      await act('pair:pursuit');await shot('pair-plan-'+a);await act('depart');await skip();
      const options=await page.locator('.options').innerText();
      for(const id of [a,b])assert(options.includes(names[id]));
      await walk('2114');await skip();await shot('rivals-'+a);
      await act('journal');await act('map');await act('visit:lift:-1');await act('depart');
      await skip();assert.equal(await page.locator('.duet img').count(),2);
    }
    assert.deepEqual(errors,[]);
    console.log('Dual routes, replay and achievement OK',out);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
