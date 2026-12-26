const G=require('../app/game')
const {play}=require('./routes')
const count=Number(process.argv[2]||10000), first=Number(process.argv[3]||10001)
const rows=[
  {strategy:'simple'}, {strategy:'simple',guide:true},
  {}, {guide:true}, {guide:true,path:['friend','study']},
  {guide:true,path:['shop','self']}, {guide:true,rare:true}, {strategy:'flex'}
].map(row=>({strategy:'follow',orders:0,gain:0,cash:[],discounted:0,broke:Array(31).fill(0),...row}))
const events={sale:0,order:0,bubble:0,crash:0}
for(let seed=first;seed<first+count;seed++) {
  const s=G.start(seed)
  for(const day of s.month) if(day && day.rare) {
    events[day.rare.kind]++
    if(day.rare.failed) events.crash++
  }
  for(const r of rows) r.cash.push(play(seed,r.strategy,false,s,r))
}
console.log({events,orders:rows[1].orders,meanGain:rows[1].gain/rows[1].orders})
console.table(rows.map(r=>{
  const a=r.cash.sort((x,y)=>x-y), hit=n=>a.filter(v=>v>=n).length
  return {strategy:r.strategy,guide:!!r.guide,path:r.path?r.path.join('/'):r.rare?'rare':'-',
    failed:r.broke.reduce((x,y)=>x+y),profit:hit(G.initial+1),stall:hit(G.stall),goal:hit(G.goal),
    median:a[Math.ceil(count/2)-1],net500k:hit(G.jackpot+G.initial),max:a[a.length-1]}
}))
