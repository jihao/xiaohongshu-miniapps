const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

// Run the actual input listeners and animation loop, with no GPU or browser.
function play(touch=false,id=1,store=null,ranking={}) {
  function element() {
    const handlers={};
    return {
      style:{},firstElementChild:{style:{}},children:[],
      getBoundingClientRect(){return {left:18,top:600,width:140,height:140};},
      insertBefore(child){this.children.unshift(child);},appendChild(child){this.children.push(child);},setAttribute(key,value){this[key]=value;},getAttribute(key){return this[key];},
      addEventListener(name,fn){handlers[name]=fn;},
      emit(name,event){handlers[name](event);}
    };
  }
  const elements={}, get=id=>elements[id]||(elements[id]=element());
  const document=Object.assign(element(),{getElementById:get,createElement:element,createElementNS(ns,tag){return Object.assign(element(),{ns,tag});}});
  const window=Object.assign(element(),{PointerEvent:!touch});
  if(store)window.xhs={launchOptions:{miniToolEnv:{buildVersion:9610000}},miniTool:{
    ...ranking,
    getStorage:({key})=>({data:store.get(key)}),
    setStorage:({key,data})=>store.set(key,data)
  }};
  let now=100,frame,race;
  const scene={resize(){},sample(){},stats(){return {calls:0,triangles:0};},draw(r){race=r;}};
  const scripts=['race','tricks','fleet','island','sound','ranking','game'].map(name=>fs.readFileSync(__dirname+'/../web/'+name+'.js','utf8'));
  vm.runInNewContext(scripts.join('\n'),{document,window,setTimeout,clearTimeout,innerWidth:390,makeIslandScene:()=>scene,
    requestAnimationFrame(fn){frame=fn;return 1;}});
  function launch(id) {
    get('switch').emit('click');
    assert.equal(get('atlas').hidden,false);
    get('course'+id).emit('click');
    assert.equal(get('atlas').hidden,true);
    get('go').emit('click');
    frame(now+=100);
  }
  if(id!==null) {
    const order=[3,4,7,1,8,9,5,10,6,11,0];
    for(let i=0;i<order.indexOf(id);i++){
      launch(order[i]);
      for(let n=0;n<1500 && !race.finished;n++)frame(now+=100);
      assert.ok(race.finished);
      if(!get('replayBar').hidden)get('skip').emit('click');
      get('go').emit('click');
    }
    launch(id);
  }
  function until(check) {
    for(let i=0;i<8500;i++) {
      if(check(race))return;
      frame(now+=1000/60);
    }
    assert.fail('未到达期望的骑行状态');
  }
  function input(event,x=190,y=470,id=5) {
    const finger={pointerId:id,identifier:id,clientX:x,clientY:y};
    const canvas=get('island');
    if(touch)canvas.emit('touch'+({down:'start',up:'end'}[event]||event),{changedTouches:[finger]});
    else (event==='down'?canvas:window).emit('pointer'+event,finger);
  }
  function swipe(dx,dy) {
    input('down');
    input('move',190+dx,470+dy);
    input('up',190+dx,470+dy);
  }
  function key(type,code) {window.emit(type,{key:code,code,preventDefault(){}});}
  return {key,input,swipe,get race(){return race;},until,get,launch,wall:()=>now/1000};
}
for(const touch of [true,false]) {
  const name=touch?'触摸':'指针';
  test(name+'按住过跳台不出招，取消和滑回原点无效，连续上滑和左上滑成功落地',()=>{
    const {input,swipe,race,until,get}=play(touch);
    input('down');
    until(r=>r.flight);
    input('up',195,320);
    input('down');
    input('move',280,470);
    input('cancel');
    input('down');
    input('move',190,320);
    input('up',190,470);
    assert.equal(race.flight.moves.length,0);
    swipe(0,-95);
    swipe(-52,-52);
    until(r=>!r.flight);
    assert.equal(race.combos,1);
    assert.equal(race.points,550);
    assert.match(get('hint').textContent,/双招连击/);
    assert.equal(race.crashes,0);
  });
  test(name+'晚长滑触发摔车，自动起身后可继续出招并完赛',()=>{
    const {swipe,race,until,get}=play(touch);
    until(r=>r.flight && r.flight.time>1.2);
    swipe(142,0);
    assert.equal(race.flight.moves[0].id,9);
    until(r=>r.fall);
    assert.match(get('hint').textContent,/摔车/);
    assert.equal(race.points,0);
    until(r=>r.flight);
    swipe(0,92);
    until(r=>r.finished);
    assert.equal(race.points,300);
    assert.equal(get('replayBar').hidden,false);
    get('skip').emit('click');
    assert.equal(get('panel').hidden,false);
    get('replay').emit('click');
    assert.equal(get('replayBar').hidden,false);
    get('skip').emit('click');
    assert.equal(race.points,300);
    assert.match(get('summary').textContent,/300 分 · 1 招 · 连击 0 次 · 摔车 1 次/);
  });
}
test('滑动对准加速带，腾空后分三次出招，检查剩余时间和最终统计',()=>{
  const {input,swipe,race,until,get}=play(true);
  assert.match(get('dial')['aria-label'],/靠右.*加速带/);
  until(r=>r.s-r.start>=10);
  input('down');
  input('move',235,470);
  until(r=>r.s-r.start>=19);
  input('up',235,470);
  until(r=>r.flight);
  assert.equal(race.pads,1);
  assert.match(get('flightClock')['aria-label'],/预计飞跃/);
  for(let i=0;i<3;i++) {
    until(r=>r.flight.time>=.16+.31*i);
    swipe(i===1?60:-60,i===1?60:-60);
  }
  until(r=>r.flight.time>=.9);
  assert.match(get('flightClock')['aria-label'],/已选 3 招/);
  assert.match(get('hint').textContent,/别再出招/);
  until(r=>!r.flight);
  assert.match(get('hint').textContent,/3 招连击/);
  until(r=>r.finished);
  assert.match(get('bestJump').textContent,/最高 3 招/);
});
test('空中按 0.72 倍推进，正常落地与摔车都立即恢复原速，慢动作不改变落点',()=>{
  for(const crash of [false,true]) {
    const {wall,race,until,swipe,get}=play(true);
    until(r=>r.flight);
    const f=race.flight,launch=wall()-f.time/.72;
    assert.match(get('trickScore').textContent,/慢动作 ×0.72/);
    until(r=>r.flight.time>=.8);
    assert.ok(Math.abs((wall()-launch)*.72-f.time)<.02);
    if(crash)swipe(160,0);
    until(r=>!r.flight);
    assert.ok(Math.abs(wall()-launch-f.duration/.72)<.025);
    assert.ok(Math.abs(race.distance-f.range)<1e-6);
    assert.equal(!!race.fall,crash);
    assert.doesNotMatch(get('trickScore').textContent,/慢动作/);
    const resume=wall(),ground=race.t;
    until(()=>wall()-resume>.4);
    assert.ok(Math.abs(race.t-ground-(wall()-resume))<.01);
  }
});
test('首跳间隔半秒连续滑两次，慢动作留出了第二招的收招时间',()=>{
  const {wall,until,swipe,race}=play();
  until(r=>r.flight);
  const launch=wall();
  until(()=>wall()-launch>=.50);
  swipe(-54,-54);
  until(()=>wall()-launch>=1.02);
  swipe(54,54);
  until(r=>!r.flight);
  assert.equal(race.points,400);
  assert.equal(race.crashes,0);
});
test('手势晚出超人飞行时提示平稳落地，不误报摔车',()=>{
  const {race,until,swipe,get}=play(true);
  until(r=>r.flight && r.flight.duration-r.flight.time<.45);
  swipe(60,-60);
  until(r=>r.flight.time>1.2);
  assert.match(get('hint').textContent,/本招不计分/);
  assert.equal(get('trickPad').className,'airborne');
  until(r=>!r.flight);
  assert.equal(race.crashes,0);
  assert.equal(race.points,0);
  assert.match(get('hint').textContent,/平稳落地/);
});
for(const touch of [true,false])test((touch?'触摸':'指针')+'压车时可以转向，松手时机改变航程，取消不触发',()=>{
  function launch(lead,cancel) {
    const {race,input,get,until}=play(touch);
    input('down');
    input('move',206,380);
    until(r=>r.charge===1);
    assert.ok(race.x>0);
    input('move',190,380);
    until(r=>(24-(r.s-r.start))/r.v<=lead);
    if(lead<=.16)assert.match(get('value').textContent,/松手！/);
    input(cancel?'cancel':'up');
    assert.equal(race.charge,0);
    until(r=>r.flight);
    assert.equal(race.flight.moves.length,0);
    return race;
  }
  const early=launch(.61,false),good=launch(.3,false),best=launch(.13,false),lost=launch(.13,true);
  assert.equal(best.pops,1);
  assert.equal(lost.pops,0);
  assert.equal(lost.launchGrade,'');
  assert.equal(early.launchGrade,'');
  assert.ok(best.flight.range>good.flight.range && good.flight.range>early.flight.range);
  assert.ok(best.flight.duration>lost.flight.duration);
});
for(const touch of [true,false]){
  test((touch?'触摸':'鼠标')+'下拉制动取消蓄力，松手不弹跳，空中下滑仍是后空翻',()=>{
    const {input,swipe,race,until,get}=play(touch);
    input('down');
    input('move',190,380);
    until(r=>r.s-r.start>=14);
    assert.equal(race.charge,1);
    const v=race.v;
    input('move',195,535);
    assert.equal(race.charge,0);
    assert.ok(race.braking);
    until(r=>r.s-r.start>=18);
    assert.ok(race.v<v);
    assert.match(get('trickScore').textContent,/刹车中/);
    input('move',194,500);
    assert.ok(race.braking);
    input('move',195,472);
    assert.equal(race.braking,false);
    input('up');
    until(r=>r.flight);
    assert.equal(race.launchGrade,'');
    swipe(0,100);
    assert.equal(race.flight.moves[0].id,1);
    assert.equal(race.braking,false);
  });
  test((touch?'触摸':'鼠标')+'显示入弯预告，斜向下拉漂移，取消后复位',()=>{
    const {input,race,until,get}=play(touch);
    until(r=>!r.flight && r.s-r.start>53);
    assert.equal(get('unit').textContent,'km/h');
    assert.equal(get('glyph').transform,'translate(48 0) scale(-1 1)');
    assert.match(get('dial')['aria-label'],/左弯.*建议/);
    until(r=>r.s-r.start>66);
    input('down');
    input('move',144,544);
    until(r=>r.s-r.start>72);
    assert.equal(race.drifts,1);
    assert.match(get('dial')['aria-label'],/漂移中/);
    input('cancel');
    assert.equal(race.braking,false);
    until(r=>r.s-r.start>81);
    assert.ok(Math.abs(race.drift)<.05);
    assert.equal(race.drifts,1);
    assert.match(get('dial')['aria-label'],/右弯/);
  });
}
test('峡谷前高速入弯时刹车提醒优先，出弯后恢复跳台提示',()=>{
  const {until,get}=play();
  until(r=>r.s-r.start>105);
  assert.match(get('dial')['aria-label'],/左弯[\s\S]*准备减速/);
  assert.equal(get('dial').className,'prepare');
  until(r=>r.s-r.start>110);
  assert.equal(get('dial').className,'urgent');
  assert.match(get('dial')['aria-label'],/左弯[\s\S]*下拉刹车/);
  assert.equal(get('caption').textContent,'下拉刹车');
  until(r=>r.s-r.start>132);
  assert.equal(get('unit').textContent,'m');
  assert.match(get('caption').textContent,/起跳点|木桥通行/);
});
for(const touch of [true,false]) {
  const method=touch?'触摸':'指针';
  test(method+'摇杆中心缓冲，横推只转向，前推加速，刹车可逐级加重，松开回中',()=>{
    const {race,input,get,until}=play(touch);
    const stick=get('steering');
    assert.equal(stick.hidden,false);
    input('down',88,670);
    input('move',90,665);
    assert.equal(race.throttle,0);
    assert.equal(race.brakePower,0);
    input('move',123,665);
    until(r=>r.t>.24);
    assert.ok(race.x>.25 && !race.holding && !race.braking);
    input('move',88,646);
    const half=race.throttle;
    assert.ok(half>.3 && half<.6);
    input('move',88,610);
    assert.equal(race.throttle,1);
    assert.match(stick.className,/driving/);
    input('move',88,692);
    const light=race.brakePower;
    assert.ok(light>0 && light<.6 && !race.holding);
    input('move',88,725);
    assert.equal(race.brakePower,1);
    assert.match(stick.className,/braking/);
    input('up',88,725);
    assert.ok(!race.braking && !race.throttle && !race.holding);
    assert.equal(stick.firstElementChild.style.transform,'translate(-50%,-50%)');
    assert.equal(stick.hidden,false);
  });
  test(method+'按住前推越过坡沿暂停加速，不误出招，重新滑动可接招并在落地复位',()=>{
    const {input,race,get,until,swipe}=play(touch);
    input('down',88,614);
    until(r=>r.flight);
    assert.equal(race.throttle,0);
    assert.equal(get('steering').hidden,false);
    assert.match(get('steering').className,/engaged.*flying/);
    input('up',88,440);
    assert.equal(race.flight.moves.length,0);
    swipe(0,-90);
    swipe(-55,-55);
    assert.equal(race.flight.moves[0].id,0);
    assert.equal(race.flight.moves[1].id,3);
    until(r=>!r.flight);
    assert.equal(race.points,550);
    assert.equal(get('steering').hidden,false);
    assert.equal(race.throttle,0);
  });
}
test('同一坡段摇杆前推越远越快，后拉越远越慢，暂停清空输入',()=>{
  const speeds=[55,24,0,-24,-55].map(d=>{
    const {input,race,get,until}=play();
    until(r=>r.t>.55);
    input('down',88,670-d);
    until(r=>r.t>.87);
    const speed=race.v;
    get('pause').emit('click');
    assert.equal(get('steering').hidden,true);
    assert.equal(race.throttle,0);
    assert.equal(race.brakePower,0);
    get('go').emit('click');
    assert.equal(get('steering').hidden,false);
    return speed;
  });
  for(let i=1;i<speeds.length;i++)assert.ok(speeds[i-1]>speeds[i]);
});
test('方向键可同时加速和转向，空中方向键依旧出招',()=>{
  const {key,race,until}=play();
  key('keydown','ArrowUp');
  key('keydown','ArrowRight');
  until(r=>r.t>.25);
  assert.ok(race.x>0 && race.throttle>.5);
  key('keyup','ArrowRight');
  assert.equal(race.throttle,1);
  until(r=>r.flight);
  key('keyup','ArrowUp');
  key('keydown','ArrowDown');
  assert.equal(race.flight.moves[0].id,1);
  assert.equal(race.braking,false);
});
test('左右仪表在起跳、瞄准长滑、落地时联动，空中倒计时按游戏时间缩短',()=>{
  const {race,input,get,until}=play(true);
  assert.equal(get('book').hidden,false);
  assert.equal(get('caption').textContent,'加速带');
  assert.equal(get('glyph').transform,'rotate(45 24 24)');
  input('down',88,615);
  until(r=>r.charge>.7);
  assert.ok(Number(get('powerArc').style.strokeDashoffset)<90);
  until(r=>r.flight);
  assert.equal(get('flightClock').hidden,false);
  assert.equal(get('book').hidden,true);
  const start=Number(get('timeArc').style.strokeDashoffset);
  input('up',88,615);
  input('down');
  input('move',40,470);
  until(r=>r.flight.time>.2);
  assert.equal(get('value').textContent,'转把');
  assert.equal(get('glyph').transform,'rotate(-90 24 24)');
  assert.equal(get('caption').textContent,'0.75 秒');
  assert.equal(get('seconds').textContent,(race.flight.duration-race.flight.time).toFixed(2));
  assert.ok(Number(get('timeArc').style.strokeDashoffset)>start);
  input('up',40,470);
  until(r=>!r.flight);
  assert.equal(get('steering').hidden,false);
  assert.equal(get('flightClock').hidden,true);
  assert.equal(get('book').hidden,false);
  assert.equal(race.points,250);
});
test('顶部问号暂停并展示操作引导，演示结束恢复骑行，暂停隐藏整组控制',()=>{
  const {get,race,until}=play();
  until(r=>r.s-r.start>=5);
  const time=race.t;
  get('book').emit('click');
  assert.equal(get('guide').hidden,false);
  get('showMoves').emit('click');
  assert.equal(get('trickPad').hidden,true);
  assert.equal(get('steering').hidden,true);
  assert.equal(get('gallery').hidden,false);
  get('useMove').emit('click');
  assert.equal(race.t,time);
  assert.equal(get('trickPad').hidden,false);
  assert.equal(get('steering').hidden,false);
  get('pause').emit('click');
  assert.equal(get('trickPad').hidden,true);
});
test('车库循环选车，操作引导展示当前载具的专属动作',()=>{
  const {get}=play();
  get('pause').emit('click');
  get('home').emit('click');
  get('prevRide').emit('click');
  assert.equal(get('rideName').textContent,'喷射马桶');
  assert.match(get('route').textContent,/960 m/);
  get('book').emit('click');
  assert.equal(get('guide').hidden,false);
  get('showMoves').emit('click');
  get('choices').children[8].emit('click');
  assert.match(get('moveName').textContent,/冲水回旋/);
  get('useMove').emit('click');
  get('nextRide').emit('click');
  assert.equal(get('rideName').textContent,'山地自行车');
});
for(const touch of [true,false]) {
  const name=touch?'触摸':'指针';
  test(name+'收招后左摇杆空中修正，按住斜下落地即刹车，不用重新按下',()=>{
    const {input,swipe,race,get,until}=play(touch);
    until(r=>r.flight);
    swipe(0,-95);
    until(r=>r.flight.time>.95);
    const x=race.x;
    input('down',88,670);
    input('move',128,708);
    until(r=>r.flight.time>1.31);
    assert.ok(race.x>x+.065);
    assert.ok(!race.braking && !race.throttle);
    assert.equal(race.flight.moves.length,1);
    assert.equal(get('steering').hidden,false);
    assert.equal(get('flightClock').hidden,false);
    const knob=get('steering').firstElementChild.style.transform;
    until(r=>!r.flight);
    assert.ok(race.braking && race.brakePower>.45);
    assert.equal(race.points,300);
    assert.equal(get('steering').firstElementChild.style.transform,knob);
    input('move',47,641);
    assert.ok(race.throttle>.4 && !race.braking);
    until(r=>r.vx< -1);
    input('up',47,641);
    assert.equal(race.throttle,0);
  });
  test(name+'左手从坡前按到落地，右手独立出招、取消和连招，不抢摇杆',()=>{
    const {input,race,until,get}=play(touch);
    input('down',88,614);
    until(r=>r.flight);
    assert.equal(race.throttle,0);
    input('move',103,615);
    for(const [x,y,kind] of [[262,384,'up'],[328,454,'cancel'],[210,396,'up']]){
      input('down',262,450,9);
      input('move',x,y,9);
      input(kind,x,y,9);
    }
    assert.equal(race.flight.moves.length,2);
    assert.match(get('steering').className,/engaged/);
    until(r=>!r.flight);
    assert.equal(race.points,550);
    assert.ok(race.throttle>.85 && race.holding);
    input('move',88,723);
    assert.ok(race.braking);
    input('cancel',88,723);
    assert.equal(race.braking,false);
  });
  test(name+'收招后从空白处持续横拖，提前修正方向，触地继续转向',()=>{
    const {input,swipe,race,until}=play(touch);
    until(r=>r.flight);
    swipe(-57,-57);
    until(r=>r.flight.time>.61);
    input('down');
    input('move',269,470);
    until(r=>r.flight.time>1.22);
    assert.ok(race.vx>.4);
    until(r=>!r.flight);
    const landed=race.x;
    until(r=>r.s-r.start>53);
    assert.ok(race.x>landed+.23);
    assert.equal(race.points,150);
    input('move',190,552);
    assert.ok(race.braking);
  });
  test(name+'即将落地时按住空白处，跨过触地点后继续拖动有效',()=>{
    const {input,race,until}=play(touch);
    until(r=>r.flight && r.flight.duration-r.flight.time<.04);
    input('down',263,421);
    until(r=>!r.flight);
    input('move',263,499);
    assert.equal(race.brakePower,1);
    input('up',263,499);
    assert.equal(race.brakePower,0);
  });
  test(name+'摔车清空预输入，起身后不残留触点',()=>{
    const {input,swipe,until,race,get}=play(touch);
    until(r=>r.flight && r.flight.time>.98);
    swipe(0,-88);
    input('down',88,611);
    until(r=>r.fall);
    assert.equal(get('steering').hidden,true);
    until(r=>!r.fall);
    input('move',88,722);
    assert.ok(!race.braking && !race.throttle);
    assert.equal(get('steering').hidden,false);
  });
}
test('键盘收招后按住方向键可以微调落点，触地后沿用按键状态',()=>{
  const {key,until,race}=play();
  until(r=>r.flight);
  key('keydown','1');
  until(r=>r.flight.time>.95);
  key('keydown','ArrowRight');
  key('keydown','KeyS');
  assert.equal(race.flight.moves.length,1);
  assert.equal(race.braking,false);
  until(r=>!r.flight);
  assert.ok(race.braking && race.vx>.3);
  key('keyup','KeyS');
  key('keyup','ArrowRight');
  assert.equal(race.braking,false);
});
for(const touch of [true,false]) {
  const name=touch?'触摸':'指针';
  test(name+'收招后快速滑动仍能连招，提前松开摇杆不带入刹车',()=>{
    const {race,until,input,swipe}=play(touch);
    until(r=>r.flight);
    swipe(-56,-56);
    until(r=>r.flight.time>.61);
    swipe(56,56);
    assert.equal(race.flight.moves.length,2);
    input('down',88,723);
    until(r=>r.flight.time>1.26);
    input('up',88,723);
    until(r=>!r.flight);
    assert.equal(race.points,400);
    assert.ok(!race.braking && !race.throttle);
  });
  test(name+'暂停后同时放弃空中方向和待出招手势',()=>{
    const {race,until,input,get}=play(touch);
    until(r=>r.flight);
    input('down',88,614);
    input('down',249,420,6);
    input('move',249,330,6);
    get('pause').emit('click');
    get('go').emit('click');
    input('up',249,330,6);
    input('move',88,724);
    assert.equal(race.flight.moves.length,0);
    until(r=>!r.flight);
    assert.ok(!race.braking && !race.throttle);
    assert.doesNotMatch(get('steering').className,/engaged/);
  });
}
test('选关、结算星级、进入停车场、切回车库仍显示公路记录',()=>{
  const {get,until,race}=play(true,3);
  assert.match(get('route').textContent,/晴空公路/);
  assert.match(get('rigState').textContent,/柏油/);
  until(r=>r.finished);
  assert.equal(race.crashes,0);
  assert.match(get('medal').textContent,/★★☆/);
  assert.equal(get('action').textContent,'下一关');
  get('go').emit('click');
  assert.match(get('route').textContent,/停车场/);
  get('switch').emit('click');
  assert.equal(get('stars0').textContent,'★★☆');
  assert.equal(get('course4')['aria-pressed'],'true');
  get('closeAtlas').emit('click');
  assert.ok(get('atlas').hidden);
});
test('独立山路显示泥潭进度，暂停重开清零，操作引导不重置选关',()=>{
  const {get,until}=play(true,5);
  until(r=>r.mudDistance>2);
  assert.match(get('rigState').textContent,/泥潭减速.*85 m/);
  get('pause').emit('click');
  get('reset').emit('click');
  until(r=>r.t<.08);
  assert.match(get('rigState').textContent,/沾泥 0/);
  get('pause').emit('click');
  get('home').emit('click');
  get('book').emit('click');
  assert.equal(get('guide').hidden,false);
  get('showMoves').emit('click');
  get('useMove').emit('click');
  assert.match(get('route').textContent,/泥潭山路/);
});
test('旧星数根据赛道迁移，十关成绩保存后重新读档',async()=>{
  const store=new Map([['downhill-stars-v1','12032']]);
  const {get,until,launch}=play(true,null,store);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(get('totalStars').textContent,'★ 8 / 33');
  assert.equal(get('stars2').textContent,'☆☆☆');
  assert.equal(get('stars6').textContent,'★★★');
  assert.equal(get('stars8').textContent,'★★☆');
  launch(7);
  until(r=>r.finished);
  assert.equal(store.get('downhill-stars-v3'),'12200030200');
  const next=play(false,null,store);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(next.get('totalStars').textContent,'★ 10 / 33');
});
test('十一关依次完赛，末关云巅巡回返回地图',()=>{
  const names=['晴空公路','下班停车场','樱花堤岸','海风湾','赤岩峡谷','货运码头','泥潭山路','霓虹天桥','雪峰','极光冰原','云巅巡回'];
  [3,4,7,1,8,9,5,10,6,11,0].forEach((id,i)=>{
    const {get,until,race}=play(true,id);
    assert.equal(race.routeName,names[i]);
    assert.equal(race.finish-race.start,i===10?1200:960);
    until(r=>r.finished);
    if(!get('replayBar').hidden)get('skip').emit('click');
    assert.equal(get('action').textContent,i===10?'返回地图':'下一关');
    get('go').emit('click');
    if(i<10)assert.ok(get('route').textContent.includes(names[i+1]));
    else {
      assert.equal(get('atlas').hidden,false);
      assert.match(get('mapProgress').textContent,/11 \/ 11/);
      assert.equal(get('course0')['data-state'],'won');
    }
  });
});
test('点问号后可从演示退回引导并继续原局',()=>{
  const {get,until,race}=play(true,7);
  until(r=>r.s>r.start+5);
  const station=race.s;
  get('book').emit('click');
  assert.equal(get('dismiss').textContent,'继续骑行');
  get('showMoves').emit('click');
  get('backGuide').emit('click');
  assert.equal(get('guide').hidden,false);
  get('dismiss').emit('click');
  assert.equal(race.s,station);
  until(r=>r.s>station+1);
  assert.equal(race.routeName,'樱花堤岸');
});
test('新存档仅开放公路，点击锁住的关卡保留地图，退出或暂停不会开关',()=>{
  const {get,key}=play(false,null);
  assert.equal(get('rideName').textContent,'山地自行车');
  assert.match(get('nextPrize').textContent,/2 星解锁办公椅/);
  get('switch').emit('click');
  assert.equal(get('course3')['data-state'],'open');
  for(const id of [4,7,1,8,9,5,10,6,11,0]){
    assert.equal(get('course'+id)['data-state'],'locked');
    get('course'+id).emit('click');
    assert.match(get('mapTip').textContent,/先通过/);
    assert.equal(get('atlas').hidden,false);
  }
  key('keydown','Escape');
  get('go').emit('click');
  get('pause').emit('click');
  get('home').emit('click');
  assert.equal(get('course4')['data-state'],'locked');
  assert.equal(get('totalStars').textContent,'★ 0 / 33');
});
test('完赛开下一关，解锁办公椅，重跑不刷星，低星不能覆盖高星',()=>{
  const {get,until}=play(true,3);
  until(r=>r.finished);
  assert.equal(get('course4')['data-state'],'open');
  assert.equal(get('course7')['data-state'],'locked');
  assert.match(get('reward').textContent,/已解锁 下班停车场.*新载具 办公椅/);
  assert.equal(get('totalStars').textContent,'★ 2 / 33');
  get('retry').emit('click');
  until(r=>!r.finished);
  until(r=>r.finished);
  assert.doesNotMatch(get('reward').textContent,/新载具/);
  assert.equal(get('totalStars').textContent,'★ 2 / 33');
  get('home').emit('click');
  get('nextRide').emit('click');
  assert.equal(get('action').textContent,'开始速降');
  get('go').emit('click');
  until(r=>!r.finished && r.vehicle===1);
});
test('车库各档临界星数，锁定只可预览，并可一键换回',async()=>{
  const names=['山地自行车','办公椅','购物车','飞行浴缸','喷射马桶'];
  for(const [i,need] of [0,2,5,11,18].entries()){
    if(!i)continue;
    for(const score of [need-1,need]){
      const data=Array.from({length:10},(_,i)=>Math.min(3,Math.max(0,score-i*3))).join('');
      const {get}=play(false,null,new Map([['downhill-stars-v2',data]]));
      await new Promise(resolve=>setImmediate(resolve));
      for(let j=0;j<i;j++)get('nextRide').emit('click');
      assert.equal(get('rideName').textContent,names[i]);
      if(score<need){
        assert.match(get('trait').textContent,/再得 1 星/);
        assert.equal(get('action').textContent,'换回'+names[i-1]);
        get('go').emit('click');
        assert.equal(get('rideName').textContent,names[i-1]);
        assert.equal(get('hud').hidden,true);
      } else {
        assert.equal(get('action').textContent,'开始速降');
        get('go').emit('click');
        assert.equal(get('hud').hidden,false);
      }
    }
  }
});
test('跳关旧档保留已通关和下一关，回到首个缺口，补关不重复解锁',async()=>{
  const store=new Map([['downhill-stars-v2','3100300000']]);
  const {get,launch,until}=play(true,null,store);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(get('route').textContent,/樱花堤岸/);
  assert.equal(get('course8')['data-state'],'won');
  assert.equal(get('course9')['data-state'],'open');
  assert.equal(get('course1')['data-state'],'locked');
  assert.equal(get('course5')['data-state'],'locked');
  launch(3);
  until(r=>r.finished);
  assert.equal(get('stars0').textContent,'★★★');
  assert.equal(get('totalStars').textContent,'★ 7 / 33');
  assert.equal(store.get('downhill-stars-v2'),'3100300000');
});
test('一星完赛也能前进，回放不会重复计星',()=>{
  const {get,until,swipe}=play(true,3);
  until(r=>r.flight && r.flight.time>r.flight.duration-.43);
  swipe(0,-100);
  until(r=>r.finished);
  assert.equal(get('replayBar').hidden,false);
  get('skip').emit('click');
  assert.equal(get('totalStars').textContent,'★ 1 / 33');
  assert.equal(get('course4')['data-state'],'open');
  get('replay').emit('click');
  get('skip').emit('click');
  assert.equal(get('totalStars').textContent,'★ 1 / 33');
});
test('读档晚于第一局时先合并历史，再写回，避免覆盖老玩家成绩',async()=>{
  const store=new Map([['downhill-stars-v2','0310030000']]);
  const {get,until}=play(true,3,store);
  until(r=>r.finished);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(store.get('downhill-stars-v3'),'23100300000');
  assert.equal(get('totalStars').textContent,'★ 9 / 33');
  assert.match(get('route').textContent,/晴空公路/);
});
test('旧十关满星解锁第十一关，云巅巡回有独立星级，通关后返回地图',async()=>{
  const store=new Map([['downhill-stars-v2','3333333333']]);
  const {get,until,launch}=play(false,null,store);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(get('route').textContent,/11 .*云巅巡回.*1.2 km/);
  assert.equal(get('totalStars').textContent,'★ 30 / 33');
  assert.equal(get('course0')['data-state'],'open');
  launch(0);
  until(r=>r.finished);
  if(!get('replayBar').hidden)get('skip').emit('click');
  assert.match(store.get('downhill-stars-v3'),/^3333333333[123]$/);
  get('go').emit('click');
  assert.equal(get('atlas').hidden,false);
  assert.equal(get('mapProgress').textContent,'11 / 11 关');
  const next=play(false,null,store);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(next.get('course0')['data-state'],'won');
});
test('公里版计时独立于旧短关，新纪录不被旧纪录遮挡',async()=>{
  const store=new Map([['downhill-surface-v1-road','12']]);
  const {get,until,launch}=play(false,null,store);
  await new Promise(resolve=>setImmediate(resolve));
  launch(3);
  until(r=>r.finished);
  assert.ok(Number(store.get('downhill-km-v1-road'))>35);
  assert.equal(store.get('downhill-surface-v1-road'),'12');
  assert.match(get('record').textContent,/最佳成绩/);
});

test('操作引导和滑招用矢量路径绘制方向，长滑使用双箭头',()=>{
  const {get}=play(false,null);
  const icon=el=>{
    const svg=el.children[0];
    assert.equal(svg.ns,'http://www.w3.org/2000/svg');
    assert.equal(svg.tag,'svg');
    const path=svg.children[0];
    assert.equal(path.tag,'path');
    assert.match(path.d,/^M/);
    return path;
  };
  const manual=['Steer','Drift','Jump','Swipe','Land'].map(k=>icon(get('lesson'+k)));
  get('book').emit('click');
  get('showMoves').emit('click');
  const buttons=get('choices').children;
  for(const [id,angle] of [0,180,-90,-45,90,45,-135,135,-90,90].entries()){
    const arrow=icon(buttons[id]);
    assert.equal(arrow.transform,'rotate('+angle+' 24 24)');
    assert.equal(arrow.d===manual[3].d,id<8);
    buttons[id].emit('click');
    assert.equal(icon(get('moveName')).transform,arrow.transform);
  }
  assert.equal(manual[1].transform,icon(buttons[6]).transform);
  assert.equal(manual[2].transform,icon(buttons[5]).transform);
  assert.match(get('moveRule').textContent,/向右长滑/);
});

test('总分榜每次完赛只提交一次，合并晚到的旧档，低分重玩不倒扣，回放和看榜不重复提交',async()=>{
  const sends=[],store=new Map([['downhill-stars-v3','23000000000'],
    ['downhill-total-v1','[15000,8000,0,0,0,0,0,0,0,0,0]']]);
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const {get,until,swipe,key}=play(true,3,store,{
    submitScore:async p=>{sends.push({...p});return {score:p.score};},
    getRankList:async()=>({data:[{rank:1,nickname:'不应存档',score:23000}]}),
    getMyRank:async()=>({status:'EXACT',rank:1,score:23000})
  });
  until(r=>r.flight && r.flight.time>r.flight.duration-.43);
  swipe(0,-100);
  until(r=>r.finished);
  await flush();
  assert.deepEqual(sends,[{board:1,score:23000}]);
  get('skip').emit('click');
  get('replay').emit('click');
  get('skip').emit('click');
  get('rankFinish').emit('click');
  await flush();
  assert.equal(get('rankMine').textContent,'第 1 名');
  assert.equal(get('rankTotal').textContent,'23,000');
  key('keydown','Escape');
  assert.equal(get('rankView').hidden,true);
  assert.equal(get('rankResult').hidden,false);
  assert.equal(sends.length,1);
  get('retry').emit('click');
  until(r=>!r.finished);
  until(r=>r.finished);
  await flush();
  assert.equal(sends.length,2);
  assert.equal(sends[1].score,23000);
  assert.ok(!Array.from(store.values()).join('').includes('不应存档'));
});

test('无公开榜权限时仍保留十一关积分，关卡相加，车库看分不提交',async()=>{
  const store=new Map(),flush=()=>new Promise(resolve=>setImmediate(resolve));
  let attempts=0;
  const {get,until,launch}=play(false,null,store,{
    submitScore:async()=>{attempts++;throw {errCode:1005}},
    getRankList:async()=>({data:[]}),getMyRank:async()=>({status:'NOT_PARTICIPATING'})
  });
  await flush();
  get('rankOpen').emit('click');await flush();
  assert.equal(attempts,0);
  get('rankClose').emit('click');
  launch(3);until(r=>r.finished);await flush();
  if(!get('replayBar').hidden)get('skip').emit('click');
  assert.equal(get('rankLabel').textContent,'总分');
  get('go').emit('click');
  launch(4);until(r=>r.finished);await flush();
  assert.equal(attempts,1);
  const totals=JSON.parse(store.get('downhill-total-v1'));
  assert.equal(totals.length,11);
  assert.ok(totals[0]>0 && totals[1]>0);
  const next=play(false,null,store);
  await flush();
  next.get('rankOpen').emit('click');await flush();
  assert.equal(next.get('rankTitle').textContent,'我的总分');
  assert.equal(next.get('rankTotal').textContent.replaceAll(',',''),String(totals[0]+totals[1]));
});
