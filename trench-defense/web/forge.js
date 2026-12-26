'use strict';

// The baked receivers share the original Maxim's sight and pivot coordinates.
const Forge=(()=>{
  const bodies=['maxim','bren','m2','launcher','rifle','cannon'];
  const files=bodies.slice(1).concat('bolt').map(name=>name+'.webp');
  function model(b,age) {
    pen.drawImage(art[bodies[b.gun]],-200,0,400,400);
    if (b.gun!==4) return;
    // The handle rotates up, travels back and locks down after each shot.
    const t=Math.min(1,age/.58);
    const lift=Math.sin(Math.PI*t);
    pen.save();
    pen.translate(37,287+lift*lift*18);
    pen.rotate(-.64*lift);
    pen.drawImage(art.bolt,-17,-27,110,80);
    pen.restore();
  }
  return {model,files,bodies};
})();
