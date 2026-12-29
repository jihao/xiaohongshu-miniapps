(function () {
  'use strict';
  const sdk=window.xhs && window.xhs.miniTool;
  const key='night-laundry-shift-v4';
  let version=0, top=0, bottom=0;
  let writes=Promise.resolve();
  function resize(){
    const frame=document.querySelector('.world');
    const h=frame.clientHeight;
    const width=Math.min(frame.clientWidth, Math.max(320,h*0.53),540);
    document.documentElement.style.fontSize=(width/100)+'px';
    frame.classList.toggle('short',h/width<1.84);
  }
  async function measure(){
    try {
      if(version>=9490 && sdk && sdk.getWindowInfo){
        const w=await sdk.getWindowInfo();
        const btn=w.menuButtons || {};
        const safe=w.safeArea || {};
        top=Math.max(safe.top||0,...Object.keys(btn).map(k=>btn[k] && btn[k].bottom || 0));
        bottom=Math.max(0,w.windowHeight-(safe.bottom||w.windowHeight));
        document.body.style.paddingTop=top+'px';
        document.body.style.paddingBottom=bottom+'px';
      }
    } catch(e) { /* Keep CSS safe areas. */ }
    resize();
  }
  async function load(){
    if (!sdk) return null;
    let opts=window.xhs.launchOptions;
    if ((!opts || !opts.miniToolEnv) && sdk.getLaunchOptions) opts=await sdk.getLaunchOptions();
    const env=opts && opts.miniToolEnv;
    version=Math.floor(Number(env && env.buildVersion)/1000)||0;
    measure();
    if (version>=9460 && sdk.getStorage && sdk.setStorage) {
      const result=await sdk.getStorage({key});
      if(!result || result.data===undefined || (result.errMsg && result.errMsg!=='getStorage:ok'))throw new Error('Read failed');
      return result.data==null || result.data===''?null:JSON.parse(result.data);
    }
    throw new Error('Storage unavailable');
  }
  function save(raw){
    if (!sdk || version<9460 || !sdk.setStorage) return Promise.resolve(false);
    writes=writes.then(()=>sdk.setStorage({key,data:raw})).then(r=>r.errMsg==='setStorage:ok').catch(()=>false);
    return writes;
  }
  window.addEventListener('resize',measure);
  resize();
  function outputs(){
    const api={};
    if(version>=9530 && sdk && typeof sdk.share==='function'){
      api.invite=()=>sdk.share({type:'card'});
      api.share=image=>sdk.share({type:'image',image_resource:image});
    }
    const media=version>=9560 && sdk && typeof sdk.saveMediaToPhotosAlbum==='function';
    if(media || (version>=9420 && sdk && typeof sdk.saveImageToPhotosAlbum==='function')){
      api.bindAlbum=(button,filePath,bar,status)=>{
        button.addEventListener('click',async event=>{
          if(!event.isTrusted || bar.dataset.busy==='yes')return;
          bar.dataset.busy='yes';
          status.textContent='正在保存…';
          try{
            if(media){
              const result=await sdk.saveMediaToPhotosAlbum({items:[{type:'image',filePath}]});
              const item=result && result.results && result.results[0];
              if(!item || item.errCode!==0)throw new Error('Cannot confirm save');
            }else{
              const result=await sdk.saveImageToPhotosAlbum({filePath});
              if(result && (result.errCode || /:fail/.test(result.errMsg)))throw result;
            }
            status.textContent='已保存到相册';
          }catch(e){
            status.textContent='未保存，可截屏留存';
          }finally{bar.dataset.busy='no';}
        });
      };
    }
    return api;
  }
  async function tap(){
    if(document.hidden || version<9500 || !sdk || !sdk.vibrateShort || window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    try{await sdk.vibrateShort({type:'light'});}catch(e){ /* Haptics are optional. */ }
  }
  window.platform={load,save,outputs,tap,host:!!sdk,key,ranking:()=>window.ledger.connect(sdk,version)};
})();
