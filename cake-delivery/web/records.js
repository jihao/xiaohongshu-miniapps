'use strict';
function Records(xhs,onChange) {
  const key='cake-delivery.v2';
  const best=Drive.levels.map(()=>null);
  const garage={car:Drive.scooter,gold:false,history:Drive.cars.map(()=>Drive.levels.map(()=>null)),daily:null};
  // A delivered order, including one from a pre-lock save, opens its successor.
  function unlocked(i) {
    return Number.isInteger(i) && i>=0 && i<best.length &&
      (i===0 || !!best[i] || !!best[i-1]);
  }
  function stars() {
    return best.reduce((sum,b)=>sum+(b?Drive.starsFor(b.score):0),0);
  }
  function valid(r) {
    return r && Number.isInteger(r.score) && r.score>=0 && r.score<=100 &&
      Number.isFinite(r.time) && r.time>0 && r.time<=60;
  }
  function better(prev,r) {
    return valid(r) && (!prev || prev.score<r.score || (prev.score===r.score && prev.time>r.time));
  }
  function personal(car,i,r) {
    if(!garage.history[car] || !better(garage.history[car][i],r)) return false;
    garage.history[car][i]={score:r.score,time:r.time};
    return true;
  }
  function dailyRecord(r) {
    if(!valid(r) || r.day!==Drive.today().day ||
      (garage.daily && r.day===garage.daily.day && !better(garage.daily,r))) return false;
    garage.daily={day:r.day,score:r.score,time:r.time};
    return true;
  }
  let version=0, storage=null, message='正在读取成绩…';
  function update(text) {
    message=text;
    onChange();
  }
  function build(options) {
    const env=options && options.miniToolEnv;
    const value=env && env.buildVersion;
    return /^[1-9]\d{6,}$/.test(String(value)) && Number.isSafeInteger(+value) ? +value : 0;
  }
  function improve(i,record) {
    if(!better(best[i],record)) return false;
    const car=Number.isInteger(record.car) && Drive.cars[record.car]?record.car:0;
    best[i]={score:record.score,time:record.time,car,gold:!!record.gold};
    personal(car,i,record);
    if (record.photo && unpack(i,record)) best[i].photo=record.photo;
    return true;
  }
  // Rebuild both photos from the original recipe and compact positions.
  // V0.2 entries without positions remain valid scores.
  function snapshot(s) {
    return {path:s.path, melt:s.melt, trip:Drive.tripStats(s), items:s.items.map(p=>[
      Math.round(p.x),Math.round(p.y),Math.round(p.angle*100),p.fell?1:0,
      p.trail.map(t=>[Math.round(t.x),Math.round(t.y)])
    ])};
  }
  function unpack(i,entry) {
    if(!entry || !entry.photo) return null;
    const s=Drive.create(i,entry.car,null,entry.gold), data=entry.photo;
    if(!Array.isArray(data.items) || data.items.length!==s.items.length ||
       !Number.isFinite(data.melt) || data.melt<0 || data.melt>1) return null;
    if(s.fork) {
      const index=Drive.levels[i].paths.findIndex(p=>p.name===data.path);
      if(index<0) return null;
      s.waiting=true;
      Drive.choosePath(s,index);
    }
    const coord=n=>Number.isInteger(n) && Math.abs(n)<=400;
    for(let j=0;j<s.items.length;j++){
      const row=data.items[j];
      if(!Array.isArray(row) || !coord(row[0]) || !coord(row[1]) || !Number.isFinite(row[2]) ||
         !Array.isArray(row[4]) || row[4].length>42 ||
         !row[4].every(t=>Array.isArray(t) && coord(t[0]) && coord(t[1]))) return null;
      Object.assign(s.items[j],{x:row[0],y:row[1],angle:row[2]/100,fell:!!row[3],
        trail:row[4].map(t=>({x:t[0],y:t[1]}))});
    }
    const t=data.trip;
    if(t && [t.brakes,t.bumps].every(n=>Number.isInteger(n) && n>=0 && n<=3600) &&
       Number.isFinite(t.drift) && t.drift>=0 && t.drift<=60) s.savedTrip=t;
    s.time=entry.time;
    s.melt=data.melt;
    return s;
  }
  async function restore() {
    const api=xhs && xhs.miniTool;
    const temporary='当前环境仅保留本次成绩';
    try {
      version=build(xhs && xhs.launchOptions);
      if(!version && api && typeof api.getLaunchOptions==='function') version=build(await api.getLaunchOptions());
      if(version<9460000 || !api || typeof api.getStorage!=='function' || typeof api.setStorage!=='function') {
        update(temporary);
        return;
      }
      const saved=await api.getStorage({key});
      if(!saved || (saved.errMsg && saved.errMsg!=='getStorage:ok')) throw Error();
      if(saved.data) {
        const rows=JSON.parse(saved.data);
        if(!Array.isArray(rows)) throw Error();
        best.forEach((_,i)=>improve(i,rows[i]));
        const meta=rows[best.length];
        if(meta && meta.format===12) {
          if(Array.isArray(meta.history)) garage.history.forEach((history,car)=>{
            const scores=meta.history[car];
            if(Array.isArray(scores)) history.forEach((_,i)=>personal(car,i,scores[i]));
          });
          dailyRecord(meta.daily);
          if(!picked && Number.isInteger(meta.car) && Drive.cars[meta.car] && Drive.cars[meta.car].need<=stars()) {
            garage.car=meta.car;
            garage.gold=!!meta.gold && stars()===100 && Drive.cars[meta.car].need>0;
          }
        }
      }
      storage=api;
      update('自动保存各关最佳成绩');
    } catch (_) {
      update('存档暂不可用，仅保留本次成绩');
    }
  }
  let picked=false;
  const ready=Promise.resolve().then(restore);
  let pending=ready;
  function choose(car,gold=false) {
    if(!Number.isInteger(car) || !Drive.cars[car] || Drive.cars[car].need>stars()) return false;
    garage.car=car;
    garage.gold=gold && stars()===100 && Drive.cars[car].need>0;
    picked=true;
    persist();
    return true;
  }
  function record(s) {
    const r={score:Drive.result(s).score,time:s.time,car:s.car,gold:s.gold};
    if(s.daily) {
      if(!dailyRecord({score:r.score,time:r.time,day:s.daily.day})) return;
    } else {
      r.photo=snapshot(s);
      if(!improve(s.level,r) && !personal(s.car,s.level,r)) return;
    }
    persist();
  }
  function persist() {
    onChange();
    pending=pending.then(async()=>{
      if(!storage) return;
      update('正在保存成绩…');
      try {
        const result=await storage.setStorage({key,data:JSON.stringify(best.concat([Object.assign({format:12},garage)]))});
        if(!result || result.errMsg!=='setStorage:ok') throw Error();
        update('最佳成绩已保存');
      } catch (_) { update('保存失败，成绩暂留在本次游戏'); }
    });
  }
  function canSave() {
    return version>=9420000 && xhs && xhs.miniTool && typeof xhs.miniTool.saveImageToPhotosAlbum==='function';
  }
  return {best,record,garage,unlocked,stars,choose,ready,version:()=>version,canSave,photo:i=>unpack(i,best[i]),message:()=>message};
}
