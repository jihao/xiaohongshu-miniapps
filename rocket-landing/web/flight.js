'use strict';

// Metres, seconds and degrees. Down and right are positive.
const Flight = (function () {
  const dt = 1 / 120;
  const chapters = ['日落港口','远洋船队','雪山基地','黎明母港'];
  function mission(name,x,target,wind,hint,props) {
    const limits = props.tower ? {margin:6,speed:3,drift:2.8,tilt:8,fuel:7.2}
                               : {margin:12,speed:4,drift:3.4,tilt:10,fuel:7.6};
    return Object.assign({name,x,target,wind,hint},limits,props);
  }
  // Gate coordinates describe the accepted centre of the vehicle at crossing.
  const missions = [
    mission('海上着陆',0,0,0,'看到减速提示再上推，快落地时回中',{margin:22,speed:5,drift:4,tilt:12,fuel:8.2}),
    mission('侧风着陆',22,-9,-2.4,'借风向左，接近中心时松手',{margin:14}),
    mission('塔架回收',-24,4,1.4,'对齐箭身绿带，塔臂会自动夹紧',{tower:true}),
    mission('灯塔背风面',-25,8,3.6,'进了背风区，慢慢收回摇杆',{shelter:true}),
    mission('归港号',-18,-20,0,'去最右边的浮标，等船靠岸',{moving:true,stop:15}),
    mission('并肩航行',12,-19,0,'保持一点右推，跟船一起走',{moving:true,margin:16,drift:2.6}),
    mission('浪尖上的船',-16,2,0,'瞄准浪峰，跟甲板一起下降',{heave:true,speed:2.7}),
    mission('海上接力',15,-5,-.8,'端点灯闪烁时，塔臂即将折返',{tower:true,moving:true,margin:7}),
    mission('双船会合',-5,-26,0,'只落在带绿环的 09 号船上',{moving:true,margin:10}),
    mission('暴风眼',18,-18,-4.5,'穿出风暴后，跟上向右的船',{moving:true,heave:true,shelter:true,margin:15}),
    mission('极光雪原',0,0,0,'穿环点亮极光，也可以直接降落',{margin:20,gate:{h:55,x:16,r:7,bonus:true}}),
    mission('冰缝入口',13,-5,0,'两条支腿投影都要进冰缝',{gate:{h:54,x:-10,r:9}}),
    mission('悬崖伸手',12,7,-1.5,'从左侧绕过岩檐，再向右靠塔',{tower:true,gate:{h:58,x:-15,max:-6}}),
    mission('最后一格燃料',-18,7,.7,'等减速提示再点火，留足缓降燃料',{tank:.56,margin:10}),
    mission('峡谷转弯',1,10,.8,'先过左侧冰缝，再右移对齐绿带',{tower:true,gate:{h:63,x:-16,r:10}}),
    mission('雾港引航',-22,15,1.6,'沿灯光从左侧绕过吊机',{gate:{h:56,x:-9,max:2},margin:10}),
    mission('移动吊臂',-23,7,1.1,'对准停靠线，等塔臂降下来',{tower:true,heave:true,margin:5}),
    mission('开合船坞',19,-4,0,'上推缓降，等绿灯亮起再进坞',{gate:{h:7,x:-4,r:12,door:true}}),
    mission('两座塔，一束光',-9,16,3.7,'对准亮灯的 02 塔，进背风区收力',{tower:true,shelter:true,margin:5}),
    mission('一塔双收',35,19,-1.9,'第一枚 · 对准右侧夹臂的绿灯',{tower:true,margin:5})
  ];
  function ease(n) {
    const a=clamp(n,0,1);
    return a*a*(3-2*a);
  }
  // Upward travel reduces clearance. Use the same trajectory for the HUD,
  // relative impact velocity and deck animation, including after touchdown.
  function course(index,t,phase=0) {
    let target=missions[index].target, lift=0;
    switch(index+1) {
      case 5: target+=35*ease(t/13); break;
      case 6: target+=Math.min(t,32)*1.35; break;
      case 7: lift=1.65*Math.cos((t-11)*.84); break;
      case 8: target+=9*Math.cos(t*.25); break;
      case 9: target+=Math.min(t,25)*2.12; break;
      case 10:
        target+=Math.min(t,32)*1.25;
        lift=1.9*Math.sin(t*.94)*(1-ease((t-7)/7));
        break;
      case 17: lift=10*(1-ease((t-6)/11)); break;
      case 20: if(phase) target=-target; break;
    }
    return {target,lift};
  }
  function door(t) {
    const phase=t<12.8 ? t-12.8 : (t-12.8)%13;
    const wait=phase<0?-phase:phase<7?0:13-phase;
    return {wait,open:wait===0,progress:wait===0?1:Math.max(ease(1-wait/1.8),phase>=7?ease(wait-5):0)};
  }
  function create(index,phase) {
    const m = Object.assign({},missions[index]);
    if (index===19 && phase) Object.assign(m,{x:-m.x,wind:1.2,hint:'第二枚 · 对准左侧夹臂的绿灯'});
    const a=course(index,0,phase),b=course(index,dt,phase);
    m.target=a.target;
    return { index,m,phase:phase||0,x:m.x,vx:0,h:120,v:13,angle:0,fuel:m.tank||1,
      time:0,thrust:0,assist:0,braking:false,wind:m.wind,result:'',passed:false,passedAt:0,aurora:false,
      lift:a.lift,up:(b.lift-a.lift)/dt,tx:(b.target-a.target)/dt };
  }

  function verdict(s) {
    if (Math.abs(s.x - s.m.target) > s.m.margin) {
      if(s.index===8 && Math.abs(s.x-supply(s.time))<20) return 'supply';
      if(s.index===18 && Math.abs(s.x+16)<8) return 'wrong';
      return 'miss';
    }
    if (s.v+(s.up||0) > s.m.speed) return 'fast';
    if (Math.abs(s.angle) > s.m.tilt) return 'tilt';
    if (Math.abs(s.vx-(s.tx||0)) > s.m.drift) return 'drift';
    return 'safe';
  }
  function supply(t) {return 31-Math.min(t,26)*2.6;}
  function cross(s) {
    const g=s.m.gate;
    if (!g || s.passed || s.h>g.h) return;
    const inside=g.max===undefined?Math.abs(s.x-g.x)<=g.r:s.x<=g.max;
    if (g.bonus) s.aurora=inside;
    else if (g.door && !door(s.time).open) s.result='closed';
    else if (!inside) s.result=g.door?'rim':s.index===15?'crane':'ice';
    s.passed=!s.result;
    if (s.passed) s.passedAt=s.time;
  }

  // Use simulation time so pausing also freezes the handover to landing guidance.
  function gateProgress(s) {
    return s.passed ? ease((s.time-s.passedAt)/.65) : 0;
  }

  // Map both axes independently so a diagonal push can brake and steer.
  function stick(x,y) {
    const axis = n => Math.sign(n) * Math.min(1, Math.max(0, (Math.abs(n)-.13)/.74));
    return { steer: axis(x), throttle: Math.max(0,axis(-y)) };
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function step(s, steer, throttle) {
    if (s.result) return;
    s.time += dt;
    s.wind = s.m.wind * (1 + .45 * Math.sin(s.time * 1.65));
    if (s.m.shelter) s.wind*=ease((s.h-35)/35);
    if (s.m.moving || s.m.heave) {
      const next=course(s.index,s.time,s.phase);
      s.tx=(next.target-s.m.target)/dt;
      s.up=(next.lift-s.lift)/dt;
      s.h-=next.lift-s.lift;
      s.lift=next.lift;
      s.m.target=next.target;
    }
    // Blend from direct control to a fuel-limited approach below 24 metres.
    const u = clamp((24 - s.h) / 15, 0, 1);
    const fine = u * u * (3 - 2 * u);
    const gravity = 2.35, engine = 11.3;
    const lateral = steer * (.62 + .38 * Math.abs(steer));
    s.angle += (lateral * (19 - 10 * fine) - s.angle) * dt * (5 + 3 * fine);
    const rad = s.angle * Math.PI / 180;

    // At low altitude the stick selects a gentle descent rate. Assistance
    // cannot rescue a free fall and consumes the same fuel as manual thrust.
    const manual = Math.min(Number(throttle), Math.max(.12, (s.v + 6) / 4));
    const targetRate = 1.8 - 1.4 * throttle;
    const approach = clamp((gravity + (s.v - targetRate) * 2) / engine, 0, .60 + .4 * throttle);
    const demand = manual + fine * (approach - manual);
    // The stronger engine uses the same tank in less time at full throttle.
    const burnSeconds=s.m.fuel/1.13;
    s.thrust = Math.min(s.fuel * burnSeconds / dt, demand);
    s.assist = s.fuel > 0 ? fine : 0;
    s.fuel = Math.max(0, s.fuel - s.thrust * dt / burnSeconds);

    const sideways = lateral * 14 + s.wind * (1 - .78 * fine) + s.thrust * engine * Math.sin(rad);
    s.vx += (sideways - (1.85 + 2.7 * fine) * s.vx) * dt;
    s.v += (gravity - .004 * Math.abs(s.v) * s.v - s.thrust * engine * Math.cos(rad)) * dt;
    s.x += s.vx * dt;
    s.h -= s.v * dt;

    // Trigger early enough for a thumb movement. Latch across the burn.
    if (s.braking && s.v < Math.sqrt(Math.max(s.h,0) * 1.5) + 1) s.braking = false;
    else if (s.v > 5 && s.h < s.v*s.v/(2*(engine-gravity)) + s.v*.90 + 4) s.braking = true;
    cross(s);
    if (s.result) return;
    if (s.h <= 0) {
      s.h = 0;
      s.result = verdict(s);
    } else if (Math.abs(s.x) > 46) {
      s.result = 'outside';
    }
  }

  // A reaction-time allowance makes the cue appear before the final burn.
  function cue(s) {
    if (s.fuel <= 0) return '燃料耗尽';
    if (s.v < -.1) return '摇杆回中，让火箭下降';
    if (s.braking) return '向上推到底，减速';
    if (!s.passed && s.m.gate) {
      if (s.index===17) {
        const d=door(s.time);
        if(d.open) return '绿灯亮起 · 回中进入船坞';
        if(s.h<16) return '上推缓降 · 开门倒计时 '+d.wait.toFixed(1)+' 秒';
      } else return s.m.hint;
    }
    if (s.assist > .8) {
      const dx=s.m.target-s.x;
      if (Math.abs(dx) > s.m.margin*.8) return dx>0 ? '低空微调 · 轻推向右 →' : '← 低空微调 · 轻推向左';
      if (s.v+s.up > s.m.speed) return '低空微调 · 上推减速';
      if (s.m.moving && Math.abs(s.vx-s.tx)>1) return s.vx<s.tx?'轻推向右，跟上目标 →':'← 轻推向左，跟上目标';
      if (s.index===6) return s.up>.2?'甲板上升 · 上推放慢':'随浪缓降 · 保持对准';
      return '低空微调 · 回中缓降，上推更慢';
    }
    if (s.thrust && s.v < Math.sqrt(1.6 * s.h + 1) + 1.5) return '摇杆回中，让火箭下降';
    if (s.index===4 && s.time<12) return s.m.hint;
    if (s.aurora) return '极光已点亮 · 回到平台中心';
    if (s.index===14 && s.h>35) return '已过冰缝 · 向右对准塔臂 →';
    if (Math.abs(s.x - s.m.target) > s.m.margin * .7)
      return s.x < s.m.target ? '向右调整，对准落点 →' : '← 向左调整，对准落点';
    if (Math.abs(s.vx) > s.m.drift || Math.abs(s.angle) > s.m.tilt) return '摇杆回中，稳住箭身';
    return s.m.tower ? '对齐绿带，等塔臂自动夹持' : '对准平台，让底部支腿落稳';
  }

  return { dt, create, step, stick, missions, verdict, cue, chapters, course, door, supply, gateProgress };
}());
