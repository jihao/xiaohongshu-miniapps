(function(root) {
  'use strict';
  const names=['A','B','C','D','E','F'];
  const menu=[
    ['炸鸡腿','油点','鸡骨头','#ffbf2d','#b34d09'],
    ['草莓蛋糕','奶油','马卡龙','#fffde5','#e9435b'],
    ['烤肉串','烤肉酱','竹签','#d73712','#ffcf35'],
    ['三文鱼寿司','米粒','小鱼','#fffef2','#285533'],
    ['薄荷甜筒','薄荷霜','冰块','#7effd2','#603326'],
    ['芝士披萨','番茄酱','番茄','#fc462d','#ffd637']
  ];
  // + and - refer to changes between the two photos, m to a change of seat.
  const stories=[
    [1,'+','生日歌还没唱完，蛋糕就下班了。'],
    [3,'-','传送带转了一圈，只送回来一片海苔。'],
    [4,'m','甜筒刚上桌，三位厨师就开始抢座。'],
    [0,'h','外卖备注写着去骨，谁把肉也去了？'],
    [5,'x','两颗番茄从帽里溜走，披萨也跟着跑了。'],
    [2,'either','签子只有一根，酱倒是管够。'],
    [1,'still','奶油胡子也有新旧之分。'],
    [5,'left','音乐一停，三只猫全坐错了位置。'],
    [3,'xor','米饭和小鱼分了家，谁只拿了一样？'],
    [4,'trail','冰块化了，椅子上还留着两摊水。'],
    [0,'x','店长来查帽子，骨头也学会了隐身。'],
    [1,'h','奶油被舔平了，连装饰马卡龙都被顺走。'],
    [3,'-','洗脸比赛刚结束，寿司盘就空了。'],
    [2,'mf','四位厨师抢着翻面，肉却没等到第二面。'],
    [5,'m','轮到交班，最后一块披萨没来报到。'],
    [4,'x','冰柜门没开过，帽子倒在滴水。'],
    [2,'+','客人要微辣，厨房传来一声喷嚏。'],
    [0,'mh','老板点了五份鸡腿，到货四份半。'],
    [1,'mf','橱窗里只剩草莓，蛋糕底座离家出走。'],
    [3,'h','寿司店来了条鱼，没走水路。'],
    [5,'-','加倍芝士，双倍清洁，零块披萨。'],
    [0,'m','鸡腿计数器正常，鸡腿数量不正常。'],
    [4,'mh','有人打了个冷战，甜筒跟着失踪了。'],
    [1,'x','店长说交出马卡龙，大家开始整理帽子。'],
    [2,'mf','最后一串只烤了三秒就被抢走了。'],
    [5,'mh','现烤披萨少了一角，番茄也跟着搬家。'],
    [3,'mf','试吃员请假了，今天谁替它上的班？'],
    [1,'-','收银机没开过，橱窗已经售罄。'],
    [4,'m','三秒换座挑战，奖品在途中融化了。'],
    [0,'h','后厨多了一位自封的去骨专家。'],
    [2,'duo','一只负责吃肉，一只负责回收竹签。'],
    [1,'twins','双层蛋糕，每层都少了一个月牙。'],
    [5,'swap','芝士拉得太长，两位厨师一起挪了窝。'],
    [3,'duo','米饭和鱼各走各的，盘子很孤单。'],
    [4,'both','两顶帽子开起了迷你冷饮店。'],
    [0,'duo','两只分工很明确，鸡腿连骨头都没剩。'],
    [1,'swap','生日蜡烛吹灭后，两份蛋糕一起消失。'],
    [2,'twins','同一串烤肉，两头同时开工。'],
    [3,'both','鱼缸少了两条鱼，寿司也跟着少了。'],
    [5,'duo','一个管蘸酱，一个管囤番茄。'],
    [4,'twins','最后一支甜筒被分成了两个半圆。'],
    [0,'swap','等号牌叫到时，鸡腿已经被两只分了。'],
    [2,'both','谁把厨师帽当成竹签筒了？'],
    [1,'duo','一个舔奶油，一个偷藏马卡龙。'],
    [3,'swap','两只要换到传送带旁边，寿司有意见。'],
    [5,'both','两位披萨大盗还顺走了配菜。'],
    [0,'twins','两张餐巾纸都写着同一句话，没吃饱。'],
    [4,'duo','嘴边一抹绿，帽里一阵凉。'],
    [1,'both','甜点柜最后两个马卡龙同时失踪。'],
    [2,'duo','打烊前最后一秒，庆功串也被偷吃了！']
  ];
  const cases=stories.map(([shop,kind,story],index)=>{
    const [dish,mark,hidden,frost,crumb]=menu[shop];
    const n=index<10?3:index<15?4:index<20?5:6;
    const pair=index>=30;
    const clue={
      '+':'嘴边新沾了'+mark,'-':'擦掉了嘴边的'+mark,m:'换了位置',
      h:'帽里多了'+hidden,x:'帽里的'+hidden+'不见了',
      either:'新沾烤肉酱或新藏竹签',still:'嘴边前后都有奶油',
      left:'换座后比原来更靠左',xor:'只多了一种痕迹',
      trail:'换到原先藏冰的猫的座位',
      mh:'换位且事后帽里有'+hidden,mf:'换位且事后嘴边有'+mark,
      duo:'一只新沾'+mark+'，另一只新藏'+hidden,
      twins:'两只嘴边都新沾了'+mark,both:'两只帽里都多了'+hidden,swap:'两只都换了位置'
    }[kind];
    return {index,shop,kind,story,n,pair,dish,mark:['+','-','mf','duo','twins','either','still','xor'].includes(kind)?mark:'',
      hidden:['h','x','mh','duo','both','either','xor','trail'].includes(kind)?hidden:'',colors:[frost,crumb],
      clue:(pair?'':'偷吃的猫')+clue,trace:clue,
      excuse:['我就尝了一口，剩下几口自己跟来的。','奶油先动的手！','签子可以还，肉已经走远了。','这盘寿司主动来找我玩。','再不吃就化了，我是在抢救。','我只吃了一个三角形呀。'][shop]};
  });
  function rng(seed) {
    return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  }
  function shuffle(items,random) {
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const correct=(a,b)=>a.length===b.length && a.every(x=>b.includes(x));
  const label=group=>group.map(id=>names[id]).join('和');
  const roster=n=>Array.from({length:n},(_,i)=>i);
  function pairs(ids) {
    const result=[];
    ids.forEach((a,i)=>ids.slice(i+1).forEach(b=>result.push([a,b])));
    return result;
  }
  function worlds(index) {
    const level=cases[index],ids=roster(level.n);
    return level.pair ? pairs(ids) : ids.map(id=>[id]);
  }
  // The opening cases use written testimony. Each tuple names a set of cats
  // and how many of them ate, never the solution. Only the thief lies.
  function opening(index) {
    const ids=roster(3);
    const photo=(seats='ABC',face='',hat='')=>({
      seats:Array.from(seats,name=>names.indexOf(name)),
      face:ids.map(id=>face.includes(names[id])),
      hat:ids.map(id=>hat.includes(names[id]))
    });
    const file=(before,after,...lines)=>({index,before,after,
      claims:lines.map(([text,who,count=1],speaker)=>{
        if(typeof who==='function') return {speaker,text,group:[],fact:who(before)};
        return {speaker,text,group:Array.from(who,name=>names.indexOf(name)),count};
      })
    });
    switch(index){
      case 0:return file(photo('ABC','B'),photo('ABC','ABC'),
        ['B和C中恰有一只偷吃。','BC'],['C偷吃了。','C'],['B偷吃了。','B']);
      case 1:return file(photo('ABC','AB'),photo(),
        ['C偷吃了。','C'],['A和C中恰有一只偷吃。','AC'],['A和B的话一真一假。','AB']);
      case 2:return file(photo('ACB'),photo(),
        ['现在坐中间的吃了。','B'],['现在最左边的吃了。','A'],['原来坐中间的没吃。','C',0]);
      case 3:return file(photo('ABC','','C'),photo('ABC','','ABC'),
        ['C吃了鸡腿。','C'],['C原来就藏了鸡骨头。',before=>before.hat[2]],['A在撒谎。','A']);
      case 4:return file(photo('ABC','','BC'),photo(),
        ['C在说谎。','C'],['A和C的话一真一假。','AC'],['没藏过番茄的吃了。','A']);
      case 5:return file(photo('ABC','','C'),photo('ABC','A','BC'),
        ['偷吃的没新沾酱。','A',0],['C在说谎。','C'],['A和B里有一只偷吃。','AB']);
      case 6:return file(photo('ABC','AC'),photo('ABC','ABC'),
        ['新沾奶油的吃了。','B'],['A和C中有一只吃了。','AC'],['现在最右边的没吃。','C',0]);
      case 7:return file(photo('CAB'),photo(),
        ['C往右换了两个座位。',before=>before.seats[0]===2],['换到最右边的吃了。','C'],['现在紧挨我的吃了。','B']);
      case 8:return file(photo(),photo('ABC','AB','BC'),
        ['新藏小鱼的有一只吃了。','BC'],['A和C中有一只吃了。','AC'],['两样都新增的吃了。','B']);
      case 9:return file(photo('BCA','','AB'),photo(),
        ['旧照最右边的没吃。','A',0],['A在说谎。','A'],['偷吃的原来藏有冰块。','AB']);
      default:throw RangeError('未知三猫案');
    }
  }
  function photos(index,random) {
    const {n,kind}=cases[index],seats=roster(n);
    const snap=()=>({seats:seats.slice(),face:seats.map(()=>false),hat:seats.map(()=>false)});
    const before=snap(),after=snap(),order=shuffle(seats,random);
    const [a,b,c,d,e,f]=order;
    function put(photo,field,list) {
      for(const id of list) photo[field][id]=true;
    }
    function move(group) {
      group.forEach((id,i)=>{before.seats[seats.indexOf(id)]=group[(i+1)%group.length];});
    }
    const size=n<=4?2:kind==='swap'?4:3;
    const fresh=order.slice(0,size),old=order.slice(size,size+2);
    if(kind==='duo'){
      put(before,'face',[e]); put(after,'face',[a,b,e]);
      put(before,'hat',[f]); put(after,'hat',[c,d,f]);
    } else if(kind==='mh'||kind==='mf'){
      const field=kind==='mh'?'hat':'face';
      move(order.slice(0,n===4?3:4));
      put(before,field,[b,c]);put(after,field,n===4?[a,b,d]:[a,b,c,e]);
    } else if(kind==='m'||kind==='swap'){
      move(order.slice(0,n<=4?2:4));
    } else {
      const field=['h','x','both'].includes(kind)?'hat':'face';
      const reverse=kind==='-'||kind==='x';
      if(reverse){
        put(before,field,fresh.concat(old.slice(1)));
        put(after,field,old.slice(1));
      } else {
        put(before,field,old);
        put(after,field,fresh.concat(old[0]));
      }
    }
    return {index,before,after};
  }
  function matches(s,group,onlyAfter=false) {
    const {before,after}=s,kind=cases[s.index].kind;
    const gained=(id,field)=>after[field][id] && (onlyAfter || !before[field][id]);
    const lost=(id,field)=>!after[field][id] && (onlyAfter || before[field][id]);
    const moved=id=>onlyAfter || before.seats.indexOf(id)!==after.seats.indexOf(id);
    const [a,b]=group;
    switch(kind) {
      case '+':case 'twins':return group.every(id=>gained(id,'face'));
      case 'h':case 'both':return group.every(id=>gained(id,'hat'));
      case '-':return lost(a,'face');
      case 'x':return lost(a,'hat');
      case 'm':case 'swap':return group.every(moved);
      case 'either':return gained(a,'face')||gained(a,'hat');
      case 'still':return after.face[a]&&(onlyAfter||before.face[a]);
      case 'left':return onlyAfter||after.seats.indexOf(a)<before.seats.indexOf(a);
      case 'xor':return onlyAfter||gained(a,'face')!==gained(a,'hat');
      case 'trail':return onlyAfter||(moved(a)&&before.hat[before.seats[after.seats.indexOf(a)]]);
      case 'mh':return moved(a)&&after.hat[a];
      case 'mf':return moved(a)&&after.face[a];
      case 'duo':return (gained(a,'face')&&gained(b,'hat'))||(gained(b,'face')&&gained(a,'hat'));
      default:throw RangeError('未知案件');
    }
  }
  const suspects=s=>worlds(s.index).filter(group=>matches(s,group));
  const width=n=>n===4?2:3;
  function statements(s,subjects) {
    const {n,pair}=cases[s.index],ids=roster(n),list=[];
    for(const id of ids) {
      list.push({group:[id],count:0,text:names[id]+'没偷吃。'});
      list.push({group:[id],count:1,text:names[id]+'偷吃了。'});
    }
    for(const group of pairs(ids)) {
      const who=label(group);
      list.push({group,count:0,text:who+'都没吃。'});
      list.push({group,count:1,text:who+'中恰有一只偷吃。'});
    }
    const cols=width(n),seats=s.after.seats;
    const rows=[seats.slice(0,cols),seats.slice(cols)];
    if(n>=5) {
      for(let i=0;i<2;i++){
        const group=subjects.slice(i*3,i*3+3).sort((a,b)=>a-b);
        const row=rows.findIndex(ids=>correct(ids,group));
        const who=row>=0?'案发后'+(row?'下':'上')+'排':group.map(id=>names[id]).join('、');
        const claim=pair?(row>=0?'':'中')+'恰有一只偷吃。':(row>=0?'的猫':'')+'都没吃。';
        list.push({group,count:pair?1:0,text:who+claim});
      }
    }
    if(n>=4) {
      for(const j of [0,cols-1,cols,n-1]){
        const id=subjects[j],pos=seats.indexOf(id);
        const row=pos<cols?0:1,col=pos%cols;
        const side=col===0?'最左边':col===rows[row].length-1?'最右边':'中间';
        const where=(row?'下':'上')+'排'+side;
        list.push({group:[id],count:0,text:'案发后'+where+'的没吃。'});
      }
    }
    return list;
  }
  const isTrue=(claim,group)=>typeof claim.fact==='boolean'?claim.fact:group.filter(id=>claim.group.includes(id)).length===claim.count;
  const consistent=(claim,group)=>isTrue(claim,group)!==group.includes(claim.speaker);
  function solve(s,claims=s.claims) {
    return suspects(s).filter(group=>claims.every(c=>consistent(c,group)));
  }
  function generate(index,random) {
    const n=cases[index].n;
    // Keep the original seeded subjects independent of the alphabetical seats.
    const subjects=shuffle(roster(n),random);
    const s=photos(index,random);
    const choices=shuffle(suspects(s),random);
    const answer=choices[0];
    // Keep a second explanation consistent with every testimony and the
    // current scene. Only a comparison with the old photo rules it out.
    const foils=worlds(index).filter(g=>matches(s,g,true) && !matches(s,g));
    const pool=statements(s,subjects);
    for(const foil of shuffle(foils,random)) {
      const claims=[], used=new Set();
      let remaining=choices;
      for(const speaker of shuffle(roster(n),random)){
        const options=shuffle(pool,random)
          .filter(c=>!used.has(c.text) && !c.group.includes(speaker))
          .map(c=>Object.assign({speaker},c))
          .filter(c=>consistent(c,answer) && consistent(c,foil))
          .filter(c=>choices.filter(g=>consistent(c,g)).length>=(choices.length>2?2:1));
        // Prefer useful statements, with at least two independent witnesses
        // needed to decide between the photo candidates.
        const weight=c=>remaining.filter(g=>!consistent(c,g)).length*10+
          choices.filter(g=>!consistent(c,g)).length;
        if(!options.length) break;
        const chosen=options.reduce((best,c)=>weight(c)>weight(best)?c:best);
        used.add(chosen.text);
        claims[speaker]=chosen;
        remaining=remaining.filter(g=>consistent(chosen,g));
      }
      if(used.size===n && remaining.length===1) return Object.assign(s,{claims});
    }
    return null;
  }
  // Pinned variants keep the same puzzle on every device, with a mix of culprits.
  const variants=[1,14,4,1,0,0,1,2,1,1,0,0,1,12,4,0,0,2,0,1,5,0,15,0,27,1,1,0,2,7,0,0,2,0,1,2,2,1,4,0,0,0,6,6,0,0,0,28,0,0];
  function create(index) {
    if(cases[index].n===3) return opening(index);
    const offset=variants[index];
    const random=rng(123456789+Math.imul(index,2654435761)+Math.imul(offset,701303));
    for(let attempt=0;attempt<50;attempt++){
      const scene=generate(index,random);
      if(scene) return scene;
    }
    throw Error('无法生成第'+(index+1)+'关');
  }
  // Public observations only. Show separate facts even when the clue needs both.
  function observations({index,before,after}) {
    const {n,kind,mark,hidden}=cases[index];
    const fact=(label,test)=>({label,ids:roster(n).filter(test)});
    const moved=()=>fact('换位',id=>before.seats.indexOf(id)!==after.seats.indexOf(id));
    const face=()=>fact('新沾'+mark,id=>after.face[id]&&!before.face[id]);
    const hat=()=>fact('新藏'+hidden,id=>after.hat[id]&&!before.hat[id]);
    switch(kind){
      case '+':case 'twins':return [face()];
      case 'h':case 'both':return n===3?[fact('原藏'+hidden,id=>before.hat[id]),hat()]:[hat()];
      case '-':return [fact('擦掉'+mark,id=>before.face[id]&&!after.face[id])];
      case 'x':return [fact('帽里少了'+hidden,id=>before.hat[id]&&!after.hat[id])];
      case 'm':return n===3?[{label:'原座次',ids:before.seats}]:[moved()];
      case 'swap':return [moved()];
      case 'either':case 'xor':return [face(),hat()];
      case 'still':return [fact('原有奶油',id=>before.face[id]),fact('现有奶油',id=>after.face[id])];
      case 'left':return [{label:'原座次',ids:before.seats}];
      case 'trail':return [{label:'原座次',ids:before.seats},fact('原藏冰块',id=>before.hat[id])];
      case 'mh':return [moved(),fact('帽里有'+hidden,id=>after.hat[id])];
      case 'mf':return [moved(),fact('嘴边有'+mark,id=>after.face[id])];
      case 'duo':return [face(),hat()];
      default:throw RangeError('未知案件');
    }
  }
  function rate(s,picks,mistakes) {
    if(!correct(solve(s)[0],picks)) return 0;
    return mistakes===0 ? 3 : 2;
  }
  function explain(s) {
    const [truth]=solve(s);
    const report=suspects(s).map(group=>{
      const bad=s.claims.find(c=>!consistent(c,group));
      if(!bad) return '✓ '+label(group)+'符合全部线索。';
      const why=group.includes(bad.speaker)?'偷吃却说了真话':'清白却说了假话';
      return '若是'+label(group)+'，'+names[bad.speaker]+'就会'+why+'。';
    });
    return {truth,report,lie:truth.map(id=>names[id]+'说“'+s.claims[id].text+'”').join('，')};
  }
  const api={names,cases,width,create,worlds,correct,solve,rate,observations,suspects,matches,consistent,isTrue,explain,label};
  if(typeof module==='object') module.exports=api;
  else root.Cases=api;
})(typeof window==='object'?window:this);
