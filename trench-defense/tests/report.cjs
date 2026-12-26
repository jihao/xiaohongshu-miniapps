const {chromium}=require('playwright');
const assert=require('node:assert/strict');

const fs=require('node:fs');
const path=require('node:path');
const url='https://trench.test/index.html';
const output=name=>path.resolve(__dirname,'../docs',name);
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    await page.route('https://trench.test/*',route=>route.fulfill({path:path.resolve(__dirname,'../web',path.basename(route.request().url()))}));
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    const tap=async id=>page.locator('#'+id).tap({timeout:3500});
    await page.addInitScript(()=>{
      window.calls=[];
      window.saved=JSON.stringify({v:1,stars:[3,2],supplies:[6,7]});
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async()=>({data:saved}),
        setStorage:async({data})=>{saved=data;return {errMsg:'setStorage:ok'}},
        getRankList:async()=>({data:[{rank:1,nickname:'守卫者',score:3456}]}),
        getMyRank:async()=>({status:'NOT_PARTICIPATING'}),
        submitScore:async p=>{calls.push(p);return {score:p.score}},
        writeTempFile:async({data})=>{calls.push(data.slice(0,16));return {filePath:'local.jpg'}},
        saveImageToPhotosAlbum:async p=>{calls.push(p.filePath);return {errMsg:'saveImageToPhotosAlbum:ok'}},
        share:async p=>{calls.push([p.type,p.image_resource===document.getElementById('reportImage').src]);throw {errCode:15502}}
      }};
    });
    await page.goto(url);
    await page.waitForFunction(()=>loaded);
    await tap('missions');await tap('bookRanks');
    assert.equal(await page.locator('#rankRows button').count(),0);
    await tap('closeRanks');await tap('back');
    await page.evaluate(()=>{
      game.mode='win';game.hp=94;game.drop=3;game.kills=game.m.waves.reduce((a,b)=>a+b);
      game.shots=130;game.hits=78;game.peak=17;ui();
    });
    await page.screenshot({path:output('report-result.png')});
    await tap('makePoster');
    const image=page.locator('#reportImage');
    await image.waitFor({timeout:3000});
    await image.evaluate(el=>el.decode());
    assert.deepEqual(await image.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[900,1200]);
    fs.writeFileSync(output('report.jpg'),Buffer.from((await image.getAttribute('src')).split(',')[1],'base64'));
    assert.deepEqual(await page.evaluate(()=>calls),[]);
    await tap('savePoster');await tap('sharePoster');
    assert.deepEqual(await page.evaluate(()=>calls),['data:image/jpeg;','local.jpg',['image',true]]);
    assert.match(await page.locator('#posterStatus').innerText(),/未完成/);
    await page.evaluate(()=>xhs.miniTool.saveImageToPhotosAlbum=async()=>{throw Error('blocked')});
    await tap('savePoster');
    assert.match(await page.locator('#posterStatus').innerText(),/权限/);
    for(const [width,height] of [[320,568],[667,320],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(100);
      const box=await image.boundingBox();
      assert.ok(box.x>=0 && box.x+box.width<=width && box.y>=0 && box.y+box.height<=height,JSON.stringify(box));
      await page.screenshot({path:'/private/tmp/trench-report-'+width+'.png'});
    }
    await tap('closePoster');await tap('ranks');
    await page.screenshot({path:output('report-ranks.png')});
    assert.equal(await page.locator('#rankRows button').count(),1);
    await tap('publicRanks');
    await tap('sendBest');
    assert.deepEqual(await page.evaluate(()=>calls.at(-1)),{board:1,score:1300+94*5+52*10+17*20});
    assert.ok(await page.locator('#sendBest').isHidden());
    assert.ok(!await page.evaluate(()=>saved.includes('守卫者')));
    await tap('localRanks');await page.locator('#rankRows button').first().tap();await tap('closePoster');
    await tap('closeRanks');
    await tap('resume');
    assert.equal(await page.evaluate(()=>game.m.level),4);
    await page.evaluate(()=>{game.hp=0;game.gun=3;game.mode='loss';game.kills=8;game.peak=3;ui()});
    await tap('makePoster');
    assert.ok((await image.getAttribute('src')).length>20000);
    await tap('closePoster');
    const save=await page.evaluate(async()=>{await pending;return JSON.parse(saved)});
    assert.deepEqual(save.stars,[3,2,3]);
    assert.deepEqual(save.supplies,[6,7,3]);
    assert.equal(save.reports.length,2);
    await page.addInitScript(s=>{window.saved=JSON.stringify(s);window.xhs.miniTool.getRankList=async()=>{throw {errCode:1005}}},save);
    await page.reload();await page.waitForFunction(()=>loaded);
    await tap('missions');await tap('bookRanks');await tap('publicRanks');
    await page.locator('#publicRanks').waitFor({state:'hidden',timeout:2000});
    assert.equal(await page.locator('#rankRows button').count(),2);
    assert.deepEqual(errors,[]);
    // File URLs may taint canvas exports when drawing local game textures.
    const local=await browser.newPage({viewport:{width:320,height:568},hasTouch:true});
    await local.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    await local.waitForFunction(()=>loaded);
    await local.evaluate(()=>{game.mode='loss';game.hp=0;game.kills=4;game.peak=2;ui()});
    await local.locator('#makePoster').tap({timeout:3000});
    assert.equal(await local.locator('#reportImage').evaluate(async el=>{await el.decode();return el.naturalWidth}),900);
    assert.ok(await local.locator('#sharePoster').isHidden());
    assert.ok(await local.locator('#savePoster').isHidden());
    console.log('战绩存取、榜单、900×1200 战报、横竖屏、分享取消和权限降级通过');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
