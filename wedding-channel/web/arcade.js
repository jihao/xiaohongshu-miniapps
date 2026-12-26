// All puzzles use the same search for a fair starting position and optional hints.
const games={soda:'真心话竞拍',horn:'婚宴换座',night:'镜面双人舞',bell:'桌下偷牵手'};
function shuffled(items){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function solve(board,state){
  const queue=[[state,[]]],seen=new Set([String(state)]);
  for(let i=0;i<queue.length;i++){
    const [pos,path]=queue[i];
    if(board.won(pos))return path;
    for(const move of board.moves){
      const next=board.step(pos,move);
      if(!seen.has(String(next))){
        seen.add(String(next));
        queue.push([next,path.concat([move])]);
      }
    }
  }
  return null;
}
// 0 me, 1 love interest, 2 bride, 3 rival, 4 and 5 guests.
function banquet(windowGuest){
  const moves=[];
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)moves.push([i,j]);
  function checks(pos){
    const [me,him,bride,rival,friend]=[0,1,2,3,4].map(n=>pos.indexOf(n));
    const same=(a,b)=>Math.floor(a/3)===Math.floor(b/3);
    return [same(me,him)&&Math.abs(me-him)===1,Math.abs(me-bride)===3,
      !same(me,rival),friend%3===windowGuest];
  }
  return {moves,checks,won:pos=>checks(pos).every(Boolean),step(pos,[i,j]){
    const next=pos.slice();
    [next[i],next[j]]=[pos[j],pos[i]];
    return next;
  }};
}
function mirror(walls){
  function advance(n,d){
    const next=n+d;
    return next<0||next>=25||Math.abs(n%5-next%5)>1||walls.includes(next)?n:next;
  }
  return {walls,moves:[-1,-5,5,1],won:([a,b])=>a===12&&b===12,
    step:([a,b],d)=>[advance(a,d),advance(b,-d)]};
}
function deal(board,positions,min,max){
  for(const start of shuffled(positions)){
    const path=solve(board,start);
    if(path && path.length>=min && path.length<=max)return {start,limit:path.length+2};
  }
  throw Error('没有可解的开局');
}
const floors=[
  [[3,5,8,11,18,19,21],[24,13],[6,10],[14,1],[9,15]],
  [[1,6,9,13,15,18,22],[17,11],[16,21],[4,2],[2,10]],
  [[2,5,9,11,16,18,23],[3,10],[3,20],[13,7],[24,8]],
  [[1,4,6,9,10,17,20,23],[24,21],[24,11],[2,8],[18,11]]
];
const layouts=[[254103,103254,304512,452031,13524,514203],[42315,350421,153240,543210,31452,120453]];
function puzzle(dance,story){
  if(dance){
    const [walls,...starts]=shuffled(floors)[0],board=mirror(walls);
    const dealInfo=deal(board,starts,5,9);
    if(!story)return {board,...dealInfo};
    // Begin on the last phrase of the song, with both dancers off the heart.
    let start=dealInfo.start;
    const path=solve(board,start);
    for(const d of path.slice(0,-5))start=board.step(start,d);
    if(start.includes(12)||start[0]===start[1])start=board.step(start,path[path.length-5]);
    return {board,start,limit:solve(board,start).length+2};
  }
  const side=shuffled([0,1])[0],board=banquet(side*2);
  const starts=layouts[side].map(n=>Array.from(('000000'+n).slice(-6),Number));
  return {board,side,...deal(board,starts,3,3)};
}

// A win unlocks two possible follow-ups. Keep only the selected answer on this timeline.
function arcade(panel,sheet,btn,image,cast,sound){
  const prompts=[
    ['你哪次是真的让着我？','小学选座。我跑了倒数第二，你跑了倒数第一。刚好同桌。'],
    ['分手后还去过那家店吗？','去过。他问我怎么只来一个人。我说你在路上。'],
    ['相亲那天，你给我打几分？','写了两次。九分是怕你骄傲，划掉是怕你当真。'],
    ['有没有我没发现的魔术？','有。你替我举灯那晚，最后十分钟其实来电了。'],
    ['你最想拍哪一张？','你看完照片喊我名字的那一秒。我得先学会把相机放下。'],
    ['你想过为谁留下吗？','刚刚查了一次明早的船。想跟你多走一段。'],
    ['哪句歌词写的是我？','整首都没写一个「你」。怕唱到那句，顺嘴喊出许愿。'],
    ['你下班最想干什么？','也坐一回靠窗的位置。你吃你的，我负责看你。']
  ];
  const whispers=[
    '他偏把脸凑过来。「先说好，这个距离，我可分不清你是不是在借位。」',
    '「以前你这样看我，我就知道该低头了。」周序笑了一下。「今天等你开口。」',
    '贺闻低下头。「看清了？」我点头。他没动。「那换我看一会儿。」',
    '「你再靠近点。我保证，这回手里什么都没藏。」',
    '「你靠这么近，我连焦都对不上了。」',
    '「风这么大，你再近点。我想听你叫我的名字。」',
    '「你离我这么近，麦克风会收进去的。」我提醒他没开麦。他笑了。「那再近点？」',
    '「手心有点热。你别笑，今天没开火。」'
  ];
  const caught=[
    '「老师，她看我的卷子。」他把牌往我手边推。','「你皱眉的时候，就知道你想看了。」',
    '「看一眼收一次餐费。周二有空吗？」','「怎么发现的？我牌都藏到袖子里了。」',
    '「我数到三。你记好了，一、二……」','「逆光看得清吗？」他把牌转了个面。',
    '「想看就说啊。」他偏把牌贴在唇边。','他把牌举到菜单上。「今天的隐藏款。」'
  ];
  const follow={
    soda:['我赢了，问你一个问题。','不问了，靠近点让我看看你。'],
    horn:['把两张席卡并在一起，拍给他看。','把他的席卡压在我的下面。「藏好了。」'],
    night:['松开手，等他邀请下一支。','音乐停了，手不松。'],
    bell:['在他掌心写个问号。','翻过手掌，和他十指相扣。']
  };
  const words={
    soda:['刚才那道真心话，换我问的时候你也会答吗？','刚才你靠近的时候，我差点把底牌全给你了。'],
    horn:['你发的那张照片，我已经拿来当锁屏了。','我的席卡还在口袋里。你那张也在。明晚等我一起入席。'],
    night:['你松手倒是挺快。我到现在还没缓过来。','最后那一拍我没松手。你也没有。'],
    bell:['你写那个问号的时候，我在你手心点了两下。是答应的意思。','他们从桌边经过，我才发现我连杯子都拿反了。']
  };
  const answers={
    horn:['他在照片上画了支箭头，指着两张卡之间的空隙。「这里，还能再挪近点。」','他把两张卡夹进西装内袋。「放我这儿。明晚谁来换都不给。」'],
    night:['他退后半步，弯腰朝我伸手。「散场以后，能不能再借我三分钟？」','「还跳吗？」他问。我摇头。「那我现在搂着你，算什么？」我把他的手轻轻带回腰间。「算我邀请的。」'],
    bell:['他在我手心点了两下。我抬头看他，他点了第三下。','他一本正经地跟人谈流程，拇指却在我指缝间慢慢蹭了一下。我也蹭回去。他把同一个时间报了三遍。']
  };
  const descriptions=['看他的底牌，赢一次真心话','调换席卡，把他留在身边','滑动舞池，让两个人在爱心相遇','按住他的手，小心有人回头'];
  let id=0,kind,award,rival,cleanup;
  const find=s=>panel.querySelector(s);
  const on=(selector,fn)=>{find(selector).onclick=fn;};
  const each=(selector,fn)=>panel.querySelectorAll(selector).forEach((b,i)=>b.onclick=()=>fn(i));
  const face=(n,warm)=>'<img alt="" src="'+image(warm?'moments/'+n+'-warm':n)+'">';
  function hub(who=id){
    id=who;
    sheet('婚礼小游戏','<p class="sub">自由练习 · 选他做搭档，剧情进度不变</p><div class="partner-grid playmates">'+
      cast.slice(0,8).map((n,i)=>btn('mate:'+i,face(i)+'<b>'+n+'</b>','candidate'+(i===id?' chosen':''))).join('')+
      '</div>'+Object.keys(games).map((k,i)=>btn('practice:'+k,'<span>'+games[k]+'<small>'+descriptions[i]+'</small></span>','pick')).join(''));
  }
  function stop(){
    if(cleanup)cleanup();
    cleanup=null;
  }
  function show(html){
    sheet(games[kind],'<div class="round">'+html+'</div>','quit');
  }
  function photo(warm){
    return '<div class="play-photo">'+face(id,warm)+'<b>'+cast[id]+'</b></div>';
  }
  function exchange(k,who,i){
    const line=k==='soda'&&!i?prompts[who][0]:follow[k][i];
    const reply=k==='soda'?(i?whispers[who]:'「'+prompts[who][1]+'」'):answers[k][i];
    return [line,reply];
  }
  function end(ok,title,reason){
    stop();
    if(ok)sound('win');
    if(!ok){
      const miss=kind==='soda'?'「轮到我问了。」他收起牌。「下次见面，还能单独约你吗？」':'他收回手，夹了块排骨给我。「他要再看，你这盘就要堆满了。」';
      show(photo(false)+'<h2>'+title+'</h2><p>'+(award?miss:reason)+'</p>'+
        (award?btn('next','笑着收场，继续故事','cta')+btn('again','再试一次'):btn('again','再试一次','cta')+btn('quit','换个玩法')));
      return;
    }
    const options=follow[kind].map((_,i)=>exchange(kind,id,i)[0]);
    show(photo(true)+'<h2>'+title+'</h2><p>'+reason+'</p>'+options.map(t=>'<button class="pick flirt">'+t+'</button>').join(''));
    each('.flirt',i=>{
      if(award){award(i);return;}
      const [line,reply]=exchange(kind,id,i);
      show(photo(true)+'<p>'+line+'</p><blockquote>'+reply+'</blockquote>'+
        btn('quit','换个玩法','cta')+btn('again','再玩一局'));
    });
  }
  function auction(){
    const hand=[1,2,3,4,5],his=shuffled(hand),pots=shuffled([1,1,2,2,3]);
    let turn=0,score=0,peek=true,last='「赢了，问什么我都答。」';
    function round(){
      const card=his[turn],pool=his.slice(turn).sort(),other=shuffled(pool.filter(n=>n!==card))[0];
      const tell=other?[other,card].sort().join(' 或 '):card;
      show(photo(score>=3)+'<div class="tally">第 '+(turn+1)+' / 5 轮 <b>已拿 '+score+' 分 · 5 分赢</b></div>'+
        '<div class="stakes">'+pots.map((n,i)=>'<b class="'+(i===turn?'now':i<turn?'spent':'')+'">'+n+' 分</b>').join('')+'</div>'+
        '<p class="last">'+last+'</p><div class="tipline">他还剩 '+pool.join(' · ')+'<br>这把他出 <strong>'+tell+'</strong>'+
        '<button class="peek" '+(peek?'':'disabled')+'>'+(peek?'偷看一次':'已偷看')+'</button></div>'+
        '<div class="bids">'+[1,2,3,4,5].map(n=>'<button '+(hand.includes(n)?'':'disabled')+'>'+n+'</button>').join('')+'</div>'+
        '<small>点数大或相同，拿下本轮分数。每张只能用一次。</small>');
      on('.peek',()=>{
        sound('peek');
        peek=false;
        find('.last').textContent=caught[id];
        find('.tipline strong').textContent=card;
        find('.peek').disabled=true;
        find('.peek').textContent='看清了';
      });
      each('.bids button',i=>{
        const n=i+1,win=n>=card;
        hand.splice(hand.indexOf(n),1);
        if(win)score+=pots[turn];
        last='你出 '+n+'，他出 '+card+'。'+(win?'拿下 '+pots[turn]+' 分！':'他赢了这一轮。');
        turn++;
        if(award && turn===4){
          if(hand[0]>=his[4])score+=pots[4];
          last+='尾牌自动亮出，你是 '+hand[0]+'，他是 '+his[4]+'。';
          turn++;
        }
        const decided=score>=5 || score+pots.slice(turn).reduce((s,v)=>s+v,0)<5;
        if(turn<5 && !(award&&decided)){sound('card');round();}
        else end(score>=5,'拿到 '+score+' 分 · '+(score>=5?'轮到你问':'他赢了'),last+(score>=5?'他放下了汽水。':'把大牌留给 3 分轮，偷看时再决定要不要跟。'));
      });
    }
    round();
  }
  function tabletop(dance){
    const {board,start,limit,side}=puzzle(dance,!!award);
    const guests=shuffled([0,1,2,3,4,5,6,7].filter(n=>n!==id && n!==rival));
    const seats=[-1,id,8,rival,...guests.slice(0,2)];
    const names=seats.map(n=>n<0?'我':cast[n]);
    const wishes=['我和'+names[1]+'并肩坐','方桃在我正对面',names[3]+'和我坐不同排',names[4]+'坐最'+(side?'右':'左')+'边'];
    const history=[start];
    // Keep the movement legible, including when one dancer hits a wall.
    function slide(piece,x,y){
      if(piece && piece.animate && (x||y))piece.animate([
        {transform:'translate('+x+'px,'+y+'px)'},{transform:'translate(0,0)'}
      ],{duration:200,easing:'ease-out'});
    }
    let picked=-1,hint=null;
    function render(old){
      const pos=history[history.length-1],left=limit+1-history.length;
      const help=hint===null?'':!hint.length||hint.length>left?'这条路来不及了，撤回一步试试。':
        dance?'下一步往'+['左','上','下','右'][board.moves.indexOf(hint[0])]:'可以交换 '+hint[0].map(i=>names[pos[i]]).join(' 和 ');
      let html='<div class="tally">'+(dance?cast[id]+' · 最后一支舞':'婚宴席卡 · '+cast[id])+'<b>剩 '+left+' 步</b></div>';
      if(dance){
        html+='<div class="guidance">滑动控制我，他反向走。撞到花丛就停。<br>借花丛错开脚步，两人同时停在 ♥ 上。</div><div class="floor">';
        for(let i=0;i<25;i++){
          const both=pos[0]===i&&pos[1]===i;
          html+='<div class="'+(board.walls.includes(i)?'hedge':i===12?'center':'')+'">'+
            (board.walls.includes(i)?'✿':i===12?'♥':'')+(pos[1]===i?face(id):'')+(pos[0]===i?'<b class="'+(both?'over':'')+'">我</b>':'')+'</div>';
        }
        html+='</div><div class="arrows">'+['←','↑','↓','→'].map((d,i)=>'<button class="'+(hint&&hint[0]===board.moves[i]?'lit':'')+'">'+d+'</button>').join('')+'</div>';
      }else{
        const checks=board.checks(pos);
        html+='<div class="guidance">点两张席卡交换，满足下面四个心愿。</div><div class="seats">'+pos.map((n,i)=>
          (i===3?'<div>✦　　婚　宴　长　桌　　✦</div>':'')+'<button class="'+(i===picked?'lit':hint&&hint[0]&&hint[0].includes(i)?'suggest':'')+'">'+
          (n?face(seats[n]):'<b>愿</b>')+names[n]+'</button>').join('')+'</div><div class="wishes">'+wishes.map((s,i)=>'<span class="'+(checks[i]?'done':'')+'">'+(checks[i]?'✓ ':'○ ')+s+'</span>').join('')+'</div>';
      }
      show(html+'<div class="advice">'+(help||(!left?'步数用完，试试撤回。':' '))+'</div><div class="tools"><button>撤回</button><button>'+(award&&dance?'带我跳':'提示')+'</button><button>重置</button></div>');
      function move(action){
        if(!left)return;
        const next=board.step(pos,action);
        if(String(next)===String(pos)){find('.advice').textContent='被挡住啦，换个方向试试。';return;}
        hint=hint&&award&&dance?solve(board,next)||[]:null;
        picked=-1;
        history.push(next);
        if(board.won(next)){
          end(true,(history.length-1)+' 步 · '+(dance?'刚好抱住你':'邻座是你'),dance?'他低头数到三，却迟迟没有退回去。':cast[rival]+'探头看席位表。我赶紧拿手盖住了两个名字。');
        }else {
          sound(dance?(history.length%2?'step':'turn'):'card');
          render(pos);
        }
      }
      if(old){
        const tiles=panel.querySelectorAll(dance?'.floor div':'.seats button');
        const rects=Array.from(tiles,t=>t.getBoundingClientRect());
        function travel(piece,a,b){
          const from=rects[a],to=rects[b];
          slide(piece,from.left-to.left,from.top-to.top);
        }
        if(dance){
          travel(find('.floor b'),old[0],pos[0]);
          travel(find('.floor img'),old[1],pos[1]);
        }else pos.forEach((n,i)=>travel(tiles[i],old.indexOf(n),i));
      }
      if(dance){
        each('.arrows button',i=>move(board.moves[i]));
        const grid=find('.floor');
        grid.onpointerdown=e=>{
          const x=e.clientX,y=e.clientY;
          grid.setPointerCapture(e.pointerId);
          grid.onpointerup=up=>{
            const dx=up.clientX-x,dy=up.clientY-y;
            if(Math.max(Math.abs(dx),Math.abs(dy))>18)move(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):5*Math.sign(dy));
          };
        };
      }else each('.seats button',i=>{
        if(picked>=0&&picked!==i)move([picked,i]);
        else {picked=picked===i?-1:i;render();}
      });
      find('.tools button').disabled=history.length===1;
      each('.tools button',i=>{
        hint=null;picked=-1;
        if(i===0)history.pop();
        if(i===1)hint=solve(board,pos)||[];
        if(i===2)history.splice(1);
        render(pos);
      });
    }
    render();
  }
  function steal(){
    const goal=award?70:100,rounds=award?3:4;
    show(photo(false)+'<h2>「手给我。别让他看见。」</h2><p>'+cast[rival]+'会回头 '+rounds+' 次。按住牵手，松开才计分，攒满 '+goal+' 分。</p><p>在他转身的金色预警里松手，分数翻倍。被看到就丢掉这一轮，两次被抓就散场。</p>'+btn('begin','悄悄伸手','cta'));
    on('.cta',()=>{
      show(photo(false)+'<div class="watch">'+face(rival)+'<strong></strong></div><div class="tally"><span></span><b></b></div>'+
        '<div class="meter"><i></i></div><p class="feedback"></p><button class="hold">按住牵手</button><small>金色时松手得双倍 · 被抓两次结束</small>');
      const hand=find('.hold'),note=find('.feedback'),eye=find('.watch'),bar=find('.meter i');
      const label=find('.watch strong'),round=find('.tally span'),points=find('.tally b');
      let frame,down=null,score=0,turn=0,seen=0,elapsed=0,bank=0,phase=-1,previous=performance.now();
      const safe=()=>1700+Math.floor(Math.random()*850);
      let wait=safe();
      const portrait=find('.play-photo img');
      const release=()=>{down=null;portrait.src=image(id);hand.classList.remove('held');hand.textContent='按住牵手';};
      const pause=()=>{release();previous=performance.now();};
      document.addEventListener('visibilitychange',pause);
      cleanup=()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',pause);};
      function finish(){
        const ok=score>=goal;
        end(ok,ok?'心跳藏不住了':'被打断了 · '+score+' 分',ok?'他等到脚步远了，才小声问我。「还牵吗？」':'绿灯时尽早按住，等他要回头时再放手。');
      }
      function tick(){
        const now=performance.now();
        if(!document.hidden)elapsed+=Math.min(100,now-previous);
        previous=now;
        const state=elapsed<wait?0:elapsed<wait+750?1:2;
        if(state!==phase){
          phase=state;
          if(state===1)sound('warn');
          eye.className='watch phase'+state;
          label.textContent=cast[rival]+['正在聊天','要回头了，快松手！','正看着你们'][state];
          if(!state){
            round.textContent='第 '+(turn+1)+' / '+rounds+' 次 · 被抓 '+seen+' 次';
            note.textContent='现在可以牵手';
          }
          if(state===2&&down!==null){
            seen++;score-=bank;bank=0;release();
            round.textContent='第 '+(turn+1)+' / '+rounds+' 次 · 被抓 '+seen+' 次';
            note.textContent='他咳了一声。这轮不算。';
          }
        }
        const pending=down===null?0:Math.floor((elapsed-down)/100)*(phase===1?2:1);
        if(down!==null)hand.textContent='松手 +'+pending+(phase===1?' · 双倍':'');
        points.textContent=score+' / '+goal;
        bar.style.width=Math.min(100,100*(score+pending)/goal)+'%';
        hand.disabled=phase===2;
        if(elapsed>=wait+1950){
          if(++turn===rounds||seen===2){finish();return;}
          wait=safe();elapsed=bank=0;
        }
        frame=requestAnimationFrame(tick);
      }
      hand.onpointerdown=e=>{
        if(phase===2||down!==null)return;
        hand.setPointerCapture(e.pointerId);
        sound('pulse');
        down=elapsed;
        portrait.src=image('moments/'+id+'-warm');
        hand.classList.add('held');
        note.textContent='他的指尖勾住了我的。';
      };
      hand.onpointercancel=release;
      hand.onpointerup=()=>{
        if(down===null)return;
        const add=Math.floor((elapsed-down)/100)*(phase===1?2:1);
        score+=add;bank+=add;
        note.textContent=(phase===1?'好险！双倍 ':'悄悄松手 ')+'+'+add;
        release();
        if(score>=goal)finish();
      };
      tick();
    });
  }
  function open(k,who=id,reward,other){
    stop();
    kind=k;id=who;award=reward;
    rival=other!==undefined?other:(id===6?2:id===2?6:(id+4)%8);
    if(k==='soda')auction();
    else if(k==='bell')steal();
    else tabletop(k==='night');
  }
  function quit(){
    stop();
    if(award)panel.hidden=true;
    else hub();
  }
  return {hub,open,quit,exchange,replay:()=>open(kind,id,award,rival),memory:(key,i)=>words[key][i]};
}
