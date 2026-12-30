'use strict';
// Baked face lighting and vertex colours keep the terrain and props in one batch.
const Mesh = (function () {
  const {cos,sin,PI}=Math;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>mul(a,1/(Math.hypot(a[0],a[1],a[2])||1));
  const up=[0,1,0],right=[1,0,0],front=[0,0,1];
  const circles=[];
  function circle(count) {
    return circles[count] || (circles[count]=Array.from({length:count},(_,i)=>{
      const a=2*PI*i/count;
      return [cos(a),sin(a),.8+.17*cos(a+PI/count+2.6)];
    }));
  }
  // Warm key, sky fill, broad gloss and cool back light, baked once per model.
  function light([x,y,z]) {
    const k=Math.max(0,.48+.52*(-.54*x+.74*y+.4*z));
    const sheen=Math.max(0,-.55*x+.54*y+.635*z)**14;
    const rim=Math.max(0,.66*x+.48*y-.58*z)**6;
    return [.55+.55*k+.12*y,.04*(1-k)+.15*rim,sheen];
  }
  function build(soft=false,far=false) {
    const data=[];
    function tri(a,b,d,n,k=1) {
      const r=k*(n>>16)/255,g=k*((n>>8)&255)/255,blue=k*(n&255)/255;
      data.push(a[0],a[1],a[2],r,g,blue,b[0],b[1],b[2],r,g,blue,d[0],d[1],d[2],r,g,blue);
    }
    function quad(a,b,d,e,n,k) {
      tri(a,b,d,n,k);tri(a,d,e,n,k);
    }
    // Textured terrain reuses the three colour slots for UV and a negative
    // material tag. Its fractional part carries baked light in [0, 2).
    function patch(id,a,b,c,d) {
      for(const [p,u,v,light=1] of [a,b,c,a,c,d])
        data.push(p[0],p[1],p[2],u,v,-id-light*.5);
    }
    function vertex(v,n,[k,sky,spec],gloss) {
      const gleam=gloss*spec;
      data.push(v[0],v[1],v[2],k*(n>>16)/255+.5*sky+gleam,
        k*((n>>8)&255)/255+sky+.94*gleam,k*(n&255)/255+1.7*sky+.84*gleam);
    }
    function strip(a,b,la,lb,n,gloss,lower=true,upper=true) {
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        if(lower){
          vertex(a[i],n,la[i],gloss);vertex(a[j],n,la[j],gloss);vertex(b[i],n,lb[i],gloss);
        }
        if(upper){
          vertex(a[j],n,la[j],gloss);vertex(b[j],n,lb[j],gloss);vertex(b[i],n,lb[i],gloss);
        }
      }
    }
    function lathe(p,radii,rings,n,segments,fixed,gloss=.1) {
      const lit=soft && !fixed;
      const points=circle(far?Math.max(5,Math.round(segments*.68)):segments);
      let prev,oldLight;
      for(let j=0;j<rings.length;j++) {
        const ring=[],levels=lit?[]:null,[y,radius,color=n]=rings[j];
        const a=rings[Math.max(0,j-1)],b=rings[Math.min(rings.length-1,j+1)];
        const dy=b[0]-a[0],dr=a[1]-b[1];
        for(let i=0;i<points.length;i++) {
          const [x,z]=points[i];
          ring.push([p[0]+x*radius*radii[0],p[1]+y*radii[1],p[2]+z*radius*radii[2]]);
          if(lit)levels.push(light(radius?norm([x*dy/radii[0],dr/radii[1],z*dy/radii[2]]):[0,Math.sign(dr),0]));
        }
        if(prev && lit)strip(prev,ring,oldLight,levels,color,gloss,a[1],radius);
        else if(prev) {
          const rise=.17*Math.max(-1,Math.min(1,a[1]-radius));
          for(let i=0;i<points.length;i++){
            const u=(i+1)%points.length,k=fixed || points[i][2]+rise;
            if(a[1])tri(prev[i],prev[u],ring[i],color,k);
            if(radius)tri(prev[u],ring[u],ring[i],color,k);
          }
        }
        prev=ring;oldLight=levels;
      }
    }
    function ball(p,r,n,sides,bands,gloss) {
      const rings=[];
      if(far)bands=Math.max(3,Math.round(bands*.68));
      for(let j=0;j<=bands;j++) {
        const a=PI*(j/bands-.5);
        rings.push([sin(a),j===0||j===bands?0:cos(a)]);
      }
      lathe(p,r,rings,n,sides,0,gloss);
    }
    // Rounded corners and bevels share normals across the seams.
    function cushion(p,w,h,d,n,r) {
      const bevel=Math.min(h*.36,r*.55);
      const steps=far?1:2;
      let prev,oldLight;
      for(const [y,inset,tilt] of [[0,bevel,-1],[bevel,0,-.25],[h-bevel,0,.25],[h,bevel,1]]) {
        const ring=[],levels=[];
        for(let i=0;i<4;i++)for(let j=0;j<=steps;j++){
          const a=(i+j/steps)*PI*.5,x=cos(a),z=sin(a);
          ring.push([p[0]+(i===0||i===3?1:-1)*(w*.5-r)+x*(r-inset),
            p[1]+y,p[2]+(i<2?1:-1)*(d*.5-r)+z*(r-inset)]);
          levels.push(light(norm([x,tilt,z])));
        }
        if(prev)strip(prev,ring,oldLight,levels,n,.19);
        if(inset)for(let i=1;i<ring.length-1;i++)tri(ring[0],ring[i],ring[i+1],n,y?1.11:.58);
        prev=ring;oldLight=levels;
      }
    }
    function rod(a,b,r,n,count=6,capStart=false) {
      const axis=norm(sub(b,a));
      const u=mul(norm(cross(axis,Math.abs(axis[1])>.9?right:up)),r);
      const v=cross(axis,u);
      const points=circle(far?Math.max(3,Math.round(count*.7)):count);
      let start=add(a,u),end=add(b,u),last=soft?light(norm(u)):null;
      for(let j=1;j<=points.length;j++) {
        const [x,z]=points[j%points.length];
        const d=add(mul(u,x),mul(v,z)),next=add(a,d),tip=add(b,d);
        if(soft) {
          const l=light(norm(d));
          vertex(start,n,last,.22);vertex(end,n,last,.22);vertex(tip,n,l,.22);
          vertex(start,n,last,.22);vertex(tip,n,l,.22);vertex(next,n,l,.22);
          last=l;
        }else quad(start,end,tip,next,n,.85+.16*z);
        tri(b,end,tip,n);
        if(capStart)tri(a,next,start,n,.84);
        start=next;end=tip;
      }
    }
    function box(p,w,h,d,n,yaw) {
      const a=yaw || 0;
      const u=[cos(a)*w*.5,0,-sin(a)*w*.5],v=[sin(a)*d*.5,0,cos(a)*d*.5];
      const top=[0,h,0];
      const q=[sub(sub(p,u),v),sub(add(p,u),v),add(add(p,u),v),add(sub(p,u),v)];
      for(let j=0;j<4;j++){
        const b=q[(j+1)%4];
        quad(q[j],b,add(b,top),add(q[j],top),n,[.88,.7,.82,.98][j]);
      }
      quad(add(q[0],top),add(q[1],top),add(q[2],top),add(q[3],top),n,1.1);
      quad(q[0],q[1],q[2],q[3],n,.6);
    }
    return {tri,quad,patch,lathe,ball,rod,box,cushion,finish:()=>new Float32Array(data)};
  }
  return {build,add,sub,mul,cross,norm,right,up,front};
})();
