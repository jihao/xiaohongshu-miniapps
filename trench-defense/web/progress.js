'use strict';

const SAVE_KEY='trench_campaign_v1';
let reports=[], supplies=[], stars=[], selected=1, pageIndex=0;
let canSave=false, pending=Promise.resolve();
// Freeze the old unlock schedule at the last stage cleared before this update.
let legacyClears=0, milestones=Campaign.perks;
function restoreMilestones(save) {
  const previous=save.legacyClears===undefined ? stars.length : save.legacyClears;
  legacyClears=Number.isInteger(previous) && previous>=0 ? Math.min(previous,stars.length,10) : 0;
  milestones=Campaign.perks.map(([level,name,description,tile])=>{
    const gun=Weapons.list.find(w=>w.name===name);
    const need=gun && gun.previousNeed<=legacyClears ? gun.previousNeed : level;
    return [need,name,description,tile];
  }).sort((a,b)=>a[0]-b[0]);
}
function nextGoal() {
  return milestones.find(([level])=>level>stars.length);
}

async function readCampaign() {
  await initPlatform();
  canSave=version>=9460 && bridge && typeof bridge.getStorage==='function' && typeof bridge.setStorage==='function';
  label('saveState',canSave ? '结算后自动保存' : '当前环境仅保留本次进度');
  if (!canSave) return;
  const result=await invoke('getStorage',9460,{key:SAVE_KEY});
  let validEmpty=false;
  if (result && result.data) {
    stars=Campaign.readSave(result.data);
    supplies=Campaign.readSupplies(result.data);
    try {
      const save=JSON.parse(result.data);
      if (save && save.v===1 && Array.isArray(save.stars)) {
        validEmpty=save.stars.length===0;
        if (validEmpty || stars.length) {
          reports=Records.restore(save.reports,stars.length);
          restoreMilestones(save);
        }
      }
    } catch (e) { /* Preserve the unreadable slot. */ }
  }
  // Never replace an existing campaign after a read error or a newer save version.
  if (!result || (result.data && !stars.length && !validEmpty)) {
    const info=await invoke('getStorageInfo',9460);
    if (!info || !Array.isArray(info.keys) || info.keys.includes(SAVE_KEY)) {
      canSave=false;
      label('saveState','未能读取存档，本次进度仅临时保留');
    }
  }
}
function recordResult(r) {
  const rating=r.won?Campaign.award(stars,r.level,r.hp):0;
  if (r.won) supplies[r.level-1]=game.drop;
  Records.add(reports,r);
  const round=game;
  if (canSave) {
    const data=JSON.stringify({v:1,stars,supplies,reports,legacyClears});
    pending=pending.then(async()=>{
      const ok=await invoke('setStorage',9460,{key:SAVE_KEY,data});
      const saved=ok && ok.errMsg==='setStorage:ok';
      label('saveState',saved ? '战役记录已保存' : '存档失败，本次进度仍保留');
      if (!saved && game===round) $('tip').textContent+=' 存档失败。';
    });
  }
  return rating;
}
function icon(el,id) {
  el.classList.toggle('supplyIcon',id>=9 && id<18);
  el.classList.toggle('upgradeIcon',id>=18);
  el.classList.toggle('wireIcon',id===12);
  id%=9;
  el.style.backgroundPosition=(id%3)*50+'% '+Math.floor(id/3)*50+'%';
}
function reward(el,entry,prefix) {
  icon(el.querySelector('i'),entry[2]);
  el.querySelector('strong').textContent=prefix+entry[0];
  el.querySelector('small').textContent=entry[1];
}
function openBook() {
  if (!loaded || !$('book').hidden) return;
  release();
  keep(false);
  $('book').hidden=false;
  selected=game.m.level;
  pageIndex=game.m.chapter;
  const sum=stars.reduce((a,b)=>a+b,0);
  label('progress','已守住 '+stars.length+' / 100 关　★ '+sum+' / 300');
  showPage('stages');
}
function exitBook() {
  $('book').hidden=true;
  previous=0;
  if (running()) keep(true);
}
function showPage(tab) {
  $('sector').hidden=tab!=='stages';
  $('perks').hidden=tab!=='arsenal';
  $('stages').classList.toggle('on',tab==='stages');
  $('arsenal').classList.toggle('on',tab==='arsenal');
  if (tab==='arsenal') {
    $('perks').textContent='';
    milestones.forEach(([need,name,desc,tile])=>{
      const row=document.createElement('div');
      row.className='reward'+(need>stars.length?' future':'');
      row.innerHTML='<i class="gear"></i><div><strong></strong><small></small></div>';
      reward(row,[name,desc,tile],(need>stars.length?'通关 '+need+' 解锁':'已解锁')+' · ');
      $('perks').appendChild(row);
    });
    const first=$('perks').querySelector('.future');
    $('perks').scrollTop=first ? first.offsetTop-$('perks').firstChild.offsetTop : 0;
    return;
  }
  const m=Campaign.mission(selected);
  label('region','第 '+(pageIndex+1)+' 战区 · '+m.name);
  label('intel',m.weather+'　'+m.theme);
  $('left').disabled=!pageIndex;
  $('right').disabled=pageIndex===9;
  $('levels').textContent='';
  for (let i=1;i<=10;i++) {
    const n=pageIndex*10+i;
    const btn=document.createElement('button');
    const rating=stars[n-1];
    const lock=n>stars.length+1;
    btn.className=(selected===n?'pick ':'')+(lock?'locked':'');
    btn.textContent=String(n).padStart(2,'0');
    const row=document.createElement('span');
    const reward=milestones.find(([level])=>level===n);
    const gun=reward && Weapons.list.find(w=>w.name===reward[1]);
    row.textContent=rating?'★'.repeat(rating)+'☆'.repeat(3-rating):reward?(gun?'新武器':'新战力'):lock?'未解锁':'前线';
    if (reward && !rating) btn.classList.add('milestone');
    btn.appendChild(row);
    btn.onclick=()=>{ selected=n; showPage('stages'); };
    $('levels').appendChild(btn);
  }
  const lock=selected>stars.length+1;
  const next=milestones.find(p=>p[0]>=selected);
  const names=milestones.filter(p=>p[0]===next[0]).map(p=>p[1]).join('、');
  label('brief','第 '+selected+' 关 · '+m.route+'　'+m.waves.join(' / ')+' 名敌军');
  $('brief').appendChild(document.createElement('br'));
  $('brief').appendChild(document.createTextNode(next[0]<=stars.length ? '已解锁 · '+names :
    '守住第 '+next[0]+' 关解锁「'+names+'」'));
  $('deploy').disabled=lock;
  const current=game.m.level===selected && game.playable();
  label('deploy',lock?'先守住第 '+(selected-1)+' 关':current?'返回阵地':'出战第 '+selected+' 关');
}
function turnPage(direction) {
  pageIndex=clamp(pageIndex+direction,0,9);
  selected=pageIndex*10+1;
  showPage('stages');
}
$('missions').onclick=$('map').onclick=openBook;
$('stages').onclick=()=>showPage('stages');
$('arsenal').onclick=()=>showPage('arsenal');
$('left').onclick=()=>turnPage(-1);
$('right').onclick=()=>turnPage(1);
$('back').onclick=exitBook;
$('deploy').onclick=()=>{
  if (selected>stars.length+1) return;
  exitBook();
  if (game.m.level===selected && game.playable()) {
    if (paused) resume();
  } else startOver(selected);
};

Promise.all([prepare(),readCampaign()]).then(()=>{
  loaded=true;
  startOver(Math.min(100,stars.length+1));
  scheduleFrame();
}).catch(()=>{ label('hint','资源加载失败，请重新打开'); });
