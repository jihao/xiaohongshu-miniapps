const {createCanvas,loadImage}=require('@napi-rs/canvas'), sharp=require('sharp'),fs=require('fs');
const [dir,tmp]=process.argv.slice(2), data=JSON.parse(fs.readFileSync(dir+'/story.json'));
const W=1800,H=2400,c=createCanvas(W,H),g=c.getContext('2d');
const ink='#141417',blue='#073dec',sun='#ffda38',cn='Hiragino Sans GB',en='Arial Black';
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
function measure(s){return g.measureText(s).width}
function fit(s,size,max,font){
  do{g.font=(font===en?'900 ':'700 ')+size+'px "'+font+'"';g.letterSpacing=(font===en?-size*.045:0)+'px';size--}while(measure(s)>max);
  return size+1
}
function label(s,x,y,size,max,color=ink,font=cn,align='left',stroke=0){
  g.textAlign=align;
  fit(s,size,max,font);
  if(stroke){g.lineWidth=stroke;g.strokeStyle=color;g.strokeText(s,x,y)}
  g.fillStyle=color;g.fillText(s,x,y)
}
function underline(x,y,w,h){
  g.fillStyle=sun;g.beginPath();
  for(const [u,v] of [[0,.2],[.99,-.08],[1,.7],[.96,.72],[.99,.87],[0,1.12],[.012,.7]])g.lineTo(x+u*w,y+v*h);
  g.closePath();g.fill()
}
(async()=>{
  rect(0,0,W,H,'white');g.lineJoin='round';
  label('“',50,134,119,100,blue,'Georgia');
  label('职场英语潜台词',118,93,53,500,blue,cn,'left',2);
  label('VOL. '+data.no+'   '+data.topic,1747,91,45,730,blue,cn,'right',1.4);
  rect(53,127,1694,5,blue);
  let title=data.title+(/[？。！]$/.test(data.title)?'':'！');
  label(title,46,273,127,1220,ink,cn,'left',7);
  label('蓝字读对白',1745,199,43,440,blue,cn,'right',1.2);
  label('黑字听加哥心声',1745,268,43,450,ink,cn,'right',1.2);
  for(let i=0;i<6;++i){
    const [time,name,line,aside,caption]=data.frames[i],row=i>>1,col=i%2;
    let [left,top,r,b]=data.crops[i];
    const img=await sharp(dir+'/art.png').extract({left,top,width:r-left,height:b-top}).png().toBuffer();
    fs.writeFileSync(tmp+'/'+(i+1)+'.png',img);
    const x=49+col*865,y=324+row*683,w=837,h=659,mid=x+w/2;
    g.strokeStyle=ink;g.lineWidth=4;g.strokeRect(x,y,w,h);
    const parts=line.split('|');
    const z=Math.min(...parts.map(t=>fit(t,parts.length===1?94:78,w-49,en)));
    if(z<61)console.warn('check',line,z);
    const baseline=parts.length===1?111:30+z;
    for(let k=0;k<parts.length;++k)label(parts[k],mid,y+baseline+k*z,z,w-44,blue,en,'center');
    const ty=y+baseline+(parts.length-1)*z+89;
    const [a,key,tail]=aside.split('*'),text=a+key+tail;
    const f=fit(text,75,w-41,cn),sx=mid-measure(text)/2+f*.16;
    underline(sx+measure(a)-5,ty-f*.24,measure(key)+11,f*.35)
    label(text,sx,ty,f,w-40,ink,cn,'left',3.1);
    const ay=ty+22,ah=y+571-ay;
    const scale=Math.min((w-42)/(r-left),ah/(b-top)),dw=(r-left)*scale,dh=(b-top)*scale;
    g.drawImage(await loadImage(img),x+(w-dw)/2,ay+(ah-dh)/2,dw,dh);
    rect(x+28,y+585,w-56,2,ink);
    label(time,x+27,y+637,40,133,blue,'Menlo');
    const extra=Math.max(0,name.length-2)*33;
    label(name,x+177,y+635,36,100+extra,ink,cn,'left',1);
    label(caption,x+277+extra,y+635,35,w-297-extra,ink,cn,'left',.4);
  }
  fs.writeFileSync(dir+'/comic.png',c.toBuffer('image/png'));
  await sharp(dir+'/comic.png').resize(810).toFile(tmp+'/proof.png')
})()
