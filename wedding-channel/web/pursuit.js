// In-story messages. Each column is a separate beat, in cast order.
// Opening, invitation, playful reply, his answer, meeting.
const approaches=[
  ['你小时候许愿总攥着我的手。今天还借吗？','手伸过来。不许偷听。','借多久都行？','毕业那年就该续借的。怪我。','陈放把掌心朝上摊开。我刚放上去，他就扣紧了。「糟了，小时候牵你可没这么紧张。」'],
  ['碰见一家卖冰美式的。排到我，脱口而出两杯。','另一杯送来。人也留下。','十四个月，还没改口？','改过。刚才看见你，又忘了。','杯套上还是我的小名。他用拇指抹掉一个字。我接过来一看，依稀能认出一个「宝」。'],
  ['介绍人又来问了。这回我打算自己追。方便当面通知你吗？','来吧。我听听你的条件。','贺先生，不是说没戏吗？','你先说的。我晚了两秒，那两秒我在后悔。','贺闻俯身，领口的香气擦过我鼻尖。「唯一的条件，许小姐，别再给我介绍别人。」'],
  ['有个新魔术，得借你左手无名指。别紧张，纸折的。','过来。先试试尺寸。','你拿这个骗过几个姐姐？','折了十七遍。还没敢骗第一个。','纸戒指小了半圈。季阳干脆把自己的小指勾上来。「这个尺寸呢？能戴久一点吗？」'],
  ['刚才你看我的时候，我没按快门。能再看一次吗？','你来。这次不许躲在相机后面。','白老师也有失手的时候？','嗯。你一笑，我忘了自己在干什么。','白砚真把相机留在了原地。数到第五秒，他先低了头。我看见他的耳朵一点点烧起来。'],
  ['今天有一段路我不当船长。能陪你走吗？','过来。今天我带路。','不怕跟着我走丢？','航线跑了七年，第一次盼着绕点路。','罗峥走在风口那侧。我绕到他另一边，他也跟着换。「再绕一次，咱俩就得抱上了。」'],
  ['刚试完音。想找你试一句不方便开麦的。','来，凑近点说。','怕全岛都听见？','怕你说好。那我还怎么唱下一首。','陆遥低下头。「排练室那晚，你要是没接那通电话……」我问他会怎样。他笑了。「我就不用等到今天再问了。」'],
  ['刚学会一件事。想见你，可以不用先问你饿不饿。','那就空着手来见我。','梁老板，今天不送餐了？','送。想亲自送自己一趟。','梁朔把空空的两只手给我看。我挑了左手。他低头笑了。「还好来之前把葱味洗掉了。」']
];
// The dance and the second invitation have different stakes. A jealous lead
// can be reassured, teased, or asked to stop. No timed or mandatory answers.
const envy=[
  ['我都准备好数拍子了。结果你光着脚跟他跑了。','以前分组，你闭着眼都知道来找我。今天我在原地站了好一会儿。','发小也有个坏处。连吃醋都得先笑两声。','回来接我一次吧，陈老师。','青梅竹马也计较名次？','一次。让我赢他一次就行。','陈放伸出两根手指，像小时候那样跟我约法三章。说到「不许再叫我哥」，他忽然忘了第三条。'],
  ['你转身还是先迈左脚。他接住你了。','他陪你那十分钟，我差点又替你点了两人份。','我最怕的事，是有一天我还记得的那些小习惯，他也都知道。','那你来。重新认识一下我。','前任观察得这么仔细？','抱歉。忘了我已经没有资格问你几点回来了。','周序走到我身旁，没像从前那样替我决定往哪走。「今天你选。包括要不要牵我。」'],
  ['舞好看。我手里那杯水不太好喝。','十分钟到了。我看了六次表。','我本来想说随你。许愿，我没那么大方。','贺闻，这次我等你过来。','贺老板，在算谁的账？','我的。少开口一次，就得多看你跟别人走一次。','他赶得有些急，衬衫领口翻起一角。我替他抚平，他垂下眼。「刚才他站得也有这么近吗？」'],
  ['我刚才试了三遍，没能把你舞伴变没。','有个人在你旁边待了十分钟。我连一分钟的返场都没捞着。','想耍赖让你哄我。可你要是当真拿我当小孩，我又不乐意。','给你一分钟。来找我。','魔术师也会吃醋啊？','会。现在表演一个大度。……对不起，穿帮了。','季阳没变花，把手伸给我。「一分钟太短了。我能从你松手的那秒开始算吗？」'],
  ['散场才补拍了一张。就是不太想发给你。','刚才你们从我镜头里走过。我第一次觉得取景框有点挤。','底片上他站的那个位置，我想站。','那你来，换我拍你。','把他裁掉试试？','裁过。你的眼神还在看他。','白砚站在我面前，把相机翻过来。屏幕里只剩我们俩。「这张能不发给别人吗？」'],
  ['风转向了。我还站在露台，想等这支曲子结束。','想问他带你去哪儿了。想了想，把这句删了。','我擅长等潮水。等你从他身边回来，倒有点坐不住。','别等了。来我身边。','船长也有没把握的时候？','有。一船人都能送到岸，偏偏不确定你想不想跟我走。','罗峥走过来，摊开掌心。一截打了又拆的绳结。「等你的时候，手总得做点儿什么。」'],
  ['刚才有人点安可。我把歌唱快了半拍。','刚才那十分钟，乐队问我为什么一直唱同一句。','不想替你们唱情歌。想把你从他怀里唱回来。','那你来，单独唱给我。','陆老师，跑调怪我？','嗯。你跟他站一起，我的耳返里全是酸的。','陆遥在我面前停住。我问他怎么不开口。他摘下一边耳返。「等你点我。只点歌可不行。」'],
  ['看你们跳完，我才发现筷子摆了三双。','你跟他走的时候我还在想，回来给你煮点什么。','我也想小气一回。今天只备了两副碗筷。','那你来，我们商量一下菜单。','再来个人怎么办？','给他指路。街口还有一家，手艺也挺好。','梁朔递来一颗话梅。我被酸得眯起眼。他终于笑了。「嗯。刚才就是这个滋味。」']
];
// Morning initiative, late reply after being left on read, public gesture,
// intimate callback, and the words he chooses in front of his rival.
const gestures=[
  ['晨跑多绕了一圈。跑到你这边，突然不想跑了。','打了八行字又删了。干脆下楼等你，像以前上学那样。','他们喊家属往前站。我往前站了。','我说腿麻了。陈放蹲下身。「背你？这回到了也可以不下来。」','从小她一回头我就在。今天换我先往前走。'],
  ['早上醒得太早，想重新跟你说声早安。','昨晚没等到下文。这次我先说。分开以后，我也一直想你。','有人问我们什么关系。我说，前男友，正在重新追她。','我摸了摸周序的袖口。他轻声说，「那个暗号还算数吗？」从前，扯两下就是想要一个拥抱。','我知道我迟到了。可我还想亲口问她一次。'],
  ['今早有个空档。好吧，我特地腾的。','原来等消息这么难熬。许愿，今天换我当面争取。','我妈问我还相不相亲。我当着一桌人的面，报了你的名字。','我问贺闻是不是又在看表。他把表盘翻了过去。「在看你什么时候肯往我这边靠一点。」','我今天来得早。就怕又要等下一轮。'],
  ['早安。今天想当一次被你挑中的观众。','差点连发三条。忍住了。可笑脸没忍住，见面你就知道了。','主持人让我挑个搭档。我连牌都没洗就指了你。','季阳攥着我的手，紧张得冒汗。「别松。我这辈子第一次这么怕你看穿我。」','这回我不靠运气。姐姐，我自己来争。'],
  ['今早第一张照片，是你要经过的那扇窗。','昨晚那条没回也没关系。我留了张照片，见面给你。','他们让我选一张婚礼花絮当封面。私心那张我留着了，你在看我。','白砚示意我靠近看屏幕。我故意没动。过了一秒，他自己靠了过来。','替两位拍照可以。先让我跟她拍一张。'],
  ['今天没出船。能把第一段好天气留给你吗？','没等到回音，天就亮了。我想当面问，免得你听不见。','交船单签了。他们问我怎么还不走。我说有个人我想多陪一会儿。','罗峥替我把衣角从栏杆上解下来。风把它又吹回去。他低头笑了。「好，再留一会儿。」','我不赶船。她要是愿意，我陪她走。'],
  ['早。昨天的返场没唱够，能讨个私人场吗？','昨晚写了半首等你回消息的歌。今早想唱给你听。','刚才台下问情歌写给谁。我差点把你名字唱出来。','陆遥把话筒塞到我手里。我问他要唱哪首。他低头靠近我手背。「这句不用麦。」','我今天不当伴奏。想跟她唱对唱。'],
  ['刚收夜班。回家前想跟你一起吃顿早饭。','你没回，我没敢吵。给你留的那碗，见你再下面。','伙计问靠窗那桌怎么一直空着。我说，今晚老板也想约会。','梁朔替我吹凉了第一口。我把勺子递回去。「你先。」他看着我，忽然连烫都忘了。','我给她留了位置。坐不坐，她说了算。']
];

// Replay the visible prefix only. Reading and answering have separate page
// stamps so a jump cannot move a late reply (or its hearts) into the past.
function pursuitState(path,index,answers,games,log){
  const men=approaches.map((_,id)=>({id,spark:0,envy:0,bonus:0,miss:0,quiet:false}));
  const events=[],names=STORY.names;
  let opening,photo,first,second,note,partner,chat,date,loser,previous,duel='',phase=0;
  function rank(m){return m.spark+m.envy*2-m.miss*4;}
  function leader(){
    return men.filter(m=>!m.quiet && m.spark>0).sort((a,b)=>rank(b)-rank(a)||a.id-b.id)[0];
  }
  function send(id,kind,i,stop,rival){
    const m=men[id];
    if(!m||m.quiet||(kind==='hello'&&m.last))return;
    const key=stop+id,record=log[key]||{};
    const [hello,yes,tease,answer,scene]=approaches[id],g=gestures[id],j=envy[id];
    const heated=m.envy>=3,late=m.miss>0;
    let line=hello,choices=[yes,tease],reply=answer,meet=scene,extra='';
    if(kind==='jealous'){
      line=j[stop==='night'?0:1];
      if(heated)extra=j[2];
      choices=[j[3],j[4]];reply=j[5];meet=j[6];
      // A second rival encounter calls back to the first one, without replaying it.
      if(m.last && m.last.kind==='jealous'){
        extra='上次是舞伴。今天，能不能让我先约你一次？';
        choices=['来，我给你留了位置。','你还记得那支舞？'];
        reply='记得。连什么时候该换我上场都想好了。';meet=scene;
      }
    }
    if(kind==='morning'||kind==='public'){
      const morning=kind==='morning';
      line=morning?g[late?1:0]:g[2];
      choices=morning?['我出来了。你在哪儿？','先说，昨晚有没有想我？']:['别只跟他们说。来我跟前。','这么高调，不怕我当真？'];
      reply=morning?(m.spark>=25?'要听实话？今早醒得早，跟你也有关系。':'想过。连这条早安都改了好几遍。'):
        (heated?'怕。怕我再不开口，你又选了别人。':'就怕你听完笑一笑，以为我在开玩笑。');
      meet=morning?g[3]:publicScenes[id];
    }
    const e={key,id,i,stop,kind,rival,phase,line,choices,reply,meet,extra,heated,late,
      read:record.read<=index,seenAt:record.read};
    events.push(e);m.last=e;
  }
  for(let i=0;i<=index;i++){
    const p=path[i],s=p.stop,q=path[i-1];
    if(q&&q.options){
      const a=answers[q.step],id=q.faces?q.faces[a]:q.face;
      if(q.stop==='mic')opening=id===8?3:id;
      if(q.stop==='pier')photo=id===8?7:id;
      if(q.stop==='soda'&&q.faces)first=id;
      if(q.stop==='horn'&&q.faces)second=id;
      if(q.stop==='dinner')note=id;
      if(q.stop==='dance'&&id<8){
        partner=id;
        const m=men[id===first?second:first];
        m.envy+=m.id===note?4:1;
      }
      if(q.stop==='chat'&&q.faces)chat=id;
      if(q.stop==='chat'&&q.thread&&q.thread.some(r=>r[0]==='me')){
        if(a===1)men[id].quiet=true;
        else men[id].miss=0;
      }
      if(q.stop==='pursuit'){
        date=id;
        loser=q.faces.find(v=>v<8&&v!==id);
        if(id<8&&loser!==undefined)men[loser].envy+=3;
        if(id===8)q.faces.slice(1).forEach(v=>men[v].quiet=true);
      }
      if(q.stop==='lift'&&a<2)men[q.rivals[1-a]].envy+=3;
      if(q.stop==='lift'&&a===3)q.rivals.forEach(v=>men[v].quiet=true);
      if(['soda','horn','rain'].includes(q.stop)&&!q.faces&&p.look==='hurt')men[id].quiet=true;
    }
    if(p.gain){
      const m=men[p.gain.id];
      m.spark=Math.max(0,m.spark+p.gain.value);
      if(p.gain.value>0)m.envy=Math.max(0,m.envy-1);
    }
    if(s!==previous){
      previous=s;
      if(s==='pier')send(opening,'hello',i,s);
      if(s==='letter')send(photo,'hello',i,s);
      if(s==='horn'){
        // Someone outside the recording pair can make the first move, too.
        const surprise=men[first].last?(first+1)%4:first;
        send(surprise,'hello',i,s);
      }
      if(s==='dinner'){
        const surprise=men[second].last?4+(second-3)%4:second;
        send(surprise,'hello',i,s);
      }
      if(s==='night'&&partner!==undefined)send(partner===first?second:first,'jealous',i,s,partner);
      if(s==='chat'||s==='storm'||s==='pursuit'||s==='ceremony'||s==='repair'||s==='after'){
        phase++;
        men.forEach(m=>{
          if(m.last && m.last.phase===phase-1 && m.last.choice===undefined){
            m.miss+=m.last.seenAt<i?2:1;
          }
        });
      }
      if(s==='storm'){
        const warm=leader();
        // If the person you chose is unavailable, an interested rival can try first.
        const id=men[chat]&&!men[chat].quiet?chat:warm&&warm.id;
        send(id,'morning',i,s);
      }
      if(s==='bell'&&date<8&&loser!==undefined)send(loser,'jealous',i,s,date);
      if(s==='group'){
        const m=leader();
        if(m && m.spark>=15)send(m.id,'public',i,s);
      }
    }
    if(p.near&&games.touch&&games.touch.index===i&&games.touch.id===p.face)men[p.face].spark+=5;
    if(p.mini){
      const win=games[p.mini.key];
      if(win&&win.index===i){
        men[win.id].spark+=win.choice===1?6:3;
        if(s==='dinner')men[win.id===first?second:first].envy+=2;
      }
    }
    for(const e of events){
      const r=log[e.key];
      if(!r||r.at!==i||e.phase!==phase||men[e.id].last!==e)continue;
      const m=men[e.id];
      e.choice=r.choice;e.at=i;
      if(r.choice===2){m.quiet=true;continue;}
      const points=r.choice===0?4:2;
      m.bonus+=points;
      m.spark+=points*2;
      m.envy=Math.max(0,m.envy-(r.choice===0?3:1));
      m.miss=0;
      men.forEach(v=>{
        if(v!==m && v.last && v.last.phase===phase && v.last.choice===undefined && v.spark)v.envy++;
      });
    }
    if(i===index&&p.options&&(s==='dance'||s==='lift')){
      const pair=(p.rivals||p.faces).slice(0,2).map(id=>men[id]).filter(m=>!m.quiet);
      if(pair.length===2){
        pair.sort((a,b)=>b.envy-a.envy||b.spark-a.spark);
        const [a,b]=pair;
        if(s==='dance'||a.envy||a.bonus){
          const retort=s==='lift'?comebacks[a.id]:a.last&&a.last.read&&a.last.choice===undefined?
            '消息没等到回音。'+gestures[a.id][4]:gestures[a.id][4];
          duel=names[a.id]+'「'+retort+'」'+names[b.id]+(b.envy||b.spark>=25?'没让开半步。':'也朝我看过来。');
        }
      }
    }
  }
  for(const e of events){
    const m=men[e.id];
    e.active=e.phase===phase && !m.quiet && m.last===e && e.choice===undefined;
  }
  const morning=events.find(e=>e.kind==='morning');
  let waiting,visit='';
  if(morning && path[index].stop==='rain' && !men[morning.id].quiet){
    waiting=morning.id;
    if(path[index-1].stop==='storm' && morning.choice!==0){
      visit=byTheDoor[waiting][morning.choice===1?1:0];
    }
  }
  return {events,men,duel,waiting,visit};
}
const comebacks=[
  '我今天不当她哥。你也不用管我叫哥。','我以前总是替她决定。今天我只问她。','我可以等。排在你后面，不行。',
  '我没带道具。想牵她的手，这句是真的。','有些位置，借过一次就够了。','你先走吧。她的答案，我自己等。',
  '我不太会和声。尤其是跟情敌。','我脾气好。可也没说要把她往你那边推。'
];
const publicScenes=[
  '陈放隔着人群冲我喊了声同桌。有人笑他还没毕业。他看着我说，「今天想毕业了。」',
  '周序当着老朋友的面伸手。「许愿，从认识开始，好吗？」我握住他。「你好，听说你在追我。」',
  '贺闻把手机递给我。介绍人问到哪一步了。我打下「还在考察」。他贴近我耳边。「今晚能加试吗？」',
  '季阳把花递给我，手心里还有一张小纸条。翻过来，只有一句，「这回别说弟弟真乖。」',
  '白砚请人替我们拍照。快门响前，他轻声问我能不能靠近点。照片里我们谁也没看镜头。',
  '罗峥穿过人群，步子比平时快。「说好不赶时间的。」我笑他。他说，「见你是另一回事。」',
  '陆遥绕过起哄的人，站到我面前。他没拿麦，清清楚楚叫了一声「许愿」。满场的人忽然都懂了。',
  '梁朔笑着朝我招手。「他们不信我会约人。」我走过去挽住他的胳膊。「现在呢？」他的耳朵比喝了酒还红。'
];

// The morning message has a consequence in the main scene even if the phone
// stays closed. A direct refusal suppresses the visit altogether.
const byTheDoor=[
  ['陈放已经在门外了，一手撑着伞，另一只手背在身后。我猜是两根冰棍。','陈放在对讲机里清了清嗓子。「三楼那位，这次换我给你三十秒。」'],
  ['周序站在门口，手在门框上敲了两下。是我们从前的暗号。','周序收起手机，当面问我，「今天能不能让我先说想见你？」'],
  ['贺闻已经把门替我推开了。「刚好路过。」方桃小声说，「第三趟了。」','贺闻把伞往我这边倾。「想没想你这件事，当面说，比较有说服力。」'],
  ['一只纸蝴蝶落在毛巾上。顺着透明的线看过去，季阳正冲我招手。','季阳朝我张开空空的手。「这回没藏花。单纯想让你牵一下。」'],
  ['白砚放下相机，从镜头后走出来。「今天，我想站在你这边。」','白砚举起两只空手。「相机放下了。你刚才那句话，当面再说一次？」'],
  ['罗峥倚着门框，肩头还在滴水。「来接你。不知道你肯不肯跟我走。」','罗峥把伞柄递给我。「今天，你选方向。我跟你走。」'],
  ['音箱里响了半句熟悉的前奏。陆遥探出头。「许愿，接你来了。」','陆遥把麦一关。「刚才隔着屏幕挺敢说，怎么见面就躲？」'],
  ['梁朔把热汤分给所有人，走到我面前却空着手。「给你的那份，我想陪你喝。」','梁朔把围裙交给伙计。「你一回消息，我今天的班就提前下了。」']
];
