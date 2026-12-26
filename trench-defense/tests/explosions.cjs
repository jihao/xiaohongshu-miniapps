const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
    const start=new Date('2026-10-04T10:00:00Z');
    await page.clock.install({time:start});
    await page.clock.pauseAt(new Date(+start+1000));
    await require('./range.cjs')(page);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    const step=t=>page.clock.runFor(t);
    await step(180);
    for(const id of ['switchGun','tryAll']) await page.locator('#'+id).tap({force:true});
    await step(100);
    await page.evaluate(()=>{
      const drawImage=pen.drawImage;
      pen.drawImage=function(img,x,y,...rest) {
        if (img===art.barrage && y===304) seen.add(x);
        return drawImage.call(this,img,x,y,...rest);
      };
    });
    // Compare impacts without a tank wreck or a second explosion underneath.
    for(const [name,gun,delay] of [['tank',0,1340],['rocket',3,440],['cannon',5,115],
      ['grenade',0,550],['air',0,320],['mine',0,0],['mortar',0,0]]) {
      await page.evaluate(({name,gun})=>{
        window.seen=new Set();
        window.blasts=[];
        const bonus=name==='tank'?7:name==='mine'?8:null;
        game=new Battle((type,p)=>{
          if(type==='blast') blasts.push(p);
          feedback(type,p);
        },1,name==='mortar'?70:10,bonus,true);
        effects=[];lastShot=null;hurtAt=-10;
        game.enemies=[];game.spawned=0;
        [.09,.27,.47,.63,.86].forEach((x,i)=>{
          game.spawn(x,i===2?.42:.19);
          const e=game.enemies[i];
          Object.assign(e,{tank:false,kind:'rifle',fast:false,stop:.98,dive:null});
        });
        game.next=10;
        game.switchGun(gun);
        resize(game);
        game.mode='play';
        const {x,y}=game.bounds(game.enemies[2],game.aspect);
        game.aim={x,y};
        if (name==='grenade') {game.armed=true;game.toss()}
        if (name==='air') game.airstrike();
        if (name==='mine') game.enemies[2].depth=.31;
        if (name==='mortar') game.gunTimer=0;
        if (gun) {game.press();game.firing=false}
        draw(game,elapsed);ui();
      },{name,gun});
      if(delay) {
        await step(delay-42);
        assert.equal(await page.evaluate(()=>seen.size),0,name+' fired too early');
      }
      await step((delay?42:0)+(name==='air'?601:235));
      await page.screenshot({path:path.resolve(__dirname,'../docs/blast-'+name+'.jpg'),quality:94});
      const result=await page.evaluate(()=>({tiles:[...seen].sort(),n:blasts.length,wreck:blasts.some(p=>!!p.wreck)}));
      assert.deepEqual(result,{tiles:[0,304],n:name==='air'?4:1,wreck:false},name);
      if (gun) {
        const launched=await page.evaluate(()=>effects.filter(p=>p.kind==='tumble').map(p=>p.enemy.launch.side));
        assert.equal(launched.length,3);
        assert.ok(launched.includes(-1) && launched.includes(1));
        assert.equal(await page.evaluate(()=>blasts[0].count),3);
      }
      const flights=await page.evaluate(()=>effects.filter(p=>p.kind==='tumble').map(p=>({
        time:p.flight,force:p.enemy.launch.force
      })));
      if (['tank','mortar','grenade'].includes(name)) {
        assert.equal(flights.length,await page.evaluate(()=>blasts[0].count));
        assert.ok(flights.length>0);
        for(const f of flights) assert.ok(Math.abs(f.time-.78*Math.sqrt(f.force))<1e-6);
      }
      if (['air','mine'].includes(name)) assert.equal(flights.length,0);
      console.log(name,result,flights.length);
    }
    await step(1400);
    assert.equal(await page.evaluate(()=>effects.some(p=>p.kind==='blast')),false);
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
