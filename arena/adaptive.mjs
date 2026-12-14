export function adaptive(id){
 const box=document.createElement('section')
 box.className='panel stack'
 const key='arena-review:'+id
 let state={n:0,skills:{}}
 try{if(id)state=JSON.parse(localStorage.getItem(key))||state}catch{}
 function draw(){
  const {n,skills}=state
  const order=[0,1,2,3,4].filter(i=>i!==state.last)
  const priority=i=>!skills[i]?0:skills[i].due<=Date.now()?-1:skills[i].turn
  const type=order.sort((a,b)=>priority(a)-priority(b))[0]
  const level=skills[type]?.level||0
  const {chart,choices,right,why}=exercise(n,type,level)
  box.replaceChildren(...chart.childNodes)
  for(const choice of choices){
   const button=document.createElement('button')
   button.textContent=choice
   button.onclick=()=>{
    box.querySelectorAll('button').forEach(el=>el.disabled=true)
    const ok=choice===right
    state.last=type;state.n++
    skills[type]={level:ok?Math.min(3,level+1):0,due:Date.now()+(ok?86400000*2**level:60000),turn:n+(ok?6+level:2)}
    const feedback=document.createElement('p')
    feedback.textContent=(ok?'Correct. ':'Review · '+right+'. ')+why
    try{if(id)localStorage.setItem(key,JSON.stringify(state))}catch{feedback.textContent+=' Progress is temporary.'}
    const next=document.createElement('button')
    next.textContent='Next chart';next.onclick=draw
    box.append(feedback,next)
   }
   box.append(button)
  }
 }
 draw()
 return box
}

export function exercise(n,type,level){
  const box=document.createElement('div')
  let seed=n+173
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  rand()
  const base=80+Math.floor(rand()*120),step=1+Math.floor(rand()*5)
  rand()
  const rising=rand()>.5
  const [points,q,right,b,c,why]=[
   [rising?[0,4,2,6,4,8]:[8,4,6,2,4,0],'Which swing sequence is visible?',rising?'Higher highs and lows':'Lower highs and lows','Flat boundaries',rising?'Lower highs and lows':'Higher highs and lows','Compare successive peaks and troughs. Both move '+(rising?'up.':'down.')],
   [[1,6,2,6,1,8,4],'A close clears '+(base+6*step)+' then returns inside. What happened?','Failed breakout','Breakout held','Confirmed downside trend','The last close is back below the former ceiling. A reversal remains uncertain.'],
   [[1,6,3,8,2],'Higher peak and lower trough. How would you classify it?','Mixed structure','Clean advance','Clean decline','The expanding range breaks the sequence needed for either trend.'],
   [[0,5,2,7,4,8],'A long thesis fails below the latest swing low. Which level matters?',base+4*step,base+2*step,base+7*step,'The final pullback bottom is the most recent trough.'],
   [[0,4,2,6,3,7],'Long at the last close, stop at '+(base+3*step)+'. Risk for '+(level?5:2)+' units before costs?',4*step*(level?5:2),3*step*(level?5:2),7*step*(level?5:2),'Multiply the entry to stop distance by quantity. Actual fills can differ.']
  ][type]
  if(level){
   // Include additional swings without changing the decisive final pivots.
   points.unshift(...(type===0?(rising?[-4,0,-2]:[12,8,10]):[2,5,1]))
  }
  const path=points.map((v,i)=>[8+i*284/(points.length-1),level?96-v*7:110-v*12])
  box.innerHTML='<h2>Independent chart practice</h2><small>Synthetic closes · Exercise '+(n+1)+' · Level '+(level+1)+'</small><svg viewBox="0 0 300 136" role="img" aria-label="Closes '+points.map(v=>base+step*v).join(', ')+'"><polyline stroke="#e5bc64" stroke-width="2" fill="none" points="'+path.join(' ')+'"/>'+path.map(([x,y],i)=>'<text x="'+Math.min(274,x)+'" y="'+(y+15)+'" fill="currentColor" font-size="10">'+(base+points[i]*step)+'</text>').join('')+'</svg><strong></strong>'
  box.querySelector('strong').textContent=level&&type===1?'Classify the final two closes relative to the repeated high.':level&&type===2?'Classify the final two peaks and troughs.':q
  const choices=[right,b,c]
  for(let i=2;i;i--){const j=Math.floor(rand()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
  const prompt=box.querySelector('strong').textContent
  return {chart:box,choices,right,why,prompt}
}
