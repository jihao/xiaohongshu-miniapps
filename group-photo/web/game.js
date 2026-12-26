'use strict';

const $ = selector => document.querySelector(selector);
const game = $('main');
const picks = [0, 1, 2];
const letters = 'ABCDE';
let current = 0;
let level = levels[0];
const album = levels.map(() => null);
const columns = [];
let finished = false;
let replyTimer;

function fit() {
  const body = getComputedStyle(document.body);
  const width = window.innerWidth;
  const height = window.innerHeight - parseFloat(body.paddingTop) - parseFloat(body.paddingBottom);
  game.style.fontSize = Math.min(20, width / 25, Math.max(11.6, height / 48.5)) + 'px';
}
window.addEventListener('resize', fit);
fit();

function bindGestures(i, button, track) {
  let start;
  let offset = 0;
  function down(y) {
    if (finished) return;
    start = y;
    offset = 0;
    track.style.transition = 'none';
  }
  function drag(y) {
    if (start === undefined) return;
    const limit = button.clientHeight;
    offset = Math.min(limit, Math.max(-limit, y - start));
    track.style.transform = 'translateY(' + offset + 'px)';
  }
  function end(cancel) {
    if (start === undefined) return;
    start = undefined;
    const step = cancel ? 0 : offset < -18 ? 1 : offset > 18 ? -1 : Math.abs(offset) < 6 ? 1 : 0;
    move(i, step, offset);
  }
  columns[i].cancel = () => { start = undefined; track.style.transform = 'translateY(0)'; };
  if (window.PointerEvent && button.setPointerCapture) {
    button.addEventListener('pointerdown', e => {
      if (finished || !e.isPrimary || e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      down(e.clientY);
    });
    button.addEventListener('pointermove', e => { if (e.isPrimary) drag(e.clientY); });
    button.addEventListener('pointerup', e => {
      if (e.isPrimary) { drag(e.clientY); end(false); }
    });
    button.addEventListener('lostpointercapture', () => end(true));
  } else {
    button.addEventListener('touchstart', e => down(e.touches[0].clientY));
    button.addEventListener('touchmove', e => drag(e.touches[0].clientY));
    button.addEventListener('touchend', () => end(false));
    button.addEventListener('touchcancel', () => end(true));
  }
  button.addEventListener('click', e => {
    if (!e.detail || (!window.PointerEvent && !('ontouchstart' in window))) move(i, 1, 0);
  });
  button.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      move(i, e.key === 'ArrowUp' ? 1 : -1, 0);
    }
  });
}

names.forEach((person, i) => {
  const button = document.createElement('button');
  button.className = 'column';
  button.style.setProperty('--x', (i * 50) + '%');
  const track = document.createElement('span');
  track.className = 'track';
  for (let j = 0; j < 3; j++) track.appendChild(document.createElement('span'));
  button.appendChild(track);
  $('#photo').appendChild(button);

  const pair = document.createElement('div');
  pair.className = 'choice';
  const label = document.createElement('span');
  [1, -1].forEach(step => {
    const arrow = document.createElement('button');
    arrow.setAttribute('aria-label', person + (step > 0 ? '向上切换' : '向下切换'));
    arrow.addEventListener('click', () => move(i, step, 0));
    pair.appendChild(arrow);
    if (step > 0) pair.appendChild(label);
  });
  $('#controls').appendChild(pair);
  columns.push({button, track, label});
  bindGestures(i, button, track);
});

function imageURL(art) {
  return 'url("./art/' + art + '.webp")';
}

function paint(el, shot) {
  el.className = 'slide';
  el.style.backgroundImage = imageURL(shot.art);
  el.textContent = '';
  shot.patches.forEach(([art, top, end, centerX]) => {
    const band = document.createElement('span');
    const mask = centerX === undefined ? 'inset(' + top + '% 0 ' + (100 - end) + '% 0)' :
      'ellipse(34% 6.3% at ' + centerX + '% ' + ((top + end) / 2) + '%)';
    band.style.webkitClipPath = mask;
    band.style.clipPath = mask;
    band.style.backgroundImage = imageURL(art);
    el.appendChild(band);
  });
}

function renderColumn(i) {
  const {track, label, button} = columns[i];
  const shots = level.shots[i];
  const shot = shots[picks[i]];
  label.textContent = letters[picks[i]];
  button.setAttribute('aria-label', [names[i], '原片' + label.textContent]
    .concat(shot.description).filter(Boolean).join('，'));
  [-1, 0, 1].forEach((delta, j) => {
    const slide = track.children[j];
    paint(slide, shots[(picks[i] + delta + shots.length) % shots.length]);
    slide.style.top = (delta * 100) + '%';
    slide.style.bottom = (-delta * 100) + '%';
  });
}

function buildGoals() {
  $('#goals').textContent = '';
  level.goals.forEach(([icon, title]) => {
    const goal = document.createElement('div');
    const art = document.createElement('span');
    art.className = 'icon';
    if (typeof icon === 'number') {
      const size = icon >= 16 ? 4 : 3;
      const cell = icon >= 16 ? icon - 16 : icon;
      art.className += icon >= 16 ? ' object' : ' sticker';
      art.style.backgroundPosition = (cell % size) * 100 / (size - 1) + '% ' +
        Math.floor(cell / size) * 100 / (size - 1) + '%';
    } else {
      art.style.backgroundImage = imageURL(icon);
    }
    goal.appendChild(art);
    goal.appendChild(document.createTextNode(title));
    goal.appendChild(document.createElement('b'));
    $('#goals').appendChild(goal);
  });
}

function goals() {
  clearTimeout(replyTimer);
  $('#reply').hidden = true;
  $('#goals').hidden = $('#hint').hidden = false;
  const {marks} = evaluate(level, picks);
  document.querySelectorAll('#goals b').forEach((el, i) => {
    el.textContent = marks[i];
    el.className = marks[i] === '✓' ? 'ok' : '';
  });
}

function move(i, step, offset) {
  if (finished) return;
  const {track} = columns[i];
  const length = level.shots[i].length;
  picks[i] = (picks[i] + step + length) % length;
  renderColumn(i);
  track.style.transition = 'none';
  track.style.transform = 'translateY(' + (step * track.clientHeight + offset) + 'px)';
  track.getBoundingClientRect();
  track.style.transition = 'transform .23s cubic-bezier(.2,.75,.25,1)';
  track.style.transform = 'translateY(0)';
  goals();
}

function start(index, saved) {
  current = index;
  level = levels[index];
  finished = false;
  game.classList.remove('won');
  $('#studio').hidden = $('#reward').hidden = $('#album').hidden = true;
  $('#play').hidden = false;
  document.title = '这张能发吗？ · ' + level.name;
  $('#play h2').textContent = '第 ' + (index + 1) + ' 关 · ' + level.name;
  $('.caption').textContent = level.caption;
  $('#hint').textContent = level.hint;
  $('#send span').textContent = '发到闺蜜群';
  $('#reset').setAttribute('aria-label', '重新开始');
  $('#photo').style.backgroundImage = '';
  buildGoals();
  columns.forEach((col, i) => {
    col.cancel();
    col.track.style.transition = 'none';
    col.button.disabled = false;
    picks[i] = saved ? saved[i] : i;
    renderColumn(i);
  });
  goals();
  if (saved) submit();
}

function submit() {
  clearTimeout(replyTimer);
  columns.forEach(col => col.cancel());
  const {won, reply} = evaluate(level, picks);
  const [who, text] = reply;
  $('#avatar').style.backgroundImage = imageURL(level.cover);
  $('#avatar').style.backgroundPosition = [11, 51, 93][who] + '% ' + (current === 1 ? 41 : 25) + '%';
  $('#reply strong').textContent = '闺蜜群 · ' + names[who];
  $('#reply p').textContent = text;
  $('#hint').hidden = $('#goals').hidden = true;
  $('#reply').hidden = false;
  if (!won) {
    replyTimer = setTimeout(goals, 3300);
    return;
  }
  finished = true;
  columns.forEach(col => { col.button.disabled = true; });
  $('#photo').style.backgroundImage = imageURL(current === 0 ? 'low' : level.cover);
  game.classList.add('won');
  $('#play h2').textContent = '通关啦 · ' + level.name;
  $('#reset').setAttribute('aria-label', '重玩本关');
  $('#send span').textContent = current + 1 < levels.length ? '下一关' : '查看相册';
  const firstWin = !album[current];
  if (firstWin) {
    album[current] = picks.slice();
    unlocked.push(current);
    saveProgress();
  }
  updateProgress();
  showReward(firstWin);
}

$('#reset').addEventListener('click', () => start(current));
$('#choose').addEventListener('click', () => openAlbum(false));
$('#kittyBook').addEventListener('click', () => openAlbum(true));
$('#send').addEventListener('click', () => {
  if (!finished) submit();
  else if (current + 1 < levels.length) start(current + 1);
  else openAlbum(true);
});
