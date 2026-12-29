'use strict';
const Platform = (() => {
  const key='goals.2027.v1';
  const api=window.xhs && window.xhs.miniTool;
  let version=0,canSave=false,queue=Promise.resolve(),revision=0;
  const supports=(name,min)=>version>=min && api && typeof api[name]==='function';
  const status=message=>{document.getElementById('status').textContent=message;};
  function readVersion(options) {
    const build=options && options.miniToolEnv && options.miniToolEnv.buildVersion;
    return /^[1-9]\d{6,}$/.test(String(build)) && Number.isSafeInteger(Number(build)) ?
      Math.floor(Number(build)/1000):0;
  }
  async function safeArea() {
    if (!supports('getWindowInfo',9490)) return;
    try {
      const info=await api.getWindowInfo();
      const buttons=info.menuButtons || {};
      const active=buttons.capsule && buttons.capsule.height>0 ? [buttons.capsule] :
        [buttons.back,buttons.me,buttons.share];
      const y=Math.max((info.safeArea && info.safeArea.top)||0,...active.map(b=>b && b.height>0 ? b.bottom : 0));
      if (Number.isFinite(y)) document.documentElement.style.setProperty('--top',y+'px');
    } catch (_) { /* CSS insets remain available. */ }
  }
  async function open() {
    version=readVersion(window.xhs && window.xhs.launchOptions);
    if (!version && api && typeof api.getLaunchOptions==='function') {
      try { version=readVersion(await api.getLaunchOptions()); } catch (_) {}
    }
    safeArea();
    window.addEventListener('resize',safeArea);
    if (!supports('getStorage',9460)) {
      status('仅本次有效，退出前请保存海报');
      return Bingo.create();
    }
    try {
      const result=await api.getStorage({key});
      const state=Bingo.restore(result.data);
      canSave=supports('setStorage',9460);
      status(canSave?'记录仅保存在本机':'仅本次有效，退出前请保存海报');
      return state;
    } catch (_) {
      status('存档读取失败，已暂停保存以保护旧记录，请重新打开');
      return Bingo.create();
    }
  }
  function save(state) {
    if (!canSave) return;
    const data=JSON.stringify(state),id=++revision;
    status('正在保存…');
    queue=queue.then(async()=>{
      try {
        await api.setStorage({key,data});
        if (id===revision) status('已保存在本机');
      } catch (_) {
        if (id===revision) status('本次更改尚未保存，点此重试');
      }
    });
  }
  function bindAlbum(button,filePath,toast) {
    // Both native calls must be directly inside the user's save gesture.
    button.addEventListener('click',async function(event) {
      if (!event.isTrusted || button.disabled) return;
      button.disabled=true;
      try {
        if (supports('saveMediaToPhotosAlbum',9420)) {
          const result=await api.saveMediaToPhotosAlbum({items:[{type:'image',filePath}]});
          const item=result.results && result.results[0];
          if (!item || item.errCode!==0) throw item || Error();
        } else if (supports('saveImageToPhotosAlbum',9420)) {
          await api.saveImageToPhotosAlbum({filePath});
        } else throw Error('unavailable');
        toast('海报已存入相册');
      } catch(error) {
        toast(error && error.errCode===20001?'相册权限未开启':'未能保存，请重试');
      } finally { button.disabled=false; }
    });
    button.disabled=false;
  }
  function notePayload(draft,url) {
    const payload={title:draft.title,content:draft.content,mediaInfo:{image_resources:[{url}]}};
    if (version>=9430) payload.pageType='photo_publish';
    return payload;
  }
  return {open,save,bindAlbum,notePayload,canPost:()=>supports('postNote',0),
    hasAlbum:()=>supports('saveMediaToPhotosAlbum',9420)||supports('saveImageToPhotosAlbum',9420)};
})();
