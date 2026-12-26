const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function check(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const time=new Date('2026-10-04T10:00:00Z');
  await page.clock.install({time});
  await page.clock.pauseAt(new Date(+time+1000));
  await require('./range.cjs')(page);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  const step=t=>page.clock.runFor(t);
  const shot=name=>page.screenshot({path:path.resolve(__dirname,'../docs/'+name+'.jpg'),quality:93});
  await step(160);
  await page.evaluate(()=>{
    window.samplesPlayed=[];window.launchPlayed=[];window.whistles=[];
    const original=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer.duration>5)samplesPlayed.push(args[1]);
      else if (this.buffer.duration>=.4 && this.buffer.duration<.55) launchPlayed.push(this.buffer.duration);
      if (args[1]===9.6) whistles.push({rate:this.playbackRate.value,life:args[2]/this.playbackRate.value});
      return original.apply(this,args);
    };
  });
  await page.locator('#switchGun').tap({force:true});
  await page.locator('#tryAll').tap({force:true});
  await step(64);
  const rise=await page.evaluate(()=>{
    const rows=[];
    for(let id=0;id<6;id++) {
      setWeapon(id);
      for(const y of [.29,.435,.625]) {
        game.aim={x:.5,y};
        game.reload=0;
        const rest=weapon(game,10,0,0,0);
        lastShot={id,x:.5,y,born:game.time};
        const read=t=>{
          if(id===3 || id===5)game.reload=game.loadTime-t;
          const pos=weapon(game,t,0,0,0);
          const gl=id?gunLayer.getContext('webgl'):null;
          if (id && gunLayer.hidden)throw Error('No active model');
          if (gl && gl.getError())throw Error('Model failed');
          return rest.y-pos.y;
        };
        rows.push([id,y,read(0),read(kickPeak[id]),read((kickPeak[id]+recovery[id])/2),read(recovery[id])]);
      }
      game.reload=0;
    }
    return rows;
  });
  for(const [id,y,first,peak,recover,rest] of rise){
    assert.ok(first>0 && peak>first && peak>recover && recover>0 && Math.abs(rest)<.01,JSON.stringify({id,y,first,peak,recover,rest}));
  }
  console.log('Peak rise in CSS pixels:',rise.filter(r=>r[1]===.435).map(r=>r[3].toFixed(1)));
  const target=await page.evaluate(()=>{
    setWeapon(4);
    game.enemies=[];
    game.spawn(.5,.45);
    const e=game.enemies[0];
    e.tank=e.fast=false;e.dive=null;e.low=0;e.kind='normal';e.hp=2;
    const box=game.bounds(e,game.aspect);
    return [box.x*W,(box.feet-.86*box.h)*H];
  });
  await page.mouse.move(...target);
  await step(150);
  await page.mouse.down();
  await page.mouse.up();
  await step(160);
  assert.ok(await page.evaluate(()=>!!game.focus && lastShot.critical));
  await shot('focus');
  await step(154);
  await shot('critical');
  await step(134);
  await shot('helmet');
  await step(230);
  assert.ok(await page.evaluate(()=>!game.focus && game.time<.16 && !gunLayer.style.opacity));
  await page.keyboard.press('4');
  await step(64);
  const aim=await page.evaluate(()=>{
    game.enemies=[];
    game.spawn(.5,.45);
    const e=game.enemies[0];e.dive=null;e.low=0;e.tank=true;e.hp=e.max=10;
    const box=game.bounds(e,game.aspect);
    return [W*box.x,H*box.y];
  });
  await page.mouse.click(...aim);
  await step(260);
  assert.ok(await page.evaluate(()=>launchPlayed.length===1 && launchPlayed[0]>=.40 && samplesPlayed.includes(6.18) && !samplesPlayed.includes(7.5)));
  assert.ok(await page.evaluate(()=>whistles.length===1 && whistles[0].rate<.75 &&
    Math.abs(whistles[0].life+.05-game.missiles[0].life)<.001));
  await shot('flight');
  await step(142);
  assert.ok(await page.evaluate(()=>game.missiles.length===1 && !samplesPlayed.includes(7.5) &&
    !effects.some(p=>p.kind==='blast')));
  await step(144);
  assert.ok(await page.evaluate(()=>game.missiles.length===0 && effects.some(p=>p.kind==='exhaust')));
  await shot('detonation');
  await step(240);
  assert.ok(await page.evaluate(()=>effects.some(p=>p.kind==='fall' && p.enemy.tank)));
  await shot('debris');
  await step(150);
  await shot('turret');
  await page.evaluate(()=>{
    game.enemies=[];
    for (let i=0;i<3;i++) {
      game.spawn([.3,.69,.51][i],[.36,.55,.85][i]);
      const e=game.enemies[i];
      e.dive=null;e.low=1;e.fast=e.tank=false;e.kind='rifle';e.stop=.99;e.phase=i;
    }
    game.enemies[2].warning=1.4;
    game.next=3;
  });
  await page.mouse.move(358,484);
  await step(800);
  assert.ok(await page.evaluate(()=>game.enemies.filter(e=>e.low===1).length===3));
  await shot('prone');
  assert.ok(await page.evaluate(()=>!effects.some(p=>p.kind==='exhaust')));
  const clips=await page.evaluate(()=>samplesPlayed);
  console.log('Decoded sample slices played',clips);
  for (const offset of [.42,4.89,6.18,9.6,7.5,1.39]) assert.equal(clips.filter(n=>n===offset).length,1);
  assert.deepEqual(errors,[]);
  await page.close();
}
(async()=>{const browser=await chromium.launch();try{await check(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
