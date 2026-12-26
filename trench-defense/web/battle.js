'use strict';

const Ops = typeof module!=='undefined' ? require('./campaign') : Campaign;
const Arms = typeof module!=='undefined' ? require('./weapons') : Weapons;
const WAVES = Ops.mission(1).waves;
const BELT = Arms.list[0].capacity, LOAD_TIME = 1.85, FLIGHT = .55;
const BLAST = { x: .235, y: .105 };
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));

function ease(t) {
  const x=clamp(t,0,1);
  return x*x*(3-2*x);
}

// Give each selected rifleman a single dive with enough distance left to charge.
// Stagger timing by spawn and wave so a group does not move in lockstep.
function divePlan(id,level,wave,depth,speed) {
  const seed=id*7+level*3+wave*11;
  const drop=.62+(seed%6)*.105;
  const land=drop+.32;
  const rise=land+.96+((id+level+wave)%5)*.135;
  const stand=rise+.39;
  const pace=Math.min(1,(.87-depth)/(speed*1.35*(stand-.33*(rise-land))));
  return {drop,land,rise,stand,pace,clock:0,fire:seed%3===1};
}

class Battle {
  constructor(emit = () => {}, level = 1, cleared = 0, carry = null, practice = false, legacy = 0) {
    this.emit=emit;
    this.practice=practice;
    this.gun=0;
    this.peak=0;
    this.m=Ops.mission(level);
    this.cleared=cleared;
    this.legacy=legacy;
    this.mode='ready';
    this.aspect=.5;
    this.padding=.018;
    this.wave=0;
    this.hp=100;
    this.kills=this.shots=this.hits=0;
    this.time=this.rest=0;
    this.aim={x:.5,y:.435};
    this.enemies=[];
    this.drop=null;
    this.options=[];
    this.picks=[];
    this.seen=[];
    this.previousCrate=carry===null?[]:[carry];
    this.equip(carry===null?[]:[carry]);
    this.next=1.7;
    const opening=[[.21,.82],[.335,.11],[.445,.29],[.69,.48],[.84,.18]];
    opening.forEach(([x,z],i)=>{
      if (level>1) {
        x=Ops.lane(this.m,0,i);
        z=.13+((level*3+i*5)%11)*.04;
      }
      this.spawn(x,z);
    });
  }

  // Each weapon retains its magazine and pending reload while stowed.
  get magazine() { return this.magazines[this.gun]; }
  get belt() { return this.magazine.belt; }
  get ammo() { return this.magazine.ammo; }
  set ammo(n) { this.magazine.ammo=n; }
  get loadTime() { return this.magazine.loadTime; }
  get reload() { return this.magazine.reload; }
  set reload(n) { this.magazine.reload=n; }
  get cooldown() { return this.magazine.cooldown; }
  set cooldown(n) { this.magazine.cooldown=n; }

  has(id) { return this.supplies.includes(id); }

  offer(random=Math.random) {
    this.mode='rest';
    this.rest=1.65;
    this.armed=this.firing=false;
    this.reload=0;
    this.options=this.practice ? Ops.drillOffers(this.drill??0) : Ops.offers(this.picks,random,this.seen,this.previousCrate);
    if (!this.practice) this.seen.push(...this.options);
    this.emit('loot',this.options);
  }

  choose(id) {
    if (this.mode!=='rest' || this.rest>0 || !this.options.includes(id)) return false;
    this.previousCrate=this.options;
    this.options=[];
    if (this.wave===2 && !this.practice) {
      this.drop=id;
      this.mode='win';
    } else {
      this.picks.push(id);
      if (!this.practice) this.wave++;
      else this.drill=(this.drill??0)+1;
      if (this.cleared>=15) this.hp=Math.min(100,this.hp+15);
      this.equip(this.picks.slice());
      this.next=.62;
      this.mode='play';
    }
    return true;
  }

  equip(supplies) {
    this.supplies=supplies;
    this.deployed=this.mode==='ready'?-1:this.time;
    this.assists=0;
    this.mines=this.has(8)?Array.from({length:5},(_,i)=>({x:.1+i*.2,depth:.31+.065*(i%2)})):[];
    const previous=this.crews||[];
    const units=supplies.filter(id=>id>=5 && id<=7);
    this.armoredSupport=this.cleared>=95 && this.wave===2;
    if (this.armoredSupport && !this.has(7)) units.push(7);
    this.crews=units.map((id,i)=>{
      const left=id===6 || (id===7 && !this.has(6));
      const kept=previous.find(c=>c.id===id && c.left===left);
      return {id,left,timer:1.05+i*.38,burst:0,round:null,shotAt:-10,
        arrived:kept?.arrived??this.time,yaw:kept?.yaw??(left?.78:-.78)};
    });
    Arms.init(this,LOAD_TIME);
    this.ammo=this.belt;
    this.grenades=2+Number(this.cleared>=30)+(this.has(2) ? 2 : 0);
    this.shield=(this.cleared>=40 ? 15 : 0)+(this.has(3) ? 40 : 0);
    if (this.has(10)) {
      const repair=Math.min(20,100-this.hp);
      this.hp+=repair;
      this.shield+=20-repair;
    }
    this.planes=Number(this.cleared>=5)+Number(this.cleared>=50)+Number(this.has(15));
    this.grenadeScale=this.has(12)?1.3:1;
    this.fires=[];
    this.gunTimer=5;
    this.flight=this.bomb=null;
    if (!this.practice || !this.picks.length) this.spawned=0;
    this.next=this.reload=this.cooldown=0;
    this.armed=this.firing=false;
  }

  spawn(lane,depth) {
    const id=this.spawned++, m=this.m;
    const kind=this.practice && id>0 && id%8===0 ? 'tank' : Ops.rank(m,this.wave,id);
    const fast=kind==='rush', heavy=kind==='heavy', sniper=kind==='sniper';
    const tank=kind==='tank' || kind==='boss';
    const hp=tank ? (kind==='boss' ? 24+m.chapter*7 : 10+m.chapter*2) :
      (heavy ? 5 : fast ? 3 : 2)+Number(m.level>=48)+Number(m.level>=78);
    const speed=(.113+this.wave*.023+(id%3)*.009+m.chapter*.005+m.index*.0015)*
      (tank ? .53 : fast ? 1.48 : heavy ? .81 : 1);
    const stop=fast ? 2 : tank || sniper ? Math.max(depth+.08,.23) :
      depth>.6 ? .93 : .36+(id%4)*.105;
    if (tank) lane=kind==='boss' ? .5 : clamp(lane,.19,.81);
    const dive=kind==='rifle' && depth<.56 && (id+this.wave)%5===2 ?
      divePlan(id,m.level,this.wave,depth,speed) : null;
    this.enemies.push({dive,low:0,id,lane,x:lane,depth,hp,max:hp,kind,tank,fast,speed,stop:dive?2:stop,
      phase:id*2.3,hurt:0,flash:0,warning:0});
  }

  bounds(e,aspect) {
    const feet=.37+e.depth*.234;
    if (e.low && !e.tank) {
      // Anchor the plant foot. The shoulders widen as the elbows move out.
      const full=.046+.19*e.depth;
      const h=full*(1-.66*e.low),w=full*(.52+.058*e.low)/aspect;
      return {x:e.x,y:feet-h*(.57-.09*e.low),feet,h,w};
    }
    const h=e.tank ? (.081+e.depth*.132)*(e.kind==='boss'?1.27:1) :
      (.046+e.depth*.19)*(e.warning && e.id%2 ? .8 : 1)*
        (e.held>0?1-.21*Math.sin(Math.PI*e.held/.64):1);
    return {x:e.x,y:feet-h*.57,feet,h,w:h*(e.tank?1.12:.52)/aspect};
  }

  press() {
    if (this.armed) return;
    if (this.mode==='ready') this.mode='play';
    if (this.mode!=='play') return;
    this.firing=true;
    if (!this.reload && !this.cooldown) this.shoot();
  }

  playable() { return this.mode==='ready' || this.mode==='play'; }
  available(id) {
    return this.practice ? !!Arms.list[id] : Arms.available(Arms.list[id],this.cleared,this.legacy);
  }
  switchGun(id) {
    if (!this.available(id) || !this.playable()) return false;
    this.firing=this.armed=false;
    this.gun=id;
    return true;
  }
  canArm() { return this.playable() && this.grenades>0 && !this.bomb; }

  toss() {
    if (!this.armed || !this.canArm()) return;
    this.mode='play';
    this.firing=this.armed=false;
    this.grenades--;
    this.bomb={x:this.aim.x,y:this.aim.y,born:this.time,source:'grenade'};
    this.emit('throw',this.bomb);
  }

  airstrike() {
    if (!this.playable() || !this.planes || this.flight) return;
    this.mode='play';
    this.armed=false;
    this.planes--;
    this.flight={born:this.time,index:0};
    this.emit('plane');
  }

  hit(e,damage,weapon) {
    e.hurt=.105;
    e.hp-=damage;
    if (e.hp>0) return;
    this.kills++;
    Arms.kill(this);
    this.enemies.splice(this.enemies.indexOf(e),1);
    this.emit('down',e);
    if (e.tank) this.emit('blast',{...this.bounds(e,this.aspect),wreck:e,weapon});
  }

  // Offsets are normalized to the ellipse of this particular shell.
  blastHit(e,damage,dx,dy,weapon) {
    if (!e.tank && damage>=e.hp) {
      const side=Math.sign(dx) || (e.id%2?1:-1);
      e.launch={side,force:1-.72*Math.hypot(dx,dy),depth:dy};
    }
    this.hit(e,damage,weapon);
  }

  explode(p,damage,rx=BLAST.x,ry=BLAST.y,ground=false) {
    const before=this.kills;
    const launch=p.source==='grenade' || p.source==='mortar' || p.crew===5 || p.crew===7;
    for (const e of this.enemies.slice()) {
      const box=this.bounds(e,this.aspect);
      const dx=(box.x-p.x)/rx,dy=((ground?box.feet:box.y)-p.y)/ry;
      if (dx*dx+dy*dy>1) continue;
      if (launch) this.blastHit(e,damage,dx,dy);
      else this.hit(e,damage);
    }
    this.emit('blast',{x:p.x,y:p.y,count:this.kills-before,rx,ry,crew:p.crew,index:p.index,source:p.source});
  }

  ignite(point,rx,ry) {
    this.fires.push({x:point.x,y:point.y,rx:rx*.8,ry:ry*.8,born:this.time,ticks:0});
  }

  support(dt) {
    if (this.bomb && this.time-this.bomb.born>=FLIGHT) {
      const rx=BLAST.x*this.grenadeScale,ry=BLAST.y*this.grenadeScale;
      this.explode(this.bomb,9+(this.has(2)?3:0)+(this.cleared>=80?3:0),rx,ry);
      if (this.has(17)) this.ignite(this.bomb,rx,ry);
      this.bomb=null;
    }
    for (const zone of this.fires) {
      if (this.time-zone.born<(zone.ticks+1)*.5) continue;
      zone.ticks++;
      for (const e of this.enemies.slice()) {
        const box=this.bounds(e,this.aspect);
        if (Math.hypot((box.x-zone.x)/zone.rx,(box.y-zone.y)/zone.ry)<=1) this.hit(e,1);
      }
    }
    if (this.fires.length) this.fires=this.fires.filter(z=>z.ticks<6);
    const pass=this.flight;
    if (pass && this.time-pass.born>=.32+.19*pass.index) {
      this.explode({x:.125+pass.index*.25,y:.407,source:'air',index:pass.index},this.cleared>=90?32:16,.166,.225);
      if (++pass.index===4) this.flight=null;
    }
    for (const unit of this.crews) this.assist(unit,dt);
    if (this.cleared>=70 && !this.has(5) && (this.gunTimer-=dt)<=0 && this.enemies.length) {
      const front=this.enemies.reduce((a,b)=>a.depth>b.depth?a:b);
      this.explode({...this.bounds(front,this.aspect),source:'mortar'},13,.17,.085);
      this.gunTimer=7;
    }
  }

  // Project the turret pivot and barrel in screen-height units. Rendering and
  // aiming share this pose, including while driving in from either flank.
  tankPose(unit) {
    const dir=unit.left?1:-1;
    const age=this.time-unit.arrived;
    const progress=ease(age/1.02);
    const w=Math.min(this.aspect*.317,.197);
    const x=(unit.left?0:this.aspect)+dir*w*(-.52+1.02*progress);
    const y=.608+w*(.32*(1-progress)+.009*Math.sin(age*43)*(1-progress));
    // The hull's bearing is at (180,81) in a 304px tile. Aim from the trunnion.
    const hullHeight=.735,ring=.234*hullHeight,axis=.082,foreshortening=.39;
    return {progress,w,x,y,dir,hullHeight,ring,axis,foreshortening,
      px:x+dir*.09*w,py:y-(ring+axis)*w};
  }

  track(unit,target,dt) {
    const {px,py,progress,foreshortening}=this.tankPose(unit);
    const box=this.bounds(target,this.aspect);
    const yaw=Math.atan2((box.x*this.aspect-px)*foreshortening,Math.max(.01,py-box.y));
    const turn=yaw-unit.yaw;
    if (this.time-unit.shotAt>.15) unit.yaw+=clamp(turn,-3.5*dt,3.5*dt);
    return progress===1 && Math.abs(yaw-unit.yaw)<.04;
  }

  mortar(unit) {
    const salvo=unit.round;
    for (const shell of salvo.shells) {
      const age=this.time-shell.born;
      if (age<0 || shell.hit) continue;
      if (!shell.launched) {
        shell.launched=true;
        unit.shotAt=shell.born;
        this.emit('support',5);
      }
      if (age<shell.life) continue;
      shell.hit=true;
      const before=this.kills;
      this.explode(shell,shell.index?2:9,shell.index?.128:.17,.085);
      this.assists+=this.kills-before;
    }
    if (salvo.shells.every(s=>s.hit)) unit.round=null;
  }

  assist(unit,dt) {
    const {id,round}=unit;
    if (round && id===5) this.mortar(unit);
    else if (round && this.time-round.born>=round.life) {
      const before=this.kills;
      if (id===6) {
        if (this.enemies.includes(round.target)) this.hit(round.target,1);
      } else this.explode(round,20,.17,.085);
      this.assists+=this.kills-before;
      unit.round=null;
    }
    unit.timer-=dt;
    if (!this.enemies.length || (id!==7 && (unit.timer>0 || unit.round))) return;
    const score=e=>e.depth+(id===7 && e.tank?3:id===6 && e.fast?2:0);
    const target=this.enemies.reduce((a,b)=>score(a)>score(b)?a:b);
    if (id===7 && !this.track(unit,target,dt)) return;
    if (unit.timer>0 || unit.round) return;
    const {x,y}=this.bounds(target,this.aspect);
    if (id===5) {
      // Lock the pattern on the first shot. Enemies can move clear before impact.
      unit.round={shells:[0,-1,1].map((side,index)=>({
        crew:id,index,x:clamp(x+side*.119,.035,.965),y:y+side*.019,
        born:this.time+index*.235,life:[.82,.88,.84][index]
      }))};
      unit.timer=4;
      this.mortar(unit);
      return;
    }
    unit.shotAt=this.time;
    unit.shotYaw=unit.yaw;
    unit.round={x,y,born:this.time,target,crew:id,life:id===6?.082:.29};
    if (id===6) {
      unit.burst=(unit.burst+1)%3;
      unit.timer=unit.burst?.12:1.15;
    } else unit.timer=this.armoredSupport && this.has(7)?3:5;
    this.emit('support',id);
  }

  defenses(e) {
    if (this.has(1) && !e.tank && !e.snagged && e.depth>=.45 && e.depth<.65) {
      e.snagged=true;
      e.held=.64;
      this.emit('snag',e);
    }
    if (!this.mines.length) return;
    const i=this.mines.findIndex(m=>Math.abs(e.depth-m.depth)<.048 && Math.abs(e.x-m.x)<.105);
    if (i<0) return;
    const [mine]=this.mines.splice(i,1);
    const before=this.kills;
    // Ground blasts use foot positions, including when a target is prone.
    this.explode({x:mine.x,y:.37+.234*mine.depth,source:'mine'},16,.153,.048,true);
    this.assists+=this.kills-before;
  }

  load() {
    if (this.mode!=='play' || this.ammo===this.belt || this.reload) return;
    this.reload=this.loadTime;
    this.emit('load');
  }

  shoot() {
    const {x,y}=this.aim;
    let target=null,best=Infinity;
    for (const e of this.enemies) {
      const b=this.bounds(e,this.aspect);
      const dx=Math.abs(x-b.x)/(b.w*.42+this.padding/this.aspect);
      const dy=Math.abs(y-(b.feet-b.h*.51))/(b.h*.49+this.padding*(1-.56*e.low));
      if (dx<=1 && dy<=1 && dx+dy*.45<best) {
        best=dx+dy*.45;
        target=e;
      }
    }
    Arms.shot(this,target);
  }

  damage(amount,e) {
    const blocked=Math.min(amount,this.shield);
    this.shield-=blocked;
    if (blocked) this.emit('block',{x:e?.x??.5,blocked});
    if (this.practice) return;
    this.hp=Math.max(0,this.hp-amount+blocked);
    if (blocked<amount) this.emit('damage',e);
    if (!this.hp) {
      this.firing=false;
      this.mode='loss';
    }
  }

  aimTime(e) {
    return (e.tank?2:1.45)-this.wave*.16-this.m.chapter*.025+(this.has(16)?.8:0);
  }

  advance(e,dt) {
    if (this.focus?.shot.target===e) return;
    e.hurt=Math.max(0,e.hurt-dt);
    e.flash=Math.max(0,e.flash-dt);
    if (e.held>0) {
      e.held=Math.max(0,e.held-dt);
      return;
    }
    if (e.warning) {
      e.warning-=dt;
      if (e.warning<=0) {
        e.warning=0;
        e.flash=.12;
        e.stop=e.tank || e.kind==='sniper' ? e.depth+.14 : 2;
        const rifleDamage=(e.kind==='sniper'?11:7)-(this.has(13)?3:0);
        this.damage(e.tank?18:rifleDamage,e);
      }
    } else if (!e.flash) {
      const dive=e.dive;
      let charge=0,pace=1;
      if (dive) {
        dive.clock+=dt;
        if (dive.fire && dive.clock>=dive.rise) {
          // Hold the last low pose through the warning and muzzle flash.
          dive.fire=false;
          dive.clock=dive.rise;
          e.warning=this.aimTime(e);
        }
        const t=dive.clock;
        e.low=ease((t-dive.drop)/(dive.land-dive.drop))-
          ease((t-dive.rise)/(dive.stand-dive.rise));
        charge=ease((t-dive.stand)/.24);
        pace=dive.pace+(1-dive.pace)*charge;
      }
      e.phase+=dt*(e.fast?16:11-7.1*e.low+4*charge);
      const stride=1-.33*e.low+.32*charge;
      e.depth+=pace*stride*e.speed*(.62+.83*e.depth)*dt*(e.snagged && e.depth<.65 ? .65:1);
      const sway=(e.tank ? .009 : .028)*Math.sin(e.phase*.16)*(dive?ease(dive.clock/.24):1);
      e.x=e.lane+sway*(1-e.low)+.006*Math.sin(e.phase*Math.PI)*e.low;
      if (this.mines.length || this.has(1)) {
        this.defenses(e);
        if (e.hp<=0) return;
      }
      if (e.depth>=1) {
        this.enemies.splice(this.enemies.indexOf(e),1);
        this.damage(e.tank?45:20,e);
      } else if (e.depth>=e.stop) {
        e.warning=this.aimTime(e);
      }
    }
  }

  step(dt) {
    if (this.mode!=='play' && this.mode!=='rest') return;
    if (this.mode==='rest') {
      this.time+=Math.min(this.rest,dt);
      this.rest=Math.max(0,this.rest-dt);
      return;
    }
    this.time+=dt;
    Arms.update(this);
    this.support(dt);
    this.cooldown=Math.max(0,this.cooldown-dt);
    if (this.reload) {
      this.reload=Math.max(0,this.reload-dt);
      if (!this.reload) {
        this.ammo=this.belt;
        this.emit('loaded');
      }
    }
    if (this.firing && !this.reload && !this.cooldown) this.shoot();
    if (!this.enemies.length) this.next=Math.min(this.next,.65);
    const m=this.m, total=this.practice ? Infinity : m.waves[this.wave];
    if (this.spawned<total && (this.next-=dt)<=0 && (!this.practice || this.enemies.length<9)) {
      const batch=this.practice ? 5 : 2+this.wave+Math.floor(m.chapter/4)+Number(m.index===9);
      const count=Math.min(batch,total-this.spawned);
      for (let i=0;i<count;i++) {
        this.spawn(Ops.lane(m,this.wave,this.spawned),.04+(i%3)*.086);
      }
      this.next=this.practice ? 1.3 : 2.55-this.wave*.24-m.chapter*.047-m.index*.018;
    }
    for (const e of this.enemies.slice()) {
      if (e.hp>0) this.advance(e,dt);
      if (!this.hp) return;
    }
    if (!this.enemies.length && !this.bomb && !this.flight && !this.missiles.length &&
        this.spawned===total && !this.focus && !this.crews.some(c=>c.round)) {
      this.offer();
    }
  }
}
if (typeof module!=='undefined') module.exports={Battle,WAVES,BELT,LOAD_TIME};
