const test=require('node:test');
const assert=require('node:assert/strict');
const {compose,handoff}=require('../web/note');
const {shops,report}=require('../web/shops');
const {create}=require('../web/shift');

test('每家店都用本局的菜品、口数和体重写一篇图文',()=>{
  const copy=new Set();
  for (let i=0;i<shops.length;i++) {
    const s={...create(Math.random,i),result:'off',checks:4,bites:[2,3]};
    const n=compose(s);
    assert.equal(n.art,'feast');
    assert.ok(n.title.length<=20 && n.content.length<=1000);
    assert.ok(n.content.includes(shops[i].dishes[1]+'3口'));
    for(const draft of [n,compose({...s,injury:0,result:'seen'})]){
      assert.equal(draft.content.split('\n').pop(),
        '#今天偷偷吃什么[话题]# #橘猫打工日记[话题]# #一吃一个不知声[话题]# #我就吃一口[话题]# #一口接一口[话题]# #一次吃个够[话题]#');
    }
    assert.ok(n.caption.includes(shops[i].name));
    assert.ok(n.caption.includes('5 口') && n.caption.includes(report(s).weight+' kg'));
    copy.add(n.content.split('\n')[2]);
  }
  assert.equal(copy.size,shops.length);
});
test('只生成进食或挥爪两种场景，吃胖被抓也用挥爪',()=>{
  const s={...create(),result:'off'};
  assert.equal(compose(s).art,'feast');
  s.bites=[0,4];s.size=1;
  assert.equal(compose(s).art,'feast');
  for(const size of [2,3]){
    s.bites=[0,size===2?9:15];s.size=size;
    assert.equal(compose(s).art,'feast');
    assert.match(compose(s).content,/扣子/);
  }
  s.result='seen';s.injury=2;
  assert.equal(compose(s).art,'swipe');
  assert.match(compose(s).content,/双拐外卖员/);
  s.size=0;s.bites=[0,1];
  assert.equal(compose(s).art,'swipe');
  assert.doesNotMatch(compose(s).content,/平安下班|漏查/);
});
test('单图走临时文件，写入失败则传原图，取消编辑不会再次唤起',async()=>{
  const n={title:'喵',content:'偷吃',url:'data:image/jpeg;base64,AA=='};
  for(const file of [true,false]){
    let sends=0;
    const api={
      async writeTempFile({data}){
        assert.equal(data,n.url);
        if(!file) throw Error('unsupported');
        return {filePath:'local.jpg'};
      },
      async postNote(payload){
        sends++;
        assert.deepEqual(payload,{title:n.title,content:n.content,pageType:'photo_publish',mediaInfo:{image_resources:[{url:file?'local.jpg':n.url}]}});
        throw Error('cancel');
      }
    };
    await assert.rejects(handoff(api,n),/cancel/);
    assert.equal(sends,1);
  }
});

test('换菜后没吃到的按键不会覆盖最后一口的菜品和分值',()=>{
  const shift=require('../web/shift'),s=create();
  shift.hold(s,1);shift.advance(s,710);shift.release(s);
  shift.advance(s,600);shift.hold(s,0);shift.advance(s,50);shift.release(s);
  assert.equal(s.lastDish,1);
  assert.equal(s.lastPoints,3);
  assert.equal(create().lastDish,-1);
});
