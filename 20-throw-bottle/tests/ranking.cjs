const test=require('node:test')
const assert=require('node:assert/strict')
const {Ranking}=require('../web/ranking.js')

function client(extra={},buildVersion=9510000) {
  return {
    launchOptions:{miniToolEnv:{buildVersion}},
    miniTool:{
      submitScore:async({score})=>({score}),
      getRankList:async()=>({data:[]}),
      getMyRank:async()=>({status:'NOT_PARTICIPATING'}),
      ...extra
    }
  }
}

test('三个总榜的分数互不覆盖，累计星数按已点亮的星星计算',async()=>{
  const writes=[]
  const api=Ranking.connect(client({submitScore:async p=>{writes.push(p);return {score:p.score}}}))
  assert.equal(Ranking.starCount([7,3,5,1,0]),8)
  for(const [board,n] of [[1,8],[2,0],[2,0],[2,15],[3,4],[1,8],[2,9],[3,1],[3,5]]) await api.record(board,n)
  assert.deepEqual(writes,[{board:1,score:8},{board:2,score:0},{board:2,score:15},{board:3,score:4},{board:3,score:5}])
})

test('各榜独立缓存，成绩更新后刷新该榜，并发提交仅保留更高分',async()=>{
  const reads=[],sent=[]
  const api=Ranking.connect(client({
    getRankList:async p=>{reads.push(p);return {data:[{rank:1,score:14,nickname:null}]}},
    submitScore:async p=>{sent.push(p.score);return {score:p.score}}
  }))
  const [a,b]=await Promise.all([api.read(1),api.read(1)])
  assert.deepEqual(a,b)
  assert.equal(a.rows[0].score,14)
  await api.read(2)
  await Promise.all([api.record(1,2),api.record(1,3),api.record(1,5)])
  assert.deepEqual(sent,[2,5])
  await api.read(2)
  await api.read(1)
  assert.deepEqual(reads,[1,2,1].map(board=>({board,period:'all'})))
})

test('榜单未就绪时有限次等待，提交结果未知时查询本人名次，不重复写入',async()=>{
  const pauses=[]
  let reads=0,sends=0,queries=0
  const api=Ranking.connect(client({
    getRankList:async()=>{if(++reads<3)throw {errCode:2002}; return {data:[]}},
    submitScore:async()=>{sends++;throw {errCode:2004}},
    getMyRank:async()=>{queries++;return {status:'OVER_LIMIT',rank:null,score:null}}
  }),null,ms=>pauses.push(ms))
  await api.record(3,4)
  await api.record(3,4)
  assert.equal(sends,1)
  assert.equal(queries,1)
  const result=await api.read(3)
  assert.equal(result.mine.status,'OVER_LIMIT')
  assert.equal(result.unsynced,true)
  assert.deepEqual(pauses,[500,1000])
})

test('客户端过旧、接口缺失或未授权时关闭入口，临时网络故障与空榜分开处理',async()=>{
  for(const host of [undefined,client({},9509999),client({submitScore:null})]) {
    const api=Ranking.connect(host)
    await api.ready
    assert.ok(!api.enabled())
  }
  for(const errCode of [1005,10003,10002,2009]){
    const api=Ranking.connect(client({getRankList:async()=>{throw {errCode}}}))
    await assert.rejects(api.read(1))
    assert.equal(api.enabled(),![1005,10003].includes(errCode))
  }
})
