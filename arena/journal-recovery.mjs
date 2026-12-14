import {seal,unseal,validate,mergePlan} from './journal-backup.mjs?v=arena-14-r1'

const summary=data=>new Date(data.at).toLocaleString()+' · '+data.count+' records'
export function recovery(root,store,profileName){
  const label=root.querySelector('#lastBackup')
  label.textContent='Last verified backup · '+(store.lastBackup?summary(store.lastBackup):'None yet')
  const panel=root.querySelector('#recovery')
  if(!panel)return
  panel.innerHTML=`<section class="panel">
    <h2>Backup & recovery</h2><strong id="destination"></strong>
    <p>Encrypted journal only · ${store.records.length} records including sessions, evidence and corrections. Keep your password separately. It cannot be recovered.</p>
    <label>Backup password · 12+ characters<input type="password" autocomplete="off" id="secret"></label>
    <div class="ja"><button id="createBackup" class="primary">Create encrypted backup</button></div>
    <div id="download"></div>
    <details><summary>Protect your profile and paper accounts</summary>
    <p>Use <a href="#settings">Settings → Back up progress</a> separately for Academy milestones and Portfolio Lab. Pulse notes and adaptive exercise intervals stay in this browser.</p>
    <p>On iPhone, use the same Safari or Home Screen context each time. Check the profile and counts after reopening. Save to Files and verify the file here before switching contexts. Keep site data intact.</p></details>
    <h3>Verify or restore</h3>
    <p>Select the saved file to confirm your backup date. Verification alone leaves your records unchanged.</p>
    <label>Portable backup<input type="file" id="archive"></label>
    <div class="ja"><button id="verify">Verify backup</button></div>
    <p role="status"></p>
    <div id="restore" hidden>
      <p id="counts"></p>
      <p>Merge adds new IDs. Conflicting versions block merge. Replacement swaps the entire current journal. Either creates a local rollback copy, replacing the previous checkpoint.</p>
      <label><input type="checkbox" id="approve"> I checked the destination profile and record counts</label>
      <div class="ja"><button id="merge">Merge new records</button><button id="replace">Replace journal</button></div>
    </div>
    <div id="rollback"></div>
    <em role="alert"></em>
  </section>`
  const get=id=>panel.querySelector('#'+id)
  get('destination').textContent='Local profile · '+profileName
  const status=panel.querySelector('[role=status]'),error=panel.querySelector('[role=alert]')
  const secret=get('secret'),archive=get('archive')
  let data,plan
  function reset(){
    data=plan=null
    get('restore').hidden=true
    get('approve').checked=false
    error.textContent=status.textContent=''
  }
  archive.onchange=secret.oninput=reset
  function action(id,fn){
    get(id).onclick=async()=>{
      error.textContent=''
      const controls=[...panel.querySelectorAll('button,input')].filter(el=>!el.disabled)
      controls.forEach(el=>el.disabled=true)
      try{await fn()}
      catch(e){status.textContent='';error.textContent=e.message}
      finally{controls.forEach(el=>el.disabled=false)}
    }
  }
  action('createBackup',async()=>{
    reset()
    const box=get('download')
    box.replaceChildren()
    status.textContent='Encrypting…'
    const blob=await seal(store.records,secret.value)
    const checked=await unseal(blob,secret.value)
    const a=document.createElement('a')
    a.download='GXB-'+checked.at.replaceAll(':','-')+'.gxbj'
    a.href=URL.createObjectURL(blob)
    a.textContent='Download encrypted backup ↓'
    box.append(a)
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},600000)
    status.textContent='Ready · '+summary(checked)+'. Download above, then verify the saved file below.'
  })
  action('verify',async()=>{
    reset()
    const result=await unseal(archive.files[0],secret.value)
    const comparison=mergePlan(store.records,result.records)
    const identical=!comparison.conflicts&&!comparison.additions&&result.count===store.records.length
    if(identical && (!store.lastBackup||result.at>=store.lastBackup.at)){
      const metadata={at:result.at,count:result.count}
      await store.verified(metadata)
      store.lastBackup=metadata
      label.textContent='Last verified backup · '+summary(result)
    }
    secret.value=''
    status.textContent='Integrity verified · '+summary(result)
    data=result
    plan=comparison
    get('counts').textContent='Current '+store.records.length+' · New '+plan.additions+' · Duplicates '+plan.duplicates+' · Conflicts '+plan.conflicts
    get('restore').hidden=identical
    get('merge').hidden=!!plan.conflicts||!plan.additions
  })
  async function apply(records){
    await store.restore(validate(records))
    location.reload()
  }
  for(const id of ['merge','replace'])action(id,async()=>{
    if(!data||!get('approve').checked)throw Error('Confirm the destination and record counts first.')
    if(id==='merge'&&plan.conflicts)throw Error('Conflicting IDs. Merge blocked.')
    if(id==='replace'&&!confirm('Replace all '+store.records.length+' current journal records with '+data.count+' records?'))return
    await apply(id==='merge'?plan.records:data.records)
  })
  if(store.checkpoint){
    const cp=store.checkpoint
    get('rollback').innerHTML='<h3>Local checkpoint</h3><p></p><button id="undo">Restore checkpoint</button>'
    get('rollback').querySelector('p').textContent=summary({...cp,count:cp.records.length})
    action('undo',async()=>{
      if(confirm('Swap your current journal with this checkpoint?'))await apply(cp.records)
    })
  }
}
