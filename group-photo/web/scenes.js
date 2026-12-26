'use strict';

// Two photographs supply the headwear, expression and prop in each strip.
// Exposure numbers use three bits (4 = alternate headwear, 2 = closed eyes,
// 1 = alternate prop). Each level has its own constraints and available shots.
const amount = (shots, key) => shots.filter(s => s[key]).length;
const closedCount = (s, n) => count(amount(s, 'closed'), n);
const headCount = (s, n) => count(amount(s, 'head'), n);
const propCount = (s, n) => count(amount(s, 'prop'), n);
const same = (s, a, b) => check(s.every(x => x[a] === x[b]));
const openEyes = ['eye', '全员睁眼', eyes, '有人眨眼啦，挑张大家都睁眼的。'];

const scenes = [
  {
    name:'樱花野餐', caption:'草莓给你，春天也给你。',
    success:[1, '找到拿青苹果的白花仙子啦！'],
    hint:'一颗青苹果，给唯一戴白花的人',
    props:['粉花','白花','草莓','青苹果'], split:51,
    rules:[openEyes,
      [16,'一颗苹果',s => propCount(s,1),'篮子里只有一颗青苹果，其他人都拿草莓。'],
      [17,'花果配对',s => same(s,'head','prop'),'戴白花的拿苹果，戴粉花的拿草莓。']]
  },
  {
    name:'海边冰淇淋', caption:'浪花还没上岸，冰淇淋先化了。',
    success:[2,'三种口味都拍到了，快给我尝一口！'],
    hint:'两顶草帽，粉、白、绿三种口味不重样',
    props:['戴草帽','没戴帽',['草莓','香草','薄荷'],['薄荷','草莓','香草']], split:51,
    rules:[openEyes,
      [18,'两顶草帽',s => count(3-amount(s,'head'),2),'只有两顶草帽，留一人吹海风吧。'],
      [19,'三种口味',s => count(new Set(s.map(x => x.item)).size,3),'再看一眼冰淇淋球，有两个人撞口味啦。']]
  },
  {
    name:'向日葵花田', caption:'听说一直看着太阳，就会长成花。',
    success:[0,'绿头巾配向日葵，今天的穿搭我给满分。'],
    hint:'两条绿头巾配黄花，红头巾配粉花',
    props:['绿头巾','红头巾','黄花','粉花'], split:50,
    rules:[['eye','一起闭眼',s => closedCount(s,3),'阳光好刺眼！挑一张我们都闭眼晒太阳的。'],
      [21,'两条绿巾',s => count(3-amount(s,'head'),2),'说好两条绿头巾，一条红头巾的。'],
      [20,'巾花配对',s => same(s,'head','prop'),'红头巾拿粉花，绿头巾拿向日葵。']]
  },
  {
    name:'秋日露营', caption:'烤糊的那串，留给今天的摄影师。',
    success:[2,'还好拍了照，不然没人承认烤糊了。'],
    hint:'两顶橙帽，只有烤焦那串的主人闭眼',
    props:['没戴帽','橙帽','金黄棉花糖','烤焦棉花糖'], split:48,
    rules:[[23,'两顶橙帽',s => headCount(s,2),'营地只剩两顶橙帽，别给每个人都戴上。'],
      [22,'一串烤焦',s => propCount(s,1),'就一串变黑了，另外两串还金灿灿的。'],
      ['eye','心虚闭眼',s => same(s,'closed','prop'),'只有烤焦棉花糖的人心虚闭眼了。']]
  },
  {
    name:'灯火夜市', caption:'红灯笼下，一人一份好彩头。',
    success:[1,'唯一的橘子找到了，今晚大吉大利！'],
    hint:'中间拿橘子，两边拿糖葫芦，发饰只留一件',
    props:['红发饰','没戴发饰','糖葫芦','橘子'], split:56,
    rules:[openEyes,
      [17,'一个发饰',s => count(3-amount(s,'head'),1),'只买了一个红发饰，小花、簪子和蝴蝶结都算。'],
      [24,'橘子居中',s => check(!s[0].prop && s[1].prop && !s[2].prop),'阿梨拿橘子，左右两人都拿糖葫芦。']]
  },
  {
    name:'奶茶小分队', caption:'今天的快乐，少冰，三分糖。',
    success:[0,'两杯抹茶，一杯原味。这次总算没拿错。'],
    hint:'两位戴帽店员喝抹茶，顾客喝原味',
    props:['绿帽','没戴帽','原味','抹茶'], split:54,
    rules:[openEyes,
      [26,'两位店员',s => count(3-amount(s,'head'),2),'戴绿帽才是店员，今天只有两个人值班。'],
      [25,'拿对奶茶',s => check(s.every(x => x.head !== x.prop)),'绿帽配绿色抹茶，没戴帽的拿棕色原味。']]
  },
  {
    name:'星光音乐节', caption:'今晚最亮的星星，在我们手里。',
    success:[2,'小兔子和小猫咪都找到自己的应援灯了。'],
    hint:'兔耳举爱心，猫耳举星星，两颗星星分开站',
    props:['兔耳','猫耳','爱心灯','星星灯'], split:59,
    rules:[['eye','中间闭眼',s => check(!s[0].closed && s[1].closed && !s[2].closed),'中间闭眼唱副歌，左右看镜头。'],
      [28,'星星两侧',s => check(s[0].prop && !s[1].prop && s[2].prop),'两颗星星站两边，中间留给爱心灯。'],
      [27,'应援配对',s => same(s,'head','prop'),'粉兔耳举爱心，蓝猫耳举星星。']]
  },
  {
    name:'面包出炉啦', caption:'今天起，早餐有了固定搭子。',
    success:[1,'店长拿牛角包，两个试吃员拿甜甜圈。开吃！'],
    hint:'一顶厨师帽，戴帽拿牛角包，其余拿甜甜圈',
    props:['厨师帽','没戴帽','牛角包','甜甜圈'], split:58,
    rules:[openEyes,
      [18,'一位主厨',s => count(3-amount(s,'head'),1),'只有一位主厨戴了白色厨师帽。'],
      [29,'主厨拿包',s => same(s,'head','prop'),'厨师拿牛角包，两个试吃员拿粉色甜甜圈。']]
  },
  {
    name:'初雪热可可', caption:'手心是热的，鼻尖是凉的。',
    success:[0,'快跑！她俩捏好雪球了！'],
    hint:'两颗雪球夹一杯可可，只有喝可可的人戴耳罩',
    props:['毛线帽','耳罩','热可可','雪球'], split:58,
    rules:[openEyes,
      [23,'一副耳罩',s => headCount(s,1),'一人戴白色耳罩，其他两人戴毛线帽。'],
      [25,'可可居中',s => check(s[0].prop && !s[1].prop && s[2].prop && s[1].head),'中间戴耳罩捧红杯，两边的人都拿雪球。']]
  },
  {
    name:'月光睡衣趴', caption:'最先睡着的，果然还是橘子。',
    success:[1,'小点声，橘子已经打起小呼噜了。'],
    hint:'只有抱橘子的人闭眼戴眼罩，另两位抱熊',
    props:['猫耳','眼罩','小熊','橘子'], split:56,
    rules:[['cat','一只橘子',s => propCount(s,1),'又数错啦，橘子只有一只，另外两只都是熊。'],
      [30,'抱熊睁眼',s => same(s,'closed','prop'),'抱猫的闭眼，抱小熊的都睁眼。'],
      [27,'猫耳配熊',s => same(s,'head','prop'),'抱猫的戴粉眼罩，抱熊的戴猫耳。']]
  },
  {
    name:'跨年烟花夜', caption:'明年这时候，还要和你们一起倒数。',
    success:[2,'三、二、一！新年快乐，下次合照再叫上橘子！'],
    hint:'唯一的皇冠给许愿的人，其他人睁眼点烟花',
    props:['皇冠','没戴皇冠','点亮烟花','熄灭烟花'], split:54,
    rules:[[31,'一顶皇冠',s => count(3-amount(s,'head'),1),'今晚只有一个人抢到了许愿皇冠。'],
      [5,'戴冠许愿',s => check(s.every(x => x.head !== x.closed)),'只有戴皇冠的人闭眼许愿，另外两人看镜头。'],
      [28,'睁眼点亮',s => same(s,'closed','prop'),'许愿的人拿熄灭的棒子，睁眼的两人举亮着的烟花。']]
  }
];

function exposure(scene, person, number) {
  const head = Boolean(number & 4);
  const closed = Boolean(number & 2);
  const prop = Boolean(number & 1);
  const art = scene.cover;
  const alt = art + 'b';
  const patches = [];
  if (head) patches.push([alt, 0, scene.split]);
  if (closed !== head) {
    const center = scene.eyeLine[person];
    const centerX = [70, 52, 37][person];
    patches.push([closed ? alt : art, center-4, center+4, centerX]);
  }
  if (prop) patches.push([alt, scene.split, 100]);
  const obj = scene.props[prop ? 3 : 2];
  const item = Array.isArray(obj) ? obj[person] : obj;
  return {art, patches, head, closed, prop, item,
    description:[scene.props[Number(head)], closed ? '闭眼' : '睁眼', item]};
}

function addScene(scene, number, eyeLine, choices) {
  scene.cover = 's' + number;
  scene.eyeLine = eyeLine;
  scene.shots = choices.map((row, i) => Array.from(row, bit => exposure(scene, i, Number(bit))));
  scene.goals = scene.rules.map(rule => rule.slice(0, 2));
  scene.judge = shots => scene.rules.map(rule => rule[2](shots));
  scene.feedback = shots => {
    const index = scene.judge(shots).findIndex(mark => mark !== '✓');
    return [index, scene.rules[index][3]];
  };
  levels.push(scene);
}

// Selected exposures, left to right in A–E order.
addScene(scenes[0], 5, [32, 33, 32], ['5170', '3452', '0457']);
addScene(scenes[1], 6, [33, 34, 33], ['0152', '7305', '1506']);
addScene(scenes[2], 7, [30, 31, 30], ['4732', '0172', '7304']);
addScene(scenes[3], 8, [30, 31, 30], ['4053', '6543', '7106']);
addScene(scenes[4], 9, [35, 36, 35], ['10437', '70125', '05167']);
addScene(scenes[5], 10, [35, 36, 35], ['42715', '35042', '01453']);
addScene(scenes[6], 11, [37, 38, 37], ['07156', '06172', '05174']);
addScene(scenes[7], 12, [36, 37, 36], ['07541', '14503', '06123']);
addScene(scenes[8], 13, [36, 37, 36], ['05127', '61504', '31045']);
addScene(scenes[9], 14, [35, 36, 35], ['46375', '51073', '47102']);
addScene(scenes[10], 15, [36, 37, 36], ['54321', '60123', '43576']);
