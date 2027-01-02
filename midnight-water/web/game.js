'use strict'
const $ = (id) => document.getElementById(id)
const icons = {
  grid: '<path fill="currentColor" stroke="none" d="M2 2h8v8H2zM14 2h8v8h-8zM2 14h8v8H2zM14 14h8v8h-8z"/>',
  feet: '<path fill="currentColor" stroke="none" d="M3 11c-1-4 1-7 3-7 3 0 4 6 4 9H4zm1 4h6v2c0 4-5 4-5 1zm10-5c0-4 1-9 4-9 4 0 4 6 2 9zm0 2h6l-1 3c0 3-5 3-5-1z"/>',
  undo: '<path d="M9 4 3 10l6 6M3 10h11c6 0 7 5 7 9"/>',
  reset: '<path d="M3 4v6h6M3.5 10a8.5 8.5 0 1 1 .6 6"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14"/>',
  quiet: '<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
  noise: '<path d="M3 12h1m3-4v8m5-13v18m5-13v8m3-4h1" stroke-width="2.3"/>',
  play: '<path d="m6 4 13 8-13 8z" fill="currentColor"/>',
  stop: '<path d="M5 5h14v14H5z" fill="currentColor"/>',
}
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    '</svg>'
  )
}
function art(name) {
  return '<i class="art ' + name + '"></i>'
}
const W = Quiet.width
let index = 0,
  best = [],
  latest,
  selectedTheme = 0,
  room,
  state,
  historyStack,
  chosen,
  suggested,
  walking = false
let timer = 0,
  tracing = false,
  interacted = false,
  audio,
  sound = true,
  creakBuffer,
  creakSource,
  focusBack
const cells = () => $('tiles').children
const position = (p) =>
  'left:' + (100 * (p % W)) / W + '%;top:' + (100 * Math.floor(p / W)) / (room.map.length / W) + '%'
function fit() {
  const style = getComputedStyle(document.body)
  const height = innerHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
  const rows = room.map.length / W
  const scale = Math.min(1.34, innerWidth / 390, Math.max(0.81, height / (490 + rows * 50)))
  document.documentElement.style.fontSize = scale + 'px'
  $('game').style.minHeight = Math.max(0, height) + 'px'
  const compact = height / scale < 490 + 55 * rows
  $('game').classList.toggle('compact', compact)
  const spare = height / scale - (compact ? 353 : 386)
  const cell = Math.max(47, Math.min(61, (spare - 105) / rows))
  $('game').style.setProperty('--cell', cell + 'rem')
  $('scene').style.height = Math.min(168, Math.max(95, spare - cell * rows)) + 'rem'
}
function updateSound() {
  $('sound').innerHTML = icon(sound ? 'sound' : 'quiet')
  $('sound').setAttribute('aria-pressed', String(sound))
}
// Only unlock the audio context in response to a tap.
function enableAudio() {
  if (!sound) return
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state !== 'running') audio.resume().catch(() => {})
  } catch (_) {
    sound = false
    updateSound()
  }
}
// Both the audio samples and the visual cues follow this timeline, in ms.
const creakMs = 680
const meowAtMs = creakMs + 300
const roommateDelayMs = 200
// A plank flexes, sticks, then slips in a rising squeak. Excite several
// short-lived wood resonances with uneven impulses instead of a steady tone.
function makeCreak() {
  const rate = 24000
  const buffer = audio.createBuffer(1, Math.round((rate * creakMs) / 1000), rate)
  const samples = buffer.getChannelData(0)
  let seed = 24
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const modes = [
    [184, 0.017, 0.28],
    [456, 0.012, 0.36],
    [907, 0.009, 0.35],
    [1540, 0.005, 0.32],
    [2780, 0.003, 0.19],
  ].map(([hz, decay, gain]) => {
    const r = Math.exp(-1 / (rate * decay))
    return {
      a: 2 * r * Math.cos((2 * Math.PI * hz) / rate),
      b: r * r,
      weight: gain * Math.sin((2 * Math.PI * hz) / rate),
      y: 0,
      prev: 0,
    }
  })
  let next = 0,
    peak = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const u = Math.max(0, (t - 0.18) / 0.39)
    const pressure = Math.exp(-t * 12) + 0.49 * Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.65)
    let force = pressure * (random() - 0.5) * 0.062
    if (i >= next) {
      const hz = t < 0.18 ? 65 - 285 * t : 42 + 405 * Math.sin(u * 2.92) + 23 * Math.sin(72 * t)
      next = i + (rate / Math.max(18, hz)) * (0.925 + 0.15 * random())
      force += pressure * (0.45 + random())
    }
    let value = 0
    for (const mode of modes) {
      const y = force * mode.weight + mode.a * mode.y - mode.b * mode.prev
      mode.prev = mode.y
      mode.y = y
      value += y
    }
    samples[i] = value
    peak = Math.max(peak, Math.abs(value))
  }
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.48 / peak
  return buffer
}
// A single source keeps the pause sample-accurate and cancels both sounds on mute.
function makeReaction() {
  const creak = makeCreak()
  const rate = creak.sampleRate
  const start = Math.round((rate * meowAtMs) / 1000)
  const length = Math.round(0.49 * rate)
  const buffer = audio.createBuffer(1, start + length, rate)
  const samples = buffer.getChannelData(0)
  samples.set(creak.getChannelData(0))
  // Sweep the vowel from a nasal onset through an open yowl to a clipped ending.
  const tau = 2 * Math.PI
  let phase = 0
  const smooth = (x) => {
    x = Math.max(0, Math.min(1, x))
    return x * x * (3 - 2 * x)
  }
  for (let i = 0; i < length; i++) {
    const t = i / length
    const mouth = smooth((t - 0.035) / 0.19) * (1 - smooth((t - 0.6) / 0.38))
    const hz =
      510 + 455 * smooth(t / 0.205) - 490 * smooth((t - 0.21) / 0.54) - 120 * smooth((t - 0.79) / 0.22)
    phase += (tau * (hz + 19 * Math.sin(tau * 5 * t) + 6 * Math.sin(tau * 31 * t))) / rate
    const rasp = 1 + 0.13 * Math.sin(phase * 0.51) + 0.085 * Math.sin(t * 173)
    const voice =
      0.8 * Math.sin(phase) +
      (0.22 + 0.46 * mouth) * Math.sin(2 * phase) +
      (0.1 + 0.43 * mouth) * Math.sin(3 * phase + 0.5) +
      0.34 * mouth * Math.sin(4 * phase) +
      0.18 * mouth * Math.sin(5 * phase) +
      0.1 * mouth * Math.sin(6 * phase + 1)
    const gain = smooth(t / 0.06) * (1 - smooth((t - 0.7) / 0.3))
    samples[start + i] = voice * gain * rasp * (0.095 + 0.07 * mouth)
  }
  return buffer
}
function stopCreak() {
  if (!creakSource) return
  creakSource.stop()
  creakSource = null
}
function playCreak() {
  if (!sound || !audio || document.hidden) return
  if (!creakBuffer) creakBuffer = makeReaction()
  const source = audio.createBufferSource()
  source.buffer = creakBuffer
  source.connect(audio.destination)
  source.onended = () => {
    if (creakSource === source) creakSource = null
    source.disconnect()
  }
  source.start()
  creakSource = source
}
function startleCat() {
  const scene = $('scene')
  playCreak()
  scene.classList.add('creaking')
  say('嘎吱！嘘……', true)
  // Reuse the walk timer so editing, retrying or changing rooms cancels the sequence.
  timer = setTimeout(() => {
    scene.classList.remove('creaking')
    scene.classList.add('meowing')
    say('喵！猫炸毛了！', true)
    timer = setTimeout(() => {
      scene.classList.add('awake')
      say('猫叫把室友吵醒了！给红格铺块地毯吧', true)
    }, roommateDelayMs)
  }, meowAtMs)
}
function beep(freq, length, delay) {
  if (!sound || !audio || document.hidden) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + (delay || 0)
  o.frequency.value = freq
  g.gain.setValueAtTime(0.001, t)
  g.gain.exponentialRampToValueAtTime(0.06, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.001, t + length)
  o.connect(g)
  g.connect(audio.destination)
  o.start(t)
  o.stop(t + length)
}
function say(msg, error) {
  $('caption').className = error ? 'error' : ''
  $('caption').innerHTML = '<span>' + msg + '</span>'
}
function intro() {
  if (!index) return '挪开<b>星星凳</b>，铺上<b>地毯</b>，能在 5 步内接到水吗？'
  if (index === 1) return '只有一块地毯，选哪块响地板呢？'
  if (index === 2) return '空着的虚线格也能走，别堵住近路哦'
  if (index === 9) return '多条路都能过关！<b>11 步一星，9 步二星，7 步三星</b>'
  if (index >= 9)
    return (
      (room.cup >= 0 ? '先拿杯 · ' : '') +
      '二星 ' +
      (room.shortest + 2) +
      ' 步，三星 ' +
      room.shortest +
      ' 步'
    )
  if (room.cup >= 0) return '先拿到<b>玻璃杯</b>，再去饮水机接水'
  return '有两张凳子要搬，试着给自己让条路吧'
}
function label(p) {
  if (state.stools.includes(p)) return '星星凳'
  if (room.slots.includes(p)) return '凳子空位'
  if (state.mats.includes(p)) return '已铺地毯'
  return { S: '起点', W: '饮水机', '#': '固定柜子', G: '玻璃杯', '!': '响地板', '.': '空地' }[room.map[p]]
}
function updateScore() {
  $('album').textContent = '★ ' + Rewards.total(Rooms, best) + ' / 90   ·   三星 ' + room.shortest + ' 步'
}
function render() {
  updateScore()
  $('album').disabled = walking
  $('chapter').innerHTML = '第 ' + String(index + 1).padStart(2, '0') + ' 夜<em>·</em>' + room.name
  $('left').textContent = '×' + (room.rugs - state.mats.length)
  $('limit').textContent = '/ ' + room.limit + ' 步'
  $('undo').disabled = walking || !historyStack.length
  $('reset').disabled = walking
  $('hint').disabled = walking
  $('rug').disabled = walking
  $('levels').disabled = walking
  $('rules').disabled = walking
  $('rug').className = chosen === 'rug' ? 'pick' : ''
  $('go').innerHTML = walking ? icon('stop') + '停止试走' : icon('play') + '轻轻试走'
  let html = ''
  for (let p = 0; p < room.map.length; p++) {
    const kind = room.map[p]
    let style = '',
      inside = ''
    if (state.stools.includes(p)) inside = art('stool')
    else if (room.slots.includes(p)) inside = '<i class="spot">+</i>'
    else if (kind === '#') {
      style = 'wall'
      inside = art(p % 2 ? 'plant' : 'books')
    } else if (kind === 'G') inside = art('glass')
    else if (kind === 'W') {
      style = 'goal'
      inside = art('dispenser')
    } else if (state.mats.includes(p)) inside = art('mat')
    else if (kind === '!') {
      style = 'noisy'
      inside = '<i class="squeak">' + icon('noise') + '</i>'
    }
    if (chosen === p) style += ' pick'
    if (
      suggested
        ? p === suggested.to
        : (chosen === 'rug' && room.noisy.includes(p) && !state.mats.includes(p)) ||
          (typeof chosen === 'number' && room.slots.includes(p) && !state.stools.includes(p))
    )
      style += ' marked'
    html +=
      '<button ' + (walking ? 'disabled ' : '') + 'class="tile ' +
      style +
      '" data-pos="' +
      p +
      '" aria-label="第' +
      (1 + Math.floor(p / W)) +
      '行第' +
      (1 + (p % W)) +
      '列，' +
      label(p) +
      '">' +
      inside +
      '</button>'
  }
  $('tiles').innerHTML = html
}
// Two tiptoe steps per square. Feet and knees share a 64-unit local grid.
// Draw the far slipper first, then the near one, then the jacket overlaps both.
const legMarkup = (color, slipper) => `
  <g>
    <path stroke="#522239" stroke-width="9" />
    <path stroke="${color}" stroke-width="5" />
    <g>
      <path fill="${slipper}" stroke="#522239" stroke-width="2"
        d="M-6 0h2v-2h5v-4h3v4h2v-3h3v5h2v5H9v1H-5V4h-1Z"/>
      <path fill="#ce7584" d="M-5 3H9v2H-5Z"/>
      <path fill="#56223d" d="M3 0h2v2H3Zm4 0h2v2H7Z"/>
    </g>
  </g>`
$('actor').insertAdjacentHTML(
  'afterbegin',
  '<svg id="legs" viewBox="0 0 64 64" preserveAspectRatio="none" stroke-linejoin="round" shape-rendering="crispEdges">' +
    legMarkup('#cf7990', '#efb2bb') +
    legMarkup('#ffbba4', '#fff0e3') +
    '</svg>'
)
let strideFrame = 0
function tiptoe(duration, vertical) {
  const start = performance.now()
  const legs = $('legs').children
  function draw() {
    const progress = Math.min(1, (performance.now() - start) / duration)
    const half = progress * 2
    const swing = half < 1 ? 0 : 1
    const t = half - swing
    const lift = Math.sin(Math.PI * t)
    const crouch = 1.5 - 3 * lift
    $('actor').style.setProperty('--crouch', (crouch / 64) * 100 + '%')
    for (let j = 0; j < 2; j++) {
      const moving = j === swing
      const rise = moving ? lift : 0
      const stride = moving ? t * t * (3 - 2 * t) - 0.5 : 0.5 - t
      const hip = j ? 35 : 29
      const x = vertical ? hip + (j ? 3 : -3) + stride * 9 : 31 + stride * 25
      const y = 57 - 9 * rise + (j ? 0 : -1) + (vertical ? stride * 5 : 0)
      const knee = (hip + x) / 2 + 3 + 6 * rise
      const d = 'M' + hip + ' ' + (40 + crouch) + ' L' + knee + ' ' + (50 - 4 * rise) + ' L' + x + ' ' + y
      const parts = legs[j].children
      parts[0].setAttribute('d', d)
      parts[1].setAttribute('d', d)
      parts[2].setAttribute(
        'transform',
        'translate(' + x + ' ' + y + ') rotate(' + (8 + 16 * rise) + ' 8 5)'
      )
    }
    if (progress < 1) strideFrame = requestAnimationFrame(draw)
  }
  draw()
}
function clearTrace() {
  clearTimeout(timer)
  cancelAnimationFrame(strideFrame)
  tracing = walking = false
  $('count').textContent = '0'
  $('trail').innerHTML = ''
  $('trail').className = ''
  $('scene').classList.remove('creaking', 'meowing', 'awake')
  stopCreak()
  $('actor').className = ''
  $('actor').style.cssText = position(room.start)
  if (room.cup !== -1 && cells()[room.cup]) cells()[room.cup].style.visibility = ''
}
function loadLevel(i) {
  room = Rooms[i]
  index = i
  state = room.initial
  historyStack = []
  chosen = suggested = null
  clearTrace()
  fit()
  render()
  say(intro())
}
function change(next) {
  historyStack.push(state)
  state = next
  chosen = suggested = null
  clearTrace()
  render()
  beep(525, 0.12)
  if (!index && !state.mats.length) say('点<b>声波标记</b>，给响地板铺上地毯')
  else if (!index && state.stools.includes(3)) say('点<b>星星凳</b>，再点下方虚线格')
  else say('准备好了吗？点<b>轻轻试走</b>看看路线')
}
function tap(pos) {
  if (walking) return
  if (tracing) {
    clearTrace()
    render()
  }
  suggested = null
  if (state.stools.includes(pos)) {
    chosen = chosen === pos ? null : pos
    say(chosen === null ? intro() : '点亮起的<b>虚线格</b>放下凳子')
    beep(392, 0.1)
  } else if (room.slots.includes(pos)) {
    if (typeof chosen === 'number') return change(Quiet.move(room, state, chosen, pos))
    say('先点一张<b>星星凳</b>，再点这个空位')
  } else if (room.noisy.includes(pos)) {
    const next = Quiet.move(room, state, null, pos)
    if (next) return change(next)
    say('地毯用完啦，点已铺好的地毯可以收回')
  } else {
    chosen = null
    say(
      {
        S: '从这里出发，试走时会自动找最短的安静路线',
        W: '这里是终点，点下方按钮开始试走',
        G: '没带杯子，先来这儿拿杯子再去接水',
        '#': '柜子搬不动，试试挪星星凳吧',
      }[room.map[pos]] || '空地可以走，凳子只能放在虚线格里'
    )
  }
  render()
}
function showHint() {
  clearTrace()
  chosen = null
  const s = (suggested = Quiet.hint(room, state))
  if (!s) say('已经是三星路线，试走看看吧')
  else {
    const at = (p) => Math.floor(p / W) + 1 + '排' + ((p % W) + 1) + '列'
    if (s.from !== null) {
      chosen = s.from
      say('把选中的凳子移到第<b>' + at(s.to) + '</b>')
    } else say((s.undo ? '收回' : '铺好') + '第<b>' + at(s.to) + '</b>的地毯')
  }
  render()
}
function walk() {
  if (walking) {
    clearTrace()
    render()
    say('已停下，可以继续调整')
    return
  }
  clearTrace()
  enableAudio()
  chosen = suggested = null
  const route = Quiet.walk(room, state)
  if (route.result === 'blocked') {
    render()
    state.stools.forEach((p) => cells()[p].classList.add('marked'))
    say('被凳子堵住了，换个虚线格试试', true)
    beep(190, 0.25)
    return
  }
  walking = tracing = true
  render()
  say('嘘，脚步轻一点……')
  let i = 0
  const slow = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const pace = slow ? 120 : 480
  function step() {
    const prev = route.path[i],
      p = route.path[++i]
    const angle = p === prev + 1 ? 90 : p === prev - 1 ? -90 : p > prev ? 180 : 0
    $('trail').insertAdjacentHTML(
      'beforeend',
      '<i class="print" style="' +
        position(prev) +
        ';transform:rotate(' +
        angle +
        'deg)">' +
        icon('feet') +
        '</i>'
    )
    $('actor').className = slow ? '' : 'walking'
    $('actor').style.cssText =
      position(p) +
      ';transition:left ' +
      pace +
      'ms linear,top ' +
      pace +
      'ms linear;transform:scaleX(' +
      (angle === -90 ? -1 : 1) +
      ')'
    if (!slow) tiptoe(pace, angle === 0 || angle === 180)
    $('count').textContent = i
    if (route.result !== 'noise' || i < route.path.length - 1) beep(220 + i * 9, 0.085)
    timer = setTimeout(() => {
      cancelAnimationFrame(strideFrame)
      if (p === room.cup) {
        cells()[p].style.visibility = 'hidden'
        say('拿到杯子了，去接水！')
        beep(790, 0.16)
      }
      if (i < route.path.length - 1) return step()
      $('actor').className = ''
      if (route.result === 'noise') {
        $('actor').style.cssText = position(prev)
        $('trail').lastElementChild.remove()
      } else {
        $('actor').style.cssText = position(p) + ';transform:translate(-30%,5%) scale(.86)'
      }
      if (route.result === 'win') {
        beep(523, 0.25)
        beep(659, 0.28, 0.15)
        beep(784, 0.35, 0.31)
        say('接到水啦，室友还在做梦')
        timer = setTimeout(() => finish(i), 420)
        return
      }
      walking = false
      render()
      if (route.result === 'long') {
        say('绕了 ' + i + ' 步，试试缩短到 ' + room.limit + ' 步以内', true)
      } else {
        $('trail').className = 'noise'
        cells()[p].classList.add('marked', 'alarm')
        startleCat()
      }
    }, pace)
  }
  timer = setTimeout(step, 120)
}
function dialog(title, body) {
  if ($('overlay').hidden) focusBack = document.activeElement
  document.activeElement.blur()
  $('modal').innerHTML =
    '<button class="close" aria-label="关闭" data-cmd="close">×</button><h2 id="heading">' +
    title +
    '</h2>' +
    body
  $('overlay').classList.toggle('sharing', Boolean($('poster')))
  $('overlay').hidden = false
  $('game').setAttribute('aria-hidden', 'true')
  $('modal').scrollTop = 0
  $('modal').querySelector('button').focus()
}
function closeDialog() {
  $('overlay').hidden = true
  $('overlay').classList.remove('sharing')
  $('game').removeAttribute('aria-hidden')
  if (focusBack && focusBack.focus) focusBack.focus()
}
const primary = (cmd, label) => '<button class="primary" data-cmd="' + cmd + '">' + label + '</button>'
function starLine(count) {
  return '★'.repeat(count) + '☆'.repeat(3 - count)
}
function nights(page = Math.floor(index / 10)) {
  const done = best.length
  const choices = Rooms.map((r, i) => {
    if (Math.floor(i / 10) !== page) return ''
    const status =
      i < done
        ? starLine(Rewards.stars(r, best[i])) + ' · ' + best[i] + ' 步'
        : i === done
        ? '可挑战'
        : '未解锁'
    return (
      '<button data-cmd="' +
      i +
      '" class="' +
      (i === index ? 'current ' : '') +
      (i < done ? 'done' : '') +
      '" ' +
      (i > done ? 'disabled' : '') +
      '>第 ' +
      (i + 1) +
      ' 夜<span>' +
      status +
      '</span></button>'
    )
  })
  const tabs = [0, 1, 2]
    .map(
      (i) =>
        '<button data-cmd="page-' +
        i +
        '" aria-pressed="' +
        (i === page) +
        '">' +
        (i * 10 + 1) +
        ' – ' +
        (i * 10 + 10) +
        '</button>'
    )
    .join('')
  dialog(
    '夜间日记',
    '<p>已通关 ' +
      done +
      ' / 30 夜　·　★ ' +
      Rewards.total(Rooms, best) +
      ' / 90</p>' +
      '<div class="switches">' +
      tabs +
      '</div><div id="nights">' +
      choices.join('') +
      '</div>' +
      '<div class="links"><button data-cmd="album">我的徽章</button><button data-cmd="rules">查看玩法</button></div>'
  )
}
function album() {
  const total = Rewards.total(Rooms, best)
  const medals = Rewards.badges
    .map(([pic, title], i) => {
      const n = (i + 1) * 5,
        earned = best.length >= n
      return (
        '<div class="' +
        (earned ? 'earned' : 'locked') +
        '">' +
        art(pic) +
        '<b>' +
        title +
        '</b><small>' +
        (earned ? '已获得' : '第 ' + n + ' 夜解锁') +
        '</small></div>'
      )
    })
    .join('')
  const styles = Rewards.themes
    .map(
      (t) =>
        '<span style="color:' +
        t.accent +
        '">' +
        t.name +
        (total < t.at ? ' ' + t.at + '★' : ' ✓') +
        '</span>'
    )
    .join('　')
  dialog(
    '好梦收藏册',
    '<p>★ ' +
      total +
      ' / 90　·　徽章 ' +
      Math.floor(best.length / 5) +
      ' / 6</p>' +
      '<div id="medals">' +
      medals +
      '</div><p>海报配色</p><div class="colors">' +
      styles +
      '</div>' +
      '<p>每过五夜获得一枚徽章。重玩只补新星。<br>集满 90 星，解锁极光海报。</p>' +
      primary('nights', '选择关卡')
  )
}
function rules() {
  const row = (pic, text) => '<div class="row">' + pic + '<span>' + text + '</span></div>'
  dialog(
    '怎样不吵醒室友？',
    row(art('stool'), '先点星星凳，再点虚线格。空着的虚线格可以通行。') +
      row('<i class="icon">' + icon('noise') + '</i>', '声波标记是响地板。点一下铺地毯，再点一次收回。') +
      row(art('glass'), '若有单独的玻璃杯，先拿杯子，再到饮水机。') +
      row(art('girl'), '点试走，自动找最短的安静路线。上下左右各算一步，不能穿过柜子和凳子。') +
      '<p>限 ' +
      room.limit +
      ' 步，最短 ' +
      room.shortest +
      ' 步。前九夜通关即三星。第十夜起，比最短多走 2 步得二星，多走 4 步得一星。提示会带你走向三星。</p>' +
      primary('close', '知道啦')
  )
}
// Draw both paths from the same search used for the walk animation.
function comparison() {
  const diagram = (layout, caption, color) => {
    const route = Quiet.walk(room, layout).path
    const x = (p) => 10 + 20 * (p % W)
    const y = (p) => 10 + 20 * Math.floor(p / W)
    const squares = room.map
      .split('')
      .map((type, p) => {
        const fill = type === '#' ? '#342e50' : layout.stools.includes(p) ? '#e19368' : '#766487'
        return (
          '<rect x="' +
          (x(p) - 9) +
          '" y="' +
          (y(p) - 9) +
          '" width="18" height="18" rx="3" fill="' +
          fill +
          '"/>'
        )
      })
      .join('')
    const line = route.map((p) => x(p) + ',' + y(p)).join(' ')
    const dots = route
      .map((p) => '<circle cx="' + x(p) + '" cy="' + y(p) + '" r="3.4" fill="' + color + '"/>')
      .join('')
    return (
      '<div><svg viewBox="0 0 120 60" aria-hidden="true">' +
      squares +
      '<polyline points="' +
      line +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="3"/>' +
      dots +
      '</svg>' +
      caption +
      ' · ' +
      (route.length - 1) +
      ' 步</div>'
    )
  }
  return (
    '<div class="compare">' +
    diagram(room.initial, '原来', '#ffdcbd') +
    diagram(state, '现在', '#99fff1') +
    '</div>'
  )
}
function finish(steps) {
  walking = false
  const previous = best[index]
  const totalBefore = Rewards.total(Rooms, best)
  best[index] = Math.min(previous || Infinity, steps)
  const total = Rewards.total(Rooms, best)
  const number = index + 1
  const stars = Rewards.stars(room, steps)
  const badge = !previous && number % 5 === 0 ? Rewards.badges[number / 5 - 1] : null
  const unlocked = Rewards.themes.find((t) => totalBefore < t.at && total >= t.at)
  if (unlocked) selectedTheme = Rewards.themes.indexOf(unlocked)
  latest = {
    number,
    room,
    steps,
    stars,
    total,
    done: best.length,
    badge,
    unlocked,
    gain: total - totalBefore,
  }
  clearTrace()
  render()
  say('接水成功，用了 ' + steps + ' 步')
  latest.saved = NightHost.save(best)
  resultDialog()
}
function resultDialog() {
  const { number, room, steps, stars, total, gain, badge, unlocked, saved } = latest
  const last = number === Rooms.length
  const headline = total === 90 && gain ? '九十星集齐啦！' : last ? '三十夜全通关！' : '嘘，接到水啦！'
  const subtitle =
    stars === 3 ? '最短路线，连猫都没惊动。' : '再省 ' + (steps - room.shortest) + ' 步，就能拿三星。'
  dialog(
    headline,
    '<div class="rating" aria-label="' +
      stars +
      ' 星">' +
      starLine(stars) +
      '</div>' +
      (index === 0 ? comparison() : '') +
      '<p>第 ' +
      number +
      ' 夜 · 本次 ' +
      steps +
      ' 步 · 最佳 ' +
      best[index] +
      ' 步</p>' +
      '<div>' +
      subtitle +
      '</div>' +
      '<p class="gain">' +
      (gain ? '新得 ' + gain + ' 星　·　' : '') +
      '累计 ' +
      total +
      ' / 90 星</p>' +
      (badge
        ? '<button class="prize" data-cmd="album">' + art(badge[0]) + '获得徽章 · ' + badge[1] + '</button>'
        : '') +
      (unlocked ? '<p>解锁「' + unlocked.name + '」海报配色</p>' : '') +
      '<div class="actions"><button class="minor" data-cmd="' +
      (stars < 3 ? 'improve' : 'again') +
      '">' +
      (stars < 3 ? '继续优化' : '再玩一次') +
      '</button>' +
      primary(last ? 'nights' : 'next', last ? '查看日记' : '下一夜') +
      '</div>' +
      '<div class="links"><button data-cmd="review">回看路线</button><button data-cmd="poster">分享海报</button></div>' +
      '<small id="saved">正在记录这一夜…</small>'
  )
  const info = $('saved')
  saved.then((ok) => {
    info.textContent = ok ? '进度已保存' : '进度仅在本次打开期间保留'
  })
}
async function showPoster(theme) {
  if (!latest || !Rewards.themes[theme] || latest.total < Rewards.themes[theme].at) return
  selectedTheme = theme
  const choices = Rewards.themes
    .map(
      (t, i) =>
        '<button aria-pressed="' +
        (i === theme) +
        '" data-cmd="theme-' +
        i +
        '" ' +
        (latest.total < t.at ? 'disabled' : '') +
        '>' +
        t.name +
        (latest.total < t.at ? ' ' + t.at + '★' : '') +
        '</button>'
    )
    .join('')
  const actions = [
    ['save', '存相册'],
    ['share', '分享图片'],
    ['note', '写笔记'],
  ].filter(([a]) => NightHost.can(a))
  dialog(
    '我的挑战海报',
    '<div class="switches">' +
      choices +
      '</div><canvas id="poster" width="900" height="1200" aria-label="别吵醒她，第 ' +
      latest.number +
      ' 夜，' +
      latest.steps +
      ' 步"></canvas>' +
      '<div id="exports">' +
      actions.map(([a, n]) => '<button disabled data-export="' + a + '">' + n + '</button>').join('') +
      '</div>' +
      '<small id="notice" role="status">' +
      (actions.length ? '分享原图到站内私信，站外由平台截图' : '右键保存海报或截图，在小红书中可分享') +
      '</small>' +
      '<button class="back" data-cmd="result">返回结算</button>'
  )
  const canvas = $('poster'),
    note = $('notice'),
    buttons = $('exports').children
  try {
    // Only these fields may reach the exported challenge card.
    const { number, room, steps, stars, total, done } = latest
    await Poster.render(canvas, { number, name: room.name, steps, stars, total, done }, Rewards.themes[theme])
    NightHost.bindPoster(buttons, canvas, note, '别吵醒她 · 第 ' + number + ' 夜')
  } catch (_) {
    note.textContent = '图片生成失败，请返回结算重试'
  }
}
function bind(id, fn) {
  $(id).addEventListener('click', () => {
    interacted = true
    fn()
  })
}
bind('levels', nights)
bind('album', album)
bind('rules', rules)
bind('go', walk)
bind('hint', showHint)
bind('reset', () => loadLevel(index))
bind('undo', () => {
  if (!historyStack.length) return
  state = historyStack.pop()
  chosen = suggested = null
  clearTrace()
  render()
  say('已撤销上一步')
})
bind('rug', () => {
  clearTrace()
  suggested = null
  chosen = chosen === 'rug' ? null : 'rug'
  render()
  say(
    !chosen
      ? intro()
      : state.mats.length === room.rugs
      ? '点已经铺好的地毯可以收回'
      : '点亮起的<b>响地板</b>铺上地毯'
  )
})
bind('sound', () => {
  sound = !sound
  if (sound) {
    enableAudio()
    if (sound) beep(660, 0.15)
    else say('当前环境无法播放音效，仍可看脚印试走')
  } else stopCreak()
  updateSound()
})
$('tiles').addEventListener('click', (e) => {
  const tile = e.target.closest('[data-pos]')
  if (tile) {
    interacted = true
    tap(Number(tile.dataset.pos))
  }
})
$('overlay').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cmd]')
  if (e.target === $('overlay')) return closeDialog()
  if (!btn || btn.disabled) return
  const cmd = btn.dataset.cmd
  if (cmd === 'album') return album()
  if (cmd === 'result') return resultDialog()
  if (cmd === 'poster') return showPoster(selectedTheme)
  if (cmd.startsWith('page-')) return nights(Number(cmd.slice(5)))
  if (cmd.startsWith('theme-')) return showPoster(Number(cmd.slice(6)))
  if (cmd === 'rules') return rules()
  if (cmd === 'nights') return nights()
  closeDialog()
  if (cmd === 'next') loadLevel(index + 1)
  if (cmd === 'improve') say('保留当前摆法，再省 ' + (latest.steps - room.shortest) + ' 步拿三星')
  if (cmd === 'again') loadLevel(index)
  if (cmd === 'review') walk()
  if (/^\d+$/.test(cmd)) loadLevel(Number(cmd))
})
document.addEventListener('keydown', (e) => {
  if ($('overlay').hidden) return
  if (e.key === 'Escape') closeDialog()
  if (e.key === 'Tab') {
    const buttons = $('modal').querySelectorAll('button:not([disabled])')
    const first = buttons[0],
      last = buttons[buttons.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCreak()
  if (document.hidden && walking) {
    clearTrace()
    render()
    say('已暂停，点试走重新出发')
  }
})
window.addEventListener('resize', () => {
  fit()
  NightHost.insets()
})
updateSound()
$('gridIcon').innerHTML = icon('grid')
$('counter').firstElementChild.innerHTML = icon('feet')
$('undo').firstElementChild.innerHTML = icon('undo')
$('reset').firstElementChild.innerHTML = icon('reset')
loadLevel(0)
NightHost.init()
  .then((value) => {
    best = Rewards.merge(best, value)
    if (!interacted && best.length) loadLevel(Math.min(best.length, Rooms.length - 1))
    else updateScore()
  })
  .catch(() => say('进度读取失败，仍可试玩，本次不覆盖原存档', true))
