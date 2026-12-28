(function (root) {
  'use strict';
  const {shops,advanceGoal}=typeof module==='object'?require('./shops'):root.Menu;
  const BANQUET=[6,4,7,5,8], WAIT=2600, ICE=1600, CYCLE=1900, SHAKE=550;
  const bonus=(s,text)=>s.events.push({type:'bonus',text});
  const cycle=s=>Math.floor(s.time/CYCLE);
  const needle=s=>(s.time%CYCLE)/CYCLE;
  const perfect=s=>needle(s)>=.36 && needle(s)<=.64;
  const frozen=s=>s.time<s.thawAt;
  function setup(shop,checks) {
    return {
      trick:shop===9?BANQUET[checks%BANQUET.length]:shop,
      snitchAt:Infinity, fed:false, lastFlavor:-1, streak:0, thawAt:0,
      strands:0, cut:0, potCycle:-1, boost:0, shake:0
    };
  }
  function inspection(s) {
    if (s.shop===9) {
      // A real inspection changes the rules. A fake turn never reaches this point.
      Object.assign(s,setup(s.shop,s.checks));
      bonus(s,['先切丝！','灰猫驾到！','准备捞虾！','换着吃！','快摇杯！'][s.checks%BANQUET.length]);
    } else s.fed=false;
  }
  function points(s,i,base) {
    if (s.trick===5) {
      const switched=s.lastFlavor!==-1 && i!==s.lastFlavor;
      s.streak=i===s.lastFlavor?s.streak+1:1;
      s.lastFlavor=i;
      if (switched) {advanceGoal(s);return base+4;}
    }
    if (!i) return base;
    if (s.trick===4 && !s.fed && !isFinite(s.snitchAt)) {
      s.snitchAt=s.time+WAIT;
      s.events.push({type:'beg'});
    }
    if (s.trick===6) s.strands++;
    if (s.boost>0) {
      if (s.trick===8) advanceGoal(s);
      s.boost--;
      return s.trick===7?10:base*2;
    }
    return base;
  }
  function chill(s) {
    if (s.trick!==5 || s.streak<3) return false;
    s.thawAt=s.time+ICE;
    s.lastFlavor=-1;s.streak=0;
    s.events.push({type:'ice'});
    return true;
  }
  function act(s,distance) {
    switch(s.trick) {
      case 4:
        if (!isFinite(s.snitchAt)) return;
        s.snitchAt=Infinity;s.fed=true;
        advanceGoal(s);
        bonus(s,'这次我来挡！');
        break;
      case 5:
        if (!frozen(s)) return;
        s.thawAt=Math.max(s.time,s.thawAt-550);
        if (!frozen(s)) bonus(s,'爪子能动了！');
        break;
      case 6:
        if (!s.strands) return;
        s.cut+=Math.abs(distance);
        if (s.cut<90) return;
        if (s.strands>=2) s.score+=3;
        if (s.strands>=2 || s.shop===9) advanceGoal(s);
        bonus(s,s.strands>=2?'一刀两断 +3':'咔嚓！');
        s.strands=s.cut=0;
        break;
      case 7:
        if (s.boost || s.potCycle===cycle(s)) return;
        s.potCycle=cycle(s);
        if (perfect(s)) {s.boost=1;advanceGoal(s);}
        bonus(s,s.boost?'火候刚好！':needle(s)<.36?'还是生的！':'煮成鞋底了！');
        break;
      case 8:
        if (s.phase!=='look' || s.boost) return;
        s.shake+=Math.abs(distance);
        if (s.shake>=SHAKE) {
          s.shake=0;s.boost=3;
          bonus(s,'摇匀啦！三口双倍');
        }
        break;
    }
  }
  function hud(s) {
    const food=shops[s.shop].dishes;
    switch(s.trick) {
      case 4:
        if (s.phase==='chase') {
          const left=s.turnAt-s.time;
          return {task:'灰猫掩护中 '+(Math.ceil(left/100)/10).toFixed(1)+' 秒',
            meter:left/(s.turnAt-s.since),msg:'老板在抓灰猫，放心吃！'};
        }
        if (s.fed) return {task:'灰猫放哨中 · 挡一次',msg:'这次回头抓灰猫，继续吃！'};
        return isFinite(s.snitchAt)?
        {task:'点我喂鱼 '+((s.snitchAt-s.time)/1000).toFixed(1)+' 秒',meter:(s.snitchAt-s.time)/WAIT,urgent:true,msg:s.held!==-1?'按住滑到喂鱼键，别松手！':'灰猫要告密，快喂鱼！'}:
        {task:'灰猫来了就点它'};
      case 5: return frozen(s)?
        {task:'连点敲碎冰块！',meter:(s.thawAt-s.time)/ICE,urgent:true,msg:'冻住了！快点冰块'}:
        {task:s.streak?'换'+food[1-s.lastFlavor]+' 额外 +4':'换口味额外 +4',meter:s.streak/3,urgent:s.streak===2,msg:s.streak===2?'再吃同款就冻住啦！':''};
      case 6: return {task:s.strands?'↕ 划断芝士 × '+s.strands:'上下划断芝士',urgent:!!s.strands,meter:s.cut/90,
        msg:s.strands>=2?'攒够了，划一刀加 3 分！':s.strands?'嘴上拉丝了，上下划断！':''};
      case 7: return {task:s.boost?'下口'+food[1]+' +10':s.potCycle===cycle(s)?'等下一锅…':perfect(s)?'现在点捞'+(s.shop===9?'虾':'肉')+'！':'进黄区点这里',
        gauge:!s.boost,needle:needle(s),urgent:!s.boost && perfect(s) && s.potCycle!==cycle(s)};
      case 8: return {task:s.boost?'双倍还剩 '+s.boost+' 口':s.phase==='look'?'↕ 上下滑动摇杯':'查岗时摇杯翻倍',meter:s.boost?s.boost/3:s.shake/SHAKE,
        urgent:s.phase==='look' && !s.boost,msg:s.phase==='look' && !s.boost?'老板看着呢，快摇杯装忙！':''};
      default:return {};
    }
  }
  const api={setup,inspection,points,chill,act,hud,frozen};
  if (typeof module==='object') module.exports=api;
  else root.Special=api;
})(globalThis);
