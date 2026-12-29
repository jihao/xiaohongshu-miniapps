const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function run(browser){
  const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(4500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Serve the exact web files from a same-origin fixture. No host calls.
  await p.route('https://laundry.test/**',r=>{
    const name=new URL(r.request().url()).pathname.slice(1);
    if(!/^(audio\/)?[\w.-]+$/.test(name))return r.abort();
    return name==='favicon.ico'?r.fulfill({status:204}):r.fulfill({path:path.join(__dirname,'../web',name)});
  });
  await p.addInitScript(()=>{
    window.sent=[];
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
      getStorage:async()=>({data:localStorage.getItem('save')}),
      setStorage:async o=>{localStorage.setItem('save',o.data);return {errMsg:'setStorage:ok'};},
      share:async options=>{window.sent.push(options);},
      saveMediaToPhotosAlbum:async options=>{
        window.sent.push(options);
        return {results:[{errCode:window.deny?15101:0}]};
      }
    }};
  });
  const click=k=>p.locator('[data-do="'+k+'"]').last().click();
  const ready=async()=>{
    await p.waitForSelector('#prints [data-do=printSave]');
    assert.ok(await p.locator('#prints').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  };
  const shot=async name=>{
    if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
  };
  await p.goto('https://laundry.test/index.html');
  assert.equal(await p.locator('.drum').count(),1);
  await click('menu');await click('preview');await ready();
  await shot('question320');
  const cards=await p.evaluate(async()=>{
    const canvas=document.querySelector('#prints canvas');
    const result=[];
    for(let i=0;i<window.cases.levels.length;i++){
      await window.laundryCards.draw(canvas,i);
      result.push(canvas.toDataURL('image/jpeg').length);
    }
    return result;
  });
  assert.equal(cards.length,20);
  assert.ok(cards.every(n=>n>25000));
  await click('menu');await click('close');
  for(const [i,n] of [1,0,1].entries()){
    await click('pick:'+n);
    assert.equal(await p.locator('.ghost').count(),i+1);
    if(i===0)await shot('reflection');
    if(i===2)assert.ok(await p.locator('.inside .hud').isVisible());
    await click('next');
  }
  await click('report');await ready();await shot('report320');
  await p.evaluate(()=>document.querySelector('[data-do=printSave]').click());
  assert.deepEqual(await p.evaluate(()=>window.sent),[]);
  await click('printShare');await click('invite');await click('printSave');
  await p.waitForSelector('#prints [role=status]:has-text("已保存")');
  const sent=await p.evaluate(()=>window.sent);
  assert.equal(sent[0].type,'image');
  assert.ok(sent[0].image_resource.startsWith('data:image/jpeg;base64,'));
  assert.deepEqual(sent[1],{type:'card'});
  assert.equal(sent[2].items[0].filePath,sent[0].image_resource);
  await p.evaluate(()=>window.deny=true);
  await click('printSave');
  await p.waitForSelector('#prints [role=status]:has-text("未保存")');
  await click('switchPrint');await ready();await click('printShare');
  assert.ok(await p.evaluate(()=>window.sent[4].image_resource!==window.sent[0].image_resource));
  await click('leavePrint');await p.reload();
  await click('report');await ready();
  assert.match(await p.locator('canvas').getAttribute('aria-label'),/洗衣店的新员工.*00:53.*拉开滚筒门.*幽灵 3/);
  await click('leavePrint');await click('again');
  assert.equal(await p.locator('.ghost').count(),2);
  await click('pick:1');await click('next');await click('new');await click('back:0');
  assert.match(await p.locator('#script').innerText(),/上一班/);
  const titles=await p.evaluate(async()=>{
    const {fresh,choose}=window.night;
    const route=[0,1,0,1,1,1,1,0,0,0,1,0,1,1,0,0,1,0,1];
    const examples=[[2],[0],[1],[2,0],[0,0,1],[0,5,6],[2,0,1],[0,0]];
    const labels=[];
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1440;
    document.body.appendChild(canvas);
    for(const [last,...bad] of examples){
      const s=fresh();
      route.forEach((pick,i)=>{
        s.observed=window.cases.levels[i].kind==='shift';
        if(!choose(s,bad.includes(i)?1-pick:pick))throw new Error('Invalid test run');
      });
      s.placed=0;
      if(!choose(s,last))throw new Error('Invalid test ending');
      const [title,reading,moment,question]=window.laundryCards.verdict(s);
      if(!reading || !question.endsWith('？') || !moment.includes('「'))throw new Error('Missing personality details');
      const at=window.cases.levels.findIndex(l=>moment.startsWith(l.time));
      if(at===-1 || !moment.includes(window.cases.levels[at].choices[s.path[at].pick][0]))throw new Error('Report references the wrong action');
      await window.laundryCards.draw(canvas,19,s,{seconds:600,seen:16});
      labels.push(title);
    }
    canvas.remove();
    return labels;
  });
  assert.deepEqual(titles,['天选夜班人','清醒的幸存者','永远的夜班员工','纸船护送员','命硬的打工人','善良的笨蛋','命硬的打工人','擦肩而过的人']);
  await p.evaluate(()=>{
    const sdk=window.xhs.miniTool;
    delete sdk.saveMediaToPhotosAlbum;
    sdk.saveImageToPhotosAlbum=async ({filePath})=>{window.sent.push(filePath);return {errMsg:'saveImageToPhotosAlbum:ok'};};
    window.sent=[];
  });
  await click('menu');await click('preview');await ready();
  assert.equal(await p.evaluate(()=>window.sent.length),0);
  await click('printSave');
  await p.waitForSelector('#prints [role=status]:has-text("已保存")');
  assert.ok(await p.evaluate(()=>window.sent.length===1 && window.sent[0].startsWith('data:image/jpeg;base64,')));
  assert.deepEqual(errors,[]);
  await p.close();
}
async function desktop(browser){
  const p=await browser.newPage({acceptDownloads:true});
  p.setDefaultTimeout(4000);
  await p.goto(pathToFileURL(path.join(__dirname,'../play.html')).href);
  await p.locator('nav [data-do=menu]').click();await p.click('[data-do=preview]');
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-do=printSave]')]);
  assert.ok(require('node:fs').statSync(await download.path()).size>25000);
  assert.equal(await p.locator('[data-do=invite]').count(),0);
  await p.close();
}
(async()=>{
  const browser=await chromium.launch();
  try{await Promise.all([run(browser),desktop(browser)]);}
  finally{await browser.close();}
  console.log('20 cards, ending titles, 3 ghost stages, save, sharing payloads, album denial, desktop download passed');
})().catch(e=>{console.error(e);process.exit(1);});
