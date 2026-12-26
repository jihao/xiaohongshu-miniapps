const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:900,height:1720},deviceScaleFactor:1});
    await page.goto(pathToFileURL(path.join(__dirname,'artwork.html')).href);
    for (const role of ['icon','cover']) {
      await page.locator('#'+role).screenshot({path:path.join(__dirname,role+'.png')});
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
