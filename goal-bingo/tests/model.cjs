const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../web/bingo.js');
const fs=require('node:fs');
const day='2027-01-10';
test('twenty distinct stickers plus title',()=>{
  const images=JSON.parse(fs.readFileSync(__dirname+'/../web/art.js','utf8').split('= ')[1].split(';\n')[0]);
  assert.equal(B.icons.length,20);
  assert.equal(new Set(images).size,21);
  images.forEach(img=>assert.match(img,/^data:image\/webp;base64,UklGR/));
});
test('all 512 completion patterns and their wins',()=>{
  for(let mask=0;mask<512;mask++) {
    const s=B.create();
    s.goals.forEach((g,i)=>g.progress=mask & (1<<i)?100:99);
    const stats=B.stats(s);
    assert.equal(stats.done,mask.toString(2).split('1').length-1);
    assert.equal(stats.wins.length,[7,56,448,73,146,292,273,84].filter(w=>(mask&w)===w).length);
    const draft=B.note(s);
    assert.ok(draft.title.length>0 && draft.title.length<=20);
    assert.ok(draft.content.length<=1000 && draft.content.includes('2027目标Bingo'));
    if (stats.wins.length) assert.ok(draft.content.includes(stats.wins.length+' 条线'));
  }
});
test('draft follows progress and excludes private notes, old names and review text',()=>{
  const s=B.create();
  assert.match(B.note(s).title,/九宫格/);
  s.reviews.year={text:'私密复盘',next:'私密计划'};
  B.checkIn(s,0,28,'私密记录',day);
  B.edit(s,0,'读完十本诗集',1,false,day);
  assert.match(B.note(s).content,/读完十本诗集.*28%/);
  assert.doesNotMatch(B.note(s).content,/私密|12本书/);
  B.checkIn(s,0,100,'',day);
  assert.match(B.note(s).title,/点亮了1格/);
  B.checkIn(s,1,100,'',day);
  assert.match(B.note(s).content,/存下1万元/);
  B.checkIn(s,2,100,'',day);
  assert.match(B.note(s).title,/第一个Bingo/);
  assert.match(B.note(s).content,/读完十本诗集.*爬一次山.*存下1万元/);
  s.goals.forEach(g=>g.progress=100);
  assert.match(B.note(s).title,/全亮/);
});
test('history survives edits and round trips',()=>{
  const s=B.create();
  assert.equal(B.checkIn(s,0,0,' ',day),false);
  assert.throws(()=>B.checkIn(s,0,101,'',day));
  B.checkIn(s,0,25,'第 3 本',day);
  B.edit(s,0,s.goals[0].name,20,true,day);
  assert.equal(s.goals[0].progress,25);
  assert.equal(s.log.length,1);
  B.edit(s,0,'新目标',13,true,day);
  assert.equal(s.goals[0].progress,0);
  assert.equal(s.log[1].rename,'新目标');
  assert.deepEqual(B.restore(JSON.stringify(s)),s);
  assert.deepEqual(B.restore(''),B.create());
  for(const raw of ['bad','{}',undefined])assert.throws(()=>B.restore(raw));
});
test('preparation, monthly carry-over, year end',()=>{
  const s=B.create();
  assert.deepEqual(['2026-12-24',day,'2027-12-31','2028-01-01'].map(B.period),[0,1,12,13]);
  s.reviews[0]={text:'',next:'开始'};
  s.reviews[5]={text:'',next:'出发'};
  assert.equal(B.lastPlan(s,1).text,'开始');
  assert.equal(B.lastPlan(s,5).text,'开始');
  assert.equal(B.lastPlan(s,8).text,'出发');
});
test('prioritize the almost-complete goal when two lines are close',()=>{
  const s=B.create();
  assert.equal(B.nextGoal(s),undefined);
  for(const i of [0,1,3]) B.checkIn(s,i,100,'',day);
  B.checkIn(s,6,75,'',day);
  assert.equal(B.nextGoal(s),6);
  B.checkIn(s,6,100,'',day);
  assert.equal(B.nextGoal(s),2);
});
