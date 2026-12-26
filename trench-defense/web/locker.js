'use strict';

const emblems=[
  'M4 34V14L8 5L12 14V34ZM16 34V14L20 5L24 14V34ZM28 34V14L32 5L36 14V34ZM3 36H37V39H3Z',
  'M6 3H32L35 12L24 38L3 30L13 10L6 9ZM18 12L10 29L12 30L20 13ZM25 13L17 31L19 32L27 14Z',
  'M2 33L21 14L26 19L7 38ZM22 13L29 6L38 2L34 11L27 18ZM20 4H12V12L8 16V1H23ZM36 20V28H28L24 32H39V17Z',
  'M1 29L9 28L26 11L25 8L32 2L39 9L33 16L30 15L13 32L12 39ZM7 28L13 34L15 32L9 26Z',
  'M18 0H22V5A15 15 0 0 1 35 18H40V22H35A15 15 0 0 1 22 35V40H18V35A15 15 0 0 1 5 22H0V18H5A15 15 0 0 1 18 5ZM20 8A12 12 0 1 0 20 32A12 12 0 1 0 20 8ZM20 16A4 4 0 1 0 20 24A4 4 0 1 0 20 16Z',
  'M1 31L7 26L6 16H16L36 5L39 11L21 21L16 24L16 30ZM27 20A9 9 0 1 1 27 38A9 9 0 1 1 27 20ZM27 25A4 4 0 1 0 27 33A4 4 0 1 0 27 25Z'
];
function emblem(id) {
  return '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill-rule="evenodd" d="'+emblems[id]+'"/></svg>';
}
let preferred=0;
function setWeapon(id) {
  if (!game.switchGun(id)) return;
  game.focus=null;
  if (!game.practice) preferred=id;
  lastShot=null;
  note(2200,.13,.11,.07,true);
}
function closeLocker() {
  $('locker').hidden=true;
  previous=0;
  draw(game,elapsed);
  ui();
  if (running()) keep(true);
}
function openLocker() {
  if (!loaded || !game.playable() || paused) return;
  release();
  keep(false);
  $('locker').hidden=false;
  $('choices').textContent='';
  const ordered=Weapons.list.map((w,id)=>({...w,id})).sort((a,b)=>a.need-b.need);
  const next=ordered.find(w=>!game.available(w.id));
  const count=ordered.filter(w=>game.available(w.id)).length;
  label('gunCount',count+' / '+ordered.length+' 已解锁');
  const goal=nextGoal();
  label('gunGoal',next?'再守住 '+(next.need-game.cleared)+' 关，解锁'+next.name:
    goal?'第 '+goal[0]+' 关解锁「'+goal[1]+'」':'全部武器和战力已解锁');
  ordered.forEach(w=>{
    const id=w.id,locked=!game.available(id);
    const tile=document.createElement('button');
    tile.id='weapon'+id;
    tile.className='gunTile'+(id===game.gun?' active':locked?' locked':'');
    tile.style.setProperty('--tone',w.color);
    const upgrade=id===4 && game.cleared>=35?'狙击贯穿':id===3 && game.cleared>=65?'燃烧火箭弹':
      id===2 && game.cleared>=75?'M2 贯穿弹':null;
    const state=locked?'通关 '+w.need+' 解锁':id===game.gun?'使用中':upgrade||w.tag;
    tile.innerHTML=emblem(id)+'<span>'+w.name+'<small>'+state+'</small></span>';
    const info=upgrade?upgrade+' · '+milestones.find(p=>p[1]===upgrade)[2]:w.info;
    const describe=()=>label('gunDetails',locked?'守住第 '+w.need+' 关解锁。'+w.info:info);
    if (id===game.gun) describe();
    tile.onmouseenter=tile.onfocus=describe;
    tile.onclick=()=>{
      if (locked) return describe();
      unlock();
      setWeapon(id);
      closeLocker();
    };
    $('choices').appendChild(tile);
  });
}
$('switchGun').onclick=openLocker;
$('closeLocker').onclick=closeLocker;
function weaponUI() {
  const w=Weapons.list[game.gun];
  if ($('currentName').textContent!==w.name) {
    label('currentName',w.name);
    $('currentIcon').innerHTML=emblem(game.gun);
    $('switchGun').style.setProperty('--tone',w.color);
  }
  $('switchGun').disabled=!game.playable();
  $('rounds').firstElementChild.style.width=100*(game.reload?1-game.reload/game.loadTime:game.ammo/game.belt)+'%';
  label('count',String(game.ammo).padStart(2,'0'));
  label('capacity',' / '+game.belt);
  label('level','第 '+game.m.level+' 关');
  label('wave',game.m.name+' · '+(game.wave+1)+'/3 波');
}
