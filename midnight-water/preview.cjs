const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const url = pathToFileURL('web/index.html').href
const rooms = require('./web/levels.js')
const engine = require('./web/engine.js')
async function preview(browser) {
  const errors = []
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith('file:')) errors.push(r.url())
  })
  page.setDefaultTimeout(6000)
  const tap = (s) => page.locator(s).tap()
  const tile = (p) => tap('[data-pos="' + p + '"]')
  const cmd = (c) => tap('[data-cmd="' + c + '"]')
  const exportPoster = (action) => tap('[data-export="' + action + '"]')
  const stoolAnimation = () => page.locator('#tiles .stool').first().evaluate((s) => getComputedStyle(s).animationName)
  const shot = (name) => page.screenshot({ path: 'docs/' + name + '.png' })
  const status = () => page.locator('#caption').innerText()
  const endWalk = () => page.waitForFunction(() => !walking)
  const sizes = async (i) => {
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [375, 667],
      [412, 915],
      [1280, 800],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height])
      await page.waitForTimeout(150)
      const bounds = await page.evaluate(() => [
        document.body.scrollWidth,
        document.body.scrollHeight,
        document.querySelector('#go').getBoundingClientRect().bottom,
      ])
      console.log(i, width, height, bounds)
      if (width === 390) await shot('night-' + i)
      if (width === 320 && i === 9) await shot('small')
      assert(bounds[0] <= width && bounds[1] <= height + 1 && bounds[2] < height)
    }
  }
  await page.addInitScript(() => {
    window.creaks = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.creaks++
      return start.apply(this, args)
    }
  })
  await page.goto(url)
  await page.evaluate(() => {
    const render = Poster.render
    Poster.render = (canvas, score, theme) => {
      window.cardKeys = Object.keys(score).sort()
      return render(canvas, score, theme)
    }
  })
  await sizes(1)
  assert.equal(await stoolAnimation(), 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(await stoolAnimation(), 'stoolGlow')
  await tile(3)
  assert.equal(await stoolAnimation(), 'none')
  assert.equal(await page.locator('.marked .spot').count(), 1)
  await shot('stool-selected')
  await tile(3)
  assert.equal(await stoolAnimation(), 'stoolGlow')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap('#rules')
  await tap('#modal .primary')
  await tap('#levels')
  assert.equal(await page.locator('#nights button[disabled]').count(), 9)
  await cmd('0')
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true')
  await tap('#go')
  await tap('#go')
  assert.match(await status(), /停下/)
  await tap('#go')
  await endWalk()
  assert.match(await status(), /绕了 9 步/)
  assert.equal(await page.evaluate(() => window.creaks), 0)
  assert.equal(await page.locator('#sleep').isVisible(), true)
  await tile(3)
  await tile(15)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(await page.locator('[data-pos="15"] .stool').count(), 1)
  assert.equal(await stoolAnimation(), 'stoolGlow')
  await page.evaluate(() => {
    window.raisedFeet = new Set()
    const legs = document.getElementById('legs')
    const observer = new MutationObserver(() => {
      const heights = Array.from(legs.children, (leg) => leg.lastElementChild.transform.baseVal[0].matrix.f)
      if (Math.abs(heights[0] - heights[1]) > 5) raisedFeet.add(heights[0] < heights[1] ? 0 : 1)
    })
    observer.observe(legs, { subtree: true, attributes: true, attributeFilter: ['transform'] })
    window.cues = []
    const scene = document.getElementById('scene')
    new MutationObserver(() => {
      const shown = (selector) => getComputedStyle(scene.querySelector(selector)).opacity === '1'
      const cue = {
        time: performance.now(),
        cat: shown('.cat-startled'),
        roommate: shown('.roommate'),
        sleep: getComputedStyle(document.getElementById('sleep')).display !== 'none',
      }
      if (
        !cues.length ||
        cue.cat !== cues[cues.length - 1].cat ||
        cue.roommate !== cues[cues.length - 1].roommate
      )
        cues.push(cue)
    }).observe(scene, { attributes: true, attributeFilter: ['class'] })
  })
  await tap('#go')
  assert.equal(await stoolAnimation(), 'none')
  await endWalk()
  assert.equal(await stoolAnimation(), 'stoolGlow')
  assert.equal(await page.evaluate(() => raisedFeet.size), 2)
  assert.match(await status(), /嘎吱/)
  assert.equal(await page.evaluate(() => window.creaks), 1)
  assert.equal(await page.evaluate(() => audio.state), 'running')
  assert.equal(
    await page.evaluate(() => {
      const mixed = creakBuffer.getChannelData(0)
      const plain = makeCreak().getChannelData(0)
      const start = plain.length + Math.round(creakBuffer.sampleRate * 0.3)
      const meow = mixed.subarray(start)
      return (
        plain.every((v, i) => mixed[i] === v) &&
        mixed.subarray(plain.length, start).every((v) => v === 0) &&
        meow.length === Math.round(0.49 * creakBuffer.sampleRate) &&
        meow.findIndex((v) => v !== 0) === 1 &&
        meow.some((v) => Math.abs(v) > 0.15) &&
        mixed.every((v) => Math.abs(v) < 1)
      )
    }),
    true
  )
  await page.locator('.awake #meow').waitFor()
  const cues = await page.evaluate(() => window.cues)
  assert.deepEqual(
    cues.map((c) => [c.cat, c.roommate, c.sleep]),
    [
      [false, false, true],
      [true, false, true],
      [true, true, false],
    ]
  )
  const catTime = cues[1].time - cues[0].time
  const wakeDelay = cues[2].time - cues[1].time
  console.log('cat onset / roommate delay (ms)', catTime, wakeDelay)
  assert(Math.abs(catTime - 980) < 80 && Math.abs(wakeDelay - 200) < 80)
  assert.match(await status(), /猫叫把室友吵醒/)
  await page.waitForTimeout(180)
  assert.equal(await page.locator('#sleep').isVisible(), false)
  assert.equal(
    await page
      .locator('.reaction')
      .evaluateAll((nodes) => nodes.filter((n) => getComputedStyle(n).opacity === '1').length),
    2
  )
  assert.equal(await page.locator('.alarm').getAttribute('data-pos'), '2')
  await shot('noise')
  await tap('#sound')
  assert.equal(await page.evaluate(() => creakSource), null)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap('#go')
  await endWalk()
  assert.equal(await page.evaluate(() => window.creaks), 1)
  assert.equal(await page.locator('.creaking #creak').isVisible(), true)
  await page.locator('.awake #meow').waitFor()
  await page.setViewportSize({ width: 320, height: 568 })
  await page.waitForTimeout(200)
  await shot('noise-small')
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('#sound')
  await tap('#rug')
  await tile(2)
  assert.equal(await page.locator('#sleep').isVisible(), true)
  assert.equal(await page.locator('.awake').count(), 0)
  await tap('#undo')
  assert.equal(await page.locator('#left').innerText(), '×1')
  await tap('#go')
  await endWalk()
  await page.waitForTimeout(780)
  await tap('#reset')
  await page.waitForTimeout(500)
  assert.equal(await page.locator('.creaking, .meowing, .awake').count(), 0)
  assert.equal(await page.evaluate(() => creakSource), null)
  for (const [i, room] of rooms.entries()) {
    if (i === 8) await sizes(9)
    if (i === 29) await sizes(30)
    if (i === 1) {
      // Speed up repeated walk timers after testing the actual animation and replay.
      await page.evaluate(() => {
        const later = window.setTimeout.bind(window)
        window.setTimeout = (fn, ms, ...args) => later(fn, ms === 120 || ms === 420 ? 8 : ms, ...args)
      })
    }
    assert.match(await page.locator('#chapter').innerText(), new RegExp(room.name))
    let state = room.initial,
      hint
    while ((hint = engine.hint(room, state))) {
      await tap('#hint')
      assert.equal(await page.locator('.tile.marked').count(), 1)
      assert.equal(await page.locator('.tile.marked').getAttribute('data-pos'), String(hint.to))
      await tile(hint.to)
      state = engine.move(room, state, hint.from, hint.to)
    }
    await tap('#go')
    await page.locator('#saved').waitFor()
    assert.match(await page.locator('#saved').innerText(), /本次打开/)
    if (i === 0) {
      assert.match(await page.locator('.compare').innerText(), /原来 · 9 步[\s\S]*现在 · 5 步/)
      await shot('compare')
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await cmd('review')
      await page.locator('#saved').waitFor()
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    assert.match(await page.locator('.rating').innerText(), /★★★/)
    if (i === 4) {
      assert.match(await page.locator('.prize').innerText(), /地毯新手/)
      await shot('badge')
    }
    if (i === 14 || i === 29) {
      await cmd('poster')
      await page.locator('#poster').waitFor()
      assert.deepEqual(await page.evaluate(() => window.cardKeys), [
        'done',
        'name',
        'number',
        'stars',
        'steps',
        'total',
      ])
      assert.equal(await page.locator('#overlay.sharing').count(), 1)
      assert.match(
        await page.locator('#overlay').evaluate((el) => getComputedStyle(el).backgroundImage),
        /radial-gradient/
      )
      assert.equal(await page.locator('.switches button:disabled').count(), i === 14 ? 1 : 0)
      await shot(i === 14 ? 'poster-view' : 'aurora-view')
      const jpg = await page.locator('#poster').evaluate((c) => c.toDataURL('image/jpeg', 0.92))
      require('node:fs').writeFileSync(
        'docs/poster-' + (i + 1) + '.jpg',
        Buffer.from(jpg.split(',')[1], 'base64')
      )
      await cmd('result')
      assert.equal(await page.locator('#overlay.sharing').count(), 0)
    }
    if (i < rooms.length - 1) await cmd('next')
    else {
      await shot('clear')
      await cmd('nights')
      assert.equal(await page.locator('#nights .done').count(), 10)
      await shot('nights')
      await cmd('page-0')
      assert.equal(await page.locator('#nights .done').count(), 10)
      await cmd('album')
      assert.equal(await page.locator('#medals .earned').count(), 6)
      await shot('album')
    }
  }
  assert.equal(await page.evaluate(() => window.creaks), 2)
  await page.addInitScript(() => {
    window.xhs = {
      launchOptions: { miniToolEnv: { buildVersion: 9560000 } },
      miniTool: {
        getWindowInfo: async () => ({
          safeArea: { top: 44, bottom: innerHeight - 34 },
          windowHeight: innerHeight,
          menuButtons: { capsule: { width: 80, height: 30, bottom: 86 } },
        }),
        getStorage: async () => ({ data: '{"done":9}' }),
        saveMediaToPhotosAlbum: async ({ items }) => {
          window.testSaved = items[0].filePath
          return { results: [{ errCode: 0 }] }
        },
        share: async (data) => {
          window.shared = data
        },
        postNote: async (data) => {
          window.note = data
        },
        setStorage: async ({ data }) => {
          window.saved = data
          return { errMsg: 'setStorage:ok' }
        },
      },
    }
  })
  await page.goto(url)
  assert.match(await page.locator('#chapter').innerText(), /隔壁的拖鞋/)
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).paddingTop), '86px')
  assert.match(await page.locator('#album').innerText(), /27 \/ 90/)
  const checkWin = async (steps, stars, total) => {
    await tap('#go')
    await page.locator('#saved').waitFor()
    assert.match(await page.locator('.gain').innerText(), new RegExp('累计 ' + total + ' / 90'))
    assert.equal(await page.locator('.rating').innerText(), '★'.repeat(stars) + '☆'.repeat(3 - stars))
    assert.equal(await page.evaluate(() => JSON.parse(window.saved).best[9]), steps)
  }
  await tile(11)
  await checkWin(11, 1, 28)
  await shot('one-star')
  await cmd('poster')
  assert.equal(await page.locator('#overlay.sharing').count(), 1)
  await shot('share-options')
  await exportPoster('save')
  await exportPoster('share')
  await exportPoster('note')
  assert.equal(
    await page.evaluate(
      () =>
        testSaved.startsWith('data:image/jpeg;base64,') &&
        shared.type === 'image' &&
        shared.image_resource === testSaved &&
        note.mediaInfo.image_resources[0].url === testSaved
    ),
    true
  )
  await page.evaluate(() => {
    xhs.miniTool.saveMediaToPhotosAlbum = async () => ({ results: [{ errCode: 20001 }] })
  })
  await exportPoster('save')
  assert.match(await page.locator('#notice').innerText(), /权限/)
  await cmd('result')
  await cmd('improve')
  await tile(10)
  await tile(15)
  await checkWin(9, 2, 29)
  await cmd('improve')
  await tile(11)
  await tile(1)
  await checkWin(7, 3, 30)
  await cmd('review')
  await page.locator('#saved').waitFor()
  assert.doesNotMatch(await page.locator('.gain').innerText(), /新得/)
  await page.evaluate(() => NightHost.save([5, 7]))
  assert.equal(await page.evaluate(() => JSON.parse(window.saved).done), 10)
  assert.equal(await page.evaluate(() => JSON.parse(window.saved).best[9]), 7)
  assert.deepEqual(errors, [])
  console.log(
    'PASS touch, 30 nights, three ratings, posters, native API mocks, replay, mocked storage & insets'
  )
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    await preview(b)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
