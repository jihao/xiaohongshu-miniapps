// Export the store listing directly from the original scene and lineup artwork.
const { chromium } = require('playwright');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
(async()=>{
 const b=await chromium.launch();
 try{
  const page=await b.newPage({viewport:{width:1100,height:1950}});
  await page.goto(pathToFileURL(resolve(__dirname,'cases.html')).href+'#12');
  await page.setContent(`<!DOCTYPE html><meta charset=utf-8><style>
   *{box-sizing:border-box}
   body{margin:0;font:900 108px/1 "PingFang SC",sans-serif;color:#151829}
   main{width:960px;height:1280px;background:#fffbef;padding:0 12px 12px}
   h1{font:inherit;letter-spacing:2px;-webkit-text-stroke:5px;margin:0;text-align:center;transform:skewX(-7deg);height:146px;line-height:142px}
   em{font-style:normal;color:#df2428}
   section{position:relative;overflow:hidden;border:8px solid #161720;border-radius:25px;height:458px}
   section+section{margin-top:10px;height:654px}
   img{display:block;position:absolute;width:100%}
   section:first-of-type img{top:-95px}
   section:last-child img{bottom:-5px}
   footer{position:absolute;display:flex;justify-content:space-around;bottom:9px;width:100%}
   b{background:#ffda2e;width:78px;height:78px;border:6px solid #14131b;border-radius:50%;font:bold 55px/66px Arial;text-align:center;box-shadow:0 0 0 4px #fffbef}
   b:nth-child(2){background:#51e1f5} b:nth-child(3){background:#91eb70} b:nth-child(4){background:#ff9870}
   aside{overflow:hidden;width:512px;height:512px;position:relative}
   aside img{width:1550px;top:-66px;left:-544px}
   aside strong{position:absolute;right:26px;bottom:7px;transform:rotate(12deg);color:#ffdc25;font:bold 249px/1 Arial;-webkit-text-stroke:14px #151522;paint-order:stroke fill}
   </style><main><h1>谁是<em>蒙面人</em>？</h1>
   <section><img src="scenes/12.png"></section>
   <section><img src="scenes/12.png"><footer><b>A</b><b>B</b><b>C</b><b>D</b></footer></section></main>
   <aside><img src="scenes/02.png"><strong>?</strong></aside>`);
  await page.waitForFunction(()=>Array.from(document.images).every(i=>i.naturalWidth>1000));
  for(const [selector,base] of [['main','cover'],['aside','icon']]){
    await page.locator(selector).screenshot({path:resolve(__dirname,base+'.jpg'),quality:94});
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
