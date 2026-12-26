// Pack the six selected original cutouts into existing atlas slots, keeping IDs stable.
// Run with Playwright and Chrome, as for test.cjs. No source PNG enters the ZIP.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const png=name=>'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'source',name+'.png')).toString('base64')
const slots={
  // [one-based destination slot, PNG name, one-based source slot or entire portrait]
  face2:[[2,'casting4',4]],
  kface:[[1,'casting4',1],[2,'dimple']],
  kface2:[[1,'casting6',3],[3,'casting6',4],[4,'casting4',2]]
}
async function pack(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage()
    for(const [name,mapping] of Object.entries(slots)){
      const src={original:png(name)}
      for(const [,sheet] of mapping)src[sheet]=png(sheet)
      const data=await page.evaluate(async({src,mapping})=>{
        const sheets={}
        for(const [key,url] of Object.entries(src)){
          const img=new Image()
          img.src=url
          await img.decode()
          sheets[key]=img
        }
        const atlas=document.createElement('canvas')
        const {original}=sheets
        atlas.width=original.width
        atlas.height=original.height
        const context=atlas.getContext('2d')
        context.drawImage(original,0,0)
        context.imageSmoothingQuality='high'
        function cell(img,index){
          if(!index)return [0,0,img.width,img.height]
          const size=img.height/2,cols=img.width/size
          return [(index-1)%cols*size,Math.floor((index-1)/cols)*size,size,size]
        }
        for(const [slot,key,index] of mapping){
          const dst=cell(original,slot)
          const image=sheets[key]
          context.clearRect(...dst)
          context.drawImage(image,...cell(image,index),...dst)
        }
        return atlas.toDataURL('image/webp',.86)
      },{src,mapping})
      if(!data.startsWith('data:image/webp;'))throw Error('WebP unavailable')
      const output=Buffer.from(data.split(',')[1],'base64')
      fs.writeFileSync(path.join(__dirname,'../web/art',name+'.webp'),output)
      console.log(name,output.length)
    }
  }finally{await browser.close()}
}
pack().catch(e=>{console.error(e);process.exitCode=1})
