// The portrait already sets the canvas transform to the 600 × 800 design grid.
function drawPoster(canvas,look,tier){
  const guest=tier==='UR'
  Studio.draw(canvas,look,0,guest)
  const ctx=canvas.getContext('2d')
  ctx.save()
  const [light,metal,dark,title]={
    A:['#f3f9ff','#9fb4da','#0e1934','银辉'],
    S:['#dbffff','#5fddff','#021934','冰蓝'],
    SS:['#fae7ff','#ce99ff','#1b0a38','紫晶'],
    SSS:['#fff5c9','#ffbc51','#221427','鎏金'],
    UR:['#ffefc1','#ff96ab','#430c2d','隐藏款 · 如花']
  }[tier]
  function gradient(y1,y2,stops){
    const color=ctx.createLinearGradient(0,y1,0,y2)
    for(const [y,value] of stops)color.addColorStop(y,value)
    return color
  }
  function foil(y1,y2){
    return gradient(y1,y2,[[0,'white'],[.42,light],[.58,metal],[1,light]])
  }
  function star(x,y,r){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r,r)
    ctx.beginPath()
    ctx.moveTo(0,-1)
    for(let i=0;i<4;i++){
      ctx.quadraticCurveTo(.09,-.09,1,0)
      ctx.rotate(Math.PI/2)
    }
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle=gradient(0,800,[[0,dark+'b0'],[.16,dark+'00'],[.65,dark+'00'],[.88,dark+'dd'],[1,dark]])
  ctx.fillRect(0,0,600,800)
  ctx.strokeStyle=gradient(0,800,[[0,light],[.44,metal+'80'],[.95,light]])
  ctx.lineWidth=1.5
  ctx.strokeRect(15,15,570,770)
  ctx.fillStyle=light
  for(const x of [15,585])for(const y of [15,785]){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(x===15?1:-1,y===15?1:-1)
    ctx.beginPath()
    ctx.moveTo(0,54)
    ctx.lineTo(3,3)
    ctx.lineTo(54,0)
    ctx.lineTo(0,0)
    ctx.fill()
    star(0,0,12)
    ctx.restore()
  }
  ctx.shadowColor=dark
  ctx.shadowBlur=9
  star(45,50,14)
  ctx.font='600 20px "PingFang SC",sans-serif'
  ctx.fillText('美女摇一摇',66,57)
  ctx.textAlign='right'
  ctx.font='italic bold 21px Georgia,serif'
  ctx.fillText('No. '+(guest?'00000':String(Studio.serial(look)).padStart(5,'0')),563,57)

  // Symmetrical engraving and a small cup above the foil lettering.
  ctx.translate(300,614)
  ctx.strokeStyle=ctx.fillStyle=foil(-20,20)
  ctx.lineWidth=2.8
  ctx.lineJoin='round'
  for(const side of [-1,1]){
    ctx.save()
    ctx.scale(side,1)
    ctx.beginPath()
    ctx.moveTo(13,-12)
    ctx.lineTo(25,-12)
    ctx.quadraticCurveTo(25,0,9,3)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(43,0)
    ctx.lineTo(185,0)
    ctx.lineTo(43,2)
    ctx.fill()
    star(43,1,8)
    star(58,1,3)
    ctx.restore()
  }
  ctx.beginPath()
  ctx.moveTo(-16,-17)
  ctx.lineTo(16,-17)
  ctx.bezierCurveTo(16,-4,13,4,2,7)
  ctx.quadraticCurveTo(1,15,12,15)
  ctx.lineTo(12,18)
  ctx.lineTo(-12,18)
  ctx.lineTo(-12,15)
  ctx.quadraticCurveTo(-1,15,-2,7)
  ctx.bezierCurveTo(-13,4,-16,-4,-16,-17)
  ctx.fill()
  ctx.fillStyle=dark
  star(0,-6,8)
  ctx.textAlign='center'
  ctx.shadowBlur=20
  ctx.fillStyle=foil(645-614,707-614)
  ctx.font='italic 900 86px Georgia,serif'
  ctx.fillText(tier,-3,93)
  ctx.fillStyle=light
  ctx.font='600 26px "Songti SC","Noto Serif CJK SC",serif'
  const caption=guest?title:title+' · '+Studio.names[3][look[3]]
  ctx.fillText(caption,0,136)
  const half=ctx.measureText(caption).width/2
  star(-half-22,127,7)
  star(half+22,127,7)
  ctx.restore()
}
