import {ledger,quantity,format} from './journal-ledger.mjs?v=journal-13-browser-r1'
import {effective} from './journal-events.mjs?v=journal-13-browser-r1'

const describe=f=>[f.time,f.kind,f.qty+' @ '+f.price,'fee '+(f.fee||'unknown')].join(' · ')
export function corrections(body,t,save,refresh){
  const section=document.createElement('details')
  section.className='panel'
  section.innerHTML=`<summary>Correct or reverse execution · ${t.corrections?.length??0} changes</summary>
    <p>Save other edits first. Corrections preserve original fills and reopen the reflection for review.</p>
    <div class="audit"></div>
    <form id="correct">
      <label>Execution<select name="target"></select></label>
      <label>Action<select name="actionType"><option>Correct</option><option>Reverse</option></select></label>
      <fieldset class="jf">
        <label>Side<select name="kind"><option>Entry</option><option>Exit</option></select></label>
        <label>Quantity<input inputmode="decimal" name="qty"></label>
        <label>Price<input inputmode="decimal" name="price"></label>
        <label>Fee<input inputmode="decimal" name="fee"></label>
        <label>Local fill time<input type="datetime-local" name="time" step="1" required></label>
      </fieldset>
      <label>Reason<textarea name="reason" required></textarea></label>
      <button>Apply correction</button><em role="alert"></em>
    </form>`
  body.append(section)
  const form=section.querySelector('form'),fields=form.elements
  const audit=section.querySelector('.audit')
  const line=value=>{
    const p=document.createElement('p')
    p.textContent=value
    audit.append(p)
  }
  const prior=new Map(t.fills.map(f=>[f.id,f]))
  for(const e of t.corrections??[]){
    line(e.at+' · '+e.action+' · '+describe(prior.get(e.target))+' → '+(e.action==='Reverse'?'void':describe(e))+' · '+e.reason)
    prior.set(e.target,e)
  }
  const fills=effective(t)
  if(!fills.length){form.remove();return}
  for(const f of fills)fields.target.add(new Option(describe(f),f.id))
  const keys=['kind','qty','price','fee','time']
  const selected=()=>fills.find(f=>f.id===fields.target.value)
  fields.target.onchange=()=>{for(const key of keys)fields[key].value=selected()[key]}
  fields.target.onchange()
  fields.actionType.onchange=()=>{form.querySelector('fieldset').disabled=fields.actionType.value==='Reverse'}
  form.onsubmit=async event=>{
    event.preventDefault()
    const button=form.querySelector('button')
    button.disabled=true
    try{
      const at=new Date().toISOString()
      const change={at,id:crypto.randomUUID(),reason:fields.reason.value.trim(),target:fields.target.value,action:fields.actionType.value}
      if(!change.reason)throw Error('Give a reason for this change.')
      if(change.action==='Correct'){
        for(const key of keys)change[key]=fields[key].value
        if(keys.every(key=>change[key]===selected()[key]))throw Error('Change at least one execution field.')
      }
      const updated={...t,updated:at,reviewed:false,corrections:[...(t.corrections??[]),change]}
      const result=ledger(updated,true)
      if(!confirm('Apply '+change.action+'? Remaining '+quantity(result.remaining)+' · Net USD '+format(result.net)+' · R '+format(result.multiple)))return
      await save(updated)
      await refresh()
      window.scrollTo(0,0)
    }catch(e){form.querySelector('em').textContent=e.message}
    finally{button.disabled=false}
  }
}
