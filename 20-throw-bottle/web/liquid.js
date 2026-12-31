// A vertical section through the plane of rotation. Positions are in bottle
// coordinates (200 units tall), velocities relative to the rotating wall.
(function (root) {
  'use strict'
  const dt = 1/150, diameter = 6.15
  const limit = (v,max) => Math.max(-max,Math.min(max,v))
  function create(water={rows:11,com:.23}) {
    if (water.full) return {full:true,drops:[],offset:0,time:0}
    const drops = []
    for (let row=0; row<water.rows; row++) {
      for (let col=0; col<10; col++) {
        drops.push({x:(col-4.5)*6.06, y:4.8+row*5.36, u:0, v:0})
      }
    }
    return {drops, heads:new Int16Array(12*33), links:new Int16Array(drops.length),
      w:0, vx:0, vy:0, vz:0, com:water.com*200, time:0}
  }
  function width(y) {
    return 27.3-Math.min(17.2,Math.max(0,y-150)*.8)
  }
  // Short-range pressure and weak cohesion. Bin particles by position so only
  // neighbouring cells need to be visited even during a fast neck-first hit.
  function relax(f) {
    const {drops,heads,links}=f
    heads.fill(-1)
    for (let i=0;i<drops.length;i++) {
      const p=drops[i]
      const k=Math.floor((p.x+40)/7)+12*Math.floor((p.y+8)/7)
      links[i]=heads[k]
      heads[k]=i
      p.cell=k
    }
    for (let i=0;i<drops.length;i++) {
      const p=drops[i]
      for (let row=p.cell-12;row<=p.cell+12;row+=12) {
        for (let k=row-1;k<=row+1;k++) {
          for (let j=heads[k];j>i;j=links[j]) {
            const q=drops[j],x=q.x-p.x,y=q.y-p.y
            const square=x*x+y*y
            if (square>49 || square<1e-9) continue
            const d=Math.sqrt(square)
            const push=(diameter-d)*(d<diameter ? .47 : .023)/d
            p.x-=x*push
            p.y-=y*push
            q.x+=x*push
            q.y+=y*push
          }
        }
      }
    }
    for (const p of drops) {
      p.y=Math.max(4,Math.min(176,p.y))
      p.x=limit(p.x,width(p.y))
    }
  }

  function advance(f,b,gravity) {
    if (f.full) return
    const c=Math.cos(b.a), s=Math.sin(b.a)
    const spin=limit(b.w,32)
    const dw=spin-f.w
    const lateral=(b.vx-f.vx)*.58 - (b.vz-f.vz)*.815*(b.forward||1)*(b.direction||1)
    // Free fall cancels gravity. A change in bottle velocity on contact
    // instead gives a short impulse to the liquid, opposite the collision.
    const vertical=b.vy-f.vy+gravity*dt
    const ax=limit((-lateral*c+vertical*s)*200,580)
    const ay=limit((-lateral*s-vertical*c)*200,770)
    const com=b.com*200
    const shift=b.contact || b.done ? 0 : com-f.com
    for (const p of f.drops) {
      p.oldX=p.x
      p.oldY=p.y
      const x=p.x,y=p.y-com,u=p.u,v=p.v
      // Euler, centrifugal and Coriolis terms in the bottle's frame.
      p.u=limit(u+ax-dw*y+dt*(spin*spin*x-2*spin*v),720)
      p.v=limit(v+ay+dw*x+dt*(spin*spin*y+2*spin*u),850)
      p.x=limit(x+p.u*dt,27.3)
      p.y=Math.min(176,Math.max(4,p.y+p.v*dt+shift))
    }
    for(let pass=0;pass<3;pass++) relax(f)
    let sumX=0
    for (const p of f.drops) {
      p.u=limit((p.x-p.oldX)/dt*.982,700)
      p.v=limit((p.y-p.oldY-shift)/dt*.982,820)
      sumX+=p.x
    }
    f.offset=sumX/(200*f.drops.length)
    f.vx=b.vx
    f.vy=b.vy
    f.vz=b.vz
    f.com=com
    f.w=spin
    f.time+=dt
  }

  function update(f,b,gravity) {
    if (f.full) return
    while (f.time+dt<=b.t+1e-8) advance(f,b,gravity)
  }

  // Sample a compact density kernel, then join contour segments across shared
  // grid edges. Splashes can split from the main body and rejoin it.
  const cols=33,rows=81,pitch=2.5
  const field=new Float32Array(cols*rows)
  const edges=new Int32Array(field.length*2)
  const lines=[[],[3,0],[0,1],[3,1],[1,2],[3,0,1,2],[0,2],[3,2],
    [2,3],[2,0],[0,1,2,3],[2,1],[1,3],[1,0],[0,3],[]]
  function contours(f) {
    field.fill(0)
    edges.fill(-1)
    for (const p of f.drops) {
      const x=(p.x+40)/pitch, y=(p.y+10)/pitch
      for (let j=Math.ceil(y-4);j<=y+4;j++) {
        for(let i=Math.ceil(x-4);i<=x+4;i++) {
          const d=1-((i-x)*(i-x)+(j-y)*(j-y))/16
          if (d>0) field[j*cols+i]+=d*d*d
        }
      }
    }
    const threshold=.84
    for (let j=0;j<rows-1;j++) {
      for (let i=0;i<cols-1;i++) {
        const k=i+j*cols
        const code=(field[k]>threshold?1:0)+(field[k+1]>threshold?2:0)+
          (field[k+cols+1]>threshold?4:0)+(field[k+cols]>threshold?8:0)
        if (!code || code===15) continue
        const ids=[2*k,2*k+3,2*(k+cols),2*k+1]
        const line=lines[code]
        for(let n=0;n<line.length;n+=2) edges[ids[line[n]]]=ids[line[n+1]]
      }
    }
    const loops=[]
    for (let i=0;i<edges.length;i++) {
      if (edges[i]<0) continue
      const points=[]
      for (let e=i;edges[e]>=0;) {
        const k=e>>1, vertical=e&1
        const a=(threshold-field[k])/(field[k+(vertical?cols:1)]-field[k])
        points.push([(k%cols+(vertical?0:a))*pitch-40, (Math.floor(k/cols)+(vertical?a:0))*pitch-10])
        const next=edges[e]
        edges[e]=-1
        e=next
      }
      if (points.length>2) loops.push(points)
    }
    return loops
  }
  root.Liquid={create,update,advance,contours,width}
})(typeof window==='undefined'?module.exports:window)
