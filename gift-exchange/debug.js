// 只由 debug.html 引入。替代平台适配器，不加载小红书 SDK 或正式存档。
const Platform = (function () {
  const { levels, empty } = Game
  const params = new URLSearchParams(location.search)
  const requested = Number(params.get('level')) - 1
  const direct = Number.isInteger(requested) && !!levels[requested]
  const level = direct ? requested : 0
  const first = params.get('mode') === 'first'
  const storageKey = 'gift-exchange.debug.layouts.v1'
  const $ = (id) => document.getElementById(id)
  const panel = $('debugPanel')
  let simulate = first

  function chooseMode(value) {
    simulate = value
    $('unlocked').setAttribute('aria-pressed', String(!value))
    $('firstWin').setAttribute('aria-pressed', String(value))
    $('modeHint').textContent = value
      ? '只通过前面的关卡，解谜成功后可拆本关回礼。'
      : '所有收藏品、包型和手帐印章均可用。'
  }

  function showPanel() {
    chooseMode(first)
    panel.showModal()
  }

  $('debugStatus').textContent = first ? '模拟首通' : '全部解锁'
  $('chooseLevel').onclick = showPanel
  $('dismiss').onclick = () => panel.close()
  $('unlocked').onclick = () => chooseMode(false)
  $('firstWin').onclick = () => chooseMode(true)
  panel.addEventListener('keydown', (event) => event.stopPropagation())

  levels.forEach((entry, i) => {
    const button = document.createElement('button')
    button.dataset.chapter = entry.chapter
    button.dataset.level = i + 1
    button.title = Game.chapters[entry.chapter]
    const number = document.createElement('b')
    number.textContent = String(i + 1).padStart(2, '0')
    const type = document.createElement('small')
    type.textContent = entry.kind
    button.append(number, entry.title, type)
    button.onclick = () => {
      // 重新启动游戏，清除上一关的回放计时器、弹窗和撤销栈。
      const url = new URL(location.href)
      url.search = '?level=' + (i + 1) + (simulate ? '&mode=first' : '')
      location.replace(url.href)
    }
    $('debugLevels').appendChild(button)
  })
  if (!direct) showPanel()

  async function init() {
    const state = {
      level,
      boards: levels.map(empty),
      won: levels.map((_, i) => !first || i < level),
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    }
    // 首通使用全新的空布局，避免低关卡过滤掉全收藏布局里的物品。
    if (!first) {
      try {
        const layouts = JSON.parse(sessionStorage.getItem(storageKey))
        if (layouts) {
          state.display = layouts.display
          state.journal = layouts.journal
        }
      } catch (error) {
        // 某些浏览器禁止 file: 页面使用会话存储，仍可在当前页布置。
      }
    }
    return state
  }

  async function save({ display, journal }) {
    if (!first) {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ display, journal }))
      } catch (error) {
        return false
      }
    }
    return true
  }
  return { init, save, exportCard: async () => false }
})()
