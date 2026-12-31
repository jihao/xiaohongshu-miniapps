(function (root,Flip) {
  'use strict'
  const levels=[
    ['第一声咚','近中 近中','向上划，翻一圈立住'],
    ['再来一瓶','近中 近中 近中','原地累计立住 2 次'],
    ['别倒，别倒','近中 近中 近中','原地连续立住 2 次'],
    ['同桌借一下','近中 近侧','斜向上划，左右任选一边'],
    ['课桌接力','近左 近中 近右','从左到中，再到右边'],
    ['跨过课本','近右 近左 近右','跨过中间，先左再右'],
    ['传给前桌','近中 远中','翻一圈，立在前桌'],
    ['有借有还','近中 远中 近中','上甩送到前桌，下甩接回来'],
    ['对角传瓶','近中 远左 近右','斜抛到前桌左边，再回右边'],
    ['给我站住！','近中 近左 远右 远左 近中','按顺序集齐「给我站住」',10]
  ].map(([name,route,goal,limit=5],i)=>({id:i+1,name,goal,limit,route:route.split(' ')}))

  function start(id) {
    return {level:levels[id-1],step:0,attempts:[],end:false,award:0,marks:[]}
  }
  function restore(saved) {
    const stars=levels.map(()=>0)
    if (Array.isArray(saved)) {
      for (let i=0;i<stars.length;i++) {
        if (!Number.isInteger(saved[i]) || !(saved[i]&1)) break
        stars[i]=saved[i]&7
      }
    }
    return stars
  }
  const cleared=stars=>stars.length===levels.length && stars.every(n=>n&1)
  const unlocked=(stars,id)=>id>=1 && id<=levels.length && (id===1 || !!(stars[id-2]&1))
  const lane=pos=>'左中右'.indexOf(pos[1])-1
  const depth=pos=>pos[0]==='远'?Flip.desks.center:0
  const spacing=edge=>edge*.6
  function plan(run) {
    const {level,step}=run
    const from=level.route[step],to=level.route[step+1]
    const dz=Math.sign(depth(to)-depth(from))
    const side=level.id===4
    const dx=side?0:lane(to)-lane(from)
    const lateral=side || dx!==0
    const direction=side?'左上或右上':(dx<0?'左':dx>0?'右':'')+(dz<0?'下':'上')
    const action=(Math.abs(dx)===2?'大幅':'')+'向'+direction+(dz?'甩':'划')
    const goal=level.id<=4 || level.id===7 ? level.goal :
      (step+1)+'/'+(level.route.length-1)+'  '+action+' · '+(to[0]==='远'?'前桌':'本桌')+to[1]
    return {from,to,dz,dx,side,lateral,goal,level,step,marks:run.marks.slice()}
  }
  function lanes(drift) {
    return Math.sign(drift)*(Math.abs(drift)<.075?0:Math.abs(drift)<.24?1:2)
  }
  function place(b,p,edge) {
    b.x+=lane(p.from)*spacing(edge)
    b.z+=depth(p.from)
    b.plan=p
    return b
  }
  function launch(p,rise,speed,drift,edge,elapsed,fill) {
    const dx=p.lateral?drift:0
    const b=Flip.launch(rise,speed,dx,edge,p.dz?elapsed:undefined,fill)
    const travel=b.z+b.vz*b.airTime
    // Aim for a lane at release. Friction and spin still govern the landing.
    b.vx=(lanes(dx)*spacing(edge)-b.x)/b.airTime
    b.direction=dx<-.06?-1:1
    if (b.w*b.direction<0) {
      b.rate=-b.rate
      b.w=-b.w
    }
    b.returning=p.dz<0
    b.forward=p.dz || 1
    b.vz=(p.dz*Math.abs(travel)-b.z)/b.airTime
    return place(b,p,edge)
  }
  function inDepth(p,b) {
    const z=depth(p.to)
    return Math.abs(b.z-z)<=(z ? .48 : .26)
  }
  function onMark(p,b) {
    if (!b.win) return false
    if (p.level.id===7) return Flip.onTarget(b.z)
    if (p.level.id>=8 && !inDepth(p,b)) return false
    const x=b.x/spacing(b.edge)
    return Math.abs((p.side?Math.abs(x):x)-(p.side?1:lane(p.to)))<=.46
  }
  function score(run,b) {
    if (run.end) return false
    const p=plan(run), hit=onMark(p,b)
    run.attempts.push(hit?b.turns:0)
    if (hit) {
      run.step++
      run.marks.push({x:b.x/b.edge,z:b.z})
    } else if (p.level.id===3) {
      run.step=0
      run.marks=[]
    }
    if (run.step===p.level.route.length-1) {
      run.award=1 | (run.attempts.every(Boolean)?2:0) | (run.attempts.some(n=>n>=2)?4:0)
    }
    run.end=!!run.award || run.attempts.length>=run.level.limit
    return hit
  }
  root.Campaign={levels,start,restore,cleared,unlocked,plan,lanes,spacing,lane,depth,place,launch,inDepth,onMark,score}
})(typeof window==='undefined'?module.exports:window,typeof window==='undefined'?require('./physics.js').Flip:window.Flip)
