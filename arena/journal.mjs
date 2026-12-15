import {ledger,format,quantity,bucket,journalStore} from './journal-ledger.mjs?v=arena-14-r2'
import {lessonTitles,lessonRoute} from './practice-learning.mjs?v=academy-14-r3'
const activities=['Day trade','Swing trade','Long-term investment','Simulation / practice']
const environments=['Paper','Live','Evaluation','Funded']
import {assets,specification} from './journal-instruments.mjs?v=arena-14-r2'
import {effective} from './journal-events.mjs?v=arena-14-r2'
import {corrections} from './journal-corrections.mjs?v=arena-14-r2'
import {recovery} from './journal-recovery.mjs?v=arena-14-r2'
const tags='Early entry|Early exit|Overtrading|Revenge trading|FOMO|Hesitation|Correct read|Good hold|Disciplined loss|Rule violation'.split('|')
import {accountTotals} from './portfolio.mjs?v=arena-14-r2'
const stages=['Draft','Planned','Cancelled','Invalidated']
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const link=(label,path,style='button')=>`<a class="${style}" href="#${path}">${esc(label)}</a>`
const go=(label,path='',style)=>link(label,'journal'+(path?'/'+path:''),style)
const review=id=>'review/'+id
const options=(items,value)=>items.map(item=>{
  const [key,label]=Array.isArray(item)?item:[item,item]
  return `<option value="${esc(key)}" ${value===key?'selected':''}>${esc(label)}</option>`
}).join('')
const now=()=>new Date().toISOString()
const local=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)
const money=n=>n==null?'—':'$'+format(n)
const metric=(label,v)=>`<div><small>${label}</small><strong>${esc(v)}</strong></div>`
const status=t=>t.sessionRecord?'Session':ledger(t).status
const title=t=>t.sessionRecord?t.date+' · '+t.market:t.symbol
const active=t=>['Open','Partially Closed'].includes(status(t))
function warning(t){
  if(!active(t)) return ''
  const p=t.original
  return !p || !(p.activity==='Long-term investment'?p.invalid||Number(p.stop)>0:ledger(p).supported?ledger(p).risk:Number(p.stop)>0 && Number(p.budget)>0) ? '<em>Missing original risk plan</em>':''
}
function totals(trades){
  return ['Live','Paper','Simulation','Evaluation','Funded'].map(group=>{
    const results=trades.filter(t=>bucket(t)===group).map(ledger).filter(l=>l.exited)
    if(!results.length && group!=='Live') return ''
    const total=results.some(l=>l.net==null)?'Incomplete':results.length?money(results.reduce((sum,l)=>sum+l.net,0n)):'—'
    return metric(group+' · realized net',total)
  }).join('')
}
function rows(records,empty='No matching records.'){
  return records.map(t=>`<a class="jr" href="#journal/${review(t.id)}"><span><b>${esc(title(t))}</b>
    <small>${t.sessionRecord?'Session':esc([t.environment,t.activity,t.side].join(' · '))} · ${esc(effective(t)[0]?.time.slice(0,10)??t.date)}</small>${warning(t)}</span>
    <span>${status(t)}<b>${t.sessionRecord?'›':money(ledger(t).net)}</b></span></a>`).join('')||`<p>${empty}</p>`
}
const actions=`<div class="ja">${go('Quick Log','quick','button primary')}${go('New Trade','new')}${go('Start Session','session')}</div>`
export async function journal(root,profile,tracks,mode,profileName,portfolio={}){
  root.className='journal'
  if(!profile){
    root.innerHTML=link('Choose a local profile to journal','entrance')
    return
  }
  try{
    if(mode==='journal'&&location.hash==='#journal/node'){
      root.textContent='Node 001 is unavailable pending commissioning. ' ; root.insertAdjacentHTML('beforeend',go('Back to Journal'))
      return
    }
    const store=await journalStore(profile,location.hash==='#journal/backups')
    const {records,save}=store
    if(!root.isConnected) return
    const trades=records.filter(t=>!t.sessionRecord)
    const sessions=records.filter(t=>t.sessionRecord)
    const open=trades.filter(active), pending=trades.filter(t=>status(t)==='Closed')
    const due=open.filter(t=>{const date=t.reviewDate||t.original?.next;return date && date<=local().slice(0,10)})
    const complete=tracks.filter(([,count])=>count===7)
    const [market]=complete[0]??tracks.find(([,count])=>count)??tracks[0]
    if(mode==='academy'&&!complete.length) return
    if(mode!=='journal'){
      const graduate=mode==='academy'
      root.innerHTML=`<section class="panel"><h2>${graduate?'Graduate Development':'Financial overview'}</h2>
        ${!graduate?`<div class="ja">${go('Plan trade · risk & position sizing','new')}${go('Encrypted backups','backups')}</div>
        <small>Browser storage · Last verified Journal backup · ${store.lastBackup?new Date(store.lastBackup.at).toLocaleString():'None yet'}</small>
        <h3>Trading performance</h3><div class="jm">${totals(trades)}</div>
        ${Object.entries(portfolio).filter(([,a])=>a).map(([m,a])=>{
          const totals=accountTotals(a)
          return `<p>${link('Paper · '+m,'portfolio','')} · Realized USD ${totals.realized.toFixed(2)} · Deposits USD ${totals.deposits.toFixed(2)}</p>`
        }).join('')}
        <h3>Investment portfolio</h3>${open.filter(t=>t.activity===activities[2]).map(t=>go(t.symbol+' · '+bucket(t),'edit/'+t.id)).join(' ')||'No open investments logged'}
        <details><summary>Available capital · Wallet connection pending</summary>
        <p>Income and expenses · Pending</p><p>Financial obligations · Pending</p><p>Capital allocation · Pending</p></details>
        <h3>Recent financial activity</h3><div class="ja">${[...trades].sort((a,b)=>String(b.created).localeCompare(a.created)).slice(0,3).map(t=>go(t.symbol+' · '+bucket(t)+' · '+status(t),'edit/'+t.id)).join('')||'No trades logged'}</div>`:''}
        ${graduate?`<p>${tracks.map(([m,n])=>({gold:'Gold',bitcoin:'Crypto',stocks:'Stocks & ETFs'})[m]+' '+n+'/7').join(' &nbsp; / &nbsp; ')} · ${trades.filter(t=>t.reviewed).length} trades reviewed</p>
        <details><summary>Review lessons and next steps</summary><p>Mark a trend and its first pullback in Market Studio. Identify invalidation, then log a simulation or explain why you passed in a session reflection.</p>
        ${complete.map(([m])=>`<details><summary>${m} · Completed lessons</summary><div class="ja">${lessonTitles.map((name,i)=>link(name,lessonRoute(m,i))).join('')}</div></details>`).join('')}
        ${trades.filter(t=>t.lesson).slice(0,3).map(t=>`<p>${go(t.symbol,review(t.id),'')} · ${esc(t.lesson)}</p>`).join('')}`:''}
        <div class="ja">${pending.length?go('Reflect on '+pending[0].symbol,review(pending[0].id)):''}
        ${open.length?go('Review '+(due[0]??open[0]).symbol,review((due[0]??open[0]).id)):''}
        ${go('Prepare session','session')}${link('Market Studio','studio')}
        ${graduate?go('Start simulation','sim')+go('Create journal entry','quick'):tracks.some(([,count])=>count)?link('Review lesson',lessonRoute(market,0)):link('Explore Academy','academy')}
        </div><small>Observation counts. No trade needed.</small>${graduate?'</details>':''}</section>`
      return
    }
    const [,page,id]=location.hash.split('/')
    const record=records.find(t=>t.id===id)
    root.innerHTML=`<div class="ja tabs">${go('Plan trade · risk & sizing','new')}${go('Overview')}${go('History','history')}${go('Review','review')}${go('Backups','backups')}<button id="export">Export JSON ↓</button></div>
      <small>Browser storage · This device only. Node 001 unavailable pending commissioning. JSON export is unencrypted.</small><small id="lastBackup"></small><div id="jbody"></div>`
    root.querySelector('.tabs a[href="#journal'+(['history','review','backups'].includes(page)?'/'+page:'')+'"]')?.setAttribute('aria-current','page')
    root.querySelector('#export').onclick=()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,exported:now(),records},null,2)],{type:'application/json'}))
      a.download='GXB-journal-'+now().slice(0,10)+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }
    const body=root.querySelector('#jbody')
    if(page==='backups')body.innerHTML='<div id="recovery"></div>'
    recovery(root,store,profileName)
    if(page==='backups')return
    if(['quick','new','session','sim','edit'].includes(page)||record){
      if(page==='edit'&&!record) throw Error('Record unavailable.')
      return editor(body,record,page,sessions,trades,save,()=>journal(root,profile,tracks,mode,profileName,portfolio))
    }
    const overview=!page
    const simulations=Object.entries(portfolio).flatMap(([market,account])=>
      (account?.ledger||[]).filter(t=>t.type==='trade').map(t=>({...t,market})))
    const studio=`<section class="panel"><h3>Simulation · Market Studio (${simulations.length})</h3>
      <small>Linked paper trades · USD · saved with ${link('profile backups','settings')} and excluded from manual Journal totals. Times follow the synthetic market.</small>
      ${simulations.reverse().map(t=>`<details><summary>${esc(t.market)} · ${esc(t.side)} · net ${t.net.toFixed(2)}</summary>
       <p>${new Date(t.time).toISOString()} · ${t.quantity} units · Entry ${t.entry} · Exit ${t.exit} · Fees ${t.fees.toFixed(2)} · ${esc(t.reason)}</p></details>`).join('')||'<p>No linked trades yet.</p>'}</section>`
    const assessed=trades.filter(t=>['Yes','No'].includes(t.rules))
    const adherence=assessed.length?assessed.filter(t=>t.rules==='Yes').length+' / '+assessed.length:'—'
    const section=(name,items,empty)=>`<section class="panel"><h3>${name}</h3>${rows(items,empty)}</section>`
    body.innerHTML=actions+studio+(overview?`<div class="jm">${totals(trades)}${metric('Rules followed · assessed',adherence)}${metric('Pending reflections',pending.length)}</div>
      ${pending.length?section('Awaiting reflection',pending):''}
      ${due.length?section('Review due',due):''}
      <div class="jsplit">${section('Open positions',open,'No open positions.') }${section('Planned trades',trades.filter(t=>status(t)==='Planned'),'No plans waiting.')}</div>`:'')+
      `<section class="panel"><h2>${overview?'Recent journal entries':page==='review'?'Select a trade or session to review':'History'}</h2>
      <div class="jf"><input type="search" placeholder="Search entries" aria-label="Search entries">
      ${[['Environment',...environments],['Activity',...activities],['Status',...stages,'Open','Partially Closed','Closed','Reviewed','Session']].map(list=>`<select aria-label="${list[0]}">${options(list)}</select>`).join('')}</div><div id="results"></div></section>`
    const filter=()=>{
      const [q,e,a,s]=body.querySelectorAll('input,select')
      const found=records.filter(t=>(!e.selectedIndex||t.environment===e.value)&&(!a.selectedIndex||t.activity===a.value)&&(!s.selectedIndex||status(t)===s.value)&&(!q.value||[title(t),status(t),...Object.values({...t,before:null,after:null,original:null,fills:null,changes:null}),...t.fills.map(f=>f.execution),...t.changes.map(c=>c.note)].join(' ').toLowerCase().includes(q.value.trim().toLowerCase())))
      body.querySelector('#results').innerHTML=rows(overview?found.slice(0,8):found,'No entries here yet. Log an observation or adjust filters.')
    }
    body.oninput=filter
    filter()
  }catch(error){root.textContent='Journal unavailable · '+error.message}
}
const planFields={strategy:'Strategy / setup',thesis:'Entry thesis',entry:'Planned entry',stop:'Stop-loss',invalid:'Thesis invalidation',target:'First take-profit',levels:'Additional targets',budget:'Risk budget (USD)',size:'Planned quantity',timeframe:'Timeframe',next:'Review date',ready:'Emotional readiness'}
const ratings={technical:'Technical analysis',emotional:'Emotional control',management:'Execution & management',overall:'Overall session'}
const reflections={issue:'Primary issue',well:'What went well',wrong:'What went wrong',lesson:'Key lesson',improve:'What to improve'}
function estimate(t){
  const l=ledger(t)
  if(!l.supported) return '<em>'+esc(specification(t)?.unit)+' · Risk and P&L unavailable.</em>'
  return `<div class="jm">${metric('Risk / unit',l.unit?quantity(l.unit):'—')}${metric('Estimated risk',money(l.risk))}${metric('Reward at first target',money(l.reward))}${metric('Reward / risk',format(l.ratio))}${metric('Budget · whole shares',l.suggested??'—')}</div><small>Gross estimates before fees. Use a protective stop and a favorable target for this direction.</small>`
}
async function chart(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8000000) throw Error('Choose PNG, JPEG or WebP under 8 MB.')
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  const factor=Math.min(1,1920/Math.max(image.width,image.height))
  canvas.width=Math.max(1,Math.round(image.width*factor))
  canvas.height=Math.max(1,Math.round(image.height*factor))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  const output=canvas.toDataURL('image/jpeg',.9)
  if(!output.startsWith('data:image/jpeg;base64,'))throw Error('Could not prepare chart. Try a smaller screenshot.')
  return output
}
function editor(body,record,page,sessions,trades,save,refresh){
  const session=record?.sessionRecord??page==='session'
  const quick=page==='quick'
  const t=record??{id:crypto.randomUUID(),sessionRecord:session,date:local().slice(0,10),created:now(),fills:[],changes:[],tags:[],stage:quick?'Draft':'Planned',activity:page==='sim'?activities[3]:activities[0],environment:'Paper',side:'Long',asset:assets[0],source:'manual'}
  const l=ledger(t), locked=!!t.fills.length
  function field(key,label,type='text',required=false){
    const value=esc(t[key])
    const attrs=`${type==='file'?'accept="image/png,image/jpeg,image/webp"':''} name="${key}" ${required?'required':''}`
    const control=Array.isArray(type)?`<select ${attrs}>${options(type,t[key])}</select>`:
      type==='area'?`<textarea ${attrs}>${value}</textarea>`:
      `<input ${attrs} ${type==='decimal'?'inputmode="decimal" pattern="[0-9]{1,14}([.][0-9]{1,8})?"':`type="${type}"`} value="${value}">`
    return `<label>${label}${control}</label>`
  }
  const grid=html=>`<div class="jf">${html}</div>`
  const group=(name,html,show=false)=>`<details ${show?'open':''}><summary>${name}</summary>${html}</details>`
  const evidence=(key,label)=>(t[key]?`<img src="${esc(t[key])}" alt="${label}">`:'')+field(key+'File',label,'file')
  const linked=trades.filter(r=>r.session===t.id)
  const oneSession= sessions.find(s=>s.id===t.session)
  const sessionForm=grid(field('date','Date','date',true)+field('market','Market session','text',true)+field('outlook','Pre-market outlook','area')+field('limit','Daily risk limit (USD)','decimal')+field('maxTrades','Maximum planned trades','number')+field('mental','Mental readiness')+field('reflection','Session reflection','area')+field('lessons','Lessons learned','area'))+
    `<div class="jm">${totals(linked)}</div>${rows(linked,'Select this session from any trade to link it.')}`
  const basic=locked?`<p>${esc([t.asset,t.side,t.activity,t.environment,t.account].join(' · '))}</p>`:
    grid(field('symbol','Instrument','text',true)+field('environment','Environment',environments)+field('asset','Asset class',assets)+field('activity','Activity',activities)+field('side','Direction',['Long','Short'])+field('account','Broker / account')+(quick?'':field('stage','Plan status',stages)))
  const context=grid(field('session','Trading session',[['','Unlinked'],...sessions.map(s=>[s.id,title(s)])])+field('market','Market window (if unlinked)')+field('concept','Academy concept',['',...lessonTitles])+field('notes','Notes','area'))
  const plan=quick?'':locked?group(t.original?'Original plan · locked':'No pre-trade plan recorded',t.original?
    Object.entries(planFields).map(([k,name])=>t.original[k]?`<p>${name} · ${esc(t.original[k])}</p>`:'').join('')+(t.original.notes?'<p>Initial notes · '+esc(t.original.notes)+'</p>':'')+estimate(t.original):'') :
    group('Planning · optional for past trades',grid(Object.entries(planFields).map(([k,name])=>field(k,name,k==='next'?'date':['entry','stop','target','budget','size'].includes(k)?'decimal':'text')).join('')),page==='new'||page==='sim'||!!record)
  const current=effective(t)
  const fillRows=current.map(f=>`<p>${esc(f.time.replace('T',' '))} · ${f.kind} <b>${esc(f.qty)} @ ${esc(f.price)}</b> · fees ${esc(f.fee||'unknown')} · ${esc(f.execution)}</p>`).join('')
  const execution=`<h3>Execution</h3>${quick?'':locked?'': '<small>Save a planned trade before its first fill to lock a plan. Direct entries have no original plan.</small>'}${locked&&!l.supported?'<em>Unsupported instrument · financial calculations unavailable</em>':''}${fillRows}${t.changes.map(c=>`<p>${esc(c.at)} · ${esc(c.note)}</p>`).join('')}
    ${!locked||l.remaining||!current.length?grid((locked?field('change','Stop adjustment / plan change')+(t.activity===activities[2]?field('reviewDate','Next investment review','date'):''):'')+field('kind','Add fill',locked?(current.length?['None','Exit','Entry']:['None','Entry']):quick?['Entry','None']:['None','Entry'])+field('price','Actual price','decimal')+field('qty','Quantity','decimal')+field('time','Fill time · local','datetime-local')+field('fee','Fees · enter 0 if none','decimal')+field('execution','Execution notes')):''}`
  const assessment=['Not assessed','Yes','No']
  const reflection=group('Reflection',grid(Object.entries(ratings).map(([k,name])=>field(k,name,['',...Array.from({length:10},(_,i)=>String(i+1))])).join('')+field('rules','Rules followed',assessment)+field('sl','Stop-loss hit',assessment)+field('tp','Take-profit hit',assessment)+Object.entries(reflections).map(([k,name])=>field(k,name,'area')).join(''))+
    `<div class="ja">${tags.map(tag=>`<label><input type="checkbox" name="tags" value="${tag}" ${t.tags.includes(tag)?'checked':''}> ${tag}</label>`).join('')}</div>`+
    (l.status==='Closed'?'<label><input type="checkbox" name="reviewed"> Mark review complete</label>':''),l.status==='Closed')
  body.innerHTML=`<form class="panel"><h2>${record?esc(title(t))+' · '+status(t):session?'Start Session':quick?'Quick Log':'New Trade'}</h2>
    ${session?sessionForm:basic+warning(t)+(locked?`<div class="jm">${metric('Remaining',quantity(l.remaining))}${metric('Realized net',money(l.net))}${metric('Original R',format(l.multiple))}</div>${l.missingFees?'<em>Fees unknown · net unavailable</em>':''}`:'')+
      (quick?group('Session & notes',context):context)+(oneSession?go('Review session',review(oneSession.id)):'')+
      plan+(quick?'<em id="support"></em>':locked?'':'<div id="estimate"></div>')+execution+group('Chart evidence',grid(evidence('before','Before chart')+evidence('after','After chart')),!!(t.before||t.after))+(quick?'':reflection)}
    <div class="ja save"><button class="primary">Save ${session?'session':'trade'}</button>${go('Back')}<em role="alert"></em></div></form>`
  const form=body.querySelector('form')
  if(locked && !session) corrections(body,t,save,refresh)
  for(const input of form.querySelectorAll('input[type=file]')){
    const preview=document.createElement('img')
    preview.hidden=true
    input.after(preview)
    input.onchange=()=>{
      if(preview.src)URL.revokeObjectURL(preview.src)
      const file=input.files[0]
      preview.hidden=!file
      if(file){
        preview.onload=()=>URL.revokeObjectURL(preview.src)
        preview.src=URL.createObjectURL(file)
      }
    }
  }
  if(form.elements.time)form.elements.time.step='1'
  if(!locked&&!session){
    form.elements.symbol.autocapitalize='characters'
    form.elements.symbol.spellcheck=false
  }
  if(quick){
    const stamp=form.elements.time
    const button=document.createElement('button')
    button.type='button'
    button.textContent='Use current time'
    button.onclick=()=>{stamp.value=local()+':'+String(new Date().getSeconds()).padStart(2,'0')}
    stamp.after(button)
  }
  const read=()=>({...t,...Object.fromEntries([...new FormData(form)].filter(([,v])=>typeof v==='string'))})
  if(quick){
    form.oninput=()=>{
      const spec=specification(read())
      form.querySelector('#support').textContent=spec.enabled?'':spec.unit+' · logging only'
    }
  }
  if(!session&&!locked&&!quick){
    form.oninput=()=>{
      try{body.querySelector('#estimate').innerHTML=estimate(read())}
      catch{body.querySelector('#estimate').textContent='Check numeric fields.'}
    }
    form.oninput()
  }
  form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true)
  form.onsubmit=async e=>{
    e.preventDefault()
    const button=form.querySelector('button')
    button.disabled=true
    try{
      const r=read(), data=new FormData(form)
      r.updated=now()
      if(session && r.maxTrades && Number(r.maxTrades)<0) throw Error('Maximum trades cannot be negative.')
      if(!session){
        r.symbol=r.symbol.trim().toUpperCase()
        if(quick && r.kind==='None' && !r.price && !r.qty) r.stage='Draft'
        if(!r.symbol) throw Error('Instrument required.')
        r.tags=data.getAll('tags')
        r.reviewed=!!r.reviewed
        for(const key of ['before','after']){
          const file=data.get(key+'File')
          if(file?.size) r[key]=await chart(file)
        }
        if(r.reviewDate!==t.reviewDate && r.reviewDate) r.change=[r.change,'Review date '+r.reviewDate].filter(Boolean).join(' · ')
        if(r.change) r.changes=[...t.changes,{at:r.updated,note:r.change}]
        const {kind,price,time,qty,fee,execution}=r
        for(const key of ['kind','price','time','qty','fee','execution','change']) delete r[key]
        if(kind && kind!=='None'){
          if(stages.slice(2).includes(r.stage)) throw Error('Reopen the plan before adding a fill.')
          if(!locked){
            r.original=record&&t.stage==='Planned'&&r.stage==='Planned'?Object.fromEntries([...Object.keys(planFields),'asset','side','activity','notes','market','concept','before'].map(k=>[k,r[k]])):null
            r.started=r.updated
          }
          r.fills=[...t.fills,{kind,price,time,qty,fee,execution,recorded:r.updated,id:crypto.randomUUID()}]
        }else if(price||qty||time||fee||execution) throw Error('Select Entry or Exit to save this fill.')
        ledger(r,!!kind && kind!=='None')
        if(r.reviewed&&!r.lesson.trim()) throw Error('Add a key lesson before completing review.')
      }
      await save(r)
      if(!body.isConnected)return
      const next='#journal/'+review(r.id)
      if(location.hash===next) {await refresh(); window.scrollTo(0,0)}
      else location.hash=next
    }catch(error){form.querySelector('em[role]').textContent=error.message;button.disabled=false}
  }
}

export async function financialSnapshot(profile) {
  const store = await journalStore(profile, false)
  const trades = store.records.filter(t => !t.sessionRecord)
  const live = trades.filter(t => bucket(t) === 'Live')
  const investments = live.filter(t => t.activity === activities[2])
  const trading = live.filter(t => t.activity !== activities[2])
  function summarize(list) {
    const exits = list.map(ledger).filter(l => l.exited)
    return {
      value: !exits.length ? '—' : exits.some(l => l.net == null) ? 'Incomplete' :
        money(exits.reduce((sum,l) => sum + l.net,0n)),
      open: list.filter(active).length,
      count: exits.length,
      entries: [...list].sort((a,b)=>Number(active(b))-Number(active(a)) || String(b.created).localeCompare(a.created)).slice(0,8)
        .map(t=>({label:[t.symbol,status(t),ledger(t).exited?money(ledger(t).net):''].filter(Boolean).join(' · '),href:'#journal/edit/'+t.id}))
    }
  }
  return {
    portfolio: summarize(investments), trading: summarize(trading),
    activity: [...trades].sort((a,b)=>String(b.created).localeCompare(a.created)).slice(0,6)
      .map(t=>({label:[t.symbol,bucket(t),status(t)].join(' · '),href:'#journal/edit/'+t.id})),
    verified: store.lastBackup?.at
  }
}
