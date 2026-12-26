const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  path = require('path');
// Replay the same hands and puzzle openings so changes in taps are comparable.
const out = process.env.WEDDING_SHOTS || fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'wedding-pace-'));
console.log('Logs and screenshots', out);
const base = path.resolve(__dirname, process.env.WEDDING_WEB || 'web'),
  tag = path.basename(base),
  url = require('url').pathToFileURL(base + '/index.html').href;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const [name, digits, play, expect, width] of [
      ['he', '32323112371123132241311', '1234', '03', 390],
      ['lu', '3232311237112313224272111', '23', '07', 320],
      ['zhou', '14212221422122221241211', '', '02', 375],
      ['liang', '14414212482128221242811', '1', '08', 390],
      ['he-date', '3232311233111312111111311', '', '03', 390],
      ['lu-date', '3232311237111712111211711', '', '07', 320],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 320 ? 568 : 812 },
        hasTouch: true,
        isMobile: true,
      });
      const errors = [];
      p.on('pageerror', (e) => errors.push(String(e)));
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text());
      });
      p.setDefaultTimeout(3600);
      await p.addInitScript(() => {
        Math.random = () => 0;
        window.xhs = {
          launchOptions: { miniToolEnv: { buildVersion: 9560000 } },
          miniTool: {
            getStorage: async () => ({}),
            setStorage: async ({ data }) => {
              window.snapshot = JSON.parse(data);
              return { errMsg: 'setStorage:ok' };
            },
          },
        };
      });
      await p.goto(url);
      const output = [],
        counts = [],
        file = out + '/' + tag + '-' + name;
      let turn = 0,
        actions = 0,
        game = 0;
      const tap = async (s) => {
        actions++;
        await p
          .locator(s + ':visible')
          .last()
          .tap();
      };
      const screen = async (n) => p.screenshot({ path: file + n + '.png', animations: 'disabled' });
      const client = await p.context().newCDPSession(p);
      const touch = (type, x, y) =>
        client.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      const mini = async (n) => {
        const before = actions;
        await tap('.aside button');
        if (n === 1) {
          if (name !== 'liang') await tap('.peek');
          for (const d of name === 'liang' ? '12345' : '23451') {
            if (!(await p.locator('.bids button').count())) break;
            await tap('.bids button:nth-child(' + d + ')');
          }
        }
        if (n === 2) {
          for (const i of [0, 3, 0, 5, 1, 2]) {
            actions++;
            await p.locator('.seats button').nth(i).tap();
          }
        }
        if (n === 3) {
          for (let i = 0; i < 12 && !(await p.locator('.flirt').count()); i++) {
            if (!(await p.locator('.arrows .lit').count())) await tap('.tools button:nth-child(2)');
            await tap('.arrows .lit');
          }
        }
        if (n === 4) {
          await tap('[data-act=begin]');
          for (let i = 0; i < 4; i++) {
            await p.waitForFunction(
              () => document.querySelector('.watch.phase0') || document.querySelector('.flirt'),
              null,
              { timeout: 5000 }
            );
            if (await p.locator('.flirt').count()) break;
            const r = await p.locator('.hold').boundingBox();
            actions++;
            await touch('touchStart', r.x + 30, r.y + 25);
            await p.waitForFunction(() => document.querySelector('.phase1'));
            await touch('touchEnd');
          }
        }
        output.push('RESULT ' + (await p.locator('#overlay').innerText()).replaceAll('\n', ' '));
        if (await p.locator('.flirt').count()) await tap('.flirt');
        if (await p.locator('#overlay:visible').count()) {
          output.push('REPLY ' + (await p.locator('#overlay').innerText()).replaceAll('\n', ' '));
          await tap('.round .cta');
        }
        counts.push(actions - before);
        output.push('RETURN ' + (await p.locator('#surface').innerText()).replaceAll('\n', ' '));
        await screen('-' + n);
      };
      try {
        await tap('[data-act=start]');
        for (let i = 0; i < 180; i++) {
          const q = await p.evaluate(() => {
            const box = document.querySelector('.deck');
            return {
              s: document.getElementById('surface').innerText.replaceAll('\n', ' '),
              end: !!document.querySelector('.end'),
              mini: !!document.querySelector('.aside'),
              invite: !!document.querySelector('[data-act="invite:0"]'),
              pick: !!document.querySelector('[data-act="pick:0"]'),
              overflow: box ? box.scrollHeight - box.clientHeight : 0,
            };
          });
          output.push(i + ' ' + q.s + (q.overflow > 2 ? ' | overflow ' + q.overflow : ''));
          if (name.endsWith('-date') && /验收看领子|昨晚没练好/.test(q.s)) await screen('-callback');
          if (q.end) {
            assert(q.s.includes(expect + ' / 10'));
            break;
          }
          if (q.mini && play.includes(String(++game))) {
            await mini(game);
            if (name === 'liang') {
              assert.equal(await p.locator('.aside').count(), 0);
              continue;
            }
          }
          if (q.invite || q.pick) {
            const pick = digits[turn++] - 1;
            if (q.invite) await tap('[data-act="invite:' + pick + '"]');
            await tap('[data-act="pick:' + pick + '"]');
          } else await tap('[data-act=next]');
        }
        assert.equal(turn, digits.length);
        assert.equal(await p.locator('.end').count(), 1);
        assert.deepEqual(errors, []);
        const saved = await p.evaluate(() => Object.keys(snapshot.games));
        assert.equal(saved.length, name === 'liang' ? 0 : play.length);
        assert.equal(counts.length, play.length);
        const story = output.join('\n');
        if (name === 'he-date') assert.match(story, /刚解开一颗.*验收看领子.*礼尚往来/s);
        if (name === 'lu-date') assert.match(story, /我在练怎么只唱歌.*昨晚没练好.*这个音量行吗/s);
        if (name === 'he') assert.match(story, /算我邀请的.*放柠檬片的水.*最后那一拍.*同一个时间报了三遍/s);
        console.log(name, counts, actions, saved, output.at(-1));
      } catch (e) {
        await screen('-fail');
        console.error(errors);
        throw e;
      } finally {
        fs.writeFileSync(file + '.txt', output.join('\n'));
        await p.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
