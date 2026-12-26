const assert = require('node:assert/strict')
const { levels, empty, solutions, move, check, hint, events, route } = require('./web/game.js')
const answers = [
  [3, 0, 1, 2],
  [3, 2, 0, 1],
  [2, 0, 3, 1],
  [2, 3, 4, 0, 1],
  [1, 3, 4, 0, 2],
  [1, 2, 4, 0, 3],
  [1, 4, 0, 5, 3, 2],
  [5, 0, 1, 2, 3, 4],
  [5, 3, 0, 2, 1, 4],
  [5, 3, 0, 4, 1, 2],
]
levels.forEach((l, i) => {
  const sol = answers[i]
  assert.deepEqual(solutions(l, empty(l)), [sol])
  const timeline = events(l, sol)
  const expectedHelpers = [[], [1], [0], [], [], [4], [5], [4], [1, 3], [1, 3]][i]
  assert.equal(timeline.length, l.size + expectedHelpers.length)
  const delivered = empty(l),
    bags = new Map(),
    used = []
  // 同场只亲送。首版不存在同一物品可选多个帮手的情况。
  l.at.forEach((times, g) =>
    l.at.forEach((there, r) => {
      if (!l.wants[r].includes('雨月云星花叶'[g]) || [...times].some((t) => there.includes(t))) return
      const helpers = l.bags.filter((h) =>
        [...times].some(
          (a) => l.at[h].includes(a) && [...there].some((b) => a < b && l.at[h].includes(b))
        )
      )
      assert.ok(helpers.length <= 1)
      const path = route(l, g, r)
      if (!helpers.length) assert.ok(path.error)
      else assert.equal(path.via, helpers[0])
    })
  )
  let time = 1
  for (const e of timeline) {
    assert.ok(time <= e.time)
    time = e.time
    assert.ok(l.at[e.from].includes(String(e.time)) && l.at[e.to].includes(String(e.time)))
    if (e.pickup) {
      assert.ok(l.bags.includes(e.to))
      used.push(e.to)
      bags.set(e.to, e)
    } else {
      if (e.relay) {
        assert.equal(bags.get(e.from).g, e.g)
        assert.ok(bags.get(e.from).time < e.time)
        bags.delete(e.from)
      }
      delivered[e.to] = e.g
    }
  }
  assert.deepEqual(used, expectedHelpers)
  assert.equal(bags.size, 0)
  assert.deepEqual(delivered, sol)
  let count = 0
  for (let n = 0; n < (l.size + 1) ** l.size; n++) {
    const b = empty(l).map((_, r) => (Math.floor(n / (l.size + 1) ** r) % (l.size + 1)) - 1)
    if (check(l, b).error) continue
    count++
    const h = hint(l, b)
    if (h === null) {
      assert.deepEqual(b, sol)
      continue
    }
    if (h.text) {
      assert.notEqual(h.remove, sol[h.r])
      assert.equal(b[h.r], h.remove)
    } else {
      assert.equal(b[h.r], -1)
      assert.equal(h.tips.length, 3)
      assert.ok(h.tips.every((t) => !t.includes('undefined')))
      assert.equal(solutions(l, b).length, 1)
    }
    for (let g = 0; g < l.size; g++)
      for (let r = -1; r < l.size; r++) {
        const old = b.slice(),
          trial = move(l, b, g, r)
        assert.deepEqual(b, old)
        if (!trial.error) {
          assert.equal(trial.board.indexOf(g), r)
          assert.ok(check(l, trial.board).board)
        }
      }
  }
  console.log(l.title, count, 'valid states')
})
assert.equal(hint(levels[0], [-1, -1, 0, -1]).remove, 0)
assert.equal(route(levels[1], 0, 2).via, 1)
assert.equal(route(levels[2], 3, 2).via, 0)
assert.ok(route(levels[1], 2, 0).error)
assert.ok(route(levels[2], 2, 3).error)
assert.ok(check(levels[0], [1, -1, 1, -1]).error)
assert.deepEqual(move(levels[0], [-1, 0, 1, -1], 0, 2).board, [-1, -1, 0, -1])

const conflict = check(levels[3], [2, 3, 0, 4, 1])
assert.ok(conflict.pair.conflict && !conflict.complete)
const l7 = levels[6],
  stuck = move(l7, empty(l7), 0, 3).board
assert.equal(move(l7, stuck, 1, 2).busy, 3)
assert.equal(move(l7, stuck, 5, 3).loads[5], -1)
assert.ok(route(levels[8], 0, 4).error)
assert.equal(route(levels[9], 1, 4).pickup, 2)
const collection = require('./web/collection.js')
const wins = [false, false, false]
const stock = {
  bag: 1,
  items: Array.from({ length: 8 }, (_, id) => ({ id, x: 0.48, y: 0.6, size: 0.24, angle: 15 })),
}
for (let n = 0; n <= 3; n++) {
  assert.equal(collection.count(wins), [0, 1, 2, 4][n])
  const old = collection.restore(wins, undefined)
  assert.deepEqual(old, { bag: 0, items: [] })
  const restored = collection.restore(wins, stock)
  assert.equal(restored.bag, n === 3 ? 1 : 0)
  const ids = collection.grants.slice(0, n).flat().sort()
  assert.deepEqual(restored.items.map((p) => p.id).sort(), ids)
  const recommended = collection.template(wins)
  assert.deepEqual(recommended.map((p) => p.id).sort(), ids)
  assert.deepEqual(collection.restore(wins, { items: recommended }).items, recommended)
  if (n < 3) wins[n] = true
}
const list = collection.add([], 0)
assert.equal(collection.add(list, 0), list)
const badItems = [
  null,
  {},
  { id: 6, size: NaN, x: 0, y: 1, angle: 5 },
  { id: 0, size: 1, x: 29, y: -20, angle: -15 },
  list[0],
  { id: 9, size: 0.2, x: 1, y: 1, angle: 0 },
]
const repaired = collection.restore(wins, { bag: 9, items: badItems })
assert.equal(repaired.items.length, 1)
assert.equal(repaired.items[0].angle, 345)
assert.equal(repaired.items[0].size, 0.34)
assert.ok(repaired.items[0].x < 1 && repaired.items[0].y > 0)
assert.equal(repaired.bag, 0)
console.log('Collection grants, legacy saves, layouts and validation passed')

for (let i = 3; i < 10; i++) {
  wins[i] = true
  assert.equal(collection.count(wins), [6, 8, 10, 11, 12, 13, 14][i - 3])
  const sheet = collection.template(wins, true)
  assert.equal(sheet.length, Math.min(6, (i - 2) * 2))
  assert.deepEqual(collection.restore(wins, { items: sheet }, true).items, sheet)
  assert.equal(collection.restore(wins, { items: sheet }).items.length, 0)
  assert.equal(collection.restore(wins, stock, true).items.length, 0)
  const bag = collection.template(wins, false, true)
  assert.deepEqual(collection.restore(wins, { items: bag }).items, bag)
}
console.log('10 levels, 14 collectibles, separate layouts passed')

// file: 离线入口无法 fetch 正式 HTML。除选关标题外，两页应使用相同的游戏节点。
const { readFileSync, readdirSync } = require('node:fs')
const read = (file) => readFileSync(__dirname + '/' + file, 'utf8')
const production = read('web/index.html')
const debug = read('debug.html')
const gameShell = (html) => html.match(/<main[\s\S]*?<\/main>/)[0].replace(/\s+/g, ' ')
assert.equal(
  gameShell(debug).replace(/<button id="chooseLevel".*?<\/button>/, ''),
  gameShell(production).replace(/<div id="heading">.*?<\/div> <\/div>/, ''),
  '游戏界面改动后请同步 debug.html'
)
assert.match(debug, /src="\.\.\/debug\.js"/)
assert.doesNotMatch(debug, /platform\.js/)
assert.doesNotMatch(read('debug.js'), /\bxhs\b/)
for (const name of readdirSync(__dirname + '/web')) {
  if (!/\.(html|js|css)$/.test(name)) continue
  assert.doesNotMatch(
    read('web/' + name),
    /debugPanel|chooseLevel|模拟首通|gift-exchange\.debug|debug\.(js|css|html)/i,
    name
  )
}
console.log('Local debug entry and production files isolated')
