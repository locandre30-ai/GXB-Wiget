import {specification} from './journal-instruments.mjs?v=journal-13-browser-r1'
import {effective} from './journal-events.mjs?v=journal-13-browser-r1'
export {journalStore} from './journal-storage.mjs?v=journal-13-browser-r1'
// Eight decimal input places. Carry products at full precision until display.
const scale = 100000000n
function decimal(s) {
  if (!s) return null
  if (!/^\d{1,14}(\.\d{1,8})?$/.test(s)) throw Error('Use positive decimals with up to 8 decimal places.')
  const [whole, fraction=''] = s.split('.')
  return BigInt(whole + fraction.padEnd(8,'0'))
}
function divide(n,d) {
  if(n<0n) return -divide(-n,d)
  return (n+d/2n)/d
}
export function format(n, places=2) {
  if(n==null) return '—'
  const v=divide(n,10n**BigInt(8-places))
  const s=String(v<0n?-v:v).padStart(places+1,'0')
  return (v<0n?'-':'')+s.slice(0,-places)+'.'+s.slice(-places)
}
export const quantity=n=>format(n,8).replace(/\.?0+$/,'')
export const bucket=t=>t.activity==='Simulation / practice'?'Simulation':t.environment
export function ledger(t,strict=false) {
  const supported=specification(t)?.enabled===true
  const sign=t.side==='Long'?1n:-1n
  const entry=decimal(t.entry), stop=decimal(t.stop), size=decimal(t.size), budget=decimal(t.budget)
  const target=decimal(t.target)
  const unit=supported && entry && stop && (entry-stop)*sign>0n ? (entry-stop)*sign:null
  const risk=unit && size ? divide(unit*size,scale):null
  const reward=supported && entry && target && (target-entry)*sign>0n ? (target-entry)*sign:null
  let remaining=0n, cost=0n, fees=0n, realized=0n, exited=false, missingFees=false, last=''
  const signatures=new Set()
  for(const f of effective(t)) {
    const q=decimal(f.qty), price=decimal(f.price), fee=decimal(f.fee)
    if(!['Entry','Exit'].includes(f.kind)) throw Error('Invalid fill side.')
    const time=Date.parse(f.time+'Z')
    const signature=[f.kind,time,price,q].join('|')
    if(strict && signatures.has(signature)) throw Error('Duplicate fill. Check side, time, price and quantity.')
    signatures.add(signature)
    if(!q || !price || !Number.isFinite(time) || (last!=='' && time<last)) throw Error('Enter positive price and quantity in chronological order.')
    last=time
    if(fee===null) missingFees=true
    if(f.kind==='Entry') {
      cost+=price*q
      fees+=fee??0n
      remaining+=q
    } else {
      if(q>remaining) throw Error('Exit exceeds the remaining quantity.')
      const basis=divide(cost*q,remaining), allocated=divide(fees*q,remaining)
      realized+=(price*q-basis)*sign-(allocated+(fee??0n))*scale
      fees-=allocated
      cost-=basis
      remaining-=q
      exited=true
    }
  }
  const net=supported && exited && !missingFees ? divide(realized,scale):null
  const original=t.original && ledger({...t.original,fills:[],original:null}).risk
  return {supported,unit,risk,reward:reward && size?divide(reward*size,scale):null,
    ratio:reward && unit?divide(reward*scale,unit):null,
    suggested:budget && unit?String(budget/unit):null,remaining,exited,missingFees,net,
    multiple:original && net!=null?divide(net*scale,original):null,
    status:t.fills?.length&&last===''?'Draft':remaining?(exited?'Partially Closed':'Open'):exited?(t.reviewed?'Reviewed':'Closed'):t.stage}
}
