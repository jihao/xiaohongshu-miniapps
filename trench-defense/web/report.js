'use strict';

(()=>{
  let online,revision=0,busy=false,posterFrom,rankFrom;
  const ranks=$('standings'),poster=$('poster'),rows=$('rankRows');
  const padded=n=>String(n).padStart(2,'0');
  const available=(name,min)=>!!(bridge && version>=min && typeof bridge[name]==='function');
  function startList(publicView,summary,detail) {
    $('publicRanks').hidden=!online.enabled;
    $('localRanks').classList.toggle('on',!publicView);
    $('publicRanks').classList.toggle('on',publicView);
    $('sendBest').hidden=true;
    label('rankStatus',summary);
    label('rankDetail',detail);
    rows.textContent='';
    rows.scrollTop=0;
  }
  function row(rank,name,info,score,report) {
    const el=document.createElement(report?'button':'div');
    el.className='rankEntry';
    el.innerHTML='<b></b><span></span><strong></strong>';
    el.firstChild.textContent=padded(rank);
    el.children[1].textContent=name;
    if (info) {
      const sub=document.createElement('small');
      sub.textContent=info;
      el.children[1].appendChild(sub);
    }
    el.lastChild.textContent=score+(report?'  ›':'');
    if (report) el.onclick=()=>openPoster(report,el);
    rows.appendChild(el);
  }
  function local(message) {
    revision++;
    const top=reports[0];
    const tip=top?'每关保留最高战功，点选记录生成战报':'完成一场战役后，这里会记录你的战功';
    startList(false,top?'最高战功　'+Records.score(top)+' 分':'还没有战报',
      (message||tip)+(canSave?'':' · 仅本次有效'));
    reports.forEach((r,i)=>row(i+1,'第 '+r.level+' 关 · '+Campaign.mission(r.level).name,
      (r.won?'守住':'失守')+'　击退 '+r.kills+'　连击 '+r.peak,Records.score(r),r));
  }
  async function publicList(submit=false) {
    const ticket=++revision;
    const best=reports.length?Records.score(reports[0]):0;
    startList(true,submit?'正在提交最高战功…':'正在读取总榜…','');
    try {
      const data=await (submit?online.submit(best):online.list());
      if (ticket!==revision) return;
      if (!data || !online.enabled) return local();
      const {me}=data;
      const mine=me.status==='EXACT'?'我的排名　第 '+me.rank+' 名　·　'+me.score+' 分':
        me.status==='OVER_LIMIT'?'我的排名　500+':'我还没有上榜';
      label('rankStatus',online.pending?'提交结果待确认，请稍后查看':mine);
      for (const r of data.rows) row(r.rank,r.nickname||'匿名玩家','',r.score);
      if (!data.rows.length) label('rankRows','总榜暂无成绩');
      const send=online.canSend(best);
      $('sendBest').hidden=!send;
      if (send) label('sendBest','提交本机最高战功　'+best+' 分');
      label('rankDetail',send?'提交后，榜单将公开显示小红书昵称和分数':'按单关最高战功排名，展示前 100 名');
    } catch (e) {
      if (ticket!==revision) return;
      if (!online.enabled) return local('公开榜暂未开放，已显示本机战绩');
      label('rankStatus',e && e.errCode===2002?'榜单正在准备，请稍后再试':'暂时无法同步，请稍后再试');
      label('rankDetail','本机战绩仍可查看');
    }
  }
  $('bookRanks').onclick=$('ranks').onclick=e=>{
    if (!online) online=Records.online(bridge,version);
    rankFrom=e.currentTarget;
    ranks.hidden=false;
    local();
    $('closeRanks').focus();
  };
  $('localRanks').onclick=()=>local();
  $('publicRanks').onclick=()=>publicList();
  $('sendBest').onclick=()=>publicList(true);
  $('closeRanks').onclick=()=>{
    revision++;
    ranks.hidden=true;
    rankFrom.focus();
  };

  // Render the poster only on demand, using the same landscape and weapon as the game.
  function paintReport(r,plain=false) {
    const canvas=$('reportCanvas');
    canvas.hidden=false;
    canvas.width=900;
    canvas.height=1200;
    const c=canvas.getContext('2d');
    const cream='#ffedce',gold='#ffbd4a',dark='#1b1410';
    const m=Campaign.mission(r.level);
    const block=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    function title(value,x,y,size,color,align='left',weight=800) {
      c.fillStyle=color;
      c.textAlign=align;
      c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText(value,x,y);
    }
    function shade(y,h,from,to) {
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,from);
      g.addColorStop(1,to);
      block(0,y,900,h,g);
    }
    block(0,0,900,1200,dark);
    if (plain) {
      // File URLs can display local textures but taint exports in some browsers.
      shade(0,760,'#7a3322','#ffc15d');
      c.fillStyle='#ffdd8f';
      c.beginPath();c.arc(624,407,101,0,Math.PI*2);c.fill();
      for (let i=0;i<4;i++) {
        c.beginPath();
        c.moveTo(0,760);
        for (let x=0;x<=900;x+=10) {
          const y=415+i*61+55*Math.sin(x*.008+i)+17*Math.cos(x*.042+i*4)+6*Math.sin(x*.22);
          c.lineTo(x,y);
        }
        c.lineTo(900,760);
        c.fillStyle=['#a65838','#774132','#4a2c24','#261917'][i];
        c.fill();
      }
    } else if (!m.terrain) c.drawImage(art.valley,0,0,900,900);
    else {
      const n=m.terrain-1,s=art.fronts.width/2;
      c.drawImage(art.fronts,n%2*s+1,Math.floor(n/2)*s+1,s-2,s-2,0,0,900,900);
    }
    shade(0,310,'#140e09ed','#140e0900');
    if (!plain) {
      c.drawImage(art.barrage,304,304,304,304,426,186,416,341);
      c.drawImage(art.barrage,0,304,304,304,458,272,328,256);
      c.drawImage(art[Forge.bodies[r.gun]],-46,350,748,748);
    }
    shade(510,250,'#1b141000',dark);
    block(0,760,900,440,dark);
    block(54,53,8,39,gold);
    title(Array.from(document.title).join(' '),82,85,36,cream);
    title(m.name+'   /   '+m.route,846,85,28,cream,'right');
    c.shadowColor='#180e07ad';c.shadowBlur=15;c.shadowOffsetY=6;
    title(r.won?'守住第 '+padded(r.level)+' 关':'第 '+padded(r.level)+' 关失守',52,215,92,'#fff4d4');
    c.shadowColor='transparent';
    c.shadowBlur=c.shadowOffsetY=0;
    const rating=r.won?1+Number(r.hp>=50)+Number(r.hp>=90):0;
    title('★'.repeat(rating)+'☆'.repeat(3-rating),53,283,54,gold);
    title(Weapons.list[r.gun].name,844,699,33,cream,'right');
    title('结 算 武 器',844,650,22,gold,'right');
    title('本 关 战 功',54,728,28,cream);
    title(String(Records.score(r)),49,866,148,gold);
    title('阵地耐久  '+r.hp+'%',846,852,32,cream,'right');
    block(54,903,792,2,'#876442');
    ['击退人数','最高连击','命中率'].forEach((name,i)=>{
      const x=186+264*i;
      if (i) block(x-132,945,2,86,'#664931');
      title([r.kills,r.peak,r.accuracy+'%'][i],x,988,58,cream,'center');
      title(name,x,1040,26,'#dbbc94','center',600);
    });
    block(0,1090,900,110,gold);
    title($('motto').textContent,450,1160,42,dark,'center');
    c.strokeStyle='#ffdead99';c.lineWidth=2;c.strokeRect(21,21,858,1048);
    try {return canvas.toDataURL('image/jpeg',.92)}
    catch(e) {
      if (!plain && e.name==='SecurityError') return paintReport(r,true);
      throw e;
    }
  }
  const image=$('reportImage');
  const save=$('savePoster'),share=$('sharePoster');
  function openPoster(r,button) {
    if (!r) return;
    posterFrom=button;
    poster.hidden=false;
    image.hidden=true;
    save.hidden=!available('saveImageToPhotosAlbum',9420);
    share.hidden=!available('share',9530);
    save.disabled=share.disabled=busy;
    try {
      const url=paintReport(r);
      if (!url.startsWith('data:image/')) throw Error('导出失败');
      image.src=url;
      image.hidden=false;
      $('reportCanvas').hidden=true;
      $('reportCanvas').width=1;
      label('posterStatus',save.hidden && share.hidden?'长按图片保存，或截屏分享':'战报已生成 · 分享前可预览');
    } catch(e) {
      save.hidden=share.hidden=true;
      label('posterStatus','暂时无法导出图片，可截屏保存');
    }
    $('closePoster').focus();
  }
  $('makePoster').onclick=e=>openPoster(Records.result(game),e.currentTarget);
  $('closePoster').onclick=()=>{
    poster.hidden=true;
    image.removeAttribute('src');
    posterFrom.focus();
  };
  async function exportImage(toAlbum) {
    if (busy || !image.hasAttribute('src')) return;
    const source=image.src;
    busy=save.disabled=share.disabled=true;
    label('posterStatus',toAlbum?'正在保存…':'正在打开分享面板…');
    let message;
    try {
      let resource=source;
      if (toAlbum && available('writeTempFile',9420)) {
        const temp=await bridge.writeTempFile({data:source});
        if (temp && temp.filePath) resource=temp.filePath;
      }
      if (toAlbum) {
        const answer=await bridge.saveImageToPhotosAlbum({filePath:resource});
        if (!answer || answer.errMsg!=='saveImageToPhotosAlbum:ok') throw Error('保存失败');
        message='战报已保存到相册';
      } else {
        await bridge.share({type:'image',image_resource:source});
        message='站内私信可直接分享战报图';
      }
    } catch(e) {
      message=toAlbum?'保存未完成，请检查相册权限或截屏保存':'分享未完成，可保存到相册后分享';
    } finally {
      busy=save.disabled=share.disabled=false;
      if (!poster.hidden && image.src===source) label('posterStatus',message);
    }
  }
  save.onclick=()=>exportImage(true);
  share.onclick=()=>exportImage(false);
})();
