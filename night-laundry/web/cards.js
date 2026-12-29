(function(){
  'use strict';
  const {levels,endings}=window.cases;
  const prompts=[
    ['交班照里，洗衣机只有三台。','监控里，第四台亮起了红灯。'],
    ['退币槽里多了一枚缺角的旧币。','红灯闪了两下，像在催你续洗。'],
    ['送洗单上只有白床单。','门缝里，却夹着一截黄色袖子。'],
    ['三张同号小票。店里有人敲玻璃。','你会把「休息中」挂给谁看？'],
    ['照片里有只手，戴着你刚领的工牌。','门外的孩子想看照片。给她看哪面？'],
    ['一点后，不能给穿黄雨衣的人开门。','女孩却说「我妈妈还在里面。」'],
    ['女孩隔着玻璃，指指雨衣口袋。','「能把里面的东西还给我吗？」'],
    ['寄存柜上，贴着你的全名。','里面那件制服说「来领我呀。」'],
    ['给小满的明信片，署名是你自己。','隔着玻璃，你想先告诉她哪件事？'],
    ['有人从滚筒里敲了两下。','你往前走一步，里面也近了一步。'],
    ['灯关了。滚筒里的敲击声停了。','手刚碰到开关，脚底又响了一声。'],
    ['店长三年前就去世了。','来电显示「店长」。听筒里却是你的声音。'],
    ['第五条被擦掉了，旁边多了行红字。','落款竟然是你的签名。'],
    ['录音机里，是你自己的声音。','「听得见的话，回我一声。」'],
    ['下一班的人，也会接到那通电话。','你只能在纸条上留下一句话。'],
    ['门外的女孩把纸船送进投递口。','「妈妈回来前，帮我保管好吗？」'],
    ['电话里的女人说出了取件暗号。','她让你再等五分钟。'],
    ['妈妈第三次经过同一盏路灯。','女孩求你把招牌再调亮些。'],
    ['一张空白的取件联。','这一次，你会把谁的名字写上去？'],
    ['六点过了。两声门铃。','雨里一大一小两个人，手牵着手。']
  ];
  // One illustration, reading and question per title. The evidence comes
  // from the current path, not the player's total history of unlocked endings.
  const profiles={
    '洗衣店的新员工':[2,'你想弄清真相，直到自己成了怪谈。','下一班来了，你会怎么提醒他？'],
    '永远的夜班员工':[3,'你宁愿再等一夜，也不肯冒险开门。','再听到两声门铃，你会开门吗？'],
    '天选夜班人':[5,'你守住了规矩，也没让她一个人回家。','换你值班，还会等她到天亮吗？'],
    '清醒的幸存者':[4,'你一条都没犯。天亮时，你准时交了班。','为了一个陌生人，你会再留五分钟吗？'],
    '善良的笨蛋':[1,'一听见小满求助，你就把自己排在了后面。','明知有危险，你还会帮她吗？'],
    '命硬的打工人':[6,'两只幽灵跟到门口，你愣是把这班上完了。','只剩一次机会，你还敢继续吗？'],
    '纸船护送员':[11,'你走错过一步，却记得把月亮还给小满。','如果纸船交给你，你会替她保管吗？'],
    '擦肩而过的人':[7,'一次破例，你就记住了玻璃那边的规矩。','再选一次，你会相信自己的直觉吗？']
  };
  function verdict(state){
    const {end,shadows}=window.night.view(state);
    if(end===null)return null;
    const mistakes=[];
    state.path.forEach((e,i)=>{if(window.night.violation(i,e.pick))mistakes.push(i);});
    const helped=mistakes.filter(i=>[5,6,15,17].includes(i));
    let title,at=mistakes[mistakes.length-1];
    if(end===2)title='洗衣店的新员工';
    else if(end===3){title='永远的夜班员工';at=19;}
    else if(!shadows){title=end===1?'天选夜班人':'清醒的幸存者';at=end===1?18:11;}
    else if(helped.length>1){title='善良的笨蛋';at=helped[0];}
    else if(shadows===2)title='命硬的打工人';
    else title=end===1?'纸船护送员':'擦肩而过的人';
    const [,reading,question]=profiles[title];
    const moment=levels[at];
    const evidence=moment.time+'　'+(at===18?'取件人写了':'你选了')+'「'+moment.choices[state.path[at].pick][0]+'」';
    return [title,reading,evidence,question];
  }
  const serif='"Songti SC",STSong,"Noto Serif CJK SC",serif',sans='"PingFang SC",sans-serif';
  const cream='#fff0ce',gold='#ffd07d',ink='#0a2327',rust='#963d29';
  const pad=i=>('0'+i).slice(-2);
  function text(c,str,x,y,size,color,align='left',font=serif,weight=700,width=950){
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.font=weight+' '+size+'px '+font;
    c.fillText(str,x,y,width);
  }
  function line(c,x,y,w,color,dash=[]){
    c.strokeStyle=color;c.lineWidth=2;c.setLineDash(dash);
    c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.stroke();c.setLineDash([]);
  }
  async function scene(c,id,height,anchor=.5){
    const name=['night','dawn','keepsakes'][Math.floor(id/4)];
    const img=new Image();
    await new Promise((resolve,reject)=>{
      img.onload=resolve;img.onerror=reject;
      img.src=window.platform.artSource?window.platform.artSource(name):'./'+name+'.jpg';
    });
    const w=img.naturalWidth/2,h=img.naturalHeight/2;
    const scale=Math.max(1080/(w-6),height/(h-6)),sw=1080/scale,sh=height/scale;
    const sx=id%2*w+(w-sw)/2,sy=Math.floor(id%4/2)*h+(h-sh)*anchor;
    c.drawImage(img,sx,sy,sw,sh,0,0,1080,height);
  }
  function fade(c,y,bottom,stops){
    const g=c.createLinearGradient(0,y,0,bottom);
    stops.forEach(([t,color])=>g.addColorStop(t,color));
    c.fillStyle=g;c.fillRect(0,y,1080,bottom-y);
  }
  function brand(c,time){
    text(c,'规则怪谈洗衣店',65,78,55,cream,'left','Brush,'+serif,400);
    c.fillStyle='#ed5942';c.beginPath();c.arc(815,77,10,0,Math.PI*2);c.fill();
    text(c,time,1012,78,48,cream,'right','monospace');
    line(c,66,135,948,'#ffdf9b80');
  }
  function ticket(c){
    const g=c.createLinearGradient(50,800,1025,1295);
    g.addColorStop(0,'#e8ca93');g.addColorStop(.45,'#fff0cd');g.addColorStop(1,'#e8cca0');
    c.fillStyle=g;c.fillRect(52,810,976,488);
    c.fillStyle='#05171c';
    for(const x of [52,1028]){
      c.beginPath();c.arc(x,934,17,0,Math.PI*2);c.fill();
    }
    line(c,88,934,904,'#916d48',[12,9]);
  }
  function stamp(c,label){
    c.save();c.translate(885,873);c.rotate(-.08);
    c.strokeStyle=rust;c.lineWidth=5;c.strokeRect(-100,-36,200,72);
    c.lineWidth=2;c.strokeRect(-92,-28,184,56);
    text(c,label,0,1,38,rust,'center',serif,900);c.restore();
  }
  function report(c,state,stats){
    const {end,shadows,bag}=window.night.view(state);
    const [title,comment,evidence,ask]=verdict(state);
    text(c,'夜 班 人 格 鉴 定 报 告',68,586,36,gold,'left',sans);
    text(c,title,62,696,103,cream,'left',serif,900,960);
    ticket(c);
    text(c,'结局 '+pad(end+1)+'   /   '+endings[end][0],101,875,48,ink);
    stamp(c,['已交班','已同行','已失踪','未交班'][end]);
    const results=[['值班用时',window.ledger.clock(stats.seconds)],['幽灵',shadows+' / 3'],['调查',stats.seen+' / 16'],['信物',bag.length+' / 3']];
    results.forEach(([key,value],i)=>{
      const x=186+i*236;
      text(c,key,x,1004,34,'#6d5436','center',sans,500);
      text(c,value,x,1078,54,ink,'center',serif,900,212);
    });
    line(c,100,1141,880,'#a98b66');
    text(c,evidence,540,1187,36,'#705135','center',sans,500,880);
    text(c,comment,540,1250,43,rust,'center',serif,700,888);
    text(c,ask,540,1370,46,gold,'center');
  }
  function question(c,i){
    const file=levels[i];
    text(c,'第 '+pad(i+1)+' 幕   /   '+file.place,70,596,38,gold,'left',sans);
    text(c,file.title,65,698,99,cream,'left',serif,900);
    ticket(c);
    text(c,'换你值班，你会怎么选？',103,875,47,ink);
    stamp(c,file.kind==='story'?'留 言':'待 作 答');
    prompts[i].forEach((s,n)=>text(c,s,103,1006+n*63,46,ink,'left',serif,600,875));
    file.choices.slice(0,2).forEach(([label],n)=>{
      const x=98+n*453;
      c.fillStyle=ink;c.fillRect(x,1150,430,102);
      text(c,n?'B':'A',x+42,1203,46,gold,'center','monospace');
      text(c,label,x+248,1203,43,cream,'center',serif,700,337);
    });
    text(c,'A  还是  B ？    留下你的选择',540,1370,41,gold,'center');
  }
  async function draw(canvas,i,state,stats){
    const isReport=!!state;
    const id=isReport?profiles[verdict(state)[0]][0]:levels[i].art;
    const c=canvas.getContext('2d');
    c.fillStyle='#05171c';c.fillRect(0,0,1080,1440);
    await scene(c,id,798,id===0 ? .65 : .42);
    fade(c,0,798,[[0,'#031416f5'],[.27,'#03141600'],[.51,'#05171c00'],[.83,'#05171cec'],[1,'#05171c']]);
    brand(c,levels[i].time);
    if(isReport)report(c,state,stats);
    else question(c,i);
  }
  window.laundryCards={draw,verdict,scene,fade,text,line,brand,prompts};
})();
