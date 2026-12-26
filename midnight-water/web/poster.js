// A visible 3:4 canvas doubles as the poster preview and the export surface.
const Poster = (function () {
  const picture = new Image()
  picture.src = reactionArt
  function draw(canvas, result, theme) {
    const { number, name, steps, stars, total, done } = result
    const ctx = canvas.getContext('2d')
    const cream = '#fff4da'
    const gold = theme.accent
    const sky = theme.sky
    function text(label, x, y, size, color = cream) {
      ctx.fillStyle = color
      ctx.font = 'bold ' + size + 'px "PingFang SC","Microsoft YaHei",sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, x, y)
    }
    function box(x, y, w, h, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      ctx.fill()
    }
    function star(x, y, r, fill) {
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5 - Math.PI / 2,
          radius = i % 2 ? r * 0.52 : r
        ctx.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle))
      }
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    // Two close-ups from the wake-up scene. No part of the board is sampled.
    function panel(x, sourceX, sourceY, width, height) {
      box(x - 5, 238, 400, 447, 25, theme.frame)
      ctx.save()
      box(x, 243, 390, 437, 20, sky)
      ctx.clip()
      const sx = picture.naturalWidth / 1944
      const sy = picture.naturalHeight / 809
      ctx.drawImage(picture, sourceX * sx, sourceY * sy, width * sx, height * sy, x, 243, 390, 437)
      ctx.restore()
    }
    function bubble(x, y, width, phrase, tilt) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tilt)
      for (const [offset, color] of [
        [5, sky],
        [0, cream],
      ]) {
        box(-width / 2, -36 + offset, width, 72, 30, color)
        ctx.beginPath()
        ctx.moveTo(-24, -31 + offset)
        ctx.lineTo(-42, -65 + offset)
        ctx.lineTo(15, -31 + offset)
        ctx.fill()
      }
      text(phrase, 0, 1, 35, sky)
      ctx.restore()
    }
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 900, 1200)
    box(18, 18, 864, 1164, 40, theme.frame)
    box(23, 23, 854, 1154, 36, sky)
    for (let i = 0; i < 24; i++) {
      const x = 60 + ((i * 47) % 145),
        y = 54 + ((i * 73) % 112)
      star(i % 2 ? x : 900 - x, y, 3 + (i % 5), gold)
    }
    text('别吵醒她', 450, 119, 88, theme.frame)
    text('别吵醒她', 450, 111, 88, gold)
    text('半夜接杯水，踩错一步就……', 450, 192, 36)
    panel(51, 61, 108, 590, 661)
    panel(459, 1246, 46, 607, 680)
    bubble(246, 637, 323, '还让不让人睡了！', -0.04)
    bubble(658, 637, 231, '喵——！', 0.06)
    for (let i = 0; i < 3; i++) {
      const x = 353 + 97 * i,
        y = i === 1 ? 752 : 762,
        radius = i === 1 ? 50 : 39
      star(x, y, radius, i < stars ? gold : theme.frame)
    }
    text('第 ' + number + ' 夜   ·   ' + name, 450, 850, 34, gold)
    text('我用 ' + steps + ' 步悄悄接到了水', 450, 922, 53)
    box(93, 984, 714, 92, 46, theme.frame)
    box(93, 976, 714, 92, 46, gold)
    text(stars === 3 ? '换你来，能一次就拿三星吗？' : '换你来，能比我少走几步？', 450, 1023, 41, sky)
    const badge = done >= 5 ? Rewards.badges[Math.floor(done / 5) - 1][1] : '深夜挑战'
    text(badge + '    ·    通关 ' + done + ' / 30    ·    ' + total + ' 颗星', 450, 1122, 31, gold)
  }
  async function render(canvas, result, theme) {
    if (!picture.complete)
      await new Promise((resolve, reject) => {
        picture.addEventListener('load', resolve, { once: true })
        picture.addEventListener('error', reject, { once: true })
      })
    draw(canvas, result, theme)
  }
  return { render }
})()
