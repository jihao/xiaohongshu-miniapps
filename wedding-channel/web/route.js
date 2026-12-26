// Keep scene IDs stable for date illustrations and the original script.
// cue = the first phrase of the paragraph in which the image belongs.
const DATES = {
  E01:[0,'牵手回家','我妈开门'],
  E03:[1,'周二的第二顿晚饭','那我先吃'],
  E05:[2,'分一碗馄饨','街边分了一碗馄饨'],
  E07:[3,'袖口的玫瑰','公交车'],
  E09:[4,'第二十七张','我们第一次约会'],
  E11:[5,'装车票的小木盒','满身刨花'],
  E13:[6,'渡口回眸','普通入口检票'],
  E15:[7,'清晨五点半','两笼虾饺'],
  E17:[7,'初雪接站','十二月的第一场雪']
};
function dateArt(code){
  return 'moments/'+DATES[code][0]+(code==='E17'?'-snow':'-date');
}

// Photo keys are the original scene IDs. Only the ten slots go into found.
function endingCode(beat){
  const n=+beat.slice(1);
  return n===19?'E10':'E0'+(n<=17 && n%2?Math.min(8,(n+1)/2):9);
}
function conquered(found){
  return STORY.names.slice(0,8).map((_,i)=>i).filter(i=>found['E0'+(i+1)]!==undefined);
}
function migrateFinales(saved){
  const found={};
  for(const beat of Object.keys(saved.found)){
    found[endingCode(beat)]=saved.found[beat];
    if(beat==='E17')saved.snow=true;
  }
  saved.found=found;
  for(const pos of [saved,saved.previous]){
    if(!pos)continue;
    const path=route(pos.answers,pos.legacy,saved.format<8||!saved.format?true:saved.format<10?saved.format:false);
    const end=path[path.length-1];
    if(!end.end)continue;
    const first=end.finalFrom;
    // Number of prose pages in each 0.10 scene, excluding its end card.
    const oldEnd=first+Number('322234243232322273623'[+end.beat.slice(1)-1]);
    for(const key of ['index','returnTo']){
      if(pos[key]>=oldEnd)pos[key]=path.length-1;
      else if(pos[key]>=first)pos[key]=Math.min(pos[key],path.length-2);
    }
  }
}

// Rebuild pages from decisions only. The old layouts are used only for migration.
function route(answers, legacy, classic) {
  const romance=classic!==true;
  const expandedFor=name=>!classic || (classic===9 && (name==='贺闻'||name==='陆遥'));
  const S = STORY, N = S.names, pages = [], notes = {}, pause = {};
  let scene = 0, step = 0, face = 8;
  let print, stop='mic';
  let partner,chat,agreed,dateWith,otherSuitor;
  const recent={}, duo=S.duo, scores=Array(8).fill(0);
  let reply,secret,memory,lift,gain,rivals,placeName;
  function add(id,value){
    const before=scores[id];
    scores[id]=Math.min(100,Math.max(0,before+value));
    gain={id,value:scores[id]-before};
  }
  function snapshot(p){
    if(stop==='lift'||stop==='repair'){
      p.rivals=rivals;
      if(stop==='repair' && p.options)p.look='hurt';
      if(stop==='lift')p.place=placeName;
    }
    p.hearts=scores.slice();
    if(gain && gain.value)p.gain=gain;
    gain=null;
    pages.push(p);
  }
  const lastPage=()=>pages[pages.length-1];
  // Attach an optional action to an existing beat. No extra answer or save offset.
  function inviteGame(key,ids,line,other,page=lastPage()){
    page.mini={key,ids,line,other};
  }
  function say(art, text, look) {
    face = art;
    const paras = text.replace(/\*\*|> /g, '').trim().split(/\n+/);
    let group = '';
    function flush() {
      if (group) snapshot({stop, scene, face, step, text:group.replace(/^> *$/gm,'').trim(), look:look});
      group = '';
    }
    paras.forEach(function (p) {
      if (group && (group.length+p.length > 78 || group.split('\n').length >= 3)) flush();
      group += (group ? '\n' : '') + p;
    });
    flush();
  }
  function cuts(text, map) {
    const list = text.trim().split(/\n\n/);
    map.forEach(function (pair, i) {
      say(pair[1], list.slice(pair[0], map[i+1] ? map[i+1][0] : list.length).join('\n\n'));
    });
  }
  function ask(text, options, faces, details, thread, near) {
    const last=pages[pages.length-1];
    snapshot({stop, scene, face, step, text, options, faces, details, thread, look:thread?undefined:last && last.look});
    if(near)lastPage().near=true;
    if (answers.length === step) throw pause;
    const selected = answers[step++];
    if (!Number.isInteger(selected) || !options[selected]) throw Error('无效选择');
    return selected;
  }
  function respond(art, prompt, rows, look) {
    const row = rows[ask(prompt, rows.map(r=>r[0].replace(/\*\*仅限已相认\*\* /,'')))];
    if (row[2]==='♥'||row[2]==='留下') look='warm';
    if (row[2]==='结'||row[2]==='告辞'||row[2]==='再选一次') look='hurt';
    if(row[2]==='♥')add(art,15);
    if(row[2]==='结')add(art,-5);
    say(art,row[1],look);
    if(row[2]==='♥'||row[2]==='结') recent[art]=row[1];
    return row[2];
  }
  function meet(part, title) {
    say(9, part[0]);
    const names = Object.keys(part[1]);
    const who = names[ask(title,names,names.map(n=>N.indexOf(n)))];
    const id = N.indexOf(who), item = part[1][who];
    const start=pages.length;
    say(id,item[0]);
    // Hold the original expression until his scene-specific line.
    const cue=['我都不敢说我许过了','我憋不住笑','我妈打来了电话','变红了','一点点红起来','她手好凉','我就赶得及了','我想听你数'];
    if(part!==S.rain){
      for(let i=start;i<pages.length;i++){
        if(pages[i].text.indexOf(cue[id])>=0) pages[i].look='warm';
      }
    }
    const mark = respond(id,'我怎么回应？',item[1]);
    notes[who] = (notes[who] || '') + mark;
    return who;
  }
  function dance(pair,sent){
    stop='dance';
    say(10,S.danceIntro);
    say(N.indexOf(pair[0]),S.duels[pair.join(' × ')][0]);
    const pick=ask('最后一支舞，我牵谁的手？',pair.concat('和方桃跳'),pair.map(n=>N.indexOf(n)).concat(8));
    if(pick===2){say(8,S.danceSkip);return;}
    partner=pair[pick];
    const other=pair[1-pick],id=N.indexOf(partner);
    add(id,10);
    say(id,S.dances[partner][0],'warm');
    inviteGame('night',[id],'音响师把最后八拍倒了回来。他没走。「这次你领舞。」');
    recent[id]=S.dances[partner][0];
    say(N.indexOf(other),S.dances[other][1],'hurt');
    if(sent!==partner)say(N.indexOf(sent),'我这才想起来，刚才收下我那声晚安的，是站在场外的那个人。','hurt');
  }
  function messages(pair){
    stop='chat';
    say(10,S.chatIntro);
    const pick=ask('今晚点开谁的对话框？',N.slice(0,8).concat('关灯睡觉'),N.map((_,i)=>i));
    if(pick===8){say(8,S.chatSkip);return;}
    chat=N[pick];
    face=pick;
    const lines=S.messages[chat],thread=[];
    if(chat===partner)thread.push(['him',S.dances[chat][2]]);
    else if(partner && pair.includes(chat))thread.push(['him','刚才那支舞，我还以为你会选我。']);
    thread.push(['recalled',lines[0]],['him',lines[1]]);
    reply=ask('我怎么回？',[lines[2],lines[4]],null,null,thread.slice());
    add(pick,5);
    thread.push(['me',lines[2+reply*2]],['him',lines[3+reply*2]]);
    agreed=ask('明天呢？',[lines[6],S.decline],null,null,thread.slice())===0;
    let end=lines[agreed?7:8];
    if(agreed)add(pick,10);
    thread.push(['me',agreed?lines[6]:S.decline],['him',end]);
    if(agreed && expandedFor(chat)){
      const lines=duo.私聊[chat];
      stop='secret';
      thread.push(['him',lines[0]]);
      secret=ask('睡前最后一句',[lines[1],lines[3]],null,null,thread.slice());
      end=lines[2+secret*2];
      thread.push(['me',lines[1+secret*2]],['him',end]);
    }
    say(pick,end,agreed?'warm':undefined);
    lastPage().thread=thread;
    recent[pick]=end;
  }
  function pursuit(rain,pair){
    stop='pursuit';
    const score=n=>(notes[n]||'').split('♥').length-1+Number(n===partner)+(chat===n&&agreed?2:0);
    const priority=n=>score(n)*16+(n===chat?8:0)+(n===rain?4:0)+(n===partner?2:0);
    const people=N.slice(0,8).filter(n=>score(n)>=2 && !(notes[n]||'').includes('结') && !(n===chat&&!agreed))
      .sort((a,b)=>priority(b)-priority(a)||N.indexOf(a)-N.indexOf(b)).slice(0,2);
    say(10,people.length?'十点二十。彩排空出十分钟。我刚要找个地方歇脚，已经有人来找我了。':'十点二十。彩排空出十分钟。难得没人来找我，方桃替我守着对讲机。');
    if(agreed && !people.includes(chat))say(N.indexOf(chat),S.missed,'hurt');
    people.forEach((n,k)=>{
      if(k)say(N.indexOf(n),'我还没来得及答，身后又有人叫我的名字。');
      if(n===chat && expandedFor(n))say(N.indexOf(n),duo.私聊[n][5+reply],'warm');
      say(N.indexOf(n),S.dates[n][1],'warm');
    });
    const pick=ask('这十分钟给谁？',['我想自己待一会儿'].concat(people.map(n=>n+' · '+S.dates[n][0])),
      [8].concat(people.map(n=>N.indexOf(n))));
    if(!pick){say(8,S.rest);return;}
    dateWith=people[pick-1];
    otherSuitor=people.find(n=>n!==dateWith);
    const id=N.indexOf(dateWith);
    add(id,15);
    if(expandedFor(dateWith)){
      stop='date';
      const rows=duo.约会[dateWith];
      say(id,duo.入场[dateWith][0],'warm');
      if(dateWith===chat)say(id,duo.私聊[dateWith][7+secret],'warm');
      memory=0;
      for(const i of [0,5]){
        const choice=ask(rows[i],[rows[i+1],rows[i+3]],undefined,undefined,undefined,i===0);
        memory=memory*2+choice;
        say(id,rows[i+2+2*choice],'warm');
      }
    }else say(id,S.dates[dateWith][2],'warm');
    if(expandedFor(dateWith)){
      const rival=otherSuitor || pair.find(n=>n!==dateWith);
      inviteGame('bell',[id],'回到长桌，'+rival+'正跟人说话。桌布底下，'+dateWith+'悄悄朝我摊开了手。',N.indexOf(rival));
    }
    recent[id]=lastPage().text;
    notes[dateWith]=(notes[dateWith]||'')+'♥';
  }
  function encounter(){
    stop='lift';
    rivals=[N.indexOf(dateWith),N.indexOf(otherSuitor)].sort((a,b)=>a-b);
    const scene=duo.碰面[rivals.map(id=>N[id]).join(' × ')];
    const elevator=Object.values(duo.电梯), joke=scene && duo.解围[scene[0]];
    const reactions=rivals.map(id=>duo.偏心[N[id]]);
    if(scene){
      placeName=scene[0];
      say(rivals[0],'下午三点四十，'+placeName+'。'+scene[1]);
      say(rivals[1],scene[2]);
      lift=ask('他们都看向我。',reactions.map(r=>r[0]).concat(joke[0],S.leave));
    }else{
      placeName='电梯';
      const lines=duo.相遇[dateWith];
      say(N.indexOf(dateWith),lines[0]);
      say(N.indexOf(otherSuitor),lines[1]);
      lift=ask('电梯门合上了。',elevator.map(r=>r[0]));
    }
    rivals.forEach((id,k)=>{
      const selected=lift===k;
      if(selected)add(id,5);
      const text=!scene?elevator[lift][k+1]:lift===2?joke[k+1]:reactions[k][lift===3?3:selected?1:2];
      say(id,text,selected?'warm':lift<2?'hurt':undefined);
    });
  }
  function reconcile(id){
    stop='repair';
    const name=N[id],returning=name===dateWith,original=rivals[0]===2 && rivals[1]===6;
    const key=(returning?'回头':'挽回')+(!original && duo.挽回通用[name]?'通用':'');
    const lines=duo[key][name];
    if(!returning){
      const reaction=lift>=2?lift:Number(rivals[lift]!==id);
      const text=original?duo.相遇[name][2+reaction]:
        lift>=2?duo.余音[name][lift-2]:duo.偏心[name][4+reaction];
      say(id,text,'hurt');
    }
    face=id;
    if(classic===9)say(id,lines[0],'hurt');
    const tease=!returning && id===6 && partner===name && chat===name?
      '我在他手背上敲了敲。「从欠我的十九秒开始，行吗？」':lines[3];
    const choice=ask(classic===9?'我把代币攥紧了一点。':lines[0],[lines[1],tease,lines[5]]);
    if(choice!==2)add(id,5);
    say(id,lines[2+choice*2],choice===2?'hurt':'warm');
    stop='after';
    return choice!==2;
  }
  function place(list, cast, prompt, night) {
    const details=list.map(r=>{
      const repeat=night===r[1] && night!=='钥匙';
      return S.hints[r[1]][night?1:0]+(repeat?' · 昨晚查过这条线':'');
    });
    const i=ask(prompt,list.map(r=>r[0]),cast,details);
    const clue=list[i][1];
    let text=list[i][2];
    if(night==='钥匙' && clue===night && !legacy){
      text=text.replace(S.keyLine,S.echo[clue]);
    }
    say(cast[i],text);
    const repeat=night===clue;
    lastPage().clue=clue;
    lastPage().memo=(repeat?(clue==='钥匙'?'和方桃约好了':'仍是同一条线索'):(clue==='钥匙'?'和方桃的约定':'十七号的线索'))+' · '+S.hints[clue][2];
    return clue;
  }
  function finish(code, art) {
    const finalFrom=pages.length,slot=endingCode(code),end=S.endings[slot];
    if(S.bridges[code])say(art,S.bridges[code],art<8?'hurt':undefined);
    const snow=code==='E17';
    const split=snow?S.snow.indexOf(DATES.E17[2]):0;
    if(snow)say(10,S.snow.slice(0,split));
    const from=pages.length;
    const photo=snow?'E15':code,date=DATES[photo];
    say(slot==='E09'?11:art,end[1],date?'booth':undefined);
    if(date){
      let visible=false;
      for(let i=from;i<pages.length;i++){
        if(pages[i].text.indexOf(date[2])>=0) visible=true;
        if(visible) pages[i].cg=photo;
        else if(code==='E07') pages[i].look='hurt';
        else if(photo==='E05'||photo==='E15') pages[i].look='warm';
      }
    }
    if(snow){
      const start=pages.length;
      say(art,S.snow.slice(split));
      for(let i=start;i<pages.length;i++)pages[i].cg=code;
    }
    snapshot({stop,scene,face:art,step,end:slot,beat:code,finalFrom,text:end[0],print,
      look:art<8?'hurt':undefined,cg:date?code:undefined});
    return pages;
  }
  try {
    cuts(S.start,[[0,8],[7,1],[10,0],[13,8],[15,2]]);
    const opening = ask('这回，我自己按住通话键。',S.mic.map(r=>r[0]),[0,1,2,8]);
    say([0,1,2,8][opening],S.mic[opening][1],opening<3?'warm':undefined);
    scene++;
    stop='pier';
    // Keep old saves at the same page until the player starts over.
    let photo;
    if(legacy) cuts(S.pierBefore+S.pierAfter,[[0,9],[1,5],[6,4],[11,6],[13,3],[18,7]]);
    else {
      cuts(S.pierBefore,[[0,9],[1,5],[6,4],[11,6]]);
      face=4;
      const camera=S.photos.map(row=>row[1]==='方桃'?8:N.indexOf(row[1]));
      const index=ask(S.photoPrompt,S.photos.map(r=>r[0]),camera);
      photo=S.photos[index];
      say(camera[index],photo[2],camera[index]===8?undefined:'warm');
      cuts(S.pierAfter,[[0,3],[5,7]]);
    }
    scene++;
    stop='letter';
    cuts(S.letter,[[0,0],[2,10],[10,0]]);
    lastPage().memo='第三十八封信没拆过。想认出十七号，得找两条能互相印证的线索。';
    scene++;
    stop='soda';
    const first = meet(S.soda,'谁来开汽水？');
    if(notes[first].endsWith('♥'))inviteGame('soda',[N.indexOf(first)],'他拿瓶盖压住五张牌。「赢了，你问什么我都答。」');
    scene++;
    stop='horn';
    const second = meet(S.horn,'我把录音杆递给谁？');
    scene++;
    stop='dinner';
    const d = S.dinner, m = S.note, pair=[first,second];
    const dinnerStart=pages.length;
    say(10,d[0]);
    inviteGame('horn',pair.map(n=>N.indexOf(n)),'方桃把明晚的席卡塞给我。「说吧，想挨着谁坐？」',undefined,pages[dinnerStart]);
    say([0,1,2,4][opening],d[1][opening]);
    cuts(d[2],[[0,3],[1,6],[2,8]]);
    say(N.indexOf(first),d[3][pair.join(' × ')][0]);
    say(10,d[4]+(legacy?'':'\n')+m[0]+'\n'+m[1]);
    const to = ask('这条晚安发给谁？',pair,pair.map(n=>N.indexOf(n)));
    notes[pair[to]] += '♥';
    add(N.indexOf(pair[to]),15);
    [to,1-to].forEach((i,k)=>say(N.indexOf(pair[i]),m[2][pair[i]][k],k?'hurt':'warm'));
    recent[N.indexOf(pair[to])]=m[2][pair[to]][0];
    say(8,m[3]);
    if(romance)dance(pair,pair[to]);
    scene++;
    stop='night';
    const night = place(S.night,[4,5,7,8],'十点半了，今晚去哪儿？');
    scene++;
    if(romance)messages(pair);
    stop='storm';
    say(8,S.morning);
    stop='rain';
    const rain = meet(S.rain,'雨停了，我把毛巾送给谁？');
    scene++;
    const swimming=rain===N[7] && notes[rain].endsWith('♥');
    if(romance)pursuit(rain,pair);
    stop='bell';
    say(10,S.bell);
    const day = place(S.day,[0,6,2,8],'去哪里找散场铃？',night);
    scene++;
    if(otherSuitor && expandedFor(dateWith) && expandedFor(otherSuitor))encounter();
    stop='ceremony';
    const screening=S.wedding.trim().split('\n\n');
    say(8,screening.slice(0,3).join('\n\n'));
    stop='film';
    cuts(screening.slice(3).join('\n\n'),[[0,10],[4,7]]);
    const key = [night,day].indexOf('钥匙') >= 0;
    if(!legacy && !key && night===day){
      say(7,S.echo[night]);
    }
    const truth = !key && night!==day && !ask('他的左手上，有一截红线。',['过去问他','先放一放，去抢花']);
    if (truth) {
      scene++;
      stop='truth';
      say(7,S.truth);
      respond(7,'我想告诉他……', S.respond);
    }
    scene = 11;
    stop='group';
    if(otherSuitor){
      const id=N.indexOf(otherSuitor);
      recent[id]=S.dates[otherSuitor][4];
      say(id,recent[id],'hurt');
    }
    if(memory!==undefined){
      const id=N.indexOf(dateWith);
      say(id,duo.合照[dateWith][memory],'warm');
      if(dateWith===chat)say(id,duo.合照[dateWith][4],'warm');
    }else if(dateWith)say(N.indexOf(dateWith),S.dates[dateWith][3],'warm');
    if(photo){
      cuts(S.groupBefore,[[0,2],[2,'cover']]);
      say(photo[1]==='方桃'?8:N.indexOf(photo[1]),photo[3]);
      say(11,S.groupAfter);
    } else cuts(S.groupBefore+S.groupAfter,[[0,2],[2,'cover'],[6,11]]);
    stop='invite';
    const target = ask('今晚，我想单独留住谁？',S.invite,N.map((_,i)=>i),N.map((_,i)=>recent[i]||''));
    const name=N[target], mark=notes[name]||'';
    const hearts=mark.split('♥').length-1, knots=mark.split('结').length-1;
    scene = 12+target;
    stop='after';
    if (target!==8) {
      const switched=lift!==undefined && (name===otherSuitor ||
        (name===dateWith && rivals[lift]===N.indexOf(otherSuitor)));
      if(switched && !reconcile(target))return finish('E21',8);
      const gate=S.gate[name], line=gate[0];
      if (knots>=2) {
        say(target,line['停步'],'hurt');
        return finish('E21',8);
      }
      if (hearts>=2 && !knots) say(target,line['赴约'],'warm');
      else {
        say(target,line[knots?'有结':'迟疑'],'hurt');
        let result=respond(target,'我怎么回他？',gate[1].slice(0,truth?3:2));
        if (result==='再选一次') result=respond(target,'他把笔递给了我。',gate[2]);
        if (result==='告辞') {
          say(target,line['停步'],'hurt');
          return finish('E21',8);
        }
        if (!hearts) {
          say(target,line['改天'],'warm');
          return finish('E20',11);
        }
      }
    }
    const booth=S.booth[name];
    if (target!==8) {
      add(target,15);
      say(target,booth[0][pair.indexOf(name)>=0?0:1], 'warm');
      if (target===7) say(target,booth[0][truth?2:3],'booth');
    }
    say(target,booth[1],target===8?undefined:'booth');
    if (target!==8) {
      respond(target,'倒计时还在走。',booth[2],'booth');
      print=answers[step-1];
    }
    const hidden=truth && hearts>=2 && swimming;
    const possible=booth[3].filter(c=>(c!=='E17'||hidden)&&(c!=='E19'||key));
    return finish(possible[ask('最后，我说……',possible.map(c=>S.responses[c]))],target);
  } catch (error) {
    if (error!==pause) throw error;
    return pages;
  }
}

// Old saves have no dance, text thread or morning invitation. Insert neutral
// decisions only for events already passed. Preserve the screen within its stop.
function upgradePosition(pos){
  const old=route(pos.answers,pos.legacy,true);
  const answers=[];
  old.filter(p=>p.options&&p.step<pos.answers.length).forEach(p=>{
    if(p.stop==='night')answers.push(2);
    if(p.stop==='rain' && p.faces)answers.push(8);
    if(p.stop==='bell')answers.push(0);
    answers.push(pos.answers[p.step]);
  });
  const last=old[old.length-1];
  // Pending choices may be the first screen past a new event.
  const now=old[Math.max(pos.index,pos.returnTo||0)];
  if(last.stop==='night' && now.stop==='night')answers.push(2);
  if(last.stop==='rain' && last.faces && (now.stop==='storm'||now.stop==='rain'))answers.push(8);
  if(last.stop==='bell' && now.stop==='bell')answers.push(0);
  const path=route(answers,pos.legacy);
  function move(index){
    const stop=old[index].stop;
    const start=path.findIndex(p=>p.stop===stop);
    if(start<0)throw Error('存档场景不存在');
    return start+index-old.findIndex(p=>p.stop===stop);
  }
  pos.index=move(pos.index);
  if(pos.returnTo!==undefined)pos.returnTo=move(pos.returnTo);
  pos.answers=answers;
}

// Replay 0.8 and 0.9 answers. Only fill extra decisions that precede the saved screen.
// A player paused before the new question still gets to choose it.
function upgradeRomance(pos,version){
  const old=route(pos.answers,pos.legacy,version);
  const answers=[],last=Math.max(pos.index,pos.returnTo||0);

  const added={secret:1,date:1,lift:2,repair:0};
  const rebuild=()=>route(answers,pos.legacy);
  let path=rebuild();
  for(const q of old.filter(p=>p.options)){
    const answered=q.step<pos.answers.length;
    const reached=old[last].stop===q.stop;
    if(!answered && !reached && old[last].step!==q.step)break;
    while(true){
      const next=path[path.length-1];
      if(next.stop===q.stop || added[next.stop]===undefined)break;
      if(!answered && !reached){
        const before={secret:['chat'],date:['pursuit'],lift:['bell'],repair:['invite']};
        if(before[next.stop].includes(old[last].stop))break;
      }
      answers.push(added[next.stop]);
      path=rebuild();
    }
    if(!answered)break;
    if(path[path.length-1].stop!==q.stop)throw Error('旧选择未对齐');
    answers.push(pos.answers[q.step]);
    path=rebuild();
  }
  function move(i){
    const p=old[i];
    if(p.stop==='repair' && p.options)return path.findIndex(q=>q.stop==='repair' && q.options);
    const exact=path.findIndex(q=>q.stop===p.stop && q.text===p.text && q.face===p.face);
    if(exact>=0)return exact;
    if(p.stop==='pursuit' && !p.options && old[i-1] && old[i-1].options){
      return path.findIndex(q=>q.stop==='date');
    }
    const first=path.findIndex(q=>q.stop===p.stop);
    if(first<0)throw Error('旧场景未对齐');
    return Math.min(first+i-old.findIndex(q=>q.stop===p.stop),path.length-1);
  }
  pos.index=move(pos.index);
  if(pos.returnTo!==undefined)pos.returnTo=move(pos.returnTo);
  pos.answers=answers;
}
