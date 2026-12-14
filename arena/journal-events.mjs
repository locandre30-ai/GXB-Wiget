// Originals are immutable. Each event replaces only economics or voids one fill.
export function effective(t){
  const fills=new Map()
  for(const f of t.fills??[]){
    if(f.id && fills.has(f.id)) throw Error('Duplicate execution ID.')
    fills.set(f.id??Symbol(),f)
  }
  const seen=new Set()
  for(const e of t.corrections??[]){
    const prior=fills.get(e.target)
    if(!prior || !e.reason?.trim() || !e.id || seen.has(e.id) || !Number.isFinite(Date.parse(e.at)))
      throw Error('Invalid correction history.')
    seen.add(e.id)
    if(e.action==='Reverse') fills.delete(e.target)
    else if(e.action==='Correct'){
      const {qty,price,fee,time,kind}=e
      fills.set(e.target,{...prior,qty,price,fee,time,kind})
    } else throw Error('Unknown correction.')
  }
  return [...fills.values()]
}
