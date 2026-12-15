import {financialSnapshot} from './journal.mjs?v=command-14-r1'
import {accountTotals} from './portfolio.mjs?v=arena-14-r2'
import {pulse} from './founder.mjs?v=command-14-r1'
import {academyDay} from './learning.mjs?v=academy-14-r3'

const icons={
 wallet:'M3 7V5a2 2 0 0 1 2-2h13v4M3 7h17v14H5a2 2 0 0 1-2-2V7Zm17 5h-6v4h6',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 trend:'M3 18l7-8 4 4 7-9m-7 0h7v7',
 chart:'M4 20v-8m8 8V4m8 16V9',
 bank:'M2 9l10-6 10 6H2Zm4 3v6m6-6v6m6-6v6M3 21h18',
 gear:'M12 8a4 4 0 1 0 .01 0M9 3l1-1h4l1 3 3 1 3 1 1 4-2 2-1 3 1 2-3 3-3-1-3 1-2 1-4-2v-3l-2-3-1-2 1-4 3-1Z'
}
function icon(name){
 return '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="'+icons[name]+'"/></svg>'
}
function el(tag,text,cls){
 const e=document.createElement(tag)
 if(text)e.textContent=text
 if(cls)e.className=cls
 return e
}
function jump(label,href){
 const a=el('a',label,'button')
 a.href=href
 return a
}
function show(root,title,...children){
 const dialog=el('dialog',null,'cc-dialog')
 const close=el('button','Close')
 close.onclick=()=>dialog.close()
 const head=el('div',null,'cc-row')
 head.append(el('h2',title),close)
 dialog.append(head,...children)
 dialog.onclose=()=>dialog.remove()
 root.append(dialog)
 dialog.showModal()
 return dialog
}
const affirmations=[
 'I give a good decision the time it needs.',
 'I protect my capital by respecting my limits.',
 'I manage capital with clarity, patience and discipline. My decisions serve my freedom.',
 'I can let an opportunity pass in peace.',
 'I choose my risk before I enter.',
 'My attention is capital. I spend it with intention.',
 'I learn from each result without chasing the next.'
]
const instruments=[
 ['Gold','XAU/USD','OANDA:XAUUSD','1,28 16,24 30,32 46,15 60,19 76,7 92,13 110,3'],
 ['Silver','XAG/USD','OANDA:XAGUSD','1,32 16,18 30,25 46,9 60,21 76,16 92,4 110,10'],
 ['NVIDIA','NVDA','NASDAQ:NVDA','1,30 16,34 30,18 46,25 60,12 76,18 92,8 110,3'],
 ['Bitcoin','BTC/USD','COINBASE:BTCUSD','1,6 16,17 30,10 46,25 60,19 76,33 92,26 110,32']
]
function marketRows(root,id,profile,tools){
 const list=root.querySelector('.cc-list')
 function inspect(symbol){
   const panel=pulse(id,Object.values(profile.watch).flat())
   panel.querySelector('h2').remove()
   const select=panel.querySelector('select')
   select.value=symbol
   select.onchange()
   show(root,'Market Pulse',panel).addEventListener('close',refresh)
 }
 for(const [name,ticker,symbol,path] of instruments){
   const row=el('button',null,'cc-quote')
   row.innerHTML='<span><strong>'+name+'</strong><small>'+ticker+'</small></span><svg aria-hidden="true" viewBox="0 0 112 38"><polyline fill="none" stroke="'+(name==='Bitcoin'?'#df9290':'#72c4b6')+'" stroke-width="2" points="'+path+'"/></svg><span><b>—</b><small>Quote pending</small></span><i>›</i>'
   row.setAttribute('aria-label',name+' · Quote pending. Open chart, target and notes')
   row.onclick=()=>inspect(symbol)
   row.dataset.instrument=symbol
   list.append(row)
 }
 function refresh(){
   if(!id)return
   for(const row of list.children){
     const value=row.querySelector('b')
     try{
       const saved=JSON.parse(localStorage.getItem(JSON.stringify(['pulse',id,row.dataset.instrument])))
       const target=Number(saved?.[0])
       const hasTarget=target>0&&Number.isFinite(target)
       value.textContent=hasTarget?target.toLocaleString('en-US',{maximumFractionDigits:8}):'—'
       value.nextElementSibling.textContent=hasTarget?'My target':'Quote pending'
       row.setAttribute('aria-label',row.innerText+' · Open chart, target and notes')
     }catch{}
   }
 }
 refresh()
 root.querySelector('.cc-more').onclick=()=>inspect(instruments[0][2])
 root.querySelector('.cc-watch').onclick=()=>show(root,'Market tools',tools)
}
function checklist(root,id,done){
 const day=academyDay(), key=JSON.stringify(['arena-actions',id,day])
 let checked=[]
 try{const data=id&&JSON.parse(localStorage.getItem(key));if(Array.isArray(data))checked=data}catch{}
 const list=root.querySelector('.cc-tasks')
 function count(){
  const n=list.querySelectorAll(':checked').length
  list.querySelector('output').textContent=n+' / 4'
  list.querySelector('progress').value=n
 }
 for(const [i,[label,href]] of [
   ['Review market conditions','#home/pulse'],['Review portfolio and capital','#portfolio'],
   ['Record financial activity','#journal/quick'],['Complete daily learning','#academy']
 ].entries()){
  const row=el('div'),box=el('input'),name=el('label',label),go=jump('→',href)
  box.type='checkbox';box.id='task-'+i;name.htmlFor=box.id
  box.checked=checked.includes(i)||(i===3&&done)
  if(i===3&&done)box.disabled=true
  go.setAttribute('aria-label','Open '+label.toLowerCase())
  if(!i)go.onclick=e=>{e.preventDefault();root.querySelector('.cc-quote').focus()}
  box.onchange=()=>{
   checked=Array.from(list.querySelectorAll('input')).flatMap((item,j)=>item.checked?[j]:[])
   count()
   if(id)try{localStorage.setItem(key,JSON.stringify(checked))}catch{root.querySelector('.cc-save').textContent='Checklist changes are temporary'}
  }
  row.append(box,name,go);list.append(row)
 }
 count()
}
export function command(root,profile,id,training,tools){
 root.className='cc'
 const date=new Date()
 root.innerHTML=`<div class="cc-row cc-title"><h1>GxB · Financial Command Center</h1><a href="#settings" aria-label="Settings">${icon('gear')}</a></div>
 <section class="cc-greeting"><div><h2></h2><time></time><p>Observe. Learn.<br>Allocate. Grow.</p></div>
 <button class="cc-align" aria-label="Show another affirmation"><span>Daily alignment</span><em></em><i>↻</i></button></section>
 <section class="cc-overview"><div class="cc-row"><h2>Financial overview</h2><a href="#journal/new">Plan trade ↗</a></div><div class="cc-grid"></div></section>
 <div class="cc-body">
 <section class="cc-pulse"><div class="cc-row"><h2>Market Pulse</h2><small>Sample charts · No live feed</small></div><div class="cc-list"></div>
 <div class="cc-pair"><button class="cc-more">All instruments ↗</button><button class="cc-watch">Watchlist & tools</button></div></section>
 <div class="cc-side"><div class="cc-pair"><button class="cc-flow">${icon('wallet')}<strong>Capital flow</strong><small>Income · Expenses · Allocation</small><span>Review activity →</span></button>
 <button class="cc-develop">${icon('book')}<strong>Daily development</strong><small>Academy · Practice · Reflection</small><span>Continue training →</span></button></div>
 <section class="cc-tasks"><div class="cc-row"><h2>Today’s financial actions</h2><output></output></div><progress max="4" value="0" aria-label="Daily actions completed"></progress></section><small class="cc-save"></small></div></div>
 <div class="cc-links"><a href="#journal/new">Plan trade · Risk & sizing →</a><a href="#journal/backups">Encrypted backups →</a></div><small class="cc-status"></small>`
 const get=s=>root.querySelector(s)
 get('.cc-greeting h2').textContent=id?'Welcome back, '+profile.name+'.':'Welcome, Guest.'
 get('time').textContent=date.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})
 let n=date.getDay()
 get('em').textContent=affirmations[n]
 get('.cc-align').onclick=()=>{get('em').textContent=affirmations[++n%affirmations.length]}
 const activity=el('div',null,'cc-detail')
 const loading=el('small',id?'Reading your Journal…':'Choose a profile to access your Journal.')
 activity.append(loading)
 const note=()=>el('p','Wallet connection pending. External balances, reserves, income, expenses and obligations are unavailable.')
 function flow(title='Capital flow'){
  const paper=el('div',null,'cc-detail')
  for(const [market,account] of Object.entries(profile.portfolio||{})){
   if(!account)continue
   const totals=accountTotals(account)
   paper.append(el('strong',(market==='gold'?'Gold':'Stocks & ETFs')+' · Paper USD'),el('small','Deposits $'+totals.deposits.toFixed(2)+' · Realized $'+totals.realized.toFixed(2)))
  }
  show(root,title,note(),paper,el('h3','Recent Journal activity'),activity,jump('Portfolio Lab · Paper accounts','#portfolio'),jump('Journal history','#journal/history'),jump('Prepare session','#journal/session'))
 }
 const tiles=[]
 for(const [title,kind,info] of [['Total financial position','bank','Wallet pending'],['Available capital','wallet','Cash & reserves pending'],['Portfolio performance','chart','Live investments'],['Trading performance','trend','Live Journal trades']]){
  const tile=el('button',null,'cc-tile')
  tile.innerHTML='<span>'+title+'</span>'+icon(kind)+'<strong>—</strong><small>'+info+'</small>'
  tile.onclick=()=>flow(title)
  tiles.push(tile);get('.cc-grid').append(tile)
 }
 get('.cc-flow').onclick=()=>flow()
 get('.cc-develop').onclick=()=>show(root,'Daily development',training,jump('Reflect on trades','#journal/review'))
 marketRows(root,id,profile,tools)
 checklist(root,id,profile.state.learning.daily.some(r=>r.day===academyDay()))
 if(!id)return
 financialSnapshot(id).then(data=>{
  if(!root.isConnected)return
  activity.replaceChildren()
  if(!data.activity.length)activity.append(el('small','No trades logged yet.'))
  for(const item of data.activity)activity.append(jump(item.label,item.href))
  for(const [index,stat,label] of [[2,data.portfolio,'Investments'],[3,data.trading,'Trading']]){
    const tile=tiles[index]
    tile.querySelector('strong').textContent=stat.value
    tile.querySelector('small').textContent=stat.open||stat.count?'Live net · '+stat.open+' open · '+stat.count+' with exits':index===2?'No live holdings logged':'No live trades closed'
    tile.onclick=()=>show(root,label+' · Live Journal',el('strong','Realized net · '+stat.value),
     el('p',stat.open+' open · '+stat.count+' with recorded exits. Paper results are separate.'),
     ...stat.entries.map(item=>jump(item.label,item.href)),jump('Review Journal','#journal/history'),jump('Plan trade · Risk & sizing','#journal/new'),jump('Paper accounts','#portfolio'))
  }
  get('.cc-status').textContent='Local browser · Last verified Journal backup · '+(data.verified?new Date(data.verified).toLocaleDateString():'None yet')
 }).catch(()=>{loading.textContent=get('.cc-status').textContent='Journal unavailable. Open Trading Journal to check storage.'})
}
