// Offline data textures. No canvas readback or procedural texture setup on the phone.
const fs = require('node:fs');
const zlib = require('node:zlib');
const vm = require('node:vm');
const river = vm.runInNewContext(fs.readFileSync('web/river.js','utf8') + '\nriver');
const sat = x => Math.max(0, Math.min(1,x));
const byte = x => Math.round(255*sat(x));
function uint(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const payload = Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([uint(data.length),payload,uint(zlib.crc32(payload))]);
}
function png(name,n,pixel) {
  const raw = Buffer.alloc(n*(3*n+1));
  let offset = 0;
  for (let y=0;y<n;y++) {
    raw[offset++] = 1; // Sub filter
    let prev = [0,0,0];
    for (let x=0;x<n;x++) {
      const rgb = pixel((x+.5)/n,(y+.5)/n);
      for(let k=0;k<3;k++) raw[offset++] = rgb[k]-prev[k];
      prev = rgb;
    }
  }
  fs.writeFileSync('web/'+name+'.png', Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(n),uint(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
}
function distance(x,y,poly) {
  let inside=false, d=Infinity;
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2) {
    const dx=poly[i]-poly[j], dy=poly[i+1]-poly[j+1];
    const a=x-poly[j], b=y-poly[j+1];
    if ((poly[i+1]>y)!=(poly[j+1]>y) && a<dx*b/dy) inside=!inside;
    const p=sat((dx*a+dy*b)/(dx*dx+dy*dy));
    d=Math.min(d,(a-dx*p)**2+(b-dy*p)**2);
  }
  return Math.sqrt(d)*(inside ? 1 : -1);
}
png('banks',1024,(u,v)=>{
  const x=u*river.size,y=v*river.size;
  const bank=distance(x,y,river.outlines[0]);
  if(bank < -3) return [0,0,0];
  let rock=Infinity;
  for(const outline of river.outlines.slice(1)) rock=Math.min(rock,-distance(x,y,outline));
  const edge=Math.min(bank,rock);
  if(edge < -3) return [0,0,0];
  const depth=.1+.82*sat(bank/78)**.73 + .075*Math.sin(x*.014+y*.009)+.045*Math.sin(y*.027-x*.016);
  // Green stores signed shore distance with a 3px outside margin. Blue fades turbulence near steps.
  const fade=sat(rock/(y<646?19:12));
  return [byte(depth*(.58+.42*fade)),byte((edge+3)/42),byte(fade)];
});

let seed=743;
function random() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
function lattice(n) {
  const values=Array.from({length:n*n},random);
  return (x,y)=>values[(x+n)%n+((y+n)%n)*n];
}
const smooth = x=>x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;
function field(n) {
  const sample=lattice(n);
  return (u,v)=>{
    const x=Math.floor(u*n),y=Math.floor(v*n),t=smooth(u*n-x);
    return mix(mix(sample(x,y),sample(x+1,y),t),mix(sample(x,y+1),sample(x+1,y+1),t),smooth(v*n-y));
  };
}
function noise() {
  const levels=[8,16,32,64,128,256].map(field);
  return (u,v)=>byte(.5+levels.reduce((sum,f,i)=>sum+(f(u,v)-.5)*[.43,.35,.29,.21,.15,.09][i],0));
}
const red=noise(),green=noise(),n=12,fx=lattice(n),fy=lattice(n);
png('ripples',512,(u,v)=>{
  let first=10, second=10;
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
    const x=Math.floor(u*n)+i,y=Math.floor(v*n)+j;
    const d=(x+.1+.8*fx(x,y)-u*n)**2+(y+.1+.8*fy(x,y)-v*n)**2;
    if(d<first){second=first;first=d;} else if(d<second) second=d;
  }
  const gap=Math.sqrt(second)-Math.sqrt(first);
  return [red(u,v),green(u,v),byte(Math.exp(-gap*17))];
});
