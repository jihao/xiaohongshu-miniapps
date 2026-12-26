// Slice the generated 2x2 sheets. Keep original paintings outside the upload package.
const sharp=require('sharp');
const fs=require('node:fs');
const path=require('node:path');
process.chdir(__dirname);
const out='web/art/moments';
const source='art-source/cast-v2';
const kinds=['warm','hurt','booth','date'];
async function montage(tiles,cols,w,h,file){
  const width=cols*(w+4)-4,height=Math.ceil(tiles.length/cols)*(h+4)-4;
  const images=tiles.map((input,i)=>({input,left:i%cols*(w+4),top:Math.floor(i/cols)*(h+4)}));
  await sharp({create:{width,height,channels:3,background:'#fff6ec'}})
    .composite(images).jpeg({quality:92}).toFile('docs/'+file+'.jpg');
}
async function main(){
  fs.mkdirSync(out,{recursive:true});
  const plates=[],faces=[],expressions=[];
  await sharp(source+'/cover.png').resize({width:940,withoutEnlargement:true})
    .jpeg({quality:88,mozjpeg:true}).toFile('web/art/cover.jpg');
  for(let hero=0;hero<8;hero++){
    const portrait=sharp(source+'/portraits/'+hero+'.png');
    await portrait.clone().jpeg({quality:86,mozjpeg:true}).toFile('web/art/'+hero+'.jpg');
    const face=portrait.extract({left:100,top:0,width:560,height:524});
    faces.push(await face.clone().resize(290,271).png().toBuffer());
    expressions.push(await face.resize(202,190).png().toBuffer());
    const input=source+'/sheets/'+hero+'.png';
    const {width,height}=await sharp(input).metadata();
    const w=Math.floor(width/2),h=Math.floor(height/2);
    for(let n=0;n<4;n++){
      const tile=sharp(input).extract({left:n%2*w+3,top:Math.floor(n/2)*h+3,width:w-6,height:h-6});
      await tile.jpeg({quality:n===3?87:n===2?82:76,mozjpeg:true}).toFile(path.join(out,hero+'-'+kinds[n]+'.jpg'));
      if(n===3) plates.push(await tile.resize(306,408).png().toBuffer());
      else expressions.push(await sharp(path.join(out,hero+'-'+kinds[n]+'.jpg'))
        .extract({left:58,top:0,width:420,height:n===2?465:394}).resize(202,190,{position:'bottom'}).png().toBuffer());
    }
  }
  await sharp(source+'/sheets/8.png').resize(858).jpeg({quality:87,mozjpeg:true}).toFile(out+'/7-snow.jpg');
  await montage(plates,4,306,408,'dates');
  await montage(faces,4,290,271,'faces');
  await montage(expressions,4,202,190,'expressions');
}
main().catch(err=>{console.error(err);process.exitCode=1});
