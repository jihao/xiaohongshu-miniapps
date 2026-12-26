(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  // The host reports button rectangles in viewport coordinates, including the status bar.
  function applyWindow(info) {
    if (!info || !info.safeArea) return;
    const buttons = info.menuButtons || {};
    const visible = r => r && r.width > 0 && r.height > 0;
    const cap = visible(buttons.capsule) ? buttons.capsule : null;
    const rects = cap ? [cap] : [buttons.me, buttons.back, buttons.share].filter(visible);
    const safe = info.safeArea;
    const top = rects.reduce((v,r) => Math.max(v,r.bottom), safe.top);
    const root = document.documentElement.style;
    root.setProperty('--top',top+'px');
    if (info.windowHeight >= safe.bottom) {
      root.setProperty('--bottom',(info.windowHeight-safe.bottom)+'px');
    }
    const inline = !!cap && cap.left >= 228 && cap.left < window.innerWidth &&
      cap.top >= safe.top && cap.height <= 44;
    main.classList.toggle('with-capsule',inline);
    if (inline) {
      const y = Math.max(safe.top,(cap.top+cap.bottom-44)/2);
      main.style.setProperty('--bar-top',y+'px');
      main.style.setProperty('--bar-width',(cap.left-8)+'px');
    } else {
      main.style.removeProperty('--bar-top');
      main.style.removeProperty('--bar-width');
    }
  }
  let revision=0;
  async function fitWindow() {
    const id=++revision;
    const xhs = window.xhs;
    const api = xhs && xhs.miniTool;
    if (!api) return;
    try {
      let options = xhs.launchOptions;
      if (!(options && options.miniToolEnv && options.miniToolEnv.buildVersion) &&
          typeof api.getLaunchOptions === 'function') options = await api.getLaunchOptions();
      const env = options && options.miniToolEnv;
      if (!env || id!==revision) return;
      if (id===1 && env.windowInfo) {
        applyWindow(env.windowInfo);
        fitPoster();
      }
      if (!(Math.floor(Number(env.buildVersion)/1000) >= 9490) ||
          typeof api.getWindowInfo !== 'function') return;
      const info=await api.getWindowInfo();
      if (id===revision) applyWindow(info);
    } catch (e) { /* The CSS safe area still applies. */ }
  }

  const instructions = $('status').textContent;
  const choices = document.querySelectorAll('.choices button');

  const bar = document.querySelector('.case-bar');
  const tools = document.querySelector('.tools');
  const previewSheet = $('preview');
  const main = document.querySelector('main');
  const solved = new Set();
  let active = 0;
  let focusBeforeDialog;

  function fitPoster() {
    const frame = frames[active];
    const style = window.getComputedStyle(main);
    const height = window.innerHeight - parseFloat(style.paddingBottom);
    const available = height - parseFloat(style.paddingTop) - bar.offsetHeight - tools.offsetHeight;
    if (!main.hidden) {
      const width = Math.min(660, Math.max(296, Math.floor((available-4) * frame.width / frame.height)));
      main.style.setProperty('--page-width', width+'px');
    }
    const previewHeight = height - parseFloat(window.getComputedStyle(previewSheet).paddingTop) - 180;
    document.querySelector('.sheet').style.maxWidth =
      Math.min(620, Math.max(240, Math.floor(previewHeight*frame.width/frame.height)))+'px';
  }

  function number(i) { return String(i + 1).padStart(2, '0'); }

  function show(i) {
    active = i;
    const item = cases[i];
    const frame = frames[i];
    $('counter').textContent = number(i) + ' / ' + cases.length;
    $('name').textContent = item.place;
    if (!window.xhs && window.history.replaceState && location.hash !== '#'+(i+1)) {
      try { window.history.replaceState(null,'','#'+(i+1)); } catch (e) { /* local preview */ }
    }
    $('prev').disabled = i === 0;
    $('next').disabled = i === cases.length-1;
    $('poster').alt = item.title.replace('|','')+'？'+item.question+item.scene;
    $('poster').src = frame.src;
    $('poster').width = frame.width;
    $('poster').height = frame.height;
    main.classList.toggle('first', i === 0);
    document.querySelector('.choices').style.top = frame.top+'%';
    choices.forEach((button,j) => button.setAttribute('aria-label',button.id+'，'+item.people[j]));
    $('status').textContent = instructions;
    $('status').classList.remove('missed');
    fitPoster();
    window.scrollTo(0,0);
  }

  function dialog(menu) {
    if ($('shade').hidden) focusBeforeDialog = document.activeElement;
    $('list').hidden = !menu;
    $('report').hidden = menu;
    $('updates').hidden = !(menu || active === cases.length-1);
    $('proceed').hidden = menu;
    $('invite').hidden = menu;
    $('again').textContent = menu ? '返回题图' : '再看原图';
    $('shade').hidden = false;
    $('shade').scrollTop = 0;
    if (menu) {
      const list = $('list');
      const selected = list.children[active];
      list.scrollTop = selected.offsetTop - (list.clientHeight-selected.offsetHeight)/2;
      selected.focus();
    } else {
      $('again').focus();
    }
    main.setAttribute('aria-hidden','true');
    document.body.style.overflow='hidden';
  }

  function gallery() {
    $('title').textContent = '案件目录 · 已破 ' + solved.size + '/' + cases.length;
    $('list').textContent = '';
    cases.forEach((item,i) => {
      const button = document.createElement('button');
      button.textContent = number(i)+'  '+item.place + (solved.has(i) ? ' ✓' : '');
      if (i === active) button.setAttribute('aria-current','true');
      button.addEventListener('click', () => { close(); show(i); });
      $('list').appendChild(button);
    });
    dialog(true);
  }

  // Crops use the full-resolution poster grid so the proof always shows the actual evidence.
  const mirror = [1255,526,250,174];
  function compare() {
    const panel = document.querySelector('.compare');
    panel.textContent = '';
    const regions = frames[active].rects || [mirror,mirror];
    regions.forEach(([x,y,w,h],index) => {
      const label = cases[active].labels[index];
      const flip = (active === 0 || cases[active].flipSecond) && index === 1;
      const box = document.createElement('div');
      const crop = document.createElement('div');
      const image = document.createElement('img');
      crop.className = flip ? 'detail flipped' : 'detail';
      crop.style.paddingTop = (100*h/w)+'%';
      image.src = frames[active].src;
      image.alt = '';
      image.style.width = (100*frames[active].width/w)+'%';
      image.style.left = (-100*x/w)+'%';
      image.style.top = (-100*y/h)+'%';
      crop.appendChild(image);
      box.appendChild(crop);
      box.appendChild(document.createTextNode(label));
      panel.appendChild(box);
    });
  }

  function choose(event) {
    const id = event.currentTarget.id;
    const current = cases[active];
    if (id !== current.answer) {
      $('status').classList.add('missed');
      $('status').textContent = id + ' 不是蒙面人，再试一次。';
      return;
    }
    solved.add(active);
    $('status').textContent = instructions;
    $('status').classList.remove('missed');
    $('title').textContent = '答对了！蒙面人是 ' + id;
    $('first').textContent = current.proof[0];
    $('second').textContent = current.proof[1];
    compare();
    $('proceed').textContent = active === cases.length-1 ? '查看破案记录' : '下一关 →';
    dialog(false);
  }
  function close() {
    $('shade').hidden = true;
    main.removeAttribute('aria-hidden');
    document.body.style.overflow = '';
    if (focusBeforeDialog) focusBeforeDialog.focus();
  }

  choices.forEach(button => button.addEventListener('click', choose));
  $('again').addEventListener('click',close);
  $('proceed').addEventListener('click', () => {
    if (active === cases.length-1) return gallery();
    close();
    show(active+1);
  });
  $('prev').addEventListener('click', () => show(active-1));
  $('next').addEventListener('click', () => show(active+1));
  $('menu').addEventListener('click',gallery);
  const sharing = createShareView($,fitPoster);
  function preview() {
    if (!$('shade').hidden) close();
    show(active);
    sharing.open(active+1, cases[active].place, frames[active].src);
  }
  $('share').addEventListener('click',preview);
  $('invite').addEventListener('click',preview);
  $('back').addEventListener('click',()=>sharing.close());
  document.addEventListener('keydown', event => {
    if (!$('preview').hidden && event.key==='Escape') sharing.close();
    if ($('shade').hidden) return;
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    const first = $('list').hidden ? $('invite') : $('list').firstChild;
    const last = $('list').hidden ? $('proceed') : $('again');
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  function resize() { fitPoster(); fitWindow().then(fitPoster); }
  function openLink() {
    if (!$('preview').hidden) sharing.close();
    if (!$('shade').hidden) close();
    const start = Number(window.location.hash.slice(1));
    // Keep old shared links to the two relocated cases working.
    const index = cases.findIndex(item => item.originalNumber === start);
    show(index >= 0 ? index : (Number.isInteger(start) && start>0 && start<=cases.length ? start-1 : 0));
  }
  openLink();
  window.addEventListener('hashchange', openLink);
  resize();
  window.addEventListener('resize', resize);
})();
