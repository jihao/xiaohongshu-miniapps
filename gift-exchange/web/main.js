;(function () {
  'use strict'
  const { names, pins, levels, empty, check, move, route } = Game
  const $ = (id) => document.getElementById(id)
  const paths = {
    album: 'M6 3h13a2 2 0 012 2v16H6a3 3 0 010-6h15M3 18V6a3 3 0 013-3M9 3v12M13 8h4',
    reset: 'M3 11a9 9 0 119 10 9 9 0 01-7-3M3 4v7h7',
    undo: 'M10 5l-7 7 7 7M3 12h12q6 0 6 7',
    hint: 'M9 18c0-4-4-4-4-9a7 7 0 0114 0c0 5-4 5-4 9zM10 21h4M12 17v-5l-2-2m2 2 2-2',
    send: 'M3 11l18-8-7 18-3-8zM11 13L21 3',
    bag: 'M5 20V10a7 7 0 0114 0v10q0 1-1 1H6q-1 0-1-1M10 3V1h4v2M8 20v-7h8v7M10 9h4',
    tick: 'M3 12l6 6L21 5',
  }
  function icon(key) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[key] + '"/></svg>'
  }
  function pin(g) {
    return (
      '<img draggable="false" class="pin" alt="' +
      pins[g] +
      '" src="art/pin' +
      g +
      (g >= 4 ? '.svg' : '.png') +
      '">'
    )
  }
  function friend(r) {
    return (
      '<img draggable="false" alt="' +
      names[r] +
      '" src="art/friend' +
      r +
      (r >= 4 ? '.webp' : '.png') +
      '">'
    )
  }
  const { at, rim, chapters } = Game
  const number = (i) => String(i + 1).padStart(2, '0')
  const schedule = (lv) => lv.places.map((place, n) => at(n + 1) + place).join(' → ')
  const bagText = (lv) => lv.bags.map((n) => names[n]).join('、')

  const btn = (op, text, cls) =>
    '<button class="' + (cls || '') + '" data-op="' + op + '">' + text + '</button>'
  const state = {
    level: 0,
    boards: levels.map(empty),
    won: levels.map(() => false),
    journal: Collection.restore([], null, true),
    display: Collection.restore([], null),
    reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    sound: true,
  }
  const history = levels.map(() => [])
  let firstWin = -1
  const studio = Collection.mount({
    state,
    save: persist,
    sound,
    toast,
    exit(i) {
      updateCollection()
      if (i >= 0) letters(i, levels[i].lead)
      else $('wardrobe').focus()
    },
  })
  function updateCollection() {
    $('wardrobe').innerHTML =
      '<img src="art/bag' +
      state.display.bag +
      '.webp" alt=""><span>收藏 ' +
      Collection.count(state.won) +
      '/14</span>'
  }
  let l,
    b,
    selected = -1,
    timer,
    toastTimer,
    ready = false,
    saved = false,
    readTimedOut = false,
    notified = false,
    audio,
    drag
  function toast(msg) {
    clearTimeout(toastTimer)
    $('toast').textContent = msg
    $('toast').hidden = false
    toastTimer = setTimeout(() => ($('toast').hidden = true), 2400)
  }
  function sound(win) {
    if (!state.sound) return
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      if (!audio) audio = new AC()
      if (audio.state === 'suspended') audio.resume().catch(() => {})
      ;(win ? [523, 659, 784, 1047] : [740, 988]).forEach((f, i) => {
        const o = audio.createOscillator(),
          gain = audio.createGain(),
          t = audio.currentTime + i * (win ? 0.1 : 0.047)
        o.frequency.value = f
        gain.gain.setValueAtTime(0.055, t)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19)
        o.connect(gain)
        gain.connect(audio.destination)
        o.start(t)
        o.stop(t + 0.2)
      })
    } catch (e) {
      /* 声音不可用时保留动画和文字 */
    }
  }
  function persist() {
    // 读取超时后继续提供试玩，避免用临时进度覆盖未及时返回的收藏。
    if (readTimedOut) return
    Platform.save(state).then((ok) => {
      saved = ok
      if (!ok && !notified) {
        notified = true
        toast('当前进度仅在本次打开期间保留')
      }
    })
  }
  function load() {
    selected = -1
    l = levels[state.level]
    b = state.boards[state.level]
    $('game').classList.toggle('reduced', state.reduced)
    $('game').dataset.chapter = l.chapter
    $('game').classList.toggle('crowd', l.size > 4)
    $('game').classList.toggle('six', l.size === 6)
    $('game').classList.toggle('market', l.chapter === 1)
    $('level').textContent = '第 ' + (state.level + 1) + ' 关 · ' + l.title
    updateCollection()
    render()
  }
  function render() {
    const result = check(l, b)
    const pair = result.pair
    const status = pair
      ? pair.rule + ' · ' + (pair.conflict ? '需' + pair.guide : pair.pending ? pair.guide : '已拼好 ✓')
      : ''
    const carry = l.bags
      .map((n) => names[n] + (result.loads[n] < 0 ? ' 0/1' : '捎' + pins[result.loads[n]]))
      .join(' · ')
    $('goal').innerHTML =
      (l.places.length > 1
        ? schedule(l)
        : pair
        ? '手帐市集 · ' + status
        : '每人收一枚，别把自己做的送回去') +
      (carry && l.size < 6 ? '<span>' + icon('bag') + carry + '</span>' : '')
    $('strap').innerHTML =
      l.size === 6
        ? '<b>' + icon('bag') + carry + '</b>' + (pair ? '<span>' + status + '</span>' : '')
        : ''
    $('strap').className = pair && pair.conflict ? 'broken' : ''
    $('friends').innerHTML = names
      .slice(0, l.size)
      .map((n, r) => {
        const g = b[r],
          full = g >= 0
        const wish = l.wants[r]
          .split('')
          .map((p) => pin(pins.indexOf(p)))
          .join('<i>/</i>')
        const via = full ? route(l, g, r).via : -1
        return (
          '<article data-op="place" data-r="' +
          r +
          '" class="c' +
          r +
          (selected >= 0 && g === selected ? ' chosen' : '') +
          (pair && l.pair.slice(0, 2).includes(r)
            ? pair.conflict
              ? ' linked broken'
              : ' linked'
            : '') +
          '">' +
          '<button class="portrait" data-op="note" aria-label="' +
          n +
          '的便签">' +
          friend(r) +
          '</button>' +
          '<div class="ticket"><b>' +
          n +
          '</b><small>带来 ' +
          pins[r] +
          '</small>' +
          (l.places.length === 1
            ? ''
            : '<strong>' + at(l.at[r]) + (l.bags.includes(r) ? icon('bag') : '') + '</strong>') +
          '</div>' +
          '<button class="pocket" data-op="place" aria-label="' +
          n +
          '，想收' +
          l.wants[r].split('').join('或') +
          (full ? '，已放' + pins[g] : '，空信封') +
          '">' +
          '<span class="wish">想收' +
          wish +
          '</span>' +
          '<span class="seal ' +
          (full ? 'filled' : '') +
          '">' +
          (full ? pin(g) : '+') +
          '</span>' +
          (via >= 0 ? '<em>' + names[via] + '捎</em>' : '') +
          '</button></article>'
        )
      })
      .join('')
    if (l.size === 5) {
      const tile = btn(
        'rules',
        `<strong>${pair.rule}</strong><div>${l.pair
          .slice(0, 2)
          .map((r, k) => `<b>${names[r]}<i class="rim${b[r]}">${k ? pair.right : pair.left}</i></b>`)
          .join('')}</div><span>${
          pair.conflict ? '边框没对上' : pair.pending ? pair.guide : '合页完成 ✓'
        }</span>`,
        'fold ' + (pair.conflict ? 'broken' : pair.pending ? '' : 'joined')
      )
      $('friends').insertAdjacentHTML('beforeend', tile)
    }
    $('tray').innerHTML = pins
      .slice(0, l.size)
      .map((p, g) => {
        const r = b.indexOf(g)
        return (
          '<button data-g="' +
          g +
          '" data-op="pick" aria-pressed="' +
          (g === selected) +
          '" class="' +
          (r >= 0 ? 'used' : '') +
          (g === selected ? ' active' : '') +
          '">' +
          pin(g) +
          '<span>' +
          (r < 0 ? p : '给' + names[r]) +
          (l.size > 4 ? '<small class="rim' + g + '">' + rim(g) + '</small>' : '') +
          '</span></button>'
        )
      })
      .join('')
    const count = b.filter((g) => g >= 0).length
    $('count').textContent = count + ' / ' + l.size
    $('undo').disabled = !history[state.level].length
    $('reset').disabled = !count
    $('hint').disabled = result.complete
    $('send').disabled = !result.complete
    const r = b.indexOf(selected)
    let op = '',
      msg = '点选或拖动' + l.kind + '，放进信封'
    if (selected >= 0) {
      msg = '选中「' + pins[selected] + '」· 点信封'
      if (r >= 0) {
        msg = names[r] + '收「' + pins[selected] + '」 · 点此取回'
        op = 'take'
      }
    } else if (pair && pair.conflict) {
      msg = '合页没对上 · 点此看原因'
      op = 'pair'
    } else if (result.complete) msg = '都放好啦，送出看回信！'
    else if (!state.level && b[1] < 0 && b.includes(0)) {
      msg = '阿桃想要的雨在' + names[b.indexOf(0)] + '那儿'
      op = 'locate'
    } else if (!state.level && !count) msg = '试试把「雨」拖给阿桃'
    else if (!count && pair) msg = '比较两人收到的' + l.kind + '边框'
    else if (!count)
      msg = l.bags.length === 1 ? '同场亲送，错开由' + bagText(l) + '顺捎' : '每人只捎一件，不能接力'
    $('message').textContent = msg
    $('message').dataset.op = op
    $('message').disabled = !op
  }
  function pulse(r, cls) {
    const el = $('friends').children[r]
    el.classList.remove(cls)
    void el.offsetHeight
    el.classList.add(cls)
  }
  function setBoard(next, undo) {
    const h = history[state.level]
    if (!undo) {
      h.push(b)
      if (h.length > 80) h.shift()
    }
    state.boards[state.level] = b = next
    selected = -1
    render()
    persist()
  }
  function select(g) {
    selected = selected === g ? -1 : g
    render()
  }
  function place(g, r) {
    if (b[r] === g) {
      selected = -1
      render()
      return
    }
    const trial = move(l, b, g, r)
    if (trial.error) {
      toast(trial.error)
      pulse(trial.busy === undefined ? r : trial.busy, 'shake')
      return
    }
    function put() {
      setBoard(trial.board)
      pulse(r, 'happy')
      sound(false)
      const path = route(l, g, r)
      if (trial.pair && trial.pair.conflict) toast(trial.pair.rule + '，需要' + trial.pair.guide)
      else if (path.via >= 0)
        toast(names[path.via] + '从' + at(path.pickup) + '捎到' + at(path.time) + '，交给' + names[r])
      else if (g === 0 && r === 1 && !state.level) toast('阿桃说「就是这枚！」')
      else $('toast').hidden = true
    }
    if (b[r] < 0) return put()
    show(
      '替换这份' + l.kind + '？',
      '<p>' + names[r] + '原来的「' + pins[b[r]] + '」会退回桌面，再放入「' + pins[g] + '」。</p>',
      btn('close', '取消') + btn('yes', '确认替换', 'primary'),
      put
    )
  }
  let accept, back
  function close() {
    clearTimeout(timer)
    $('overlay').hidden = true
    $('sheet').innerHTML = ''
    accept = back = null
  }
  function show(title, body, buttons, yes, returnTo) {
    close()
    accept = yes
    back = returnTo
    $('toast').hidden = true
    $('sheet').innerHTML =
      '<h2>' + title + '</h2>' + btn('close', '×', 'close') + body + '<footer>' + buttons + '</footer>'
    $('overlay').hidden = false
    $('sheet').scrollTop = 0
  }
  function note(r) {
    const extra = at(l.at[r]) + ' 到场' + (l.bags.includes(r) ? ' · 能捎一件' : '')
    show(
      names[r] + '的便签',
      '<div class="profile c' +
        r +
        '">' +
        friend(r) +
        '<div><b>带来「' +
        pins[r] +
        '」</b><p>' +
        extra +
        '</p>“' +
        l.notes[r] +
        '”</div></div>',
      btn('close', '知道啦', 'primary')
    )
  }
  function rules() {
    const pair = Game.match(l, b)
    show(
      chapters[l.chapter],
      '<p>' +
        l.intro +
        '</p><p>每人收一件' +
        l.kind +
        '，不能收自己带来的。「/」任选一件。点礼物再点信封，或直接拖动。点人看便签。</p>' +
        (pair
          ? '<p><b>合页 · ' +
            pair.rule +
            '</b>，看她们收到的礼物。' +
            pair.guide +
            '才算拼好。金边用短线标记，银边用波纹标记。</p>'
          : '') +
        (l.bags.length
          ? '<p>' +
            schedule(l) +
            '。同场亲送。' +
            bagText(l) +
            '每人能从早到晚捎一件，不能倒送或接力。</p>'
          : '') +
        '<p>无料是同好免费分享的手作小礼物。首通会收到回礼，可在收藏里布置痛包和手帐。</p>' +
        '<small>' +
        (saved ? '进度已存到本机' : '当前进度仅在本次打开期间保留') +
        '</small>',
      btn('mute', '声音 ' + (state.sound ? '开' : '关')) +
        btn('motion', '动效 ' + (state.reduced ? '关' : '开')) +
        btn('close', '继续', 'primary')
    )
  }
  function hint(step) {
    const h = Game.hint(l, b)
    if (!h) return
    if (h.text)
      return show(
        '先松开一封信',
        '<p>' + h.text + '</p>',
        btn('close', '我自己改') + btn('yes', '帮我取回', 'primary'),
        () => setBoard(move(l, b, h.remove, -1).board)
      )
    show(
      '提示 · ' + (step + 1) + '/3',
      '<p>' + h.tips[step] + '</p>',
      btn('close', '我来试试', 'primary') + (step < 2 ? btn('more' + (step + 1), '再提示一点') : '')
    )
  }
  function album() {
    show(
      state.won[9] ? '十站全部送达！' : '交换手帐 · ' + state.won.filter(Boolean).length + '/10',
      '<div class="chapters">' +
        levels
          .map((lv, i) => {
            const locked = i > 0 && !state.won[i - 1]
            return (
              (i % 3 === 0 ? '<h3>' + chapters[lv.chapter] + ' · ' + lv.kind + '</h3>' : '') +
              `<button class="chapter" data-op="go${i}" ${locked ? 'disabled' : ''}>${number(i)}　${
                lv.title
              }<b>${
                state.won[i] ? '看回信' : locked ? '未解锁' : i === state.level ? '本关' : '继续'
              }</b></button>`
            )
          })
          .join('') +
        '</div>',
      btn('collection', '收藏图鉴') +
        btn('decorate', l.chapter === 1 ? '拼贴手帐' : '我的痛包') +
        btn('close', '回到桌面', 'primary')
    )
  }
  function openLevel(i, restart) {
    if (i > 0 && !state.won[i - 1]) return
    close()
    state.level = i
    if (restart) {
      state.boards[i] = empty(levels[i])
      history[i] = []
    }
    load()
    persist()
  }
  function answer(i) {
    return Game.answer(levels[i])
  }
  function delivered(i) {
    if (firstWin === i) {
      firstWin = -1
      close()
      return studio.pack(i)
    }
    letters(i, levels[i].lead)
  }
  function play(i) {
    const lv = levels[i],
      events = Game.events(lv, answer(i))
    if (state.reduced) return delivered(i)
    function frame(k) {
      if (k >= events.length) return delivered(i)
      const e = events[k]
      const line =
        names[e.from] +
        (e.pickup
          ? '把「' + pins[e.g] + '」交给' + names[e.to] + '捎带'
          : (e.relay ? '捎来' : '送出') + '「' + pins[e.g] + '」给' + names[e.to])
      show(
        at(String(e.time)) + ' ' + lv.places[e.time - 1],
        '<div class="delivery">' +
          friend(e.from) +
          pin(e.g) +
          friend(e.to) +
          '</div><p class="center">' +
          line +
          '</p>',
        btn('skip' + i, firstWin === i ? '跳过回放 · 拆礼物' : '跳过 · 看回信', 'primary'),
        null,
        () => delivered(i)
      )
      timer = setTimeout(() => frame(k + 1), 1190)
    }
    frame(0)
  }
  function reply(i, r) {
    const p = '「' + pins[answer(i)[r]] + '」'
    return levels[i].lead === r
      ? levels[i].letter
      : [
          '今天的天气，记成一枚' + p + '。',
          p + '和今天的票，我要夹在同一页。',
          p + '刚好填上包里那一格！',
          '我拍了张' + p + '的照片，发给没能来的朋友。',
          '花间留了一个空位，刚好放下' + p + '。',
          '一路护着的' + p + '，到家也完好无损！',
        ][r]
  }
  function letters(i, r) {
    const lv = levels[i],
      g = answer(i)[r],
      path = route(lv, g, r)
    const tabs = names
      .slice(0, lv.size)
      .map((n, k) => btn('letter' + i + k, n, k === r ? 'primary' : ''))
      .join('')
    show(
      '第 ' + (i + 1) + ' 关 · 全部送达',
      '<div class="tabs">' +
        tabs +
        '</div><div class="profile c' +
        r +
        '">' +
        friend(r) +
        '<div><b>' +
        names[r] +
        '的回信 ' +
        pin(g) +
        '</b><p>' +
        reply(i, r) +
        '</p><small>来自' +
        names[g] +
        (path.via < 0 ? '' : ' · 谢谢' + names[path.via] + '替我捎来') +
        '</small></div></div>' +
        '<div class="tabs">' +
        btn('play' + i, '重播') +
        btn('card' + i, '纪念卡') +
        btn('retry' + i, '重玩本关') +
        '</div><div class="tabs">' +
        btn('collection' + i, '图鉴 · ' + Collection.count(state.won) + '/14') +
        btn('decorate' + i, lv.chapter === 1 ? '拼贴手帐' : '布置痛包') +
        '</div>',
      i < levels.length - 1
        ? btn('next' + (i + 1), '下一站 · ' + levels[i + 1].title, 'primary')
        : btn('album', '十关完成 · 看手帐', 'primary')
    )
  }
  function card(i, spoiler) {
    const lv = levels[i],
      sol = answer(i)
    show(
      chapters[lv.chapter],
      '<div class="tabs">' +
        btn('card' + i, '出题卡', spoiler ? '' : 'primary') +
        btn('spoiler' + i, '回信卡 · 含答案', spoiler ? 'primary' : '') +
        '</div><canvas width="900" height="1200" id="print"></canvas><small>可直接截图留念</small>',
      btn('save', '存相册') + btn('post', '发笔记', 'primary'),
      null,
      () => letters(i, lv.lead)
    )
    const canvas = $('print')
    const images = names.slice(0, lv.size).map((_, r) => {
      const image = new Image()
      image.src = 'art/friend' + r + (r >= 4 ? '.webp' : '.png')
      return image
    })
    const buttons = $('sheet').querySelectorAll('footer button')
    buttons.forEach((el) => (el.disabled = true))
    Promise.all(
      images.map(
        (image) =>
          new Promise((resolve) => {
            if (image.complete) resolve()
            else image.onload = image.onerror = resolve
          })
      )
    ).then(() => {
      if (!canvas.parentNode) return
      const c = canvas.getContext('2d')
      function text(s, x, y, size, color = '#51311f') {
        c.fillStyle = color
        c.font = 'bold ' + size + 'px sans-serif'
        c.fillText(s, x, y, 820)
      }
      c.fillStyle = '#fff1d3'
      c.fillRect(0, 0, 900, 1200)
      c.fillStyle = '#1f405b'
      c.fillRect(0, 0, 900, 189)
      text(
        chapters[lv.chapter] + '  /  ' + lv.kind + '  /  ' + (spoiler ? '回信卡 · 含答案' : '出题卡'),
        40,
        65,
        36,
        '#ffd977'
      )
      text(number(i) + '  ' + lv.title, 40, 148, 52, 'white')
      const pair = Game.match(lv, sol)
      text(schedule(lv) + (lv.bags.length ? '　捎带 ' + bagText(lv) : ''), 42, 240, 31)
      text(
        pair
          ? pair.rule + '，' + pair.guide + '。金边月星花，银边雨云叶。'
          : '每人收一件，不收自己的，心愿任选其一。',
        42,
        286,
        30
      )
      const step = 720 / lv.size
      images.forEach((img, r) => {
        const y = 308 + r * step,
          n = names[r],
          via = route(lv, sol[r], r).via
        c.fillStyle = ['#c1e6fa', '#ffcec4', '#c0edd9', '#e3d4ff', '#ffe190', '#c8e997'][r]
        c.fillRect(34, y, 832, step - 10)
        const h = step - 16,
          w = (img.naturalWidth * h) / (img.naturalHeight || 1)
        if (w) c.drawImage(img, 126 - w / 2, y + 3, w, h)
        text(n + '　带来' + pins[r] + '　' + at(lv.at[r]), 230, y + step * 0.36, 33)
        text(
          spoiler
            ? '收到 ' +
                names[sol[r]] +
                ' 的「' +
                pins[sol[r]] +
                '」' +
                (via < 0 ? '' : ' · ' + names[via] + '捎')
            : '想收　' + lv.wants[r].split('').join(' 或 '),
          230,
          y + step * 0.76,
          32
        )
      })
      text(
        spoiler ? names[lv.lead] + '说「' + lv.letter + '」' : '你能把每一份心意都送到吗？',
        40,
        1090,
        30
      )
      text('散场互赠局　/　' + lv.kind + '交换', 40, 1150, 30, '#ad532b')
      buttons.forEach((el) => (el.disabled = false))
    })
  }
  async function exportPrint(post) {
    const canvas = $('print')
    try {
      const ok = await Platform.exportCard(canvas, post, '散场互赠局')
      if (!ok) toast('当前环境暂不支持，可以截图留念')
      else if (!post) toast('已保存到相册')
    } catch (e) {
      toast('操作未完成，可以截图留念')
    }
  }
  function action(op, r, g) {
    if (!op || !ready) return
    const i = Number(op.slice(-1))
    switch (op.replace(/[0-9]+$/, '')) {
      case 'pick':
        return select(g)
      case 'note':
        if (selected < 0) return note(r)
        return place(selected, r)
      case 'place':
        if (selected >= 0) return place(selected, r)
        if (b[r] >= 0) return select(b[r])
        return note(r)
      case 'locate':
        selected = 0
        render()
        pulse(b.indexOf(0), 'happy')
        return
      case 'take':
        return setBoard(move(l, b, selected, -1).board)
      case 'pair': {
        const pair = Game.match(l, b)
        return show(
          pair.rule,
          '<p>现在分别是' +
            pair.left +
            '边、' +
            pair.right +
            '边。需要' +
            pair.guide +
            '。可以改送，或点提示找出要取回的礼物。</p>',
          btn('close', '自己改') + btn('hint', '提示', 'primary')
        )
      }
      case 'hint':
        return hint(0)
      case 'more':
        return hint(i)
      case 'undo':
        if (history[state.level].length) setBoard(history[state.level].pop(), true)
        return
      case 'reset':
        return show(
          '重新摆放？',
          '<p>所有礼物都会回到桌面。还可以撤销这一步。</p>',
          btn('close', '取消') + btn('yes', '重新摆放', 'primary'),
          () => setBoard(empty(l))
        )
      case 'yes': {
        const fn = accept
        close()
        if (fn) fn()
        return
      }
      case 'close':
        return back ? back() : close()
      case 'rules':
        return rules()
      case 'mute':
        state.sound = !state.sound
        persist()
        return rules()
      case 'motion':
        state.reduced = !state.reduced
        $('game').classList.toggle('reduced', state.reduced)
        persist()
        return rules()
      case 'album':
        return album()
      case 'collection':
      case 'decorate':
        close()
        return studio.open(Number.isInteger(i) ? i : -1, op.indexOf('decorate') === 0)
      case 'go':
        if (state.won[i]) return letters(i, levels[i].lead)
        return openLevel(i)
      case 'retry':
        return openLevel(i, true)
      case 'next':
        return openLevel(i)
      case 'send':
        if (!check(l, b).complete) return
        firstWin = state.won[state.level] ? -1 : state.level
        state.won[state.level] = true
        updateCollection()
        selected = -1
        render()
        persist()
        sound(true)
        return play(state.level)
      case 'play':
        return play(i)
      case 'skip':
        return delivered(i)
      case 'letter':
        return letters(Number(op.slice(-2, -1)), i)
      case 'card':
        return card(i, false)
      case 'spoiler':
        return card(i, true)
      case 'post':
        return exportPrint(true)
      case 'save':
        return exportPrint(false)
    }
  }
  let suppressUntil = 0
  document.addEventListener('click', (e) => {
    if (!$('studio').hidden || Date.now() < suppressUntil) return
    const target = e.target.closest('button,article')
    if (!target || target.disabled) return
    const article = target.closest('article')
    action(target.dataset.op, article ? Number(article.dataset.r) : -1, Number(target.dataset.g))
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('overlay').hidden) action('close')
  })
  function start(x, y, el, id) {
    if (!ready || drag || !$('overlay').hidden || !$('studio').hidden) return
    const target = el.closest('[data-g],.filled')
    if (!target) return
    const g =
      target.dataset.g === undefined
        ? b[Number(target.closest('article').dataset.r)]
        : Number(target.dataset.g)
    drag = { x, y, g, id }
  }
  function hover(x, y) {
    if (!drag || (!drag.ghost && Math.hypot(x - drag.x, y - drag.y) < 8)) return
    if (!drag.ghost) {
      drag.ghost = document.createElement('div')
      drag.ghost.id = 'ghost'
      drag.ghost.innerHTML = pin(drag.g)
      document.body.appendChild(drag.ghost)
    }
    drag.ghost.style.transform = 'translate(' + (x - 32) + 'px,' + (y - 80) + 'px)'
    const el = document.elementFromPoint(x, y)
    const target = el && el.closest('article')
    if (drag.target) drag.target.classList.remove('over')
    drag.target = target
    if (target) target.classList.add('over')
  }
  function stop(cancel) {
    const d = drag
    drag = null
    if (!d || !d.ghost) return
    suppressUntil = Date.now() + 180
    d.ghost.remove()
    if (d.target) {
      d.target.classList.remove('over')
      if (!cancel) place(d.g, Number(d.target.dataset.r))
    }
  }
  if (window.PointerEvent) {
    document.addEventListener('pointerdown', (e) => {
      if (e.isPrimary && e.button === 0) start(e.clientX, e.clientY, e.target, e.pointerId)
    })
    document.addEventListener('pointermove', (e) => {
      if (drag && e.pointerId === drag.id) hover(e.clientX, e.clientY)
    })
    document.addEventListener('pointerup', (e) => {
      if (drag && e.pointerId === drag.id) {
        hover(e.clientX, e.clientY)
        stop(false)
      }
    })
    document.addEventListener('pointercancel', () => stop(true))
  } else {
    document.addEventListener('touchstart', (e) => {
      const t = e.touches[0]
      start(t.clientX, t.clientY, e.target)
    })
    document.addEventListener(
      'touchmove',
      (e) => {
        if (drag) {
          e.preventDefault()
          hover(e.touches[0].clientX, e.touches[0].clientY)
        }
      },
      { passive: false }
    )
    document.addEventListener('touchend', () => stop(false))
    document.addEventListener('touchcancel', () => stop(true))
  }
  window.addEventListener('blur', () => stop(true))
  function layout() {
    const game = $('game'),
      style = getComputedStyle(game)
    const h = game.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    game.classList.toggle('short', h < 720)
    game.classList.toggle('tiny', h < 603)
    game.style.setProperty(
      '--unit',
      Math.min(game.clientWidth / 390, Math.max(0.81, h / 780), 1.23) + 'px'
    )
  }
  window.addEventListener('resize', layout)
  if (window.ResizeObserver) new ResizeObserver(layout).observe($('game'))
  $('album').innerHTML = icon('album')
  $('reset').innerHTML = icon('reset')
  $('undo').innerHTML = icon('undo') + '撤销'
  $('hint').innerHTML = icon('hint') + '提示'
  $('send').innerHTML = icon('send') + '按这张单送出'
  layout()
  load()
  Promise.race([Platform.init(), new Promise((resolve) => setTimeout(resolve, 1200))]).then((data) => {
    if (data === undefined) {
      readTimedOut = true
      toast('读取存档超时，本次试玩不会覆盖旧进度')
    }
    if (data && Array.isArray(data.boards) && Array.isArray(data.won)) {
      levels.forEach((lv, i) => {
        if (check(lv, data.boards[i]).board) state.boards[i] = data.boards[i]
        state.won[i] = data.won[i] === true && (!i || state.won[i - 1])
      })
      if (
        Number.isInteger(data.level) &&
        levels[data.level] &&
        (!data.level || state.won[data.level - 1])
      )
        state.level = data.level
      state.sound = data.sound !== false
      state.reduced = data.reduced === true
      state.display = Collection.restore(state.won, data.display)
      state.journal = Collection.restore(state.won, data.journal, true)
      saved = true
    }
    load()
    ready = true
    if (!state.level && b.every((g) => g < 0)) {
      setTimeout(() => {
        if (l === levels[0] && b[1] < 0 && selected < 0) pulse(1, 'nudge')
      }, 1100)
    }
  })
})()
