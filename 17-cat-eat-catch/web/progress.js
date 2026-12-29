(function(root){
  'use strict';
  const key='cat-eat-catch.levels.v1';
  const deadline=p=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('未响应')),2300);
    Promise.resolve(p).then(x=>{clearTimeout(timer);resolve(x);},e=>{clearTimeout(timer);reject(e);});
  });
  async function open(sdk,total,offline) {
    const api=sdk && sdk.miniTool;
    let version=0,backend=null,items=[],queue=Promise.resolve();
    if(sdk) {
      let options=sdk.launchOptions;
      if(!(options && options.miniToolEnv && options.miniToolEnv.buildVersion) && api && typeof api.getLaunchOptions==='function'){
        try{options=await deadline(api.getLaunchOptions());}catch(e){}
      }
      const build=options && options.miniToolEnv && options.miniToolEnv.buildVersion;
      if(/^[1-9]\d{6,}$/.test(String(build))) version=Math.floor(Number(build)/1000);
      if(version>=9460 && api && typeof api.getStorage==='function' && typeof api.setStorage==='function'){
        backend={
          async read(){return (await deadline(api.getStorage({key}))).data;},
          async write(data){
            const r=await deadline(api.setStorage({key,data}));
            if(!r||r.errMsg!=='setStorage:ok') throw Error('存档未确认');
          }
        };
      }
    } else if(offline) backend=offline(key);
    if(backend) {
      try {
        const saved=JSON.parse((await backend.read())||'[]');
        if(Array.isArray(saved)) for(const r of saved.slice(0,total)){
          if(![1,2,3].includes(r)) break;
          items.push(r);
        }
      } catch(e){backend=null;}
    }
    const progress={
      version,items,local:!!backend,
      unlocked(i){return Number.isInteger(i) && i>=0 && i<total && i<=items.length;},
      complete(i,rating){
        if(!this.unlocked(i)||![1,2,3].includes(rating)) return Promise.resolve(false);
        items[i]=Math.max(items[i]||0,rating);
        if(!backend) return Promise.resolve(false);
        const snapshot=JSON.stringify(items);
        queue=queue.then(()=>backend.write(snapshot)).then(()=>{progress.local=true;return true;},
          ()=>{progress.local=false;return false;});
        return queue;
      }
    };
    return progress;
  }
  if(typeof module==='object') module.exports={open};
  else root.CatProgress={open};
})(typeof window==='object'?window:this);
