// Local 3:4 publication graphics. covers.woff2 is a Ma Shan Zheng subset
// under the SIL Open Font License (copyright and full license in web/style.css).
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const out=path.join(__dirname,'../docs/发布计划');
const plan=[
  ['01-第四台洗衣机',0,0,'交班照里，明明只有三台','第四台谁开的？','关掉监控，还是走近那盏红灯？','#ff9777'],
  ['02-失踪的值班员',2,11,'上了一个夜班','我没能下班','第三只幽灵出现，玻璃里就多了一个我。','#ff846a'],
  ['03-小满的纸船',11,15,'一直以为她想进来','她只想回家。','一只纸船，装着她等了很久的清晨。','#ffd58b'],
  ['04-要不要开门',1,5,'凌晨一点，门外有个小女孩','你会给她开门吗？','她说妈妈还在里面。店里却只有我。','#ffca68']
];
async function run(){
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage();
    await p.goto(pathToFileURL(path.join(__dirname,'../play.html')).href);
    const font=fs.readFileSync(path.join(__dirname,'covers.woff2')).toString('base64');
    await p.evaluate(async data=>{
      const face=new FontFace('CoverBrush','url(data:font/woff2;base64,'+data+')');
      document.fonts.add(await face.load());
      await document.fonts.ready;
    },font);
    for(const [index,part] of plan.entries()){
      const dir=path.join(out,part[0]);
      fs.mkdirSync(dir,{recursive:true});
      const images=await p.evaluate(async ({part,index})=>{
        const [,art,question,lead,hook,footer,accent]=part;
        const a=window.laundryCards;
        const canvas=document.createElement('canvas');
        canvas.width=1080;canvas.height=1440;
        document.body.appendChild(canvas);
        const c=canvas.getContext('2d');
        const cream='#fff0d2',mono='monospace',song='"Songti SC",serif',sans='"PingFang SC",sans-serif';
        const text=(...args)=>a.text(c,...args);
        const exportJpeg=()=>canvas.toDataURL('image/jpeg',.95).split(',')[1];
        const base='#04171b';
        c.fillStyle=base;c.fillRect(0,0,1080,1440);
        const height=art===11?790:1080,top=art===11?133:0;
        c.save();c.translate(0,top);await a.scene(c,art,height,.5);c.restore();
        a.fade(c,top,top+height,[[0,'#04171b'],[.23,'#04171b00'],[.56,'#04171b00'],[.86,'#04171bf2'],[1,base]]);
        c.fillStyle='#ed6047';c.beginPath();c.arc(83,86,12,0,Math.PI*2);c.fill();
        text('夜 班 档 案     /     0'+(index+1),117,87,37,cream,'left',sans);
        text('规则怪谈洗衣店',1015,87,53,cream,'right','CoverBrush',400);
        a.line(c,65,150,950,'#f5d99699');
        const time=['00:15','03:10','04:25','01:20'][index];
        c.fillStyle='#031316de';c.fillRect(67,186,191,63);
        text(time,162,219,41,cream,'center',mono);
        if(index===0){
          c.strokeStyle=accent;c.lineWidth=6;
          c.beginPath();c.ellipse(911,577,105,116,.23,-1.24,5.36);c.stroke();
          c.beginPath();c.moveTo(784,384);c.lineTo(843,452);c.lineTo(807,441);c.moveTo(843,452);c.lineTo(841,414);c.stroke();
        }
        if(index===1){
          c.save();c.translate(843,674);c.rotate(-.12);c.strokeStyle=accent;c.lineWidth=6;
          c.fillStyle='#22090ee0';c.fillRect(-149,-55,298,110);c.strokeRect(-149,-55,298,110);
          text('幽灵  3 / 3',0,1,52,accent,'center',sans);c.restore();
        }
        c.save();c.shadowColor='#000';c.shadowBlur=24;
        text(lead,69,893,65,cream,'left',song,900);
        text(hook,47,1047,Math.min(176,Math.floor(1020/hook.length)),accent,'left','CoverBrush',400,1010);
        c.restore();
        a.line(c,70,1192,940,'#e1c99680');
        text(footer,70,1266,45,cream,'left',song,700,940);
        text('互 动 故 事   /   二 十 幕',70,1362,31,'#b5c5bd','left',sans,500);
        text('下一张，换你选   →',1010,1362,35,accent,'right',sans);
        const cover=exportJpeg();
        await a.draw(canvas,question);
        const card=exportJpeg();
        canvas.remove();
        return [cover,card];
      },{part,index});
      images.forEach((img,i)=>fs.writeFileSync(path.join(dir,i?'02-互动题卡.jpg':'01-封面.jpg'),Buffer.from(img,'base64')));
      console.log(part[0]);
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exit(1);});
