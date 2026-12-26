'use strict';

const canvas = $('#preview canvas');
const printImage = $('#preview img');
let view;
let returnTo;
let renderID = 0;
const numberTag = n => n < 10 ? '0' + n : String(n);

async function loadPhoto(index) {
  const url = await portrait(index);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// The on-screen canvas doubles as the 3:4 print preview. Only render on demand.
function printCard(images, index, collage) {
  const ctx = canvas.getContext('2d');
  const accent = ['#d34f38', '#248774', '#775697'][collage ? index : Math.floor(index / 5)];
  const paper = ['#fff5e3', '#edf8ed', '#faf0fb'][collage ? index : Math.floor(index / 5)];
  function text(value, x, y, size, weight, color, align) {
    ctx.font = weight + ' ' + size + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1440);
  ctx.fillStyle = accent;
  ctx.fillRect(50, 53, 12, 73);
  text('橘子写真集', 86, 113, 64, 800, '#48291f');
  text((collage ? 'VOL. ' : 'NO. ') + numberTag(index + 1), 1024, 109, 45, 800, accent, 'right');
  if (collage) {
    ctx.drawImage(images[0], 104, 158, 872, 872);
    images.slice(1).forEach((img, i) => ctx.drawImage(img, 54 + i * 248, 1052, 228, 228));
    text('橘子的五个瞬间', 54, 1377, 53, 800, '#48291f');
    text('这张能发吗？', 1024, 1370, 36, 700, accent, 'right');
  } else {
    ctx.drawImage(images[0], 54, 170, 972, 972);
    text(titles[index], 54, 1252, 72, 800, '#48291f');
    text(captions[index], 54, 1348, 41, 500, '#704e3b');
    text('这张能发吗？', 1024, 1250, 34, 700, accent, 'right');
  }
  return canvas.toDataURL('image/jpeg', .93);
}

function openStudio(index, collage) {
  if ($('#studio').hidden) returnTo = $('#album').hidden ? 'play' : 'album';
  const ids = collage ? unlocked.slice(index * groupSize, (index + 1) * groupSize) : [index];
  if (ids.length !== (collage ? groupSize : 1) || !ids.every(i => album[i])) return;
  view = {index, collage, ids};
  $('#play').hidden = $('#album').hidden = true;
  $('#studio').hidden = false;
  $('#studio h2').textContent = collage ? '五张拼贴 · 第 ' + (index + 1) + ' 辑' : '橘子 · ' + titles[index];
  const volume = Math.floor(unlocked.indexOf(index) / groupSize);
  $('#more').textContent = collage ? '换封面' :
    unlocked.length >= (volume + 1) * groupSize ? '看拼贴' : '写真集';
  drawPreview();
}

async function drawPreview() {
  const id = ++renderID;
  const {index, collage, ids} = view;
  $('#message').textContent = '正在冲印…';
  $('#save').disabled = true;
  printImage.hidden = true;
  canvas.hidden = false;
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  try {
    const images = await Promise.all(ids.map(loadPhoto));
    if (renderID !== id) return;
    printImage.src = printCard(images, index, collage);
    printImage.alt = collage ? '橘子写真集第 ' + (index + 1) + ' 辑' : titles[index];
    canvas.hidden = true;
    printImage.hidden = false;
    $('#save').disabled = false;
    $('#message').textContent = collage ? '点「换封面」切换主图' : '第 ' + (index + 1) + ' 关 · ' + levels[index].name;
  } catch (err) {
    if (renderID === id) $('#message').textContent = '冲印失败，请返回后重试';
  }
}

$('#return').addEventListener('click', () => {
  renderID++;
  $('#studio').hidden = true;
  printImage.removeAttribute('src');
  $('#' + returnTo).hidden = false;
  if (returnTo === 'album') renderAlbum();
});

$('#more').addEventListener('click', () => {
  if (view.collage) {
    view.ids.push(view.ids.shift());
    drawPreview();
    return;
  }
  const volume = Math.floor(unlocked.indexOf(view.index) / groupSize);
  if (unlocked.length >= (volume + 1) * groupSize) openStudio(volume, true);
  else {
    renderID++;
    printImage.removeAttribute('src');
    openAlbum(true, view.index);
  }
});

$('#save').addEventListener('click', async () => {
  const id = renderID;
  const filePath = printImage.src;
  const msg = $('#message');
  const version = await client;
  if (renderID !== id) return;
  if (!api || !version) {
    msg.textContent = '长按或右键上方图片，选择保存图片';
    return;
  }
  $('#save').disabled = true;
  try {
    if (version >= 9560 && typeof api.saveMediaToPhotosAlbum === 'function') {
      const response = await api.saveMediaToPhotosAlbum({items: [{type:'image', filePath}]});
      const result = response && response.results && response.results[0];
      if (!result || result.errCode !== 0) throw result;
    } else if (typeof api.saveImageToPhotosAlbum === 'function') {
      await api.saveImageToPhotosAlbum({filePath});
    } else {
      msg.textContent = '当前版本暂不支持保存，请升级小红书';
      return;
    }
    if (id === renderID) msg.textContent = '已保存到系统相册';
  } catch (err) {
    if (id === renderID) msg.textContent = err && err.errCode === 20001 ?
      '没有相册权限，请允许保存后再试' : '保存失败，请检查相册权限后重试';
  } finally {
    if (id === renderID) $('#save').disabled = false;
  }
});
