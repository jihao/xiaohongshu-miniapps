'use strict';

const names = ['小满', '阿梨', '夏夏'];

// Each patch is a band from a second exposure, in percent from the top.
// Keep the visible artwork and the corresponding rule together.
function home(art, pose, closed) {
  const cat = art === 'cats';
  const patches = closed && art !== 'blink' ? [['blink', 0, 40]] : [];
  return {art, patches, closed, cat, pose, description:
    [closed ? '闭眼' : '睁眼', pose ? pose + '位比心' : '剪刀手', cat ? '有猫' : '无猫']};
}

function graduate(i, swapped, closed, missing) {
  const color = (swapped ? '蓝红黄' : '红黄蓝')[i];
  const patches = [];
  if (swapped) patches.push(['grad2', 0, 30]);
  if (closed) patches.push(['grad2', 33, 48]);
  if (missing) patches.push(['grad2', 56, 100]);
  return {art: 'grad', patches, color, closed, missing, description:
    [color + '色帽穗', closed ? '闭眼' : '睁眼', missing ? '空手' : '拿证书']};
}

function party(i, pose, lit, cut) {
  const middle = i === 1;
  const wish = pose === 'wish';
  const bite = pose === 'bite';
  const patches = [];
  if (wish) patches.push(['party2', 0, 46]);
  if (bite) patches.push(['party2', 0, 55]);
  if (!lit) patches.push(['party2', 55, 76]);
  if (cut) patches.push(['party2', 76, 100]);
  const face = middle ? (wish ? '闭眼许愿' : '睁眼') : (bite ? '叉上有蛋糕' : '空叉');
  return {art: 'party', patches, wish, bite, lit, cut, description:
    [face, lit ? '蜡烛亮着' : '蜡烛熄灭', middle ? (cut ? '缺一块' : '蛋糕完整') : '']};
}

function wedding(i, pose, closed) {
  const linked = pose !== 'apart';
  const cat = pose === 'cat';
  const bouquet = i === 1 ? pose === 'link' : !linked;
  const patches = [];
  if (closed) patches.push(['wedding2', 0, 43]);
  if (!linked) patches.push(['wedding2', 43, 100]);
  return {art: cat ? 'wedding3' : 'wedding', patches, closed, linked, cat, bouquet,
    description: [closed ? '闭眼' : '睁眼', linked ? '挽手' : '松手',
      cat ? '抱着橘子' : bouquet ? '拿捧花' : '空手']};
}

function count(n, target) {
  return n === target ? '✓' : n + '/' + target;
}
function check(flag) {
  return flag ? '✓' : '×';
}
function eyes(shots) {
  return count(shots.filter(s => !s.closed).length, 3);
}

const levels = [
  {
    name: '周末小聚照', cover: 'cats',
    hint: '上下滑动照片，切换每个人的原片',
    caption: '三个人，一只猫，刚刚好的周末。',
    success: [1, '就发这张！下周末还来我这儿吃火锅吧。'],
    goals: [['eye', '全员睁眼'], ['heart', '比心成功'], ['cat', '只有一只猫']],
    shots: [
      [home('cats', '高'), home('low', '低'), home('low', '低', true)],
      [home('blink', '高', true), home('cats', '高'), home('low', '低')],
      [home('low'), home('blink', null, true), home('cats')]
    ],
    judge(s) {
      const cats = s.filter(x => x.cat).length;
      return [eyes(s), check(s[0].pose === s[1].pose), count(cats, 1)];
    },
    feedback(s) {
      const cats = s.filter(x => x.cat).length;
      if (cats === 3) return [1, '等一下，咱家什么时候养了三只猫？'];
      const blink = s.findIndex(x => x.closed);
      if (blink !== -1) return [blink, '我闭眼啦！给我换一张睁眼的嘛。'];
      if (s[0].pose !== s[1].pose) return [0, '阿梨，咱俩的半颗心离得有点远啊！'];
      if (cats === 0) return [2, '橘子呢？说好带上它一起拍的！'];
      return [2, '橘子还有个双胞胎？那我抱走一只啦。'];
    }
  },
  {
    name: '毕业纪念照', cover: 'grad',
    hint: '帽子抛乱了，红、黄、蓝帽穗各找一顶',
    caption: '帽子飞得再高，也要记得常见面。',
    success: [0, '这次三顶帽子都在！快去草坪上捡回来！'],
    goals: [['eye', '全员睁眼'], [1, '证书齐全'], [0, '三色帽穗']],
    shots: [
      [graduate(0, true), graduate(0, false, true), graduate(0, false)],
      [graduate(1, false), graduate(1, true, false, true), graduate(1, true, true)],
      [graduate(2, false), graduate(2, true), graduate(2, false, false, true)]
    ],
    judge(s) {
      return [eyes(s), count(s.filter(x => !x.missing).length, 3),
        count(new Set(s.map(x => x.color)).size, 3)];
    },
    feedback(s) {
      const blink = s.findIndex(x => x.closed);
      if (blink !== -1) return [blink, '光顾着躲帽子了，换一张我睁眼的吧。'];
      const missing = s.findIndex(x => x.missing);
      if (missing !== -1) return [missing, '我手里怎么空了？快把毕业证给我拼回来！'];
      const absent = ['红', '黄', '蓝'].find(color => !s.some(x => x.color === color));
      return [1, absent + '帽穗那顶飞去哪儿了？再翻翻原片。'];
    }
  },
  {
    name: '闺蜜生日会', cover: 'party',
    hint: '寿星闭眼许愿，蜡烛都要亮，谁也别偷吃',
    caption: '有个愿望，年年都和你们一起许。',
    success: [1, '许好啦！第一块给举了半天叉子的小满。'],
    goals: [[5, '闭眼许愿'], [4, '点亮蜡烛'], [3, '蛋糕没动']],
    shots: [
      [party(0, 'bite', true), party(0, 'wait', false), party(0, 'bite', false), party(0, 'wait', true)],
      [party(1, 'wish', false), party(1, 'look', true, true), party(1, 'wish', true), party(1, 'look', true)],
      [party(2, 'wait', false), party(2, 'wait', true), party(2, 'bite', true), party(2, 'bite', false)]
    ],
    judge(s) {
      return [check(s[1].wish), count(s.filter(x => x.lit).length, 3),
        check(!s.some(x => x.bite || x.cut))];
    },
    feedback(s) {
      if (s[0].bite || s[2].bite) return [1, names[s[0].bite ? 0 : 2] + '，你鼻尖的奶油出卖你啦！看看叉子。'];
      if (s[1].cut) return [0, '蛋糕中间怎么少了一大块？还没到切蛋糕的时候呢。'];
      if (!s[1].wish) return [1, '要我闭眼许愿的那一张！'];
      return [2, '还有蜡烛冒着烟，找找吹蜡烛之前的照片。'];
    }
  },
  {
    name: '伴娘团合影', cover: 'wedding',
    hint: '两边挽好新娘，捧花全场只有一束',
    caption: '从帮你挑裙子，到陪你穿上婚纱。',
    success: [1, '就这张！抱橘子那张也帮我留着。'],
    goals: [['eye', '全员睁眼'], [6, '两边挽手'], [7, '一束捧花']],
    shots: [
      [wedding(0, 'apart'), wedding(0, 'link', true), wedding(0, 'link'), wedding(0, 'apart', true)],
      [wedding(1, 'apart'), wedding(1, 'cat'), wedding(1, 'link', true), wedding(1, 'link')],
      [wedding(2, 'link', true), wedding(2, 'apart', true), wedding(2, 'apart'), wedding(2, 'link')]
    ],
    judge(s) {
      const arms = s[1].linked ? Number(s[0].linked) + Number(s[2].linked) : 0;
      return [eyes(s), count(arms, 2), count(s.filter(x => x.bouquet).length, 1)];
    },
    feedback(s) {
      const blink = s.findIndex(x => x.closed);
      if (blink !== -1) return [blink, '我刚好眨眼了，想留一张看镜头的！'];
      if (s[1].cat) return [1, '橘子是来当花童的，怎么把我的捧花换走了？'];
      if (!s[1].linked) return [1, '我还没挽好你们呢，换一张我伸出手臂的。'];
      return [s[0].linked ? 2 : 0, '捧花交给新娘，我就能腾出手挽她了。'];
    }
  }
];

function evaluate(level, picks) {
  const strips = picks.map((index, i) => level.shots[i][index]);
  const marks = level.judge(strips);
  const won = marks.every(mark => mark === '✓');
  return {marks, won, reply: won ? level.success : level.feedback(strips)};
}
