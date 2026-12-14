// Use the journey's own first-attempt evidence. No second progress store.
export function exercise(market,chapter,round,prior) {
  const attempts=prior?.attempts||0
  const advanced=attempts>=3 && prior.firstCorrect/attempts>=.7
  let seed=(attempts*12347+round*7919+chapter*137+{gold:173,bitcoin:419,stocks:883}[market])>>>0
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const base=2+Math.floor(random()*5), stride=1+Math.floor(random()*3)
  const marketName={gold:'gold',bitcoin:'Bitcoin',stocks:'ETF'}[market]
  const up=[0,4,2,6,4,8,6,10], down=up.map(x=>10-x)
  const range=[2,7,2,7,2,7,2,5]
  const scenarios=[
    [up,'Uptrend','Downtrend','Range','Both peaks and pullback lows rise. A later reversal is still possible.'],
    [down,'Downtrend','Range','Uptrend','Each rally peaks lower and each decline reaches a lower low.'],
    [range,'Range','Uptrend','Downtrend','The same ceiling and floor hold through several swings. The last bounce stays inside.'],
    [[2,7,2,7,2,7,10,4],'Failed breakout','Breakout held','Confirmed downtrend','Price moved above the repeated highs and closed back inside the range. That alone cannot confirm a downtrend.'],
    [[1,6,3,8,1,10,0,5],'Mixed structure','Clean uptrend','Clean downtrend','The peaks rise while the troughs fall. Neither trend has both pieces of evidence.'],
    [[0,4,2,6,4,8,6,7],'A break below the latest swing low','Another higher high','One small down candle above support','The long thesis requires the latest higher low to hold. A break would invalidate that condition.']
  ]
  // Rotate the starting condition between visits while covering three different reads.
  const pool=chapter===0?[0,1,2]:advanced?[4,5,3]:[3,4,5]
  const index=pool[(round+Math.floor(attempts/3)+Number(market==='bitcoin')+2*Number(market==='stocks'))%pool.length]
  let [path,right,b,c,why]=scenarios[index]
  let followup
  if(chapter===1 && attempts>=3){
    const alternatives={
      3:['What would have supported a breakout instead?','Closes holding above the former ceiling','A return inside the range','A single higher wick','A sustained move above the repeated highs would offer stronger evidence than a brief push.'],
      4:['Which observation challenges a clean uptrend?','Successively lower troughs','Higher peaks alone','The color of one candle','Both swing lows and swing highs matter. Lower troughs conflict with a clean uptrend.'],
      5:['What supports keeping the higher-low thesis under review?','The last pullback stayed above the previous trough','Every candle closed higher','Price cannot fall further','The last low held above the previous one. Future price direction remains uncertain.']
    }
    if((Math.floor(attempts/3)+round)%2===1)[followup,right,b,c,why]=alternatives[index]
  }
  const values=path.map(x=>base+x*stride)
  if(advanced)values.unshift(...(index===0?[base-3*stride,base-stride]:index===1?[base+13*stride,base+11*stride]:[base+3*stride,base+5*stride]))
  const prompt=followup??(index===5?'Your long thesis depends on the latest higher low holding. What invalidates it?':
    index===3?'Compare the final hourly close with the earlier range. What happened?':
    index===4?'Compare the widening swings. What does the evidence support?':
    ['What structure do you see on this '+marketName+' chart?','Compare successive peaks and lows. Which label fits?','Which pattern best describes the full sequence?'][round])
  const choices=[right,b,c]
  for(let i=2;i;i--){const j=Math.floor(random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
  return {values,prompt,choices,right,why}
}

// Match the existing entry and stop rails in the risk lesson.
export function riskQuestion(market,prior) {
  const btc=market==='bitcoin'
  const attempts=prior?.attempts||0
  const size=2+(attempts*7+market.length)%13
  const units=btc?size/100:size
  const loss=btc?size*5:size*2
  const label=btc?'BTC':market==='stocks'?'shares':'practice units'
  const prices=btc?'$60,000 and $59,500':'$100 and $98'
  const why='The distance between entry and stop is $'+(btc?500:2)+' per unit. Multiply by quantity for planned loss. Actual fills may differ.'
  return attempts>=3&&prior.firstCorrect/attempts>=.7
    ? ['At entry and stop prices of '+prices+', what is the planned risk for '+units+' '+label+' before costs?', ['$'+loss,'$'+(loss*2),'$'+(loss+1)],0,why]
    : ['With entry and stop at '+prices+', how many '+label+' fit a $'+loss+' risk budget before costs?', [String(units),String(units*2),String(units+1)],0,why]
}
