export function search(lessons){
 const dialog=document.createElement('dialog')
 dialog.className='finder'
 dialog.innerHTML='<form method="dialog"><button>Close</button></form><input type="search" placeholder="Find a tool or lesson" aria-label="Search destinations"><div class="stack"></div>'
 document.body.append(dialog)
 const input=dialog.querySelector('input'), list=dialog.lastChild
 function show(){
  list.replaceChildren()
  for(const row of [
   ['Trade planning · Risk calculator & position sizing','#journal/new','trade planning plan a trade calculate risk calculations size stop loss reward how much to buy'],
   ['Trading Journal','#journal','log diary trades'],
   ['Encrypted backups','#journal/backups','backup restore recovery verify export'],
   ['Portfolio Lab','#portfolio','paper account funds deposits practice trading market studio'],
   ['Market Studio · Standalone replay','#studio/replay','chart csv practice simulation'],
   ['Academy','#academy','study education'],['Performance','#performance','statistics results'],
   ['Settings','#settings','profiles preferences'],['ASUE',document.querySelector('.arena-asue').href,'assistant'],
   ['Command Center','#home','market pulse watchlist'],...lessons()]){
   if(!input.value.toLowerCase().trim().split(/\s+/).every(w=>row.join(' ').toLowerCase().includes(w)))continue
   const a=document.createElement('a')
   a.href=row[1];a.textContent=row[0];a.onclick=()=>dialog.close()
   list.append(a)
  }
  if(!list.children.length)list.textContent='No matching destinations'
 }
 input.oninput=show
 dialog.onkeydown=e=>{
  const items=[input,...list.children],i=items.indexOf(e.target)
  if(e.key==='Enter'&&i===0)list.firstElementChild?.click()
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();items[(i+items.length+(e.key==='ArrowDown'?1:-1))%items.length].focus()
  }
 }
 const open=()=>{input.value='';show();dialog.showModal();input.focus()}
 document.querySelector('#findArena').onclick=open
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open()}})
}
export function pulse(id,symbols){
 const panel=document.createElement('section')
 panel.className='panel stack pulse'
 panel.innerHTML='<h2>Market Pulse</h2><select aria-label="Instrument"></select><select aria-label="Chart range"></select><button>Load TradingView chart</button><div></div><small>Blank chart or spinner? Quote unavailable. Open TradingView for the market clock and session. Historical range · treat quotes as delayed unless marked real-time.</small><input type="number" aria-label="Price target" placeholder="Price target"><textarea aria-label="Market notes" placeholder="Market notes"></textarea><button>Save on this browser</button><small></small>'
 const [,ticker,range,load,slot,,target,notes,save,status]=panel.children
 for(const s of new Set(['OANDA:XAUUSD','OANDA:XAGUSD','SP:SPX','NASDAQ:NDX','DJ:DJI','COINBASE:BTCUSD','COINBASE:ETHUSD','NASDAQ:AAPL','NASDAQ:NVDA',...symbols]))ticker.add(new Option(s,s))
 for(const r of ['1D','1M','3M','12M','60M'])range.add(new Option(r,r))
 const key=()=>JSON.stringify(['pulse',id,ticker.value])
 load.onclick=()=>{
  const frame=document.createElement('iframe')
  frame.title='TradingView '+ticker.value
  frame.setAttribute('sandbox','allow-scripts allow-popups')
  const config={symbol:ticker.value,width:'100%',height:240,dateRange:range.value,colorTheme:'dark',locale:'en'}
  frame.srcdoc='<style>body{margin:0;background:#101a2a}a{color:#e5bc64}</style><div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div><a href="https://www.tradingview.com/" target="_blank" rel="noopener">TradingView</a><script src="https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js">'+JSON.stringify(config).replaceAll('<','&lt;')+'</script></div>'
  slot.replaceChildren(frame)
 }
 range.onchange=()=>{if(slot.children.length)load.click()}
 const external=document.createElement('a')
 external.target='_blank'
 external.rel='noopener noreferrer'
 external.className='button'
 slot.after(external)
 ticker.onchange=()=>{
  external.href='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(ticker.value)
  external.textContent='Open '+ticker.value+' on TradingView'
  slot.replaceChildren();target.value=notes.value=status.textContent=''
  try{[target.value,notes.value]=JSON.parse(localStorage.getItem(key()))||['','']}catch{status.textContent='Notes unavailable'}
 }
 save.disabled=!id
 save.onclick=()=>{try{localStorage.setItem(key(),JSON.stringify([target.value,notes.value]));status.textContent='Saved locally · outside Journal backups'}catch{status.textContent='Unable to save'}}
 ticker.onchange()
 return panel
}

