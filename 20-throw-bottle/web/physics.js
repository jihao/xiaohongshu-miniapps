// One length unit is the bottle height. Positive y is up, positive spin is clockwise.
(function (root) {
  'use strict'
  const step = 1 / 300, gravity = 13.5, turn = 2 * Math.PI, deg = Math.PI / 180
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
  // Cross-section from the moulded base, around the shoulders to the cap.
  const profile = [[.125,0],[.151,.024],[.16,.068],[.16,.74],[.149,.785],
    [.125,.815],[.077,.858],[.077,.903],[.086,.91],[.086,.991],[.079,1]]
  const hull = profile.concat(profile.map(p => [-p[0],p[1]]).reverse())
  const value = n => n >= 3 ? 6 : n===2 ? 3 : n===1 ? 1 : 0
  const desks = { nearEnd:.26, start:2.78, center:3.5, end:4.33 }
  const onTarget = z => z>=desks.start && z<=desks.end

  // Tuned gesture response and mass distribution for each fill. A sealed
  // full bottle has no free surface to redistribute mass during a flip.
  const fills = {
    classic:{rows:11, com:.23,  spread:.162, brake:.62, lift:1,    reach:1,    spin:1,    damping:.72, slosh:.72},
    half:   {rows:16, com:.28,  spread:.108, brake:.46, lift:.91,  reach:.92,  spin:.87,  damping:.61, slosh:1.1},
    full:   {full:true, com:.425, spread:0,  brake:0,   lift:.79,  reach:.8,   spin:.74,  damping:.59, slosh:0}
  }
  function ready(fill='classic') {
    const water=fills[fill]
    return { water, x:0, y:water.com, z:0, vx:0, vy:0, vz:0, a:0, w:0, com:water.com, t:0, contact:null,
      stable:0, quiet:0, tipped:0, turns:0, sound:0, done:false }
  }

  function grip(rise,drift,fill) {
    const b = ready(fill)
    b.x = clamp(drift*.42,-.18,.18)
    b.y += Math.min(.34,Math.abs(rise)*1.12)
    b.z = clamp(rise*.3,-.12,.12)
    return b
  }

  // Use event timestamps, not render frames. The full gesture sets range,
  // but only the final motion imparts spin. Exclude pauses before the flick.
  function farGesture(trace,height) {
    const first=trace[0], last=trace[trace.length-1]
    const elapsed=Math.max(0,last.t-first.t)
    const rise=Math.max(0,(first.y-last.y)/height)
    // Some devices report pointerup at the last move position a frame later.
    // Count that frame for range, but don't dilute the velocity at release.
    let end=trace.length-1
    while (end>0 && trace[end-1].y===last.y && last.t-trace[end-1].t<50) end--
    let i=end
    while (i>0 && trace[end].t-trace[i].t<100 && trace[i].t-trace[i-1].t<100) i--
    const speed=Math.max(0,(trace[i].y-last.y)*1000/(height*Math.max(32,trace[end].t-trace[i].t)))
    return {elapsed,rise,speed}
  }

  // This smooth curve stays bounded even when a finger is held indefinitely.
  function range(elapsed) {
    return .8+5.6*(1-Math.exp(-elapsed/860))
  }

  // The optional fifth argument is the touch duration in ms for level 7.
  function launch(rise, speed, drift, halfWidth, elapsed, fill) {
    const far=elapsed!==undefined
    if (far) drift=0
    const b = grip(rise,drift,fill)
    const water=b.water
    b.far=far
    const length = clamp((Math.abs(rise) - .055) / .42, 0, 1)
    const flick = clamp((speed - .34) / 2.55, 0, 1)
    const reach = (far ? range(elapsed) : Math.sign(rise)*(.43+.28*length))*water.reach
    const height = (far ? .84+.58*Math.sqrt(reach/6.4) : .48 + 1.49 * Math.sqrt(length))*water.lift
    const duration = 2 * Math.sqrt(2 * height / gravity)
    b.vy = gravity * duration / 2 - (b.y-water.com)/duration
    b.edge = halfWidth
    b.vx = (clamp(drift * 2.6, -1.65, 1.65) * halfWidth - b.x)/duration
    b.forward = far || rise>0 ? 1 : -1
    b.vz = (reach-b.z)/duration
    b.direction = drift < -.06 ? -1 : 1
    // A smooth response curve gives a forgiving first flip, and finer control
    // around two and three. No angle correction or upright snap after release.
    const drive = (far ? clamp(.28+.70*speed+.24*Math.max(0,speed-1.2),.36,3.12) :
      (.036 + length * .55 + flick * .47 + .16 * flick * length)*2.59)*water.spin
    // The fixed centre of mass of a full bottle needs less lead at release.
    const spins = drive + (water.full ? .016 : .038) - .145 * Math.sin(drive * turn)
    b.airTime = duration
    b.rate = b.direction * spins * turn / duration
    b.w = b.rate * (1+water.brake)
    return b
  }

  // Find contact vertices and clip edges against the two ends of the desk.
  function contacts(b) {
    const c = Math.cos(b.a), s = Math.sin(b.a)
    const points = []
    let depth = 0
    function add(x, y) {
      const gap = b.y + y
      if (gap <= .001 && Math.abs(b.x + x) <= b.edge + .00001) {
        points.push([x,y])
        depth = Math.max(depth, -gap)
      }
    }
    let prevX, prevY
    for (let i = 0; i <= hull.length; i++) {
      const p = hull[i % hull.length]
      const x = p[0]*c + (p[1]-b.com)*s
      const y = (p[1]-b.com)*c - p[0]*s
      if (i < hull.length) add(x,y)
      if (i && Math.abs(b.x) > b.edge - 1) {
        const edge = Math.sign(b.x)*b.edge - b.x
        if ((prevX-edge)*(x-edge) < 0) add(edge,prevY+(y-prevY)*(edge-prevX)/(x-prevX))
      }
      prevX = x
      prevY = y
    }
    return { points, depth }
  }

  function impact(b, points, depth) {
    b.y += depth
    b.vz *= .42
    const inertia = .048 + (b.com - .23) * .23
    const hit = Math.max(0, ...points.map(p => b.w*p[0] - b.vy))
    if (hit > .48) {
      b.sound = Math.max(b.sound, hit)
      // The plastic deforms and dissipates some spin on impact.
      b.w *= 1 - Math.min(.65, hit*.085)
    }
    // Sequential normal and Coulomb friction impulses about the mass centre.
    const bounce = hit > .48 ? Math.min(.74, hit*.115) : 0
    for (let pass = 0; pass < 6; pass++) {
      for (const p of points) {
        const x = p[0], y = p[1]
        const normal = (bounce - b.vy + b.w*x)/(1+x*x/inertia)
        if (normal <= 0) continue
        b.vy += normal
        b.w -= x*normal/inertia
        const friction = clamp(-(b.vx+b.w*y)/(1+y*y/inertia), -.48*normal, .48*normal)
        b.vx += friction
        b.w += y*friction/inertia
      }
    }
    if (hit > 1) {
      // When landing end-on, the surge of water damps sliding and rocking.
      const loss = clamp((hit-1)/3,0,1) * Math.pow(Math.cos(b.a),4)
      b.w *= 1 - b.water.damping * loss
      b.vx *= 1 - .68 * loss
    }
  }

  // One draw at first contact models a small difference in grip on the cap rim.
  // It changes the recoil, never the final verdict or the orientation itself.
  function capImpact(b, slipSpeed, random) {
    const tilt=wrap(b.a-Math.PI)
    const error=Math.abs(tilt)/(14*deg)
    if (error>=1 || !b.turns) return
    const center=b.x+(1-b.com)*Math.sin(b.a)
    const supported=Math.abs(center)+.079<=b.edge
    const chance=(.94-.77*error*error)/(1+.046*slipSpeed)
    b.capGrip=supported && random()<chance
    if (b.capGrip) {
      b.w*=.38
      b.vx*=.36
      b.vy*=.38
    } else {
      // With only one edge supporting the impact the bottle rocks past balance.
      b.w+=Math.sign(tilt || b.w || 1)*2.65
    }
  }

  function tick(b, random=Math.random) {
    if (b.done) return
    const water=b.water
    b.t += step
    b.vy -= gravity*step
    b.x += b.vx*step
    b.y += b.vy*step
    b.z += b.vz*step
    if (!b.contact && !b.fell) {
      // As water spreads along the bottle the moment of inertia increases.
      // Integrate a decreasing spin rate with the same mean over the flight.
      const phase = clamp(b.t/b.airTime,0,1)
      b.w = b.rate*(1+water.brake*Math.cos(Math.PI*phase))
      b.com = water.com + water.spread*Math.sin(phase*Math.PI*.8)
    } else {
      const target = water.full ? water.com : .46 - (.46-water.com)*Math.cos(b.a)
      const shift = (target-b.com)*step*12
      b.com += shift
      b.y += shift*Math.cos(b.a)
      b.x += shift*Math.sin(b.a)
      // Lateral displacement of the liquid adds a gravitational torque
      // around the supporting foot while the bottle rocks back and forth.
      if (b.contact && b.fluid && b.fluid.offset && b.y<.4) {
        b.w+=step*gravity*water.slosh*b.fluid.offset*Math.cos(b.a)/.095
      }
      b.w *= Math.exp(-step*1.9)
    }
    b.a += b.w*step
    if (!b.contact && !b.fell) b.turns = Math.floor(Math.abs(b.a)/turn)
    const gap=b.far && (b.z<-.42 || (b.z>desks.nearEnd && !onTarget(b.z)))
    const out = Math.abs(b.x)>b.edge+.17 || b.y < -.03 ||
      (gap && b.y<=.16 && b.vy<0)
    if (out) b.fell = true
    const floor = b.fell || gap ? {points:[]} : contacts(b)
    if (floor.points.length && b.vy <= .05 && b.t > .05) {
      const first=!b.contact
      if (first) {
        b.contact = { time:b.t, angle:wrap(b.a)*b.direction, x:b.x, z:b.z }
        b.turns = Math.floor((Math.abs(b.a)+15*deg)/turn)
      }
      const slipSpeed=Math.abs(b.vx+b.w*(1-b.com))
      impact(b, floor.points, floor.depth)
      if (first) capImpact(b,slipSpeed,random)
    }
    if (b.contact) {
      const still = !b.fell && floor.points.length && Math.abs(b.vy)<.085 &&
        Math.abs(b.vx)<.06 && Math.abs(b.w)<.24
      const upright=Math.abs(wrap(b.a))<8*deg
      b.inverted=!!b.capGrip && Math.abs(wrap(b.a-Math.PI))<6*deg
      const balanced=upright || b.inverted
      b.stable = still && balanced ? b.stable+step : 0
      // A slow reversal during a wobble is not a resting position.
      const sideways=Math.abs(Math.cos(b.a))<.14
      const resting=still && sideways && Math.abs(b.w)<.12 && Math.abs(b.vz)<.06
      b.quiet=resting ? b.quiet+step : 0
      b.tipped=still && !sideways && !balanced ? b.tipped+step : 0
      if (b.tipped>.32) {
        // A narrow rim can snag in the discrete solver. Let it slip toward
        // the low side and leave the subsequent fall to the contact solver.
        const tilt=wrap(b.a-(Math.cos(b.a)<0?Math.PI:0))
        b.w+=Math.sign(tilt || b.direction)*(Math.cos(b.a)<0?2.65:1.3)
        b.tipped=0
      }
      if (b.stable>=.5 || b.quiet>=.38) b.done=true
    }
    if (b.fell && b.y < (b.far ? -1 : -2.2)) b.done=true
    if (b.done) {
      b.win = b.stable>=.5 && b.turns>0 && (!b.far || (b.returning ? b.z>=-.42 && b.z<=desks.nearEnd : onTarget(b.z)))
      b.points = b.win ? value(b.turns) : 0
    }
  }
  root.Flip = { launch, grip, farGesture, range, tick, ready, step, value, wrap, gravity, desks, onTarget }
})(typeof window === 'undefined' ? module.exports : window)
