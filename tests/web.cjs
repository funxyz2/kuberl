const assert=require('node:assert/strict')
const Lab=require('../docs/engine')
const fs=require('node:fs')
const rates=[6,16,26,38,26,6].flatMap(x=>Array(10).fill(x))
for(const ms of [40,60,70])for(const transfer of [true,false]){
  const config={ms,transfer,weight:1,slo:300,budget:.05,epochs:60}
  const a=Lab.run(config,rates)
  assert.deepEqual(a,Lab.run(config,rates))
  assert.deepEqual(a.rows[2],Lab.run({...config,transfer:!transfer},rates).rows[3])
  assert.deepEqual(a.rows[2],Lab.run({...config,weight:5},rates).rows[2])
  assert.ok(a.history.every(x=>x>=.05&&x<=20))
  for(const r of a.rows)assert.ok(r.every((x,i)=>x.n>=1&&x.n<=4&&Math.abs(x.n-(r[i-1]?.n??1))<=1&&Number.isFinite(x.p)))
}
const log=fs.readFileSync('results/0.2.0-sequential.txt','utf8')
const recorded=JSON.parse(fs.readFileSync('docs/record.js','utf8').split('=')[1])
assert.deepEqual(recorded,log.split('mode=').slice(1).map(b=>[...b.matchAll(/^\s*(\d+)\s+([\d.]+)\s+(\d+)\s+(\d+) ->/gm)].map(([,r,p,e,n])=>({rate:+r,p:+p,errors:+e,n:+n}))))
console.log('Policy checks and k3d record comparison passed')
const pages=fs.readFileSync('docs/pages.js','utf8')
const example=JSON.parse(pages.split('const example=')[1])
assert.deepEqual(example,JSON.parse(fs.readFileSync('results/0.3.3-k6.json','utf8').replace(/^\uFEFF/,'')))
const nav=fs.readFileSync('docs/index.html','utf8').split('</nav>')[0]
assert.deepEqual([...nav.matchAll(/<a href="#(\w+)"/g)].map(m=>m[1]),['home','architecture','guide','lab','live','faq','glossary'])
const version=fs.readFileSync('charts/kuberl/Chart.yaml','utf8').match(/^version: (.+)$/m)[1]
assert.ok(pages.includes('--version '+version+' '))


const settings={ms:60,epochs:500,transfer:false,weight:1,slo:300,budget:.05}
const violations=c=>Lab.run(c,rates).rows.slice(1,3).map(row=>Lab.stats(row,c.slo).late)
assert.deepEqual(violations(settings),[11,1])
assert.deepEqual(violations({...settings,weight:5}),[1,1])
assert.equal(example.comparison,'fixed-adaptive')
assert.deepEqual(example.rows.map(row=>Lab.stats(row,300).late),[1,2])
assert.deepEqual(example.rows[0].map(x=>x.n),example.rows[1].map(x=>x.n))
