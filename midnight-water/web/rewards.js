// Best steps are the only source of stars, badges and poster themes.
const Rewards = (function () {
  const badges = [
    ['roll', '地毯新手'],
    ['glass', '接水能手'],
    ['bulb', '夜行向导'],
    ['stool', '搬凳大师'],
    ['cat', '猫咪密友'],
    ['star', '好梦守护者'],
  ]
  const themes = [
    { at: 0, name: '星夜', sky: '#201d47', frame: '#65579e', accent: '#ffdb88' },
    { at: 45, name: '蔷薇', sky: '#441e44', frame: '#a56188', accent: '#ffcaad' },
    { at: 90, name: '极光', sky: '#0e354a', frame: '#478088', accent: '#a8ffe2' },
  ]
  function stars(room, steps) {
    if (!steps || steps > room.limit) return 0
    return steps === room.shortest ? 3 : steps <= room.shortest + 2 ? 2 : 1
  }
  function total(rooms, best) {
    return best.reduce((n, steps, i) => n + stars(rooms[i], steps), 0)
  }
  // Version 1 stored only done. Each of the original nine nights required the optimal path.
  function restore(rooms, record) {
    const { done, best } = record
    if (!Number.isInteger(done) || done < 0 || done > rooms.length) throw Error('invalid progress')
    if (best === undefined && done <= 9) return rooms.slice(0, done).map((r) => r.shortest)
    if (
      !Array.isArray(best) ||
      best.length !== done ||
      best.some(
        (s, i) =>
          !Number.isInteger(s) || s < rooms[i].shortest || s > rooms[i].limit || (s - rooms[i].shortest) % 2
      )
    )
      throw Error('invalid best')
    return best.slice()
  }
  function merge(a, b) {
    const result = a.slice()
    b.forEach((steps, i) => {
      result[i] = Math.min(result[i] || Infinity, steps)
    })
    return result
  }
  return { badges, themes, stars, total, restore, merge }
})()
if (typeof module !== 'undefined') module.exports = Rewards
