(function(root){
  'use strict';
  const {levels}=root.cases;
  const last=levels.length-1;
  const messages=['千万不要开门。','那个女孩没有撒谎。','第四台机器里面是我。','别信我写的任何话。'];
  const handover=levels.findIndex(l=>l.title==='给下一班的留言');
  const letters=messages.concat(levels[handover].choices.map(choice=>choice[0]+'。'));
  // The old note changes one observation, never the answer to a rule.
  const echoes=[
    [3,'你还没碰门，玻璃里的你就先把门锁上了。'],
    [3,'女孩呵了一口气。雾里浮出四个字「你信我了」。'],
    [5,'你敲了一下。那边回了两下，是你上一班求救的节奏。'],
    [7,'红字最后一笔，跟你留在交班簿里的那一笔一模一样。'],
    [7,'听筒里，是你上一班的声音。「这次，让她自己说。」'],
    [9,'船舱里有一行小字。「谢谢你。上一班，你也替我保管过。」']
  ];
  function echo(state,original){
    const clue=echoes[state.inbox];
    return clue && clue[0]===original?clue[1]:'';
  }
  function fresh(endings){
    return {path:[],observed:false,found:endings||[],sound:true,music:true,rubbing:0,placed:null,inbox:null,outbox:null};
  }
  function leave(state,n){
    if(view(state).end!==2 || !Number.isInteger(n) || !messages[n])return false;
    state.outbox=n;
    return true;
  }
  function outgoing(state){
    if(state.outbox!==null)return state.outbox;
    if(state.path[handover])return messages.length+state.path[handover].pick;
    return view(state).end===2?2:null;
  }
  function resetStep(state){
    state.observed=false;
    state.rubbing=0;
    state.placed=null;
  }
  function violation(i,pick){
    const l=levels[i];
    return l.kind==='shift' && i!==last && pick!==l.safe;
  }
  function view(state){
    const bag=[];
    let shadows=0,end=null;
    function add(i,seen){
      if(seen && levels[i].item!==undefined)bag.push(levels[i].item);
    }
    state.path.forEach((entry,i)=>{
      add(i,entry.seen);
      if(i===last)end=[0,3,1][entry.pick];
      else if(violation(i,entry.pick) && ++shadows===3)end=2;
    });
    if(end===null)add(state.path.length,state.observed);
    return {bag,shadows,end};
  }
  function choose(state,pick){
    const n=state.path.length,l=levels[n],current=view(state);
    if(!l || current.end!==null || !Number.isInteger(pick) || !l.choices[pick])return false;
    if(pick===2 && (current.bag.length!==3 || state.placed!==0))return false;
    if(l.original===8 && pick===1 && !state.observed)return false;
    state.path.push({pick,seen:state.observed});
    resetStep(state);
    const end=view(state).end;
    if(end!==null && !state.found.includes(end))state.found.push(end);
    return true;
  }
  function restore(data){
    if(!data || !Array.isArray(data.path) || data.path.length>levels.length)return fresh();
    const state=fresh([0,1,2,3].filter(n=>Array.isArray(data.found)&&data.found.includes(n)));
    for(const e of data.path){
      if(!e)return fresh();
      state.observed=e.seen===true;
      if(e.pick===2)state.placed=0;
      if(!choose(state,e.pick))return fresh();
    }
    state.sound=data.sound!==false;
    state.music=data.music!==false;
    if(Number.isInteger(data.inbox) && letters[data.inbox])state.inbox=data.inbox;
    if(data.outbox!==undefined)leave(state,data.outbox);
    const next=levels[state.path.length];
    if(!next || view(state).end!==null)return state;
    state.observed=next.kind==='shift' && data.observed===true;
    if(next.original===8 && !state.observed && [1,2].includes(data.rubbing))state.rubbing=data.rubbing;
    if(next.original===11 && view(state).bag.length===3 && [0,1].includes(data.placed))state.placed=data.placed;
    return state;
  }
  function rewind(state,n){
    if(!Number.isInteger(n)||n<0||n>=state.path.length)return false;
    // Rewinding part of a shift edits it. Only starting over delivers mail.
    if(n===0){
      const next=outgoing(state);
      if(next!==null)state.inbox=next;
    }
    state.outbox=null;
    state.path.length=n;
    resetStep(state);
    return true;
  }
  root.night={fresh,view,choose,restore,rewind,violation,messages,letters,leave,outgoing,echo};
})(typeof window!=='undefined'?window:globalThis);
