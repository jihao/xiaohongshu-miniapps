const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function check(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start=new Date('2026-10-04T10:00:00Z');
  await page.clock.install({time:start});
  await page.clock.pauseAt(new Date(+start+1000));
  await require('./range.cjs')(page);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  await page.clock.runFor(160);
  const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs/'+name+'.jpg'),quality:96});
  await page.locator('#switchGun').tap({force:true});
  await page.locator('#tryAll').tap({force:true});
  await page.keyboard.press('1');
  await page.clock.runFor(100);
  const variants=await page.evaluate(()=>{
    game.enemies=[];
    game.spawned=0;
    for(const [x,d] of [[.17,.65],[.5,.91],[.84,.61],[.71,.29]]) {
      game.spawn(x,d);
      const e=game.enemies.at(-1);
      Object.assign(e,{tank:false,kind:'rifle',dive:null,fast:false,low:0,warning:0});
    }
    game.aim={x:.3,y:.32};
    game.next=5;
    draw(game,elapsed);
    return game.enemies.map(e=>portrait(e));
  });
  assert.equal(new Set(variants.map(v=>JSON.stringify(v))).size,4);
  await shot('infantry');
  // Exercise all frame registrations in the game renderer at close range.
  await page.setViewportSize({width:880,height:920});
  await page.clock.runFor(40);
  await page.evaluate(()=>{
    document.querySelectorAll('body *:not(#field):not(:has(#field))').forEach(el=>el.style.display='none');
    pen.fillStyle='#827260';pen.fillRect(0,0,W,H);
    for(let row=0;row<4;row++) for(let col=0;col<6;col++){
      const e={...game.enemies[col%4],depth:1,x:.5,lane:.5,phase:col%4};
      if(row===0 || row===3) {
        if(col>=4){e.warning=1;e.id=col-4}
        e.bare=row===3;
      }else if(row===1)e.low=.1+col*.155;
      else {
        e.low=1;
        e.warning=col===2?1:col===3?.5:0;
        e.bare=col>=4;
      }
      const box=game.bounds(e,game.aspect);
      pen.save();
      pen.translate((col+.5)*W/6-box.x*W,(row+1)*H/4-box.feet*H-5);
      soldier(game,e,0);
      pen.restore();
    }
  });
  await shot('uniform');
  assert.deepEqual(errors,[]);
  console.log('Four distinct faces, six transition frames, prone and standing rifle sights, helmet removal passed render check.');
}
(async()=>{const browser=await chromium.launch();try{await check(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
