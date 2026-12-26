const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const cp=require('node:child_process');
process.chdir(__dirname);
const ctx=vm.createContext({});
for(const file of ['story','route','map'])vm.runInContext(fs.readFileSync('web/'+file+'.js','utf8'),ctx);
const runs=JSON.parse(cp.execFileSync('python3',['-B','-c',`
from test_play import StoryTests
import unittest,json
runs=[]
def capture(self,digits,expected):
    runs.append([digits,expected])
    return original(self,digits,expected)
original=StoryTests.play_digits
StoryTests.play_digits=capture
result=unittest.defaultTestLoader.loadTestsFromTestCase(StoryTests).run(unittest.TestResult())
assert result.wasSuccessful(),(result.errors,result.failures)
print(json.dumps(runs))
`],{encoding:'utf8'}));
const endings=new Set(), paintings=new Set(), notes=new Set();
for(const [digits,raw] of runs){
  const expected=ctx.endingCode(raw);
  const choices=Array.from(digits,d=>Number(d)-1);
  const pages=ctx.route(choices);
  assert.equal(pages.at(-1).end,expected,digits);
  assert.equal(pages.at(-1).beat,raw,digits);
  const games=pages.filter(p=>p.mini);
  const dance=pages.find(p=>p.options&&p.stop==='dance'),offer=pages.find(p=>p.options&&p.stop==='pursuit');
  const dancer=dance.faces[choices[dance.step]],date=offer.faces[choices[offer.step]];
  const first=pages.find(p=>p.stop==='soda'&&p.options&&!p.faces);
  const warm=pages[pages.indexOf(first)+1].look==='warm';
  assert.deepEqual(Array.from(games,p=>p.stop),[...(warm?['soda']:[]),'dinner',...(dancer===8?[]:['dance']),...(date===8?[]:['date'])]);
  assert.deepEqual(Array.from(games,p=>p.mini.key),[...(warm?['soda']:[]),'horn',...(dancer===8?[]:['night']),...(date===8?[]:['bell'])]);
  assert(games.every(p=>!p.options && p.mini.ids.every(n=>n>=0 && n<8)));
  assert.deepEqual(games.find(p=>p.stop==='dinner').mini.ids,dance.faces.slice(0,2));
  if(dancer!==8)assert.equal(games.find(p=>p.stop==='dance').mini.ids[0],dancer);
  const near=pages.filter(p=>p.near);
  assert.equal(near.length,date===8?0:1);
  if(date!==8){
    assert(near[0].options&&near[0].stop==='date'&&near[0].face===date);
    assert.equal(near[0].faces,undefined);
    assert.equal(games.at(-1).mini.ids[0],date);
    assert.notEqual(games.at(-1).mini.other,date);
    if(offer.faces.length===3)assert(offer.faces.includes(games.at(-1).mini.other));
  }
  // Compare the original last page, including replies before the finale starts.
  const saved={format:10,answers:choices,index:pages.at(-1).finalFrom+
    [3,2,2,2,3,4,2,4,3,2,3,2,3,2,2,2,7,3,6,2,3][Number(raw.slice(1))-1],found:{[raw]:pages.at(-1).face}};
  ctx.migrateFinales(saved);
  assert.equal(saved.index,pages.length-1);
  assert.deepEqual(Object.keys(saved.found),[expected]);
  endings.add(expected);
  if(choices[7]===2 && choices[9]===8 && choices[12]===0){
    const original=choices.filter((_,i)=>![7,9,12].includes(i));
    const classic=ctx.route([original[0],...original.slice(2)],true,true);
    assert.equal(classic.at(-1).end,expected);
  }
  const chat=pages.filter(p=>p.thread);
  if(chat.length){
    assert.equal(chat.length,chat.some(p=>p.stop==='secret')?4:3);
    assert.equal(chat.at(-1).thread.filter(row=>row[0]==='me').length,chat.length-1);
    const who=chat[0].face;
    assert(chat.every(p=>p.face===who));
    const date=pages.find(p=>p.stop==='pursuit'&&p.options);
    const name=ctx.STORY.names[date.faces[choices[date.step]]];
    if(choices[date.step]){
      const outcomes=ctx.STORY.duo.合照[name];
      assert(pages.some(p=>outcomes?outcomes.slice(0,4).includes(p.text):p.text===ctx.STORY.dates[name][3]));
      for(const id of date.faces.slice(1)){
        const other=ctx.STORY.names[id];
        assert.equal(pages.some(p=>p.text===ctx.STORY.dates[other][4]),other!==name);
      }
    }
  }
  assert.equal(pages.filter(p=>p.clue).length,2);
  const photos=ctx.STORY.photos;
  assert.equal(pages.filter(p=>photos.some(row=>p.text===row[3])).length,1);
  assert(pages.some(p=>p.text===photos[choices[1]][3]));
  assert(!pages.some(p=>/^>$/m.test(p.text)));
  const ending=pages.at(-1);
  if(ending.print!==undefined){
    assert.equal(ending.print, choices.at(-2));
    notes.add(ctx.STORY.backs[ctx.STORY.names[ending.face]][ending.print]);
  }else assert(Number(raw.slice(1))>=18);
  const code=Number(raw.slice(1)), hasDate=code<=17 && code%2===1;
  const dated=pages.filter(p=>p.cg);
  if(hasDate){
    const id=Math.min(7,(code-1)/2);
    assert(dated.length>=2,expected+' needs both a story reveal and an end card');
    assert(dated.every(p=>p.face===id && (p.cg===raw || (code===17 && p.cg==='E15')) && p.step===choices.length));
    if(code===17)assert.deepEqual([...new Set(dated.map(p=>p.cg))],['E15','E17']);
    assert.equal(ctx.dateArt(raw),'moments/'+id+(code===17?'-snow':'-date'));
  }else assert.equal(dated.length,0,expected+' should not reveal dates');
  const message=pages.findIndex(p=>p.options && p.text.includes('晚安发给谁'));
  assert.equal(pages[message+1].look,'warm');
  assert.equal(pages[message+1].face,pages[message].faces[choices[6]]);
  assert.equal(pages[message+2].look,'hurt');
  assert.equal(pages[message+2].face,pages[message].faces[1-choices[6]]);
  assert.equal(pages.filter(p=>p.options).length,choices.length);
  pages.forEach((p,i)=>{
    assert(fs.existsSync('web/art/'+p.face+'.jpg'));
    if(p.look || p.cg){
      const path=p.cg?ctx.dateArt(p.cg):'moments/'+p.face+'-'+p.look;
      assert(fs.existsSync('web/art/'+path+'.jpg'),path);
      paintings.add(path);
      if(!p.cg && p.look==='booth') assert.equal(p.face,p.scene-12);
    }
    assert(p.text.trim() && !/〔|♥|\*\*|\]\(|只读/.test(p.text),p.text);
    if(p.options){
      const previous=ctx.route(choices.slice(0,p.step));
      assert.equal(previous.length,i+1);
      assert.deepEqual(previous.at(-1),p);
    }
  });
}
assert.equal(notes.size,16);
assert.equal(endings.size,10);
for(let night=0;night<4;night++)for(let day=0;day<4;day++){
  const path=[3,1,3,0,3,1,1,2,night,8,7,1,0,day];
  const ending=ctx.route(path).at(-1);
  assert.equal(ending.options.length,(night!==day&&night<3&&day<3)?2:9);
  const earlier=ctx.route(path.slice(0,-1)).at(-1);
  assert.equal(earlier.details[day].includes('昨晚查过'),night===day&&day!==3);
}
console.log('16 inscription variants and 16 clue pairs OK');
assert.equal(paintings.size,33);
console.log(paintings.size,'paintings reached');
console.log(runs.length,'routes OK,',endings.size,'endings');

// Every visible shortcut must land on the actual story, with no later answer attached.
const itinerary=vm.runInContext('ITINERARY',ctx);
let jumps=0;
for(const [raw,legacy] of [['',false],['32323114314311',false],['4241422382111813',false],['4123124714711',true]]){
  const position={answers:Array.from(raw,d=>Number(d)-1),legacy,index:0};
  ctx.upgradePosition(position);
  const prefix=position.answers.slice();
  for(const stop of itinerary){
    const count=(stop.faces||[]).length;
    for(let i=-1;i<count;i++){
      const plan=ctx.planVisit(stop.id,i,prefix,legacy);
      const path=ctx.route(plan.answers,plan.legacy);
      const p=path[plan.index];
      assert(p && !p.end);
      assert.equal(p.step,plan.answers.length);
      if(i<0){
        assert.equal(p.stop,stop.id);
        assert.equal(plan.index,path.findIndex(q=>q.stop===stop.id));
      }else{
        assert.equal(path[plan.index-1].stop,stop.id);
        assert.equal(path[plan.index-1].options[i],plan.selected);
        assert.equal(p.face,stop.faces[i]);
      }
      assert.deepEqual(prefix,position.answers);
      jumps++;
    }
  }
}
const early=ctx.planVisit('night',2,[],false);
const change=ctx.planVisit('bell',0,early.answers,false);
const twice=ctx.planVisit('bell',2,early.answers,false);
assert.equal(ctx.route(change.answers).at(-1).stop,'lift');
change.answers.push(2);twice.answers.push(2);
assert(ctx.route(change.answers).some(p=>p.stop==='film'&&p.options));
assert(!ctx.route(twice.answers).some(p=>p.stop==='film'&&p.options));
for(const i of [0,1]){
  const film=ctx.planVisit('film',i,change.answers,false);
  assert.equal(ctx.route(film.answers)[film.index].stop,i===0?'truth':'group');
  const dinner=ctx.planVisit('dinner',i,early.answers,false);
  assert.equal(ctx.route(dinner.answers)[dinner.index].look,'warm');
}
// The same invite can fail after two conflicts. The map must not override them.
const failed=ctx.planVisit('invite',6,Array.from('42123223497214',d=>d-1),false);
assert.equal(ctx.route(failed.answers).at(-1).end,'E09');
console.log(jumps,'map destinations OK, including previous save format');

// A good morning conversation is enough to qualify with a chat promise.
// "Give me space" must still win if he already has two hearts.
for(let i=0;i<8;i++){
  for(const reply of [0,1]){
    const prefix=[0,3,0,1,0,0,0,2,3,i,0,reply,i,i%2];
    if(!reply)prefix.splice(12,0,0);
    const prompt=ctx.route(prefix).at(-1);
    assert.equal(prompt.stop,'pursuit');
    assert.equal(prompt.faces.includes(i),reply===0);
    assert(prompt.faces.length<=3);
    for(const [branch,face] of prompt.faces.entries()){
      const plan=ctx.planVisit('pursuit',branch,prefix,false);
      assert.equal(ctx.route(plan.answers)[plan.index].face,face);
    }
  }
}
let restored=0;
for(const [raw,legacy] of [['4241422382111813',false],['4123124714711',true]]){
  for(let step=0;step<=raw.length;step++){
    const answers=Array.from(raw.slice(0,step),d=>Number(d)-1);
    const pages=ctx.route(answers,legacy,true);
    for(const index of [pages.length-1,0]){
      const pos={answers,legacy,index,returnTo:pages.length-1};
      ctx.upgradePosition(pos);
      const path=ctx.route(pos.answers,legacy);
      assert.equal(path[pos.index].text,pages[index].text);
      assert.equal(path[pos.returnTo].text,pages.at(-1).text);
      restored++;
    }
  }
}
console.log('8 invitation and refusal pairs OK,',restored,'saved positions restored');

const digits=raw=>Array.from(raw,d=>Number(d)-1);
const complete=ctx.route(digits('3232311237112313224272111'));
for(const stop of ['secret','date','lift','repair']){
  const jump=ctx.planVisit(stop,-1,digits('3232311237112313224272111'),false);
  const replay=ctx.route(jump.answers,false);
  assert.equal(replay[jump.index].stop,stop);
  assert.deepEqual(replay[jump.index].hearts,complete.find(p=>p.stop===stop).hearts);
  assert.equal(replay.at(-1).end,undefined);
}
for(const p of complete){
  assert.equal(p.hearts.length,8);
  assert(p.hearts.every(n=>n>=0&&n<=100));
  if(p.options)assert.deepEqual(p.hearts,ctx.route(digits('3232311237112313224272111').slice(0,p.step)).at(-1).hearts);
}
const noDate=ctx.route(digits('32323112371123114'));
assert(!noDate.some(p=>['lift','date','repair'].includes(p.stop)));
const score=s=>ctx.route(digits(s)).at(-1).hearts;
assert.deepEqual(score('323231123711231311'),score('323231123711231322'));
assert.equal(score('3232311133111312114311')[2],100);
assert.equal(score('3232312237111712224711')[6],100);
assert.equal(Object.keys(ctx.STORY.endings).length,10);
assert.equal(ctx.conquered({E09:0,E10:8}).length,0);
const oldBook={found:{E01:0,E03:1,E05:2,E07:3,E09:4,E11:5,E15:7,E17:7,E21:8},answers:[]};
ctx.migrateFinales(oldBook);
assert(oldBook.snow);
assert.equal(ctx.conquered(oldBook.found).length,7);
assert.equal(ctx.conquered({...oldBook.found,E07:6}).length,8);

let migrated=0;
for(const path of ['3232311237113124711','32323112371131347111','32323121331171343111','3232311237223124311','14121113471111347111']){
  const raw=digits(path);
  for(let n=0;n<=raw.length;n++){
    const answers=raw.slice(0,n);
    const old=ctx.route(answers,false,8);
    const start=old.findIndex(p=>p.step===n);
    for(let index=start;index<old.length;index++){
      const pos={index,answers,legacy:false};
      ctx.upgradeRomance(pos,8);
      const next=ctx.route(pos.answers,false)[pos.index];
      assert(next,[path,n,index].join(' '));
      if(old[index].end)assert.equal(next.end,old[index].end);
      if(old[index].options)assert.equal(next.text,old[index].text);
      if(!['chat','pursuit'].includes(old[index].stop))assert.equal(next.stop,old[index].stop);
      migrated++;
    }
  }
}
console.log('Hearts, achievement, 4 conditional stops and',migrated,'v0.8 save positions OK');

// All combinations include the two independent recording groups and same-group rivals.
let scenarios=0;
const venues=new Set();
for(let a=0;a<7;a++)for(let b=a+1;b<8;b++){
  const pair=[a,b],preset=ctx.pairVisit('pursuit',pair);
  const offers=ctx.route(preset.answers).at(-1);
  assert.deepEqual(Array.from(offers.faces).slice(1).sort(),pair);
  if(a<4&&b>=4){
    const dance=ctx.pairVisit('dance',pair);
    assert.deepEqual(Array.from(ctx.route(dance.answers).at(-1).faces),[a,b,8]);
  }
  for(const target of pair){
    const name=ctx.STORY.names[target];
    const script=ctx.STORY.duo;
    for(const date of pair)for(let stance=0;stance<4;stance++){
      const raw=preset.answers.concat(offers.faces.indexOf(date),0,1,3);
      const scene=ctx.route(raw).at(-1);
      assert.deepEqual(Array.from(scene.rivals),pair);
      assert.equal(scene.options.length,4);
      venues.add(scene.place);
      const past=raw.concat(stance, target);
      const path=ctx.route(past);
      const rival=pair.find(i=>i!==target);
      const switched=date!==target || pair[stance]===rival;
      const prompt=path.at(-1);
      assert.equal(prompt.stop==='repair',switched);
      assert.equal(prompt.hearts[rival],scene.hearts[rival]+(pair[stance]===rival?5:0));
      if(switched){
        const key=(date===target?'回头':'挽回')+(script.挽回通用[name] && scene.place!=='电梯'?'通用':'');
        assert.equal(prompt.text,script[key][name][0]);
        assert.equal(ctx.route(past.concat(2)).at(-1).end,'E09');
        assert.equal(ctx.route(past.concat(0)).find(p=>p.gain && p.step===past.length+1).gain.value,5);
        const retry=ctx.planVisit('repair',-1,past.concat(2),false);
        assert.equal(ctx.route(retry.answers).at(-1).text,prompt.text);
      }
      const choices=switched?past.concat(0):past.slice();
      if(ctx.route(choices).at(-1).text==='我怎么回他？'){
        choices.push(ctx.STORY.gate[name][1].findIndex(row=>row[2]==='留下'));
      }
      const end=ctx.route(choices.concat(0,0)).at(-1);
      assert.equal(end.end,'E'+String(target+1).padStart(2,'0'));
      scenarios++;
    }
  }
}
assert.equal(venues.size,28);
console.log(venues.size,'venues,',scenarios,'date, rivalry and target combinations OK');

// Version 9 already included the special He/Lu steps. Only insert missing
// scenes on other routes, keeping the previous map position independently.
for(const saved of ['1412112141111124111','14121113471111131147111','3232311237112313224272111']){
  const raw=digits(saved);
  for(let step=0;step<=raw.length;step++){
    const answers=raw.slice(0,step);
    const previous=ctx.route(answers,false,9);
    const pos={answers,index:0,returnTo:previous.length-1,legacy:false};
    ctx.upgradeRomance(pos,9);
    const restored=ctx.route(pos.answers);
    assert.equal(restored[pos.index].text,previous[0].text);
    const resumed=restored[pos.returnTo];
    assert.equal(resumed.stop,previous.at(-1).stop);
    assert.equal(resumed.end,previous.at(-1).end);
    if(step===raw.length)assert(resumed.end);
  }
}
console.log('0.9 replay and return points OK');

// Every published opening has a solution with two moves left over.
// The hint for any reachable intermediate state must be a legal first move.
vm.runInContext(fs.readFileSync('web/arcade.js','utf8'),ctx);
let puzzles=0;
function checkPuzzle(board,pos,lo,hi){
  const path=ctx.solve(board,pos);
  assert(path && path.length>=lo && path.length<=hi);
  for(let i=0;i<path.length;i++){
    assert.equal(ctx.solve(board,pos).length,path.length-i);
    const next=board.step(pos,path[i]);
    assert.notDeepEqual(next,pos);
    pos=next;
  }
  assert(board.won(pos));
  puzzles++;
}
for(const [side,choices] of vm.runInContext('layouts',ctx).entries()){
  for(const n of choices){
    const pos=Array.from(String(n).padStart(6,'0'),Number);
    assert.equal(pos.slice().sort().join(''),'012345');
    checkPuzzle(ctx.banquet(2*side),pos,3,3);
  }
}
for(const [walls,...starts] of vm.runInContext('floors',ctx)){
  const board=ctx.mirror(walls);
  assert(!walls.includes(12));
  for(const pos of starts){
    assert(pos.every(n=>n>=0 && n<25 && !walls.includes(n)));
    checkPuzzle(board,pos,5,9);
    const original=ctx.shuffled;
    try{
      ctx.shuffled=list=>list[0].length===2?[pos]:[[walls,pos]];
      const short=ctx.puzzle(true,true);
      assert(!short.start.includes(12) && short.start[0]!==short.start[1]);
      assert.equal(short.limit,ctx.solve(short.board,short.start).length+2);
      checkPuzzle(short.board,short.start,4,5);
    }finally{ctx.shuffled=original;}
  }
}
console.log(puzzles,'seating and mirror dance openings solved');

// Inbox history is derived from the same prefix as the story, even when
// the full script is already available because the player jumped back.
vm.runInContext(fs.readFileSync('web/pursuit.js','utf8'),ctx);
function messagesFor(answers,mail={},index,games={}){
  const path=ctx.route(answers);
  return ctx.pursuitState(path,index===undefined?path.length-1:index,answers,games,mail);
}
const jealous=new Set(),morning=new Set(),seenFirst=new Set(),publicLines=new Set();
for(let id=0;id<8;id++){
  const first=id<4?id:0,second=id>=4?id:4;
  const choices=[first,[5,6,4,7].indexOf(second)];
  const hello=messagesFor(choices).events.find(e=>e.id===id);
  assert(hello.active);
  seenFirst.add(hello.line);
  const early={read:hello.i,at:hello.i+1,choice:0},log={[hello.key]:early};
  assert.equal(messagesFor(choices,log,hello.i).men[id].bonus,0);
  assert.equal(messagesFor(choices,log).men[id].bonus,4);
  const couple=ctx.pairVisit('dance',[first,second]).answers;
  const target=id===first?0:1;
  couple[couple.length-1]=target; // Send goodnight to him, dance with the rival.
  couple.push(1-target);
  const state=messagesFor(couple);
  const hurt=state.events.find(e=>e.stop==='night');
  assert(hurt && hurt.id===id && hurt.extra && hurt.active);
  jealous.add(hurt.extra);
  const rival=messagesFor(couple.slice(0,-2).concat(1-target,1-target));
  assert(!rival.events.find(e=>e.stop==='night').extra);
  const blocked=messagesFor(couple,{[hello.key]:{...early,choice:2}});
  assert(!blocked.events.some(e=>e.id===id&&e.stop==='night'));
  const choice=couple.concat(3,id,0,0,0);
  const next=messagesFor(choice);
  assert.equal(next.waiting,id);
  const arrival=next.events.find(e=>e.kind==='morning');
  assert(arrival && !arrival.late);
  morning.add(arrival.line);
  assert(!messagesFor(couple.concat(3,id,0,1)).events.some(e=>e.id===id&&e.kind==='morning'));
  const prefix=ctx.pairVisit('pursuit',[first,second]).answers;
  const order=ctx.route(prefix).at(-1).faces.indexOf(id);
  const offered=prefix.concat(order,0,0,3,target);
  const wedding=messagesFor(offered);
  assert.equal(wedding.events.find(e=>e.stop==='bell').rival,id);
  const fan=wedding.events.find(e=>e.kind==='public');
  if(fan&&fan.id===id)publicLines.add(fan.line);
}
for(const group of [seenFirst,jealous,morning,publicLines])assert.equal(group.size,8);
for(const [s] of runs){
  const inputs=digits(s),path=ctx.route(inputs);
  const list=messagesFor(inputs).events;
  assert.equal(list.length,new Set(list.map(e=>e.key)).size);
  for(const e of list){
    assert(!e.active);
    assert(e.line && e.meet && e.reply && e.choices.every(Boolean));
    const prefix=inputs.slice(0,path[e.i].step);
    assert.equal(messagesFor(prefix,{},e.i).events.at(-1).key,e.key);
  }
}
console.log('Eight opening invitations, jealous reactions, mornings, public gestures and prefix replay OK');
