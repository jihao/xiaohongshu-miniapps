const {test}=require('node:test')
const assert=require('node:assert/strict')
const ranks=require('../app/rank')
const finished=()=>({day:30,finished:true,debt:0,shortfall:0,savings:0,cash:1234567})
const env=buildVersion=>({miniToolEnv:{buildVersion}})
function setup(api={},version=9510000,wait) {
  return ranks.connect({launchOptions:env(version),miniTool:{
    async getRankList(){return {data:[]}},
    async getMyRank(){return {status:'NOT_PARTICIPATING'}},
    async submitScore({score}){return {score}},...api
  }},wait)
}
test('9.51 起开放，未知版本尝试异步获取，旧版和缺少能力时使用个人战绩',async()=>{
  for(const r of [setup({},9509999),setup({},0),ranks.connect(),ranks.connect({miniTool:{},launchOptions:env(9520000)})]){
    await r.ready
    assert.equal(r.available(),false)
    await assert.rejects(r.read('all'))
  }
  const r=setup({getLaunchOptions:async()=>env('9510000')},'invalid')
  await r.ready
  assert.ok(r.available())
})
test('限定随机新局、盈利、做满30天、存款和负债已结清',()=>{
  assert.ok(ranks.eligible(finished(),false))
  assert.ok(!ranks.eligible(finished(),true))
  for(const override of [{day:29},{cash:500},{cash:0},{shortfall:1},{debt:1},{savings:1},{finished:false}]) {
    assert.ok(!ranks.eligible({...finished(),...override},false))
  }
})
test('万元传分，元显示，不截断百万收益，重复点击只提交一次并刷新缓存',async()=>{
  const calls=[],s=finished()
  const r=setup({submitScore:async p=>{calls.push(p);return {score:200}}})
  const before=await r.read('all')
  await r.submit(s,true)
  await Promise.all([r.submit(s,false),r.submit(s,false)])
  assert.deepEqual(calls,[{board:1,score:123.4067}])
  assert.equal(ranks.yuan(calls[0].score),1234067)
  assert.equal(r.status(s),'done')
  assert.notEqual(before,await r.read('all'))
})
test('总月周日四榜缓存隔离，同期只查一次，兼容四种个人排名状态',async()=>{
  const seen=[]
  const statuses=['EXACT','OVER_LIMIT','NO_SCORE','NOT_PARTICIPATING']
  const r=setup({
    async getMyRank({period}){return {status:statuses[ranks.periods.indexOf(period)]}},
    async getRankList(p){seen.push(p);return {data:[{rank:1,nickname:null,score:31.1111}]}}
  })
  for(const [i,k] of ranks.periods.entries()){
    const [a,b]=await Promise.all([r.read(k),r.read(k)])
    assert.equal(a,b)
    assert.equal(a.mine.status,statuses[i])
    assert.equal(a,await r.read(k))
    assert.equal(a.rows[0].nickname,null)
  }
  assert.deepEqual(seen,['all','month','week','day'].map(period=>({period,board:1})))
})
test('无权限或白名单拒绝后关闭公开榜入口',async()=>{
  for(const errCode of [1005,10003]){
    const r=setup({async getRankList(){throw {errCode}}})
    await assert.rejects(r.read('day'))
    assert.ok(!r.available())
  }
})
test('榜单未就绪有限退避，空榜和错误分开，限流不轮询',async()=>{
  const pauses=[]
  let code=2002
  const r=setup({async getRankList(){if(code)throw {errCode:code};return {data:[]}}},9510000,ms=>pauses.push(ms))
  await assert.rejects(r.read('day'))
  code=2009
  await assert.rejects(r.read('day'))
  assert.deepEqual(pauses,[500,1000,2000])
  code=0
  assert.deepEqual((await r.read('day')).rows,[])
})
test('写入状态未知时不能重复上报，允许重新查询名次',async()=>{
  const s=finished()
  let calls=0
  const r=setup({async submitScore(){calls++;throw {errCode:2004}}})
  await assert.rejects(r.submit(s,false))
  assert.equal(r.status(s),'unknown')
  await r.submit(s,false)
  assert.equal(calls,1)
  assert.equal((await r.read('all')).mine.status,'NOT_PARTICIPATING')
})

test('公开榜最多 100 人，榜外名次与本期净利润独立显示',async()=>{
  const data=Array.from({length:105},(_,i)=>({rank:i+1,score:101-i,nickname:'摊主'+(i+1)}))
  const r=setup({
    getRankList:async()=>({data}),
    getMyRank:async()=>({status:'EXACT',rank:128,score:0.5832})
  })
  const {rows,mine}=await r.read('week')
  assert.equal(rows.length,100)
  assert.equal(rows[99].rank,100)
  assert.deepEqual(ranks.standing(mine),{place:'第 128 名',profit:5832})
})

test('本人在前百、百名外和第 500 名边界均按返回名次展示，未返回的成绩不填零',()=>{
  for(const rank of [1,100,101,500]){
    assert.deepEqual(ranks.standing({status:'EXACT',rank,score:50.0001}),{place:'第 '+rank+' 名',profit:500001})
  }
  for(const [status,place] of [['OVER_LIMIT','500+'],['NO_SCORE','本期暂无成绩'],['NOT_PARTICIPATING','尚未参加']]){
    assert.deepEqual(ranks.standing({status,rank:null,score:null}),{place,profit:null})
  }
  assert.equal(ranks.standing({status:'EXACT',rank:1,score:null}).profit,null)
})

test('总榜和空日榜分别显示本人的当期状态',async()=>{
  const r=setup({getMyRank:async({period})=>period==='day'?{status:'NO_SCORE'}:{status:'OVER_LIMIT'}})
  const all=await r.read('all'),day=await r.read('day')
  assert.equal(ranks.standing(all.mine).place,'500+')
  assert.deepEqual(day.rows,[])
  assert.equal(ranks.standing(day.mine).place,'本期暂无成绩')
})
