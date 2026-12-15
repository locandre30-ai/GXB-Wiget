import { accountTotals, depositCash, newPaperPortfolio, portfolioReplay } from './portfolio.mjs?v=arena-14-r2';

const markets = [['gold', 'Gold · XAU/USD'], ['stocks', 'Stocks & ETFs']];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function el(tag, text, cls) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
function link(text, hash) {
  const anchor = el('a', text, 'button');
  anchor.href = hash;
  return anchor;
}

const levels = [
  [500,'First Steps','Watch how much of your cash one unit uses. Try fractional paper units if a full unit is too large.'],
  [1000,'Foundation','Compare the cost of two fills with your planned loss. Fees matter most on small positions.'],
  [5000,'Capital Builder','Set the stop first. Compare the estimated loss with your available cash before choosing units.'],
  [50000,'Advanced Capital','Compare the same setup at two sizes. A bigger account does not make the setup more reliable.'],
  [500000,'Wealth Management','Check how much cash one position reserves and how much remains uncommitted.'],
  [1000000,'Million-Dollar Portfolio','Test the effect of a gap beyond your stop. Actual losses can exceed the plan.']
]
const usd = n => '$'+n.toLocaleString('en-US',{maximumFractionDigits:2})
function funding(account,market,update,refresh){
  const form=el('form',null,'lab-form')
  const grid=el('div',null,'lab-levels')
  const input=el('input')
  input.type='number'; input.min='0.01'; input.max='1000000000'; input.step='0.01'
  input.placeholder='Custom amount ($)'
  input.setAttribute('aria-label',account?'Custom paper deposit':'Custom starting paper capital')
  const summary=el('div',null,'lab-total')
  summary.setAttribute('aria-live','polite')
  const value=el('strong')
  summary.append(el('small',account?'Paper deposit':'Your starting paper capital'),value)
  const tip=el('p',null,'lab-tip')
  const submit=el('button',account?'Add paper funds':'Create paper account','primary')
  const status=el('small')
  status.setAttribute('role','status')
  let selected=500
  function display(){
    for(const button of grid.children)button.setAttribute('aria-pressed',String(+button.dataset.amount===selected))
    const amount=selected??input.valueAsNumber
    const valid=amount>0 && input.validity.valid
    value.textContent=valid?usd(amount):'—'
    submit.disabled=!valid
    tip.textContent=account?'Funding adds cash. It does not count as profit.':valid?
      (levels.filter(([n])=>amount>=n).at(-1)??levels[0])[2]:'Enter a positive USD amount with up to two decimal places.'
  }
  for(const [amount,title] of levels){
    const button=el('button')
    button.type='button';button.dataset.amount=amount
    button.append(el('strong',usd(amount)),el('span',title))
    button.onclick=()=>{input.value='';selected=amount;display()}
    grid.append(button)
  }
  input.oninput=()=>{selected=null;display()}
  form.append(grid,el('label',account?'Or enter a custom deposit':'Or choose your own starting balance'),input,summary,tip,submit,status)
  form.querySelector('label').append(input)
  display()
  form.onsubmit=async event=>{
    event.preventDefault()
    if(submit.disabled)return
    const amount=selected??input.valueAsNumber
    submit.disabled=true
    try{
      const saved=await update(portfolio=>{
        if(!account && !portfolio[market])portfolio[market]=newPaperPortfolio(amount)
        else if(account && portfolio[market])depositCash(portfolio[market],amount,crypto.randomUUID())
        else throw Error('Account changed. Reopen Portfolio Lab.')
      })
      if(saved){await refresh();if(form.parentNode===null)document.querySelector(".lab-card")?.focus()}
      else status.textContent='Could not confirm the save. Check storage before continuing.'
    }catch(error){status.textContent=error.message}
    finally{submit.disabled=false}
  }
  return form
}
function activity(record){
  const deposit=record.type==='deposit'
  const amount=deposit?record.amount:record.net
  const row=el('div',null,'lab-entry')
  row.append(el('span',deposit?'Paper deposit':record.side+' · '+record.reason),
    el('strong',(amount>0?'+':'')+money.format(amount),amount<0?'lab-loss':'lab-gain'),
    el('small',deposit?new Date(record.time).toLocaleDateString():
      record.quantity+(record.quantity===1?' unit · ':' units · ')+money.format(record.entry)+' → '+money.format(record.exit)+' · Fees '+money.format(record.fees)))
  return row
}
export function renderPortfolioLab(workspace,getPortfolio,update,preferred){
  const selected=location.hash.split('/')[1]
  const accounts=getPortfolio()
  const market=markets.some(([id])=>id===selected)?selected:
    markets.find(([id])=>accounts[id]?.run&&!accounts[id].run.complete)?.[0]??(accounts[preferred]?preferred:markets.find(([id])=>accounts[id])?.[0]??preferred)
  const shell=el('div',null,'lab')
  const tabs=el('div',null,'lab-tabs')
  for(const [id,name] of markets){
    const tab=link(name,'#portfolio/'+id)
    if(id===market)tab.setAttribute('aria-current','page')
    tabs.append(tab)
  }
  const card=el('section',null,'panel lab-card')
  card.tabIndex=-1
  const advanced=el('details',null,'lab-advanced')
  advanced.append(el('summary','Advanced replay tools'),el('p','Explore a separate practice week or import historical candles. These sessions do not change your paper account.'),link('Standalone replay · CSV & checkpoints','#studio/replay'))
  shell.append(tabs,card,advanced)
  workspace.append(shell)
  async function paint(){
    const account=getPortfolio()[market]
    if(!account){
      card.replaceChildren(el('h2','Begin your trading journey'),el('p','Choose capital for this market. Each account uses simulated USD.'),funding(null,market,update,paint))
      return
    }
    let paper={}
    if(account.run){
      try{
        const state=(await portfolioReplay(market,account.run)).snapshot()
        paper={...state.paper,reference:state.latest.close}
      }catch(error){card.replaceChildren(el('p','Saved week unavailable. '+error.message));return}
    }
    if(!card.isConnected)return
    const t=accountTotals(account,paper)
    const funded=account.starting+t.deposits
    const gain=t.realized+(paper.marked??0)
    const percent=100*gain/funded
    const performance=percent!==0&&Math.abs(percent)<.005?(percent<0?'Loss <0.01%':'Gain <0.01%'):percent.toFixed(2)+'%'
    const metrics=el('dl',null,'portfolio-metrics')
    for(const [label,value] of [['Available capital',money.format(t.available)],['Total return',performance],['Open positions',paper.position?'1':'0'],['Realized profit / loss',money.format(t.realized)]]){
      const cell=el('div')
      cell.append(el('dt',label),el('dd',value));metrics.append(cell)
    }
    const active=account.run&&!account.run.complete
    const actions=el('div',null,'fund-actions')
    const add=el('button','＋ Add funds')
    const start=link(active?'Resume trading →':'Start trading →','#studio/'+market+'/linked')
    start.classList.add('primary')
    actions.append(add,start)
    const details=el('div')
    details.hidden=true
    add.setAttribute('aria-expanded','false')
    add.onclick=()=>{
      details.hidden=!details.hidden
      add.setAttribute('aria-expanded',String(!details.hidden))
      if(!details.childNodes.length)details.append(active?el('p','Finish the active week before adding funds. Resume trading to manage your position or advance the market.'):funding(account,market,update,paint))
    }
    card.replaceChildren(el('small','MY PRACTICE PORTFOLIO'),el('h2',money.format(t.equity),'lab-equity'),el('small','Simulated account equity · USD'),metrics,actions,details)
    const pos=paper.position
    if(pos)card.append(el('p',pos.side.toUpperCase()+' · '+pos.quantity+' units · Entry '+money.format(pos.entry)+' · Stop '+money.format(pos.stop)+' · Target '+money.format(pos.target)))
    if(paper.pending)card.append(el('p','Pending '+(paper.pending.side??paper.pending.type)+' order'))
    card.append(el('h3','Recent activity'))
    for(const record of account.ledger.slice(-3).reverse())card.append(activity(record))
    const total=el('div',null,'lab-entry')
    total.append(el('span','Total simulated funding'),el('strong','+'+money.format(funded),'lab-gain'),el('small','Starting capital + deposits'))
    card.append(total)
    const history=el('details')
    history.append(el('summary','Account details & full ledger'),el('p','Cash '+money.format(t.cash)+' · Open P/L '+money.format(paper.marked??0)+' · Fees '+money.format(t.fees)),
      el('small','Return is realized and open P/L divided by total funding. Deposits are excluded from earnings.'),
      el('p','Starting capital '+money.format(account.starting)))
    history.ontoggle=()=>{
      if(!history.open||history.dataset.loaded)return
      history.dataset.loaded='yes'
      for(const record of [...account.ledger].reverse())history.append(activity(record))
    }
    card.append(history,link('Trading Journal · Simulations','#journal'))
  }
  paint()
}
