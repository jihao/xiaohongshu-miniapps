'use strict';
function Club(images,records,social,actions) {
  const $=id=>document.getElementById(id), sheets=images.slice(-3);
  const panels=['garage','race','boards','unlock'];
  const stars=records.stars;
  const available=i=>stars()>=Drive.cars[i].need;
  const carCount=Drive.cars.length;
  const dayPainter=Painter($('dailyCake'),...images);
  let index=0, angle=1, gold=false, drag, reward, trial, query=0;
  function close() {
    query++;
    drag=null;
    panels.forEach(id=>{$(id).hidden=true;});
  }
  function show(id) {
    close();
    $(id).hidden=false;
  }
  panels.forEach(id=>{
    const exit=$(id).querySelector('.exit');
    if(exit) exit.onclick=close;
  });
  function model(canvas,car,view,paint) {
    const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
    ctx.clearRect(0,0,w,h);
    vehicleSprite(ctx,sheets,car,view,w/2,h/2,w*.94,h*.96,paint);
  }
  const mini=[];
  Drive.garageOrder.forEach(i=>{
    const car=Drive.cars[i];
    const button=document.createElement('button');
    button.setAttribute('aria-label',car.name);
    const icon=document.createElement('canvas');
    icon.width=124;icon.height=110;
    model(icon,i,1,false);
    button.appendChild(icon);
    button.onclick=()=>browse(i);
    $('carStrip').appendChild(button);
    mini[i]=button;
  });
  function renderCar() {
    const car=Drive.cars[index], open=available(index);
    $('owned').textContent='★ '+stars();
    model($('model'),index,angle,gold);
    mini.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===index));
      button.classList.toggle('locked',!available(i));
    });
    $('carName').textContent=car.name;
    $('topSpeed').textContent=car.top+' km/h';
    $('perk').textContent=car.tip;
    $('gold').hidden=stars()<100 || !car.need;
    $('gold').textContent=gold?'换回原色':'黄金涂装';
    $('equip').disabled=!open;
    $('equip').textContent=!open?'再得 '+(car.need-stars())+' 星解锁':
      (index===records.garage.car && gold===records.garage.gold?'继续使用':'换这辆车');
  }
  function browse(i) {
    index=(i+carCount)%carCount;
    angle=1;
    gold=index===records.garage.car && records.garage.gold;
    renderCar();
  }
  $('gold').onclick=()=>{gold=!gold;renderCar();};
  $('garageBtn').onclick=()=>openGarage(records.garage.car);
  function openGarage(car) {show('garage');browse(car);}
  $('model').onpointerdown=e=>{
    drag={x:e.clientX,id:e.pointerId,angle};
    if(e.currentTarget.setPointerCapture)e.currentTarget.setPointerCapture(e.pointerId);
  };
  $('model').onpointermove=e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const delta=Math.round((e.clientX-drag.x)*12/e.currentTarget.clientWidth);
    angle=((drag.angle+delta)%8+8)%8;
    model($('model'),index,angle,gold);
  };
  $('model').onpointerup=$('model').onpointercancel=$('model').onlostpointercapture=()=>{drag=null;};
  $('equip').onclick=()=>{
    if(index===records.garage.car && gold===records.garage.gold) {close();return;}
    if(!records.choose(index,gold))return;
    close();
    actions.onChoose();
  };
  function earned(s,before) {
    reward=null;
    const total=stars();
    if(s.daily) return;
    $('prize').style.background='';
    const unlocked=Drive.cars.findIndex(car=>car.need>before && car.need<=total);
    const goal=Drive.cars.find(car=>car.need>total);
    if(unlocked>0) reward={car:unlocked,gold:false};
    if(before<100 && total===100) reward={car:Drive.cars[records.garage.car].need?records.garage.car:5,gold:true};
    $('prize').textContent=reward?'★ 新奖励 · 去车库 ›':goal?'★ '+total+' / '+goal.need+'  解锁'+goal.name+' ›':
      total===100?'♛ 黄金甜点师 · 车库 ›':'★ '+total+' / 100  解锁黄金涂装 ›';
    const percent=Math.round(total/(goal?goal.need:100)*100);
    if(!reward) $('prize').style.background='linear-gradient(90deg,#21776d '+percent+'%,#173c42 '+percent+'%)';
    const target=reward?reward.car:goal?Drive.cars.indexOf(goal):5;
    $('prize').onclick=()=>openGarage(target);
  }
  function reveal() {
    if(!reward) return;
    trial=reward;
    reward=null;
    const car=Drive.cars[trial.car];
    $('winTitle').textContent=trial.gold?'百星典藏！':'新车入库！';
    $('won').textContent=trial.gold?'黄金甜点师':car.name;
    $('wonTip').textContent=trial.gold?'五款奖励车已解锁黄金涂装':car.tip;
    model($('gift'),trial.car,1,trial.gold);
    show('unlock');
    actions.cheer();
  }
  $('dismiss').onclick=close;
  $('tryCar').onclick=()=>{
    records.choose(trial.car,trial.gold);
    close();
    actions.trial();
  };
  function daily() {
    show('race');
    const d=Drive.today(), l=Drive.levels[d.level], record=records.garage.daily;
    const car=Drive.cars[d.car];
    $('course').textContent=l.name+(l.fork?' · '+l.paths[d.path].name:'');
    $('spec').textContent=car.name+'  ·  '+Drive.cakes[l.cake].name;
    const played=record && record.day===d.day;
    $('dailyBest').textContent=played?'今日最佳 '+record.score+' 分 · '+record.time.toFixed(1)+' 秒':'免费试驾 · 每天 0 点更新';
    $('goRace').textContent=played?'再挑战一次':'开始挑战';
    model($('dailyCar'),d.car,1,false);
    dayPainter.thumbnail(d.level);
    $('goRace').onclick=()=>{
      if(Drive.today().day!==d.day) {daily();return;}
      close();
      actions.race(d);
    };
  }
  $('dailyBtn').onclick=daily;
  const count=Drive.levels.length;
  $('rule').textContent='不限车型，每关取最高分 · 满分 '+count*100+' 分';
  function list(entries) {
    const leaders=$('leaders');
    leaders.textContent='';
    leaders.hidden=!entries.length;
    entries.forEach(row=>{
      const line=document.createElement('div');
      const rank=document.createElement('b');
      const name=document.createElement('span');
      const points=document.createElement('strong');
      rank.textContent=row.rank;
      if(row.rank<=3) rank.className='place'+row.rank;
      name.textContent=String(row.nickname||'匿名派送员').slice(0,24);
      points.textContent=row.score+' 分';
      line.append(rank,name,points);
      leaders.appendChild(line);
    });
    leaders.scrollTop=0;
  }
  const submit=$('submit'), message=$('boardMessage');
  function controls(info,mine) {
    if(!mine) {
      submit.hidden=submit.parentElement.hidden=!social.online();
      submit.disabled=false;
      submit.textContent='重新加载';
      submit.onclick=()=>board();
      return;
    }
    const ranked=mine.status==='EXACT' || mine.status==='OVER_LIMIT';
    submit.hidden=submit.parentElement.hidden=!social.online() || !info.completed ||
      (ranked && social.state(info)==='已上榜');
    submit.onclick=()=>board(info.score===social.board().score);
    submit.disabled=social.submitted(info);
    submit.textContent=social.state(info)||(ranked?'更新总分':'公开上榜');
  }
  async function board(publish=false) {
    show('boards');
    const serial=query, info=social.board();
    $('totalScore').textContent=info.score;
    $('completed').textContent=info.completed+' / '+count;
    submit.hidden=submit.parentElement.hidden=true;
    list([]);
    if(!social.online()) {
      message.textContent='当前仅显示个人总分';
      return;
    }
    try {
      if(publish) {
        message.textContent='正在提交总分…';
        await social.submit(info);
        if(serial!==query) return;
      }
      message.textContent='正在读取榜单…';
      const {data,mine}=await social.read();
      if(serial!==query) return;
      const place=mine.status==='EXACT'?'我的排名 · 第 '+mine.rank+' 名'+
        (mine.score===info.score?'':'（上榜 '+mine.score+' 分）'):
        mine.status==='OVER_LIMIT'?'我的排名 · 500+':'';
      message.textContent=place || (social.submitted(info)?'排名更新中':
        !info.completed?'完成第 1 关就能上榜':data.length?'':'还没有人上榜');
      list(data);
      controls(info,mine);
    } catch(e) {
      if(serial!==query) return;
      message.textContent=social.error(e);
      controls(info);
    }
  }
  $('rankBtn').onclick=$('afterRank').onclick=()=>board();
  function refresh() {
    if(!$('garage').hidden) renderCar();
    if(!$('boards').hidden) board();
  }
  return {earned,reveal,close,refresh,visible:()=>panels.some(id=>!$(id).hidden)};
}
