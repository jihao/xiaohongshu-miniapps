// 解谜桌上的徽章归四位朋友，收藏品是另外送给玩家的纪念品。
const Collection = (function () {
  const pieces = [
    {
      name: '雨中纸船',
      material: '银边 · 透明滴胶',
      from: '小满',
      note: '雨停了，纸船也靠岸了。这一枚留给撑伞的你。',
    },
    {
      name: '月光返场',
      material: '金边 · 贝母珐琅',
      from: '阿桃',
      note: '返场那首歌的第一小节，我偷偷藏进了月亮里。',
    },
    {
      name: '云端晴虹',
      material: '银边 · 幻彩珠光',
      from: '可可',
      note: '你看，云背面还有一道彩虹。还好我们等到了雨停。',
    },
    {
      name: '星夜舞台',
      material: '金边 · 紫晶流沙',
      from: '七喜',
      note: '灯灭之前，我把整座舞台装进了这颗星星。',
    },
    { name: '草莓票根' },
    { name: '蓝缎蝴蝶结' },
    { name: '散场拍立得' },
    { name: '心形珠链' },
    {
      name: '雏菊来信',
      from: '南枝',
      material: '压花 · 棉纸',
      note: '我把帽子上的小雏菊压成了贴纸，陪你开启第一页。',
    },
    {
      name: '猫咪花车',
      from: '小满',
      material: '烫金 · 模切',
      note: '卖花的摊主去喝茶了，小黑猫替她看了整整一下午。',
    },
    {
      name: '樱月垂星',
      from: '阿桃',
      material: '贝母 · 镭射',
      note: '把月亮贴到左页，今晚就能从这里看见春天。',
    },
    {
      name: '向阳日晷',
      from: '南枝',
      material: '浮雕 · 金箔',
      note: '在另一页留住太阳，合上手帐就能让日月碰面。',
    },
    {
      name: '纸舟漂流瓶',
      from: '可可',
      material: '透明 · 银箔',
      note: '还记得第一晚那艘纸船吗？今天它漂到了河边。',
    },
    {
      name: '花桥相见',
      from: '小满',
      material: '珍珠膜 · 樱粉',
      note: '这座桥替我们把两页连在一起。下次见面就在桥上吧。',
    },
    {
      name: '茸茸小鹿',
      from: '小鹿',
      material: '短绒 · 刺绣',
      note: '把最后一个绒套翻过来，里面还藏着这只小家伙。',
    },
    {
      name: '心跳掌机',
      from: '七喜',
      material: '透明亚克力',
      note: '我在像素里按下存档，下一次漫展一起读档吧。',
    },
    {
      name: '彩虹流星',
      from: '南枝',
      material: '五彩流沙',
      note: '穿过三站的灯光，星星身后也拖出了彩虹。',
    },
    {
      name: '并肩放映',
      from: '阿桃',
      material: '周年限定 · 烫金票卡',
      note: '十次见面，你总在替我们留位置。这次，最好的座位留给你。',
    },
  ]
  const grants = [[0, 4], [1, 5], [2, 3, 6, 7], [8, 9], [10, 11], [12, 13], [14], [15], [16], [17]]
  const bags = ['蜜桃格纹', '星夜限定']
  const levelOf = (id) => grants.findIndex((ids) => ids.includes(id))
  const owns = (won, id) => won[levelOf(id)] === true
  const series = [
    [0, 1, 2, 3],
    [8, 9, 10, 11, 12, 13],
    [14, 15, 16, 17],
  ]
  const count = (won) => series.reduce((n, ids) => n + ids.filter((id) => owns(won, id)).length, 0)
  const sticker = (id) => id >= 8 && id < 14
  const collectionOf = (id) => (sticker(id) ? 1 : id >= 14 ? 2 : 0)
  const journalArt = 'art/journal.webp'
  const src = (id) =>
    id >= 8 ? 'art/item' + id + '.webp' : 'art/' + (id < 4 ? 'gem' + id : 'extra' + (id - 4)) + '.png'
  const bagSrc = (id) => 'art/bag' + id + '.webp'
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
  // 包面是单位正方形。坐标均指中心点，装饰可略盖滚边。
  function normalize(p) {
    const size = clamp(p.size, 0.12, 0.34)
    const margin = size / 2
    const paper = sticker(p.id)
    return {
      id: p.id,
      x: paper
        ? p.x < 0.5
          ? clamp(p.x, 0.04 + margin, 0.47 - margin)
          : clamp(p.x, 0.53 + margin, 0.96 - margin)
        : clamp(p.x, 0.065 + margin, 0.935 - margin),
      y: paper ? clamp(p.y, 0.19 + margin, 0.78 - margin) : clamp(p.y, 0.395 + margin, 0.91 - margin),
      size,
      angle: ((p.angle % 360) + 360) % 360,
    }
  }
  function restore(won, raw, paper = false) {
    const result = { bag: !paper && won[2] && raw && raw.bag === 1 ? 1 : 0, items: [] }
    if (!raw || !Array.isArray(raw.items)) return result
    raw.items.forEach((p) => {
      if (
        !p ||
        sticker(p.id) !== paper ||
        !owns(won, p.id) ||
        result.items.some((old) => old.id === p.id)
      )
        return
      if ([p.x, p.y, p.angle, p.size].every(Number.isFinite)) result.items.push(normalize(p))
    })
    return result
  }
  const layouts = [
    [
      [0, 0.4, 0.63, 0.29, -11],
      [4, 0.65, 0.67, 0.31, 14],
    ],
    [
      [4, 0.36, 0.75, 0.3, -8],
      [0, 0.33, 0.56, 0.24, -15],
      [1, 0.59, 0.65, 0.3, 10],
      [5, 0.75, 0.54, 0.2, 13],
    ],
    [
      [6, 0.49, 0.645, 0.29, -5],
      [4, 0.745, 0.75, 0.24, 8],
      [0, 0.2, 0.56, 0.19, -14],
      [1, 0.75, 0.55, 0.2, 13],
      [2, 0.23, 0.765, 0.22, 5],
      [3, 0.565, 0.75, 0.18, 12],
      [5, 0.405, 0.504, 0.16, -10],
      [7, 0.34, 0.68, 0.18, 16],
    ],
  ]
  function template(won, paper = false, showCharms = false) {
    const spread = [
      [8, 0.214, 0.312, 0.25, -13],
      [9, 0.737, 0.62, 0.28, 6],
      [10, 0.322, 0.523, 0.24, 10],
      [11, 0.68, 0.32, 0.22, -14],
      [12, 0.151, 0.64, 0.17, -9],
      [13, 0.855, 0.395, 0.17, 10],
    ]
    const charms = [
      [0, 0.215, 0.55, 0.19, -6],
      [1, 0.8, 0.57, 0.19, 9],
      [14, 0.385, 0.61, 0.26, -10],
      [15, 0.655, 0.61, 0.26, 12],
      [16, 0.79, 0.753, 0.2, -8],
      [17, 0.46, 0.755, 0.255, 6],
    ]
    const list = paper
      ? spread.filter((row) => won[levelOf(row[0])])
      : showCharms
      ? charms.filter((row) => won[levelOf(row[0])])
      : layouts[Math.min(2, won.lastIndexOf(true))] || []
    return list.map(([id, x, y, size, angle]) => normalize({ id, x, y, size, angle }))
  }
  function add(items, id) {
    if (items.some((p) => p.id === id)) return items
    const spots = sticker(id)
      ? [
          [0.25, 0.44],
          [0.75, 0.47],
          [0.25, 0.645],
          [0.75, 0.64],
          [0.34, 0.33],
          [0.64, 0.34],
        ]
      : [
          [0.5, 0.65],
          [0.26, 0.55],
          [0.74, 0.74],
          [0.74, 0.55],
          [0.26, 0.74],
          [0.5, 0.5],
          [0.5, 0.8],
          [0.18, 0.66],
          [0.82, 0.66],
        ]
    const dist = (spot) =>
      items.reduce((d, p) => Math.min(d, Math.hypot(p.x - spot[0], p.y - spot[1]) - p.size / 2), 1)
    const [x, y] = spots.reduce((a, b) => (dist(a) >= dist(b) ? a : b))
    return items.concat(normalize({ id, x, y, size: items.length < 3 ? 0.24 : 0.18, angle: 0 }))
  }
  function mount({ state, save, sound, toast, exit }) {
    const root = document.getElementById('studio')
    const get = (id) => document.getElementById(id)
    const img = (id) => `<img src="${src(id)}" draggable="false" alt="${pieces[id].name}">`
    const btn = (op, label, css = '', disabled = false) =>
      `<button class="${css}" data-do="${op}" ${disabled ? 'disabled' : ''}>${label}</button>`
    const bagImg = (id) => `<img src="${bagSrc(id)}" alt="${bags[id]}" draggable="false">`
    const has = (id) => owns(state.won, id)
    const star = `<svg viewBox="0 0 24 24"><path d="M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1Z"/></svg>`
    let selected = -1,
      returning = -1,
      page = '',
      pointer = null,
      ignore = false
    let field = 'display',
      group = 0,
      charms = false
    const stacks = { display: [], journal: [] }
    let history = stacks.display
    function switchTo(paper) {
      field = paper ? 'journal' : 'display'
      history = stacks[field]
      selected = -1
    }
    function active() {
      return state[field].items.find((p) => p.id === selected)
    }
    function commit(next) {
      if (JSON.stringify(next) === JSON.stringify(state[field])) return
      history.push(state[field])
      if (history.length > 40) history.shift()
      state[field] = next
      save()
    }
    function change(items) {
      commit({ bag: state[field].bag, items })
    }
    function update(p) {
      change(state[field].items.map((old) => (old.id === p.id ? normalize(p) : old)))
    }
    function screen(name, content) {
      page = name
      root.hidden = false
      root.focus()
      root.className = name
      root.innerHTML = `<div class="atelier">${content}</div>`
      root.scrollTop = 0
      get('toast').hidden = true
    }
    function leave() {
      root.hidden = true
      root.innerHTML = ''
      page = ''
      exit(returning)
    }
    const tabName = ['雨夜徽章', '市集贴纸', '挂件与票卡']
    function nav(tab) {
      return `<div class="studioNav">${btn(
        'leave',
        returning < 0 ? '‹ 返回' : '‹ 回信',
        'return'
      )}<div>${['shelf', 'journal', 'bag']
        .map((k, j) => btn(k, ['图鉴', '手帐', '痛包'][j], tab === k ? 'on' : ''))
        .join('')}</div><b>${count(state.won)}/14</b></div>`
    }
    function pack(i) {
      returning = i
      const sender = Game.names[Game.levels[i].lead]
      group = Math.min(2, Math.floor(i / 3))
      root.dataset.series = group
      screen(
        'unbox',
        `<div class="prize">
        <div class="eyebrow">第 ${i + 1} 关　·　${i === 9 ? '十关全部送达' : '首次送达'}</div>
        <h2>${
          group === 1 ? '手帐里夹着一份惊喜' : i === 9 ? '最后一张票，给你' : '还有一份，给你的！'
        }</h2>
        <p>${sender}悄悄递来一个鼓鼓的信封</p>
        ${btn(
          'reveal:' + grants[i][0],
          `<span class="envelope"><span>${
            group === 1 ? '赠　一起逛市集的你' : '致　一起散场的你'
          }</span><i>♥</i></span>`,
          'parcel'
        )}
        ${btn('reveal:' + grants[i][0], '拆开礼物', 'gold')}
        ${btn('leave', '直接收好，看回信', 'skipGift')}</div>`
      )
    }
    function detail(id, fresh) {
      const p = pieces[id],
        i = levelOf(id),
        more = fresh && (id === 2 || (sticker(id) && id % 2 === 0))
      group = collectionOf(id)
      root.dataset.series = group
      const bonus =
        fresh && id < 4
          ? id === 0
            ? bagImg(0) + img(4)
            : id === 1
            ? img(5)
            : id === 2
            ? img(6)
            : img(7) + bagImg(1)
          : ''
      const line = ['蜜桃格纹包 · 草莓票根', '蓝缎蝴蝶结', '散场拍立得', '心形珠链 · 星夜限定包'][id]
      const accent = ['#229cd8', '#f79445', '#df80ca', '#b370f3'][id] || '#fbab58'
      const sparks = Array.from(
        { length: 12 },
        (_, n) =>
          `<i style="transform:rotate(${n * 30}deg) translateY(-${n % 2 ? 40 : 47}%);animation-delay:${
            n * 0.075
          }s">${star}</i>`
      ).join('')
      screen(
        'unbox',
        `<div class="prize" style="--accent:${accent}">
        <div class="eyebrow">${
          fresh
            ? id === 3
              ? '四枚集齐 · 限定包已解锁'
              : id === 13
              ? '六张集齐 · 花桥纪念章'
              : id === 17
              ? '十站留念 · 周年限定'
              : '新收藏 · ' + tabName[group]
            : tabName[group] + ' · 第 ' + (i + 1) + ' 关'
        }</div>
        <h2>${p.name}</h2>
        <div class="material">${p.material}</div>
        ${btn(
          'shine',
          `<span class="aura">${sparks}</span><span class="jewel">${img(
            id
          )}<i style="-webkit-mask-image:url(${src(id)});mask-image:url(${src(id)})"></i></span>`,
          'heroGem'
        )}
        <div class="quote">“${p.note}” <b>—— ${p.from}</b></div>
        ${bonus ? `<div class="bonus">${bonus}<span>同时解锁<br><b>${line}</b></span></div>` : ''}
        ${
          more
            ? btn('reveal:' + (id + 1), id === 2 ? '信封里还有一枚！' : '揭开下一张贴纸', 'gold')
            : btn('wear:' + id, sticker(id) ? '贴进双页手帐' : '别到痛包上', 'gold')
        }
        ${btn(fresh ? 'leave' : 'shelf', fresh ? '收好，看回信' : '返回图鉴', 'skipGift')}</div>`
      )
      if (fresh) sound(true)
    }
    function shelf() {
      root.dataset.series = group
      const ids = series[group],
        got = ids.filter(has).length
      const info =
        group === 0
          ? state.won[2]
            ? '四枚集齐，星夜限定包已解锁'
            : '集齐雨夜四枚，解锁星夜限定包'
          : group === 1
          ? state.won[5]
            ? '六张集齐，手帐加盖花桥纪念章'
            : '集齐六张贴纸，解锁花桥纪念章'
          : '通关第 10 关，领取周年双人票卡'
      screen(
        'library',
        nav('shelf') +
          `<div class="series">${tabName
            .map((t, k) => btn('series:' + k, t, k === group ? 'on' : ''))
            .join('')}</div>
      <h2>${tabName[group]} · ${got}/${ids.length}</h2>
      <div class="caseGrid">${ids
        .map((id) => {
          const p = pieces[id]
          return btn(
            'view:' + id,
            `<small>第 ${levelOf(id) + 1} 关</small>${img(id)}<b>${
              has(id) ? p.name : '未收集'
            }</b><span>${has(id) ? p.material : '通关获得'}</span>`,
            has(id) ? 'specimen' : 'specimen locked',
            !has(id)
          )
        })
        .join('')}</div>
      <div class="setBonus">${!group ? bagImg(1) : ''}<span>${info}</span></div>
      ${
        got
          ? btn(group === 1 ? 'journal' : 'bag', group === 1 ? '拼贴我的手帐' : '布置我的痛包', 'gold')
          : btn('leave', '返回交换', 'gold')
      }`
      )
    }
    const pct = (f) => Math.round(f * 10000) / 100 + '%'
    function style(p) {
      return `left:${pct(p.x)};top:${pct(p.y)};width:${pct(p.size)};height:${pct(
        p.size
      )};transform:translate(-50%,-50%) rotate(${p.angle}deg)`
    }
    function editor() {
      const d = state[field],
        a = active(),
        paper = field === 'journal',
        open = state.won[paper ? 3 : 0]
      root.dataset.series = paper ? 1 : 0
      const choice = bags
        .map((label, k) =>
          btn(
            'theme:' + k,
            k && !state.won[2] ? '集齐解锁' : label,
            (d.bag === k ? 'on ' : '') + 'swatch shade' + k,
            !open || (k === 1 && !state.won[2])
          )
        )
        .join('')
      const placed = d.items
        .map(
          (p) =>
            `<button data-item="${p.id}" data-do="select:${p.id}" class="onBag ${
              selected === p.id ? 'selected' : ''
            }" style="${style(p)}">${img(p.id)}</button>`
        )
        .join('')
      const tray = (paper ? series[1] : charms ? series[2] : [0, 1, 2, 3, 4, 5, 6, 7])
        .map((id) => {
          const equipped = d.items.some((item) => item.id === id)
          return btn(
            'wear:' + id,
            img(id) +
              (equipped ? '<i>✓</i>' : '') +
              (has(id) ? '' : `<small>第${levelOf(id) + 1}关</small>`),
            'swatchItem' + (selected === id ? ' active' : '') + (has(id) ? '' : ' locked'),
            !has(id)
          )
        })
        .join('')
      const tool = (op, label, disabled) => btn(op, label, 'miniTool', !a || disabled)
      screen(
        'workshop',
        nav(paper ? 'journal' : 'bag') +
          `<div class="theme">${
            paper ? '周末手帐市集 · ' + series[1].filter(has).length + '/6' : choice
          }</div>
        <div class="stage"><div id="bagArea">${
          paper ? '<img src="art/journal.webp" alt="空白手帐">' : bagImg(d.bag)
        }${paper && state.won[5] ? '<b class="stamp">花桥<br>留念</b>' : ''}${placed}
        ${
          d.items.length
            ? ''
            : `<div class="bagPrompt">${
                paper
                  ? open
                    ? '贴上第一张吧'
                    : '第 4 关解锁手帐'
                  : open
                  ? '点下方收藏，或拖进包里'
                  : '通关第 1 关解锁痛包'
              }</div>`
        }
        </div></div>
        <div class="tip">${
          a
            ? pieces[a.id].name + '　·　拖动或点空白处移动'
            : open
            ? '选择一件收藏，调整大小和角度'
            : paper
            ? '通关第四关，获得第一对贴纸'
            : '先帮朋友们交换徽章吧'
        }</div>
        <div class="tools">
        ${tool('rotateL', '↶ 左旋')}${tool('rotateR', '↷ 右旋')}${tool(
            'shrink',
            '缩小',
            a && a.size <= 0.12
          )}
        ${tool('grow', '放大', a && a.size >= 0.34)}${tool(
            'front',
            '置顶',
            a && a === d.items[d.items.length - 1]
          )}${tool('remove', '取下')}</div>
        ${
          !paper && state.won[6]
            ? btn('switchTray', charms ? '切换到徽章和配饰 ⇄' : '切换到挂件和票卡 ⇄', 'switchTray')
            : ''
        }<div class="palette">${tray}</div>
        <div class="editActions">${btn('undo', '撤销', '', !history.length)}${btn(
            'auto',
            '一键搭配',
            '',
            !open
          )}
        ${
          open
            ? btn('poster', paper ? '晒手帐' : '晒痛包', 'gold', !d.items.length)
            : btn('leave', '去交换', 'gold')
        }</div>`
      )
    }
    function wear(id) {
      if (!has(id)) return
      switchTo(sticker(id))
      charms = id >= 14
      const list = state[field].items
      if (!list.some((p) => p.id === id)) sound(false)
      change(add(list, id))
      selected = id
      editor()
    }
    async function poster() {
      const data = state[field]
      const paper = field === 'journal'
      const urls = [paper ? journalArt : bagSrc(data.bag)].concat(data.items.map((p) => src(p.id)))
      screen(
        'poster',
        `<h2>我的散场纪念</h2><canvas width="900" height="1200" id="bagPhoto"></canvas>
        <div class="tip">可直接截图留念</div>
        <div class="editActions">${btn('edit', '继续布置')}${btn('saveBag', '存相册', '', true)}${btn(
          'postBag',
          '发笔记',
          'gold',
          true
        )}</div>`
      )
      const canvas = get('bagPhoto')
      try {
        const images = await Promise.all(
          urls.map(
            (url) =>
              new Promise((resolve, reject) => {
                const image = new Image()
                image.onload = () => resolve(image)
                image.onerror = reject
                image.src = url
              })
          )
        )
        if (!canvas.parentElement) return
        const c = canvas.getContext('2d')
        const grad = c.createLinearGradient(0, 0, 0, 1200)
        grad.addColorStop(0, data.bag ? '#171735' : '#fff0ce')
        grad.addColorStop(1, data.bag ? '#54478b' : '#f9a4a4')
        c.fillStyle = grad
        c.fillRect(0, 0, 900, 1200)
        c.fillStyle = data.bag ? '#fff7de' : '#77372c'
        c.textAlign = 'center'
        c.font = 'bold 30px sans-serif'
        c.fillText(
          paper ? '散 场 互 赠 局    /    双 页 手 帐' : '散 场 互 赠 局    /    收 藏 系 列',
          450,
          100
        )
        c.font = 'bold 58px sans-serif'
        c.fillText(paper ? '✦ 周末手帐市集 ✦' : '✦ 我的交换纪念 ✦', 450, 186)
        c.shadowColor = '#30123755'
        c.shadowBlur = 26
        c.shadowOffsetY = 18
        if (paper) {
          c.drawImage(images[0], 40, 331, 820, 594)
        } else c.drawImage(images[0], 40, 218, 820, 820)
        c.shadowBlur = 6
        c.shadowOffsetY = 5
        data.items.forEach((item, i) => {
          const size = item.size * 820
          c.save()
          c.translate(40 + item.x * 820, 218 + item.y * 820)
          c.rotate((item.angle * Math.PI) / 180)
          c.drawImage(images[i + 1], -size / 2, -size / 2, size, size)
          c.restore()
        })
        c.shadowColor = 'transparent'
        if (paper && state.won[5]) {
          c.save()
          c.translate(40 + 820 * 0.408, 218 + 820 * 0.731)
          c.rotate(-0.22)
          c.lineWidth = 4
          c.strokeStyle = c.fillStyle = '#ad4830'
          c.beginPath()
          c.arc(0, 0, 40, 0, Math.PI * 2)
          c.stroke()
          c.font = 'bold 25px sans-serif'
          c.fillText('花桥', 0, -3)
          c.fillText('留念', 0, 24)
          c.restore()
        }
        c.font = 'bold 32px sans-serif'
        c.fillText(
          paper
            ? '市集贴纸  ' + series[1].filter(has).length + ' / 6'
            : bags[data.bag] + '   ·   已收集 ' + count(state.won) + ' / 14',
          450,
          1120
        )
        root.querySelectorAll('.editActions button').forEach((el) => (el.disabled = false))
      } catch (e) {
        if (canvas.parentElement) toast('纪念图生成失败，请返回重试')
      }
    }
    async function publish(post) {
      try {
        const ok = await Platform.exportCard(
          get('bagPhoto'),
          post,
          field === 'journal' ? '我的市集手帐' : '我的散场痛包'
        )
        if (!ok) toast('当前环境不支持，可以截图留念')
        else if (!post) toast('已保存到相册')
      } catch (e) {
        toast('操作未完成，可以截图留念')
      }
    }
    function touchup(op) {
      const a = active()
      if (!a) return
      if (op === 'remove') {
        change(state[field].items.filter((p) => p !== a))
        selected = -1
      } else if (op === 'front') {
        change(state[field].items.filter((p) => p !== a).concat(a))
      } else {
        const p = Object.assign({}, a)
        if (op === 'rotateL') p.angle -= 15
        if (op === 'rotateR') p.angle += 15
        if (op === 'grow') p.size += 0.03
        if (op === 'shrink') p.size -= 0.03
        update(p)
      }
      editor()
    }
    function handle(action) {
      const [op, v] = action.split(':'),
        id = Number(v)
      switch (op) {
        case 'leave':
          return leave()
        case 'reveal':
          return detail(id, true)
        case 'view':
          return detail(id, false)
        case 'shine': {
          const gem = root.querySelector('.heroGem')
          gem.classList.remove('lit')
          void gem.offsetWidth
          gem.classList.add('lit')
          sound(false)
          return
        }
        case 'switchTray':
          charms = !charms
          selected = -1
          return editor()
        case 'series':
          group = id
          return shelf()
        case 'bag':
          switchTo(false)
          charms = group === 2 && state.won[6]
          group = charms ? 2 : 0
          return editor()
        case 'journal':
          switchTo(true)
          group = 1
          return editor()
        case 'shelf':
          return shelf()
        case 'edit':
          return editor()
        case 'wear':
          return wear(id)
        case 'select':
          selected = selected === id ? -1 : id
          return editor()
        case 'theme':
          if (state.won[0] && (!id || state.won[2])) commit({ bag: id, items: state[field].items })
          return editor()
        case 'auto':
          change(template(state.won, field === 'journal', charms))
          selected = -1
          sound(false)
          return editor()
        case 'undo':
          if (history.length) {
            state[field] = history.pop()
            selected = -1
            save()
          }
          return editor()
        case 'poster':
          return poster()
        case 'saveBag':
          return publish(false)
        case 'postBag':
          return publish(true)
        default:
          return touchup(op)
      }
    }
    root.addEventListener('click', (e) => {
      e.stopPropagation()
      if (ignore || pointer) return
      const t = e.target.closest('[data-do]')
      if (t && !t.disabled) return handle(t.dataset.do)
      if (page === 'workshop' && active() && e.target.closest('#bagArea')) {
        const rect = get('bagArea').getBoundingClientRect()
        update(
          Object.assign({}, active(), {
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
          })
        )
        editor()
      }
    })
    // 拖动预览只改 DOM，放手才提交一次。取消和滑出包面都不改存档。
    function down(target, x, y, key) {
      if (page !== 'workshop' || pointer) return
      const el = target.closest('.onBag,.swatchItem')
      if (!el || el.disabled) return
      const id = Number(el.dataset.do.split(':')[1])
      const rect = get('bagArea').getBoundingClientRect()
      const old = state[field].items.find((p) => p.id === id)
      const placed = el.classList.contains('onBag')
      const base = old || { id, size: 0.21, angle: 0 }
      pointer = {
        x,
        y,
        key,
        rect,
        base,
        dx: placed ? old.x - (x - rect.left) / rect.width : 0,
        dy: placed ? old.y - (y - rect.top) / rect.height : 0,
      }
    }
    function move(x, y) {
      const d = pointer
      if (!d || (!d.el && Math.hypot(x - d.x, y - d.y) < 6)) return
      if (!d.el) {
        d.el = root.querySelector('[data-item="' + d.base.id + '"]')
        if (!d.el) {
          d.el = document.createElement('span')
          d.el.className = 'onBag'
          d.el.innerHTML = img(d.base.id)
          get('bagArea').appendChild(d.el)
        }
        d.el.classList.add('selected', 'moving')
      }
      const u = (x - d.rect.left) / d.rect.width,
        v = (y - d.rect.top) / d.rect.height
      d.inBounds =
        u >= 0 &&
        u <= 1 &&
        v >= (field === 'journal' ? 0.15 : 0.26) &&
        v <= (field === 'journal' ? 0.85 : 1)
      d.next = normalize(Object.assign({}, d.base, { x: u + d.dx, y: v + d.dy }))
      d.el.style.cssText = style(d.next)
      d.el.style.opacity = d.inBounds ? '1' : '.5'
    }
    function up(cancel) {
      const d = pointer
      pointer = null
      if (!d || !d.el) return
      ignore = true
      setTimeout(() => (ignore = false), 100)
      if (d.inBounds && !cancel) {
        selected = d.next.id
        if (active()) update(d.next)
        else change(state[field].items.concat(d.next))
        sound(false)
      }
      editor()
    }
    if (window.PointerEvent) {
      root.addEventListener('pointerdown', (e) => {
        if (e.isPrimary && e.button === 0) down(e.target, e.clientX, e.clientY, e.pointerId)
      })
      window.addEventListener('pointermove', (e) => {
        if (pointer && pointer.key === e.pointerId) move(e.clientX, e.clientY)
      })
      window.addEventListener('pointerup', (e) => {
        if (pointer && pointer.key === e.pointerId) {
          move(e.clientX, e.clientY)
          up(false)
        }
      })
      window.addEventListener('pointercancel', (e) => {
        if (pointer && pointer.key === e.pointerId) up(true)
      })
    } else {
      root.addEventListener('touchstart', (e) =>
        down(e.target, e.touches[0].clientX, e.touches[0].clientY)
      )
      root.addEventListener(
        'touchmove',
        (e) => {
          if (pointer) {
            e.preventDefault()
            move(e.touches[0].clientX, e.touches[0].clientY)
          }
        },
        { passive: false }
      )
      root.addEventListener('touchend', () => up(false))
      root.addEventListener('touchcancel', () => up(true))
    }
    window.addEventListener('blur', () => up(true))
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (page === 'poster') editor()
        else leave()
      }
    })
    function open(i, edit) {
      returning = i
      selected = -1
      group = Math.min(2, Math.floor((i >= 0 ? i : state.level) / 3))
      switchTo(group === 1)
      charms = group === 2 && state.won[6]
      if (edit) editor()
      else shelf()
    }
    return { open, pack }
  }
  return { mount, count, grants, restore, normalize, template, add }
})()
if (typeof module !== 'undefined') module.exports = Collection
