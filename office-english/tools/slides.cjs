// Each page follows the 540 x 720 print layout of 成品文档/01-meetings/layout.html at 2x.
const fs = require('node:fs');
const path = require('node:path');
const {createCanvas, loadImage} = require('@napi-rs/canvas');
const sharp = require('sharp');
const blue='#073dec', ink='#141417', paper='#fffefa', yellow='#ffda38';
const english='Arial Black', chinese='Hiragino Sans GB';
const W=1080, H=1440, margin=64, width=W-2*margin;

function font(g,face,size) {
  g.font=(face===english?900:700)+' '+size+'px "'+face+'"';
  g.letterSpacing=(face===english?-.052*size:0)+'px';
}
function fit(g,face,lines,size,max) {
  for (;size>0;size--) {
    font(g,face,size);
    if (lines.every(t=>g.measureText(t).width<=max)) return size;
  }
  throw Error('Cannot fit '+lines);
}
function text(g,str,x,y,col,align='left',stroke=0) {
  g.textAlign=align;
  if (stroke) {
    g.lineWidth=stroke; g.strokeStyle=col; g.strokeText(str,x,y);
  }
  g.fillStyle=col; g.fillText(str,x,y);
}
function rule(g,y,h,color) {
  g.fillStyle=color; g.fillRect(margin,y,width,h);
}
function heading(g,story) {
  font(g,'Georgia',121);
  text(g,'“',62,148,blue,'left',4);
  font(g,chinese,45);
  text(g,'职场英语潜台词',140,105,blue,'left',1.8);
  font(g,chinese,35);
  text(g,story.topic,W-margin,102,blue,'right',1);
  const right=W-margin-g.measureText(story.topic).width-16;
  font(g,'Arial',33);
  text(g,'VOL. '+story.no,right,102,blue,'right');
  rule(g,141,4,blue);
}
function swash(g,x,y,w,h) {
  g.save(); g.translate(x,y); g.rotate(-.026);
  g.beginPath();
  for(const [a,b] of [[.01,.06],[.99,0],[1,.8],[.97,.81],[.99,.92],[0,1],[.01,.66],[0,.5]]) g.lineTo(a*w,b*h);
  g.closePath(); g.fillStyle=yellow; g.fill(); g.restore();
}
function dialogue(g,en,cn) {
  const lines=en.split('|');
  const two=lines.length===2;
  const z=fit(g,english,lines,two?94:114,899);
  if (z<75 || lines.length>2) throw Error('Adjust line breaks for '+en);
  const step=Math.round(z*1.055);
  const baseline=two?278-(95-z)*.45:325;
  lines.forEach((line,i)=>text(g,line,W/2,baseline+i*step,blue,'center'));
  const [before,focus,after]=cn.split('*');
  if (!focus || after===undefined) throw Error('Missing highlight for '+cn);
  const line=before+focus+after;
  const size=fit(g,chinese,[line],two?97:115,950);
  const x=(W-g.measureText(line).width)/2+size*.24;
  const y=two?508:477;
  const keyWidth=g.measureText(focus).width;
  swash(g,x+g.measureText(before).width-keyWidth*.02,y-.14*size,keyWidth*1.04,size*.39);
  text(g,line,x,y,ink,'left',/[赢懂覆默]/.test(line)?0:size*.022);
}
function footer(g,time,caption,number) {
  rule(g,1290,3,ink);
  font(g,'Menlo',36);
  text(g,time,margin,1362,blue);
  fit(g,chinese,[caption],36,656);
  text(g,caption,201,1361,ink,'left',.7);
  font(g,'Menlo',28);
  text(g,number+' / 06',W-margin,1360,ink,'right');
}
async function render(dir) {
  const data=JSON.parse(fs.readFileSync(path.join(dir,'story.json'),'utf8'));
  const out=path.join(dir,'slides');
  fs.mkdirSync(out,{recursive:true});
  const preview=createCanvas(1128,996), p=preview.getContext('2d');
  p.fillStyle='#ddd'; p.fillRect(0,0,1128,996);
  const source=sharp(path.join(dir,'art.png'));
  for(let i=0;i<6;i++) {
    const number=String(i+1).padStart(2,'0');
    const [time,,en,cn,caption]=data.frames[i];
    const page=createCanvas(W,H), g=page.getContext('2d');
    g.lineJoin='round'; g.fillStyle=paper; g.fillRect(0,0,W,H);
    heading(g,data);
    dialogue(g,en,cn);
    const [left,top,r,b]=data.crops[i];
    const art=await source.clone().extract({left,top,width:r-left,height:b-top})
      .resize(926,655,{fit:'inside'}).png().toBuffer();
    const img=await loadImage(art);
    g.globalCompositeOperation='multiply'; g.filter='contrast(1.055)';
    g.drawImage(img,Math.round((W-img.width)/2),Math.round(908-img.height/2));
    g.globalCompositeOperation='source-over'; g.filter='none';
    footer(g,time,caption,number);
    const png=page.toBuffer('image/png');
    fs.writeFileSync(path.join(out,number+'.png'),png);
    const thumb=await sharp(png).resize(360,480).png().toBuffer();
    p.drawImage(await loadImage(thumb),12+372*(i%3),12+492*Math.floor(i/3));
  }
  fs.writeFileSync(path.join(dir,'preview.png'),preview.toBuffer('image/png'));
  console.log('EP'+data.no, out);
}
(async()=>{
  for (const dir of process.argv.slice(2)) await render(dir);
})().catch(err=>{ console.error(err); process.exitCode=1; });
