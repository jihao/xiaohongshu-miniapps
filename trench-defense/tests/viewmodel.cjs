const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
async function verify(browser,available){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(!available)await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl'?null:original.call(this,type,...args);
    };
  });
  await page.addInitScript(()=>{
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:JSON.stringify({v:1,legacyClears:0,stars:Array(20).fill(3)})}),
      setStorage:async()=>({errMsg:'setStorage:ok'})
    }};
  });
  await page.goto(url);
  const tap=id=>page.locator('#'+id).tap();
  await tap('switchGun');
  await tap('weapon1');
  const gun=page.locator('#gunView');
  assert.equal(await gun.isVisible(),available);
  await page.touchscreen.tap(82,375);
  await page.waitForFunction(()=>game.shots===1);
  if(available){
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>document.getElementById('gunView').width===1266);
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>document.getElementById('gunView').width===585);
    await gun.evaluate(canvas=>{
      const gl=canvas.getContext('webgl');
      if(gl.getError()!==gl.NO_ERROR)throw new Error('GPU error');
      gl.getExtension('WEBGL_lose_context').loseContext();
    });
    await gun.waitFor({state:'hidden',timeout:3000});
  }
  assert.deepEqual(await page.evaluate(()=>[game.gun,game.ammo,game.shots,game.mode]),[1,29,1,'play']);
  await page.waitForFunction(()=>game.cooldown===0);
  await page.touchscreen.tap(162,320);
  await page.waitForFunction(()=>game.shots===2);
  await tap('switchGun');
  await tap('weapon2');
  assert.equal(await gun.isVisible(),false);
  assert.equal(await page.locator('#currentName').innerText(),'M2 重机枪');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(available?'Resize and context loss preserved the active magazine and battle.':'WebGL unavailable, sprite fallback still fires and changes weapons.');
}
(async()=>{const browser=await chromium.launch();try{await verify(browser,true);await verify(browser,false)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
