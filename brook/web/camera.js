// u,v are normalized map coordinates at screen center. cx,cy describe the visible rectangle.
function mapCamera(view, bed, state, requestDraw, tap) {
  const homeZoom=1.65;
  let width=0, height=0, size=0, zoom=homeZoom, dirty=true;
  let dragged=false, originX=0, originY=0;
  const points=new Map();
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function position(u,v,level) {
    zoom=clamp(level,1,2.8);
    size=Math.round(Math.max(width,height)*zoom);
    state.cx=width/size;
    state.cy=height/size;
    state.u=clamp(u,state.cx/2,1-state.cx/2);
    state.v=clamp(v,state.cy/2,1-state.cy/2);
    dirty=true;
  }
  // Preserve the point under the cursor or pinch midpoint across a zoom.
  function move(x,y,nextX,nextY,ratio) {
    const z=clamp(zoom*ratio,1,2.8);
    const nextSize=Math.round(Math.max(width,height)*z);
    const u=state.u+(x-width/2)/size-(nextX-width/2)/nextSize;
    const v=state.v+(y-height/2)/size-(nextY-height/2)/nextSize;
    position(u,v,z);
    requestDraw();
  }
  function cancel() {
    points.clear();
    view.classList.remove('dragging');
  }
  function home(){
    cancel();
    position(.495,.51,homeZoom);
    requestDraw();
  }
  function gesture() {
    const it=points.values(), a=it.next().value, b=it.next().value;
    if(!b) return a;
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  view.addEventListener('pointerdown',e=>{
    if(e.button!==0 || points.size>=2 || !size) return;
    if(!points.size) {
      originX=e.clientX;
      originY=e.clientY;
      dragged=false;
    } else dragged=true;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(view.setPointerCapture) view.setPointerCapture(e.pointerId);
  });
  function update(e) {
    const point=points.get(e.pointerId);
    if(!point || (point.x===e.clientX && point.y===e.clientY)) return;
    if(!dragged && Math.hypot(e.clientX-originX,e.clientY-originY)<6) return;
    dragged=true;
    view.classList.add('dragging');
    const before=gesture(), x=before.x, y=before.y;
    point.x=e.clientX;
    point.y=e.clientY;
    const after=gesture();
    move(x,y,after.x,after.y,points.size===2?after.d/before.d:1);
  }
  view.addEventListener('pointermove',update);
  function end(e) {
    if(!points.has(e.pointerId)) return;
    if(e.type==='pointerup') update(e);
    points.delete(e.pointerId);
    if(points.size) return;
    view.classList.remove('dragging');
    if(!dragged && e.type==='pointerup') {
      tap((state.u+(e.clientX-width/2)/size)*river.size,
          (state.v+(e.clientY-height/2)/size)*river.size);
    }
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>view.addEventListener(type,end));
  window.addEventListener('blur',cancel);
  view.addEventListener('wheel',e=>{
    e.preventDefault();
    if(!size || !e.deltaY) return;
    const units=e.deltaMode===1?16:e.deltaMode===2?height:1;
    const factor=Math.exp(-clamp(e.deltaY*units,-240,240)*.0017);
    move(e.clientX,e.clientY,e.clientX,e.clientY,factor);
  },{passive:false});
  document.getElementById('home').addEventListener('click',home);
  window.addEventListener('keydown',e=>{
    if(e.key==='Home') home();
    if(e.key.indexOf('Arrow')!==0 || !size) return;
    e.preventDefault();
    const dx=e.key==='ArrowRight'?-60:e.key==='ArrowLeft'?60:0;
    const dy=e.key==='ArrowDown'?-60:e.key==='ArrowUp'?60:0;
    move(0,0,dx,dy,1);
  });
  return {
    resize(w,h) {
      if(width!==w || height!==h) cancel();
      width=w;
      height=h;
      position(state.u,state.v,zoom);
    },
    // Commit the background and water together, including when the water clock is paused.
    apply() {
      if(!dirty) return false;
      dirty=false;
      bed.style.width=bed.style.height=size+'px';
      bed.style.transform='translate('+(-100*state.u)+'%,'+(-100*state.v)+'%)';
      return true;
    }
  };
}
