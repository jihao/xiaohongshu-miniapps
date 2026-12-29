// Put the music, the game's cat recordings and shot-synced foley on one clock.
const {execFileSync:run}=require('node:child_process'),path=require('node:path'),fs=require('node:fs')
const dest=path.resolve(process.argv[2]||__dirname)
const rate=48000,frames=30*rate,out=new Float32Array(frames*2)
const tau=Math.PI*2
function read(file,ch=1){
 const b=run('ffmpeg',['-loglevel','error','-i',path.resolve(__dirname,file),'-f','f32le','-ac',String(ch),'-ar',String(rate),'pipe:1'],{maxBuffer:20e6})
 return new Float32Array(b.buffer,b.byteOffset,b.length/4)
}
const mew=read('../../../web/assets/kitten.mp3'),boss=read('../../../web/assets/boss.mp3')
const music=read(fs.readdirSync(__dirname).find(f=>f.endsWith('.wav')),2)
let seed=123
const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1
const ramp=x=>Math.max(0,Math.min(1,x))
const windowed=(t,a,b,edge)=>ramp(Math.min((t-a)/edge,(b-t)/edge))
for(let i=0;i<frames;i++){
 const t=i/rate
 let level=.87-.27*windowed(t,0,1.8,.22)-.41*windowed(t,5.07,6.5,.2)-.25*windowed(t,16.4,18.65,.26)-.79*windowed(t,22.28,24.98,.2)-.14*windowed(t,24.95,26.7,.15)
 level*=ramp((30-t)/.08)
 for(let j=i*2;j<=i*2+1;j++)out[j]=music[j]*level
}
function put(start,dur,vol,fn,pan=0){
 const idx=Math.round(start*rate),n=Math.floor(dur*rate)
 for(let i=0;i<n;i++){
   const j=(idx+i)*2
   if(j<0||j>=out.length)continue
   const v=vol*fn(i/rate,i,i/n)*Math.min(1,i/90,(n-i)/290)
   out[j]+=v*(1-pan);out[j+1]+=v*(1+pan)
 }
}
function voice(start,b,offset,len,speed,gain,p=0){
 const n=Math.floor(offset*rate)
 put(start,len/speed,gain,(t,i)=>{let m=n+i*speed,k=Math.floor(m);return ((b[k]||0)*(1+k-m)+(b[k+1]||0)*(m-k))},p)
}
function sweep(start,dur,from,to,gain,decay=3,p=0){
 let phase=0
 put(start,dur,gain,(t,i,u)=>{
   phase+=tau*from*Math.pow(to/from,u)/rate
   return (Math.sin(phase)+.12*Math.sin(phase*2))*Math.exp(-decay*u)
 },p)
}
function whoosh(start,dur,gain){
 let a=0,b=0
 put(start,dur,gain,(t,i,u)=>{
   a+=(noise()-a)*(.019+.32*u);b+=(a-b)*.04
   return (a-b)*Math.sin(Math.PI*u)**2
 })
}
function smack(start,gain=1){
 whoosh(start-.10,.125,.32*gain)
 sweep(start,.14,680,78,.32*gain,4)
 sweep(start,.15,151,52,.42*gain,3.4)
 put(start,.08,.36*gain,(t,i,u)=>noise()*Math.exp(-6*u))
}
function bite(t,n=0){
 sweep(t,.097,670+68*n,189,.26,2.7)
 sweep(t+.026,.085,315,920,.11,2.1)
 let k=0
 put(t,.086,.175,(a,i,u)=>{k+=(noise()-k)*.49;return k*(1-u)**2*(1+.48*Math.sin(a*640))})
}
function coin(t){
 sweep(t,.23,1470,1463,.17,4);sweep(t+.07,.32,1970,1948,.15,4.7)
}
function boing(t){sweep(t,.17,255,910,.21,1.9);sweep(t+.09,.2,610,320,.115)}
for(const t of [.15,.37,.59,.815,1.035])smack(t,.84)
voice(.04,mew,6.35,.83,1.04,.68)
sweep(1.026,.34,265,57,.32)
whoosh(1.946,.214,.42);voice(2.16,mew,.18,1,1.15,.69)
for(const start of [2.1,18.65,26.825]){
 for(const [i,off] of [.7,1.407,2.122,2.844,3.574].entries()){
   if(i===4&&start!==18.65)continue
   bite(start+off,i)
 }
}
voice(5.20,boss,.1,1.18,1.12,.85)
sweep(5.22,.29,395,1250,.14,2.1)
boing(5.91)
sweep(6.49,.22,162,92,.29)
voice(6.74,mew,2.28,.98,1.12,.70,-.15)
for(const cut of [7.8,10.1,12.35,18.65,26.9])whoosh(cut-.14,.22,.37)
for(const start of [7.35,9.575,12.21]){
 for(const [i,off] of [.7,1.412,2.137,2.874,3.624,4.386,5.16,5.947].entries()){
  if(i>=3&&start<12)continue
  bite(start+off,i%4)
 }
}
for(const t of [9.20,9.39,9.55]){sweep(t,.12,1100,620,.074,2);whoosh(t,.15,.29)}
whoosh(11.57,.26,.42);coin(11.78)
voice(12.88,mew,2.28,.96,1.22,.71,.22)
coin(14.35)
voice(15.28,boss,.1,1.1,1.09,.71)
voice(16.60,boss,3.16,1.25,1.41,.7,.13)
for(const t of [17.168,17.564,17.96])smack(t,.63)
voice(17.53,mew,6.37,.8,1.22,.58,.25)
boing(18.74)
voice(21.75,boss,.12,1.21,.98,.77)
for(const t of [22.61,23.07,23.49]){
 sweep(t,.18,119,57,.53,4);sweep(t+.11,.14,101,55,.35,3.5)
}
voice(23.87,boss,3.16,1.28,1.32,.89)
sweep(23.95,.6,320,52,.18)
for(const off of [.695,.915,1.135,1.36,1.58])smack(23.95+off/.885,.85)
voice(24.87,mew,6.39,.8,1.10,.57)
sweep(25.74,.48,313,71,.23)
coin(25.84)
voice(26.98,mew,8.04,1.17,1.07,.69)
coin(29.16)
whoosh(29.805,.192,.34)
for(let i=0;i<out.length;i++)out[i]=Math.tanh(1.36*out[i])*.96
run('ffmpeg',['-y','-v','error','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-codec:a','pcm_s24le',dest+'/mix.wav'],{input:Buffer.from(out.buffer)})
