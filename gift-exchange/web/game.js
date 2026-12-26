// 数据对应 docs/levels.md 的前十关。board[收件人] 是制作者编号，-1 代表空位。
const Game = (function () {
  const names = ['小满', '阿桃', '可可', '七喜', '南枝', '小鹿']
  const pins = Array.from('雨月云星花叶')
  const levels = [
    {
      title: '初次见面',
      intro: '散场了，四个人终于在同一把伞下碰头。先帮大家把徽章放进信封吧。',
      places: ['场馆外的长椅'],
      at: ['1', '1', '1', '1'],
      bags: [],
      pair: null,
      wants: ['月星', '雨', '雨月', '雨云'],
      notes: [
        '夜场纪念册还差月亮或星星。',
        '第一次见面那天在下雨。我只想留一枚雨。',
        '月亮和雨滴，都配我包上的蓝丝带。',
        '给一起等过雨停的朋友留一枚云或雨。',
      ],
      tips: [
        '谁只写了一个心愿？',
        '三个人都喜欢雨，只有一个人没写第二个图案。',
        '把小满带来的雨送给阿桃。再看可可和七喜还缺什么。',
      ],
      lead: 1,
      letter: '你还记得那天呀。我把雨别在了我们第一张合照旁边。',
    },
    {
      title: '东门见',
      intro: '小满先走，可可只到东门。阿桃有个空口袋，愿意帮大家捎一枚。',
      places: ['西门集合', '东门检票'],
      at: ['1', '12', '2', '12'],
      bags: [1],
      pair: null,
      wants: ['云星', '云星', '雨', '月云'],
      notes: [
        '我想把今晚的云或星带回家。',
        '想留一枚云，或者一颗星。',
        '来晚了，还能给我留滴雨吗？',
        '月亮或云，哪枚都像今晚的窗外。',
      ],
      tips: [
        '可可唯一喜欢的徽章现在在哪儿？',
        '阿桃和七喜都经过两站，只有带包的能捎。',
        '把雨放进可可的信封，阿桃会在西门接件、东门送达。',
      ],
      lead: 2,
      letter: '阿桃一摊开手，我就知道小满没忘记我。',
    },
    {
      title: '赶不上末班车的云',
      intro: '七喜先赶车，可可还在取包。小满说，这次换我来跑一趟。',
      places: ['天桥口', '末班车站'],
      at: ['12', '12', '2', '1'],
      bags: [0],
      pair: null,
      wants: ['月云', '雨星', '月星', '月云'],
      notes: [
        '月亮和云都能贴住票夹上的划痕。',
        '雨也好，星也好，我喜欢会落下来的。',
        '我想要一枚月或星，送给今晚的自己。',
        '月亮或者云，出发前能拿到就好。',
      ],
      tips: [
        '先看七喜走的时候，有哪几件已经到场。',
        '七喜不会出现在②。帮手不能从②把云带回①。',
        '先把月给七喜。可可要的星可以请小满捎。',
      ],
      lead: 3,
      letter: '车窗里有两个月亮，一枚在天上，另一枚在我袖口。',
    },
    {
      title: '两张贴纸，一条边',
      intro: '南枝第一次来。她带了本折页册，小满和七喜答应帮她把第一页的边框拼整齐。',
      places: ['手帐摊前'],
      at: ['1', '1', '1', '1', '1'],
      bags: [],
      pair: [0, 3, true],
      wants: ['月云', '雨星', '雨花', '雨花', '雨月'],
      notes: [
        '月亮或云，我想贴在第一页左边。',
        '雨滴或星星，刚好当日期标。',
        '雨和花，哪种都能贴在空白处。',
        '给我留雨或花，等小满一起贴。',
        '第一页想收下雨，或者月亮。',
      ],
      tips: [
        '不看合页，先找只有一个人想收的图案。',
        '云只有小满写了，星只有阿桃写了。云的边框是什么？',
        '小满拿银边云，七喜要同边，只能拿银边雨。',
      ],
      lead: 4,
      letter: '把书合上再打开，那条银色波纹刚好连成一条小河。',
    },
    {
      title: '把两种光贴在一起',
      intro: '阿桃喜欢月光，南枝喜欢阳光。她们约好这页左边和右边各用一种边框。',
      places: ['印刷摊'],
      at: ['1', '1', '1', '1', '1'],
      bags: [],
      pair: [1, 4, false],
      wants: ['月星', '雨云星', '月花', '雨月花', '雨云'],
      notes: [
        '月亮、星星，想留一点光。',
        '雨、云或者星，想贴满一整片天。',
        '给我月或花吧。',
        '雨、月、花，哪个都能配这张照片。',
        '雨或云，都适合压在手帐角上。',
      ],
      tips: [
        '哪位合页搭档还没选图案，就已经确定了边框？',
        '南枝的两个候选都是银边，阿桃要拿金边。',
        '阿桃的三个心愿中，金边只有星。',
      ],
      lead: 1,
      letter: '从今天起，一半晴天，一半下雨，都是我们这页的天气。',
    },
    {
      title: '贴纸比我晚到',
      intro: '小满得先回家。她和可可约好，哪怕不在一起，也要把两张贴纸拼成一对。',
      places: ['摊位撤展', '河畔长椅'],
      at: ['1', '12', '2', '2', '12'],
      bags: [4],
      pair: [0, 2, true],
      wants: ['月星', '云星', '雨花', '雨花', '雨月星'],
      notes: [
        '月或星都好，我走之前就要装好。',
        '云、星，想给日记加一小片天空。',
        '雨或者花，我要和小满拼页。',
        '雨和花都还没收到过。',
        '我带了大信封，还想收雨、月或星。',
      ],
      tips: [
        '小满能等到星吗？',
        '小满只能收月，可可就得在雨和花里挑一枚金边。',
        '先给可可花，再请南枝把雨带给七喜。',
      ],
      lead: 0,
      letter: '可可发来了她那半页的照片。原来两枚金边隔着屏幕也能拼上。',
    },
    {
      title: '小鹿的最后一个口袋',
      intro: '小鹿来帮忙了。挂件容易刮花，她只有一个空绒套，一路只能替别人带一件。',
      places: ['签绘区', '寄存处'],
      at: ['1', '1', '2', '2', '12', '12'],
      bags: [5],
      pair: null,
      wants: ['月花', '花叶', '雨月', '雨叶', '月星', '云星'],
      notes: [
        '相框旁边想挂月亮或花。',
        '花或叶，我的包上缺点植物。',
        '能替我带来雨或月吗？',
        '下雨天，最喜欢看雨和叶。',
        '想把月或星挂在相机上。',
        '我想要云或星，小小一枚就够了。',
      ],
      tips: [
        '谁无论选哪一件，都要用掉小鹿的绒套？',
        '可可只在②出现，雨和月的主人都只在①。绒套得给可可留着。',
        '让七喜亲手接过小鹿的叶，阿桃就只能收花。',
      ],
      lead: 5,
      letter: '本来还怕弄丢，一低头，雨滴已经挂在可可包上晃啦。',
    },
    {
      title: '挂绳的两端',
      intro: '可可和七喜买了一根双头挂绳，要用两种不同的边框区分各自那端。',
      places: ['寄卖区', '会场中庭'],
      at: ['1', '1', '2', '2', '12', '12'],
      bags: [4],
      pair: [2, 3, false],
      wants: ['月星叶', '雨星花', '月叶', '雨月云', '雨星', '云花'],
      notes: [
        '月、星、叶，别让我空着包走呀。',
        '雨或星或花，都配我的相机。',
        '我想要月亮或者叶子。',
        '雨滴、月亮、云，我都喜欢。',
        '给我雨或星，我还能帮忙捎一份。',
        '我的钥匙扣上还缺云或花。',
      ],
      tips: [
        '先试想可可拿银边叶。七喜还可以拿什么金边？',
        '如果叶给可可、月给七喜，小满就只剩一枚赶不上的星。',
        '可可得收月，请南枝捎。七喜不能再占用背包拿雨。',
      ],
      lead: 3,
      letter: '挂绳垂下来，月亮正好落在云上面。',
    },
    {
      title: '三站，两次交接',
      intro: '有三拨人离场。小鹿全程都在，却两手抱满了画册。能帮忙的是阿桃和七喜。',
      places: ['内场', '连廊', '地铁口'],
      at: ['1', '12', '2', '23', '3', '123'],
      bags: [1, 3],
      pair: null,
      wants: ['云叶', '雨星花', '雨花', '云叶', '雨月', '星花'],
      notes: [
        '云或叶，想挂在新画册外面。',
        '想要雨、星或花。',
        '想在连廊收到雨或花。',
        '云或叶都可以，挂在伞柄上。',
        '雨和月，我等你们到地铁口。',
        '星或花，帮我留一枚。',
      ],
      tips: [
        '阿桃跑前两站，七喜跑后两站。谁能把东西从①直接带到③？',
        '没有带包的人同时经过①和③，不能再把包交给第二位朋友。',
        '南枝只能收月，让七喜在②从阿桃手里接过它。',
      ],
      lead: 4,
      letter: '地铁门关上前，七喜把月亮塞到了我手里。你们真的一路带过来了。',
    },
    {
      title: '两张座位票',
      intro: '一年前初次见面的四个人拍了短片，今天第一次放给朋友看。阿桃和七喜把同边卡片夹进一对票套。',
      places: ['取票处', '放映厅', '留言墙'],
      at: ['1', '12', '2', '23', '3', '123'],
      bags: [1, 3],
      pair: [1, 3, true],
      wants: ['月叶', '云星叶', '雨花', '雨月花', '月星', '云星'],
      notes: [
        '我喜欢月或叶，看完票根就走。',
        '云、星、叶，我等七喜一起选。',
        '雨或花，放映开始前给我就好。',
        '雨、月、花，想把票套装满。',
        '月亮或者星星，给留言墙留一束光。',
        '想带云或星回去。',
      ],
      tips: [
        '可可的花什么时候才会出现？',
        '可可得收雨。南枝的花还可以给谁？顺着花的边框再推一次。',
        '花给七喜，阿桃要同样的金边，她只能收星。',
      ],
      lead: 1,
      letter: '我们把两张卡并在一起，像放映厅里挨着的两块小银幕。',
    },
  ]
  const chapters = ['雨后的演唱会', '周末手帐市集', '漫展最后一圈', '周年放映夜']
  levels.forEach((l, i) => {
    l.chapter = Math.floor(i / 3)
    l.kind = ['徽章', '贴纸', '挂件', '纪念卡'][l.chapter]
    l.size = l.at.length
  })
  const empty = (l = levels[0]) => Array(l.size).fill(-1)
  const rim = (g) => (g < 0 ? '？' : '银金银金金银'[g])
  const at = (t) => String(t).replace(/[123]/g, (n) => ' ①②③'[n])
  function match(l, b) {
    if (!l.pair) return null
    const [a, c, same] = l.pair,
      x = rim(b[a]),
      y = rim(b[c])
    const pending = b[a] < 0 || b[c] < 0
    const conflict = !pending && (x === y) !== same
    return {
      pending,
      conflict,
      rule: names[a] + '与' + names[c] + (same ? '同边' : '异边'),
      guide: same ? '都金或都银' : '一金一银',
      left: x,
      right: y,
    }
  }
  // 前十关的每一条可行间接路线都只有一位候选帮手，校验脚本另行断言。
  function route(l, g, r) {
    if (g === r) return { error: '这是' + names[r] + '自己做的，送给别人吧' }
    if (!l.wants[r].includes(pins[g]))
      return { error: names[r] + '想收的是' + l.wants[r].split('').join('或') }
    const direct = l.at[g].split('').find((t) => l.at[r].includes(t))
    if (direct) return { time: +direct, via: -1 }
    for (const end of l.at[r]) {
      for (const start of l.at[g]) {
        if (start >= end) continue
        const via = l.bags.find((h) => l.at[h].includes(start) && l.at[h].includes(end))
        if (via !== undefined) return { via, pickup: +start, time: +end }
      }
    }
    if (l.at[g][0] > l.at[r].slice(-1))
      return { error: names[g] + '到' + l.places[l.at[g][0] - 1] + '时，' + names[r] + '已经走了' }
    return { error: '没有人能一路捎到，不能请两人接力' }
  }
  function check(l, board) {
    const used = new Set(),
      loads = empty(l)
    if (!Array.isArray(board) || board.length !== l.size) return { error: '清单不完整' }
    for (let r = 0; r < l.size; r++) {
      const g = board[r]
      if (g === -1) continue
      if (!Number.isInteger(g) || g < 0 || g >= l.size || used.has(g)) return { error: '礼物记录有误' }
      used.add(g)
      const path = route(l, g, r)
      if (path.error) return path
      if (path.via >= 0) {
        if (loads[path.via] >= 0) return { error: names[path.via] + '的包只能捎一件', busy: path.via }
        loads[path.via] = g
      }
    }
    const pair = match(l, board)
    return { board, loads, pair, complete: used.size === l.size && !(pair && pair.conflict) }
  }
  function move(l, board, g, r) {
    const next = board.map((x) => (x === g ? -1 : x))
    if (r >= 0) next[r] = g
    const result = check(l, next)
    if (result.busy !== undefined) {
      const old = board.findIndex((p, k) => p >= 0 && route(l, p, k).via === result.busy)
      if (old >= 0)
        return {
          error: names[result.busy] + '正替' + names[old] + '捎「' + pins[board[old]] + '」，包满了',
          busy: old,
        }
    }
    return result
  }
  function solutions(l, b = empty(l)) {
    const result = check(l, b)
    if (result.error || (result.pair && result.pair.conflict)) return []
    const r = b.indexOf(-1)
    if (r === -1) return [b]
    let list = []
    for (let g = 0; g < l.size; g++) {
      if (b.includes(g)) continue
      const next = b.slice()
      next[r] = g
      list = list.concat(solutions(l, next))
    }
    return list
  }
  const answers = new Map()
  function answer(l) {
    if (!answers.has(l)) answers.set(l, solutions(l)[0])
    return answers.get(l)
  }
  function hint(l, b) {
    const best = answer(l)
    const wrong = b.map((p, r) => r).filter((r) => b[r] !== -1 && b[r] !== best[r])
    if (wrong.length) {
      const r = wrong[0],
        g = b[r],
        need = best.indexOf(g),
        pair = match(l, b)
      const why =
        pair && pair.conflict
          ? '合页需要' + pair.guide + '。'
          : l.wants[need].length === 1
          ? names[need] + '只想要这一枚。'
          : names[need] + '需要它才能让大家都收到礼物。'
      return {
        r,
        remove: g,
        text:
          '先取回' +
          names[r] +
          '信封里的「' +
          pins[g] +
          '」。' +
          why +
          (wrong.length > 1 ? '共需调整 ' + wrong.length + ' 处。' : ''),
      }
    }
    if (b.every((g) => g >= 0)) return null
    const focus = [1, 2, 3, 3, 1, 2, 3, 2, 4, 1][levels.indexOf(l)]
    if (b[focus] === -1) return { r: focus, tips: l.tips }
    const available = (r) =>
      l.wants[r]
        .split('')
        .map((p) => pins.indexOf(p))
        .filter((g) => {
          if (b.includes(g)) return false
          const result = move(l, b, g, r)
          return !result.error && !(result.pair && result.pair.conflict)
        })
    const r = b
      .map((_, k) => k)
      .filter((k) => b[k] < 0)
      .sort((a, c) => available(a).length - available(c).length)[0]
    const g = best[r],
      path = route(l, g, r)
    const other = l.wants[r]
      .split('')
      .map((p) => pins.indexOf(p))
      .find((x) => x !== g)
    let why = '她只写了一个心愿。'
    if (other !== undefined) {
      const trial = move(l, b, other, r)
      why = b.includes(other)
        ? '「' + pins[other] + '」已经放进' + names[b.indexOf(other)] + '的信封。'
        : trial.error ||
          (trial.pair && trial.pair.conflict
            ? '合页要求' + trial.pair.guide + '。'
            : '「' + pins[other] + '」需要留给' + names[best.indexOf(other)] + '。')
    }
    return {
      r,
      tips: [
        '看看' + names[r] + '的信封，哪些心愿还能送到？',
        why,
        '把' +
          names[g] +
          '的「' +
          pins[g] +
          '」送给' +
          names[r] +
          '。' +
          (path.via < 0
            ? '她们能见面。'
            : '请' + names[path.via] + '从' + at(path.pickup) + '捎到' + at(path.time) + '。'),
      ],
    }
  }
  function events(l, b) {
    const list = []
    b.forEach((g, r) => {
      const path = route(l, g, r)
      if (path.via >= 0) list.push({ time: path.pickup, g, from: g, to: path.via, pickup: true })
      list.push({ time: path.time, g, from: path.via < 0 ? g : path.via, to: r, relay: path.via >= 0 })
    })
    return list.sort((a, c) => a.time - c.time || a.from - c.from || a.g - c.g)
  }
  return {
    levels,
    names,
    pins,
    empty,
    route,
    check,
    move,
    solutions,
    hint,
    events,
    answer,
    chapters,
    at,
    rim,
    match,
  }
})()
if (typeof module !== 'undefined') module.exports = Game
