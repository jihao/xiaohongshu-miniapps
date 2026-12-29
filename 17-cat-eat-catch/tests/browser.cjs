// Run after building. The mock captures the native editor request without posting.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const C=require('../web/cases'),N=require('../web/note');
async function run(browser,width,height,file,native){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];
  await p.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      if(!this.canvas.drawn) this.canvas.drawn=[];
      this.canvas.drawn.push(args[0]);
      return draw.apply(this,args);
    };
  });
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  if(width===390) await p.addInitScript(()=>{
    document.addEventListener('DOMContentLoaded',()=>{
      document.documentElement.style.setProperty('--safe-area-inset-top','47px');
      document.documentElement.style.setProperty('--safe-area-inset-bottom','34px');
      window.dispatchEvent(new Event('resize'));
    });
  });
  if(native) await p.addInitScript(()=>{
    window.voices=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      window.voices.push(this.src.split('/').pop());
      return play.call(this);
    };
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{
      async getStorage({key}){return {data:localStorage.getItem(key)};},
      async setStorage({key,data}){localStorage.setItem(key,data);return {errMsg:'setStorage:ok'};},
      async postNote(params){window.sent=params;},
      async getWindowInfo(){return {menuButtons:{capsule:{bottom:85}}};}
    }};
  });
  const snap=async name=>{
    if(process.env.SHOTS) await p.screenshot({animations:'disabled',path:path.join(process.env.SHOTS,width+'-'+name+'.png')});
  };
  const tap=selector=>p.locator(selector).tap();
  const pick=id=>tap('.cat[data-id="'+C.names[id]+'"] .claim');
  const note=async(i,tag)=>{
    await tap('#share');
    await p.locator('.preview p').filter({hasText:/可选中|已含/}).waitFor();
    const value=await p.locator('.preview textarea').inputValue();
    const data=N.compose(C.create(i));
    assert.equal(value,data.title+'\n\n'+data.content);
    const drawn=await p.locator('canvas').evaluate(c=>c.drawn);
    const ink=drawn.join('');
    const scene=C.create(i);
    const expected=[data.info.clue,data.rule,data.info.story,
      ...scene.claims.map(claim=>claim.text),
      ...C.observations(scene).map(f=>f.label+'：'+f.ids.map(id=>C.names[id]).join(' '))];
    assert.deepEqual(drawn.filter(line=>/^[A-F]$/.test(line)),C.names.slice(0,data.info.n));
    assert.ok(!drawn.some(line=>/^座次|^案发[前后]$/.test(line)));
    assert.equal((ink.match(/座次/g)||[]).length,[3,8,10].includes(i+1)?1:0);
    const moved=scene.after.seats.filter((id,j)=>scene.before.seats[j]!==id);
    if(moved.length && data.info.n>3) assert.ok(ink.includes('换位：'+moved.map(id=>C.names[id]).join(' ')));
    for(const item of expected) assert.ok(ink.includes(item),'missing on image '+i+' '+item);
    assert.doesNotMatch(ink,/抓到了|狡辩|【假】|金爪|指认|偷吃的是/);
    if(i===0 && tag==='note0'){
      await tap('.zoom');
      assert.equal(await p.locator('.zoom').getAttribute('aria-expanded'),'true');
      await snap('zoom');
      await tap('.zoom');
    }
    const jpg=await p.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.9));
    if(process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS,width+'-'+tag+'.jpg'),Buffer.from(jpg.split(',')[1],'base64'));
    if(native){
      if(!i) await snap('editor-preview');
      await tap('#send');
      const sent=await p.evaluate(()=>window.sent);
      assert.equal(sent.content,data.content);
      assert.equal(sent.mediaInfo.image_resources[0].url,jpg);
    }
    await snap(tag);await tap('#ok');return jpg;
  };
  if(native) {
    // Simulate same-origin hosting in the container (file URLs taint canvas).
    await p.route('http://localhost/**',route=>{
      const name=new URL(route.request().url()).pathname;
      if(!/^\/(assets\/)?[a-z]+\.(webp|mp3|html|js|css)$/.test(name)) return route.fulfill({status:204});
      return route.fulfill({path:path.join(__dirname,'../web',name)});
    });
    await p.goto('http://localhost/index.html');
  } else await p.goto(pathToFileURL(path.resolve(__dirname,'..',file)).href);
  await p.locator('#number').waitFor();
  assert.equal(await p.title(),'有猫在撒谎');
  assert.equal(await p.locator('.brand p').innerText(),'这桩案子，有猫腻！');
  const edges=async bottom=>{
    const bounds=await p.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      return [rect('.shop').top,innerHeight-rect('footer').bottom,innerHeight-rect('#share').bottom,
        rect('#share').top-rect('footer').top,rect('header').top,rect('footer').top-Array.from(document.querySelectorAll('.row:not([hidden])')).pop().getBoundingClientRect().bottom];
    });
    assert.ok(bounds && Math.abs(bounds[0])<1 && Math.abs(bounds[1])<1 && bounds[2]>=bottom && bounds[3]>=0 &&
      (!native || bounds[4]>=84) && Math.abs(bounds[5])<1,JSON.stringify({width,bounds}));
  };
  await edges(0);
  if(width===390){
    await p.setViewportSize({width,height:960});
    await p.waitForFunction(()=>document.querySelector('footer').getBoundingClientRect().bottom>959);
    await edges(34);
    await snap('tall');
    await p.setViewportSize({width,height});
    await p.waitForFunction(()=>document.querySelector('footer').getBoundingClientRect().bottom<845);
    await edges(34);
    await tap('#audio');await pick(0);await pick(0);
    assert.deepEqual(await p.evaluate(()=>window.voices),[]);
    await tap('#audio');
  }
  await snap('start');
  await tap('#number');assert.equal(await p.locator('.levels button:disabled').count(),49);
  await snap('levels');await tap('#ok');
  await pick((C.solve(C.create(0))[0][0]+1)%3);await tap('#accuse');
  assert.match(await p.locator('#title').innerText(),/再查查/);await tap('#ok');
  await tap('#number');assert.equal(await p.locator('.levels button:disabled').count(),49);await tap('#ok');
  for(let i=0;i<50;i++){
    const level=C.cases[i],scene=C.create(i);
    assert.equal(await p.locator('#number').innerText(),'第 '+(i+1)+' 关');
    assert.equal(await p.locator('.cat').count(),level.n);
    const checkOrder=async()=>assert.deepEqual(await p.locator('.cat .name').allInnerTexts(),C.names.slice(0,level.n));
    await checkOrder();
    const shown=await p.locator('.claim').allInnerTexts();
    assert.deepEqual(shown,scene.after.seats.map(id=>scene.claims[id].text));
    const overflow=await p.evaluate(()=>Array.from(document.querySelectorAll('.claim,#evidence,#clue,#instruction,#rule,.actions')).filter(el=>{
      const rect=el.getBoundingClientRect();
      return rect.top<0||rect.bottom>innerHeight+1||!rect.height||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
    }).map(el=>[el.id,el.innerText,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]));
    assert.deepEqual(overflow,[],JSON.stringify({width,i,overflow}));
    if(level.n>=4) assert.ok(await p.locator('.body').first().evaluate(el=>el.clientHeight>=64),'cat height at '+width+' level '+i);
    if([1,3,5,7,8,9,10,13,30,49].includes(i)) await snap('case'+i);
    if(i%2===1 || level.clue.includes('换')){
      if(level.hidden) await tap('#sneeze');
      await tap('#time');assert.equal(await p.locator('#time span').innerText(),'回现场');
      assert.deepEqual(await p.locator('.claim').allInnerTexts(),scene.before.seats.map(id=>scene.claims[id].text));
      await tap('#time');
      await checkOrder();
    }
    const sample=[0,3,9,10,13,30,49].includes(i);
    const before=sample||width===390?await note(i,'note'+i):null;
    if(i===9){
      await pick(0);await tap('#time');
      assert.ok(await note(i,'past'+i)===before,'old photo or pick leaked into image');
      await tap('#time');await pick(0);
    }
    if(i===30){await tap('#notes');await snap('notebook');await tap('#ok');}
    await pick(0);
    assert.equal(await p.locator('.selected').count(),1);
    await pick(0);
    assert.equal(await p.locator('.selected').count(),0);
    for(const id of C.solve(scene)[0]) await pick(id);
    await tap('#accuse');
    assert.match(await p.locator('#outcome').innerText(),/抓到了/);
    assert.equal(await p.locator('#when').innerText(),i?'金爪奖':'已结案');
    if([0,9,30].includes(i)){
      await edges(width===390?34:0);
      await snap('verdict'+i);
    }
    if(i===3 && native){
      const voices=await p.evaluate(()=>window.voices);
      for(const mood of ['curious','protest','relief','soft','caught','startled']) assert.ok(voices.includes(mood+'.mp3'),mood);
    }
    if(sample) assert.ok(await note(i,'solved'+i)===before,'changed image after verdict '+i);
    if(i===3) {
      await p.reload();await p.locator('#number').waitFor();
    } else await tap('#next');
    if(i%10===9) console.log(width,i+1);
  }
  assert.match(await p.locator('#title').innerText(),/50 关/);
  await tap('#ok');
  assert.equal(await p.locator('.levels button:disabled').count(),0);
  await tap('.levels button:first-of-type');
  assert.equal(await p.locator('.cat').count(),3);
  assert.deepEqual(errors,[]);
  await p.close();
}
(async()=>{
  const b=await chromium.launch();
  try{
    if(process.env.SHOTS) fs.mkdirSync(process.env.SHOTS,{recursive:true});
    await Promise.all([run(b,390,844,'web/index.html',true),run(b,321,568,'web/index.html',true),run(b,320,568,'release/有猫在撒谎.html',false)]);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
