// Exercise the complete keyboard flow with real physics and a controlled frame clock.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    let now=0,serial=0;
    const frames=new Map();
    window.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial;};
    window.cancelAnimationFrame=id=>frames.delete(id);
    window.frame=()=>{
      now+=80;
      const callbacks=Array.from(frames.values());
      frames.clear();
      callbacks.forEach(fn=>fn(now));
    };
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  await page.evaluate(()=>{
    const step=Drive.step;
    Drive.step=(s,...args)=>{step(s,...args);window.observed=s;};
    document.getElementById('music').click();
    document.getElementById('sound').click();
  });
  const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs',name+'.jpg'),quality:94});
  for(let i=0;i<20;i++){
    const result=await page.evaluate(i=>{
      const el=id=>document.getElementById(id);
      const mode=()=>el('game').dataset.mode;
      if(mode()!=='ready') throw Error('Cannot start '+i);
      el('orders').click();
      const choices=[...document.querySelectorAll('.order')];
      if(choices.filter(b=>!b.disabled).length!==i%5+1)throw Error('Unexpected access at '+i);
      if(i%5<4) {
        choices[i%5+1].click();
        if(mode()!=='orders')throw Error('Skipped level at '+i);
      }
      choices[i%5].click();
      el('action').click();
      if(el('status').textContent!=='第 '+(i+1)+'/20 关')throw Error('Wrong level label at '+i);
      const down=new Set();
      function set(key,on) {
        if(!!on===down.has(key)) return;
        window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key}));
        if(on) down.add(key); else down.delete(key);
      }
      window.observed=null;
      for(let j=0;j<680 && mode()!=='arrived';j++){
        if(mode()==='fork') {
          down.clear();
          el('routes').children[i===19?1:0].click();
        }
        const s=window.observed;
        if(s){
          const r=s.route.find(e=>e.end>s.d);
          const fast=r && r.kind==='gate';
          const brake=r && !fast && r.start-s.d<(s.chapter===2?22:16);
          set('ArrowUp',fast);set('ArrowDown',brake);
          set('ArrowRight',brake && r.dir===1);set('ArrowLeft',brake && r.dir===-1);
        }
        window.frame();
      }
      if(mode()!=='arrived'||window.observed.level!==i) throw Error('Incomplete '+i);
      el('action').click();
      for(let j=0;j<28;j++) window.frame();
      if(mode()!=='receipt'||el('next').hidden) throw Error('Missing receipt '+i);
      return Drive.result(window.observed);
    },i);
    assert.equal(result.stars,5,'Order '+(i+1)+' score '+result.score);
    const unlock=page.locator('#unlock');
    assert.equal(await unlock.isVisible(),[1,4,8,12,16,19].includes(i));
    if(await unlock.isVisible()){
      if(i===1) {await page.waitForTimeout(1350);await shot('unlocked');}
      await page.locator('#dismiss').click({force:true});
    }
    if(i===19){
      await shot('final');
      await page.locator('#card').evaluate(e=>e.click());
      await shot('final-card');
      await page.locator('#closeCard').evaluate(e=>e.click());
    }
    await page.locator('#next').evaluate(e=>e.click());
  }
  await page.locator('#badge').evaluate(e=>e.click());
  assert.match(await page.locator('#summary').innerText(),/100 \/ 100/);
  await shot('complete');
  assert.deepEqual(errors,[]);
  console.log('All 20 orders in sequence via keyboard, all 100 stars and completion view passed.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
