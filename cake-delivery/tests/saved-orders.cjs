// Open later routes using an existing player's results in an isolated test page.
module.exports=(page,orders)=>page.addInitScript(orders=>{
  const rows=Array.from({length:20},(_,i)=>orders.includes(i+1)?{score:1,time:43}:null);
  window.xhs={launchOptions:{miniToolEnv:{buildVersion:9600000}},miniTool:{
    getStorage:async()=>({data:JSON.stringify(rows)}),
    setStorage:async()=>({errMsg:'setStorage:ok'})
  }};
},orders);
