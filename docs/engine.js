// Tabular Q-learning sandbox. One step represents a 4-second load window.
const Lab=(()=>{
const actions=[0,1,-1], max=4
const rng=seed=>()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
// Approximation only. Saturated windows are capped at the demo timeout.
function latency(rate,ms,n){
  const rho=rate*ms/1000/n
  return Math.min(3000,ms/Math.max(.001,1-rho))
}
const key=(rate,ms,n)=>Math.min(16,Math.round(rate*ms/250))*5+n
function choose(q,k,n){
  return actions.reduce((best,a)=>n+a>=1&&n+a<=max&&q[k+a]>q[k+best]?a:best,0)
}
function learn({ms,slo,budget,epochs,fixed},start){
  const q=new Float64Array(start?.q||270),random=rng(42),history=[]
  let lambda=fixed??1
  for(let e=0;e<epochs;e++){
    let n=1,bad=0,rate=6
    for(let t=0;t<60;t++){
      if(t%6===0)rate=2+Math.floor(random()*52)
      const k=key(rate,ms,n)*3
      const explore=random(),pick=random(),noise=random()
      let a=choose(q,k,n)
      if(explore<.24*(1-e/epochs)+.015)a=actions[Math.floor(pick*3)]
      if(n+a<1||n+a>max)a=0
      n+=a
      const violation=Number(latency(rate,ms,n)*(.85+.3*noise)>slo)
      bad+=violation
      const next=key(rate,ms,n)*3
      const reward=-n/max-lambda*(violation-budget)-.05*Math.abs(a)
      q[k+a]+=.15*(reward+.9*q[next+choose(q,next,n)]-q[k+a])
    }
    if(fixed==null)lambda=Math.max(.05,Math.min(20,lambda+.5*(bad/60-budget)))
    history.push(lambda)
  }
  return {q,history}
}
const cache=new Map()
function run(c,rates){
  const id=[c.slo,c.budget].join('/')
  if(!cache.has(id))cache.set(id,learn({...c,ms:50,epochs:500}))
  const source=cache.get(id)
  const fresh=learn(c),warm=learn(c,source)
  const selected=c.transfer?warm:fresh
  const fixed=learn({...c,fixed:c.weight},c.transfer?source:null)
  function replay(model){
    let n=1
    return rates.map(rate=>{
      const row={rate,n,p:latency(rate,c.ms,n)}
      if(model)n+=choose(model.q,key(rate,c.ms,n)*3,n)
      return row
    })
  }
  return {history:selected.history,rows:[replay(null),replay(fixed),replay(selected),replay(c.transfer?fresh:warm)]}
}
function stats(rows,slo){
  const late=rows.filter(x=>x.p>slo).length
  return {late,ratio:late/rows.length,cost:rows.reduce((a,x)=>a+x.n*4,0)/60,peak:Math.max(...rows.map(x=>x.p))}
}
return {run,stats,latency}
})()
if(typeof module!=='undefined')module.exports=Lab
