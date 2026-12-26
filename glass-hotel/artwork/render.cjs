const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const here = name => path.resolve(__dirname,name);
const url = name => pathToFileURL(here(name)).href;
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:1584,height:2400}});
    page.on('pageerror', e => { throw e; });
    const files = [];
    const selection = process.argv.slice(2);
    await page.goto(url('cases.html')+'#02');
    const sources = await page.evaluate(()=>cases.map(item=>item.originalNumber));
    const total = sources.length;
    for (let i=1;i<=total;i++) {
      const id=String(i).padStart(2,'0');
      if (selection.length && !selection.includes(id)) continue;
      const first = i===1;
      await page.goto(first ? url('poster.html') : url('cases.html')+'?page='+id+'#'+id);
      await page.waitForFunction(()=> document.images.length===2 && Array.from(document.images).every(i=>i.naturalWidth>1000));
      if(!first) await page.waitForSelector('body[data-ready]');
      if(!first && !(await page.locator('.scene img').getAttribute('src')).endsWith('/'+(sources[i-1] || id)+'.png')) throw new Error('Wrong scene '+id);
      const sheet=page.locator(first?'body':'article');
      const {width,height} = await sheet.boundingBox();
      const split=(await page.locator('section').last().boundingBox()).y;
      const base = first ? 'puzzle' : 'case-'+id;
      await sheet.screenshot({path:here(base+'.png')});
      // The shared JPEG carries its own case number, including when saved from a local preview.
      await page.locator('h1').evaluate((h,id)=>{
        const badge=document.createElement('span');
        badge.style.cssText='position:absolute;left:1.2%;top:22%;font:bold 0.43em/1.45 monospace;background:#192234;color:#ffdf43;padding:0 .4em;border-radius:.2em;letter-spacing:0;-webkit-text-stroke:0';
        badge.textContent='#'+id;
        h.appendChild(badge);
      },id);
      await sheet.screenshot({path:here('../game/art/'+base+'.jpg'),quality:first?81:78});
      const info={src:'art/'+base+'.jpg',width,height:Math.ceil(height),top:+(100*split/height).toFixed(2)};
      if (!first) {
        const source = await page.locator('.scene img').boundingBox();
        const lower = await page.locator('.lineup img').boundingBox();
        const cuts = await page.evaluate(i => cases[i-1].crops, i);
        // Coordinates in thousandths of the source image. Only the solution shows these details.
        info.rects = cuts.map(([x,y,w,h])=>{
          if (x<0 || y<0 || x+w>1000 || y+h>1000 || w<=0 || h<=0) throw new Error('Invalid crop '+id);
          const box=y>=500?lower:source;
          return [box.x+x*box.width/1000,box.y+y*box.height/1000,w*box.width/1000,h*box.height/1000].map(Math.round);
        });
        if (await page.locator('article svg, article canvas, aside').count()) throw new Error('Extra clues '+id);
        if (await page.locator('footer').innerText().then(t=>t.replace(/\s/g,'')) !== 'ABCD') throw new Error('Choice hints '+id);
        if (await page.locator('p').evaluate(p=>p.offsetHeight>55)) throw new Error('Long premise '+id);
      }
      files.push(info);
      console.log(id, info, await page.locator('p').evaluate(p=>p.offsetHeight));
    }
    if(!selection.length) {
      fs.writeFileSync(here('../game/frames.js'), 'var frames = '+JSON.stringify(files,null,2)+';\n');
      async function gallery(posters,columns,path){
        await page.setContent(`<style>
          body{margin:0;background:#192234}
          main{display:grid;grid-template-columns:repeat(${columns},272px);gap:14px;padding:16px;width:max-content}
          div{background:#fffbf3;border-radius:8px;display:grid;place-items:center}
          img{display:block;width:272px;border-radius:8px}
          </style><main>${posters.map(f=>'<div><img src="'+url('../game/'+f.src)+'"></div>').join('')}</main>`);
        await page.waitForFunction(()=>Array.from(document.images).every(i=>i.naturalWidth>1000));
        await page.locator('main').screenshot({path:here('../docs/'+path+'.png')});
      }
      await gallery(files.slice(1,11),5,'overview');
      await gallery(files.slice(11,20),3,'cases-12-20');
      await gallery(files.filter((_,i)=>sources[i]),2,'advanced');
    }
  } finally {await browser.close();}
})();
