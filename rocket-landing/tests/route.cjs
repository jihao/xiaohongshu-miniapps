const source = require('node:fs').readFileSync(__dirname + '/../web/flight.js', 'utf8');
const F = require('node:vm').runInNewContext(source + ';Flight');
// One thumb move every 200 ms. No direct edits to the trajectory.
function route(index,phase,bonus=true) {
  const s=F.create(index,phase), moves=[];
  let lastSix;
  while(!s.result && moves.length<175) {
    const g=s.m.gate;
    let aim=s.m.stop || s.m.target + s.tx*.75;
    if (g && !s.passed && (!g.bonus || bonus)) aim=g.x;
    let dx=aim-s.x-s.vx*(s.h>15?.4:.14);
    const steer=Math.abs(dx)>4 ? Math.sign(dx) : Math.abs(dx)>.9 ? Math.sign(dx)*.55 : 0;
    const burn=s.braking || (index===17 && s.h<12 && !s.passed && !F.door(s.time).open);
    moves.push([steer,Number(burn)]);
    for(let k=0;k<24;k++) {
      if (s.h<=6 && !lastSix) lastSix=s.time;
      F.step(s,steer,burn);
    }
  }
  return {moves,s,finalSeconds:s.time-lastSix};
}
module.exports={route,F};
if(require.main===module) for(let i=0;i<=20;i++){
  const {s,finalSeconds}=route(Math.min(i,19),Number(i===20));
  console.log(i+1,s.result,s.time.toFixed(1),s.fuel.toFixed(2),(s.v+s.up).toFixed(2),(s.x-s.m.target).toFixed(1),finalSeconds.toFixed(2));
}
