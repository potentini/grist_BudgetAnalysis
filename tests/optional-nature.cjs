const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext(),errors=[];
 await context.route('https://budget.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('src/grist-widget.html','utf8')}));
 await context.route('https://docs.getgrist.com/**',r=>r.fulfill({body:''}));
 await context.addInitScript(()=>window.grist={mapColumn(id,options){if(id==='nature')window.natureOptions=options;},ready(){},onOptions(cb){window.options=cb;},onRecords(cb){window.receive=cb;},setOptions(value){window.options(value);}});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('https://budget.test/');
 const rows=[{year:2025,gp:'GP A',structure:'Département A',theme:'Recherche',program:'Programme A',amount:100},{year:2025,gp:'GP B',structure:'Institut B',theme:'Innovation',program:'Programme B',amount:200}];
 assert.equal(await page.evaluate(()=>natureOptions.optional),true);
 await page.evaluate(rows=>receive(rows),rows);
 assert.equal(await page.locator('#tab-nature').isVisible(),true);
 assert.equal(await page.locator('#nature .plot rect.bar').count(),1);
 assert.equal(await page.locator('#nature .legend button').count(),0);
 assert.equal(await page.locator('[data-filter="natures"]:visible').count(),0);
 assert.equal(await page.locator('#status.error').count(),0);
 assert.match(await page.locator('#nature .metric').innerText(),/300,00/);
 await page.locator('[data-tab="structure"]').click();assert.match(await page.locator('#structure .metric').innerText(),/300,00/);
 await page.locator('#structure .legend button').filter({hasText:'GP B'}).click();assert.match(await page.locator('#structure .metric').innerText(),/100,00/);
 await page.locator('#structure .legend button').filter({hasText:'GP B'}).click();
 await page.locator('#structure .plot rect[aria-label*="Programmes — Structure"]').first().dblclick();assert.match(await page.locator('#zoom-title').innerText(),/Programmes/);await page.locator('#close-zoom').click();
 await page.locator('[data-tab="synthesis"]').click();assert.equal(await page.locator('#synthesis-nature').isVisible(),false);
 assert.ok(await page.locator('#synthesis-structure-plot rect.bar').count()>0);
 await page.locator('#open-dispersion').click();assert.ok(await page.locator('#coverage-diffusion-scatter').count());await page.locator('#close-zoom').click();
 // Adding Nature restores controls and includes all natures, even after independent filtering.
 const withNature=rows.map((r,i)=>({...r,nature:i?'FCT':'PRS'}));await page.evaluate(rows=>receive(rows),withNature);
 assert.equal(await page.locator('#tab-nature').isVisible(),true);assert.equal(await page.locator('#synthesis-nature').isVisible(),true);
 await page.locator('[data-tab="nature"]').click();assert.match(await page.locator('#nature .metric').innerText(),/300,00/);
 // Explicitly disable an otherwise detectable column, persist and reload.
 await page.locator('#open-mapping').click();await page.locator('#mapping-nature').selectOption('__none__');
 await page.locator('#mapping-form .primary').click();await page.locator('#mapping-dialog').waitFor({state:'hidden'});assert.equal(await page.locator('#tab-nature').isVisible(),true);assert.match(await page.locator('#nature .metric').innerText(),/300,00/);
 await page.reload();await page.evaluate(rows=>{options({fieldMapping:{nature:'__none__'}});receive(rows);},withNature);
 assert.equal(await page.locator('#tab-nature').isVisible(),true);assert.match(await page.locator('#nature .metric').innerText(),/300,00/);
 await page.locator('#open-mapping').click();await page.locator('#mapping-nature').selectOption('nature');await page.locator('#mapping-form .primary').click();await page.locator('#mapping-dialog').waitFor({state:'hidden'});await page.locator('[data-tab="nature"]').click();assert.match(await page.locator('#nature .metric').innerText(),/300,00/);
 assert.deepEqual(errors,[]);await browser.close();console.log('Optional Nature: OK');
})().catch(e=>{console.error(e);process.exit(1)});
