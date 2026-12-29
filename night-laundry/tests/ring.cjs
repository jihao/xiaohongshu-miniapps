const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function ring(b,version,reduced,muted,stopAt){
  const page=await b.newPage({viewport:{width:375,height:700},reducedMotion:reduced?'reduce':'no-preference'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({version,muted,stopAt})=>{
    window.taps=[];
    const path=[0,1,0,1,0,1,1,0,0,0,1,0,1,1,0,0].slice(0,stopAt).map(pick=>({pick,seen:true}));
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:version*1000}},miniTool:{
      getStorage:async()=>({data:JSON.stringify({state:{path,sound:!muted},after:true})}),
      setStorage:async()=>({errMsg:'setStorage:ok'}),
      vibrateShort:async opts=>{window.taps.push(opts.type);throw new Error('No vibration hardware');}
    }};
  },{version,muted,stopAt});
  const click=name=>page.locator('[data-do="'+name+'"]').last().click();
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  await click('next');
  assert.ok(await page.locator('.callGlow').isVisible());
  const taps=()=>page.evaluate(()=>window.taps);
  const expected=version>=9500 && !reduced && !muted?['light']:[];
  assert.deepEqual(await taps(),expected);
  assert.equal(await page.locator('.handset').evaluate(el=>getComputedStyle(el).animationName),muted || reduced?'none':'buzz');
  await click('inspect');await click('return');assert.deepEqual(await taps(),expected);
  await click('replay');assert.deepEqual(await taps(),expected.concat(expected));
  await click('pick:0');assert.equal(await page.locator('.callGlow').count(),0);
  assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
  const b=await chromium.launch();
  try{await Promise.all([[9550,false,false,11],[9500,false,false,16],[9490,false,false,11],[9550,true,false,11],[9550,false,true,16]].map(args=>ring(b,...args)));}
  finally{await b.close();}
  console.log('Call indicators, handset motion, optional haptics, replay, mute and reduced motion passed');
})().catch(e=>{console.error(e);process.exit(1)});
