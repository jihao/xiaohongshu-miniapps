'use strict';

// Isolated range for Playwright visual and effects tests, outside the game ZIP.
module.exports=page=>page.addInitScript(()=>{
  document.addEventListener('DOMContentLoaded',()=>{
    const locker=document.querySelector('#locker article');
    if (!locker) return;
    let suspended=null;
    const row=document.createElement('div');
    row.className='actions';
    row.innerHTML='<button id="tryAll">试射</button><button id="tryDrop">演练</button>';
    locker.appendChild(row);
    $('tryAll').onclick=()=>{
      unlock();
      if (suspended) leaveTrial();
      else practice(3);
    };
    $('missions').addEventListener('click',e=>{
      if (!suspended) return;
      e.stopImmediatePropagation();
      leaveTrial();
    },true);
    function practice(id) {
      suspended={game,effects,elapsed,lastShot,hurtAt,lastMode};
      game=new Battle(feedback,5,0,null,true);
      effects=[];
      lastShot=null;
      hurtAt=-10;
      lastMode='';
      resize(game);
      setWeapon(id);
      closeLocker();
    }
    function leaveTrial() {
      if (!suspended) return;
      release();
      keep(false);
      game=suspended.game;
      effects=suspended.effects;
      elapsed=suspended.elapsed;
      lastShot=suspended.lastShot;
      hurtAt=suspended.hurtAt;
      lastMode=suspended.lastMode;
      suspended=null;
      paused=false;
      $('cover').hidden=true;
      resize(game);
      closeLocker();
    }
    $('tryDrop').onclick=()=>{
      unlock();
      if (!game.practice) practice(0);
      else closeLocker();
      if (game.picks.length>=2) {
        const {gun,drill}=game;
        game=new Battle(feedback,5,0,null,true);
        game.drill=drill;
        game.switchGun(gun);
        resize(game);
        effects=[];
        lastShot=null;
        hurtAt=-10;
      }
      game.focus=null;
      game.offer();
      ui();
      keep(true);
    };
  });
});
