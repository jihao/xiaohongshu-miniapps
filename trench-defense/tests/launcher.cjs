const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function check(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const time=new Date('2026-10-04T10:00:00Z');
  await page.clock.install({time});
  await page.clock.pauseAt(new Date(+time+1000));
  await require('./range.cjs')(page);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
  await page.clock.runFor(180);
  for(const id of ['switchGun','tryAll']) await page.locator('#'+id).tap({force:true});
  const frames=await page.evaluate(()=>{
    const gl=gunLayer.getContext('webgl');
    if(!gl || gunLayer.hidden)throw Error('Missing WebGL model');
    game.aim={x:.5,y:.434};
    const w=gunLayer.width,h=gunLayer.height,buf=new Uint8Array(w*h*4);
    function frame(ms) {
      game.aim.y=.434+ms*1e-9; draw(game,elapsed);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      // Measure the actual top of the launched tube at the center, excluding side sights.
      let top=0;
      for(let y=h-1;y>=0;y--)if(buf[(y*w+Math.floor(w/2))*4+3]>192){top=y;break;}
      if(!top)throw Error('No rendered tube');
      return {ms,y:Math.round(H-top*H*.66/h),image:gunLayer.toDataURL()};
    }
    const shots=[frame(-1)];
    game.press();game.firing=false;
    for(const ms of [18,64,120,190,280,410,680,900,1250,1640]){
      while(game.time<ms/1000)game.step(Math.min(1/120,ms/1000-game.time));
      shots.push(frame(ms));
    }
    return shots;
  });
  const start=frames[0].y;
  console.log('Tube rise in CSS pixels',frames.map(p=>p.ms+'ms '+(start-p.y)).join(', '));
  const strip=await browser.newPage({viewport:{width:1080,height:332}});
  await strip.setContent('<style>*{margin:0}body{display:flex;background:#a58b68;color:#fff;font:18px monospace}div{position:relative;text-align:center;width:180px}img{width:180px;display:block}i{position:absolute;top:'+((start-844*.34)*180/390)+'px;left:0;width:100%;border-top:1px dashed white}</style>'+[0,2,4,5,7,10].map(i=>'<div><img src="'+frames[i].image+'"><i></i>'+(i?frames[i].ms+' ms':'Rest')+'</div>').join(''));
  await strip.screenshot({path:process.argv[2]||path.resolve(__dirname,'../docs/launcher.jpg'),quality:94});
  assert.deepEqual(errors,[]);
  assert.ok(start-frames[2].y>=42);
  assert.ok(start-frames[4].y>=35);
  assert.ok(start-frames[5].y>=20);
  assert.ok(frames.every(p=>p.y<=start+1));
  assert.ok(Math.abs(start-frames.at(-1).y)<=1);
}
(async()=>{const browser=await chromium.launch();try{await check(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
