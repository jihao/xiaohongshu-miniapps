const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../web/cases'),N=require('../web/note');

// A reader has only the published words. Decode the sets and the claims from
// the text, without consulting the photos, internal claim groups or answer.
function readPuzzle(content) {
  const pair=content.includes('两只猫一起偷吃');
  const [clue,...facts]=content.split('🔍 现场线索\n')[1].split('\n\n')[0].split('\n');
  const lines=content.split('🐾 猫咪口供\n')[1].split('\n\n')[0].split('\n');
  const names=lines.map(line=>line[0]);
  const letters=line=>line.match(/[A-F]/g)||[];
  const [a,b]=facts.map(letters);
  const choices=names.flatMap((x,i)=>pair?names.slice(i+1).map(y=>[x,y]):[[x]]);
  function eligible(group) {
    const x=group[0],pos=names.indexOf(x);
    if(clue.includes('更靠左')) return a.indexOf(x)>pos;
    if(clue.includes('换到原先')) return a[pos]!==x && b.includes(a[pos]);
    if(facts[0].startsWith('原座次')) return a[pos]!==x;
    if(!b) return group.every(id=>a.includes(id));
    if(pair) return group.some((id,j)=>a.includes(id)&&b.includes(group[1-j]));
    if(clue.includes('或')) return a.includes(x)||b.includes(x);
    if(clue.includes('只多了一种')) return a.includes(x)!==b.includes(x);
    if(clue.includes('帽里多了')) return b.includes(x);
    return a.includes(x)&&b.includes(x);
  }
  function trueStatement(text,group) {
    const x=group[0];
    switch(text) {
      case 'C原来就藏了鸡骨头。':return a.includes('C');
      case '没藏过番茄的吃了。':return !a.includes(x);
      case '偷吃的没新沾酱。':return !a.includes(x);
      case '新沾奶油的吃了。':return !a.includes(x)&&b.includes(x);
      case 'C往右换了两个座位。':return names.indexOf('C')-a.indexOf('C')===2;
      case '新藏小鱼的有一只吃了。':return b.includes(x);
      case '两样都新增的吃了。':return a.includes(x)&&b.includes(x);
      case '偷吃的原来藏有冰块。':return b.includes(x);
    }
    const subjects=letters(text);
    assert.ok(subjects.length,text);
    const count=subjects.filter(id=>group.includes(id)).length;
    return count===(text.includes('没')?0:1);
  }
  return choices.filter(group=>eligible(group)&&lines.every(line=>{
    const [who,text]=line.split('：');
    return trueStatement(text,group)!==group.includes(who);
  }));
}
test('只读笔记正文，50 关各有一个解，且与游戏相同',()=>{
  C.cases.forEach((_,i)=>{
    const scene=C.create(i),solutions=readPuzzle(N.compose(scene).content);
    assert.equal(solutions.length,1,'第'+(i+1)+'关');
    assert.deepEqual(solutions[0],C.solve(scene)[0].map(id=>C.names[id]),'第'+(i+1)+'关');
  });
});
