const assert = require('node:assert/strict')
const fs = require('node:fs')
const fixture = JSON.parse(fs.readFileSync('docs/model.js','utf8').slice('const model='.length))
assert.equal(fixture.trace.length,5)
assert.ok(Math.abs(fixture.trace[1].pid-.875)<1e-12)
assert.deepEqual(Object.keys(fixture.trial.rows),['fixed','integral','pid'])
for (const rows of Object.values(fixture.trial.rows)){
  assert.equal(rows.length,7)
  rows.forEach((sample,i)=>{
    assert.ok(Number.isFinite(sample.p))
    assert.ok(sample.n>=1 && sample.n<=4)
    if(i)assert.equal(rows[i-1].next,sample.n)
  })
}
const index = fs.readFileSync('docs/index.html','utf8').split('</nav>')[0]
assert.deepEqual([...index.matchAll(/<a href="#(\w+)"/g)].map(m=>m[1]),['home','architecture','guide','lab','live','faq','glossary'])
const version = fs.readFileSync('charts/kuberl/Chart.yaml','utf8').match(/^version: (.+)$/m)[1]
assert.ok(fs.readFileSync('docs/pages.js','utf8').includes('--version '+version+' '))
if(fs.existsSync('docs/cluster-run.json')){
  const run = JSON.parse(fs.readFileSync('docs/cluster-run.json','utf8'))
  assert.equal(run.phase,'done')
  for (const rows of Object.values(run.rows))assert.deepEqual(rows.map(x=>x.rate),[6,26,26,38,38,6,6])
}
console.log('Web experiment fixtures and routes passed')
