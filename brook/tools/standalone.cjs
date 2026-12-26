// File URLs cannot reliably supply textures to WebGL. Inline only for the standalone web demo.
const fs=require('node:fs');
const read=name=>fs.readFileSync('web/'+name,'utf8');
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="\.\/style.css">/,()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="\.\/(.+?)"><\/script>/g,(_,name)=>'<script>'+read(name)+'</script>')
  .replace(/\.\/(bed.jpg|banks.png|ripples.png)/g,(_,name)=>
    'data:image/'+(name==='bed.jpg'?'jpeg':'png')+';base64,'+fs.readFileSync('web/'+name).toString('base64'));
fs.writeFileSync('brook.html',html);
