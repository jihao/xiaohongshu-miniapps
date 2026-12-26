// Find the quietest white gutter in each row of a 2 by 3 sheet.
// Only writes layout coordinates. The original artwork stays untouched.
const fs = require('node:fs'), sharp = require('sharp');
async function measure(folder) {
  const file=folder+'/story.json', story=JSON.parse(fs.readFileSync(file,'utf8'));
  const {data,info:{width:w,height:h}}=await sharp(folder+'/art.png').greyscale().raw().toBuffer({resolveWithObject:true});
  function gap(axis, start,end, ideal, range) {
    let best=Infinity,pos;
    for(let i=Math.round(ideal-range); i<=ideal+range; i++) {
      let value=Math.abs(i-ideal)/range;
      for(let j=start;j<end;j++) {
        for(let offset=-2;offset<=2;offset++) {
          const pixel=data[axis=='y'?(i+offset)*w+j:j*w+i+offset];
          if(pixel<205)value+=(205-pixel)/200;
        }
      }
      if(value<best){best=value;pos=i}
    }
    if(best>6)console.log('inspect',story.no,axis,pos,Math.round(best));
    return pos
  }
  let ys=[0,gap('y',0,w,h/3,h*.063),gap('y',0,w,2*h/3,h*.063),h];
  story.crops=[];
  for(let i=0;i<3;i++) {
    let y=ys[i],b=ys[i+1],x=gap('x',y,b,w/2,w*.064);
    for(const [left,right] of [[0,x],[x,w]]) {
      let xl=right,xr=left,yt=b,yb=y;
      for(let v=y;v<b;v++) for(let u=left;u<right;u++) {
        if(data[v*w+u]<150){xl=Math.min(xl,u);xr=Math.max(xr,u);yt=Math.min(yt,v);yb=Math.max(yb,v)}
      }
      story.crops.push([Math.max(left,xl-8),Math.max(y,yt-8),Math.min(right,xr+9),Math.min(b,yb+9)])
    }
  }
  console.log(story.no,w,h,ys)
  fs.writeFileSync(file,JSON.stringify(story,null,2)+'\n')
}
(async()=>{for(const dir of process.argv.slice(2)) await measure(dir)})()
