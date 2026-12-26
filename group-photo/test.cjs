const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {levels, evaluate} = vm.runInNewContext(['level','scenes'].map(n =>
  fs.readFileSync(__dirname + '/web/' + n + '.js', 'utf8')).join('\n') + '\n({levels, evaluate})');
const expected = ['BCC', 'CAA', 'DCB', 'CDD', 'DCA', 'BDA', 'DDA', 'BCA', 'CEA',
  'DDB', 'DEB', 'CCA', 'CEB', 'DCD', 'BEA'];
assert.equal(levels.length, expected.length);
levels.forEach((level, index) => {
  const wins = [];
  const size = level.shots[0].length;
  const nearMiss = new Set();
  level.shots.forEach(row => {
    assert.equal(row.length, size);
    assert.equal(new Set(row.map(s => s.description.join(''))).size, size);
    row.forEach(s => {
      for (const [art, top, bottom] of [[s.art, 0, 100], ...s.patches]) {
        assert.ok(top >= 0 && bottom <= 100 && top < bottom);
        assert.ok(fs.existsSync(__dirname + '/web/art/' + art + '.webp'));
      }
    });
  });
  for (let n = 0; n < size ** 3; n++) {
    const picks = Array.from(n.toString(size).padStart(3, '0'), Number);
    const {won, reply, marks} = evaluate(level, picks);
    const code = picks.map(p => 'ABCDE'[p]).join('');
    const errors = marks.filter(m => m !== '✓');
    assert.equal(reply === level.success, won);
    assert.ok(reply[0] >= 0 && reply[0] < 3 && reply[1]);
    assert.equal(won, errors.length === 0);
    if (errors.length === 1) nearMiss.add(marks.findIndex(m => m !== '✓'));
    if (won) wins.push(code);
    if (index === 0) {
      const [l,m,r] = picks;
      const cats = Number(l === 0) + Number(m === 1) + Number(r === 2);
      const eyes = Number(l !== 2) + Number(m !== 0) + Number(r !== 1);
      assert.deepEqual(Array.from(marks), [eyes === 3 ? '✓' : eyes + '/3',
        (l === 0) === (m !== 2) ? '✓' : '×', cats === 1 ? '✓' : cats + '/1']);
    }
  }
  assert.equal(nearMiss.size, 3, level.name + ' should need all three goals');
  assert.deepEqual(wins, [expected[index]]);
  for (let step = 0; step < size; step++) {
    assert.equal(evaluate(level, [0, 1, 2].map(i => (i + step) % size)).won, false);
  }
  console.log(level.name, size ** 3, 'combinations checked, unique solution:', wins[0]);
});

const portraitArt = [];
for (let roll = 0; roll < 3; roll++) {
  vm.runInNewContext(fs.readFileSync(__dirname + '/web/art/roll' + roll + '.js', 'utf8'), {portraitArt});
  assert.equal(portraitArt.length, 5 * (roll + 1));
}
assert.equal(new Set(portraitArt).size, levels.length);
for (const url of portraitArt) {
  assert.match(url, /^data:image\/webp;base64,/);
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  assert.ok(bytes.length <= 100 * 1024);
}
console.log(portraitArt.length, 'distinct cat portraits checked');
