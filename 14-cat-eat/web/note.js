(function(root) {
  'use strict';
  const {shops,report}=typeof module==='object'?require('./shops'):root.Menu;
  const topics=['今天偷偷吃什么','橘猫打工日记','一吃一个不知声','我就吃一口','一口接一口','一次吃个够']
    .map(name=>'#'+name+'[话题]#').join(' ');
  const excuses=[
    '老板问早餐卖得咋样，我说回头客吃得很香。回头客就是我。',
    '老板让我数数还剩几份，我打了个嗝，决定从头数。',
    '甜品有两个胃可以装，老板只盘点了一个。',
    '同事说我身上一股烧烤味。我说这叫入职培训，腌入味了。',
    '我跟传送带约好了，它转到我面前的都算员工餐。',
    '再不吃就化了！我这双爪子救了多少库存啊。',
    '圆的切成八块，少一块就说在加载。',
    '老板问锅里怎么空了，我说再等等，可能潜水去了。',
    '老板问我要几分糖。我说工资能不能也加到全糖。',
    '御厨问谁先动了筷子。天地良心，我用的爪子。'
  ];
  function compose(s) {
    const {name,dishes}=shops[s.shop], r=report(s);
    const caught=s.result!=='off', big=s.size>=2;
    const menu=s.bites.map((n,i)=>n?dishes[i]+n+'口':'').filter(Boolean).join('、');
    const outcome=caught?r.reason.replace('你','我')+'，喜提「'+r.title+'」。':
      r.eaten?'老板查了'+s.checks+'次岗，愣是漏查了我的腮帮子。':'平安下班，肚子也原封不动地下班了。';
    const title=caught?'偷吃'+r.eaten+'口，喜提'+r.title:big?'说好只尝一口，围裙先下班了':
      !r.eaten?'打了30秒工，连盘子都没舔到':s.shop===6?'披萨少了一块？还在加载呢':
      r.eaten===1?'偷吃一口就收爪，主打一个稳':r.wage.startsWith('倒欠')?'在'+name+'打工，吃成了负薪阶层':
      '在'+name+'偷吃'+r.eaten+'口，老板没发现！';
    const start=menu?'去'+name+'打工，趁老板转身偷吃了'+menu+'。':'在'+name+'忙活了半天，一口都没吃上。';
    const joke=big?'上班4.2 kg，现在'+r.weight+' kg。刚才飞过去的那颗扣子，麻烦帮我捡一下。':
      caught?r.joke:r.eaten?excuses[s.shop]:'我认真工作的样子，连我自己都怕。';
    const content=start+'\n'+outcome+'\n'+joke+'\n\n'+
      '🐾 《今天偷偷吃什么》这局'+r.eaten+'口，工资'+r.wage+'。\n'+
      (r.eaten?'换你来，能在老板眼皮底下吃几口？':'来只猫教教我怎么摸鱼！')+'\n\n'+topics;
    return {title,content,art:caught?'swipe':'feast',
      caption:name+'   ·   '+r.eaten+' 口   ·   '+r.weight+' kg'};
  }

  // Recreate the action on a separate canvas, independent of the live viewport.
  function cover(note,scene) {
    const canvas=document.createElement('canvas');
    canvas.width=1080;canvas.height=1440;
    const c=canvas.getContext('2d');
    c.scale(canvas.width/1024,canvas.width/1024);
    scene(c,note.shift,note.art,canvas.height*1024/canvas.width);
    return canvas.toDataURL('image/jpeg',.91);
  }

  async function handoff(api,note) {
    let url=note.url;
    if (typeof api.writeTempFile==='function') {
      try {
        const file=await api.writeTempFile({data:url});
        if (file && file.filePath) url=file.filePath;
      } catch {} // postNote also accepts a base64 image.
    }
    return api.postNote({title:note.title,content:note.content,pageType:'photo_publish',
      mediaInfo:{image_resources:[{url}]}});
  }

  function controls(notice,scene) {
    const $=id=>document.getElementById(id);
    const make=$('makeNote'),peek=$('peekNote'),open=$('openNote'),panel=$('notePanel');
    const api=root.xhs && root.xhs.miniTool, native=!!api && typeof api.postNote==='function';
    let note,origin;
    function prepare(s) {
      note=s?{...compose(s),shift:s}:null;
      make.hidden=!s;peek.hidden=!s || !native;
      make.disabled=open.disabled=false;
      $('noteImage').removeAttribute('src');
      $('saveNote').removeAttribute('href');
    }
    function preview(n,hint) {
      $('noteImage').src=n.url;$('noteImage').alt=(n.art==='swipe'?'老板挥爪抓包':'老板背对餐台，橘猫守着美食')+' '+n.caption;
      $('noteCopy').value=n.title+'\n\n'+n.content;
      $('noteCopy').scrollTop=0;
      $('noteHint').textContent=hint || (native?'上滑查看全文 · 发布前可编辑图文':'上滑查看全文 · 小红书内可带图写笔记');
      open.hidden=!native;
      $('saveNote').hidden=!!api;
      if (!api) $('saveNote').href=n.url;
      panel.hidden=false;
      $('shade').inert=true;$('pause').inert=$('sound').inert=true;
      $('closeNote').focus({preventScroll:true});
    }
    function close() {
      panel.hidden=true;
      $('shade').inert=false;$('pause').inert=$('sound').inert=false;
      if (origin) origin.focus({preventScroll:true});
    }
    async function generate(button) {
      const n=note;
      if (!n || n.busy) return;
      if (panel.hidden) origin=button;
      n.busy=make.disabled=open.disabled=true;
      try {
        if (!n.url) n.url=cover(n,scene);
        if (n!==note || $('shade').hidden) return;
        if (button===peek || !native) return preview(n);
        await handoff(api,n);
      } catch {
        if (n!==note || $('shade').hidden) return;
        if (n.url) preview(n,'图文已保留，可复制文案或重新打开编辑页');
        else notice('配图生成失败，请稍后再试');
      } finally {
        if (note===n) n.busy=make.disabled=open.disabled=false;
      }
    }
    make.onclick=()=>generate(make);peek.onclick=()=>generate(peek);open.onclick=()=>generate(open);
    $('closeNote').onclick=close;
    $('copyNote').onclick=async()=>{
      const copy=$('noteCopy');
      try {
        await navigator.clipboard.writeText(copy.value);
        $('noteHint').textContent='标题和正文已复制';
      } catch {
        copy.focus();copy.select();
        $('noteHint').textContent='已选中文案，长按或按复制快捷键';
      }
    };
    return {prepare,close};
  }
  const data={compose,cover,handoff,controls};
  if (typeof module==='object') module.exports=data;
  else root.CatNote=data;
})(globalThis);
