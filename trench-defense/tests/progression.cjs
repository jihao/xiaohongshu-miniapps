const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const tap=id=>page.locator('#'+id).tap({timeout:3000});
    const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs/'+name+'.png')});
    await page.addInitScript(()=>{
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async()=>({data:window.slot||decodeURIComponent(location.hash.slice(1))}),
        setStorage:async({data})=>{window.slot=data;return {errMsg:'setStorage:ok'}}
      }};
    });
    const open=async data=>{
      await page.goto('about:blank');
      await page.goto(url+'#'+encodeURIComponent(JSON.stringify(data)));
      await page.waitForFunction(()=>loaded);
    };
    const owned=()=>page.evaluate(()=>Weapons.list.map((_,i)=>game.available(i)));
    const clear=async()=>page.evaluate(async()=>{
      game.mode='win';game.drop=1;game.kills=30;game.peak=6;game.hp=98;
      ui();await pending;return JSON.parse(window.slot);
    });
    const slot=n=>({v:1,stars:Array(n).fill(3)});
    await open(slot(10));
    assert.ok((await owned()).every(Boolean));
    await open({...slot(10),legacyClears:0});
    assert.deepEqual(await owned(),[true,true,false,true,false,false]);
    await open(slot(2));
    assert.deepEqual(await owned(),[true,true,false,true,false,false]);
    let saved=await clear();
    assert.equal(saved.legacyClears,2);
    await open(saved);
    saved=await clear();
    assert.ok(!(await page.locator('#tip').innerText()).includes('火箭筒'));
    await open(saved);
    assert.deepEqual(await owned(),[true,true,false,true,false,false]);
    await open({...slot(62),legacyClears:0});
    await tap('missions');
    await page.locator('#levels button').nth(4).tap();
    assert.match(await page.locator('#brief').innerText(),/燃烧火箭弹/);
    await shot('goals');
    await tap('arsenal');
    await shot('upcoming');
    await tap('back');
    await clear();
    assert.match(await page.locator('#goalName').innerText(),/燃烧火箭弹/);
    assert.equal(await page.locator('#goalLeft').innerText(),'还差 2 关');
    await shot('next-goal');
    await open({...slot(65),legacyClears:0});
    await tap('switchGun');await tap('weapon3');
    await page.touchscreen.tap(185,340);
    await page.waitForFunction(()=>game.fires.length>0);
    await page.waitForTimeout(550);
    await shot('rocket-upgrade');
    await open({...slot(99),legacyClears:0});
    await clear();
    assert.ok(await page.locator('#nextGoal').isHidden());
    assert.deepEqual(errors,[]);
    console.log('新旧存档分流、旧枪保留、后期奖励预告、燃烧区、百关结算通过');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
