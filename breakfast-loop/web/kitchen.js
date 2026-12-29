// The live chef and the recorded chefs consume the same commands at 60 Hz.
(function (root) {
  'use strict';
  const FPS = 60, LIMIT = 15 * FPS;
  const levels = [
    {name:'煎蛋吐司', roles:[0,1], dishes:[3], tip:'把煎蛋和吐司一起送到窗口'},
    {name:'拿铁吐司', roles:[1,2], dishes:[6], tip:'咖啡慢一点，先去取吐司'},
    {name:'双份早餐', roles:[0,2], dishes:[4,1], tip:'分两趟送，先拿铁，再煎蛋'},
    {name:'早安套餐', roles:[1,0,2], dishes:[7], tip:'蓝猫先做拿铁，再取两盘一起送'},
    {name:'早高峰', roles:[2,1,0], dishes:[4,3], tip:'先送拿铁，再煎蛋配吐司'}
  ];
  const raw = ['鸡蛋','面包','牛奶'];
  const cooked = ['煎蛋','吐司','拿铁'];
  const names = ['鸡蛋篮','面包篮','牛奶','平底锅','烤面包机','咖啡机','左盘','右盘','出餐口'];
  const durations = [94,70,132];
  // Each station has a floor approach point and an independent artwork anchor.
  const spots = [[310,566],[310,696],[310,812],[714,566],[714,696],[714,812],
                 [402,811],[620,811],[512,514]];
  const anchors = [[148,461],[140,627],[130,792],[866,459],[884,622],[898,788],
                   [408,895],[610,895],[510,333]];
  const home = [[420,645],[600,645],[515,777]];
  function makeWorld(level,active,tapes) {
    const chefs = [];
    for(let i=0;i<=active;i++) {
      chefs.push({id:i,x:[512,686,338][i],y:[769,725,725][i],
        face:0,raw:-1,food:0,walk:null,queue:null,cook:0,wait:-1,done:false,placed:-1,cursor:0});
    }
    return {level:levels[level],active,tapes,chefs,t:0,plates:[0,0],sent:0,
      result:'',message:'',until:0,events:[]};
  }
  function note(w,c,msg) {
    if(c.id===w.active) { w.message=msg; w.until=w.t+82; }
  }
  function event(w,c,type,at) { w.events.push({type,at,id:c.id,t:w.t}); }
  function walk(c,target) {
    const dest=target<0?home[c.id]:spots[target];
    const dx=dest[0]-c.x,dy=dest[1]-c.y;
    c.face=Math.abs(dx)>Math.abs(dy)*0.7?(dx>0?1:-1):(dy<0?2:0);
    const ticks=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
    c.walk={target,dx:dx/ticks,dy:dy/ticks,ticks};
  }
  function command(w,c,at) {
    if(c.done) return;
    if(c.id===w.active) w.until=0;
    if(c.walk || c.cook) {
      if(c.walk && c.walk.target===at) {c.queue=null;return;}
      c.queue=at;
      return;
    }
    c.wait=-1;
    walk(c,at);
  }
  function collect(w,c,at) {
    const n=at-6, food=w.plates[n], dish=w.level.dishes[w.sent];
    if(!food) {
      const producer=w.chefs.find(p=>p.id<2 && !p.done && w.tapes[p.id].plate===at);
      if(producer) {c.wait=at; return;}
      return note(w,c,'盘子空了，试试另一边');
    }
    if(!(dish & food)) return note(w,c,'这道留到下一趟再拿');
    w.plates[n]=0;
    c.food|=food;
    event(w,c,'take',at);
  }
  function arrive(w,c,at) {
    if(at<0) {c.face=0;return;}
    const role=w.level.roles[c.id], dish=w.level.dishes[w.sent];
    c.face=at<3?-1:at<6?1:at===8?2:0;
    if(at<3) {
      if(role!==at || (c.id===2 && !(dish & (1<<at)))) return note(w,c,'这次不用拿'+raw[at]);
      if(c.raw!==-1 || c.food & (1<<at)) return note(w,c,'已经拿好啦');
      c.raw=at;
      event(w,c,'take',at);
    } else if(at<6) {
      if(c.raw<0) return note(w,c,'先到左边拿食材');
      if(c.raw!==at-3) return note(w,c,'请用'+names[c.raw+3]);
      c.cook=durations[c.raw];
      event(w,c,'cook',at);
    } else if(at<8) {
      if(c.id===2) return collect(w,c,at);
      if(!c.food) return note(w,c,'先做好'+cooked[role]);
      if(w.plates[at-6] || (w.tapes[1-c.id] && w.tapes[1-c.id].plate===at)) {
        if(c.id!==w.active) w.result='两轮用了同一个盘子，请重录第 2 轮';
        return note(w,c,'盘子占用了，换另一边');
      }
      w.plates[at-6]=c.food;
      c.food=0;c.done=true;c.placed=at;c.queue=null;
      event(w,c,'place',at);
      walk(c,-1);
      if(c.id===w.active) w.result='saved';
    } else {
      if(c.id!==2) return note(w,c,'先放进下方的备餐盘');
      if(c.raw!==-1 || c.food!==dish) return note(w,c,'还没配齐，看看下方提示');
      c.food=0;w.sent++;
      event(w,c,'serve',at);
      if(w.sent===w.level.dishes.length) { c.done=true;w.result='won'; }
    }
  }
  function tick(w) {
    if(w.result) return;
    w.events.length=0;
    for(const c of w.chefs) {
      const tape=w.tapes[c.id];
      while(c.cursor<tape.length && tape[c.cursor][0]===w.t) command(w,c,tape[c.cursor++][1]);
      if(c.walk) {
        const m=c.walk;
        c.x+=m.dx;c.y+=m.dy;
        if(!--m.ticks) {c.walk=null;arrive(w,c,m.target);}
      } else if(c.cook) {
        if(!--c.cook) {
          c.food|=1<<c.raw;
          event(w,c,'ready',c.raw+3);
          c.raw=-1;
        }
      } else if(c.wait>=0 && w.plates[c.wait-6]) {
        const at=c.wait;c.wait=-1;collect(w,c,at);
      }
      if(!c.walk && !c.cook && c.queue!==null && !w.result) {
        const target=c.queue;c.queue=null;command(w,c,target);
      }
      if(w.result) break;
    }
    w.t++;
    if(!w.result && w.t>=LIMIT) w.result='时间到啦，再试一次';
  }
  function advice(w) {
    const i=w.active, c=w.chefs[i], role=w.level.roles[i], dish=w.level.dishes[w.sent];
    if(w.t<w.until) return [-1,w.message];
    if(c.queue!==null) return [c.queue,'接下来去'+names[c.queue]];
    if(c.cook) return [-1,['正在煎蛋','正在烤吐司','正在做拿铁'][c.raw]+'，稍等一下'];
    if(c.walk) return [c.walk.target,'正在前往'+names[c.walk.target]];
    if(c.wait>=0) return [c.wait,'等队友把早餐放到'+names[c.wait]];
    if(c.raw>=0) return [c.raw+3,['点击平底锅，煎个蛋','点击烤面包机，烤吐司','点击咖啡机，做拿铁'][c.raw]];
    if(role!==undefined && (i<2 || (dish & (1<<role))) && !(c.food & (1<<role)))
      return [role,['点击鸡蛋篮，拿一颗鸡蛋','点击面包篮，拿一片面包','点击牛奶，拿一盒牛奶'][role]];
    if(i<2) {
      const reserved=w.tapes[1-i]?w.tapes[1-i].plate:7;
      const at=reserved===6?7:6;
      return [at,'把'+cooked[role]+'放到下方'+names[at]];
    }
    if(c.food===dish) return [8,'点击窗口的白盘，出餐！'];
    const candidates=[];
    for(let j=0;j<2;j++) {
      const item=w.level.roles[j];
      if((dish & (1<<item)) && !(c.food & (1<<item))) {
        const tape=w.tapes[j], at=tape.plate;
        candidates.push({at,item,ready:!!w.plates[at-6],time:tape.finish});
      }
    }
    candidates.sort((a,b)=>Number(b.ready)-Number(a.ready)||a.time-b.time);
    const next=candidates[0];
    if(!next) return [-1,'请检查前两轮的配餐'];
    return [next.at,'点击'+names[next.at]+(next.ready?'，取走':'，等队友送来')+cooked[next.item]];
  }
  const api={FPS,LIMIT,levels,raw,cooked,names,anchors,durations,makeWorld,tick,advice};
  if(typeof module!=='undefined') module.exports=api;
  else root.Kitchen=api;
})(this);
