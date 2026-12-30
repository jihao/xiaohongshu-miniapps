'use strict';
const Downhill = (function () {
  const length = 960;
  const limit = (v, a, b) => Math.max(a, Math.min(v, b));
  // Horizontal and vertical profiles in metres. Grade is positive downhill.
  const center = s => 13 * Math.sin(s / 38 - 1.6) + 4.8 * Math.sin(s / 16 - 1.4);
  const heading = s => 13 / 38 * Math.cos(s / 38 - 1.6) + .3 * Math.cos(s / 16 - 1.4);
  const curve = s => -13 / 1444 * Math.sin(s / 38 - 1.6) - .01875 * Math.sin(s / 16 - 1.4);
  const drop = s => .22 * s + 3.4 * Math.sin(s / 29) + 1.3 * Math.sin(s / 13);
  const grade = s => .22 + 3.4 / 29 * Math.cos(s / 29) + .1 * Math.cos(s / 13);
  const gates = [[47,1.25],[205,1.35],[381,-1.45],[538,-1.25],[719,1.3],[889,.8]]
    .map(pair=>({s:pair[0],x:pair[1]}));
  function lineX(s) {
    for(const gate of gates) {
      const d=Math.abs(s-gate.s);
      if(d<35)return gate.x*(1+Math.cos(Math.PI*d/35))*.5;
    }
    return 0;
  }
  function create() {
    return { s: 0, x: 0, vx: 0, v: 6, t: 0, air: 0, vy: 0, lean: 0, kick: 0,
      throttle:0, braking:false, brakePower:0,
      next: 0, jumps: 0, flash: 0, message: '', finished: false };
  }
  function signal(r, msg) {
    r.message = msg;
    r.flash = .86;
  }
  // Fixed time step. Steering is road-relative, with outward drift on bends.
  function step(r, steer, dt) {
    if (r.finished) return;
    r.t += dt;
    r.flash = Math.max(0, r.flash - dt);
    r.kick *= Math.exp(-9 * dt);
    const turn = curve(r.s);
    const rough = Math.abs(r.x) > 2.8 && !r.air;
    const input=r.air?0:3*r.throttle-14*r.brakePower;
    const accel = 3.6 + 9 * grade(r.s) - .012 * r.v * r.v + input;
    r.v = limit(r.v + (accel - (rough ? 12 : 0)) * dt, 7, 29);
    const drift = turn * r.v * r.v * .18;
    const target = 6.1 * limit(steer, -1, 1) - drift - r.x * .38;
    r.vx += (target - r.vx) * dt * (r.air ? 2 : 9);
    r.x = limit(r.x + r.vx * dt, -3.44, 3.44);
    r.lean += (limit(turn * r.v * .64 + r.vx * .082, -.52, .52) - r.lean) * dt * 7;
    r.s = Math.min(length, r.s + r.v * dt);
    if (r.air > 0) {
      r.vy -= 12 * dt;
      r.air = Math.max(0, r.air + r.vy * dt);
      if (!r.air) {
        r.kick = 1;
        signal(r, '稳稳落地');
      }
    }
    const gate = gates[r.next];
    if (gate && gate.s <= r.s) {
      r.next++;
      if (Math.abs(r.x - gate.x) < 1.18) {
        r.air = .04;
        r.vy = 4.7 + r.v * .06;
        r.v = Math.min(r.v + 6, 29);
        r.jumps++;
        signal(r, '飞跃加速！');
      }
    }
    r.finished = r.s >= length;
  }
  return { lineX, length, center, heading, curve, drop, grade, gates, create, step, limit };
})();
