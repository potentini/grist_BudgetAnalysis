const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 let stored={anotherSetting:'preserved'},writes=0;const errors=[];
 const rows=[{year:2025,gp:'GP',structure:'Structure',theme:'Recherche',program:'Programme',amount:123,nature:'PRS'}];
 async function open(){
  const context=await browser.newContext();
  await context.route('https://budget.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('src/grist-widget.html','utf8')}));
  await context.route('https://docs.getgrist.com/**',r=>r.fulfill({body:''}));
  await context.exposeBinding('readOptions',()=>stored);
  await context.exposeBinding('writeOptions',(_,value)=>{stored=value;writes++;});
  await context.addInitScript(()=>window.grist={ready(){},mapColumn(){},onOptions(cb){window.options=cb;},onRecords(cb){window.receive=cb;},getOptions:()=>readOptions(),async setOption(key,value){if(window.rejectSave)throw new Error('Droits insuffisants');await writeOptions({...await readOptions(),[key]:value});},async setOptions(value){await writeOptions(value);}});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('https://budget.test/');await page.evaluate(async rows=>{options(await readOptions());receive(rows);},rows);return {page,context};
 }
 let {page,context}=await open();await page.locator('#open-mapping').click();await page.locator('#mapping-nature').selectOption('__none__');await page.locator('#mapping-form .primary').click();await page.locator('#mapping-dialog').waitFor({state:'hidden'});
 assert.equal(stored.fieldMapping.nature,'__none__');assert.equal(writes,1);assert.equal(stored.anotherSetting,'preserved');
 assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(key=>key.includes('mapping'))),false);
 await context.close();({page,context}=await open()); // A clean browser reads only the document options.
 assert.match(await page.locator('#nature .metric').innerText(),/123,00/);assert.equal(await page.locator('#nature .legend button').count(),0);
 await page.locator('#open-mapping').click();assert.equal(await page.locator('#mapping-nature').inputValue(),'__none__');
 await page.locator('#mapping-nature').selectOption('nature');await page.evaluate(()=>window.rejectSave=true);await page.locator('#mapping-form .primary').click();await page.locator('#mapping-status').filter({hasText:'Droits insuffisants'}).waitFor();
 assert.equal(await page.locator('#mapping-dialog').isVisible(),true);assert.equal(stored.fieldMapping.nature,'__none__');
 // The older API fallback preserves unrelated options and awaits the write.
 await page.evaluate(()=>{window.rejectSave=false;delete grist.setOption;});await page.locator('#mapping-form .primary').click();await page.locator('#mapping-dialog').waitFor({state:'hidden'});assert.equal(stored.fieldMapping.nature,'nature');assert.equal(stored.anotherSetting,'preserved');
 assert.equal(await page.locator('#nature .legend button').count(),1);
 // A failed readback must not be reported as a successful save.
 await page.locator('#open-mapping').click();await page.locator('#mapping-nature').selectOption('__none__');await page.evaluate(()=>{grist.setOption=async()=>{};});await page.locator('#mapping-form .primary').click();await page.locator('#mapping-status').filter({hasText:'ne correspond pas'}).waitFor();assert.equal(await page.locator('#mapping-dialog').isVisible(),true);
 assert.deepEqual(errors,[]);await browser.close();console.log('Mapping persistence: OK');
})().catch(e=>{console.error(e);process.exit(1)});
