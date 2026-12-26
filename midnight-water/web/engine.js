/* Each square has one fixed type. A vacated stool square is also a parking spot. */
const Quiet = (function () {
  'use strict'
  const width = 6
  function room(name, rows, rugs, limit, shortest = limit) {
    const map = rows.join('')
    const all = (types) =>
      map
        .split('')
        .map((c, i) => (types.indexOf(c) >= 0 ? i : -1))
        .filter((i) => i >= 0)
    return {
      name,
      map,
      rugs,
      limit,
      shortest,
      start: map.indexOf('S'),
      end: map.indexOf('W'),
      cup: map.indexOf('G'),
      slots: all('o+'),
      noisy: all('!'),
      initial: { stools: all('o'), mats: [] },
    }
  }
  // BFS with two layers: before and after picking up the cup.
  function search(level, state, allowSound) {
    const size = level.map.length
    const queue = [level.start],
      prev = []
    prev[level.start] = -1
    for (let head = 0; head < queue.length; head++) {
      const at = queue[head],
        pos = at % size,
        col = pos % width
      if (pos === level.end) {
        const path = []
        for (let p = at; p !== -1; p = prev[p]) path.unshift(p % size)
        return path
      }
      for (const next of [
        col < width - 1 ? pos + 1 : -1,
        pos + width,
        col > 0 ? pos - 1 : -1,
        pos - width,
      ]) {
        if (next < 0 || next >= size || level.map[next] === '#' || state.stools.includes(next)) continue
        if (!allowSound && level.noisy.includes(next) && !state.mats.includes(next)) continue
        const got = next === level.cup || at >= size
        if (next === level.end && level.cup >= 0 && !got) continue
        const id = next + (got ? size : 0)
        if (prev[id] !== undefined) continue
        prev[id] = at
        queue.push(id)
      }
    }
    return null
  }
  function walk(level, state) {
    const path = search(level, state, false)
    if (path) return { path, result: path.length - 1 <= level.limit ? 'win' : 'long' }
    const loud = search(level, state, true)
    if (!loud) return { path: [level.start], result: 'blocked' }
    const i = loud.findIndex((p) => level.noisy.includes(p) && !state.mats.includes(p))
    return { path: loud.slice(0, i + 1), result: 'noise' }
  }
  function move(level, state, from, to) {
    if (state.stools.includes(from) && level.slots.includes(to) && !state.stools.includes(to)) {
      return { stools: state.stools.map((i) => (i === from ? to : i)), mats: state.mats }
    }
    if (level.noisy.includes(to) && from === null) {
      if (state.mats.includes(to)) return { stools: state.stools, mats: state.mats.filter((i) => i !== to) }
      if (state.mats.length < level.rugs) return { stools: state.stools, mats: state.mats.concat(to) }
    }
    return null
  }
  function combinations(a, n) {
    if (!n) return [[]]
    if (a.length < n) return []
    return combinations(a.slice(1), n - 1)
      .map((c) => [a[0]].concat(c))
      .concat(combinations(a.slice(1), n))
  }
  function solutions(level) {
    const good = []
    for (const stools of combinations(level.slots, level.initial.stools.length)) {
      for (let n = 0; n <= level.rugs; n++) {
        for (const mats of combinations(level.noisy, n)) {
          const state = { stools, mats },
            path = search(level, state, false)
          if (path && path.length <= level.limit + 1) good.push({ state, path })
        }
      }
    }
    return good
  }
  // Cache only requested rooms. Hints always allow a player to improve to three stars.
  const targets = new WeakMap()
  function optimal(level) {
    if (!targets.has(level))
      targets.set(
        level,
        solutions(level).filter((s) => s.path.length === level.shortest + 1)
      )
    return targets.get(level)
  }
  function hint(level, state) {
    const plans = optimal(level).map(({ state: goal }) => {
      const extra = (a, b) => a.filter((x) => !b.includes(x))
      const steps = extra(state.mats, goal.mats).map((x) => ({ from: null, to: x, undo: true }))
      const empty = extra(goal.stools, state.stools)
      extra(state.stools, goal.stools).forEach((x, i) => steps.push({ from: x, to: empty[i] }))
      extra(goal.mats, state.mats).forEach((x) => steps.push({ from: null, to: x }))
      return steps
    })
    return plans.sort((a, b) => a.length - b.length)[0][0]
  }
  return { room, search, walk, move, solutions, hint, width }
})()
if (typeof module !== 'undefined') module.exports = Quiet
