// The share view accepts only a number, a public title and the original image.
// Never capture the document. External XHS channels capture the visible viewport.
function createShareView($,fitPoster) {
  'use strict';
  const main = document.querySelector('main');
  const sheet = $('preview');
  const img = $('clean');
  const paper = $('paper');
  const hint = $('hint');
  const link = $('link');
  const send = $('send');
  const card = $('card');
  const save = $('save');
  let revision = 0;
  let pending = false;
  let bridge;
  let tag;
  let url;
  let data;
  let help;

  function readVersion(options) {
    const raw = options && options.miniToolEnv && options.miniToolEnv.buildVersion;
    return /^[1-9]\d{6,}$/.test(String(raw)) ? Math.floor(Number(raw)/1000) : 0;
  }
  async function version() {
    const xhs = window.xhs;
    const current = readVersion(xhs && xhs.launchOptions);
    if (current || !bridge || typeof bridge.getLaunchOptions !== 'function') return current;
    try { return readVersion(await bridge.getLaunchOptions()); }
    catch (e) { return 0; }
  }
  function setBusy(value) {
    pending=value;
    [send,save,card,$('back')].forEach(b=>{ b.disabled=value; });
  }
  function webOptions() {
    if (location.protocol!=='https:' && location.protocol!=='http:') {
      return '长按或右键保存题图。想让朋友直接玩，可发送 challenges 文件夹里的 case-'+String(tag).padStart(2,'0')+'.html。';
    }
    // Strip all query parameters, credentials and previous fragments.
    url=location.origin+location.pathname+'#'+tag;
    link.value=url;
    link.hidden=false;
    if (typeof navigator.share==='function') {
      send.textContent='分享本关链接';
      send.hidden=false;
    }
    return '复制链接发给朋友，打开即可挑战第 '+tag+' 关。';
  }
  function nativeOptions(v) {
    const canShare=v>=9530 && typeof bridge.share==='function';
    card.hidden=!canShare;
    // A visible canvas contains only the numbered, unanswered JPEG.
    try {
      paper.width=Math.min(1050,img.naturalWidth);
      paper.height=Math.round(img.naturalHeight*paper.width/img.naturalWidth);
      paper.hidden=false;
      paper.getContext('2d').drawImage(img,0,0,paper.width,paper.height);
      data=paper.toDataURL('image/jpeg',.86);
      if (!data.startsWith('data:image/jpeg;base64,')) throw new Error('No picture');
      img.hidden=true;
      send.hidden=!canShare;
      save.hidden=!(v>=9420 && typeof bridge.saveImageToPhotosAlbum==='function');
    } catch (e) {
      paper.hidden=true;
      data='';
    }
    if (!card.hidden) {
      return '请朋友在案件目录选第 '+tag+' 关。'+
        (send.hidden?'可分享游戏卡片或截图。':'题图可直接猜，游戏卡片打开首页。');
    }
    return save.hidden ? '截下题图发给朋友，打开目录选第 '+tag+' 关。' :
      '保存题图发给朋友，打开目录选第 '+tag+' 关。';
  }
  function open(n,name,src) {
    const id=++revision;
    bridge=window.xhs && window.xhs.miniTool;
    tag=n;
    data=url=link.value='';
    send.hidden=card.hidden=save.hidden=link.hidden=paper.hidden=true;
    send.textContent='分享题图';
    main.hidden=true;
    sheet.hidden=false;
    $('caseTitle').textContent='第 '+n+' 关 · '+name;
    hint.textContent='正在准备题图…';
    img.hidden=true;
    img.onload=async function () {
      if (id!==revision) return;
      img.hidden=false;
      const v=bridge ? await version() : 0;
      if (id!==revision) return;
      help=bridge ? nativeOptions(v) : webOptions();
      hint.textContent=help;
    };
    img.onerror=()=>{ if(id===revision) hint.textContent='题图加载失败，请返回重试。'; };
    img.src=src;
    window.scrollTo(0,0);
    $('back').focus();
  }
  function close() {
    if (pending) return;
    revision++;
    sheet.hidden=true;
    main.hidden=false;
    fitPoster();
    data=url=link.value='';
    img.removeAttribute('src');
    paper.width=paper.height=1;
    $('share').focus();
    window.scrollTo(0,0);
  }
  async function dispatch(kind) {
    if (pending || sheet.hidden) return;
    setBusy(true);
    hint.textContent=help;
    try {
      if (!bridge) {
        if (url) await navigator.share({title:'雾灯酒店 · 第 '+tag+' 关',text:'你能找出蒙面人吗？',url:url});
      } else if (kind==='card') {
        await bridge.share({type:'card'});
      } else if (data) {
        let file=data;
        if (typeof bridge.writeTempFile==='function') {
          try {
            const result=await bridge.writeTempFile({data:data});
            if (result && result.filePath) file=result.filePath;
          } catch(e) { /* Both APIs also accept the image data URI. */ }
        }
        if (kind==='save') {
          await bridge.saveImageToPhotosAlbum({filePath:file});
          hint.textContent='第 '+tag+' 关的题图已保存到相册。';
        } else {
          await bridge.share({type:'image',image_resource:file});
        }
      }
    } catch(e) {
      if (e && e.name==='AbortError') return;
      if (!bridge) hint.textContent='请选中下方链接，复制给朋友。';
      else if (kind==='save') hint.textContent='保存未完成，请检查相册权限或截图。';
      else if (Number(e && e.errCode)===15503) hint.textContent='今天的分享次数已用完，可截图发给朋友。';
      else hint.textContent='请在小红书全屏下分享，或截图发给朋友。';
    } finally {
      setBusy(false);
    }
  }
  link.addEventListener('click',()=>link.select());
  card.addEventListener('click',()=>dispatch('card'));
  save.addEventListener('click',()=>dispatch('save'));
  send.addEventListener('click',()=>dispatch('image'));
  return {open:open,close:close};
}
