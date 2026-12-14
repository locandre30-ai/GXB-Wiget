import {ledger} from './journal-ledger.mjs?v=journal-13-browser-r1'
import {assets} from './journal-instruments.mjs?v=journal-13-browser-r1'

const encoder=new TextEncoder()
const header=encoder.encode('GXBJ11')
const limit=128*1024*1024
const validId=v=>typeof v==='string' && /^[a-f0-9-]{36}$/i.test(v)
const stamp=v=>typeof v==='string' && Number.isFinite(Date.parse(v))
function check(ok){
  if(!ok) throw Error('Invalid journal structure, evidence or execution history.')
}
function checkChart(value){
  if(value!=null) check(typeof value==='string' && value.startsWith('data:image/jpeg;base64,/9j/') && /^[a-zA-Z0-9+/]+=*$/.test(value.slice(23)) && atob(value.slice(23)).endsWith('\xff\xd9'))
}
function checkFill(f){
  check(['Entry','Exit'].includes(f.kind) && ['qty','price','fee','time'].every(k=>typeof f[k]==='string') &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(f.time) && stamp(f.time))
  const decimal=/^\d{1,14}(\.\d{1,8})?$/
  check([f.price,f.qty].every(v=>decimal.test(v)&&Number(v)>0) && (!f.fee||decimal.test(f.fee)))
}
export function validate(records){
  check(Array.isArray(records))
  const ids=new Set(), sessions=new Set()
  function unique(id){check(validId(id)&&!ids.has(id));ids.add(id)}
  for(const r of records){
    unique(r.id)
    for(const [key,value] of Object.entries(r)){
      if(!['original','changes','tags','fills','corrections'].includes(key))
        check(typeof value==='string'||typeof value==='boolean')
    }
    check(r.corrections===undefined||Array.isArray(r.corrections))
    check(stamp(r.created)&&stamp(r.updated)&&typeof r.sessionRecord==='boolean')
    check(Array.isArray(r.fills)&&Array.isArray(r.tags)&&Array.isArray(r.changes))
    check(r.tags.every(tag=>typeof tag==='string')&&r.changes.every(c=>stamp(c.at)&&typeof c.note==='string'))
    checkChart(r.before);checkChart(r.after)
    if(r.sessionRecord){
      check(!r.fills.length && !r.corrections?.length && typeof r.market==='string' && stamp(r.date))
      sessions.add(r.id)
      continue
    }
    check(typeof r.symbol==='string'&&r.symbol.trim()&&assets.includes(r.asset)&&['Long','Short'].includes(r.side))
    check(['Draft','Planned','Cancelled','Invalidated'].includes(r.stage))
    check(['Live','Paper','Funded','Evaluation'].includes(r.environment))
    check(['Day trade','Swing trade','Long-term investment','Simulation / practice'].includes(r.activity))
    if(r.original){
      check(r.original.asset===r.asset && r.original.side===r.side && !r.original.original)
      check(Object.values(r.original).every(v=>v===undefined||typeof v==='string'))
      checkChart(r.original.before)
    }
    for(const f of r.fills){unique(f.id);checkFill(f);check(stamp(f.recorded))}
    for(const event of r.corrections??[]){
      unique(event.id)
      if(event.action==='Correct')checkFill(event)
    }
    const l=ledger(r,true)
    check(!r.reviewed || l.status==='Reviewed')
  }
  for(const r of records) if(r.session)check(sessions.has(r.session))
  return records
}
const canonical=v=>JSON.stringify(v,(_,item)=>item && typeof item==='object'&&!Array.isArray(item)?
  Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item)

export function mergePlan(local,incoming){
  const byId=new Map(local.map(r=>[r.id,canonical(r)]))
  const additions=[]
  let duplicates=0,conflicts=0
  for(const r of incoming){
    if(!byId.has(r.id)) additions.push(r)
    else if(byId.get(r.id)===canonical(r)) duplicates++
    else conflicts++
  }
  return {duplicates,conflicts,additions: additions.length,records:[...local,...additions]}
}

async function derive(password,salt){
  if(!password || password.length<12) throw Error('Use at least 12 characters.')
  const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(records,password){
  const data={version:11,at:new Date().toISOString(),count:records.length,records:validate(records)}
  const plain=encoder.encode(JSON.stringify(data))
  if(plain.length+50>limit)throw Error('Backup exceeds 128 MiB. Keep a JSON export.')
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},await derive(password,salt),plain)
  return new Blob([header,salt,iv,encrypted],{type:'application/octet-stream'})
}
export async function unseal(file,password){
  if(!file||file.size<50||file.size>limit)throw Error('Select a valid .gxbj file up to 128 MiB.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  if(!header.every((v,i)=>bytes[i]===v))throw Error('Unsupported backup format.')
  const key=await derive(password,bytes.slice(6,22))
  let plain
  try{
    plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(22,34),additionalData:header},key,bytes.slice(34))
  }catch{throw Error('Password incorrect or backup damaged. No changes made.')}
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain))
  check(data.version===11&&stamp(data.at)&&data.count===data.records?.length)
  validate(data.records)
  return data
}
