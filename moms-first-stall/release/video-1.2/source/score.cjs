const fs=require('node:fs')
const S=48000,N=28*S,T=Math.PI*2, sin=Math.sin,exp=Math.exp
const L=new Float32Array(N),R=new Float32Array(N),SL=new Float32Array(N),SR=new Float32Array(N)
let seed=198971
function rnd(){seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/2147483648-1}
const hz=n=>440*2**((n-69)/12)
function put(time,dur,amp,pan,rev,fn){
 let i=Math.floor(S*time), l=Math.sqrt(1-pan)*amp,r=Math.sqrt(1+pan)*amp
 for(let n=0;n<S*dur&&i<N;n++,i++){
  const t=n/S,v=fn(t,n)*Math.min(1,Math.max(0,(dur-t)*80))
  if(i>=0){L[i]+=l*v;R[i]+=r*v;SL[i]+=l*v*rev;SR[i]+=r*v*rev}
 }
}
function keys(time,n,dur,g=.09,pan=0){
 let w=hz(n)*T
 put(time,dur+.3,g,pan,.32,(t)=>{
 const u=w*t, e=Math.min(t*140,1)*exp(-t*1.65)*exp(-Math.max(0,t-dur)*13)
 return e*(sin(u+.59*sin(2.001*u)*exp(-t*5))+.11*sin(2.002*u+.2)+.09*sin(3.015*u)*exp(-t*6)+.03*sin(6.06*u)*exp(-t*14))
 })
}
function mallet(time,n,g=.11,pan=0,d=1) {
 const w=hz(n)*T
 put(time,1.28*d,g,pan,.42,(t)=>{
 let p=t*w
 return (1-exp(-t*500))*exp(-t*4/d)*(.7*sin(p)+.29*sin(2.002*p)*exp(-2*t)+.09*sin(3.99*p)*exp(-10*t)+.12*sin(5.1*p)*exp(-20*t))
 })
}
function pad(time,n,d,g,pan){
 const w=hz(n)*T
 put(time,d+.65,g,pan,.4,t=>Math.min(1,t*3)*exp(-Math.max(0,t-d)*6)*(.55*sin(w*t)+.38*sin(w*t*1.004)+.12*sin(w*t*2.001)))
}
function lead(time,n,d,g,pan=0){
 const w=hz(n)*T
 put(time,d+.28,g,pan,.33,t=>{
 const p=t*w+.023*sin(5.5*T*t)
 const e=Math.min(1,t*80)*exp(-t*2)*exp(-Math.max(0,t-d)*22)
 return e*(.82*sin(p)+.15*sin(2*p)+.13*sin(3*p)+.066*sin(5*p)+.035*sin(7*p))
 })
 mallet(time,n+12,.3*g,pan-.06,.44)
}
function bass(time,n,d,g){
 const w=hz(n)*T
 put(time,d+.15,g,0,.06,t=>Math.min(1,t*90)*exp(-t*2.3)*exp(-Math.max(0,t-d)*30)*(sin(w*t+.22*exp(-t*20))+.34*sin(2*w*t)+.075*sin(3*w*t)))
}
function kick(time,g){
 put(time,.28,g,0,.04,t=>(1-exp(-t*1400))*exp(-t*16)*(sin(302*t+15*(1-exp(-t*64)))+.16*rnd()*exp(-t*160)))
}
function hat(time,g,d=.066,pan=.28){
 let last=0
 put(time,d*2,g,pan,.16,t=>{const x=rnd(),v=x-last;last=x;return v*.6*Math.min(1,t*800)*exp(-t*5/d)})
}
function rim(time,g){
 let m=0
 put(time,.17,g,-.1,.27,t=>{
 m+=.45*(rnd()-m)
 return (sin(1730*t)+.65*sin(3120*t))*exp(-t*50)+m*1.75*exp(-t*21)
 })
}
function swish(time,len,g) {
 let r=0,v=0
 put(time,len,g,.16,.21,t=>{
  const e=sin(Math.PI*t/len)**2
  r+=(rnd()-r)*(.06+.15*e);v+=.06*(r-v)
  return e*(r-v)
 })
}
function tick(t,n=74){
 put(t,.085,.072,.13,.16,u=>sin(T*hz(n)*u*(1+u*2))*exp(-u*43))
 put(t+.037,.108,.066,.05,.19,u=>sin(T*hz(n+7)*u)*exp(-u*37))
}
function bell(t,f){
 for(const [ratio,g,d] of [[1,.063,1.5],[2.01,.019,1.14],[2.76,.012,.5],[4.1,.009,.26]])
 put(t,d*1.8,g,-.17,.55,u=>Math.min(1,u*190)*sin(f*ratio*T*u+.18*sin(u*24))*exp(-u*3.4/d))
}
const bars=[
 [43,[55,59,62,69]], [40,[55,59,62,66]], [36,[52,55,59,62]], [38,[54,57,60,64]],
 [43,[55,59,62,69]], [47,[54,57,59,62]], [36,[52,55,59,64]], [38,[52,57,60,62]],
 [40,[55,59,62,66]], [38,[54,57,60,64]], [36,[52,55,59,62]], [43,[55,59,62,69]],
 [45,[55,60,64,67]], [43,[55,59,62,69]]
]
const song=[
 [[0,71,.45],[1,74,.46],[1.52,76,.9],[3,74,.65],[3.55,71,.4]],
 [[0,67,1.15],[1.5,69,.5],[2,71,.8],[3,74,.75]],
 [[0,76,.45],[.52,79,.8],[1.5,76,.4],[2,74,1.15],[3.5,71,.35]],
 [[0,69,.8],[1,66,.7],[2,69,.5],[2.54,71,.35],[3,74,.6]],
 [[0,71,.35],[.5,74,.42],[1,76,.75],[2,79,.7],[3,81,.43],[3.52,79,.35]],
 [[0,78,1.8],[2.4,74,.5],[3,71,.7]],
 [[1,67,.92],[2,71,1.1],[3.5,74,.38]],
 [[0,76,1.15],[1.5,74,1.3],[3.5,69,.42]],
 [[0,71,1.4],[1.5,67,.6],[2.5,64,.8]],
 [[0,66,1.2],[1.5,69,.46],[2,74,.75]],
 [[0,76,1.48],[1.5,79,1.05],[3,76,.74]],
 [[0,74,1.1],[1.5,71,.42],[2,69,.75],[3,67,.75]],
 [[0,69,.8],[1,72,.45],[1.5,71,.42],[2,69,.5],[2.5,66,.76],[3.5,69,.45]],
 [[0,67,2.8]]
]
bars.forEach(([root,ch],i)=>{
 const time=2*i,soft=i>=6&&i<=11,ending=i===13
 for(let a=0;a<4;a++){
   const pan=(a-1.6)*.23
   keys(time+a*.016,ch[a],soft||ending?1.75:.68,soft?.051:.059,pan)
   if(soft||ending)pad(time,ch[a],1.68,.023,pan)
   if(!soft&&!ending)keys(time+.767+a*.012,ch[a],.31,.037,pan)
 }
 bass(time,root,soft?1.48:.61,soft?.082:.126)
 if(!ending)bass(time+1.26,root+7,.31,soft?.045:.082)
 const arp=soft?[0,1,2,3,2,1,2,3]:[0,1,2,1,3,1,2,3]
 arp.forEach((x,j)=>{
   if((i===9&&j>4)||(ending&&j>3))return
   mallet(time+j*.25+.012*(j%2),ch[x]+12,soft?.034:.041,(j%2===0?-.43:.4),.64)
 })
 for(const [beat,n,d] of song[i]){
   if(!soft||i>=10){
    lead(time+.5*beat,n,.5*d,i>=10?.088:.09,.045)
    if(i>=10)keys(time+.5*beat,n-12,d*.44,.043,-.32)
   }else{
    mallet(time+.5*beat,n,.092,-.05,1.28)
    keys(time+.5*beat,n-12,d*.4,.06,.13)
   }
 }
 if((!soft||i>=10)&&!ending){
  const v=i>=10?.46:1
  kick(time,.18*v);kick(time+1,.12*v)
  if(i>0&&i<6)kick(time+1.267,.088)
  rim(time+.51,.052*v);rim(time+1.51,.049*v)
  for(let j=0;j<8;j++)hat(time+.25*j+(j%2)*.014,(j%2?.022:.012)*v,j===7?.105:.071,j%2?.42:-.4)
 }
})
// 手势、收银声、算盘和下课铃。
for(const t of [4.39,5.9,6.49,7.91,8.91,10.09,16.48,18.09,19.88])tick(t,t>12?69:76)
for(const v of [0.25,2.8,11.76,15.55,19.84,24.32])swish(v,.29,.088)
for(const [i,n] of [79,83,86,91].entries())mallet(10.24+i*.084,n,.109,i*.21-.31,.83)
bell(12.04,784);bell(12.37,784)
for(let k=0;k<8;k++)rim(14.39+k*.064+.015*rnd(),k%2?.019:.031)
for(const [i,n] of [67,72,76,79].entries())mallet(19.94+i*.083,n,.066,.13,.75)
for(let j=0;j<8;j++){
  let m=0;put(21.6+.119*j,.1,.029,-.1,.11,t=>{m+=.23*(rnd()-m);return m*sin(31*t)})
}
for(let j=0;j<9;j++)put(12.5+j*.68+rnd()*.06,.26,.0036,.65,.38,t=>sin(19122*t+1.35*sin(87*t))*(.52+.48*sin(169*t))*sin(11.9*t))
for(const [i,n] of [67,71,74,79].entries())mallet(26.03+i*.107,n,.073,i*.18-.2,1.35)
for(const [del,fb,pan] of [[.073,.34,.71],[.095,.36,-.64],[.138,.24,.42],[.182,.2,-.32],[.249,.19,.29],[.378,.12,-.28]]) {
 const step=Math.floor(del*S)
 for(let i=step;i<N;i++){
  const a=i-step
  L[i]+=(SL[a]*.68+SR[a]*.32)*fb*(1-pan)*.57
  R[i]+=(SR[a]*.68+SL[a]*.32)*fb*(1+pan)*.57
 }
}
const buf=Buffer.alloc(N*4)
for(let i=0;i<N;i++){
 const k=Math.min(1,i/320,(N-i)/19000)
 buf.writeInt16LE(Math.round(32500*k*Math.tanh(L[i]*1.72)),i*4)
 buf.writeInt16LE(Math.round(32500*k*Math.tanh(R[i]*1.72)),i*4+2)
}
fs.writeFileSync('cue.pcm',buf)
