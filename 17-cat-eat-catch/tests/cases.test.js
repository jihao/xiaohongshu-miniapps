const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../web/cases'),N=require('../web/note'),P=require('../web/progress');
test('50 关，固定角色、题目和可推理的唯一解',()=>{
  assert.deepEqual(C.names,['A','B','C','D','E','F']);
  assert.equal(C.cases.length,50);
  const seen=new Set();
  for(const [i,l] of C.cases.entries()){
    const scene=C.create(i),claims=scene.claims;
    assert.deepEqual(scene,C.create(i));
    assert.equal(l.n,i<10?3:i<15?4:i<20?5:6);
    const ids=Array.from({length:l.n},(_,j)=>j);
    assert.deepEqual(claims.map(c=>c.speaker),ids);
    for(const photo of [scene.after,scene.before]) assert.deepEqual(photo.seats.slice().sort(),ids);
    assert.ok(claims.every(c=>c.group.every(id=>ids.includes(id))));
    assert.ok(C.suspects(scene).length>=2);
    const solutions=C.solve(scene);
    assert.equal(solutions.length,1);
    const [truth]=solutions;
    assert.equal(truth.length,i<30?1:2);
    const alternatives=C.worlds(i).filter(g=>C.matches(scene,g,true) && claims.every(c=>C.consistent(c,g)));
    assert.ok(alternatives.length>=2);
    if(l.n>=5) for(const claim of claims) assert.ok(C.solve(scene,[claim]).length>=2);
    assert.equal(C.rate(scene,truth,0),3);
    assert.equal(C.rate(scene,truth,1),2);
    assert.equal(C.rate(scene,[],0),0);
    const [first,second]=C.observations(scene).map(f=>f.ids);
    const fromText=C.worlds(i).filter(group=>{
      const id=group[0];
      if(l.n===3) switch(l.kind){
        case 'm':return first[id]!==id;
        case 'h':return second.includes(id);
        case 'left':return first.indexOf(id)>id;
        case 'trail':return first[id]!==id && second.includes(first[id]);
        case 'either':return first.includes(id)||second.includes(id);
        case 'xor':return first.includes(id)!==second.includes(id);
      }
      if(!second) return group.every(id=>first.includes(id));
      if(!l.pair) return first.includes(group[0])&&second.includes(group[0]);
      return group.some((id,j)=>first.includes(id)&&second.includes(group[1-j]));
    });
    assert.deepEqual(fromText,C.suspects(scene));
    const key=JSON.stringify([scene.before,scene.after,claims]);
    assert.ok(!seen.has(key));seen.add(key);
  }
});
test('十个三猫案的线索不同，按口供逐句核对三种假设',()=>{
  const scenes=Array.from({length:10},(_,i)=>C.create(i));
  assert.equal(new Set(C.cases.slice(0,10).map(l=>l.kind)).size,10);
  // Each string lists the hypotheses where that line is true, in speaker order.
  const readings=[
    ['BC','C','B'],['C','AC','AB'],['B','A','AB'],['C','ABC','A'],
    ['C','AC','A'],['BC','C','AB'],['B','AC','AB'],['ABC','C','B'],
    ['BC','AC','B'],['BC','A','AB']
  ];
  assert.equal(new Set(readings.map(lines=>lines.join('|'))).size,10);
  const scripts=new Set();
  scenes.forEach((s,i)=>{
    const script=s.claims.map(c=>c.text.replace(/[ABC]/g,'猫')).sort().join('|');
    assert.ok(!scripts.has(script));scripts.add(script);
    for(const c of s.claims) for(const [id] of C.worlds(i)){
      assert.equal(C.isTrue(c,[id]),readings[i][c.speaker].includes(C.names[id]),c.text);
    }
  });
});
test('现场、口供和笔记按字母排列，位置口供与实际指向一致',()=>{
  for(const [i,level] of C.cases.entries()){
    const scene=C.create(i),note=N.compose(scene);
    const ids=Array.from({length:level.n},(_,id)=>id);
    assert.deepEqual(scene.after.seats,ids);
    assert.deepEqual(note.rows.flat(),ids);
    assert.deepEqual(note.lines.map(line=>line[0]),C.names.slice(0,level.n));
    const moved=ids.filter(id=>scene.before.seats.indexOf(id)!==id);
    assert.equal(moved.length>0,level.clue.includes('换'));
    if(level.n===3) continue;
    for(const {text,group} of scene.claims){
      const pos=text.match(/^案发后([上下])排(最左边|中间|最右边)?/);
      let targets;
      if(pos){
        const row=note.rows[pos[1]==='上'?0:1];
        const column={'最左边':0,'中间':1,'最右边':row.length-1}[pos[2]];
        targets=pos[2]?[row[column]]:row;
      } else targets=text.match(/[A-F]/g).map(name=>C.names.indexOf(name));
      assert.deepEqual(targets,group,'第'+(i+1)+'关 '+text);
    }
  }
});
test('笔记完全来自公开证据，结案前后相同，图文参数符合限制',async()=>{
  for(const [i,l] of C.cases.entries()){
    const scene=C.create(i),note=N.compose(scene);
    assert.deepEqual(N.compose(Object.assign({},scene,{picks:[3],answer:'泄密',rating:3})),note);
    assert.ok(note.title.length<=20 && note.content.length<=1000);
    assert.ok(note.content.includes(l.clue));
    assert.match(note.content,/有猫在撒谎/);
    assert.match(note.content,/这桩案子，有猫腻！/);
    const topicLine=note.content.split('\n').pop();
    const topics=topicLine.split(' ');
    assert.equal(topics.length,6);
    assert.equal(new Set(topics).size,6);
    for(const topic of topics) assert.match(topic,/^#[^#\s\[\]]+\[话题\]#$/u);
    assert.equal(topicLine,'#逻辑推理[话题]# #推理游戏[话题]# #益智小游戏[话题]# #小红书小工具[话题]# #吸猫[话题]# #有猫在撒谎[话题]#');
    assert.match(note.content,/评论区/);
    assert.doesNotMatch(note.content,/答案|恭喜|抓到了|【假】|真凶是|复盘|金爪|泄密/);
    assert.doesNotMatch(note.content,/案发[前后]：|[上下]排|最[左右]边|中间的|紧挨|斜杠/);
    assert.equal(note.content.includes('原座次'),[3,8,10].includes(i+1));
    assert.equal(note.content.includes('换过位置的是'),l.n>3 && l.clue.includes('换'));
    const testimony=note.content.split('🐾 猫咪口供\n')[1].split('\n\n')[0].split('\n');
    assert.equal(testimony.length,l.n);
    scene.claims.forEach(({speaker,group,count,text},j)=>{
      const prefix=C.names[speaker]+'：';
      assert.ok(testimony[j].startsWith(prefix));
      const quote=testimony[j].slice(prefix.length);
      if(quote===text) return;
      const targets=quote.match(/[A-F]/g).map(name=>C.names.indexOf(name));
      assert.deepEqual(targets,group);
      assert.equal(quote.includes('没')?0:1,count);
    });
    const result=await N.send({writeTempFile:async()=>({filePath:'local-path'}),postNote:async p=>p},note,'image-data');
    assert.deepEqual(result,{title:note.title,content:note.content,pageType:'photo_publish',mediaInfo:{image_resources:[{url:'local-path'}]}});
  }
});
test('逐关通关、重玩保留最佳、进度重载、不允许越关',async()=>{
  let data='';
  const sdk={launchOptions:{miniToolEnv:{buildVersion:9550001}},miniTool:{
    async getStorage(){return {data};},async setStorage(p){data=p.data;return {errMsg:'setStorage:ok'};}
  }};
  const p=await P.open(sdk,50);
  assert.ok(p.unlocked(0)&&!p.unlocked(1));
  assert.equal(await p.complete(1,3),false);
  assert.equal(await p.complete(0,0),false);
  for(let i=0;i<50;i++){
    assert.ok(p.unlocked(i)&&!p.unlocked(i+1));
    await p.complete(i,3);await p.complete(i,1);
    assert.equal(p.items[i],3);
  }
  assert.deepEqual((await P.open(sdk,50)).items,p.items);
  assert.equal(p.unlocked(50),false);
  assert.equal((await P.open({},50)).local,false);
});
