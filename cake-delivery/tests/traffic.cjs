const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const movie=process.argv.includes('--movie');
(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:movie?2:1,hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      let now=0,n=0;
      const frames=new Map();
      window.requestAnimationFrame=f=>{frames.set(++n,f);return n;};
      window.cancelAnimationFrame=id=>frames.delete(id);
      window.tick=()=>{
        now+=50;
        const callbacks=[...frames.values()];
        frames.clear();
        callbacks.forEach(f=>f(now));
        const s=window.observed;
        return s && {d:s.d,hits:s.crashes,x:s.x,car:s.oncoming,passed:s.passed};
      };
    });
    await require('./saved-orders.cjs')(p,[3,6]);
    await p.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    await p.evaluate(()=>{
      const step=Drive.step;
      Drive.step=(s,...args)=>{step(s,...args);window.observed=s;};
    });
    const cdp=await p.context().newCDPSession(p);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
    const click=(sel,n=0)=>p.locator(sel).nth(n).click({force:true,timeout:3000});
    const shot=name=>p.screenshot({path:path.resolve(__dirname,'../docs',name+'.jpg'),quality:95});
    async function frame(count=1) {
      if(!movie)return;
      const jpg=await p.screenshot({type:'jpeg',quality:93});
      while(count--)process.stdout.write(jpg);
    }
    const advance=()=>p.evaluate(()=>tick());
    await click('#help');
    await shot('guide');
    await p.setViewportSize({width:320,height:568});
    await p.waitForFunction(()=>document.querySelector('main').offsetHeight===568,null,{polling:25,timeout:3000});
    await shot('guide-small');
    assert.ok(await p.locator('#guide .paper').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight && e.getBoundingClientRect().top>=0));
    await click('#gotIt');
    await p.setViewportSize({width:390,height:844});
    await p.waitForFunction(()=>document.querySelector('main').offsetHeight===844,null,{polling:25,timeout:3000});
    await click('#orders'); await click('.order',3);
    await frame(18);
    await click('#action');
    let s,drag=false;
    const shots=new Set();
    async function once(name) {
      if(!shots.has(name)){shots.add(name);await shot(name);}
    }
    for(let i=0;i<170;i++) {
      s=await advance();
      if(s && s.d>21 && s.d<50 && !drag) {
        drag=true;
        await touch('touchStart',195,744);
        await touch('touchMove',159,780);
      }
      if(s && s.d>29) await once('works-approach');
      if(s && s.d>36) await once('works');
      if(s && s.d>44) await once('cones');
      if(s && s.d>50 && drag) {await touch('touchEnd');drag=false;}
      await frame();
      if(s && s.d>56)break;
    }
    assert.ok(s.d>56 && Math.abs(s.x)<.1);
    assert.equal(s.hits,0);
    await click('#pause');await click('#reset');
    await click('#orders');await click('#tabs button',1);await click('.order',1);
    await frame(18);await click('#action');
    for(let i=0;i<120;i++) {
      s=await advance();
      if(s && s.car && s.car.distance<10)await once('traffic-approach');
      if(s && s.car && s.car.distance<2.5)await once('traffic');
      if(s && s.car && s.car.distance<-.5)await once('passing');
      await frame();
      if(s && s.passed===1)break;
    }
    assert.equal(s.passed,1);
    assert.equal(s.hits,0);
    if(!movie) {
      await click('#pause');await click('#reset');await click('#action');
      await p.keyboard.down('ArrowLeft');
      for(let i=0;i<70;i++){
        s=await advance();
        if(s && s.car && s.car.distance<18 && !shots.has('warning')){
          await once('warning');await click('#pause');
          for(let j=0;j<20;j++) assert.deepEqual(await advance(),s);
          await click('#action');await p.keyboard.up('ArrowLeft');await p.keyboard.down('ArrowLeft');
        }
        if(s && s.hits)break;
      }
      assert.ok(shots.has('warning'));
      assert.equal(s.hits,1);
      await shot('scrape');
    }
    assert.deepEqual(errors,[]);
    console.error('Touch detour, passing, and guide passed.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
