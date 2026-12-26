'use strict';

const titles = [
  '周末赖床', '今天毕业', '生日愿望', '小小花童', '樱花落鼻尖',
  '海风吹吹', '蝴蝶来信', '枫叶帐篷', '大橘大利', '橘子茶铺',
  '前排应援', '面包师傅', '初雪脚印', '抱熊入梦', '烟花倒数'
];
const captions = [
  '沙发归我，周末也归我。', '主修晒太阳，今天满分毕业。', '今年的愿望，是多一份罐头。',
  '捧花交给你，领结留给我。', '篮子里最甜的那颗，叫橘子。', '海浪追不上我的小脚印。',
  '别动，鼻尖停了一只蝴蝶。', '帐篷外面，秋天正好。', '人间灯火里，有一只小橘子。',
  '今日特调，一杯呼噜。', '唱到最后一首，我也要喵。', '第一炉面包，和我一个颜色。',
  '小爪印，是我写给冬天的信。', '把今天的好梦分给小熊一半。', '新的一年，继续一起看烟花。'
];
const unlocked = [];
const portraitArt = [];
const rolls = [];
const groupSize = 5;
const pageCount = Math.ceil(levels.length / groupSize);
let catsMode = false;
let page = 0;
const storageKey = 'group-photo:v1';
const api = window.xhs && window.xhs.miniTool;

async function clientVersion() {
  function read(opts) {
    const n = opts && opts.miniToolEnv && opts.miniToolEnv.buildVersion;
    return /^[1-9]\d{6,}$/.test(String(n)) && Number.isSafeInteger(Number(n))
      ? Math.floor(Number(n) / 1000) : null;
  }
  const version = read(window.xhs && window.xhs.launchOptions);
  if (version || !api || !api.getLaunchOptions) return version;
  try { return read(await api.getLaunchOptions()); } catch (err) { return null; }
}

const client = clientVersion();
async function restoreProgress() {
  if (!api || !api.getStorage || !api.setStorage || await client < 9460) return false;
  try {
    const res = await api.getStorage({key:storageKey});
    const record = JSON.parse(res.data || '[]');
    // The original release saved only an array of four solutions.
    const data = Array.isArray(record) ? record : record && record.album;
    levels.forEach((scene, i) => {
      const row = data && data[i];
      if (Array.isArray(row) && row.length === 3 &&
          row.every((v, j) => Number.isInteger(v) && scene.shots[j][v]) &&
          evaluate(scene, row).won) album[i] = row;
    });
    const order = record && Array.isArray(record.order) ? record.order : [];
    const combined = order.concat(unlocked, levels.map((_, i) => i));
    unlocked.length = 0;
    combined.forEach(i => {
      if (Number.isInteger(i) && album[i] && !unlocked.includes(i)) unlocked.push(i);
    });
    updateProgress();
    if (finished) showReward(false);
    if (!$('#album').hidden) renderAlbum();
    return true;
  } catch (err) {
    return false;
  }
}

function saveProgress() {
  storage = storage.then(async available => {
    if (!available) return false;
    try {
      await api.setStorage({key:storageKey, data:JSON.stringify({album, order:unlocked})});
      return true;
    } catch (err) {
      $('#memory').hidden = false;
      return false;
    }
  });
}

// Load one sheet at a time. Embedded WebP data keeps exported canvases readable
// even when the whole game is opened directly from a local file.
function portrait(i) {
  const roll = Math.floor(i / groupSize);
  if (!rolls[roll]) {
    rolls[roll] = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './art/roll' + roll + '.js';
      script.onload = resolve;
      script.onerror = () => {
        rolls[roll] = null;
        reject(new Error('写真加载失败'));
      };
      document.head.appendChild(script);
    });
  }
  return rolls[roll].then(() => portraitArt[i]);
}

function updateProgress() {
  $('#progress').textContent = '已通关 ' + unlocked.length + ' / ' + levels.length;
  $('#meter').textContent = '';
  levels.forEach((_, i) => {
    const part = document.createElement('i');
    if (i < unlocked.length) part.className = 'done';
    $('#meter').appendChild(part);
  });
  $('#kittyBook').classList.toggle('ready', unlocked.length > 0);
}

function showReward(fresh) {
  const button = $('#reward');
  const i = current;
  button.hidden = false;
  button.classList.toggle('fresh', fresh);
  const bonus = (unlocked.indexOf(i) + 1) % groupSize === 0;
  $('#reward span').textContent = bonus ? '橘子写真 + 五张拼贴' :
    (fresh ? '解锁写真 · ' : '橘子写真 · ') + titles[i];
  const img = $('#reward img');
  img.src = './art/cat.webp';
  portrait(i).then(url => { if (i === current) img.src = url; }).catch(() => {});
}

function openAlbum(cats, index = current) {
  columns.forEach(col => col.cancel());
  if (!finished) goals();
  $('#play').hidden = $('#studio').hidden = true;
  $('#album').hidden = false;
  catsMode = cats;
  page = Math.floor(index / groupSize);
  renderAlbum();
}

function closeAlbum() {
  $('#album').hidden = true;
  $('#play').hidden = false;
}

function albumPhoto(item, i) {
  const saved = album[i];
  const scene = levels[i];
  const frame = document.createElement('span');
  frame.className = 'thumbnail';
  item.appendChild(frame);
  if (saved) item.className = 'collected';
  if (catsMode) {
    if (saved) {
      const img = document.createElement('img');
      img.alt = titles[i];
      frame.appendChild(img);
      portrait(i).then(url => { img.src = url; }).catch(() => { img.alt = '点按重试'; });
    } else {
      item.className = 'locked';
    }
    item.appendChild(document.createTextNode(saved ? titles[i] : '挑战第 ' + (i + 1) + ' 关'));
    item.addEventListener('click', () => saved ? openStudio(i, false) : start(i));
    return;
  }
  const preview = saved || [0, 1, 2];
  preview.forEach((choice, j) => {
    const strip = document.createElement('span');
    strip.style.setProperty('--x', (j * 50) + '%');
    paint(strip, scene.shots[j][choice]);
    frame.appendChild(strip);
  });
  item.appendChild(document.createTextNode((i + 1) + ' ' + scene.name));
  item.setAttribute('aria-label', (saved ? '回看' : '挑战') + scene.name);
  item.addEventListener('click', () => {
    if (i === current && !saved) closeAlbum();
    else start(i, saved);
  });
}

function renderAlbum() {
  $('#puzzles').setAttribute('aria-pressed', String(!catsMode));
  $('#portraits').setAttribute('aria-pressed', String(catsMode));
  $('#albumHint').textContent = catsMode ? '每关一张写真，任集五张解锁一张拼贴' :
    (unlocked.length === levels.length ? '合照全部集齐啦，点照片回看' : '点照片选关，通关后可回看');
  const prints = $('#prints');
  prints.textContent = '';
  const target = (page + 1) * groupSize;
  for (let i = page * groupSize; i < Math.min(target, levels.length); i++) {
    const item = document.createElement('button');
    albumPhoto(item, i);
    prints.appendChild(item);
  }
  const extra = document.createElement('button');
  extra.className = 'poster';
  const tile = document.createElement('span');
  tile.className = 'thumbnail';
  const remaining = Math.max(0, target - unlocked.length);
  const number = document.createElement('strong');
  number.textContent = catsMode ? Math.min(unlocked.length, target) + ' / ' + target :
    unlocked.length + ' / ' + levels.length;
  tile.appendChild(number);
  tile.appendChild(document.createTextNode(catsMode ? '拼贴 第 ' + (page + 1) + ' 辑' : '橘子写真集'));
  extra.appendChild(tile);
  extra.appendChild(document.createTextNode(!catsMode ? '查看写真 ›' :
    remaining === 0 ? '查看拼贴 ›' : '再过 ' + remaining + ' 关'));
  extra.addEventListener('click', () => {
    if (!catsMode) {
      catsMode = true;
      renderAlbum();
    } else if (!remaining) openStudio(page, true);
    else start(album.findIndex(x => !x));
  });
  prints.appendChild(extra);
  $('#pages span').textContent = (page + 1) + ' / ' + pageCount;
  $('#pages button:first-child').disabled = page === 0;
  $('#pages button:last-child').disabled = page === pageCount - 1;
}

$('#back').addEventListener('click', closeAlbum);
$('#puzzles').addEventListener('click', () => { catsMode = false; renderAlbum(); });
$('#portraits').addEventListener('click', () => { catsMode = true; renderAlbum(); });
$('#reward').addEventListener('click', () => openStudio(current, false));
document.querySelectorAll('#pages button').forEach((button, i) => {
  button.addEventListener('click', () => {
    page += i ? 1 : -1;
    renderAlbum();
  });
});

let storage = restoreProgress().then(available => {
  $('#memory').hidden = available;
  return available;
});
updateProgress();
start(0);
