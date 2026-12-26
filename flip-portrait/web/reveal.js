// A reel is a short row of portraits. Only its centre and two neighbours
// enter the viewport. Intermediate frames never participate in the draw.
function startFlip(portrait,zones){
  const stage=document.createElement('div')
  stage.id='flip'
  stage.setAttribute('aria-hidden','true')
  const {width,height}=portrait
  const frame=portrait.getBoundingClientRect()
  const edges=[0]
  for(const zone of zones.children){
    const y=zone.getBoundingClientRect().bottom-frame.top
    edges.push(Math.round(height*y/frame.height))
  }
  edges[4]=height
  const pitch=.71
  function capture(row,i,source){
    const panel=document.createElement('canvas')
    const start=Math.round(edges[i]*source.height/height)
    // Crop passing tiles to their projected width so faces stay proportional.
    panel.width=source===portrait?width:Math.round(source.width*pitch)
    panel.height=Math.round(edges[i+1]*source.height/height)-start
    panel.style.left='100%'
    row.appendChild(panel)
    panel.getContext('2d').drawImage(source,Math.round((panel.width-source.width)/2),-start)
    return panel
  }
  const rows=edges.slice(0,4).map((start,i)=>{
    const row=document.createElement('div')
    row.style.top=start/height*100+'%'
    row.style.height=(edges[i+1]-start)/height*100+'%'
    stage.appendChild(row)
    capture(row,i,portrait).style.left='0'
    return row
  })
  portrait.parentNode.insertBefore(stage,zones)

  // Render each passing look once at thumbnail resolution, then split it.
  // All are ordinary looks. The secret portrait can only be a final result.
  function fillReels(look,headroom){
    const sample=document.createElement('canvas')
    const scale=Math.min(1,540/Math.max(width,height))
    sample.width=Math.round(width*scale)
    sample.height=Math.round(height*scale)
    const seed=Studio.serial(look)
    const steps=[4,5,2,13]
    for(let j=0;j<6;j++){
      const parts=look.map((v,k)=>(v+1+(seed+steps[k]*j)%(Studio.names[k].length-1))%Studio.names[k].length)
      Studio.draw(sample,parts,Math.round(headroom*scale),false,false)
      rows.forEach((row,i)=>{if(j<3+i)capture(row,i,sample)})
    }
    sample.width=sample.height=1
  }

  function spin(row,i,guest){
    const last=row.children.length-1
    // Accelerate, cruise, then ease through the last two cards and settle.
    const times=[0,190]
    while(times.length<last-1)times.push(times[times.length-1]+132)
    times.push(times[times.length-1]+190)
    times.push(times[last-1]+(guest?480:320))
    const duration=times[last],delay=22*i
    row.style.setProperty('--shine',(duration+delay)+'ms')
    Array.from(row.children).forEach((panel,j)=>{
      const keys=[]
      for(let tick=0;tick<=last;tick++){
        const d=j-tick,edge=tick===0 || tick===last
        const x=d*100*(edge?1:pitch)
        const size=edge?1:d===0?pitch:pitch+.04
        const angle=Math.sign(d)*(edge?0:24)
        const transform='translateX('+x+'%) perspective('+frame.width*3+'px) rotateY('+angle+'deg) scaleX('+size+')'
        const easing=tick===0?'ease-in':tick===last-1?'cubic-bezier(.23,.62,.35,1)':tick===last-2?'ease-out':'linear'
        keys.push({offset:times[tick]/duration,transform,easing,opacity:d===0?1:.78})
      }
      panel.style.left='0'
      panel.animate(keys,{duration,delay,fill:'both'})
    })
    row.animate([{transform:'scale(1)'},{transform:'scale(1.015)',offset:.4},{transform:'scale(1)'}],
      {duration:110,delay:delay+duration-65,easing:'ease-in-out'})
    return delay+duration+45
  }
  let timer
  return {
    cancel(){
      clearTimeout(timer)
      stage.remove()
    },
    reveal(look,headroom,tier,finish){
      fillReels(look,headroom)
      stage.dataset.tier=tier
      const ends=rows.map((row,i)=>{
        capture(row,i,portrait)
        return spin(row,i,tier==='UR')
      })
      timer=setTimeout(finish,Math.max(...ends))
    }
  }
}
