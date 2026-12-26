'use strict';

const Weapons=(()=>{
  // Game balance values, in simulation seconds and screen fractions.
  const list=[
    {name:'马克沁机枪',tag:'混装曳光弹',need:0,capacity:60,delay:.10,damage:1,color:'#f6b754',
      info:'弹链供弹，适合持续扫射。每四发夹一发曳光弹，方便修正落点。'},
    {name:'轻机枪',tag:'短点射',need:1,capacity:30,delay:.075,reloadScale:.69,damage:1,color:'#ead5a1',
      info:'射速快、换弹快，弹匣只有 30 发。对付快速接近的步兵时用短点射。'},
    {name:'M2 重机枪',tag:'穿甲弹',need:20,previousNeed:6,capacity:30,delay:.17,reloadScale:1.05,damage:2,color:'#e4a16a',
      info:'射速较慢。大口径穿甲弹击中装甲会迸出火花，对装甲多造成 2 点伤害。'},
    {name:'火箭筒',tag:'单发破甲弹',need:4,previousNeed:2,capacity:1,delay:.34,reloadSeconds:.8,damage:14,color:'#e1b477',
      info:'按住连续发射，基础装填 0.8 秒。火箭飞向开火时的落点，可炸开扎堆的步兵。'},
    {name:'狙击步枪',tag:'瞄准镜',need:12,previousNeed:4,capacity:5,delay:.67,reloadScale:.88,damage:8,color:'#cad0b9',
      info:'按住开镜，松手收镜。单发威力大，每次射击后需要拉栓，适合点射远处的射手。'},
    {name:'战防炮',tag:'穿甲榴弹',need:45,previousNeed:10,capacity:1,delay:.42,reloadSeconds:1,damage:24,color:'#d8b683',
      info:'按住连续开炮，基础装填 1 秒。大范围杀伤步兵，直击装甲威力更强。'}
  ];
  function available(w,cleared,legacy=0) {
    return !!w && (w.need<=cleared || w.previousNeed<=legacy);
  }
  function init(b,baseLoadTime) {
    b.missiles=[];
    b.combo=0;
    b.lastKill=-10;
    b.magazines=list.map((w,id)=>{
      const capacity=w.capacity+(b.cleared>=3 && id===0?30:0)+(b.cleared>=25 && id===2?15:0);
      const belt=b.has(9) && id<=2 ? Math.round(capacity*1.5) : capacity;
      // Single-shot weapons use their unlocked cadence even in the trial range.
      const base=w.reloadSeconds ?? (b.cleared>=1?1.4:baseLoadTime)*(w.reloadScale??1);
      const loadTime=base*(b.has(4)?.68:1)*(b.cleared>=55 && belt===1?.82:1)*(b.cleared>=100?.8:1);
      return {belt,ammo:belt,loadTime,reload:0,cooldown:0};
    });
  }
  function kill(b) {
    b.combo=b.time-b.lastKill<1.65 ? b.combo+1 : 1;
    b.peak=Math.max(b.peak,b.combo);
    b.lastKill=b.time;
  }
  function shot(b,target) {
    const id=b.gun,w=list[id],heavy=w.capacity===1;
    const bonus=Number(b.has(0))+Number(id<=2 && b.cleared>=60);
    const ap=id<=2 ? (id===2?2:0)+(b.cleared>=10?1:0) : 0;
    const p={x:b.aim.x,y:b.aim.y,id,hit:false,armor:!!(target && target.tank),
      tracer:id===0 && (b.belt-b.ammo)%4===0};
    b.ammo--;
    b.shots++;
    b.cooldown=b.cleared>=20 && id<=2 ? Math.round(w.delay*800)/1000 : w.delay;
    if (id<=2 && b.has(11)) b.cooldown/=1.2;
    if (heavy) {
      const c=target ? b.bounds(target,b.aspect) : p;
      // The point of impact is fixed on launch, even if the player switches guns.
      p.missile={x:c.x,y:c.y,born:b.time,life:id===3?.44:.115,id,
        radius:id===3?.22:.25,core:(id===3?.135:.155)*.38,
        damage:w.damage+bonus+(b.cleared>=85?3:0),splash:(id===3?5:6)+bonus,armorSplash:3+bonus};
      b.missiles.push(p.missile);
    } else if (target) {
      p.hit=true;
      // Recognize precise hits inside the visible helmet or turret. Aim assist
      // outside the sprite still hits, but cannot trigger a close-up.
      const box=b.bounds(target,b.aspect);
      const height=(box.feet-p.y)/box.h;
      p.target=target;
      const minHeight=target.tank?.62:.70-.07*target.low;
      const halfWidth=target.tank?.29:.37-.227*target.low;
      p.critical=height>=minHeight && height<=1 && Math.abs(p.x-box.x)<=box.w*halfWidth;
      p.targetHeight=box.h;
      p.helmet=p.critical && !target.tank && !target.bare;
      if (p.helmet) target.bare=true;
      b.hits++;

    }
    b.emit('shot',p);
    if (p.hit) {
      b.hit(target,w.damage+bonus+(target.tank?ap:0));
      // Permanent piercing and the airdrop each add one hit along the same line.
      const extra=Number(b.has(14))+Number((id===4 && b.cleared>=35) || (id===2 && b.cleared>=75));
      if (extra && !target.tank) {
        const behind=b.enemies.filter(e=>{
          if (e.depth>=target.depth) return false;
          const box=b.bounds(e,b.aspect);
          return Math.abs(target.x-e.x)<=box.w*.5+.012;
        }).sort((a,z)=>z.depth-a.depth);
        for (const next of behind.slice(0,extra)) {
          if (next.tank) break;
          const box=b.bounds(next,b.aspect);
          b.emit('pierce',{x:box.x,y:box.y,hit:true,target:next});
          b.hit(next,w.damage+bonus);
        }
      }
    }
    if (!b.ammo) b.load();
  }
  function impact(b,p) {
    const rx=p.radius,ry=rx*.52;
    const before=b.kills;
    let hit=false;
    for (const e of b.enemies.slice()) {
      const c=b.bounds(e,b.aspect);
      const dx=(c.x-p.x)/rx,dy=(c.y-p.y)/ry;
      const d=Math.hypot(dx,dy);
      if (d>1) continue;
      // Increasing the fragment radius must not enlarge the direct-hit area.
      const direct=d*rx<p.core || (e.tank && Math.abs(c.x-p.x)<c.w*.32 && Math.abs(c.y-p.y)<c.h*.34);
      const damage=direct?p.damage:e.tank?p.armorSplash:p.splash;
      b.blastHit(e,damage,dx,dy,p.id);
      hit=true;
    }
    if (hit) b.hits++;
    if (p.id===3 && b.cleared>=65) b.ignite(p,rx,ry);
    b.emit('blast',{x:p.x,y:p.y,count:b.kills-before,rx,ry,weapon:p.id});
  }
  function update(b) {
    if (b.time-b.lastKill>=1.65) b.combo=0;
    b.missiles=b.missiles.filter(p=>{
      if (b.time-p.born<p.life) return true;
      impact(b,p);
      return false;
    });
  }
  return {list,available,init,kill,shot,update};
})();
if (typeof module!=='undefined') module.exports=Weapons;
