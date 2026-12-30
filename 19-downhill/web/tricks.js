'use strict';
const Tricks = (function () {
  // Seconds are fixed. A late swipe never speeds up the animation.
  const list=[
    ['前空翻',300,'向上滑',.90],['后空翻',300,'向下滑',.90],['侧向旋转',250,'向左滑',.80],
    ['双手脱把',150,'向左上滑',.55],['侧空翻',350,'向右滑',.95],['超人飞行',300,'向右上滑',.85],
    ['桌面摆车',250,'向左下滑',.70],['双脚脱踏',150,'向右下滑',.55],
    ['转把 360°',250,'向左长滑',.75],['螺旋空翻',450,'向右长滑',1.15]
  ].map(([name,points,gesture,seconds],id)=>({id,name,points,gesture,seconds}));
  const directions=[4,7,1,6,2,3,0,5];
  function swipe(dx,dy,width) {
    const scale=Math.max(300,Math.min(460,width));
    if(Math.hypot(dx,dy)<.075*scale)return null;
    const sector=(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8;
    if(Math.abs(dx)>=.32*scale && (sector===0 || sector===4))return dx<0?8:9;
    return directions[sector];
  }
  function create() {
    return {flight:null,points:0,combos:0,bestChain:0,landed:[],lastScore:0,crashes:0,fall:null,settle:null};
  }
  function launch(r,duration) {
    r.flight={vehicle:r.vehicle,duration,time:0,moves:[]};
    r.lastScore=0;
  }
  function available(f) {
    const last=f.moves[f.moves.length-1];
    return f.duration-Math.max(f.time,last?last.end:0);
  }
  function perform(r,id) {
    const f=r.flight;
    if(!f || !list[id] || available(f)<=1e-8)return false;
    const last=f.moves[f.moves.length-1];
    const start=last?Math.max(f.time,last.end):f.time;
    f.moves.push({id,start,end:start+list[id].seconds});
    return true;
  }
  function active(f) {
    const m=f.moves.find(move=>f.time+1e-8<move.end);
    if(!m || f.time+1e-8<m.start)return null;
    return {id:m.id,p:Math.max(0,(f.time-m.start)/(m.end-m.start))};
  }
  // Use the same rule for the mid-air warning and contact. Limb-only tricks
  // leave the wheels stable. The bar may finish straight before the catch.
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function balance(id,p,pitch,ground,lean,vehicle) {
    const t=pose(id,p);
    const delta=wrap(pitch+t.pitch-ground);
    const error=Math.max(Math.abs(delta),Math.abs(wrap(lean+t.roll+1.12*t.table)),
      Math.abs(wrap(t.yaw)),vehicle===1?0:Math.abs(wrap(t.bar))*(vehicle?1:3.5));
    const bodyOnly=id===3 || id===5 || id===7;
    const degrees=error*180/Math.PI;
    const grade=bodyOnly?1:degrees>42?4:degrees>30?3:degrees>17?2:degrees>9?1:0;
    return {pitch:delta,error,grade};
  }
  function stable(id,p,f) {
    return balance(id,p,f && f.touchPitch || 0,f && f.landingAngle || 0,0,f && f.vehicle).grade!==4;
  }
  function settle(r,dt) {
    if(!r.settle)return;
    const body=r.settle;
    body.time+=dt;
    if(body.time>=.18) {r.settle=null;return;}
    const x=body.time/.18,k=1-x*x*(3-2*x);
    for(const key of Object.keys(body.initial))body.pose[key]=body.initial[key]*k;
  }
  const label=(id,vehicle)=>id===8 && vehicle?Fleet.list[vehicle].move:list[id].name;
  function land(r,ground=r.pitch) {
    const f=r.flight;
    if(!f)return '';
    const unfinished=active(f);
    r.flight=null;
    const contact=r.landing=balance(unfinished?unfinished.id:-1,unfinished?unfinished.p:0,r.pitch,ground,r.lean,r.vehicle);
    if(contact.grade===4) {
      r.crashes++;
      r.fall={time:0,impact:unfinished?pose(unfinished.id,unfinished.p):pose(0,0)};
      r.vx=r.lean=r.turn=r.boost=0;
      r.v*=.23;
      return unfinished?'摔车！'+label(unfinished.id,r.vehicle)+'没收稳':'摔车！车身失衡';
    }
    if(unfinished) {
      const initial=pose(unfinished.id,unfinished.p);
      for(const key of ['pitch','yaw','roll','bar'])initial[key]=wrap(initial[key]);
      r.settle={time:0,initial,pose:Object.assign({},initial)};
    }
    const completed=f.moves.filter(m=>m.end<=f.time+1e-8);
    const perfect=!unfinished && contact.grade===0 && (completed.length || r.launchGrade==='完美起跳');
    if(perfect) {
      r.perfects++;
      r.v=Math.min(24,r.v+1.2);
      r.boost=Math.max(.5,r.boost);
    } else if(contact.grade===3)r.v*=.68;
    else if(contact.grade===2)r.v*=.88;
    const gradeText=perfect?'完美落地':contact.grade===3?'单轮重落地':contact.grade===2?'勉强落地':'平稳落地';
    if(!completed.length)return gradeText+(unfinished?' · 本招未完成':'');
    const count=completed.length,bonus=100*(count-1);
    r.bestChain=Math.max(r.bestChain,count);
    r.lastScore=completed.reduce((sum,m)=>sum+list[m.id].points,bonus);
    r.points+=r.lastScore;
    if(bonus)r.combos++;
    for(const m of completed) if(!r.landed.includes(m.id))r.landed.push(m.id);
    const move=bonus?(count===2?'双招连击':count+' 招连击'):label(completed[0].id,r.vehicle);
    return gradeText+' · '+move+' +'+r.lastScore;
  }
  // Preserve the impact orientation, then tip onto one side and recover.
  const recovery=1.05;
  function tumble(fall) {
    const p=fall.time/recovery;
    const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
    const hit=smooth(p/.23), down=hit*(1-smooth((p-.57)/.43));
    const t=pose(0,0);
    for(const key of Object.keys(t)) {
      let a=fall.impact[key];
      if(['pitch','roll','yaw','bar'].includes(key))a=Math.atan2(Math.sin(a),Math.cos(a));
      t[key]=a*(1-hit);
    }
    t.roll+=1.44*down*(fall.offRoad?Math.sign(fall.edge):1);
    t.yaw-=.48*down;
    t.feet+=.64*down;
    t.hands+=.38*down;
    t.drop=.55*down;
    return t;
  }
  // Rotations share a centre near the saddle. Limbs and frame have separate poses.
  function pose(id,t) {
    const a=t*t*(3-2*t)*2*Math.PI;
    const hold=Math.min(1,t*3,(1-t)*3);
    const k=hold*hold*(3-2*hold);
    const m={pitch:0,yaw:0,roll:0,hands:0,feet:0,dive:0,table:0,bar:0,tuck:0};
    switch(id) {
      case 0: m.pitch=-a; m.tuck=k; break;
      case 1: m.pitch=a; m.tuck=k; break;
      case 2: m.yaw=a; m.roll=.2*Math.sin(a); break;
      case 3: m.hands=k; m.pitch=.18*k; break;
      case 4: m.roll=a; break;
      case 5: m.dive=k; break;
      case 6: m.table=k; m.yaw=-.8*k; m.roll=.28*k; break;
      case 7: m.feet=k; m.pitch=-.14*k; break;
      case 8: {
        // Lift the gloves before the grips turn through them, then catch.
        const spin=Math.max(0,Math.min(1,(t-.13)/.74));
        m.bar=spin*spin*(3-2*spin)*2*Math.PI;
        m.hands=.63*Math.min(1,t/.13,(1-t)/.13);
        m.pitch=.13*k;
        break;
      }
      case 9: m.roll=.65*Math.sin(a/2); m.pitch=a; m.yaw=a; m.tuck=k; break;
    }
    return m;
  }
  return {label,list,swipe,create,launch,perform,available,balance,stable,settle,land,active,pose,tumble,recovery};
})();
