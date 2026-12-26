'use strict';
async function showPoster(state,show,svg,toast) {
  const native=Platform.hasAlbum();
  show('<h2 id="heading">'+svg('star')+'我的目标卡</h2>'+
    '<canvas width="1080" height="1440" id="paper" style="width:100%"></canvas>'+
    '<img id="picture" hidden alt="2027 目标 Bingo 海报">'+
    (native?'<button class="wide gold" disabled id="album">存入相册</button>':
      '<p class="muted">'+(window.xhs?'当前版本暂不支持存图，可截图留存。':'长按或右键图片保存海报。')+'</p>')+
    '<small>海报不含个人笔记和复盘文字。</small>');
  const canvas=document.getElementById('paper');
  const picture=document.getElementById('picture');
  const album=document.getElementById('album');
  const ctx=canvas.getContext('2d');
  const ink='#0a1941';
  function card(x,y,width,height,color,r) {
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+width,y,x+width,y+height,r);
    ctx.arcTo(x+width,y+height,x,y+height,r);
    ctx.arcTo(x,y+height,x,y,r);
    ctx.arcTo(x,y,x+width,y,r);
    ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
    ctx.lineWidth=5;ctx.strokeStyle=ink;ctx.stroke();
  }
  function label(text,x,y,size,width) {
    ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold '+size+'px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(text,x,y,width);
  }
  function fit(img,cx,cy,w,h) {
    const s=Math.min(w/img.width,h/img.height);
    ctx.drawImage(img,cx-img.width*s/2,cy-img.height*s/2,img.width*s,img.height*s);
  }
  try {
    const images=await Promise.all([0].concat(state.goals.map(g=>g.icon)).map(i=>new Promise((resolve,reject)=>{
      const im=new Image();
      im.onload=()=>resolve(im);im.onerror=reject;im.src=ART[i];
    })));
    if(!canvas.isConnected) return;
    ctx.fillStyle='#e1f4ff';ctx.fillRect(0,0,1080,1440);
    ctx.fillStyle='#bee5fc';
    for(let p=0;p<1440;p+=32) {ctx.fillRect(p,0,2,1440);ctx.fillRect(0,p,1080,2);}
    fit(images[0],540,174,830,320);
    const score=Bingo.stats(state);
    label('点亮 '+score.done+' / 9      |      连线 '+score.wins.length+' / 8',540,378,45,910);
    const x=i=>202+(i%3)*338,y=i=>577+Math.floor(i/3)*336;
    state.goals.forEach((g,i)=>card(x(i)-159,y(i)-156,318,312,g.progress===100?'#fff0ac':'#fffdf7',32));
    ctx.lineWidth=18;ctx.strokeStyle='#ff8300';
    score.wins.forEach(line=>{
      ctx.beginPath();ctx.moveTo(x(line[0]),y(line[0]));ctx.lineTo(x(line[2]),y(line[2]));ctx.stroke();
    });
    state.goals.forEach((g,i)=>{
      const chars=Array.from(g.name);
      const long=chars.length>6;
      fit(images[i+1],x(i),y(i)-(long?48:31),256,long?173:207);
      if (long) {
        const mid=Math.ceil(chars.length/2);
        label(chars.slice(0,mid).join(''),x(i),y(i)+70,38,284);
        label(chars.slice(mid).join(''),x(i),y(i)+114,38,284);
      } else label(g.name,x(i),y(i)+100,43,285);
      if(g.progress) {
        const done=g.progress===100;
        card(x(i)+(done?77:40),y(i)-141,done?64:101,64,done?'#ffcf00':'#fff',32);
        label(done?'✓':g.progress+'%',x(i)+(done?109:91),y(i)-107,done?48:34,88);
      }
    });
    picture.src=canvas.toDataURL('image/jpeg',.92);
    picture.hidden=false;canvas.hidden=true;
    if(album) Platform.bindAlbum(album,picture.src,toast);
  } catch (_) {toast('海报生成失败，请重试');}
}
