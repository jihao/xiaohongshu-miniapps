'use strict';

function chooseSupply(id) {
  if (paused || !$('book').hidden || !game.choose(id)) return;
  unlock();
  release();
  previous=0;
  invoke('vibrateShort',9500,{type:'light'});
  draw(game,elapsed);
  ui();
  if (running()) keep(true);
}

function showOffers() {
  const final=!game.practice && game.wave===2;
  label('situation',game.practice?'试射场 · 固定空投演练':'第 '+game.m.level+' 关　/　第 '+(game.wave+1)+' 波守住了');
  label('duration',game.practice ? '演练不消耗战役补给' : final ?
    (game.m.level===100?'带入返场首波':'带入下一关首波') :
    (game.wave?'与上次补给叠加 · 持续至本关结束':'持续至本关结束 · 下波可叠加'));
  const list=$('offers');
  list.textContent='';
  game.options.forEach(id=>{
    const button=document.createElement('button');
    button.className='reward';
    button.dataset.pick=id;
    button.innerHTML='<i class="gear"></i><div><em></em><strong></strong><small></small></div><b>›</b>';
    button.dataset.tier=Campaign.loot[id][3];
    button.querySelector('em').textContent=button.dataset.tier;
    reward(button,Campaign.loot[id],'');
    button.onclick=()=>chooseSupply(id);
    list.appendChild(button);
  });
  $('banner').hidden=false;
  invoke('vibrateShort',9500,{type:'medium'});
  keep(false);
}

function supplyUI() {
  const choosing=game.mode==='rest' && !game.rest;
  if (choosing && $('banner').hidden) showOffers();
  if (!choosing) $('banner').hidden=true;
  const bar=$('buff');
  bar.hidden=(!game.supplies.length && !game.shield && !game.armoredSupport) || !game.playable();
  if (bar.hidden) return;
  const items=game.supplies.map(id=>id===7 && game.armoredSupport?'坦克速射':id===3?'沙袋 '+game.shield:id===8?'地雷 ×'+game.mines.length:Campaign.loot[id][0]);
  if (game.armoredSupport && !game.has(7)) items.push('坦克增援');
  if (game.shield && !game.has(3)) items.push('防护 '+game.shield);
  if (game.assists) items.push('支援击退 '+game.assists);
  const desc=items.join('　');
  if (bar.lastElementChild.textContent!==desc) {
    icon(bar.firstElementChild,Campaign.loot[game.supplies[0]??(game.armoredSupport?7:3)][2]);
    bar.lastElementChild.textContent=desc;
  }
}

function supplyTile(id,x,y,w,h=w) {
  const trim=id===3?18:0;
  pen.drawImage(art.supply,id%3*240,Math.floor(id/3)*240,240,240-trim,x-w/2,y-h/2,w,h*(1-trim/240));
}
function dust(x,y,w,t) {
  pen.save();
  pen.globalAlpha*=1-t;
  for (let i=0;i<12;i++) {
    const d=(i%2?1:-1)*(.15+.16*(i%4));
    disc(x+d*w*(.5+t),y-w*t*(.1+i%3*.12),w*(.03+t*.1),'#e0b07388');
  }
  pen.restore();
}
function drawFire(zone,t) {
  const x=zone.x*W,y=zone.y*H,rx=zone.rx*W,ry=zone.ry*H;
  const size=Math.min(.72*rx,ry*.77);
  pen.save();
  pen.globalAlpha*=ease(t/.28)*ease((3-t)/.45);
  pen.translate(x,y);
  pen.save();
  pen.scale(rx,ry);
  const glow=pen.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,'#ffb52377');
  glow.addColorStop(.68,'#e84e114f');
  glow.addColorStop(1,'#e63c0700');
  disc(0,0,1,glow);
  pen.restore();
  for (let i=0;i<13;i++) {
    const r=Math.sqrt((i+.5)/13),a=i*2.4;
    const dx=Math.cos(a)*rx*r*.89,dy=Math.sin(a)*ry*r*.76;
    const h=size*(.89+.27*Math.sin(t*15+a)+.16*Math.cos(t*9+i));
    pen.save();
    pen.translate(dx,dy);
    pen.rotate(.11*Math.sin(t*9+a));
    if (i%2) pen.scale(-1,1);
    pen.beginPath();
    pen.ellipse(0,-h*.58,size*.48,h*.6,0,0,Math.PI*2);
    pen.clip();
    pen.drawImage(art.supplies,325,321,141,102,-size*.52,-h,size,h);
    pen.restore();
    const spark=(i*.37+t*1.46)%1;
    disc(dx+spark*size*.27,dy-spark*size*1.3,unit*1.4*(1-spark),'#ffe78e');
  }
  pen.restore();
}

function drawAirdrop(b) {
  const t=1.65-b.rest;
  const size=Math.min(H*.215,W*.44);
  const f=clamp((t-.4)/.93,0,1);
  const x=W*.5+size*.16*Math.sin(2*Math.PI*f)*(1-f);
  const y=H*(.16+.31*f);
  if (t<1.1) {
    const width=Math.min(W*.42,H*.37);
    pen.drawImage(art.supply,231,529,259,91,(W+width)*t/1.1-width,H*(.18-t*.065),width,width*.35);
  }
  if (t<.4) return;
  pen.save();
  pen.translate(x,y);
  pen.scale(1,.18);
  disc(0,(H*.47-y)/.18,size*(.11+.13*f),'#26171070');
  pen.restore();
  if (f<1) {
    pen.save();
    pen.translate(x,y);
    pen.rotate(.17*Math.sin(f*6));
    const s=size*(.35+.65*f);
    pen.drawImage(art.supply,0,465,228,250,-s*.46,-s,s*.92,s);
    pen.restore();
  } else {
    const age=t-1.33;
    const w=size*(.34+.18*ease(age/.2));
    supplyTile(8,x,y-w*.48,w);
    dust(x,y,w,clamp(age/.33,0,1));
  }
}

function drawMines(b) {
  for (const m of b.mines) {
    const x=m.x*W,y=H*(.37+.234*m.depth);
    const r=Math.min(W*.077,H*.046);
    supplyTile(5,x,y,r,r*.82);
    disc(x,y-r*.1,r*.057,'#ff833c');
  }
}

function drawWire(b) {
  const intro=ease((b.time-b.deployed)/.51);
  if (b.has(1)) {
    const count=Math.ceil(W/(.17*H));
    const w=W/count;
    for (let i=0;i<count;i++) {
      const x=(i+.5)*w;
      const shake=effects.find(p=>p.kind==='snag' && Math.abs(p.x*W-x)<w*.55);
      const dy=shake?Math.sin(shake.age*62)*(1-shake.age/.54)*3:0;
      supplyTile(3,x,H*.474+dy,w*1.04,w*.58*intro);
    }
  }
}

function drawSupport(b) {
  if (!b.supplies.length && !b.shield && !b.crews.length && !effects.length) return;
  const age=b.time-b.deployed;
  const intro=b.mode==='ready' ? 1:ease(age/.51);
  if (b.shield) {
    const w=Math.min(.34*W,.23*H);
    const layers=b.has(3)?Math.ceil(Math.min(40,b.shield)/14):1;
    for(const dir of [-1,1]) {
      for(let i=0;i<layers;i++){
        const x=dir<0?w*.41:W-w*.41;
        supplyTile(4,x+dir*i*4,H*.636-w*.147*i*intro,w,w*.51);
      }
    }
  }
  for (const crew of b.crews) Crews.draw(b,crew);
  for (const p of effects) {
    if (p.kind!=='block' && p.kind!=='snag') continue;
    const stop=p.kind==='snag';
    const x=stop?p.x*W:(p.x>.5?.88:.12)*W, y=H*(stop?.47:.59);
    const f=p.age/p.life;
    dust(x,y,72*unit,f);
    if (!stop) {
      pen.save();
      pen.globalAlpha=1-f;
      pen.fillStyle='#ffe19e';
      pen.textAlign='center';
      pen.font='bold '+14*unit+'px sans-serif';
      pen.shadowColor='#331e08';pen.shadowBlur=4;
      pen.fillText('挡住了',x,y-14-24*f);
      pen.restore();
    }
  }
}
