// Prepare the RedApp target separately from the standalone browser edition.
const fs=require('node:fs'),path=require('node:path'),{transformSync}=require('esbuild');
const out=path.resolve(process.argv[2]),web=path.join(__dirname,'../web');
fs.mkdirSync(out);
fs.cpSync(path.join(web,'assets'),path.join(out,'assets'),{recursive:true});
function convert(name,content){
  if(name==='index.html'){
    return content.replace(/<a id="saveNote"[^>]*>.*?<\/a>/,'').replace('>复制文案<','>选中文案<');
  }
  if(name==='style.css')return content.replace(',#saveNote','').replaceAll('inset:0;', 'top:0;bottom:0;left:0;right:0;')
    .replace('place-items:center','align-items:center;justify-items:center')
    .replace('height:min(54vw','height:32vh;height:min(54vw')
    .replace('height:min(40vw','height:21vh;height:min(40vw')
    .replace('width:min(23%', 'width:var(--dish);height:var(--dish);width:min(23%')
    +'\n@supports (aspect-ratio:1){.shop .snack{height:auto}}\n@supports not (top:env(safe-area-inset-top)){#screen{top:var(--safe-area-inset-top,0px);left:0;right:0;bottom:var(--safe-area-inset-bottom,0px)}}\n';
  if(name==='note.js'){
    content=content.replace(/^.*\$\('saveNote'\).*$/gm,'')
      .replace(/\$\('copyNote'\)\.onclick=[\s\S]*?return \{prepare,close\}/,`$('copyNote').onclick=()=>{
      const copy=$('noteCopy');copy.focus();copy.select();
      $('noteHint').textContent='文案已选中，长按复制';
    };
    return {prepare,close}`);
  }
  if(name==='game.js'){
    content=content.replace(/get:key=>localStorage[\s\S]*?setItem\(key,value\)/,
      "get:()=>null,set:()=>{}")
      .replaceAll('ctx.roundRect(', 'boxPath(ctx,')
      .replace('  function createKitchen',`  function boxPath(c,x,y,w,h,r){
    if (c.roundRect) return c.roundRect(x,y,w,h,r);
    r=Math.min(w/2,h/2,r);
    c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  }
  function createKitchen`);
  }
  if(name==='ladder.js')content=content.replace('fetchBoard().finally(()=>{loading=null;})',
    'fetchBoard().then(value=>{loading=null;return value},e=>{loading=null;throw e})');
  content=content.replaceAll('.replaceChildren()',".textContent=''").replaceAll('})(globalThis);','})(window);');
  return transformSync(content,{target:'es2017',charset:'utf8',legalComments:'none'}).code;
}
for(const file of fs.readdirSync(web).filter(f=>/\.(js|css|html)$/.test(f))){
  const code=convert(file,fs.readFileSync(path.join(web,file),'utf8'));
  if(/navigator\.clipboard|localStorage|saveNote|<a[^>]+download|OffscreenCanvas|new Worker|WebAssembly/.test(code))throw Error('Review target '+file);
  fs.writeFileSync(path.join(out,file),code);
}
