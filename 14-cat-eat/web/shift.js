(function (root) {
  'use strict';
  const {shops,injuries,advanceGoal} = typeof module==='object' ? require('./shops') : root.Menu;
  const Special=typeof module==='object'?require('./special'):root.Special;
  const LENGTH = 30000, SNEEZE = 1850, DRINK = 420;
  const food = [
    { points: 1, bite: 400, swallow: 155 },
    { points: 3, bite: 700, swallow: 415 }
  ];
  function create(random = Math.random, shop = 0) {
    return {
      ...Special.setup(shop,0), shop, progress:0, tricks:[], bites:[0,0], size:0, injury:-1, evidence:0, sneezeAt:Infinity, drinkAt:Infinity,
      random, time: 0, phase: 'away', turnAt: 3150, since: 0, checks: 0,
      walkMeal:-1, arriveAt:Infinity,
      score: 0, held: -1, queued: -1, nextBite: Infinity, swallowing: 0, clearAt: 0,
      lastMeal: -1, lastDish: -1, lastPoints: 0, lastBite: -Infinity, lastClear: -Infinity, closeCalls: 0,
      golden: false, feint: false, secondLook: false, events: [], result: ''
    };
  }
  const fullness = s => Math.min(1, s.score / 65);
  const duration = (s, i) => Math.round(food[i].bite * (1 + fullness(s) * .23));
  function fail(s, why) {
    s.result=why;
    s.injury=Math.floor(s.random()*injuries.length);
    s.phase='look';
  }
  function inspect(s) {
    if (isFinite(s.snitchAt)) fail(s,'snitch');
    if (s.strands) fail(s,'cheese');
    if (s.shop===1 && s.evidence) fail(s,'bone');
    if (s.shop===2 && s.evidence) fail(s,'cream');
  }
  function serve(s) {
    const i=s.held;
    const gold=s.golden && i===0;
    if (gold) {s.golden=false;advanceGoal(s);}
    const points=Special.points(s,i,gold?5:i?shops[s.shop].value:food[i].points);
    s.bites[i]++;
    s.score+=points;
    s.lastBite=s.time;
    s.lastDish=i;
    s.lastPoints=points;
    s.events.push({type:'bite',points,gold,meal:i});
    if (i===1) {
      if (s.shop===1) s.evidence++;
      if (s.shop===2) s.evidence=Math.min(360,s.evidence+120);
      if (s.shop===3) {
        s.evidence=Math.min(3,s.evidence+1);
        if (s.evidence===3 && !isFinite(s.sneezeAt)) {
          s.sneezeAt=s.time+SNEEZE;
          s.events.push({type:'spicy'});
        }
      }
    }
    const mass=s.bites[0]+3*s.bites[1];
    const size=mass>=45?3:mass>=27?2:mass>=12?1:0;
    if (size>s.size) {
      s.size=size;
      s.events.push({type:'grow'});
    }
    if (Special.chill(s)) release(s);
    else s.nextBite+=duration(s,i);
  }
  function clean(s, distance=0) {
    if (s.result) return;
    if (s.shop>=4) return Special.act(s,distance);
    if (!s.evidence) return;
    if (s.shop===1) s.evidence--;
    if (s.shop===2) s.evidence=Math.max(0,s.evidence-Math.abs(distance));
    if (s.shop===3) {
      if (isFinite(s.drinkAt)) return;
      release(s);
      s.drinkAt=s.time+DRINK;
      return;
    }
    if (s.shop===1 || !s.evidence) {
      s.events.push({type:'clean'});
      advanceGoal(s);
    }
  }
  function stopDrinking(s) { s.drinkAt=Infinity; }
  function cancelWalk(s) {
    s.walkMeal=-1;
    s.arriveAt=Infinity;
  }
  function hold(s, i, travelMs=0) {
    if (s.result || Special.frozen(s) || s.walkMeal!==-1 || s.held !== -1 || s.queued !== -1 || isFinite(s.drinkAt) || !food[i]) return false;
    // Pressing from another station starts a walk, not a bite.
    if (travelMs>0 && s.time>=s.clearAt) {
      s.walkMeal=i;
      s.arriveAt=s.time+travelMs;
      return true;
    }
    if (s.phase === 'look') { fail(s,'seen'); return false; }
    // A quick change of buttons must still finish the previous mouthful.
    if (s.time < s.clearAt) { s.queued = i; return true; }
    s.held = i;
    s.lastMeal = i;
    s.nextBite = s.time + duration(s, i);
    return true;
  }
  function release(s) {
    cancelWalk(s);
    s.queued = -1;
    if (s.result || s.held === -1) return;
    const item = food[s.held];
    s.swallowing = Math.round(item.swallow * (1 + fullness(s) * .5));
    s.clearAt = s.time + s.swallowing;
    s.nextBite = Infinity;
    s.held = -1;
  }
  function phase(s, name, length) {
    s.since = s.time;
    s.phase = name;
    s.turnAt = s.time + Math.round(length);
    s.events.push({type: name});
  }
  function turn(s) {
    if (s.phase === 'away') {
      phase(s, 'warn', s.secondLook ? 940 : Math.max(960, 1170 - s.checks * 68) + s.random() * 110);
    } else if (s.phase === 'warn') {
      if (s.feint) {
        s.feint = false;
        phase(s, 'away', 1100 + s.random() * 900);
        return;
      }
      // The boss targets the lookout for this inspection. Keep the player's
      // walk, held food and swallow timers running throughout the chase.
      if (s.fed) {
        s.checks++;
        phase(s,'chase',2200);
        return;
      }
      phase(s, 'look', 1190 + s.random() * 860);
      if (s.held !== -1) fail(s,'seen');
      else if (s.time < s.clearAt) fail(s,'mouth');
      else inspect(s);
      if (s.result) return;
      if (s.walkMeal!==-1) {
        cancelWalk(s);
        s.events.push({type:'abort'});
      }
      s.checks++;
      Special.inspection(s);
      if (s.time - s.lastClear <= 190 && s.lastBite >= s.since - 900) {
        s.score += 3;
        s.closeCalls++;
        s.events.push({type:'close'});
      }
    } else {
      // Defer the banquet rotation until the grey cat leaves.
      if (s.phase==='chase') Special.inspection(s);
      s.secondLook = !s.secondLook && s.checks >= 3 && s.random() < .32;
      s.feint = !s.secondLook && (s.checks === 1 || s.random() < .2);
      s.golden = !s.shop && !s.secondLook && (s.checks % 2 === 1 || s.random() < .35);
      phase(s, 'away', s.secondLook ? 650 : 1820 + s.random() * 1800);
    }
  }
  // Resolve input, bites, swallowing and turns against one clock, even on slow frames.
  function advance(s, ms) {
    if (s.result || ms <= 0) return;
    const end = Math.min(LENGTH, s.time + ms);
    while (s.time < end && !s.result) {
      const clear = s.clearAt > s.time ? s.clearAt : Infinity;
      s.time = Math.min(end, s.turnAt, s.arriveAt, s.nextBite, clear, s.snitchAt, s.sneezeAt, s.drinkAt);
      if (s.time===s.snitchAt) { fail(s,'snitch'); break; }
      if (s.time===s.drinkAt) {
        if (isFinite(s.sneezeAt)) advanceGoal(s);
        s.drinkAt=s.sneezeAt=Infinity;
        s.evidence=0;
        s.events.push({type:'clean'});
      }
      if (s.time===s.sneezeAt) { fail(s,'sneeze'); break; }
      if (s.time === clear) {
        s.lastClear = s.time;
        s.events.push({type:'gulp'});
        if (s.queued !== -1) {
          const queued = s.queued;
          s.queued = -1;
          hold(s, queued);
        }
      }
      if (s.time === s.nextBite) serve(s);
      // At a tie, inspection sees empty paws. A feint leaves the walk intact.
      if (s.time === s.turnAt) turn(s);
      if (!s.result && s.time === s.arriveAt && s.time < LENGTH) {
        const meal=s.walkMeal;
        cancelWalk(s);
        hold(s,meal);
      }
      if (!s.result && s.time === LENGTH) {
        cancelWalk(s);
        inspect(s);
        if (isFinite(s.sneezeAt)) fail(s,'sneeze');
        if (!s.result) s.result = 'off';
      }
    }
  }
  const api = {create, hold, release, advance, fullness, duration, clean, stopDrinking, LENGTH, DRINK, SNEEZE};
  if (typeof module === 'object') module.exports = api;
  else root.Shift = api;
})(globalThis);
