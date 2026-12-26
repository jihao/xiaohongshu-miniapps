'use strict'
const Awards = (function () {
  const choices = [
    ['最幸福\n的一天', '哪一天，你笑得最开心？', '那天连风都是甜的'],
    ['年度\n救场饭', '哪一顿饭把糟糕的一天救回来了？', '搬完家那晚，楼下还亮着灯'],
    ['最贵的\n冲动', '今年咬咬牙买下了什么？', '送给自己的第一份大礼'],
    ['最珍贵\n的糊图', '哪张照片拍糊了，你还留着？', '你笑得我拿不稳手机'],
    ['精神\n支柱', '累的时候，你最想看见谁？', '每天等我回家的小猫'],
    ['最佳\n陪伴', '谁陪你度过了那些普通的日子？', '一起散步的日子都算数'],
    ['最想\n重播', '如果能回到今年的一天，你会选哪天？', '妈妈第一次看到海'],
    ['辛苦了\n自己', '今年的哪一刻，你想给自己一个拥抱？', '谢谢你，一步一步走到了这里']
  ]
  // Photo rectangles in the 1080 x 1440 poster. Keep text outside photo bounds.
  const layouts = [
    [],
    [[84, 249, 912, 880]],
    [[84, 229, 912, 416], [84, 784, 912, 416]],
    [[84, 229, 912, 465], [84, 855, 435, 323], [561, 855, 435, 323]]
  ]
  const clamp = n => Math.max(0, Math.min(n, 1))
  function crop(entry, w, h) {
    const image = entry.image
    const scale = Math.max(w / image.width, h / image.height) * entry.zoom
    const sw = w / scale
    const sh = h / scale
    return [(image.width - sw) * clamp(entry.x), (image.height - sh) * clamp(entry.y), sw, sh]
  }
  function note(entries, url) {
    return {
      title: '给我的2026颁个奖',
      content: entries.map(e => '🏆 ' + e.name + (e.line ? ' · ' + e.line : '')).join('\n') + '\n\n#年度存档小工具',
      pageType: 'photo_publish',
      mediaInfo: { image_resources: [{ url: url }] }
    }
  }
  async function save(api, filePath) {
    if (typeof api.saveMediaToPhotosAlbum === 'function') {
      const response = await api.saveMediaToPhotosAlbum({ items: [{ type: 'image', filePath: filePath }] })
      const result = response && response.results && response.results[0]
      if (!result || result.errCode !== 0) throw result || new Error('Unknown save status')
    } else {
      await api.saveImageToPhotosAlbum({ filePath: filePath })
    }
  }
  return { choices, layouts, crop, clamp, note, save }
})()
