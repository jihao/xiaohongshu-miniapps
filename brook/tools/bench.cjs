// Browser-only performance experiment, outside the shipping ZIP.
// A readback ONCE per batch forces completion. It never runs in the app.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}});
    const dir=path.resolve(process.argv[2]||'web');
    await p.route('https://brook.test/**',route=>{
      const name=path.basename(new URL(route.request().url()).pathname);
      if(name==='main.js') return route.fulfill({body:'',contentType:'text/javascript'});
      const file=path.join(dir,name);
      return fs.existsSync(file)?route.fulfill({path:file}):route.abort();
    });
    await p.goto('https://brook.test/index.html');
    const report=await p.evaluate(async()=>{
      const c=document.querySelector('#water'), gl=c.getContext('webgl',{antialias:false,depth:false});
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
      const stats={textures:0,texels:0,buffers:0,draws:0,triangles:0};
      for(const op of ['texImage2D','bufferData','drawArrays','drawElements']){
        const original=gl[op].bind(gl);
        gl[op]=(...args)=>{
          if(op==='bufferData') stats.buffers+=args[1].byteLength;
          else if(op==='texImage2D') {stats.textures++;stats.texels+=args[5].width*args[5].height;}
          else {stats.draws++;stats.triangles+=op==='drawArrays'?args[2]-2:args[1]/3;}
          return original(...args);
        };
      }
      const images=await Promise.all(['bed.jpg','banks.png','ripples.png'].map(async file=>{
        const img=new Image();
        img.src=file;
        await img.decode();
        return img;
      }));
      const renderer=makeWater(c,images), pixel=new Uint8Array(4);
      const s={u:.495,v:.51,cx:390/1393,cy:844/1393,time:0,mode:0,x:0,y:0,start:-5};
      const cases=typeof weatherMesh==='function'?
        {water:[],wind:['wind'],rain:['rain'],leaves:['leaves'],flies:['flies'],clouds:['clouds'],
          reflection:['reflection'],default:['wind','leaves','reflection'],
          all:['wind','leaves','reflection','flies','clouds','rain']}:{water:[],wind:['wind']};
      const result=[];
      const keys=['wind','rain','leaves','flies','clouds','reflection'];
      const frames=10;
      const rows=Object.keys(cases);
      for(const low of [false,true]){
        c.width=low?273:488; c.height=low?591:1055;
        s.low=low;
        const samples={};
        for(let pass=0;pass<6;pass++){
          for(const name of rows){
            if(low && name!=='all' && name!=='water') continue;
            keys.forEach(k=>{s[k]=cases[name].includes(k)?1:0;});
            stats.draws=stats.triangles=0;
            const start=performance.now();
            for(let i=0;i<frames;i++){s.time=2+i/30;renderer.draw(s);}
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            const ms=(performance.now()-start)/frames;
            if(gl.getError()!==gl.NO_ERROR) throw Error('Draw failed');
            if(pass===0) samples[name]={name,width:c.width,height:c.height,draws:stats.draws/frames,triangles:stats.triangles/frames,times:[]};
            else samples[name].times.push(+ms.toFixed(2));
          }
          rows.reverse();
        }
        for(const row of Object.values(samples)){
          row.ms=row.times.sort((a,b)=>a-b)[Math.floor(row.times.length/2)];
          result.push(row);
        }
      }
      renderer.destroy();
      return {gpu,textures:stats.textures,textureRGBA8:stats.texels*4,bufferBytes:stats.buffers,result};
    });
    console.log(JSON.stringify({browser:browser.version(),...report},null,2));
    assert.equal(report.textures,3);
    assert(report.result.every(row=>row.draws<=3 && row.triangles<20000));
  }finally{await browser.close();}
})();
