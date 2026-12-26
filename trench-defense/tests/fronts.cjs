const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
async function testViews(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const shot=name=>page.screenshot({path:path.join(__dirname,'../docs',name+'.png')});
  const tap=id=>page.locator('#'+id).tap({timeout:2500});
  await page.goto(url);
  await page.getByText('按住拖动',{exact:false}).waitFor({timeout:3000});
  await tap('missions');
  await shot('campaign');
  await tap('right');
  assert.equal(await page.locator('#deploy').isDisabled(),true);
  await tap('arsenal');
  await shot('arsenal');
  await tap('back');
  await page.setViewportSize({width:320,height:568});
  await tap('missions');
  await shot('compact');
  await tap('back');
  await page.setViewportSize({width:390,height:844});
  // Independent test save. No skip, debug or level-unlock path is added to the game.
  await page.addInitScript(()=>{
    const initial=Number(location.hash.slice(1));
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({errMsg:'getStorage:ok',data:JSON.stringify({v:1,legacyClears:0,stars:Array(initial).fill(3)})}),
      setStorage:async()=>({errMsg:'setStorage:ok'})
    }};
  });
  for(const [level,name] of [[11,'bridge'],[25,'depot'],[38,'snow'],[100,'final']]) {
    await page.goto('about:blank');
    await page.goto(url+'#'+(level-1));
    await page.getByText('第 '+level+' 关',{exact:true}).waitFor({timeout:3000});
    await shot(name);
  }
  await tap('missions');
  await shot('last-chapter');
  await tap('arsenal');
  await shot('late-perks');
  await tap('back');
  await tap('air');
  await page.waitForTimeout(365);
  await shot('airstrike');
  await page.waitForTimeout(720);
  assert.equal(await page.locator('#flights').innerText(),'1');
  await tap('pause');
  await tap('map');
  await tap('left');
  await page.locator('#levels button').nth(2).tap();
  await tap('deploy');
  assert.equal(await page.locator('#level').innerText(),'第 83 关');
  assert.deepEqual(errors,[]);
  console.log('Mission locks, selection, bonuses, late-stage support and chapter art passed.');
}
(async()=>{const browser=await chromium.launch();try{await testViews(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
