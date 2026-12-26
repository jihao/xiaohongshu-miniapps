// All anchors use a 600 × 800 design space. The atlases have no cross-product cells.
const Studio = (function () {
  const labels = ['发型','脸型','身形','服装']
  // One garment cell per design. Buttons and the renderer use the same stable order.
  const summer = [
    ['breeze',0,'白瓷花结'],['breeze',1,'薄荷缎带'],['breeze',2,'樱桃波点'],
    ['breeze',3,'紫藤挂脖'],['breeze',4,'海盐格纹'],['breeze',5,'黑曜单肩'],
    ['active',0,'白昼网球'],['active',1,'极光短背心'],['active',2,'珊瑚短衫'],
    ['active',3,'靛蓝抹胸'],['active',4,'柠檬雏菊'],['active',5,'星芒斜肩']
  ]
  const classic = [
    ['suit',0,'翡翠飞行服'],['suit',1,'暗紫潜行'],['suit',2,'赤焰救援'],
    ['suit',3,'霜白羽甲'],['suit',4,'深海鳞甲'],['suit',5,'琥珀重工'],
    ['street',0,'黄蜂机车'],['street',1,'幻彩风衣'],['street',2,'荒野工装'],
    ['street',3,'靛蓝骑士'],['street',5,'霓虹皮衣'],['guard',3,'极速红线'],
    ['gala',0,'月光礼服'],['gala',1,'午夜星河'],['gala',2,'赤莲华服'],
    ['gala',4,'翡翠祭司'],['gala',5,'蔷薇轻甲'],['guard',1,'黑天鹅'],
    ['guard',0,'白夜指挥官'],['guard',2,'日曜骑士'],
    ['clothes',0,'雪色针织'],['clothes',1,'玫瑰缎裙'],['clothes',2,'机能战衣'],
    ['clothes',3,'领结马甲'],['clothes',4,'玉兰旗袍'],['clothes',5,'晴蓝夹克'],
    ['body',0,'基础黑 T']
  ]
  const wardrobe = summer.concat(classic)
  const names = [
    ['墨茶长卷','慵懒盘发','高马尾','齐刘海短发','银雾长卷','莓红双尾',
      '偏分锁骨发','栗棕鱼骨辫','浅金短发','金簪盘发'],
    ['清冷鹅蛋脸','杏眼小圆脸','晴光笑眼','酒窝圆脸','月白杏眸','柔和心形脸',
      '明艳长圆脸','剑眉朱唇','桃花浅笑','柳眉凤眼','月牙笑眼','明艳红唇',
      '清韵丹凤眼','梨涡笑颜','上挑猫眼','月弯酒窝','浓眉清颜','水光圆眸',
      '深眸绛唇','暖阳笑眼','浓眉朗笑','圆颊甜笑'],
    ['纤细窄肩','运动宽肩','曲线收腰','丰盈圆肩','轻盈梨形','丰胸细腰'],
    wardrobe.map(item=>item[2])
  ]
  const first = [2,2,2,1]
  const count = names.reduce((n,items)=>n*items.length,1)
  // Each pool has N-1 different ordinary choices plus one secret slot.
  // Misses discard all secret slots. Nothing carries over to the next roll.
  function roll(current,random=Math.random){
    const slots=names.map(items=>Math.floor(random()*items.length))
    if(slots.every((v,i)=>v===names[i].length-1))return {parts:current,guest:true}
    const parts=slots.map((v,i)=>{
      const n=names[i].length
      const offset=v===n-1?Math.floor(random()*(n-1)):v
      return (current[i]+1+offset)%n
    })
    return {parts,guest:false}
  }
  // Keep all older serials stable as the collection grows.
  function serial([hairIndex,face,body,style]) {
    const originalFaces=12
    if(face>=originalFaces){
      const extra=hairIndex*(names[1].length-originalFaces)+face-originalFaces
      return 28080+(extra*names[2].length+body)*wardrobe.length+style+1
    }
    const head=hairIndex*originalFaces+face
    const oldBuilds=4, oldCount=6*originalFaces*oldBuilds
    if(hairIndex>=6) return (head*names[2].length+body)*wardrobe.length+style+1
    if(body>=oldBuilds){
      const extra=head*(names[2].length-oldBuilds)+body-oldBuilds
      return (oldCount+extra)*wardrobe.length+style+1
    }
    const person=head*oldBuilds+body
    if(style<summer.length) {
      return oldCount*classic.length+person*summer.length+style+1
    }
    return person*classic.length+style-summer.length+1
  }
  const atlas = {}
  function load(onPreview) {
    const batch = sheets => Promise.all(sheets.map(name=>new Promise((resolve,reject)=>{
      const img = atlas[name] = new Image()
      img.onload=resolve
      img.onerror=()=>reject(new Error(name))
      img.src='./art/'+name+'.webp'
    })))
    return batch(['sun','hair','breeze']).then(()=>{
      if(onPreview) onPreview()
      return batch(['hair2','active','suit','face','face2','kface','kface2','moon','body','clothes','street','gala','guard','guest'])
    })
  }

  // Eyes (midpoint), scale and jaw line are registered separately for each face.
  const faces = [
    [260,270,.625,.617],[772,272,.64,.61],[638,693,.241,.232,'sun'],
    [261,782,.65,.58],[627,681,.24,.239,'moon'],[1284,788,.625,.61],
    [260,260,.625,.59],[773,287,.594,.585],[1283,271,.64,.60],
    [261,785,.615,.595],[770,784,.628,.59],[1283,786,.63,.588],
    [265,278,.60,.573],[772,278,.572,.554],[1285,280,.598,.584],
    [261,790,.60,.571],[772,785,.59,.556],[1286,792,.595,.571],
    [318,344,.481,.487],[935,324,.503,.467],[323,967,.485,.464],[944,960,.488,.45]
  ]
  // Face opening X in atlas coordinates, offset Y, X/Y scale.
  const hair = [
    [263,5,1.04,1.02],[772,9,.91,.825],[1281,2,.95,.80],
    [268,10,.79,.667],[771,29,1.30,1.22],[1283,13,.96,.92],
    [321,3,.70,.684],[932,12,.97,.95],
    [335,-16,.706,.677],[938,-5,.795,.715]
  ]
  // Keep the shoulder cap close to the fitted cut. Add fullness lower down.
  const headLift=14, headScale=.89
  const heights = [0,110,160,245,315,390,502]
  const profiles = [
    [.97,.86,.86,.85,.86,.89,.88],
    [1,1.015,1.02,1.045,1.04,1.022,1.025],
    [.97,.98,.99,1,.994,.977,.975],
    [.99,.995,1.01,1.085,1.125,1.15,1.135],
    [.97,.98,.99,.992,.998,1.014,1.055]
  ]
  // Extra shaping below the shoulder cap: chest width, waist width, hem, and
  // vertical ease. The last two cuts share the fitted shoulders and armholes.
  const contours = [
    [-.105,-.035,-.02,-12],
    [-.073,.073,.01,-8],
    [ .034,-.085,0,0],
    [ .069,.055,.018,6],
    [-.126,-.10,.063,-10],
    [ .103,-.132,.019,0]
  ]
  const teeBases=[0,1,2,3,2,2]
  // The black T has four distinct source drawings, with shoulders already
  // wider on the athletic and full builds. Apply only the residual correction.
  const teeAdjustments = [
    [.97,1,1,1,1,1,1],
    [.93,.93,.94,.97,.99,1,1],
    [.97,.985,.99,1,1,1,1],
    [.91,.91,.90,.92,.96,.99,1]
  ]
  function fit(a,y) {
    let j=1
    while (y>heights[j] && j<heights.length-1) j++
    const t=(y-heights[j-1])/(heights[j]-heights[j-1])
    return a[j-1]+(a[j]-a[j-1])*t*t*(3-2*t)
  }
  function ease(t) {
    t=Math.max(0,Math.min(1,t))
    return t*t*(3-2*t)
  }
  function torso(ctx,shape,outfit,unit,dy) {
    const [sheet,slot]=wardrobe[outfit]
    const tee=sheet==='body'
    const base=teeBases[shape]
    const cx=tee?[315,941,314,940][base]:[sheet==='clothes'?260:258,768,1281][slot%3]
    const sy=tee?(base<2?7:634):(slot<3?7:518)
    const srcWidth=tee?620:500, srcHeight=tee?502:490
    // The hourglass cut uses the same outer silhouette as the fitted cut.
    const profile=tee?teeAdjustments[base]:profiles[shape===5?2:shape]
    const [chest,waist,hem,depth]=contours[shape]
    const width=unit*(tee?650:550)
    // A scanline fit keeps the front zipper straight and preserves the neck anchor.
    // Draw in device pixels for contiguous edges at any output resolution.
    const start=Math.round(unit*(298-headLift)+dy), end=Math.round(unit*800+dy)
    // Extend only the neck, leaving the shoulder line and hem at their original heights.
    const sourceY=row=>{
      const y=(row-start)*(502+headLift)/(end-start)
      if(y<headLift+60) return y*60/(headLift+60)
      const h=y-headLift
      return h-depth*ease((h-156)/136)*ease((402-h)/110)
    }
    ctx.save()
    ctx.setTransform(1,0,0,1,0,0)
    for(let row=Math.max(0,start);row<Math.min(ctx.canvas.height,end);row++){
      const y=sourceY(row)
      const w=width*fit(profile,y)
      const n=(sourceY(row+1)-y)*srcHeight/502
      const top=sy+srcHeight*y/502
      const mid=ctx.canvas.width/2
      if(y<=160){
        ctx.drawImage(atlas[sheet],cx-srcWidth/2,top,srcWidth,n,mid-w/2,row,w,1)
        continue
      }
      // Fit the central panel independently of both sleeves. Join on pixel
      // boundaries so adjacent pieces can't leave a translucent hairline.
      const bust=ease((y-160)/78)
      const taper=ease((y-238)/146)
      const flare=ease((y-384)/118)
      const change=chest*bust*(1-taper)+waist*taper*(1-flare)+hem*flare
      const scale=1+change
      const gap=ease((y-259)/84)
      const inner=138-32*gap+32*flare
      const half=Math.round(inner*w/width*unit*scale)
      const cut=half*srcWidth/(w*scale)
      // Return to the unmodified arm position across the underarm or the
      // transparent gap by the waist. Keep the outside of each sleeve intact.
      const arm=Math.round((195-40*gap+36*flare)*w/width*unit)
      const anchor=arm*srcWidth/w
      const side=w/2-arm
      ctx.drawImage(atlas[sheet],cx-cut,top,2*cut,n,mid-half,row,2*half,1)
      ctx.drawImage(atlas[sheet],cx-anchor,top,anchor-cut,n,mid-arm,row,arm-half,1)
      ctx.drawImage(atlas[sheet],cx+cut,top,anchor-cut,n,mid+half,row,arm-half,1)
      ctx.drawImage(atlas[sheet],cx-srcWidth/2,top,srcWidth/2-anchor,n,mid-w/2,row,side,1)
      ctx.drawImage(atlas[sheet],cx+anchor,top,srcWidth/2-anchor,n,mid+arm,row,side,1)
    }
    ctx.restore()
  }
  function locks(ctx,style) {
    const a=hair[style], extra=style>=6
    const img=extra?atlas.hair2:atlas.hair
    const size=img.height/2, cols=extra?2:3, cell=extra?style-6:style
    const left=cell%cols*size
    // Skip the faint tips from the upper row in the second sheet's gutter.
    const trim=extra && cell>=cols?7:0
    ctx.drawImage(img,left,cell<cols?0:size+trim,size,size-trim,
                  300-(a[0]-left)*a[2],a[1]+trim*a[3],size*a[2],(size-trim)*a[3])
  }
  function head(ctx,face,style,unit,lit) {
    const [x,y,w,h,single]=faces[face]
    const img=single?atlas[single]:[atlas.face,atlas.face2,atlas.kface,atlas.kface2][Math.floor(face/6)]
    const columns=face>=18?2:3,cell=face%6
    const size=single?img.width:img.width/columns
    const left=single?0:cell%columns*size,top=single||cell<columns?0:size
    ctx.save()
    // The chin shadow falls onto the real neck or the raised collar.
    ctx.shadowOffsetY=4*unit
    ctx.shadowBlur=13*unit
    ctx.shadowColor='rgba(43,22,32,.50)'
    ctx.drawImage(img,left,top,size,size,300-(x-left)*w,205-(y-top)*h,size*w,size*h)
    ctx.restore()
    if(lit)faceLight(ctx)
    ctx.save()
    ctx.shadowColor='rgba(23,16,25,.25)'
    ctx.shadowOffsetY=3*unit
    ctx.shadowBlur=5*unit
    locks(ctx,style)
    ctx.restore()
  }
  // All light positions use the same design coordinates as the face and clothing.
  function pool(ctx,x,y,rx,ry,color,angle=0){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.scale(rx,ry)
    const light=ctx.createRadialGradient(0,0,0,0,0,1)
    light.addColorStop(0,color)
    light.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=light
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  // Light each layer while it is visible, before drawing anything in front of it.
  // Coordinates here follow the head transform, including its lift and scale.
  function faceLight(ctx){
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    pool(ctx,355,260,64,116,'#64314122',.32)
    pool(ctx,278,158,65,51,'#fff6da30',-.19)
    pool(ctx,249,235,32,13,'#fff0e649',-.27)
    pool(ctx,350,234,27,12,'#ffe7d72d',.22)
    pool(ctx,297,228,7,26,'#fff4e43e')
    pool(ctx,298,248,10,6,'#fffdf259')
    pool(ctx,297,301,24,10,'#ffe4cb31')
    ctx.restore()
  }
  function garmentLight(ctx){
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    pool(ctx,311,325,57,24,'#48263631',-.05)
    pool(ctx,452,532,173,368,'#321f4321',-.14)
    pool(ctx,203,536,128,300,'#ffe9c913',.33)
    pool(ctx,131,375,128,24,'#fff8e56a',-.23)
    pool(ctx,469,374,110,22,'#ffedde54',.23)
    pool(ctx,85,477,35,107,'#b3ebff37',.23)
    pool(ctx,528,482,36,136,'#ffbeab31',-.22)
    ctx.restore()
  }
  function illuminate(ctx,hairIndex,guest,detail){
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    pool(ctx,112,277,155,390,'#8ac9ff32',.24)
    pool(ctx,496,293,138,368,'#ffaf9446',-.25)
    if(!guest){
      // Use a softer reflection on the two lightest hairstyles.
      ctx.globalAlpha=hairIndex===4 || hairIndex===8 ? .54 : 1
      pool(ctx,164,106,88,178,'#568cfc78',.6)
      pool(ctx,431,112,76,196,'#ff97a565',-.49)
      pool(ctx,229,96,82,21,'#c9edff50',-.61)
      pool(ctx,201,118,44,6,'#f5ffff48',-.79)
      pool(ctx,382,100,69,16,'#fff7e148',.66)
      pool(ctx,173,223,34,121,'#6898ff43',.03)
      pool(ctx,433,215,40,124,'#ff9f9054',-.13)
    }
    if(detail){
      // Restore texture in the lit areas without washing out dark fabric.
      ctx.setTransform(1,0,0,1,0,0)
      ctx.globalCompositeOperation='soft-light'
      ctx.globalAlpha=guest ? .17 : .42
      ctx.drawImage(ctx.canvas,0,0)
    }
    ctx.restore()
  }

  function backdrop(ctx,unit,dy,guest){
    ctx.save()
    ctx.globalCompositeOperation='destination-over'
    const bg=ctx.createRadialGradient(300,327,50,300,305,560)
    bg.addColorStop(0,guest?'#fff2d9':'#cdd7e7')
    bg.addColorStop(.65,guest?'#e4a6a6':'#94a5c1')
    bg.addColorStop(1,guest?'#8b4664':'#60738f')
    ctx.fillStyle=bg
    const half=ctx.canvas.width/(2*unit),top=-dy/unit
    ctx.fillRect(299-half,top-1,2*half+2,802-top)
    ctx.restore()
  }
  function drawSubject(canvas,parts,dy=0,guest=false,lit=false) {
    const ctx=canvas.getContext('2d')
    const unit=(canvas.height-dy)/800
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.setTransform(unit,0,0,unit,canvas.width/2-unit*300,dy)
    if(guest){
      const width=780*atlas.guest.width/atlas.guest.height
      ctx.drawImage(atlas.guest,300-width/2,20,width,780)
    }else{
      torso(ctx,parts[2],parts[3],unit,dy)
      // Suppress faint pixels around garment atlas cells before casting light.
      ctx.save()
      ctx.setTransform(1,0,0,1,0,0)
      ctx.globalCompositeOperation='destination-in'
      ctx.drawImage(canvas,0,0)
      ctx.restore()
      if(lit)garmentLight(ctx)
      ctx.save()
      ctx.translate(300,320-headLift)
      ctx.scale(headScale,headScale)
      ctx.translate(-300,-320)
      head(ctx,parts[1],parts[0],unit,lit)
      ctx.restore()
    }
    return unit
  }
  function draw(canvas,parts,dy=0,guest=false,detail=true){
    const unit=drawSubject(canvas,parts,dy,guest,true)
    const ctx=canvas.getContext('2d')
    illuminate(ctx,guest ? null : parts[0],guest,detail)
    backdrop(ctx,unit,dy,guest)
  }
  return {names, labels, first, count, serial, roll, draw, drawSubject, load, summerCount:summer.length}
})()
