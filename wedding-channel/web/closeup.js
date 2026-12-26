// Points use the original 762 × 1020 portrait. The expression shares its framing.
// Hair, eyes, ear, cheek, corner of mouth, personal detail. Each pair is a
// first line and his follow-up. The last line is his third reaction at a soft spot.
const closeups=[
  ['领带',3,[399,100,407,241,550,294,326,315,420,363,411,790],
    '好不容易把头发抓起来的。','行，给你揉。反正一会儿也是你陪我去拍照。',
    '比谁先眨眼？输的请吃冰。','我眨了。走吧，想跟你多待一会儿。',
    '哎，耳朵又没犯规。','罚我靠近点听？这条我同意。',
    '找酒窝呢？你得先逗我笑。','完了，你手一伸过来我就想笑。',
    '这儿沾了奶油？','没有啊……那你刚才，是故意的？',
    '还记得怎么打吗？毕业那天你给我系反了。','松一点，许愿。我都快把心跳说出来了。',
    '我从小练着怎么跟你表白。你一碰我，全忘了。'],
  ['领带',2,[402,103,417,258,275,296,493,325,419,387,426,643],
    '以前你也爱把这一绺拨下来。','后来每次理发，我都让他留着。',
    '镜片起雾了。你靠得太近。','别退。我摘了就好。',
    '你还记得我怕这里。','分开十四个月，你倒是一点都没忘。',
    '手怎么还是这么凉？','另一边也给你暖。',
    '许愿，我们已经分手了。','……所以这次，能从约会重新开始吗？',
    '又歪了？我照着镜子打的。','嗯，故意的。想看看你还会不会管我。',
    '你知道的，我耳朵一红，就没法对你说谎了。'],
  ['腕表',4,[403,92,404,239,534,266,335,303,413,355,429,748],
    '许小姐，整理仪容也算约会时间？','那我再把头低一点。',
    '眼镜有什么好看的？','看我？……这笔账我得缓一缓再算。',
    '餐厅里有点热。','好吧。刚才开空调了。',
    '你这是在验收什么？','验出我脸热了？还请保密。',
    '想尝甜的，我让厨房再做一份。','哦。你说的是我这份。',
    '还有七分钟。怎么，嫌我看表？','那就摘了。今天几点散场，听你的。',
    '我有点后悔把桌子订在窗边了。外面看得太清楚。'],
  ['红心牌',3,[387,105,407,245,546,289,343,306,420,355,201,412],
    '猜猜这撮卷毛里藏了什么？','什么都没有。骗你多摸一下嘛。',
    '看着我的眼睛，选一张牌。','你说选我？姐姐，这个我没排练过。',
    '这里没藏硬币，真的！','烫是因为……哎呀，你明明知道。',
    '我表演一个三秒变红。','糟糕，一秒都没撑到。',
    '嘘。再近一点你就能听见秘密了。','秘密就是……我刚才一直在等你靠近。',
    '翻过来看看？背面写了你的名字。','整副都是。你怎么抽，我都选你。',
    '这回能不能不喊我弟弟？我想听你叫一次季阳。'],
  ['相机快门',2,[372,95,362,236,518,270,431,294,370,352,368,764],
    '别拨开。挡着一点，我比较敢看你。','……好，看着呢。',
    '你离得太近，对不上焦。','嗯，相机放下了。是我。',
    '耳钉凉。','嗯，旁边那块是热的。',
    '这边有光，别动。','想留张照片。你手在我脸上的这张。',
    '拍照不用这样教我笑。','没在教？……那我可以笑了。',
    '手指放这儿。轻轻按。','拍糊了。我的手在抖，跟你没关系。',
    '耳朵红到这个程度，后期也救不回来了。'],
  ['罗盘吊坠',4,[392,90,408,201,282,242,480,274,408,319,424,656],
    '扎手吧？上船前刚剪的。','喜欢？下回还剪这么短。',
    '看得出风往哪边吹吗？','我也看不出。光顾着看你了。',
    '船上风大，得靠近点说。','听清了。就是想让你再说一次。',
    '胡茬有点刺。','下次见你，我早点刮。',
    '有盐？刚才浪打上来了。','尝过才知道？……这句我得想想怎么接。',
    '这枚罗盘跟了我七年。','你捏着它，我往哪儿走都得回来。',
    '海上再大的浪我都站得稳。刚才差点扶你一下。'],
  ['项链',2,[385,105,492,247,324,305,428,314,515,360,416,670],
    '弄乱了？正好，省得造型师动手。','下场演出还来吗？给你留后台证。',
    '在找我眼睛里那个人？','她刚刚眨眼了。',
    '小心，耳环会勾住你。','我没躲。左耳这边，听你的声音特别清楚。',
    '这颗痣是真的，卸不掉。','拿指尖记拍子？你倒是挑了个好地方。',
    '试麦一般不碰这里。','私人场？那我先把麦关了。',
    '喜欢这条？借你戴一晚。','明天还我。这样就有理由再见你一次。',
    '完了。你刚才一碰，我连自己写的词都忘了。'],
  ['围裙扣',3,[399,122,409,267,543,310,341,341,423,389,257,689],
    '头发上有面粉？','没洗掉？那就麻烦你再来一次。',
    '怎么了？我脸上写着菜单？','今天只写了一个名字。你猜。',
    '灶边站久了，耳朵有点热。','嗯。火是关了有一阵了。',
    '找酒窝啊？得往旁边一点。','对，就这里。你一碰，它就出来了。',
    '偷吃被你发现了。','尝的是给你做的那碗。想知道够不够甜。',
    '扣子松了？我手上有面，帮个忙。','系得这么紧，看来今天不让我下班了。',
    '我去后厨凉快一下。……对哦，后厨更热。']
];

const nape=[
  [340,503,'怕痒！等一下，让我先把肩膀放下来。','不笑了。你靠过来，我就不闹了。'],
  [489,476,'以前等红灯，你也爱这么闹我。','现在没在开车。可以转过来看你了。'],
  [341,464,'许小姐，这儿可没有扣子。','领口再松一颗？你得自己来。'],
  [476,468,'别挠这儿呀，台词全跑了。','那你小声提醒我一下。再近一点。'],
  [480,414,'背带磨的，有点红。','好吧。另一边没背带，也红了。'],
  [479,429,'刚才那一下，比海风还轻。','你手指底下跳得快的那个，是我的脉搏。'],
  [404,468,'这里一碰，声音就变了。','听出来了？那我只用这个声音叫你。许愿。'],
  [490,493,'有点痒。小心我把汤洒了。','碗放稳了。刚刚……你要说什么来着？']
];
function closeupEcho(id,k){
  const where=['头发','眼睛','耳朵','脸','嘴角',closeups[id][0],'脖子'][k];
  return k===1?'刚才你看了我多久，我就偷偷数了多久。':'刚才你碰我'+where+'那一下，我到现在还记得。';
}

function openCloseup(id,dated,ui){
  const {panel,btn,image,icon,cast,heart,sound,award}=ui;
  const [detail,soft,points,...lines]=closeups[id];
  const parts=['头发',id===1||id===2?'眼镜':'眼睛',id===4||id===6?'耳饰':'耳尖','脸颊','嘴角',detail,'颈侧'];
  const count=parts.map(()=>0);
  const width=762,height=1020;
  const spots=parts.map((_,k)=>k===6?[k,nape[id][0],nape[id][1]]:[k,points[k*2],points[k*2+1]]);
  // Both sides of front-facing portraits respond. The two profiles show one ear.
  if(id!==4 && id!==6){
    const center=points[2];
    spots.push([2,center*2-points[4],points[5]],[3,center*2-points[6],points[7]]);
  }
  panel.innerHTML='<div class="near">'+
    '<div class="near-bar">'+btn(dated?'leaveDate':'profile:'+id,icon('back')+(dated?'回到约会':'人物册'))+
    '<strong>近在咫尺</strong>'+btn('tips','♡ 提示')+'</div>'+
    '<div class="near-field"><div class="near-art">'+
    '<img src="'+image(id)+'" alt="'+cast[id]+'"><img class="flush" alt="" src="'+image('moments/'+id+'-warm')+'">'+
    spots.map(([k,x,y],i)=>'<button class="spot" aria-label="'+parts[k]+'" data-zone="'+k+'" '+
      (i>=parts.length?'aria-hidden="true" tabindex="-1" ':'')+'style="left:'+x/width*100+'%;top:'+y/height*100+'%"><i></i></button>').join('')+
    '</div><b class="flutter" aria-hidden="true">♥</b></div>'+
    '<div class="near-note"><div class="kicker">'+cast[id]+heart(id,undefined,0)+'<small></small></div>'+
    '<p aria-live="polite">试试轻抚头发，或碰一下他的'+detail+'。有些地方，多碰几次他才肯说。</p>'+
    '<div class="near-foot"><span>发现 0 / 7</span><span>'+(dated?(ui.visited?'约会中 · 已记住这次靠近':'约会中 · 首次互动可加亲密度'):'自由互动 · 不改变故事')+'</span></div></div></div>';
  panel.hidden=false;
  const get=s=>panel.querySelector(s);
  const field=get('.near-field'),art=get('.near-art'),pop=get('.flutter'),tips=get('[data-act=tips]');
  const note=get('.near-note'),status=note.querySelector('small');
  let reset,lastSound=-1000;
  function fit(){
    // Leave space below the lowest touch point even on a short screen.
    const w=Math.min(field.clientWidth*1.33,field.clientHeight*width/(Math.max(650,points[11])+76));
    art.style.width=w+'px';
    art.style.height=w*height/width+'px';
  }
  fit();
  const markers=show=>{
    art.classList.toggle('marked',show);
    tips.setAttribute('aria-pressed',String(show));
    tips.textContent=show?'收起提示':'♡ 提示';
  };
  markers(false);
  tips.onclick=()=>markers(!art.classList.contains('marked'));
  const radii=[[211,120],[125,49],[61,66],[68,51],[89,50],[109,104],[112,65]];
  function touch(e){
    const r=art.getBoundingClientRect();
    let x=(e.clientX-r.left)*width/r.width,y=(e.clientY-r.top)*height/r.height;
    const target=e.target.closest('.spot');
    let best=1.35,part=-1;
    if(target && !e.detail){
      part=+target.dataset.zone;
      x=spots[part][1];y=spots[part][2];
    }else{
      for(const [k,a,b] of spots){
        const [rx,ry]=radii[k];
        const distance=((a-x)/rx)**2+((b-y)/ry)**2;
        if(distance<best){best=distance;part=k;}
      }
    }
    if(part===-1){
      if(target)part=+target.dataset.zone;
      else {markers(true);return;}
    }
    const n=count[part]++,shy=part===6||(part>=2&&part<=4);
    const turn=n%(part===soft?3:2);
    const line=part===6?nape[id][2+turn]:turn===2?lines[12]:lines[part*2+turn];
    const bonus=dated?award(part):0;
    if(bonus||note.querySelector('.love i'))note.querySelector('.love').outerHTML=heart(id,undefined,bonus);
    status.textContent=parts[part]+' · '+(shy?'脸红了':part===0?'被摸头':'心动');
    note.querySelector('p').textContent='「'+line+'」';
    note.querySelector('.near-foot span').textContent='发现 '+count.filter(Boolean).length+' / 7';
    if(dated)note.querySelector('.near-foot span:last-child').textContent='约会中 · 已记住这次靠近';
    for(const b of art.querySelectorAll('.spot'))b.classList.toggle('found',!!count[+b.dataset.zone]);
    const f=field.getBoundingClientRect();
    pop.style.left=(r.left-f.left+x*r.width/width)+'px';
    pop.style.top=(r.top-f.top+y*r.height/height)+'px';
    pop.classList.remove('rise');void pop.offsetWidth;pop.classList.add('rise');
    clearTimeout(reset);
    art.classList.toggle('shy',shy);
    reset=setTimeout(()=>art.classList.remove('shy'),2800);
    if(performance.now()-lastSound>380){
      sound(shy?'pulse':'step');
      lastSound=performance.now();
    }
  }
  field.onclick=touch;
  // A stroke through his hair counts once, not once per touchmove.
  let start;
  field.ontouchcancel=()=>{start=null;};
  field.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
  field.addEventListener('touchend',e=>{
    if(!start)return;
    const t=e.changedTouches[0],r=art.getBoundingClientRect();
    const hair=p=>Math.abs((p.clientX-r.left)*width/r.width-points[0])<175 &&
      Math.abs((p.clientY-r.top)*height/r.height-points[1])<86;
    if(hair(start)&&hair(t)&&Math.abs(t.clientX-start.clientX)>18){
      if(e.cancelable)e.preventDefault();
      touch(t);
    }
    start=null;
  },{passive:false});
  return {fit,stop(){clearTimeout(reset);}};
}
