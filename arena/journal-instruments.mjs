// Specification sources and limits in docs/JOURNAL-V1.1.md.
// A reference multiplier alone never enables accounting.
export const registry = [
  {name:'Stock / ETF (USD)',type:'cash equity',unit:'shares',currency:'USD',multiplier:1,enabled:true},
  {name:'Crypto spot',type:'spot',unit:'base asset · venue and pair required'},
  {name:'XAU/USD spot',type:'spot',unit:'USD per troy ounce · confirm settlement and units'},
  {name:'XAU/USD CFD',type:'CFD',unit:'broker-specific units or lots'},
  {name:'GC · Gold futures',type:'future',unit:'contracts · 100 troy oz',currency:'USD',multiplier:100},
  {name:'MGC · Micro gold futures',type:'future',unit:'contracts · 10 troy oz',currency:'USD',multiplier:10},
  ...['Futures','Forex','Options','Crypto','Other'].map(name=>({name,type:'unspecified',unit:'specification required'}))
]
export const assets=registry.map(item=>item.name)
export function specification(t){
  const spec=registry.find(item=>item.name===t.asset)
  if(spec?.enabled && /^(?:XAU[\s/_-]*USD|\/?(?:M?GC)(?:[FGHJKMNQUVXZ]\d{1,4}|1!)?|BTC[\s/_-]*USD|ETH[\s/_-]*USD)$/i.test(t.symbol?.trim()))
    return {unit:'Check asset class · possible non-equity symbol'}
  return spec
}
