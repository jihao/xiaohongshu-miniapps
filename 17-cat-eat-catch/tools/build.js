// Build a standalone browser edition. The mini tool only uses native storage.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,'web',name));
const assets=new Map();
function add(file){
  if(!assets.has(file)) assets.set(file,'asset'+assets.size);
  return assets.get(file);
}
const css=read('style.css').toString().replace(/url\((assets\/[^)]+)\)/g,(_,file)=>'var(--'+add(file)+')');
let html=read('index.html').toString().replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>');
html=html.replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>{
  const code=read(file).toString().replace(/'(assets\/[a-z]+\.(?:webp|mp3))'/g,(_,name)=>'embedded.'+add(name));
  return '<script>'+code+'</script>';
});
const data={};
for(const [file,id] of assets){
  data[id]='data:'+(file.endsWith('.mp3')?'audio/mpeg':'image/webp')+';base64,'+read(file).toString('base64');
}
const boot='<script>const embedded='+JSON.stringify(data)+';'+
 'Object.keys(embedded).forEach(id=>document.documentElement.style.setProperty("--"+id,"url("+embedded[id]+")"));'+
 'window.catOffline=key=>({read:()=>localStorage.getItem(key),write:data=>localStorage.setItem(key,data)});</script>';
html=html.replace('</head>',()=>boot+'</head>');
if (/assets\/|<script src=|<link rel="stylesheet"/.test(html)) throw Error('离线文件仍有外部引用');
fs.mkdirSync(path.join(root,'release'),{recursive:true});
const dest=path.join(root,'release','有猫在撒谎.html');
fs.writeFileSync(dest,html);
console.log(dest,Buffer.byteLength(html),'bytes');
