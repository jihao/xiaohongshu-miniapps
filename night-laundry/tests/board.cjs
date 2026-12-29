const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../web/index.html')).href;
async function run(browser){
  const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(4500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    window.writes=[];
    window.ranks={};
    window.xhs={launchOptions:{miniToolEnv:{buildVersion:9550000}},miniTool:{
      getStorage:async()=>({data:localStorage.getItem('current')}),
      setStorage:async o=>{localStorage.setItem('current',o.data);return {errMsg:'setStorage:ok'};},
      getRankList:async({board})=>{
        if(window.denied)throw {errCode:1005};
        const data=board===2?Array(100).fill({score:1}):[
          {rank:1,score:917202,nickname:'夜雨'},
          {rank:2,score:916900,nickname:null},
          {rank:3,score:800000,nickname:'<b>测试超长昵称</b>'}
        ];
        return {data};
      },
      getMyRank:async({board})=>window.ranks[board]||{status:'NOT_PARTICIPATING'},
      submitScore:async({board,score})=>{
        window.writes.push([board,score]);
        window.ranks[board]={status:'EXACT',rank:board===1?4:135,score};
        return {score};
      }
    }};
  });
  const click=k=>p.locator('[data-do="'+k+'"]').last().click();
  const shot=async name=>{
    if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
  };
  const text=sel=>p.locator(sel).first().innerText();
  await p.goto(url);
  assert.equal(await text('h1'),'规则怪谈洗衣店');
  assert.equal(await text('#musicToggle'),'');
  assert.match(await text('#shadow'),/幽灵 0\/3/);
  await click('shadow');assert.match(await text('#panel'),/第三只幽灵/);await click('close');
  for(const n of [1,0,1]){await click('pick:'+n);await click('next');}
  assert.match(await text('#shadow'),/幽灵 3\/3/);
  await p.waitForSelector('.victims:has-text("至少 100 人")');
  await p.reload();
  await p.waitForSelector('.stamp.lost');
  await click('rank');
  assert.deepEqual(await p.evaluate(()=>window.writes),[]);
  await click('register');
  await p.waitForSelector('#ledger .victims:has-text("至少 135 人")');
  assert.deepEqual(await p.evaluate(()=>window.writes),[[2,1]]);
  await click('unrank');await click('rank');
  assert.equal(await p.locator('[data-do=register]').count(),0);
  await click('unrank');await click('new');await click('back:0');
  const route=[0,1,0,1,1,1,1,0,0,0,1,0,1,1,0,0,1,0,1];
  for(let i=0;i<19;i++){
    if(![4,8,14,18].includes(i))await click('inspect');
    if(i===12)for(let n=0;n<3;n++)await click('rub');
    await click('pick:'+route[i]);await click('next');
  }
  await click('inspect');await click('boat');await click('place:0');await click('pick:2');
  await click('rank');await shot('mock-board');
  await click('register');
  await p.waitForSelector('#standing .mine:has-text("同行")');
  await shot('mock-result');
  assert.equal(await p.locator('#standing b').count(),0);
  assert.match(await text('#standing'),/匿名值班员/);
  assert.ok(await p.locator('#ledger').evaluate(el=>el.scrollWidth===el.clientWidth));
  const writes=await p.evaluate(()=>window.writes);
  assert.equal(writes.length,2);
  assert.equal(writes[1][0],1);
  assert.ok(writes[1][1]>917000 && writes[1][1]<918000);
  await p.reload();await p.evaluate(()=>window.denied=true);
  await p.waitForSelector('.stamp');
  await click('rank');
  await p.waitForSelector('.rankPaper h3:has-text("本机最佳交班")');
  assert.match(await text('#ledger'),/本机记录 · 被幽灵留下 1 次/);
  assert.match(await text('#ledger'),/同行/);
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('Rank opt-in, deduplication, offline fallback, ghost count and score display passed');
}
(async()=>{
  const b=await chromium.launch();
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
