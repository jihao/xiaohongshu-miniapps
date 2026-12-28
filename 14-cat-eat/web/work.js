// The kitchen and animation use one travel duration measured from the current position.
(function(root) {
  'use strict';
  // Anchor the paws to the kitchen floor. Vertical positions are fractions of scene height.
  const front = {x:512, y:.98, zoom:.625};
  const stations = [
    {x:337,y:.606,zoom:.286,face:-1},
    {x:687,y:.606,zoom:.286,face:1},
    {x:361,y:.738,zoom:.373,face:-1},
    {x:663,y:.738,zoom:.373,face:1}
  ];
  const jobs = [
    ['理鸡蛋','煎蛋','摆吐司','擦烤箱'],
    ['摆炸鸡','看油锅','装薯条','擦酱瓶'],
    ['摆蛋糕','打奶油','装甜点','擦台面'],
    ['备烤串','翻烤串','摆玉米','擦酱罐'],
    ['摆寿司','煮米饭','捏饭团','擦刀架'],
    ['摆甜筒','打奶油','理冰棒','擦冰柜'],
    ['撒芝士','看烤炉','摆番茄','擦案板'],
    ['卷肥牛','搅锅底','串鱼丸','擦碗架'],
    ['理吸管','煮珍珠','切柠檬','擦杯子'],
    ['摆龙虾','看蒸笼','捏包子','擦金盘']
  ];
  function travelMs(pos,size) {
    const distance=Math.hypot(front.x-pos.x,(front.y-pos.y)*1200);
    if (distance<20) return 0;
    return Math.round(Math.max(120,distance*1.1)*(1+.075*size));
  }
  function create(random=Math.random) {
    let from=front, to=front, last=-1, since=0, duration=0, leaveAt=760;
    function position(t) {
      const p=duration?Math.min(1,Math.max(0,(t-since)/duration)):1;
      const f=p*p*(3-2*p);
      return {x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f,
              zoom:from.zoom+(to.zoom-from.zoom)*f,progress:p};
    }
    function advance(t,s) {
      const approaching=s.walkMeal!==-1;
      const busy=s.time<s.thawAt || approaching || s.held!==-1 || s.queued!==-1 || s.time<s.clearAt || isFinite(s.drinkAt);
      if (busy && to!==front) {
        from=position(t);to=front;since=t;duration=approaching?s.arriveAt-s.time:165;
      }
      if (busy) leaveAt=t;
      if (!busy && t>=leaveAt) {
        from=position(t);
        // Skip the previous station even if eating interrupted the last visit.
        const pick=Math.floor(random()*(last<0?4:3));
        last=last>=0 && pick>=last?pick+1:pick;
        to=stations[last];since=t;
        const distance=Math.hypot(to.x-from.x,(to.y-from.y)*1200);
        duration=Math.min(720,270+distance*.85)*(1+.08*s.size);
        leaveAt=t+duration+1050+random()*970;
      }
      const pos=position(t);
      const moving=pos.progress<1;
      const step=(t-since)/(82+s.size*11);
      pos.front=to===front && !approaching;
      pos.station=last;
      pos.walking=!pos.front && moving;
      pos.working=to!==front && !moving;
      pos.facing=approaching?(from.x<=front.x?1:-1):moving && Math.abs(from.x-to.x)>90?Math.sign(to.x-from.x):to.face;
      pos.frame=pos.walking?[0,1,2,1][Math.floor(step)%4]:3;
      pos.stride=Math.sin(Math.PI*step);
      pos.elapsed=Math.max(0,t-since-duration);
      return pos;
    }
    return {advance};
  }
  const api={create,jobs,stations,travelMs};
  if (typeof module==='object') module.exports=api;
  else root.Work=api;
})(globalThis);
