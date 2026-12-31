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
     const rows=()=>page.locator('#table tbody tr').allTextContents()
     const before=await rows()
     assert.equal(before.length,2)
     assert.match(before[0],/11\/60/)
     await page.selectOption('#weight','5')
     const after=await rows()
     assert.match(after[0],/1\/60/)
     assert.equal(before[1],after[1])
     await page.selectOption('#filter','38')
     assert.deepEqual(await rows(),after)
     await page.click('#reset')
     assert.deepEqual(await rows(),before)
    }
    console.log(width,route,await page.locator('h1').innerText())
   }
  }
 }finally{await browser.close()}
})()
