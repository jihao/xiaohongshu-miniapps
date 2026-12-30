'use strict';
// Copy the WebGL frame synchronously before the drawing buffer is discarded.
function makePoster(canvas,source,r,clock) {
  const ctx=canvas.getContext('2d');
  const ink='#122f49',paper='#fff8e3',sun='#ffce24',rig=Fleet.list[r.vehicle];
  function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function text(str,x,y,size,color,outline=false){
    ctx.font='900 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign='center';
    if(outline) {
      ctx.lineWidth=16;ctx.lineJoin='round';ctx.strokeStyle=ink;
      ctx.strokeText(str,x,y);
    }
    ctx.fillStyle=color;ctx.fillText(str,x,y);
  }
  box(0,0,720,960,ink);
  const scale=Math.max(720/source.width,562/source.height);
  const w=720/scale,h=562/scale;
  ctx.drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,720,562);
  ctx.save();ctx.translate(360,74);ctx.rotate(-.04);
  text('万物皆可速降',0,0,61,paper,true);
  ctx.restore();
  box(0,553,720,310,paper);
  box(0,552,720,9,ink);
  ctx.save();ctx.translate(360,548);ctx.rotate(-.035);
  box(-244,-40,488,78,ink);box(-238,-34,476,66,sun);
  text(rig.punch,0,14,38,ink);
  ctx.restore();
  text(rig.name+'  /  '+(r.routeName || (r.start<0?'云巅巡回':'海风湾'))+'  /  '+clock,360,636,29,ink);
  const stats=[[Math.round(r.peak*3.6),'极速 km/h'],[r.distance.toFixed(1),'最远飞跃 m'],[Fleet.wild(r),'离谱指数']];
  for(let i=0;i<3;i++) {
    const x=128+i*232;
    text(stats[i][0],x,722,65,i===2?'#f45825':ink);
    text(stats[i][1],x,764,26,ink);
  }
  text('特技 '+r.points+' 分   ·   '+Fleet.detail(r)+'   ·   翻车 '+r.crashes+' 次',360,828,26,ink);
  const footer='下一趟，换你来开'+rig.name+'！';
  text(footer,360,922,32,sun);
}
