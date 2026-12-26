const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function compare(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5});
  const errors=[];
  page.on("console",msg=>{if(msg.text().includes("Weapon textures selected"))errors.push(msg.text())});
  page.on('pageerror',e=>errors.push(e.message));
  await require('./range.cjs')(page);
  await page.goto(pathToFileURL(path.join(__dirname,'../web/index.html')).href);
  await page.locator('#switchGun').click();
  await page.locator('#tryAll').click();
  // Use the ready state. The identical aim, background and scale let us check
  // each sprite against the original first-person view without recoil or the tutorial.
  await page.mouse.move(195,367);
  await page.addStyleTag({content:'#hint{display:none!important}'});
  const views=[];
  const angles=process.argv.includes('--angles');
  for(let shot=0;shot<(angles?15:6);shot++){
    const id=angles?1+Math.floor(shot/3):shot;
    if(angles) await page.mouse.move([30,195,360][shot%3],327);
    await page.keyboard.press(String(id+1));
    await page.waitForFunction(i=>game.gun===i && document.querySelector('#currentName').textContent===Weapons.list[i].name,id);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
    assert.equal(await page.locator('#gunView').isVisible(),id!==0);
    const view=await page.screenshot({clip:{x:0,y:386,width:390,height:458}});
    views.push(view.toString('base64'));
  }
  assert.deepEqual(errors,[]);
  const sheet=await browser.newPage({viewport:{width:1170,height:angles?2290:916}});
  await sheet.setContent('<style>*{margin:0}body{display:grid;grid-template-columns:repeat(3,390px);background:#2a1d0e}img{width:390px;height:458px}</style>'+
    views.map(v=>'<img src="data:image/png;base64,'+v+'">').join(''));
  await sheet.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
  await sheet.screenshot({path:path.join(__dirname,angles?'../docs/angles.jpg':'../docs/finishes.jpg'),quality:95});
  console.log(angles?'Five models at left, center and right.':'Six weapons in the same portrait view.');
}
(async()=>{const browser=await chromium.launch();try{await compare(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
