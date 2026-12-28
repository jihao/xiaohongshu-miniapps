(function (root) {
  'use strict';
  const shops = [
    {name:'早餐店', dishes:['煎蛋','吐司'], tip:'长按偷吃，老板回头前松手！', rule:'松手后还要等食物咽下去。\n闪光煎蛋下一口值 5 分。', value:3},
    {name:'炸鸡店', dishes:['薯条','鸡腿'], tip:'每吃一口鸡腿，点一次藏骨头', rule:'每口鸡腿会留下一根骨头。\n点骨头，一次藏一根。\n查岗和下班时都要清干净。', value:5},
    {name:'蛋糕店', dishes:['马卡龙','蛋糕'], tip:'吃完蛋糕，左右滑动擦掉奶油', rule:'吃蛋糕会在嘴边沾上奶油。\n在猫脸或纸巾上左右滑动擦掉。\n吃得越多，要擦的奶油越多。', value:5},
    {name:'烧烤店', dishes:['玉米','烤串'], tip:'三口就辣！长按冰水防喷嚏', rule:'吃三口烤串就想打喷嚏。\n倒计时结束前长按冰水降温。\n可以提前喝，老板看着也能喝。', value:5},
    {name:'寿司店',dishes:['饭团','寿司'],tip:'点灰猫喂鱼，让它替你挡一次！',rule:'吃寿司会引来灰猫，点它喂鱼。\n倒计时结束或查岗前要喂好。\n老板会抓灰猫一次，放心吃！',value:5},
    {name:'冰淇淋店',dishes:['冰棒','甜筒'],tip:'左右换着吃加分，连吃三口会冻住',rule:'每换一种口味，额外加 4 分。\n连吃三口同款会冻住 1.6 秒。\n连点冰块可提前解冻。',value:4},
    {name:'披萨店',dishes:['番茄','披萨'],tip:'上下划断芝士，攒两口再切有奖',rule:'吃披萨会拉丝，上下划一刀。\n攒够两口再切，额外加 3 分。\n查岗和下班前记得切断！',value:5},
    {name:'火锅店',dishes:['鱼丸','肥牛'],tip:'指针进黄区点捞肉，下口肥牛 +10',rule:'点捞肉，把刚熟的肉捞起来。\n命中黄区，下一口肥牛值 10 分！\n捞早了就等下一轮，查岗也能捞。',value:3},
    {name:'奶茶店',dishes:['柠檬茶','珍奶'],tip:'老板盯着时上下摇，珍奶双倍分',rule:'老板正脸看你时，上下滑动摇杯。\n摇满后，接下来三口珍奶翻倍。\n摇不完可以留到下次查岗。',value:4},
    {name:'御膳房',dishes:['包子','龙虾'],tip:'每次查岗换玩法！先划断龙虾拉丝',rule:'查岗后换一道考验，看餐台提示。\n切丝、喂猫、捞虾、换口味、摇杯。\n喂鱼后，老板会先抓灰猫！',value:5}
  ];
  // Only bank a paw when the shift ends safely.
  const goals=[
    ['吃闪光蛋',1],['藏骨头',6],['擦净奶油',3],['忍住喷嚏',2],['请灰猫放哨',2],
    ['换口味',6],['两口再切',3],['捞准火候',3],['喝双倍珍奶',3],['玩转招式',3]
  ];
  function challenge(s) {
    const [name,target]=goals[s.shop];
    return {text:name+' '+s.progress+'/'+target,done:s.progress>=target};
  }
  function advanceGoal(s) {
    if (challenge(s).done) return;
    if (s.shop===9) {
      if (s.tricks.includes(s.trick)) return;
      s.tricks.push(s.trick);
    }
    s.progress++;
    if (challenge(s).done) s.events.push({type:'paw'});
  }
  const injuries = [
    {name:'创可贴套餐',joke:'老板说，贴满五张送一张。'},
    {name:'单爪带薪休假',joke:'右爪请了假，左爪照常上班。'},
    {name:'双拐外卖员',joke:'拄着两根拐，跑得比结账还快。'}
  ];
  function report(s) {
    const injury=injuries[s.injury];
    const bill=s.bites[0]*3+s.bites[1]*12;
    const pay=(s.result==='off'?60:0)-bill;
    const rank=['试吃实习生','圆滚滚店员','围裙终结者','行走的餐厅亏损'][s.size];
    const reason={seen:'偷吃时被老板看见了',mouth:'还没咽完就被抓了',bone:'桌上的骨头出卖了你',cream:'嘴边的奶油忘擦了',sneeze:'一个喷嚏惊动了老板',snitch:'灰猫扭头就去告密了',cheese:'芝士一路牵到了嘴边'}[s.result];
    return {
      title:injury?injury.name:rank,
      reason:reason || '平安下班',
      joke:injury?injury.joke:[
        '老板感动得给你发了全勤奖。','围裙紧了一格，工资薄了一层。',
        '崩飞的纽扣，明天还得上班找。','店里没少一桌客，只少了半间厨房。'
      ][s.size],
      weight:(4.2+s.bites[0]*.19+s.bites[1]*.44).toFixed(1),
      wage:pay<0?'倒欠老板 '+(-pay)+' 元':'到手 '+pay+' 元',
      eaten:s.bites[0]+s.bites[1]
    };
  }
  const data={shops,injuries,report,challenge,advanceGoal};
  if (typeof module==='object') module.exports=data;
  else root.Menu=data;
})(globalThis);
