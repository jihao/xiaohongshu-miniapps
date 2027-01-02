'use strict'

// The short local recordings carry the attack. Web Audio supplies the weight,
// motion and subject-specific details, including on devices that block media playback.
function createFightAudio() {
  let ctx,
    master,
    noiseBuffer,
    muted = false
  const voices = new Set()
  const samples = {}
  const lanes = []
  const clips = ['sweep', 'punch', 'slap', 'clack', 'crash']

  function loadClip(name) {
    const element = new Audio('./sfx/' + name + '.wav')
    element.preload = 'auto'
    element.playsInline = true
    element.preservesPitch = false
    const gain = ctx.createGain()
    ctx.createMediaElementSource(element).connect(gain)
    gain.connect(master)
    return { element, gain }
  }

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return
        ctx = new AC()
        master = ctx.createGain()
        master.gain.value = 0.76
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -10
        limiter.knee.value = 8
        limiter.ratio.value = 6
        limiter.attack.value = 0.003
        limiter.release.value = 0.12
        master.connect(limiter)
        limiter.connect(ctx.destination)
        for (const pan of [-0.32, 0, 0.32]) {
          if (!ctx.createStereoPanner) lanes.push(master)
          else {
            const lane = ctx.createStereoPanner()
            lane.pan.value = pan
            lane.connect(master)
            lanes.push(lane)
          }
        }
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = noiseBuffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        if (ctx.createMediaElementSource && typeof Audio !== 'undefined') {
          for (const name of clips) {
            try {
              samples[name] = [loadClip(name)]
              if (name === 'slap' || name === 'punch') samples[name].push(loadClip(name))
            } catch (e) {}
          }
        }
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
    } catch (e) {}
  }

  // A second copy lets a flurry overlap its previous tail without accumulating players.
  function sample(name, level, speed = 1) {
    const pool = samples[name]
    if (!pool) return
    try {
      let voice = pool.find((v) => v.element.paused)
      if (!voice && pool.length < 2) {
        voice = loadClip(name)
        pool.push(voice)
      }
      if (!voice) return
      const { element, gain } = voice
      if (element.readyState < 2) return
      gain.gain.value = level
      element.currentTime = 0
      element.playbackRate = speed
      const started = element.play()
      if (started) started.catch(() => {})
    } catch (e) {}
  }

  function stop() {
    for (const voice of voices) voice.stop()
    voices.clear()
    for (const name of Object.keys(samples)) for (const v of samples[name]) v.element.pause()
  }

  function play(cue, x = 50, icon = '', beat = 1) {
    if (muted || !noiseBuffer || ctx.state === 'closed' || document.hidden) return
    const now = ctx.currentTime
    const lane = lanes[x < 36 ? 0 : x > 64 ? 2 : 1]
    const pitch = 0.96 + Math.random() * 0.08
    function layer(type, from, to, length, level, attack = 0.002, delay = 0) {
      const start = now + delay
      const end = start + length
      const gain = ctx.createGain()
      const noise = type === 'noise'
      const src = noise ? ctx.createBufferSource() : ctx.createOscillator()
      const filter = noise ? ctx.createBiquadFilter() : src
      if (noise) {
        src.buffer = noiseBuffer
        filter.type = 'bandpass'
        filter.Q.value = 0.8
        src.connect(filter)
      } else src.type = type
      filter.frequency.setValueAtTime(from, start)
      filter.frequency.exponentialRampToValueAtTime(to, end)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(level, start + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, end)
      filter.connect(gain)
      gain.connect(lane)
      voices.add(src)
      src.onended = () => voices.delete(src)
      if (noise) src.start(start, Math.random() * (1 - length))
      else src.start(start)
      src.stop(end)
    }
    function tone(from, to, length, level, delay = 0, type = 'sine', attack = 0.002) {
      layer(type, from, to, length, level, attack, delay)
    }
    function air(from, to, length, level, attack = 0.004, delay = 0) {
      layer('noise', from, to, length, level, attack, delay)
    }
    function accent(v, heavy = false) {
      switch (icon) {
        case 'ball': // Hollow rubber rebound
          tone(370, 148, 0.195, 0.25 * v)
          tone(233, 119, 0.12, 0.125 * v, 0.065)
          break
        case 'ruler':
          sample('clack', 0.41 * v, heavy ? 0.85 : 1.14)
          tone(1280, 920, 0.24, 0.115 * v, 0.014, 'triangle')
          tone(2650, 2170, 0.07, 0.045 * v)
          break
        case 'swallow': // A dry brush followed by the flick of the tip
          air(5200, 750, 0.105, 0.31 * v)
          air(1400, 5600, 0.16, 0.26 * v, 0.034, 0.063)
          break
        case 'sun':
          for (let i = 0; i < 4; i++) tone(430 + i * 152, 860 + i * 260, 0.085, 0.15 * v, 0.027 * i)
          air(1700, 380, 0.19, 0.18 * v)
          break
        case 'seed':
          air(480, 3700, 0.16, 0.37 * v, 0.047)
          tone(650, 170, 0.125, 0.22 * v, 0.045, 'triangle')
          air(3100, 1100, 0.09, 0.25 * v, 0.003, 0.072)
          break
        case 'rock':
          sample('crash', v * (heavy ? 0.46 : 0.25), heavy ? 0.95 : 1.37)
          air(680, 120, 0.31, 0.58 * v)
          for (let i = 0; i < 3; i++) air(3100, 510, 0.06, 0.21 * v, 0.002, 0.045 + i * 0.043)
          break
        case 'magnet':
          tone(heavy ? 1370 : 115, heavy ? 74 : 1110, 0.22, 0.18 * v, 0.014, 'sawtooth', 0.036)
          for (let i = 0; i < 4; i++) air(5600, 720, 0.061, 0.39 * v, 0.001, 0.037 * i)
          break
        case 'flask':
          for (let i = 0; i < 3; i++) {
            const f = (360 + Math.random() * 500) * (heavy ? 0.76 : 1)
            tone(f, f * 2, 0.09, 0.17 * v, 0.055 * i)
          }
          break
        case 'note': {
          // One struck resonator per actual hit, including interrupted moves.
          const f = (heavy ? 330 : 550) * (beat % 2 ? 1 : 1.5)
          tone(f, f * 0.99, 0.44, 0.26 * v, 0.012, 'triangle')
          tone(f * 2.8, f * 2.79, 0.21, 0.095 * v, 0.009)
          break
        }
        case 'page':
          sample('clack', 0.31 * v, heavy ? 0.73 : 1.42)
          for (let i = 0; i < 3; i++) air(3700, 1050, 0.085, 0.34 * v, 0.012, 0.044 * i)
          break
      }
    }

    switch (cue) {
      case 'select':
        tone(800, 1160, 0.07, 0.074)
        if (icon) accent(0.43)
        break
      case 'start': // School bell
        for (const delay of [0, 0.125]) {
          tone(705, 704, 0.81, 0.108, delay)
          tone(716, 715, 0.69, 0.072, delay)
          tone(1675, 1671, 0.53, 0.063, delay)
          tone(2880, 2870, 0.31, 0.035, delay)
          air(4900, 900, 0.045, 0.12, 0.002, delay)
        }
        break
      case 'swing':
      case 'leg':
      case 'cast': {
        const short = cue === 'swing'
        const rate = short ? 1.54 : cue === 'leg' ? 1.03 : 0.8
        sample('sweep', short ? 0.13 : 0.19, rate * pitch)
        air(320, short ? 3700 : 2200, short ? 0.105 : 0.21, 0.29, short ? 0.034 : 0.078)
        if (cue === 'cast') accent(0.72)
        break
      }
      case 'step':
        air(370, 2100, 0.17, 0.23, 0.042)
        tone(183, 70, 0.09, 0.092)
        break
      case 'jump':
        air(240, 1450, 0.23, 0.22, 0.054)
        tone(155, 390, 0.15, 0.068)
        break
      case 'land':
        tone(145, 55, 0.115, 0.14)
        air(1250, 320, 0.09, 0.17)
        break
      case 'hit':
      case 'kick':
      case 'special':
      case 'flurry': {
        const fast = cue === 'flurry'
        const heavy = cue === 'hit' ? beat === 3 : !fast
        const weight = fast ? 0.64 : heavy ? 1.15 : beat === 2 ? 1 : 0.9
        const rate = pitch * (fast ? 1.42 - 0.051 * beat : heavy ? 0.83 : beat === 2 ? 0.96 : 1.16)
        const dry = icon === 'page' || icon === 'ruler' || icon === 'rock'
        const snap = fast ? beat % 2 === 0 : cue === 'kick' || beat === 2
        const level = icon === 'ball' ? 0.52 : icon === 'note' ? 0.24 : dry ? 0.31 : 0.38
        sample(snap && !dry ? 'slap' : 'punch', level * weight, rate)
        tone(220 * rate, heavy ? 45 : 69, heavy ? 0.25 : 0.145, 0.31 * weight, 0, 'triangle')
        air(2350 * rate, 240, 0.09, 0.32 * weight)
        if (heavy) tone(131, 51, 0.23, 0.215, 0.015)
        accent(fast ? 0.78 : 1, heavy)
        break
      }
      case 'block':
        sample('clack', 0.36, pitch)
        air(1650, 900, 0.065, 0.22)
        tone(184, 117, 0.096, 0.18)
        for (const f of [910, 1395, 2440]) tone(f * pitch, f * 0.94, 0.18, 0.075)
        break
      case 'heal':
        tone(540, 1080, 0.24, 0.081, 0.05)
        break
      case 'super':
      case 'charge': {
        const length = cue === 'charge' ? 0.8 : 0.46
        air(160, 4200, length, 0.38, length * 0.76)
        tone(79, 540, length, 0.145, 0, 'triangle', length * 0.74)
        tone(161, 1090, length, 0.074, 0, 'sine', length * 0.8)
        accent(0.85)
        break
      }
      case 'finish':
        sample('slap', 0.54, 0.9)
        air(5300, 350, 0.28, 0.45)
        tone(255, 49, 0.37, 0.44, 0, 'triangle')
        accent(1.15, true)
        break
      case 'blast':
      case 'smash':
        sample('crash', cue === 'smash' ? 0.7 : 0.48, cue === 'blast' ? 1.4 : 0.86)
        air(3700, 95, 0.46, 0.55)
        tone(196, 38, 0.56, 0.43, 0, 'triangle')
        tone(98, 44, 0.51, 0.26, 0.04)
        if (cue === 'smash') {
          air(330, 1950, 0.43, 0.23, 0.12, 0.08)
          tone(116, 45, 0.5, 0.26, 0.124, 'triangle')
          accent(1.18, true)
        }
        break
      case 'end':
        tone(420, 85, 0.49, 0.15, 0.075, 'triangle')
        for (const f of [655, 1390]) tone(f, f * 0.997, 0.77, 0.109, 0.19)
        break
    }
  }
  return {
    unlock,
    play,
    stop,
    get muted() {
      return muted
    },
    toggle() {
      muted = !muted
      if (muted) stop()
      else play('select')
    }
  }
}
if (typeof module !== 'undefined') module.exports = createFightAudio
