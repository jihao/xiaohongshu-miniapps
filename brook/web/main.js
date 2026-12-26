(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const view=byId('view'), bed=byId('bed'), dock=byId('dock'), play=byId('play'), speed=byId('speed');
  const layers=document.querySelectorAll('[data-mode]');
  const state={u:.495,v:.51,cx:1,cy:1,time:0,mode:0,wind:1,low:false,x:0,y:0,start:-5};
  const weather=byId('weather');
  const wind=byId('wind'), windNames=['无风','微风','阵风'];
  const rates=[1,1.5,2,.5];
  let rate=0, paused=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas=byId('water'), renderer=null, pending=0, last=null, slowTime=0, losses=0;
  let images=null, fallback=false, budget=0;

  function simpleWater(c) {
    const ctx=c.getContext('2d');
    if(!ctx) throw Error('2D unavailable');
    const path=new Path2D(), holes=new Path2D();
    holes.rect(0,0,river.size,river.size);
    river.outlines.forEach((points,index)=>{
      const shape=index?holes:path;
      shape.moveTo(points[0],points[1]);
      for(let j=2;j<points.length;j+=2) shape.lineTo(points[j],points[j+1]);
      shape.closePath();
    });
    const rows=Array.from({length:314},(_,i)=>section(i*4));
    return {
      draw(s) {
        ctx.clearRect(0,0,c.width,c.height);
        ctx.save();
        ctx.translate(c.width/2,c.height/2);
        ctx.scale(c.width/(s.cx*river.size),c.height/(s.cy*river.size));
        ctx.translate(-s.u*river.size,-s.v*river.size);
        ctx.clip(path);
        ctx.clip(holes,'evenodd');
        ctx.fillStyle=s.mode===2?'#12596a':'rgba(0,146,188,.65)';
        ctx.fillRect(0,0,1254,1254);
        ctx.strokeStyle='rgba(240,255,255,.8)';
        ctx.lineWidth=3;
        ctx.stroke(path);
        ctx.stroke(holes);
        if(s.mode!==1) {
          ctx.lineWidth=1.25;
          ctx.beginPath();
          const grid=s.mode===2;
          for(let i=0;i<(grid?21:630);i++){
            const side=grid?0:Math.sin(i*234.45);
            const y=(i*(grid?60:137.7)+s.time*(grid?52:60-29*side*side))%1260;
            const line=rows[Math.min(313,Math.floor(y/4))];
            const x=line[0]+side*line[1], w=grid?line[1]*1.35:4+3*Math.sin(i*75+s.time*2);
            ctx.moveTo(x-w,y);
            ctx.quadraticCurveTo(x,y+3,x+w,y);
          }
          ctx.stroke();
          if(grid){
            ctx.beginPath();
            for(let k=-5;k<=5;k++){
              rows.forEach((row,j)=>{
                const x=row[0]+k*row[1]/4;
                if(j===0) ctx.moveTo(x,0);
                else ctx.lineTo(x,j*4);
              });
            }
            ctx.strokeStyle='#ffdc91';
            ctx.stroke();
          } else if(s.time-s.start<1.6) {
            const r=(s.time-s.start)*128;
            ctx.beginPath();
            ctx.ellipse(s.x,s.y,r,.73*r,0,0,Math.PI*2);
            ctx.globalAlpha=1-(s.time-s.start)/1.6;
            ctx.stroke();
          }
        }
        ctx.restore();
      },
      destroy(){}
    };
  }

  async function safeArea(){
    const xhs=window.xhs, api=xhs && xhs.miniTool;
    if(!api || typeof api.getWindowInfo!=='function') return;
    try {
      let options=xhs.launchOptions;
      if(!options && api.getLaunchOptions) options=await api.getLaunchOptions();
      if(!(options && options.miniToolEnv && Number(options.miniToolEnv.buildVersion)>=9490000)) return;
      const info=await api.getWindowInfo();
      if(info.safeArea) dock.style.setProperty('--safe-area-inset-bottom',Math.max(0,info.windowHeight-info.safeArea.bottom)+'px');
    } catch(ignore) { /* CSS safe area remains active. */ }
  }
  function resize(){
    const w=view.clientWidth,h=view.clientHeight;
    if(!w||!h||document.hidden) return;
    const size=Math.max(w,h);
    camera.resize(w,h);
    const ratio=Math.min(window.devicePixelRatio||1,1.25);
    const scale=state.low?Math.min(1,window.devicePixelRatio||1)*.7:ratio;
    const limit=Math.min(scale,Math.sqrt((state.low?360000:900000)/(w*h)),2048/size);
    const width=Math.max(1,Math.round(w*limit)),height=Math.max(1,Math.round(h*limit));
    if(canvas.width!==width) canvas.width=width;
    if(canvas.height!==height) canvas.height=height;
    redraw();
  }
  function stop(){
    cancelAnimationFrame(pending);
    pending=0;
    last=null;
    budget=0;
    slowTime=0;
  }
  function moving(){return !paused && (state.mode===0 || state.mode===2);}
  function tick(now){
    pending=0;
    if(document.hidden) return;
    const changed=camera.apply();
    if(!renderer || canvas.hidden) return;
    if(!moving()){
      if(changed) renderer.draw(state);
      return;
    }
    const dt=last===null?0:now-last;
    last=now;
    if(!fallback){
      slowTime=dt>49?slowTime+dt:Math.max(0,slowTime-dt*.4);
      if(slowTime>2200){
        if(state.low) useFallback();
        else {state.low=true;resize();}
        return;
      }
    }
    const interval=1000/(fallback?24:30);
    budget+=dt;
    state.time+=Math.min(dt,100)*rates[rate]/1000;
    if(changed || budget>=interval-.5) {
      budget=Math.max(0,budget-interval);
      if(budget>=interval) budget=0;
      renderer.draw(state);
    }
    if(moving()) pending=requestAnimationFrame(tick);
  }
  function redraw(){
    stop();
    camera.apply();
    weather.hidden=!renderer || fallback || state.mode!==0;
    wind.dataset.level=state.wind;
    byId('strength').textContent=windNames[state.wind];
    wind.setAttribute('aria-label','当前'+windNames[state.wind]+'，切换到'+windNames[(state.wind+1)%3]);
    canvas.hidden=state.mode===3;
    if(!renderer || document.hidden || canvas.hidden) return;
    renderer.draw(state);
    if(moving()) pending=requestAnimationFrame(tick);
  }
  function controls(){
    const label=paused?'播放':'暂停';
    play.title=label;
    play.setAttribute('aria-label',label);
    byId('icon').setAttribute('d',paused?'M6 3l15 9-15 9z':'M5 4h5v16H5zM14 4h5v16h-5z');
    play.disabled=speed.disabled=state.mode===1 || state.mode===3;
    layers.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.mode)===state.mode)));
    redraw();
  }
  layers.forEach(b=>b.addEventListener('click',()=>{
    state.mode=Number(b.dataset.mode);
    controls();
  }));
  play.addEventListener('click',()=>{paused=!paused;controls();});
  wind.addEventListener('click',()=>{
    state.wind=(state.wind+1)%windNames.length;
    redraw();
  });
  weather.querySelectorAll('[data-fx]').forEach(button=>{
    const key=button.dataset.fx;
    state[key]=button.getAttribute('aria-pressed')==='true';
    button.addEventListener('click',()=>{
      state[key]=!state[key];
      button.setAttribute('aria-pressed',String(state[key]));
      redraw();
    });
  });
  speed.addEventListener('click',()=>{
    rate=(rate+1)%rates.length;
    speed.textContent=rates[rate]+'×';
  });
  byId('hide').addEventListener('click',()=>{dock.hidden=true;});
  const camera=mapCamera(view,bed,state,()=>{
    if(!pending && !document.hidden) pending=requestAnimationFrame(tick);
  },(x,y)=>{
    if(dock.hidden) {dock.hidden=false;return;}
    if(state.mode!==0 || paused) return;
    state.x=x;
    state.y=y;
    state.start=state.time;
  });
  window.addEventListener('keydown',e=>{if(e.key==='Escape') dock.hidden=false;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();else resize();});
  window.addEventListener('resize',()=>{resize();safeArea();});
  window.addEventListener('pagehide',e=>{
    stop();
    if(!e.persisted && renderer) {renderer.destroy();renderer=null;}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted) resize();});

  function useFallback(){
    stop();
    if(renderer) renderer.destroy();
    fallback=true;
    const next=document.createElement('canvas');
    view.replaceChild(next,canvas);
    canvas=next;
    canvas.id='water';
    try{
      renderer=simpleWater(canvas);
      byId('status').textContent='当前使用简化水面';
      resize();
    } catch(error) {
      renderer=null;
      byId('bar').hidden=true;
      byId('status').textContent='绘图不可用，请重新打开页面';
    }
  }
  function startGL(){
    try {
      renderer=makeWater(canvas,images);
      byId('status').textContent='';
      resize();
    } catch(error) {
      console.warn('Water renderer:',error.message);
      useFallback();
    }
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    if(fallback) return;
    stop();
    renderer=null;
    losses++;
    useFallback();
  });
  canvas.addEventListener('webglcontextrestored',e=>{
    if(losses!==1 || !images || !fallback) return;
    stop();
    view.replaceChild(e.target,canvas);
    canvas=e.target;
    fallback=false;
    startGL();
  });
  function ready(image){
    return new Promise((resolve,reject)=>{
      function finish(){if(image.naturalWidth) resolve(image);else reject();}
      if(image.complete) finish();
      else {image.onload=finish;image.onerror=reject;}
    });
  }
  function texture(path){
    const image=new Image();
    image.src=path;
    return ready(image);
  }
  safeArea();
  controls();
  resize();
  ready(bed).then(()=>{
    Promise.all([bed,texture('./banks.png'),texture('./ripples.png')]).then(result=>{
      images=result;
      startGL();
    },useFallback);
  },()=>{byId('status').textContent='河床加载失败，请重新打开页面';});
})();
