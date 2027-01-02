const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:950}})
  page.on('pageerror',e=>{throw e})
  const base=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/docs/index.html').href
  for(const width of [1280,390]){
   await page.setViewportSize({width,height:950})
   for(const route of ['home','architecture','guide','lab','live','faq','glossary']){
    await page.goto(base+'#'+route)
    await page.waitForSelector('h1')
    assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
    if(route==='lab'){
     const trace=page.locator('#trace')
     const before=await trace.innerText()
     await page.click('#advance')
     assert.match(await trace.innerText(),/30%/)
     assert.equal(await page.locator('tbody tr').count(),3)
     await page.click('#reset')
     assert.equal(await trace.innerText(),before)
    }
    console.log(width,route,await page.locator('h1').innerText())
   }
  }
 }finally{await browser.close()}
})()
