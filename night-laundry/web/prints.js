(function(){
  'use strict';
  const page=document.querySelector('#prints'),game=document.querySelector('#game');
  const {draw,prompts,verdict}=window.laundryCards;
  const visible=()=>!page.hidden;
  let image='',api,layout;
  const control=(key,text,cls='')=>'<button data-do="'+key+'" class="'+cls+'">'+text+'</button>';
  function hide(){
    page.hidden=true;game.hidden=false;page.innerHTML='';image='';
  }
  function back(){
    const target=layout.back;
    hide();
    if(target==='game')game.querySelector('[data-do=report]').focus();
    return target;
  }
  function open(state,index,report,fromMenu){
    api=window.platform.outputs();
    layout={state,index,report,last:index,back:fromMenu?'menu':'game'};
    game.hidden=true;page.hidden=false;
    render();
  }
  async function render(){
    image='';
    const {state,index,report,last}=layout;
    const entry=window.cases.levels[index],metrics=window.shiftBook.metrics(state);
    const title=report?'夜班人格报告':'单题挑战';
    const options=entry.choices.slice(0,2).map(e=>e[0]).join('，或');
    page.innerHTML='<header>'+control(layout.back==='menu'?'menu':'leavePrint','‹ 返回')+
      '<strong>'+title+'</strong>'+control('switchPrint',report?'出道题':layout.back==='game'?'看报告':'换一题')+'</header>'+
      '<div class="printBody"><canvas width="1080" height="1440" role="img"></canvas></div>'+
      '<div class="printTools"><div role="status">正在冲印…</div><div class="printActions"></div></div>';
    const toggle=page.querySelector('[data-do=switchPrint]');
    if(!report && layout.back==='menu' && !last)toggle.style.visibility='hidden';
    const canvas=page.querySelector('canvas'),status=page.querySelector('[role=status]'),bar=page.querySelector('.printActions');
    const summary=report?verdict(state).join('，')+' 用时 '+window.ledger.clock(metrics.seconds)+'，调查 '+metrics.seen+'，幽灵 '+window.night.view(state).shadows+'，信物 '+window.night.view(state).bag.length:prompts[index].join('')+options;
    canvas.setAttribute('aria-label',summary);
    page.scrollTop=0;page.querySelector('button').focus();
    try{
      await draw(canvas,index,report?state:null,metrics);
      if(!page.contains(canvas))return;
      if(api.share || api.bindAlbum || api.download)image=canvas.toDataURL('image/jpeg',.93);
      if(image.indexOf('data:image/')!==0)image='';
      status.textContent=image?(report?'只根据这班的选择生成，供娱乐':'只展示题目，不透露答案'):'可以截屏保存这张卡片';
    }catch(e){
      if(!page.contains(canvas))return;
      if(e.name!=='SecurityError')canvas.parentNode.textContent=summary;
      status.textContent='可截屏保存，或返回后重试';
    }
    bar.innerHTML=(image && (api.bindAlbum || api.download)?control('printSave','保存图片'):'')+
      (image && api.share?control('printShare',report?'晒报告':'分享题卡'):'')+
      (api.invite?control('invite',window.night.view(state).end===2?'找人替我值班':'邀请好友接班','primary'):'');
    if(image && api.bindAlbum)api.bindAlbum(bar.querySelector('[data-do=printSave]'),image,bar,status);
  }
  function change(){
    if(layout.back==='game'){
      layout.report=!layout.report;
      layout.index=layout.report?layout.last:Math.min(layout.last,11);
    }else layout.index=layout.index?layout.index-1:layout.last;
    render();
  }
  async function send(kind){
    const status=page.querySelector('[role=status]'),bar=page.querySelector('.printActions');
    if(!bar || bar.dataset.busy==='yes')return;
    bar.dataset.busy='yes';
    const action=kind==='invite'?api.invite:kind==='printShare'?api.share:api.download;
    if(!action || (kind!=='invite' && !image)){bar.dataset.busy='no';return;}
    try{
      status.textContent=kind==='printSave'?'正在保存…':'正在打开分享…';
      const result=await action(image);
      if(result && (result.errCode || /:fail/.test(result.errMsg)))throw result;
      status.textContent=kind==='printSave'?'已请求下载图片':'分享由你确认';
    }catch(e){
      status.textContent=kind==='printSave'?'未保存，可截屏留存':'未完成分享，可稍后再试';
    }finally{bar.dataset.busy='no';}
  }
  window.nightPrints={open,back,visible,send,change};
})();
