// Browser-only handouts. Never put the inline offline files into the mini tool ZIP.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,'game',name));
const context={};
for (const name of ['cases.js','frames.js']) vm.runInNewContext(read(name).toString(),context);
const out=path.join(root,'challenges');
fs.mkdirSync(out,{recursive:true});
const files=context.cases.map((item,i)=>{
  const id=String(i+1).padStart(2,'0');
  const name='case-'+id+'.html';
  const frame=context.frames[i];
  const jpeg=read(frame.src).toString('base64');
  // Prevent plain text previews in file managers. This is not a secrecy boundary.
  const result=Buffer.from(JSON.stringify([item.answer,...item.proof])).toString('base64');
  const page=`<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>雾灯酒店 · 第${id}关 · ${item.place}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f0ede7;color:#151723;font:16px/1.55 sans-serif}
main{max-width:min(610px,${(93*frame.width/frame.height).toFixed(2)}vh);min-width:min(100%,320px);margin:auto;background:#fffcf4}
article{position:relative}img{display:block;width:100%}nav{position:absolute;display:flex;left:1.5%;right:1.5%;top:${frame.top}%;bottom:1%}
button{font:inherit;font-weight:700;color:inherit;cursor:pointer}nav button{width:25%;background:none;border:0}
${i===0?'nav button:nth-child(2){width:25.5%}nav button:nth-child(3){width:22%}nav button:last-child{width:27.5%}':''}
nav button:focus-visible{outline:3px dashed #edaa17}footer{padding:7px;text-align:center;font-weight:600}
dialog{padding:18px;width:90%;max-width:390px;color:inherit;background:#fffcf4;border:3px solid #171b28;border-radius:10px}
dialog::backdrop{background:#11172ad1}h2{font-size:22px;margin:0;text-align:center}dialog button{width:100%;padding:8px;background:#ffda45;border:2px solid #111;border-radius:6px}
</style>
<main><article><img alt="${item.title.replace('|','')}？${item.question}" src="data:image/jpeg;base64,${jpeg}">
<nav aria-label="选择蒙面人">${['A','B','C','D'].map((key,j)=>'<button aria-label="'+key+'，'+item.people[j]+'"></button>').join('')}</nav></article>
<footer role="status">点击人物，找出蒙面人</footer></main>
<dialog hidden><h2></h2><p></p><p></p><button>再看原图</button></dialog>
<script>
const dialog=document.querySelector('dialog'),statusLine=document.querySelector('footer');
document.querySelectorAll('nav button').forEach((b,j)=>b.onclick=()=>{
  const [key,a,c]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('${result}'),x=>x.charCodeAt(0))));
  if('ABCD'[j]!==key){statusLine.textContent='再观察一下，重新选择。';return;}
  statusLine.textContent='点击人物，找出蒙面人';
  dialog.querySelector('h2').textContent='答对了！蒙面人是 '+key;
  dialog.querySelectorAll('p').forEach((p,k)=>p.textContent=k?c:a);
  dialog.hidden=false;
  if(dialog.showModal) dialog.showModal(); else {dialog.setAttribute('open','');dialog.scrollIntoView();}
});
dialog.querySelector('button').onclick=()=>{if(dialog.close) dialog.close();dialog.hidden=true;};
</script></html>`;
  fs.writeFileSync(path.join(out,name),page);
  return name;
});
execFileSync('zip',['-X','-q','-FS','../challenges.zip',...files],{cwd:out});
console.log(files.length,'standalone challenges');
