(function () {
  'use strict'
  const canvas = document.getElementById('game')
  const ctx = canvas.getContext('2d')
  const size = {}
  function resize(far=size.far) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 2.5)
    canvas.width = w*ratio
    canvas.height = h*ratio
    ctx.setTransform(ratio,0,0,ratio,0,0)
    const unit = far ? Math.min(w*.47,h*.212) : Math.min(w*.515,h*.269)
    const ground=h*(far ? .744 : .738)
    const perspective=far ? .16 : .255
    // Match the photographed front and rear desk planes at every aspect ratio.
    const pitch=far ? .15*h/unit : .175
    Object.assign(size,{w,h,unit,ground,perspective,pitch,far,edge:w/(2*unit)})
    document.getElementById('arrow').style.top = (size.ground-unit)+'px'
  }
  function gradient(x1,y1,x2,y2,stops) {
    const color = ctx.createLinearGradient(x1,y1,x2,y2)
    stops.forEach((v,i) => color.addColorStop(i/(stops.length-1),v))
    return color
  }
  function paint(shape, fill, stroke, weight) {
    const path = typeof shape==='string' ? new Path2D(shape) : shape
    if (fill) {ctx.fillStyle = fill; ctx.fill(path)}
    if (stroke) {ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(path)}
  }
  function oval(x,y,w,h,color) {
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
    ctx.fillStyle=color
    ctx.fill()
  }

  function water(f,shape,view) {
    const {Y,R,tilt}=view
    if (f.full) {
      paint(shape,gradient(-31*R(80),0,31*R(80),0,
        ['#064c97ed','#159de5db','#17c4ffcc','#0b90dcde','#004d9de6']))
      return
    }
    const path=new Path2D()
    for (const loop of Liquid.contours(f)) {
      let prev=loop[loop.length-1]
      for (let i=0;i<loop.length;i++) {
        const p=loop[i], x=p[0]*R(p[1]), y=Y(p[1])
        const midX=(x+prev[0]*R(prev[1]))*.5,midY=(y+Y(prev[1]))*.5
        if (!i) path.moveTo(midX,midY)
        else path.quadraticCurveTo(prev[0]*R(prev[1]),Y(prev[1]),midX,midY)
        prev=p
      }
      path.closePath()
    }
    ctx.save()
    ctx.clip(shape)
    // Far rim, transparent volume, then the air/water boundary and glints.
    ctx.save()
    ctx.translate(0,-Math.max(1.9,Math.abs(tilt)*5))
    paint(path,'#9feaffbd','#f5ffffdf',1)
    ctx.restore()
    paint(path,gradient(-31,0,31,0,['#09589bd4','#189edacf','#05adebbb','#0b90dcce','#00589ad4']),'#e9ffff',1.4)
    ctx.clip(path)
    ctx.translate(0,2)
    paint(path,null,'#55ecff',1.3)
    ctx.translate(0,-2)
    for (let i=1;i<f.drops.length;i+=4) {
      const p=f.drops[i]
      const x=p.x*R(p.y), y=Y(p.y)
      const r=.42+(i%7)*.16+Math.min(.76,Math.abs(p.v)*.0016)
      oval(x,y,r,r,'#cbfeffc4')
      oval(x+.1,y+.1,r*.72,r*.72,'#0078c9b8')
      oval(x-.32,y-.32,r*.34,r*.34,'white')
    }
    ctx.restore()
  }

  // Project the axis endpoints of the rotating bottle separately. A point
  // near the camera has a larger radius and moves faster across the screen.
  function projection(b) {
    const {w,unit,ground,perspective,pitch,far}=size
    const sn=Math.sin(b.a), cs=Math.cos(b.a)
    const dx=.56*sn,dz=-.8285*sn*(b.direction||1)*(b.forward||1)
    const pull=(far ? .19 : .132)*Math.pow(Math.max(0,b.y-.4),2)
    function point(t) {
      const z=b.z+dz*t
      const scale=1/(1+pull+perspective*z)
      return {x:w/2+unit*(b.x+t*dx)*scale,
        y:ground-unit*(b.y+t*cs+pitch*z)*scale,scale}
    }
    const base=point(-b.com),top=point(1-b.com)
    const angle=Math.atan2(top.x-base.x,base.y-top.y)
    const length=Math.hypot(top.y-base.y,top.x-base.x)*200/unit
    const R=h=>1/(1/base.scale+perspective*dz*h/200)
    const Y=h=>-length*h/200*R(h)/top.scale
    const tilt=Math.max(-.96,Math.min(.96,(-dz+(pitch-perspective*b.y)*cs-perspective*b.x*dx)/Math.hypot(1,pitch)))
    return {base,top,angle,R,Y,tilt,dx,dz}
  }

  function bottle(view,f) {
    const {R,Y,tilt}=view
    const profile=[[0,25],[5,30],[13,32],[29,31],[40,31.5],[78,31],[120,31],
      [148,32],[154,30.5],[160,27],[166,21.5],[171,15],[181,15]]
    const body=new Path2D()
    // The near half of each moulded ring bends toward the viewer.
    function rim(path,h,r,side) {
      const radius=r*R(h)
      path.quadraticCurveTo(0,Y(h)+side*radius*tilt*1.85,radius,Y(h))
    }
    body.moveTo(-25*R(0),0)
    rim(body,0,25,1)
    for(const row of profile) body.lineTo(row[1]*R(row[0]),Y(row[0]))
    for(let i=profile.length-1;i>=0;i--) {
      const row=profile[i]
      body.lineTo(-row[1]*R(row[0]),Y(row[0]))
    }
    body.closePath()
    paint(body,gradient(-32*R(80),0,32*R(80),0,['#125294a1','#e4f5ffc4','#99bded80','#94afe283','#ccedff8c','#4596cf8c','#063673ba']),'#204876',1.65)
    water(f,body,view)
    ctx.save()
    ctx.clip(body)
    for (const h of [146,89,73,60,47,33,19]) {
      const r=31*R(h)
      const path=new Path2D()
      path.moveTo(-r,Y(h))
      rim(path,h,31,1)
      paint(path,null,'#205a9277',3)
      ctx.save()
      ctx.translate(0,-1)
      paint(path,null,'#f9ffffe8',1.2)
      ctx.translate(0,2.6)
      paint(path,null,'#dcffffbd',.9)
      ctx.restore()
    }
    // Tapered glints at the shoulder and along the wall.
    for (const x of [-27,-22,25]) {
      const path=new Path2D()
      path.moveTo(x*R(9),Y(9))
      path.lineTo((x-1.6)*R(147),Y(147))
      path.lineTo(x*.58*R(166),Y(166))
      path.lineTo((x+1.4)*R(143),Y(143))
      path.closePath()
      paint(path,x===-27?'#ffffffbe':'#ffffff72')
    }
    const band=new Path2D()
    band.moveTo(-33*R(129),Y(129))
    band.quadraticCurveTo(0,Y(140)+tilt*52*R(140),33*R(151),Y(151))
    band.lineTo(33*R(102),Y(102))
    band.quadraticCurveTo(0,Y(92)+tilt*52*R(92),-33*R(82),Y(82))
    band.closePath()
    paint(band,gradient(-31*R(115),0,31*R(115),0,['#102485','#2564dc','#093bb5','#062886','#041957']),'white',1.2)
    ctx.save()
    ctx.clip(band)
    const stripe=new Path2D()
    stripe.moveTo(-32*R(81),Y(81))
    stripe.quadraticCurveTo(0,Y(100)+tilt*52*R(100),33*R(119),Y(119))
    stripe.lineTo(33*R(111),Y(111))
    stripe.quadraticCurveTo(0,Y(96)+tilt*52*R(96),-32*R(81),Y(81))
    paint(stripe,'#ff9700')
    ctx.translate(0,Y(116)+tilt*22*R(116))
    ctx.scale(R(116),(Y(100)-Y(130))/30)
    ctx.transform(1,-.32,-.08,1,0,0)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.lineJoin='round'
    ctx.strokeStyle='#092771'
    ctx.lineWidth=2
    const label='广告位招租'
    for (let row=0;row<2;row++) {
      const line=row?label.slice(3):label.slice(0,3)
      const y=row?10:-9
      ctx.font='900 '+(row?21:18)+'px "PingFang SC","Microsoft YaHei",sans-serif'
      ctx.fillStyle=row?'#ffde46':'#fff'
      ctx.strokeText(line,0,y,54)
      ctx.fillText(line,0,y,54)
    }
    ctx.restore()
    ctx.restore()
    paint(body,null,'#ffffffea',1.05)
    // Bottom folds become a visible circular punt as the base comes forward.
    if (tilt<0) {
      const r=27*R(0)
      oval(0,0,r,-tilt*r,'#92daf1ed')
      oval(0,0,r*.8,-tilt*r*.8,'#3185bacc')
      for (let i=0;i<5;i++) {
        const a=i*2*Math.PI/5
        oval(.6*r*Math.cos(a),-.6*r*tilt*Math.sin(a),r*.29,-tilt*r*.29,'#b2edffcb')
      }
      oval(0,0,r*.17,-tilt*r*.17,'#dbffff')
    } else {
      for (let i=-2;i<=2;i++) {
        const p=new Path2D()
        const x=i*11*R(0), y=(1-i*i*.16)*tilt*22*R(0)
        p.moveTo(x-6*R(0),y)
        p.lineTo(x,Y(11)+y)
        p.lineTo(x+6*R(0),y)
        paint(p,'#0062a95c','#ddffffcc',1)
      }
    }
    // Screw cap with ribbing and two different faces for front/back flips.
    ctx.save()
    ctx.translate(0,Y(200))
    ctx.scale(R(200),R(200))
    const ht=(Y(182)-Y(200))/R(200)
    const cap=new Path2D()
    cap.moveTo(-17,0)
    cap.quadraticCurveTo(0,tilt*31,17,0)
    cap.lineTo(17,ht)
    cap.quadraticCurveTo(0,ht+tilt*31,-17,ht)
    cap.closePath()
    paint(cap,gradient(-17,0,17,0,['#c74601','#ffb629','#ff7900','#fe5c00','#b13506']),'#ffe5a5',1)
    for(let x=-15;x<=15;x+=2.35) {
      ctx.fillStyle='#fff7bd8c'
      ctx.fillRect(x,1+tilt*15*(1-x*x/289),.7,ht*.7)
    }
    if (tilt>0) {
      oval(0,0,17,17*tilt,'#ffdd85')
      oval(0,0,16,16*tilt,'#ff8d11')
      oval(0,0,12,12*tilt,'#ffab27')
    } else oval(0,ht,17,-tilt*17,'#a5430bb3')
    ctx.restore()
  }

  const hand=document.getElementById('hand')
  const scenes=document.querySelectorAll('.scene')
  let release
  function hold(b,view,dragging) {
    const {unit}=size
    if (!b.t) {
      release={x:view.top.x,y:view.top.y+unit*.04,r:view.top.scale,
        side:b.plan && b.plan.from[1]==='左'?-1:1}
    }
    const phase=Math.min(1,b.t/.23)
    hand.hidden=phase>=1
    if (hand.hidden || !release) return
    const scale=unit*release.r*1.52
    const left=release.x-.269*scale+release.side*phase*phase*unit*.62
    const top=release.y-.56*scale-unit*.44*Math.sin(phase*1.87)
    hand.style.width=scale+'px'
    hand.style.transform='translate('+left+'px,'+top+'px) scaleX('+release.side+') rotate('+phase*13+'deg)'
    hand.style.opacity=(dragging ? .85 : .68)*(1-phase*phase)
    hand.style.setProperty('--spread',-phase*15+'deg')
  }
  function target(b) {
    const {w,h}=size
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(w*.223,h*.366)
    ctx.lineTo(w*.771,h*.366)
    ctx.lineTo(w*.861,h*.447)
    ctx.lineTo(w*.137,h*.447)
    ctx.closePath()
    ctx.fillStyle=b.win?'#3add9b55':'#ffdc2638'
    ctx.fill()
    ctx.strokeStyle='white'
    ctx.lineWidth=2
    ctx.shadowColor='#893c00'
    ctx.shadowBlur=4
    ctx.setLineDash([7,5])
    ctx.stroke()
    ctx.setLineDash([])
    const z=Flip.desks.center
    const y=h*(.744-.15*z/(1+.16*z))
    ctx.beginPath()
    ctx.ellipse(w/2,y,w*.124,h*.022,0,0,Math.PI*2)
    ctx.fillStyle='#ff8717ab'
    ctx.fill()
    ctx.stroke()
    oval(w/2,y,w*.054,h*.01,'#fff8db')
    ctx.restore()
  }

  // Use the same perspective and lane centres as the bottle projection.
  function course(b) {
    const p=b.plan
    const {w,h,ground,pitch,unit,edge,perspective}=size
    const id=p.level.id
    const lane=Campaign.spacing(edge)
    function at(x,z,draw) {
      const scale=1/(1+perspective*z)
      ctx.save()
      ctx.translate(w/2+unit*x*scale,ground-unit*pitch*z*scale)
      ctx.scale(w*.132*scale,w*.132*scale)
      draw()
      ctx.restore()
    }
    if (id===7) return target(b)
    for (const m of p.marks) {
      at(m.x*edge,m.z,()=>{
        oval(0,0,.59,.19,'#1165a13b')
        ctx.lineWidth=.045
        ctx.strokeStyle='#c7faffcc'
        ctx.stroke()
      })
    }
    if (id===6) at(0,0,()=>{
      ctx.rotate(-.06)
      ctx.scale(1,.46)
      ctx.fillStyle='#385a87'
      ctx.fillRect(-.98,-.73,1.96,1.56)
      for(const x of [-.9,.03]) {
        ctx.fillStyle='#fffae5'
        ctx.fillRect(x,-.8,.87,1.46)
        ctx.fillStyle='#6e96be'
        for(let i=0;i<6;i++) ctx.fillRect(x+.1,-.59+.2*i,i===5?.4:.65,.045)
      }
    })
    function mark(pos,i) {
      const active=pos===p.to || p.side
      const done=i<p.step || active && b.done && Campaign.onMark(p,b)
      at(Campaign.lane(pos)*lane,Campaign.depth(pos),()=>{
        ctx.globalAlpha=active || done?1:.56
        ctx.shadowColor='#5b2c00aa'
        ctx.shadowBlur=5
        ctx.shadowOffsetY=2
        ctx.fillStyle=done?'#36bf96':active?'#ff9e15':'#fff2c6'
        ctx.strokeStyle=active?'#fffdeb':'#95552c'
        ctx.lineWidth=active?.055:.03
        ctx.beginPath()
        if (id===4 || id===5 || id>=9) {
          ctx.rotate(Campaign.lane(pos)*.055)
          ctx.rect(-.88,-.405,1.76,.81)
        } else ctx.ellipse(0,0,1,.355,0,0,Math.PI*2)
        ctx.fill()
        ctx.shadowColor='transparent'
        ctx.stroke()
        if (id>=9) {
          ctx.fillStyle=active || done?'white':'#44311c'
          ctx.font='900 .66px sans-serif'
          ctx.textAlign='center'
          ctx.textBaseline='middle'
          ctx.fillText(id===10?'给我站住'[i]:'★',0,.05)
        } else {
          ctx.setLineDash([.13,.085])
          oval(0,0,.68,.23,'#ffffff44')
          ctx.lineWidth=.036
          ctx.stroke()
        }
        if (active && !b.t && id>=4) {
          paint('M-.24 -.91 L.24 -.91 L0 -.61 Z','#ffdd32','#733811',.046)
        }
      })
    }
    if (p.side) {
      mark('近左',0)
      mark('近右',0)
    } else if (id===8 || id>=9 || id===5) {
      p.level.route.slice(1).forEach(mark)
    } else mark(p.to,p.step)
    if (b.aim!==undefined) at((Campaign.lane(p.from)+b.aim)*lane,Campaign.depth(p.from),()=>{
      oval(0,0,.65,.22,'#b1f6ff99')
      ctx.strokeStyle='#ffffff'
      ctx.lineWidth=.046
      ctx.stroke()
    })
  }
  function arrow(b,view) {
    const el=document.getElementById('arrow')
    const p=b.plan
    const down=p && p.dz<0
    const side=p && p.lateral && !p.side?Math.sign(p.dx):0
    const {w,unit}=size
    const x=view.top.x+(side || -1)*unit*view.top.scale*.31
    el.style.left=Math.max(w*.07,Math.min(w*.93,x))+'px'
    el.style.top=(down?view.base.y+unit*.45:view.top.y+unit*.12)+'px'
    el.style.transform='translate(-50%,-103%) rotate('+((down?160:-17)+(down?-1:1)*side*40)+'deg)'
  }

  function draw(b,trace,dragging) {
    const {w,h,unit,ground,perspective,pitch,far}=size
    const scene=scenes[far?1:0]
    ctx.clearRect(0,0,w,h)
    if (b.plan) course(b)
    const view=projection(b)
    const depth=1/(1+perspective*b.z)
    const plane=ground-unit*pitch*b.z*depth
    const capDown=Math.cos(b.a)<0
    const foot=capDown?1-b.com:-b.com
    const lift=Math.max(0,b.y+foot*Math.cos(b.a)-.16*Math.abs(Math.sin(b.a)))
    if (!b.fell) {
      ctx.save()
      ctx.beginPath()
      if (far && b.z>Flip.desks.nearEnd) ctx.rect(w*.15,h*.36,w*.7,h*.094)
      else ctx.rect(0,h*.696,w,h*.12)
      ctx.clip()
      ctx.translate(w/2+unit*b.x*depth,plane)
      ctx.scale(unit*depth,unit*depth)
      ctx.globalAlpha=.93/(1+lift*2.5)
      // Project the sun shadow onto the same depth plane as the landing.
      const sx=view.dx+.72*Math.cos(b.a)
      const sy=.15*Math.cos(b.a)-pitch*depth*view.dz
      const ox=foot*view.dx+.68*lift
      const oy=-pitch*depth*foot*view.dz
      oval(ox,oy,capDown?.095:.18,.031,'#583321aa')
      ctx.beginPath()
      ctx.moveTo(ox,oy)
      const reach=capDown?-.8:.8
      ctx.lineTo(ox+sx*reach,oy+sy*reach)
      ctx.lineWidth=.067
      ctx.strokeStyle='#4c2d3c86'
      ctx.lineCap='round'
      ctx.stroke()
      ctx.restore()
    }
    ctx.save()
    if (far && b.fell) {
      ctx.beginPath()
      ctx.rect(0,0,w,h*.707)
      ctx.clip()
      ctx.globalAlpha=Math.max(0,1+Math.min(0,b.y))
    }
    ctx.translate(view.base.x,view.base.y)
    ctx.rotate(view.angle)
    ctx.scale(unit/200,unit/200)
    bottle(view,b.fluid)
    ctx.restore()
    hold(b,view,dragging)
    if (!b.t && !dragging) arrow(b,view)
    document.getElementById("hint").style.top=!b.plan && b.z<-.15 ? "79.6%" : ""
    const focus=b.fell ? 0 : Math.min(1,lift*.85)
    scene.style.filter=focus>.05?'blur('+(focus*2.25).toFixed(1)+'px)':'none'
    scene.style.transform='scale('+(1+.015*focus)+')'
    if (!far && trace.length>1) {
      ctx.save()
      ctx.setLineDash([5,6])
      ctx.beginPath()
      for(const point of trace) ctx.lineTo(point.x,point.y)
      ctx.strokeStyle=dragging?'#fff':'#ffffff7d'
      ctx.lineWidth=3
      ctx.shadowBlur=4
      ctx.shadowColor='#012258'
      ctx.stroke()
      ctx.restore()
    }
  }
  window.Paint = { draw, resize, size }
})()
