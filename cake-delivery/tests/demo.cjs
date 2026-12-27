// Optional silent capture of one run. Pipe JPEG frames to ffmpeg at 20 fps.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const D=require('../web/drive.js');
const perfect=process.argv.includes('--perfect');
const proof=process.argv.includes('--proof');
(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:perfect?2:1});
    await p.clock.install({time:new Date(0)});
    await p.clock.pauseAt(new Date(5000));
    await p.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    const session=await p.context().newCDPSession(p);
    async function shoot(n=1){
      if(proof) return;
      const frame=await p.screenshot({type:'jpeg',quality:93});
      for(let i=0;i<n;i++)process.stdout.write(frame);
    }
    await shoot(22);
    const action=()=>p.locator('#action').click({force:true});
    await action();
    const s=D.create();
    let touching=false;
    function touch(type,x,y){
      return session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
    }
    // An independent driver model plans thumb movements. The browser receives
    // only touch events, with its own simulation and score running unchanged.
    for(let i=0;i<1000;i++){
      const r=D.route.find(r=>s.d>=r.start-(perfect?18:r.start===113?3:14)&&s.d<r.end);
      const steer=r?D.lane(s.d+(perfect?3:1.5)):0;
      // Ease into braking instead of slamming the stick to its limit.
      const brake=r?(perfect?D.clamp((15-s.speed+2.1)/7,0,1):1):0;
      const drag=value=>value?Math.sign(value)*(10+66*Math.abs(value))*390/911:0;
      if(r){
        if(!touching)await touch('touchStart',195,744);
        const x=perfect?195+drag(steer):195+33*steer;
        const y=perfect?(brake===1?779:744.5+drag(brake)):777;
        await touch('touchMove',x,y);
      }else if(touching)await touch('touchEnd');
      touching=!!r;
      for(let j=0;j<3;j++) D.step(s,steer,brake);
      await p.clock.runFor(50);
      await shoot();
      if(await p.locator('main').getAttribute('data-mode')==='arrived')break;
    }
    await shoot(12);
    await action();
    for(let i=0;i<36;i++){
      await p.clock.runFor(50);
      await shoot();
    }
    if(perfect){
      const receipt=await p.locator('#status').innerText();
      console.error('Browser receipt:',receipt);
      await p.screenshot({path:path.resolve(__dirname,'../docs/perfect.jpg'),quality:96});
    }
    await shoot(perfect?64:42);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
