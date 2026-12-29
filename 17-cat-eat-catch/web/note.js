(function(root) {
  'use strict';
  const C=typeof module==='object'?require('./cases'):root.Cases;
  const letters=ids=>ids.map(id=>C.names[id]).join('、');
  const topicLine=['逻辑推理','推理游戏','益智小游戏','小红书小工具','吸猫','有猫在撒谎']
    .map(name=>'#'+name+'[话题]#').join(' ');
  // Position references in speech describe the public targets of the claim.
  // Keep factual statements (e.g. C moved two places) distinct from accusations.
  function quote({text,group,count}) {
    if(!group.length || !/案发后[上下]排|中间的|最[左右]边的|紧挨/.test(text)) return text;
    const who=letters(group);
    if(group.length===1) return who+(count?'偷吃了。':'没偷吃。');
    return who+(count?'中恰有一只偷吃。':'都没偷吃。');
  }
  function evidence(scene,info) {
    return C.observations(scene).map(({label,ids})=>{
      const who=letters(ids);
      if(label==='原座次') return '原座次（从左到右）：'+who+'。现在按字母顺序就座。';
      if(label==='换位') return '换过位置的是 '+who+'。';
      // Case 5's witness refers to the cat that never had a tomato.
      if(info.kind==='x' && info.n===3) return '原来只有 '+who+' 帽里有番茄，现在都没了。';
      const action=label.replace(/^原藏/,'原来帽里有').replace(/^原有/,'原来嘴边有').replace(/^现有/,'现在嘴边有');
      return action+'的是 '+who+'。';
    });
  }
  // Only public facts enter this model. No verdict, selection or interview order.
  function compose(scene) {
    const info=C.cases[scene.index],num=scene.index+1,cols=C.width(info.n);
    const seats=scene.after.seats,rows=[seats.slice(0,cols),seats.slice(cols)].filter(row=>row.length);
    const lines=scene.claims.map(c=>C.names[c.speaker]+'：'+quote(c));
    const title='第'+num+'关｜'+info.dish+'被谁偷吃了？';
    const rule=info.pair?'两只猫一起偷吃，都说假话，其余猫说真话。':'只有一只猫偷吃，它说假话，其余猫说真话。';
    const ask=info.pair?'你觉得是哪两只？':'你觉得是谁？';
    const food=['🍗','🍰','🍢','🍣','🍦','🍕'][info.shop];
    const content=['这桩案子，有猫腻！','',
      food+' 第'+num+'关｜'+info.dish+'失踪了','',rule,'',
      '🔍 现场线索',info.clue+'。',...evidence(scene,info),'',
      '🐾 猫咪口供',...lines,'',
      ask+'评论区留下字母和推理过程！','',topicLine].join('\n');
    return {title,content,num,info,rule,lines,rows};
  }
  function loadImage(src) {
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);img.onerror=reject;img.src=src;
    });
  }
  // Read the active board before opening the dialog. The old photo can move
  // buttons, so pair each slot with its after-photo occupant by identity.
  function capture(game,scene) {
    const note=compose(scene);
    const byId={};
    game.querySelectorAll('.cat').forEach(cat=>{byId[cat.dataset.id]=cat;});
    const rows=Array.from(game.querySelectorAll('.row:not([hidden])'));
    const grid=note.rows.map((row,k)=>row.map((id,j)=>{
      const slot=rows[k].children[j],cat=byId[C.names[id]];
      return {
        id,x:slot.offsetLeft+slot.offsetWidth/2,width:slot.querySelector('.claim').offsetWidth,
        name:cat.querySelector('.name').textContent,speech:cat.querySelector('.claim').textContent,
        offset:parseFloat(cat.style.getPropertyValue('--offset'))/100,
        mouth:parseFloat(cat.style.getPropertyValue('--mouth'))/100,
        face:scene.after.face[id],hat:scene.after.hat[id]
      };
    }));
    return {note,grid,title:game.querySelector('h1').textContent,
      slogan:game.querySelector('.brand p').textContent,
      evidence:Array.from(game.querySelectorAll('#evidence span'),el=>el.textContent),
      width:game.offsetWidth};
  }

  // Render the live puzzle at print resolution without selections, verdict or controls.
  async function draw(canvas,board,images) {
    const {note,grid,title,slogan,evidence,width}=board;
    const {num,info}=note;
    const [chefs,shop,food]=await Promise.all([loadImage(images.chefs),
      loadImage(info.shop<3?images.shops:images.harbor),
      loadImage(info.shop<3?images.treats:images.bistro)]);
    const single=grid.length===1;
    const size=single?182:133,top=single?276:219;
    const rowHeight=size+86;
    const foot=top+rowHeight*grid.length;
    const height=foot+(single?48:70);
    canvas.width=1080;canvas.height=Math.round(1080*height/width);
    const c=canvas.getContext('2d');
    c.scale(canvas.width/width,canvas.height/height);
    c.textBaseline='middle';c.lineJoin='round';
    const ink='#6e2a0a',paper='#fff6da';
    function font(px){c.font='800 '+px+'px "PingFang SC","Microsoft YaHei",sans-serif';}
    function text(str,x,y,px,color=ink,max=width-24,align='center',outline=0){
      font(px);c.textAlign=align;
      if(outline){c.lineWidth=outline;c.strokeStyle='#812b0d';c.strokeText(str,x,y,max);}
      c.fillStyle=color;c.fillText(str,x,y,max);
    }
    function gradient(y,h,a,b){
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,a);g.addColorStop(1,b);return g;
    }
    function box(x,y,w,h,r,fill,border){
      c.beginPath();c.moveTo(x+r,y);
      c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
      c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
      c.fillStyle=fill;c.fill();
      if(border){c.lineWidth=1.8;c.strokeStyle=border;c.stroke();}
    }
    function circle(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
    }
    function dish(col,x,y,w){
      const sw=food.width/3,sh=food.height/3;
      c.drawImage(food,col*sw,(info.shop%3)*sh,sw,sh,x-w/2,y-w/2,w,w);
    }
    function speech(cat,y){
      const {x,name,width:w,speech:line}=cat;
      box(x-w/2,y,w,60,12,paper,'#92390e');
      box(x-23,y-17,46,22,9,gradient(y-17,22,'#fffceb','#ffdf93'),'#903907');
      for(const dx of [-16,16]) circle(x+dx,y-6,1.8,'#db8536');
      text(name,x,y-5,18);
      font(17);
      if(c.measureText(line).width<=w-9){text(line,x,y+33,17,ink,w-9);return;}
      // Balance both lines without orphaning a punctuation mark.
      let mid=1,best=Infinity;
      for(let i=1;i<line.length;i++){
        if('。、，！？'.includes(line[i])) continue;
        const longest=Math.max(c.measureText(line.slice(0,i)).width,c.measureText(line.slice(i)).width);
        if(longest<best){best=longest;mid=i;}
      }
      text(line.slice(0,mid),x,y+22,17,ink,w-8);
      text(line.slice(mid),x,y+44,17,ink,w-8);
    }
    function catImage(cat,y){
      const {id,x}=cat,w=chefs.width/3,h=chefs.height/2;
      c.drawImage(chefs,id%3*w,Math.floor(id/3)*h,w,h,x-size/2+size*cat.offset,y,size,size);
      if(cat.face){
        const mx=x+size*.11,my=y+size*(cat.mouth+.065);
        c.save();c.translate(mx,my);c.scale(size/130,size/130);
        if(info.mark==='米粒'){
          c.rotate(-.48);box(-4,-7,5,9,2.5,'white','#c39a65');box(2,0,5,9,2.5,'white','#c39a65');
        }else{
          const [base,dot]=info.colors;
          for(const [dx,dy] of [[-5,0],[1,-3],[5,1],[-1,3]]) circle(dx,dy,5,base);
          for(const [dx,dy] of [[-5,1],[1,-3],[4,3]]) circle(dx,dy,1.65,dot);
        }
        c.restore();
      }
      if(cat.hat){
        const hx=x+size*.22,hy=y+size*.12,r=size*.14;
        circle(hx,hy,r+2,'#9b4618');circle(hx,hy,r,paper);
        if(info.hidden==='竹签'){
          c.save();c.translate(hx,hy);c.rotate(.67);
          box(-1,-r+2,2,r*2-4,1,'#ad5518');
          box(-3,-r*.55,6,r*.72,2,'#df5721');c.restore();
        } else dish([1,5].includes(info.shop)?0:2,hx,hy,r*1.8);
      }
    }
    const mid=width/2,sw=shop.width/3;
    c.drawImage(shop,(info.shop%3)*sw,0,sw,shop.height,0,0,width,foot);
    c.fillStyle=gradient(0,foot,'#4b180844','#ffae4610');c.fillRect(0,0,width,foot);
    text(title,mid,29,35,'#fff4ba',330,'center',6);
    text(slogan,mid,58,14,'#fff5cf',300,'center',3);
    box(12,75,width-24,98,18,gradient(75,98,'#fffef3','#ffebb9'),'#983a0f');
    circle(57,124,39,'#eec789');circle(57,122,38,'white');dish(1,57,122,72);
    box(104,86,68,25,7,'#e85329');
    text('第 '+num+' 关',138,99,14,'white');
    text(info.dish+'失踪了',182,99,17,ink,180,'left');
    text(info.clue,104,129,20,ink,262,'left');
    text(evidence.join('  ·  '),104,154,17,'#ac3812',262,'left');
    box(35,181,width-70,28,14,'#672708ee');
    text(note.rule,mid,195,15,paper,width-80);
    if(single){
      box(24,225,width-48,34,15,paper,'#a74a1a');
      text(info.story,mid,242,15,ink,width-62);
    }
    grid.forEach((row,k)=>{
      const y=top+k*rowHeight,shelf=y+size;
      c.fillStyle=gradient(shelf-21,rowHeight-size+21,'#ffca74','#ce5720');
      c.fillRect(0,shelf-21,width,rowHeight-size+21);
      c.fillStyle='#ffe4a3';c.fillRect(0,shelf+2,width,3);
      for(const cat of row) catImage(cat,y);
      for(const cat of row) speech(cat,shelf+19);
    });
    c.fillStyle=gradient(foot,height-foot,'#a44213','#77300d');
    c.fillRect(0,foot,width,height-foot);
    if(!single) text(info.story,mid,foot+17,15,paper);
    text(info.pair?'谁是同伙？评论区留下两个字母和理由':'谁在撒谎？评论区留下字母和理由',mid,height-22,17,'#ffedaa');
    return canvas.toDataURL('image/jpeg',.9);
  }
  async function send(api,note,data) {
    let url=data;
    if(typeof api.writeTempFile==='function'){
      try{
        const file=await api.writeTempFile({data});
        if(file && file.filePath) url=file.filePath;
      } catch(e){ /* The editor also accepts a data URI. */ }
    }
    return api.postNote({title:note.title,content:note.content,pageType:'photo_publish',
      mediaInfo:{image_resources:[{url}]}});
  }
  const api={compose,capture,draw,send};
  if(typeof module==='object') module.exports=api;
  else root.CatNote=api;
})(typeof window==='object'?window:this);
