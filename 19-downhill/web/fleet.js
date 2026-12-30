'use strict';
const Fleet=(function(){
  // The bike keeps its original tuning. Other rides share the track and jump solver.
  const list=[
    {name:'山地自行车',stars:0,tip:'轻巧灵活 · 坡沿松手飞得更远',punch:'车轮离地，快乐起飞',steer:1,drag:1,turn:10,brake:1,move:'转把 360°'},
    {name:'办公椅',stars:2,tip:'转向灵敏 · 漂移时座椅旋转',punch:'下班了，椅子也带走',steer:1.26,drag:1.07,turn:13,brake:1.08,move:'转椅风暴'},
    {name:'购物车',stars:5,tip:'直线飞快 · 满车零食转弯要早',punch:'买了零食，忘了买刹车',steer:.86,drag:.83,turn:6.6,brake:.90,move:'甩篮回旋'},
    {name:'飞行浴缸',stars:11,tip:'转弯轻一点 · 看你能留几滴水',punch:'山顶泡澡，山脚甩干',steer:.91,drag:1.05,turn:7,brake:1.16,move:'浴缸漩涡'},
    {name:'喷射马桶',stars:18,tip:'摇杆推到底 · 水箱蓄满后喷射',punch:'冲水键就是发射键',steer:.97,drag:1.10,turn:9,brake:.94,move:'冲水回旋'}
  ];
  // Chassis contact centres in metres, shared by the models and stage 7.
  // On the bicycle the rear tyre retraces the front into one continuous rut.
  const axle=(x,z)=>[[-x,-z],[x,-z],[-x,z],[x,z]];
  const contacts=[
    [[0,-.64]],
    Array.from({length:5},(_,j)=>[.53*Math.sin(j*Math.PI*.4),.53*Math.cos(j*Math.PI*.4)]),
    axle(.39,.56),axle(.36,.56),axle(.25,.38)
  ];
  const rigScale=.82;
  function contactPoint(r,wheel){
    const angle=r.turn*.54+r.drift*.46,c=Math.cos(angle),s=Math.sin(angle);
    const lateral=rigScale*wheel[0]*Math.cos(r.lean);
    const along=rigScale*wheel[1]*Math.cos(r.pitch);
    return [r.x+lateral*c+along*s,along*c-lateral*s];
  }
  function equip(id) {
    return {vehicle:id,peak:0,swivel:0,spinLeft:0,spins:0,water:1,wave:0,flow:0,
      jet:0,tank:1,bursts:0,bounce:0};
  }
  function tick(r,dt) {
    if(r.vehicle===1) {
      if(!r.spinLeft && Math.abs(r.drift)>.6 && !r.air && !r.fall) {
        r.spinLeft=1;r.spins++;r.spinDir=Math.sign(r.drift);
      }
      if(r.spinLeft) {
        r.spinLeft=Math.max(0,r.spinLeft-dt/.72);
        const f=1-r.spinLeft;
        r.swivel=r.spinDir*2*Math.PI*f*f*(3-2*f);
        if(!r.spinLeft)r.swivel=0;
      }
    } else if(r.vehicle===2) {
      r.bounce=Math.max(0,r.bounce-dt*1.7);
    } else if(r.vehicle===3) {
      const force=r.air?0:-(r.lean*1.4+r.vx*.07);
      r.flow+=((force-r.wave)*48-6*r.flow)*dt;
      r.wave+=r.flow*dt;
      const loss=Math.max(0,Math.abs(r.wave)-.52)*.4+r.impact*.34+(r.fall?.21:0);
      r.water=Math.max(0,r.water-dt*loss);
    } else if(r.vehicle===4) {
      if(r.jet>0)r.jet=Math.max(0,r.jet-dt);
      else if(!r.air && !r.fall) {
        r.tank=Math.min(1,r.tank+dt/4);
        if(r.throttle>.78 && r.charge>=.95 && r.tank>=1 && !r.assist && !r.bridge) {
          r.jet=1.15;r.bursts++;r.tank=0;
        }
      }
      if(r.braking || r.fall)r.jet=0;
    }
  }
  function detail(r) {
    return ['完美起跳 '+r.pops+' 次','座椅转了 '+r.spins+' 圈','满载漂移 '+r.drifts+' 次',
      '剩余水量 '+Math.round(r.water*100)+'%','喷射 '+r.bursts+' 次'][r.vehicle];
  }
  function wild(r) {
    return Math.min(999,Math.round(r.distance+2*r.peak+r.crashes*31+r.drifts*11+r.points/12+r.bestChain*12));
  }
  // Copy only values used to draw a frame. All mutable poses must be frozen.
  function snapshot(r) {
    const frame={replaying:true};
    for(const k of ['vehicle','finish','s','x','y','v','vx','vy','heave','sway','air','pitch','lean','turn','kick','t','boost','dust','impact','mudDistance','coating',
      'charge','drift','braking','brakePower','bridge','swivel','wave','water','jet','bounce','finished'])frame[k]=r[k];
    frame.front={travel:r.front.travel};frame.rear={travel:r.rear.travel};
    if(r.flight)frame.flight={time:r.flight.time,duration:r.flight.duration,moves:r.flight.moves.slice()};
    if(r.fall)frame.fall=Object.assign({},r.fall);
    if(r.settle)frame.settle={pose:Object.assign({},r.settle.pose)};
    return frame;
  }
  function recorder() {
    const frames=[];
    let at=0,until=0,rank=-1,clip=[],photo=null,best=-1;
    function record(r) {
      if(r.t<at)return;
      at=r.t+.024;
      const frame=snapshot(r);
      frames.push(frame);
      if(frames.length>64)frames.shift();
      const action=r.flight && Tricks.active(r.flight);
      const score=Math.min(r.air,8)+(action?15+4*Math.sin(action.p*Math.PI):0)+(r.fall?3:0);
      if(score>best){best=score;photo=frame;}
      if(r.fall && r.fall.time<.025 && r.t>until) {
        const weight=(r.fall.offRoad?1:2)+r.distance/200;
        if(weight>=rank){clip=frames.slice(0,-1);rank=weight;until=r.t+1.07;}
      }
      if(until && r.t<=until)clip.push(frame);
    }
    return {record,get clip(){return clip;},get photo(){return photo;}};
  }
  return {list,contacts,contactPoint,rigScale,equip,tick,detail,wild,recorder};
})();
