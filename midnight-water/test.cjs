const assert = require('node:assert/strict')
const q = require('./web/engine.js')
const rooms = require('./web/levels.js')
const rewards = require('./web/rewards.js')
const first = rooms[0]
const mat = q.move(first, first.initial, null, 2)
const stool = q.move(first, first.initial, 3, 15)
assert.equal(q.move(first, first.initial, 3, 6), null)
assert.deepEqual(q.move(first, mat, null, 2), first.initial)
for (const state of [first.initial, mat]) {
  assert.equal(q.walk(first, state).result, 'long')
  assert.equal(q.walk(first, state).path.length, 10)
}
assert.equal(q.search(first, stool, false), null)
assert.deepEqual(q.walk(first, stool), { path: [0, 1, 2], result: 'noise' })
assert.deepEqual(q.walk(first, q.move(first, stool, null, 2)), { path: [0, 1, 2, 3, 4, 5], result: 'win' })
assert.equal(rooms.length, 30)
const perfect = rooms.map((r) => r.shortest)
assert.equal(rewards.total(rooms, perfect), 90)
assert.deepEqual(rewards.restore(rooms, { done: 9 }), perfect.slice(0, 9))
assert.throws(() => rewards.restore(rooms, { done: 10 }))
assert.throws(() => rewards.restore(rooms, { done: 1, best: [1] }))
assert.deepEqual(rewards.merge([5, 7], [5]), [5, 7])
assert.deepEqual(rewards.merge([5, 7], [5, 9]), [5, 7])
assert.equal(new Set(rooms.map((r) => r.map)).size, 30)
let layouts = 0
const counts = { blocked: 0, long: 0, win: 0, noise: 0 }
function key(s) {
  return JSON.stringify([s.stools.slice().sort(), s.mats.slice().sort()])
}
for (const r of rooms) {
  assert.equal(r.map.length % q.width, 0)
  const winners = q.solutions(r)
  const steps = [...new Set(winners.map((s) => s.path.length - 1))].sort((a, b) => a - b)
  assert.notEqual(q.walk(r, r.initial).result, 'win')
  if (rooms.indexOf(r) < 9) assert.equal(winners.length, 1)
  else {
    assert.deepEqual(steps, [r.shortest, r.shortest + 2, r.shortest + 4])
    assert.deepEqual(
      steps.map((n) => rewards.stars(r, n)),
      [3, 2, 1]
    )
  }
  assert.equal(steps[0], r.shortest)
  const before = counts.win
  const queue = new Map([[key(r.initial), r.initial]])
  for (const s of queue.values()) {
    // Traverse legal edits independently of the hint solver.
    const before = key(s)
    for (const from of [null, ...s.stools]) {
      for (const to of from === null ? r.noisy : r.slots) {
        const next = q.move(r, s, from, to)
        if (next && !queue.has(key(next))) queue.set(key(next), next)
      }
    }
    assert.equal(key(s), before)
    assert(s.mats.length <= r.rugs)
    if (r.rugs === s.mats.length)
      for (const p of r.noisy.filter((p) => !s.mats.includes(p))) assert.equal(q.move(r, s, null, p), null)
    const { path, result } = q.walk(r, s)
    counts[result]++
    assert.equal(path[0], r.start)
    if (result === 'blocked') assert.deepEqual(path, [r.start])
    else {
      for (let i = 1; i < path.length; i++) {
        const p = path[i],
          a = path[i - 1]
        assert.equal(Math.abs((p % 6) - (a % 6)) + Math.abs(Math.floor(p / 6) - Math.floor(a / 6)), 1)
        assert(!s.stools.includes(p) && r.map[p] !== '#')
        assert.equal(
          r.noisy.includes(p) && !s.mats.includes(p),
          result === 'noise' && i === path.length - 1
        )
      }
      if (result !== 'noise') {
        assert.equal(path.at(-1), r.end)
        if (r.cup >= 0) assert(path.indexOf(r.cup) > 0 && path.indexOf(r.cup) < path.indexOf(r.end))
        assert.equal(path.length - 1 <= r.limit, result === 'win')
      }
    }
    let current = s
    const seen = new Set()
    while (true) {
      assert(!seen.has(key(current)), 'hint cycle')
      seen.add(key(current))
      const hint = q.hint(r, current)
      if (!hint) break
      current = q.move(r, current, hint.from, hint.to)
      assert(current)
    }
    assert.equal(q.walk(r, current).result, 'win')
    assert.equal(q.walk(r, current).path.length - 1, r.shortest)
  }
  assert.equal(counts.win - before, winners.length)
  layouts += queue.size
  console.log(r.name, queue.size, 'layouts', winners.length, 'wins', steps.join('/'))
}
console.log(layouts, 'layouts total')
console.log('PASS', counts)

async function testPosterButtons(buildVersion) {
  const calls = []
  const image = 'data:image/jpeg;base64,AA=='
  const miniTool = {
    saveMediaToPhotosAlbum({ items }) {
      calls.push(['media', items[0].filePath])
      return { results: [{ errCode: 0 }] }
    },
    saveImageToPhotosAlbum({ filePath }) {
      calls.push(['image', filePath])
      return { errMsg: 'saveImageToPhotosAlbum:ok' }
    },
    share({ image_resource }) { calls.push(['share', image_resource]) },
    postNote({ mediaInfo }) { calls.push(['note', mediaInfo.image_resources[0].url]) },
  }
  const xhs = { miniTool, launchOptions: { miniToolEnv: { buildVersion } } }
  const source = require('node:fs').readFileSync(__dirname + '/web/platform.js', 'utf8')
  const host = require('node:vm').runInNewContext(source + '\nNightHost', { window: { xhs } })
  await host.init()
  const buttons = ['save', 'share', 'note'].filter(host.can).map((action) => ({
    dataset: { export: action },
    disabled: true,
    addEventListener(name, callback) {
      assert.equal(name, 'click')
      this.click = callback
    },
  }))
  const notice = {}
  host.bindPoster(buttons, { toDataURL: () => image }, notice, '挑战海报')
  await buttons[0].click({ isTrusted: false })
  assert.equal(calls.length, 0)
  const pending = buttons[0].click({ isTrusted: true })
  assert.deepEqual(calls, [[buildVersion >= 9560000 ? 'media' : 'image', image]])
  assert(buttons.every((b) => b.disabled))
  await buttons[0].click({ isTrusted: true })
  await pending
  assert.equal(calls.length, 1)
  assert.equal(notice.textContent, '海报已保存到相册')
  assert(buttons.every((b) => !b.disabled))
  for (const button of buttons.slice(1)) await button.click({ isTrusted: true })
  assert.deepEqual(calls.slice(1), buildVersion >= 9530000 ? [['share', image], ['note', image]] : [['note', image]])
}
Promise.all([testPosterButtons(9420000), testPosterButtons(9560000)]).then(
  () => console.log('PASS poster buttons'),
  (err) => { console.error(err); process.exitCode = 1 }
)
