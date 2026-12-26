'use strict';

const Campaign = (() => {
  // Each front changes the terrain, weather and enemy mix. Routes rotate per wave.
  const fronts = [
    ['暮山口',0,'晴','步兵前锋','line'],
    ['竹溪桥',1,'雨','两翼穿插','flank'],
    ['北站货场',2,'烟','射手掩护','marksman'],
    ['松林雪岭',3,'雪','雪地突击','rush'],
    ['东城门',4,'夜','装甲开路','armor'],
    ['落日岭',0,'烟','密集冲锋','rush'],
    ['青峡渡',1,'雷雨','交叉火力','marksman'],
    ['铸铁厂',2,'夜','装甲纵队','armor'],
    ['白桦哨所',3,'风雪','两翼包抄','flank'],
    ['烽火关',4,'火雨','全线决战','siege']
  ];
  const routes = ['正面接敌','左路迂回','右路迂回','中央突破','装甲试探','分兵突击','步枪压制','交替推进','急行冲锋','装甲决战'];
  // Tiles 0–8 are the original equipment sheet, 9–17 are field support, 18–26 are supply upgrades.
  const loot = [
    ['加强弹药','每发主武器伤害 +1',3,'普通'],
    ['铁丝网','绊停步兵，穿网时减速 35%',12,'稀有'],
    ['破片手榴弹','每波多 2 枚，爆炸伤害 +3',5,'普通'],
    ['沙袋工事','每波抵挡 40 点阵地伤害',13,'稀有'],
    ['备用弹箱','所有武器装填加快，耗时 −32%',7,'普通'],
    ['迫击炮组','每 4 秒向前锋连发 3 枚炮弹',10,'史诗'],
    ['侧翼机枪手','自动点射，优先拦截冲锋兵',9,'史诗'],
    ['坦克增援','炮塔跟踪装甲，每 5 秒开炮',11,'传奇'],
    ['地雷阵','每波布设 5 枚，敌军踩中引爆',14,'史诗'],
    ['扩容弹链','三种机枪弹容量 +50%',18,'普通'],
    ['抢修工具','每波修复 20 点，溢出转为防护',19,'普通'],
    ['速射簧','三种机枪射速 +20%',20,'普通'],
    ['高爆装药','手榴弹爆炸半径 +30%',21,'普通'],
    ['防弹钢盔','每次遭步兵射击少受 3 点伤害',22,'普通'],
    ['贯穿弹','机枪和狙击枪可穿透一名步兵',23,'稀有'],
    ['空袭电台','每波额外呼叫 1 次空袭',24,'稀有'],
    ['侦察望远镜','敌军瞄准多用 0.8 秒',25,'稀有'],
    ['燃烧瓶','手榴弹落点持续燃烧 3 秒',26,'稀有']
  ];
  // Each mission has three crates. Reserve fresh choices even for cards declined
  // earlier. A previously offered tank remains eligible until actually claimed.
  function offers(picks=[],random=Math.random,seen=[],previous=[]) {
    const roll=random();
    const available=loot.map((_,id)=>id).filter(id=>!picks.includes(id));
    function pool(tier) {
      const ids=available.filter(id=>loot[id][3]===tier);
      const fresh=ids.filter(id=>!seen.includes(id));
      return fresh.length ? fresh : ids;
    }
    function draw(ids) {
      const different=ids.filter(id=>!previous.includes(id));
      const choices=different.length ? different : ids;
      const id=choices[Math.floor(random()*choices.length)];
      ids.splice(ids.indexOf(id),1);
      return id;
    }
    const common=pool('普通'), rare=pool('稀有');
    const cards=[draw(common),draw(rare)];
    const bonus=roll<.02 ? pool('传奇') : roll<.12 ? pool('史诗') : [];
    cards.push(draw(bonus.length?bonus:common.concat(rare)));
    return cards;
  }
  // Practice resets after each pair. Keep the two original crew combinations.
  const drills=[[6,1,0],[5,3,2],[7,8,4],[6,1,0],[9,10,14],[11,13,15],[12,16,17],[2,4,3]];
  function drillOffers(index) {
    return drills[index%drills.length];
  }
  function readSupplies(data) {
    const saved=readSave(data);
    if (!saved.length) return [];
    const picks=JSON.parse(data).supplies;
    if (!Array.isArray(picks)) return [];
    return saved.map((_,i)=>Number.isInteger(picks[i]) && picks[i]>=0 && picks[i]<loot.length ? picks[i] : null);
  }
  // Required clear count, title, permanent effect, atlas tile.
  const perks = [
    [1,'轻机枪','射速快、换弹快，适合短点射',7],
    [1,'速装弹链','装填缩短至 1.4 秒',7],
    [3,'加长弹链','马克沁弹链扩至 90 发',7],
    [4,'火箭筒','单发破甲弹，适合对付装甲',5],
    [5,'空中支援','每波可呼叫 1 次全场空袭',1],
    [10,'穿甲弹','机枪对装甲额外造成 1 点伤害',3],
    [12,'狙击步枪','按住开镜，适合远距离点射',4],
    [15,'工兵班','波间修复 15 点耐久',2],
    [20,'M2 重机枪','大口径穿甲弹，对装甲额外造成 2 点伤害',3],
    [20,'速射机匣','机枪射速提高 25%',7],
    [25,'重机枪弹箱','M2 弹链扩至 45 发',7],
    [30,'榴弹补给','每波多带 1 枚手榴弹',5],
    [35,'狙击贯穿','狙击弹可再击中后方一名步兵，可叠加贯穿弹',4],
    [40,'阵地加固','每波增加 15 点沙袋防护',6],
    [45,'战防炮','单发直击装甲，大范围溅射',8],
    [50,'双机编队','每波空袭次数增至 2 次',1],
    [55,'装填手','火箭筒和战防炮装填时间缩短 18%',7],
    [60,'重型枪管','每发机枪子弹伤害增加 1 点',3],
    [65,'燃烧火箭弹','火箭弹爆炸后在落点留下 3 秒燃烧区',26],
    [70,'迫击炮组','每 7 秒自动炮击前锋',8],
    [75,'M2 贯穿弹','重机枪可再击中后方一名步兵，可叠加贯穿弹',23],
    [80,'强装药','手榴弹伤害增加 3 点',5],
    [85,'破甲弹改良','火箭筒和战防炮直击伤害增加 3 点',8],
    [90,'密集轰炸','每次空袭伤害翻倍',1],
    [95,'装甲护卫','末波必有坦克支援，已有坦克则每 3 秒开炮',11],
    [100,'老兵班组','重返任意关，装填时间缩短 20%',7]
  ];
  function mission(level) {
    const chapter = Math.floor((level-1)/10), index = (level-1)%10;
    const [name,terrain,weather,theme,mix] = fronts[chapter];
    const bonus = Math.floor((level-1)*.17) + (index===9 ? 4 : 0);
    const waves = [12+bonus,17+bonus+Math.floor(chapter*.6),23+bonus+chapter];
    return {level,chapter,index,name,terrain,weather,theme,mix,waves,route:routes[index]};
  }
  function lane(m,wave,id) {
    const i = (id*2 + m.level*5 + wave*3) % 9;
    const route = (m.index + wave) % 10;
    if (route===1 || route===2) return route===1 ? .08+i*.072 : .92-i*.072;
    if (route===3) return .23+i*.068;
    if (m.mix==='flank' || route===5) {
    const side=.1+((Math.floor(id/2)+m.level+wave)%4)*.108;
    return id%2 ? 1-side : side;
  }
    return .1+i*.1;
  }
  function rank(m,wave,id) {
    const boss = m.index===9 && wave===2;
    if (boss && id===0) return 'boss';
    const armor = m.mix==='armor' || m.mix==='siege';
    if (m.level>=5 && ((id===0 && (wave===2 || m.index===4 || armor)) ||
      (id>0 && (armor || m.level>=20) && id%(armor ? 9 : 14)===0))) return 'tank';
    const seed = id + wave*3 + m.level;
    if (m.level>=3 && seed%(m.mix==='marksman' || m.index===6 ? 4 : 9)===0) return 'sniper';
    if (m.level>=8 && seed%7===0) return 'heavy';
    if (m.level===1) return wave && id%4===2 ? 'rush' : 'rifle';
    return seed%(m.mix==='rush' || m.index===8 ? 3 : 5)===0 ? 'rush' : 'rifle';
  }
  function drop(level,wave) {
    // Preserve opening bonuses from campaigns saved before manual selection.
    return ((level-1)*5 + [0,2,3][wave] + Math.floor((level-1)/10)*2)%9;
  }
  function readSave(data) {
    try {
      const save=JSON.parse(data);
      if (save.v===1 && Array.isArray(save.stars) && save.stars.length<=100 &&
          save.stars.every(n=>Number.isInteger(n) && n>=1 && n<=3)) return save.stars;
    } catch (err) { /* empty or invalid slot */ }
    return [];
  }
  function award(stars,level,hp) {
    if (level>stars.length+1 || level<1 || level>100) return;
    const rating=1+Number(hp>=50)+Number(hp>=90);
    stars[level-1]=Math.max(stars[level-1]||0,rating);
    return rating;
  }
  return {fronts,routes,perks,loot,mission,lane,rank,drop,offers,drillOffers,readSupplies,readSave,award};
})();
if (typeof module!=='undefined') module.exports=Campaign;
