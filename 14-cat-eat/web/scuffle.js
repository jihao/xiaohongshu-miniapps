// Staged in front of the counter. All distances use the 1024-unit kitchen width.
window.Scuffle = function (ctx, poses, reactions, sprite, shadow, sparkle, label) {
  const beats=[0,335,695,915,1135,1360,1580];
  const sounds=['fail','leap','swat','swat','swat','swat','bonk'];
  const clamp=x=>Math.max(0,Math.min(x,1));
  const drawCat=(id,x,y,size,angle=0,mirror=false)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    if (mirror) ctx.scale(-1,1);
    sprite(poses,id,0,0,size);
    ctx.restore();
  };
  function dust(x,y,p) {
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=1-p;
    for (let i=0;i<13;i++) {
      const a=i*2.4;
      ctx.fillStyle=i%2?'#fff5d3':'#ffdfb2';
      ctx.beginPath();ctx.arc(Math.sin(a)*(135+260*p),Math.cos(a)*(70+110*p),65*(1-p)+15,0,7);ctx.fill();
    }
    ctx.restore();
  }
  function swipe(x,y,p,flip) {
    ctx.save();ctx.translate(x,y);ctx.scale(flip?-1:1,1);
    ctx.globalAlpha=Math.min(1,(1-p)*1.6);
    ctx.rotate(.45*p);
    for (let j=-1;j<=1;j++) {
      ctx.save();ctx.translate(j*38,-j*34);
      ctx.beginPath();ctx.moveTo(-156,-142);
      ctx.quadraticCurveTo(-12,28,196,103);
      ctx.quadraticCurveTo(12,94,-156,-142);
      ctx.strokeStyle='#ff9f24';ctx.lineWidth=11;ctx.stroke();
      ctx.fillStyle='#fffde2';ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function draw(ms,h,body,reason,injury) {
    const jump=clamp((ms-335)/360);
    const beat=beats.filter(time=>ms>=time).length-1;
    const swing=clamp((ms-beats[beat])/220);
    const recoil=beat>=2 && beat<6?Math.sin(swing*Math.PI):0;
    ctx.fillStyle='rgba(64,17,7,'+(.36*clamp(ms/300))+')';
    ctx.fillRect(0,0,1024,h);
    if (beat<6) {
      const px=512+188*jump+45*recoil;
      const py=h*(.596+.07*jump)-60*recoil;
      shadow(px,h*.888,230,35);
      // Flinch just before contact and stay braced throughout the rapid swats.
      const braced=ms>=beats[2]-55;
      const column=Math.max(0,body-1);
      const size=Math.min(618,h*.5)*(body===0?.94:1);
      const brace=braced?recoil:Math.sin(ms*.045)*.12;
      ctx.save();ctx.translate(px,py);ctx.rotate(.07+.19*brace);
      ctx.scale(1+.04*brace,1-.07*brace);
      if (reactions.naturalWidth) sprite(reactions,column+(braced?3:0),0,0,size);
      else sprite(poses,3,0,0,size);
      ctx.restore();
      if (beat<2) {
        const x=480-150*jump;
        const y=h*(.214+.402*jump)-h*.15*4*jump*(1-jump);
        drawCat(beat===0?6:7,x,y,Math.min(450,h*.36)+155*jump,.58*jump);
        label(reason==='sneeze'?'阿嚏！':'抓到啦！',690,h*.37,80,'#fff5ae');
      } else {
        const flip=beat%2===1;
        const x=302+78*recoil;
        const y=h*.64-34*recoil;
        shadow(x,h*.885,240,46);
        drawCat(swing<.62?8:6,x,y,Math.min(606,h*.52),-.24+.31*recoil);
        dust(514,h*.8,swing);
        swipe(545+55*recoil,h*.60,swing,flip);
        label(['啪！','喵！','挠！','嗷！'][beat-2],flip?765:410,h*.29-54*recoil,130,'#fff593');
        for (let i=0;i<5;i++) sparkle(622+Math.sin(7*i+beat)*(175+swing*175),h*.55+Math.cos(7*i+beat)*(132+swing*98),32*(1-swing)+8);
      }
    } else {
      const p=clamp((ms-1580)/340);
      const size=Math.min(h*.62,738);
      const foot=h*.885;
      shadow(512,foot,275,42);
      drawCat(3+injury,512,foot-size*.49-125*4*p*(1-p),size,.1*(1-p));
      dust(512,h*.70,p);
      for (let i=0;i<4;i++) sparkle(512+210*Math.sin(i*1.57+ms*.005),foot-size-28+38*Math.cos(i*1.57+ms*.005),26);
      label(['我就尝尝…','申请工伤！','还能再吃！'][injury],512,h*.14,84,'#fff5ac');
    }
    return beat;
  }
  // Play beside the counter without covering the food or pausing the shift.
  function chase(p,h,cats,fish) {
    const jump=clamp(p/.26), flee=clamp((p-.80)/.20);
    const blows=clamp((p-.26)/.54)*3;
    const beat=p<.26?0:p>=.8?4:1+Math.floor(blows);
    const swing=blows%1;
    const hit=Math.sin(Math.PI*swing);
    const x=865+33*hit+310*flee*flee;
    const y=h*(.60-.17*jump)-45*hit-25*Math.abs(Math.sin(flee*9));
    shadow(x,y+143,132,34);
    ctx.save();ctx.translate(x,y);ctx.rotate(.24*hit+.13*flee);
    if (reactions.naturalWidth) sprite(reactions,p<.24?6:p<.8?7:8,0,0,332);
    else sprite(cats,7,0,0,318);
    ctx.restore();
    if (p<.56) {
      const toss=clamp((p-.24)/.32);
      ctx.save();ctx.translate(x+55-172*toss,y+37-192*4*toss*(1-toss));
      ctx.rotate(toss*7);sprite(fish,2,0,0,145*(1-toss*.65));ctx.restore();
    }
    const bx=489+183*jump+49*hit+550*flee*flee;
    const by=h*(.188+.207*jump-.115*4*jump*(1-jump))-26*hit;
    drawCat(p<.05?6:jump<1||flee?7:hit>.25?8:6,bx,by,Math.min(367,h*.32),.43*(1-jump)+.18*hit);
    if (jump===1 && !flee) {
      ctx.save();ctx.translate(806,h*.425);ctx.scale(.53,.53);
      dust(0,148,swing);swipe(0,0,swing,beat===2);ctx.restore();
      label(['啪！','喵？！','嗷！'][beat-1],853,h*.265-27*hit,69,'#fff9ae');
      sparkle(x-47,y-141,17+hit*15);
    }
    return beat;
  }
  return {draw,chase,sounds,length:2630,impact:beats[2]+110};
};
