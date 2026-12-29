// Run from source with Playwright and ffmpeg. 'proof' makes a contact sheet only.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process')
const {once}=require('node:events'),{chromium}=require('playwright')
const here=__dirname, root=path.resolve(here,'../../..'), proof=process.argv[2]==='proof'
const out=path.resolve(process.argv[3]||here)
const src=n=>fs.readFileSync(path.join(root,'web',n+'.js'),'utf8')
;(async()=>{
 const browser=await chromium.launch({args:['--disable-gpu']})
 try{
 const page=await browser.newPage({viewport:{width:540,height:960}})
 page.on('pageerror',e=>console.error(e))
 await page.route('http://localhost/**',r=>{
   const fname=path.basename(r.request().url())
   if(fname==='scuffle.js'){
     // The large-cut lettering replaces the game's own overlapping comic captions.
     const body=src('scuffle').replace(/^( +)label\(\['(啪！|我就尝尝…).+$/gm,'')
     return r.fulfill({contentType:'application/javascript',body})
   }
   if(fname==='game.js'){
     // Use the actual game renderer with a deterministic capture clock, without the DOM/menu loop.
     let g=src('game').split('  function update()')[0]
       // Keep points away from the cropped edges during close-ups.
       .replace("s.trick!==4?775:245","s.trick!==4?761:289")
       .replace('const h=canvas.height,t=clock','const h=1400,t=clock')
       .replace("function fx(name) {","function fx(name) {return;")
       .replace('function meow(name,rate) {','function meow(name,rate) {return;')
     return r.fulfill({contentType:'application/javascript',body:g+'\n'+fs.readFileSync(path.join(here,'film.js'),'utf8')+'\n})();'})
   }
   return r.fulfill({path:path.join(root,'web',new URL(r.request().url()).pathname)})
 })
 await page.goto('http://localhost/index.html')
 await page.evaluate(()=>window.movieReady)
 const get=async (t,sz=1080,kind='')=>Buffer.from(await page.evaluate(([t,w,k])=>window.shoot(t,w,k),[t,sz,kind]),'base64')
 if(proof){
   const times=[0,.42,1.35,2.9,4.8,5.7,7.25,9.05,11.1,13.54,15.38,17.35,19.7,21.93,23.5,24.53,25.35,26.39,27.31,29.75]
   for(let i=0;i<times.length;i++)fs.writeFileSync(out+'/frame'+i+'.jpg',await get(times[i],288))
 }else{
   const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','16','-preset','veryfast','-threads','5','-g','60',out+'/video.mp4'],{stdio:['pipe','inherit','inherit']})
   const done=once(encoder,'close')
   for(let i=0;i<900;i++){
     if(!encoder.stdin.write(await get(i/30)))await once(encoder.stdin,'drain')
     if(i%150===0)console.log('frame',i)
   }
   encoder.stdin.end()
   if((await done)[0])throw Error('ffmpeg failed')
 }
 fs.writeFileSync(out+'/cover.jpg',await get(.4,1080,'poster'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
