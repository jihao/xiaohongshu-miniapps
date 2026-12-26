const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
async function play(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  const start=new Date('2026-10-04T10:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await page.goto(url);
  const advance=ms=>page.clock.runFor(ms);
  const shot=name=>page.screenshot({path:path.join(__dirname,'../docs',name+'.png')});
  const tap=async id=>{await page.locator('#'+id).tap({force:true});await advance(48)};
  await advance(128);
  await tap('switchGun');
  await shot('weapons');
  await page.setViewportSize({width:320,height:568});
  await advance(32);
  await page.screenshot({path:'/private/tmp/locker-small.png'});
  await page.setViewportSize({width:390,height:844});
  await advance(32);
  assert.equal(await page.locator('#tryAll,#tryDrop').count(),0);
  assert.equal(await page.locator('.gunTile.locked').count(),5);
  for (const id of [1,2,3,4,5]) {
    await tap('weapon'+id);
    assert.ok(await page.locator('#locker').isVisible());
    assert.match(await page.locator('#gunDetails').innerText(),/守住第/);
  }
  await tap('weapon0');
  for (const key of ['2','3','4','5','6']) await page.keyboard.press(key);
  assert.deepEqual(await page.evaluate(()=>[game.gun,game.practice,game.time]),[0,false,0]);
  await require('./range.cjs')(page);
  await page.reload();
  await advance(128);
  await page.touchscreen.tap(82,375);
  await advance(80);
  const state=()=>page.evaluate(()=>[game.ammo,game.gun,game.hp,game.kills,stars.length]);
  const saved=await state();
  const names=['maxim','light','heavy','rockets','scope','cannon'];
  for(const id of [3,1,4,2,0,5]) {
    await tap('switchGun');
    await tap('tryAll');
    await page.keyboard.press(String(id+1));
    await advance(48);
    assert.equal(await page.evaluate(()=>game.practice && game.gun),id);
    const target=await page.evaluate(()=>{
      const e=game.enemies.find(e=>Math.abs(e.x-.5)<.075);
      const b=game.bounds(e,game.aspect);
      return [b.x*W,b.y*H];
    });
    await page.mouse.move(...target);
    await page.mouse.down();
    await advance([44,108,56,265,112,78][id]);
    await shot(names[id]);
    if(id===0) await advance(112);
    if(id===3 || id===5) {
      // Hold through two automatic reloads, then release during the third.
      await advance(id===3?1510:2100);
      assert.equal(await page.evaluate(()=>game.shots),3);
    }
    await page.mouse.up();
    await advance(1100);
    if(id===3 || id===5) assert.deepEqual(await page.evaluate(()=>[game.shots,game.ammo]),[3,1]);
    assert.ok(await page.evaluate(()=>game.kills>=1),names[id]);
    await tap('missions');
    assert.deepEqual(await state(),saved);
  }
  await page.close();
  await milestones(browser,errors);
}
async function milestones(browser,errors) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  const advance=ms=>page.clock.runFor(ms);
  const tap=async id=>{await page.locator('#'+id).tap({force:true});await advance(48)};
  await page.clock.install({time:new Date('2026-10-04T10:00:00Z')});
  await page.clock.pauseAt(new Date('2026-10-04T10:00:01Z'));
  // Load an independent campaign at each milestone. Play through to the
  // results with the same simulation as the UI, then use the actual next button.
  await page.addInitScript(()=>{
    const cleared=Number(location.hash.slice(1));
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:JSON.stringify({v:1,legacyClears:0,stars:Array(cleared).fill(3)})}),
      setStorage:async()=>({errMsg:'setStorage:ok'})
    }};
  });
  for(const [level,gun] of [[1,1],[4,3],[12,4],[20,2],[45,5]]){
    await page.goto('about:blank');
    await page.goto(url+'#'+(level-1));
    await advance(128);
    const result=await page.evaluate(()=>{
      const b=game;
      for(let i=0;i<7200 && (b.playable()||b.mode==='rest');i++){
        if (b.mode==='rest' && !b.rest) b.choose(b.options[2]);
        if (i%10===0) {
          const e=b.enemies.slice().sort((a,z)=>z.depth-a.depth)[0];
          if(e){
            b.aim=b.bounds(e,b.aspect);
            if(b.planes && b.enemies.length>4)b.airstrike();
            if(!b.flight && b.canArm() && b.enemies.length>=4){b.armed=true;b.toss()}
            b.press();
          } else b.firing=false;
        }
        // Advance close-ups as the rendering loop does, or the wave never ends.
        b.step(Impact.advance(b,1/60));
      }
      ui();
      return [b.m.level,b.mode];
    });
    assert.deepEqual(result,[level,'win']);
    await advance(64);
    assert.ok((await page.locator('#tip').innerText()).includes(await page.evaluate(g=>Weapons.list[g].name,gun)));
    assert.ok(await page.locator('#nextGoal').isVisible());
    await tap('resume');
    assert.deepEqual(await page.evaluate(()=>[game.m.level,game.gun]),[level+1,gun]);
    await page.reload();
    await advance(128);
    await tap('switchGun');
    await tap('weapon'+gun);
    assert.ok(await page.locator('#locker').isVisible());
    await tap('closeLocker');
    await page.keyboard.press(String(gun+1));
    assert.ok(await page.evaluate(gun=>!game.practice && game.gun!==gun,gun));
    assert.equal(await page.evaluate(()=>game.m.level),level);
  }
  assert.deepEqual(errors,[]);
  console.log('Six weapon forms, locker, trial, suspend and restore, unlocks passed.');
}
(async()=>{const browser=await chromium.launch();try {await play(browser)}finally{await browser.close()}})().catch(err=>{console.error(err);process.exitCode=1});
