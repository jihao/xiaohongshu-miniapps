// Render the store artwork with the game's own sprite renderer, outside the game ZIP.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:1080,height:1440}});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href);
    assert.equal(await page.title(),'天高任鸡飞');
    await page.evaluate(async()=>{
      const art=document.querySelector('#art'),king=document.querySelector('#king');
      const sky=new Image();
      sky.src='aurora.webp';
      await Promise.all([art,king,sky].map(i=>i.decode()));
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=1440;
      const c=canvas.getContext('2d');
      const paint=painter(art,canvas,null,null,king);
      document.body.replaceChildren(canvas);
      canvas.style.position='relative';
      const draw=(x,y,angle,fn)=>{
        c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();
      };
      const chick=(kind,x,y,size,a)=>draw(x,y,a,()=>{
        const tile=document.createElement('canvas');
        tile.width=tile.height=size;
        paint.icon(tile,kind);
        c.drawImage(tile,-size/2,-size/2);
      });
      const sparkle=(x,y,r)=>{
        c.beginPath();
        for(let j=0;j<8;j++) {
          const angle=j*Math.PI/4,d=j%2?r*.28:r;
          c.lineTo(x+d*Math.cos(angle)*.8,y+d*Math.sin(angle));
        }
        c.fillStyle='#fffad9';c.fill();
      };
      c.drawImage(sky,0,0,1080,1440);
      for(const [x,y,r] of [[159,404,39],[932,517,38],[834,370,22],[107,786,25],[945,856,30],[66,490,16],[377,865,26],[770,916,18]]) sparkle(x,y,r);
      c.shadowColor='#7efaff';c.shadowBlur=36;
      c.drawImage(king,69,6,502,446,238,304,604,537);
      c.shadowBlur=0;
      for(const sign of [-1,1]) {
        draw(540+sign*370,655+sign*52,sign*.27,()=>c.drawImage(king,100,481,145,135,-73,-68,145,135));
      }
      c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
      const title=Array.from(document.title);
      for(const [i,ch] of title.entries()){
        const n=i-2;
        draw(540+n*189,158+n*n*8,n*.078,()=>{
          c.font='1000 172px "PingFang SC",sans-serif';
          const color=c.createLinearGradient(0,-55,0,78);
          color.addColorStop(0,i===3?'#fff765':'#fffefa');
          color.addColorStop(1,i===3?'#ff9817':'#ffde83');
          for(const [width,ink,y] of [[35,'#341334',13],[29,'#491b14',0],[5,color,0]]) {
            c.lineWidth=width;c.strokeStyle=ink;c.strokeText(ch,0,y);
          }
          c.fillStyle=color;c.fillText(ch,0,0);
        });
      }
      c.drawImage(art,451,453,352,346,199,952,682,572);
      chick(1,201,1005,335,-.33);
      chick(2,873,984,326,.29);
      chick(0,540,1094,502,-.07);
      sparkle(320,1219,42);sparkle(795,1134,31);
      window.renderIcon=()=>{
        canvas.width=canvas.height=512;
        const grad=c.createRadialGradient(248,256,62,256,256,346);
        grad.addColorStop(0,'#fffbde');grad.addColorStop(.65,'#42e7fe');grad.addColorStop(1,'#1585ff');
        c.fillStyle=grad;c.fillRect(0,0,512,512);
        chick(0,256,263,491,-.10);
        sparkle(96,123,44);sparkle(429,89,23);sparkle(424,404,38);
      };
    });
    for(const role of ['cover','icon']){
      if(role==='icon') await page.evaluate(()=>window.renderIcon());
      await page.locator('canvas').screenshot({path:path.resolve(__dirname,'../docs/release/'+role+'.jpg'),quality:95});
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
