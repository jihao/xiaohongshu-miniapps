const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
const solution=[0,1,0,1,0,1,1,0,0,0,1,0,1,1,0,0,1,0,0];
const story=[4,8,14,18];
async function test(browser,w,h){
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500,reducedMotion:w===320?'reduce':'no-preference'});
  p.setDefaultTimeout(3500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(!req.url().startsWith('file:'))errors.push(req.url());});
  const click=k=>p.locator('[data-do="'+k+'"]').last().click();
  const shot=async id=>{
    if(process.env.SHOTS){
      await p.waitForTimeout(160);
      await p.screenshot({path:path.join(process.env.SHOTS,'night-'+id+w+'.png')});
    }
  };
  await p.goto(url);
  await p.evaluate(()=>document.fonts.ready);
  assert.ok(await p.locator('nav').evaluate(nav=>nav.scrollWidth<=nav.clientWidth &&
    Array.from(nav.children).every(el=>el.scrollHeight<=nav.clientHeight)));
  await shot('start');
  assert.match(await p.locator('.handover').innerText(),/别接店长/);
  assert.equal(await p.locator('.spin').count(),4);
  assert.equal(await p.locator('.rain').isVisible(),w!==320);
  await click('hint');await click('hint');
  for(const action of ['menu','rules']){
    const control=p.locator('nav [data-do="'+action+'"]');
    await control.click();
    const path=await control.locator('svg path').first().getAttribute('d');
    assert.equal(await p.locator('.bookHead h2 path').first().getAttribute('d'),path);
    await p.locator('#panel').evaluate(el=>el.scrollTop=el.scrollHeight);
    assert.ok(await p.locator('.bookHead').evaluate(el=>
      Math.abs(el.getBoundingClientRect().top-el.parentElement.getBoundingClientRect().top)<3));
    await p.locator('.bookHead .close').click();
    assert.ok(await p.locator('#shade').isHidden());
  }
  const check=async i=>{
    assert.equal(await p.locator('#shade').isVisible(),false);
    assert.equal(await p.locator('#chapter').innerText(),'第 '+String(i+1).padStart(2,'0')+' 幕 / 20');
    const size=await p.locator('#game').evaluate(g=>[g.scrollWidth-g.clientWidth,g.scrollHeight-g.clientHeight]);
    assert.equal(size[0],0);
    assert.ok(size[1]<=1,'vertical overflow '+w+' '+i+' '+size[1]);
  };
  for(let i=0;i<20;i++){
    await check(i);
    if([3,4,7,8,11,13,14,17,18,19].includes(i))await shot('step'+i);
    if(i===11){await click('rules');await shot('red');await click('close');}
    if([3,7,13,17].includes(i))assert.ok(await p.locator('.slip').isVisible());
    if(!story.includes(i)){
      await click(i===12?'pick:1':'inspect');
      if(i===12){
        await shot('rub');
        for(let j=0;j<3;j++)await click('rub');
      }
      await check(i);
      if(i===0){await click('return');await click('inspect');}
    }
    if(i===19)break;
    await click('pick:'+solution[i]);
    await check(i);
    await click('next');
  }
  await click('boat');await click('place:1');await click('place:0');await click('pick:2');await shot('end');
  await check(19);
  const title=()=>p.locator('.caption h2').textContent();
  assert.equal(await title(),'纸船靠岸');
  await click('again');await click('pick:1');assert.equal(await title(),'永远差五分钟');
  await click('again');await click('pick:0');assert.equal(await title(),'天亮了');
  await click('menu');await click('new');await click('back:0');
  assert.match(await p.locator('.handover').innerText(),/别替任何人答应/);
  for(let c of [1,0,1]){
    await click('pick:'+c);
    assert.equal(await p.locator('.tracking').isVisible(),w!==320);
    await click('next');
  }
  assert.equal(await title(),'下一班是你');
  await check(2);
  await click('write');await check(2);await shot('write');
  await click('letter:3');await check(2);
  assert.match(await p.locator('.writeLink').innerText(),/别信我写的任何话/);
  await click('menu');await shot('book');await click('rewind:1');await click('back:1');
  assert.match(await p.locator('#bag').textContent(),/0\/3/);
  await click('menu');await click('preview');await click('menu');await click('close');
  assert.deepEqual(errors,[]);
  console.log('Passed',w,h);
  await p.close();
}
async function storage(browser){
  const p=await browser.newPage({viewport:{width:390,height:844}});
  await p.addInitScript(()=>{
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000}},miniTool:{
      getWindowInfo:async()=>({windowHeight:844,safeArea:{top:24,bottom:810},menuButtons:{capsule:{bottom:64}}}),
      getStorage:async()=>({data:JSON.stringify({state:{path:[{pick:0,seen:true}],found:[]}})}),
      setStorage:async o=>{window.data=JSON.parse(o.data);return {errMsg:'setStorage:ok'};}
    }};
  });
  await p.goto(url);
  await p.waitForFunction(()=>document.querySelector('.caption h2').textContent==='退币声',null,{timeout:2500});
  assert.equal(await p.locator('body').evaluate(el=>el.style.paddingTop),'64px');
  await p.click('[data-do="pick:1"]');
  assert.equal(await p.evaluate(()=>window.data.state.path.length),2);
  await p.close();
  console.log('Mock save and resume passed');
}
async function audio(browser){
  const p=await browser.newPage({reducedMotion:'reduce'});
  p.setDefaultTimeout(3500);
  await p.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play;
    window.tracks=new Set();
    window.starts=[];
    HTMLMediaElement.prototype.play=function(){
      window.tracks.add(this);
      window.starts.push(this.src.split('/').pop());
      if(this.loop && window.blockMusic)return Promise.reject(new Error('blocked'));
      return play.call(this);
    };
  });
  const click=k=>p.locator('[data-do="'+k+'"]').last().click();
  const playing=async names=>{
    await p.waitForFunction(expected=>{
      const tracks=Array.from(window.tracks).filter(t=>!t.paused);
      return tracks.length===expected.length && tracks.every(t=>
        !t.error && t.currentTime>0 && expected.includes(t.src.split('/').pop()));
    },names);
  };
  await p.goto(url);
  assert.deepEqual(await p.evaluate(()=>window.starts),[]);
  const status=value=>p.waitForSelector('#musicToggle[data-status="'+value+'"]');
  await status('ready');
  await p.evaluate(()=>window.blockMusic=true);
  await click('score');await status('retry');await playing([]);
  await p.evaluate(()=>window.blockMusic=false);
  await click('score');await status('playing');await playing(['night.mp3']);
  assert.ok(await p.locator('#shade').isHidden());
  await click('score');await status('off');await playing([]);
  await click('score');await playing(['night.mp3']);
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await playing([]);
  await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')));await playing(['night.mp3']);
  await p.reload();
  await click('menu');await playing(['night.mp3']);
  await click('music');await playing([]);
  await click('close');
  for(let i=0;i<11;i++){
    if(i===9)await playing(['knocks.mp3']);
    if(i===10)await playing(['echo.mp3']);
    await click('pick:'+solution[i]);await click('next');
  }
  await playing(['manager.mp3']);
  await click('score');await playing(['night.mp3','manager.mp3']);
  const volume=()=>p.evaluate(()=>Array.from(window.tracks).find(a=>a.loop).volume);
  assert.ok(await volume()<.5);
  await click('score');await playing(['manager.mp3']);
  await click('inspect');await click('return');
  assert.equal(await p.evaluate(()=>window.starts.filter(x=>x==='manager.mp3').length),1);
  await click('replay');await playing(['manager.mp3']);
  assert.equal(await p.evaluate(()=>window.starts.filter(x=>x==='manager.mp3').length),2);
  await click('menu');await click('sound');await playing([]);await status('muted');
  await click('close');await click('replay');await playing([]);
  await click('menu');await click('sound');await click('close');
  await click('pick:1');await playing(['shift.mp3']);
  await click('next');await playing([]);
  await click('inspect');await click('rub');await playing(['pencil.mp3']);
  await click('rub');await click('rub');
  await click('pick:1');await click('next');await click('pick:1');await playing(['echo.mp3']);await click('next');await click('pick:0');await click('next');await playing(['rain.mp3']);
  await click('pick:0');await click('next');await playing(['message.mp3']);
  await click('pick:1');await playing(['street.mp3']);
  await click('next');for(const n of [0,1]){await click('pick:'+n);await click('next');}await playing(['door.mp3']);
  await click('menu');await click('rewind:0');await click('back:0');await playing([]);
  await click('score');await playing(['night.mp3']);
  await click('menu');await click('sound');await click('close');await status('muted');
  await click('score');await status('playing');await playing(['night.mp3']);
  await p.close();
  console.log('Audio playback, replay, mute and rewind passed');
}
(async()=>{
 const b=await chromium.launch();
 try{await Promise.all([test(b,320,568),test(b,390,844),test(b,1440,900),storage(b),audio(b)]);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
