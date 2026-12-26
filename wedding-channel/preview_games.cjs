// Mobile input on the packaged game. Storage mirrors the mini tool API.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,process.env.WEDDING_WEB||'web','index.html')).href;
const out=process.env.WEDDING_SHOTS||require('node:fs').mkdtempSync(require('node:os').tmpdir()+'/wedding-games-');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.setDefaultTimeout(3200);
    await page.addInitScript(()=>{
      const cache={};
      window.state=()=>JSON.parse(cache['wedding.channel.1']||'{}');
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async({key})=>({data:cache[key]}),
        setStorage:async({key,data})=>{cache[key]=data;return {errMsg:'setStorage:ok'}}
      }};
      // Observe the actual Chrome audio graph, without replacing the audio engine.
      window.notes=[];window.peak=0;
      const create=AudioContext.prototype.createGain;
      AudioContext.prototype.createGain=function(){
        const gain=create.call(this);
        if(!window.meter){
          const meter=window.meter=this.createAnalyser(),samples=new Float32Array(2048);
          gain.connect(meter);
          const observe=()=>{
            meter.getFloatTimeDomainData(samples);
            window.peak=Math.max(window.peak,...samples);
            requestAnimationFrame(observe);
          };
          observe();
        }
        return gain;
      };
      const start=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(t){
        notes.push(this.frequency.value);
        return start.call(this,t);
      };
      Math.random=()=>0;
    });
    await page.goto(url);
    assert.match(await page.title(),/婚礼请关麦/);
    assert.match(await page.locator('#surface').innerText(),/开始故事/);
    assert.equal(await page.locator('vite-error-overlay,nextjs-portal').count(),0);
    const state=()=>page.evaluate(()=>window.state());
    const el=a=>page.locator('[data-act="'+a+'"]:visible').last();
    const tap=a=>el(a).tap();
    const shot=name=>page.screenshot({path:path.join(out,name+'.png')});
    const walk=async s=>{
      for(const d of s){
        if(await el('skip').count())await tap('skip');
        await tap('pick:'+(d-1));
      }
      if(!await page.locator('.has-game').count() && await el('skip').count())await tap('skip');
    };
    const client=await page.context().newCDPSession(page);
    const dispatch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    const press=async selector=>{
      const r=await page.locator(selector).boundingBox();
      await dispatch('touchStart',r.x+r.width/2,r.y+r.height/2);
      return r;
    };
    const release=()=>dispatch('touchEnd');
    const click=selector=>page.locator(selector).tap();
    const choose=async i=>{await page.locator('.flirt').nth(i).tap();if(await el('quit').count())await tap('quit');};
    const bid=async digits=>{for(const n of digits){if(!await page.locator('.bids').count())break;await page.locator('.bids button').nth(n-1).tap();}};
    const help=()=>click('.tools button:nth-child(2)');
    const undo=()=>click('.tools button:first-child');
    const solve=async dance=>{
      for(let i=0;i<12 && !await page.locator('.flirt').count();i++){
        if(!dance||!i)await help();
        if(dance)await click('.arrows .lit');
        else {
          await page.locator('.suggest').first().tap();
          await page.locator('.suggest').last().tap();
        }
      }
      assert.equal(await page.locator('.flirt').count(),2);
    };
    await tap('arcade');await tap('mate:6');await shot('games');
    await tap('practice:soda');await shot('auction');await bid('12345');
    assert.match(await page.locator('.round h2').innerText(),/他赢了/);
    await tap('again');await click('.peek');
    assert.match(await page.locator('.last').innerText(),/唇边/);
    await bid('23451');await choose(1);
    for(const [width,height] of [[320,568],[390,844]]){
      await page.setViewportSize({width,height});
      for(const key of ['horn','night']){
        await tap('practice:'+key);await shot(key+width);
        const title=await page.locator('.head h2').boundingBox();
        const audioBtn=await page.locator('.head .sound').boundingBox();
        assert(audioBtn.x>=title.x+title.width);
        const b=await page.locator('.tools').boundingBox();assert(b.y+b.height<=height+1);
        await tap('quit');
      }
    }
    // Complete both puzzles without hints as well, using only the visible controls.
    await tap('practice:horn');
    for(const seat of [0,3,0,5,1,2])await page.locator('.seats button').nth(seat).tap();
    await choose(1);
    await tap('practice:night');
    for(const step of [1,3,1,0,1,2,0,2])await page.locator('.arrows button').nth(step).tap();
    await choose(0);
    await tap('practice:bell');await tap('begin');
    for(let n=0;n<2;n++){
      await page.waitForSelector('.watch.phase0');
      await press('.hold');await page.waitForSelector('.watch.phase2');await release();
    }
    await page.waitForSelector('.round h2');
    assert.match(await page.locator('.round h2').innerText(),/打断/);
    await tap('again');await tap('begin');await tap('quit');
    await tap('close');assert.deepEqual(await state(),{});
    await page.waitForFunction(()=>window.peak>0);
    const count=await page.evaluate(()=>notes.length);
    await tap('sound');assert.equal((await state()).muted,true);
    await tap('arcade');await tap('practice:soda');await bid('23451');await choose(0);
    assert.equal(await page.evaluate(()=>notes.length),count);
    await tap('close');await tap('sound');assert.equal((await state()).muted,false);
    await tap('start');await walk('3232');
    await shot('game-prompt');
    await tap('challenge:2');await bid('23451');await shot('reward');
    await page.locator('.flirt').first().tap();await tap('challenge:2');await bid('23451');await choose(1);
    assert.match(await page.locator('.kicker').innerText(),/贺闻.*18/s);
    await walk('31');await shot('seating-invite');
    assert.equal(await page.locator('.aside .invitation').count(),2);
    await tap('challenge:6');await page.locator('.seats button').nth(1).tap();
    await page.locator('.seats button').nth(0).tap();await undo();await solve(false);await choose(0);
    await walk('12');await shot('dance-invite');await tap('challenge:6');
    const grid=await press('.floor');
    await dispatch('touchMove',grid.x+10,grid.y+grid.height/2);await release();
    assert.match(await page.locator('.tally').innerText(),/6 步/);
    await undo();await solve(true);await choose(1);
    assert.match(await page.locator('.copy').innerText(),/腰间/);
    assert.equal(await page.locator('#overlay:visible').count(),0);
    await walk('37');
    assert.match(await page.locator('.thread').innerText(),/最后那一拍/);await shot('memory');
    await walk('11231322');await shot('hold-invite');
    assert.match(await page.locator('.aside').innerText(),/陆遥.*贺闻/);
    await tap('challenge:2');await tap('begin');
    for(let i=0;i<4;i++){
      await page.waitForFunction(()=>document.querySelector('.watch.phase0')||document.querySelector('.flirt'),null,{timeout:4400});
      if(await page.locator('.flirt').count())break;
      await press('.hold');
      await page.waitForFunction(()=>!!document.querySelector('.watch.phase1'));
      if(!i)await shot('hold');
      await release();
    }
    await choose(1);
    assert.match(await page.locator('.copy').innerText(),/流程/);
    const wins=(await state()).games;
    assert.equal(Object.keys(wins).length,4);
    const audio=await page.evaluate(()=>({hz:[...new Set(notes)],peak}));
    assert([330,660,392,494,105,523,659,988].every(n=>audio.hz.includes(n)));
    console.log('Chrome Web Audio',audio);
    await tap('menu');await tap('map');await tap('day:1');await shot('map-games');
    await page.locator('[data-stop="dance"] .invitation').tap();
    assert(await el('challenge:6').count());await tap('resume');
    assert(await el('challenge:2').count());
    await tap('menu');await tap('map');await tap('day:0');await tap('visit:soda:0');await tap('depart');
    assert.deepEqual((await state()).games,{});
    await tap('menu');await tap('map');await tap('restore');assert.deepEqual((await state()).games,wins);
    await tap('menu');await tap('reset');await tap('fresh');assert.deepEqual((await state()).games,{});
    await tap('menu');await tap('sound');await tap('close');
    const saved=await state();
    assert(saved.muted);
    const muted=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
    muted.on('pageerror',e=>errors.push(String(e)));
    await muted.addInitScript(s=>{
      window.xhs={launchOptions:{miniToolEnv:{buildVersion:9560000}},miniTool:{
        getStorage:async()=>({data:JSON.stringify(s)}),
        setStorage:async()=>({errMsg:'setStorage:ok'})
      }};
    },saved);
    await muted.goto(url);
    assert.equal(await muted.locator('.sound').innerText(),'音效关');
    await muted.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined});
    await muted.reload();
    assert.equal(await muted.locator('.sound').count(),0);
    await muted.locator('[data-act=arcade]').tap();
    await muted.locator('[data-act="practice:soda"]').tap();
    await muted.locator('.peek').tap();
    assert.match(await muted.locator('.last').innerText(),/卷子/);
    await muted.close();
    assert.deepEqual(errors,[]);
    console.log('Four games, memory, double points, retry, map restore and reset OK',wins);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
