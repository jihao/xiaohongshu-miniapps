(function(){
  'use strict';
  // Reflections face the viewer. Two soft edges separate wet hair from the pane.
  function figure(n){
    return '<svg class="ghost g'+n+'" viewBox="0 0 120 220" aria-hidden="true">'+
      '<path fill="#01070b" d="M4 220L9 134Q9 109 25 102L42 92 35 92 36 73 31 87Q35 63 31 47C25 17 40 3 57 3Q83 0 87 31L91 82 84 71 86 96 75 92Q79 102 97 105Q114 111 115 143L117 220Z"/>'+
      '<path fill="none" stroke="#79a9a8" stroke-width="1.5" opacity=".43" d="M8 158Q10 117 17 111L31 101M32 54C24 18 38 6 55 3M40 23Q32 45 40 76M68 5Q79 9 82 26M85 26Q84 54 90 77M93 103Q113 110 114 127M36 117L32 172"/>'+
      '<path fill="#192c35" opacity=".38" d="M49 41Q60 66 79 42L75 68 62 83 50 71Z"/>'+
      '<path stroke="#02070a" stroke-width="3" fill="none" d="M46 21Q47 55 53 67M52 31L57 62M71 22Q74 47 67 70M81 25Q80 60 76 75"/>'+
      '<path fill="none" stroke="#c2e3db" opacity=".4" d="M42 36v53m6-17v37m22-26v60m10-79v47m19 13v44M27 116v25"/>'+
      '</svg>';
  }
  function reflection(count){
    return Array.from({length:count},(_,n)=>figure(n+1)).join('');
  }
  function redLight(){
    return '<div class="drum" aria-hidden="true"><svg viewBox="0 0 60 60"><path fill="currentColor" d="M20 57L19 46 7 28Q6 23 11 26L18 33 14 14Q14 9 18 12L24 28 23 6Q25 2 28 6L30 27 34 8Q37 4 39 9L36 29 44 16Q48 13 48 18L42 39 35 48 36 57Z"/></svg></div>';
  }
  // Each animated layer is positioned inside the same cropped square as the artwork.
  function rain(){
    let streaks='';
    for(let i=0;i<38;i++){
      const x=(i*71)%199,y=(i*37)%100,d=3+i%8;
      streaks+='<path opacity="'+(.14+i%5*.1)+'" d="M'+x+' '+y+'l-1 '+d+'m1 '+(100-d)+'l-1 '+d+'"/>';
    }
    return '<svg viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden="true" stroke="#b9deec" stroke-width=".65">'+streaks+'</svg>';
  }
  const drops=rain();
  const windows={
    0:[21,12,65,24],1:[21,7,55,81],3:[0,0,63,39],6:[15,4,49,30],7:[0,0,54,37]
  };
  function atmosphere(id,photo,call){
    let content='';
    if(windows[id]){
      const [left,top,width,height]=windows[id];
      content+='<div class="rain" style="left:'+left+'%;top:'+top+'%;width:'+width+'%;height:'+height+'%">'+drops+drops+'</div>';
    }
    if(id===0){
      content+='<div class="tube"></div>';
      [19,40.8,62.6,84.4].forEach((x,i)=>{
        content+='<svg class="spin" viewBox="0 0 100 100" aria-hidden="true" style="left:'+(x-6.35)+'%;animation-delay:-'+(i*2.3)+'s"><path d="M6 58A45 45 0 0 1 42 6Q21 18 6 58M92 35Q98 78 54 94Q82 79 92 35Z"/><path opacity=".6" d="M15 60Q28 80 58 84Q22 92 15 60Z"/></svg>';
      });
    }
    if(photo)content+='<div class="oldPhoto">'+figure(1)+'<i></i></div>';
    if(call && id===3)content+='<i class="handset"></i><i class="callGlow"></i>';
    return content;
  }
  function ring(){
    const scene=document.querySelector('#scene');
    scene.classList.remove('ringing');
    void scene.offsetWidth;
    scene.classList.add('ringing');
    if(window.platform.tap)window.platform.tap();
  }
  window.glass={reflection,redLight,atmosphere,ring};
})();
