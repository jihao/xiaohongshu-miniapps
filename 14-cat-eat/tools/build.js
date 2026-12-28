// Inline each shared image once, including assets used by both Canvas and CSS.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'..','web',name));
let html = read('index.html').toString();
const images=new Map();
function register(name) {
  if (!images.has(name)) images.set(name,'img'+images.size);
  return images.get(name);
}
for (const file of ['style.css','shops.js','special.js','voices.js','shift.js','scuffle.js','work.js','ladder.js','standings.js','note.js','game.js']) {
  const css=file.endsWith('.css');
  const tag=css?'style':'script';
  const src=css?'<link rel="stylesheet" href="style.css">':'<script src="'+file+'"></script>';
  const code=css
    ? read(file).toString().replace(/url\((assets\/[a-z]+\.webp)\)/g,(_,name)=>'var(--'+register(name)+')')
    : read(file).toString().replace(/'(assets\/[a-z]+\.(?:webp|mp3))'/g,(_,name)=>'embedded.'+register(name));
  html=html.replace(src,()=>'<'+tag+'>\n'+code+'\n</'+tag+'>');
}
const data={};
for (const [name,id] of images) data[id]=(name.endsWith('.mp3')?'data:audio/mpeg;base64,':'data:image/webp;base64,')+read(name).toString('base64');
const bootstrap='<script>const embedded='+JSON.stringify(data)+';'+
  'for(const [id,uri] of Object.entries(embedded)) if(uri.startsWith("data:image")) document.documentElement.style.setProperty("--"+id,"url("+uri+")");</script>';
html=html.replace('</head>',()=>bootstrap+'\n</head>');
const dest = process.argv[2] || path.join(__dirname,'..','release','今天偷偷吃什么-十店版.html');
fs.writeFileSync(dest,html);
console.log(dest, Buffer.byteLength(html), 'bytes');
