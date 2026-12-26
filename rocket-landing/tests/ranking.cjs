// Offline contract checks only. Never submit these fixtures to a platform.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

async function run(browser) {
  for(const scenario of ['NO_SCORE','NO_ACCESS','UNSUPPORTED','OVER_LIMIT','EXACT','NOT_PARTICIPATING','OFFLINE']) {
    const page=await browser.newPage({viewport:{width:360,height:720},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(status=>{
      window.calls=[];
      window.saved=JSON.stringify({done:[0,1],best:[961,900]});
      const me={status};
      if(status==='EXACT') Object.assign(me,{rank:1,score:1888});
      window.xhs={
        launchOptions:{miniToolEnv:{buildVersion:9510001}},
        miniTool:{
          getStorage:async()=>({data:window.saved}),
          setStorage:async({data})=>{window.saved=data;},
          getRankList:async()=>{
            if(status==='NO_ACCESS') throw {errCode:1005};
            if(status==='UNSUPPORTED') throw {errCode:10002};
            if(status==='OFFLINE') throw {errCode:2009};
            return {data:[{rank:1,score:1888,nickname:'<b>test</b>'},{rank:2,score:1861,nickname:null}]};
          },
          getMyRank:async()=>me,
          submitScore:async p=>{
            window.calls.push(p);
            Object.assign(me,{status:'EXACT',rank:2,score:p.score});
            return {score:p.score};
          }
        }
      };
    },scenario);
    await page.goto(pathToFileURL(path.join(__dirname,'../web/index.html')).href);
    const tap=async id=>page.locator('#'+id).tap({timeout:2500});
    const value=id=>page.locator('#'+id).textContent();
    await tap('trophy');
    assert.equal(await value('sum'),'1861');
    await tap('onlineTab');
    assert.deepEqual(await page.evaluate(()=>window.calls),[]);
    if(scenario==='NO_ACCESS' || scenario==='UNSUPPORTED'){
      assert.equal(await page.locator('#onlineTab').isVisible(),false);
      assert.equal(await page.locator('.rankLine').count(),2);
    } else if(scenario==='OFFLINE'){
      assert.match(await value('boardStatus'),/稍后/);
      assert.equal(await page.locator('.rankLine').count(),0);
      await page.locator('.goLocal').tap();
      assert.equal(await page.locator('.rankLine').count(),2);
    } else {
      assert.equal(await page.locator('.rankLine').count(),2);
      assert.equal(await page.locator('.who').first().textContent(),'<b>test</b>');
      assert.equal(await page.locator('.who b').count(),0);
      if(scenario==='EXACT') {
        assert.match(await value('hallNote'),/回收之王/);
        assert.equal(await page.locator('#publishScore').isVisible(),false);
      }
      if(scenario==='OVER_LIMIT') assert.match(await value('hallNote'),/500\+/);
      if(scenario==='NOT_PARTICIPATING') assert.match(await value('hallNote'),/尚未/);
      if(scenario==='NO_SCORE'){
        assert.match(await value('hallNote'),/暂无/);
        await tap('publishScore');
        assert.deepEqual(await page.evaluate(()=>window.calls),[{score:1861,board:1}]);
        assert.match(await value('hallNote'),/巅峰机长/);
        assert.equal(await page.locator('#publishScore').isVisible(),false);
      }
    }
    await tap('badgesTab');
    await page.locator('.earned').first().tap();
    const saved=await page.evaluate(()=>window.saved);
    assert.equal(JSON.parse(saved).pin,0);
    assert.ok(!saved.includes('nickname') && !saved.includes('test'));
    await tap('closeHall');
    assert.deepEqual(errors,[]);
    console.log('PASS',scenario);
    await page.close();
  }
}
(async()=>{
  const browser=await chromium.launch();
  try {await run(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
