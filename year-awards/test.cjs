const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const {test} = require('node:test')
const src = path => fs.readFileSync('web/' + path, 'utf8')
const a = vm.runInNewContext(src('awards.js') + ';Awards')
test('offline entry and manifest', () => {
  const html = src('index.html')
  const scripts = [...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(match => match[1])
  assert.deepEqual(scripts, ['frame.js','awards.js','main.js'])
  scripts.forEach(script => new vm.Script(src(script)))
  const code = [html, src('main.css'), src('main.js'), src('awards.js')].join('\n')
  assert.doesNotMatch(code, /https?:|\bfetch\(|XMLHttpRequest|\bWorker\b|WebAssembly|OffscreenCanvas|\blocalStorage\b|\bindexedDB\b|\beval\(|\.download\b|\?\.|\?\?/)
  for (const match of code.matchAll(/(?:src="|href="|url\(')\.\/([^"']+)/g)) assert.ok(fs.existsSync('web/'+match[1]),match[1])
  assert.deepEqual(JSON.parse(src('mini_tool.json')), {is_high_consumption_scene:false})
})
test('all crop rectangles stay within the image at all zoom and drag boundaries', () => {
  assert.equal(a.choices.length, 8)
  for (let n=1; n<=3; n++) {
    assert.equal(a.layouts[n].length,n)
    for (const [left,top,w,h] of a.layouts[n]) {
      assert.ok(left>=0 && top>=0 && left+w<=1080 && top+h<=1440)
      for (const [width,height] of [[1200,1600],[1600,600],[900,900]]) {
        for (const zoom of [1,1.7,3]) for (const pos of [-1,0,.42,1,2]) {
          const [x,y,sw,sh]=a.crop({image:{width,height},x:pos,y:pos,zoom},w,h)
          assert.ok(x>=-1e-6 && y>=-1e-6 && x+sw<=width+1e-6 && y+sh<=height+1e-6)
          assert.ok(Math.abs(sw/sh-w/h)<1e-6)
        }
      }
    }
  }
})
test('publishing passes only the finished poster and selected award text', () => {
  const note=a.note([{name:'精神支柱',line:'猫猫',image:{src:'private'}}],'poster')
  assert.equal(note.mediaInfo.image_resources[0].url,'poster')
  assert.match(note.content,/精神支柱 · 猫猫/)
  assert.match(note.content,/#年度存档小工具/)
  assert.doesNotMatch(JSON.stringify(note),/private/)
})
test('media success is per item, older clients use image save',async () => {
  await a.save({saveMediaToPhotosAlbum(data){
    assert.equal(data.items[0].filePath,'art')
    return {results:[{errCode:0}]}
  }},'art')
  await assert.rejects(a.save({saveMediaToPhotosAlbum:()=>({results:[{errCode:20001}]})},'art'))
  await assert.rejects(a.save({saveMediaToPhotosAlbum:()=>({results:[]})},'art'))
  await a.save({saveImageToPhotosAlbum(data){assert.equal(data.filePath,'art')}},'art')
})
