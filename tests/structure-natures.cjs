const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1280,height:1000}});
 const errors=[];page.on('pageerror', e=>errors.push(e.message));
 const html=fs.readFileSync('src/grist-widget.html','utf8');
 await page.route('https://budget.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
 await page.route('https://docs.getgrist.com/**',r=>r.fulfill({body:''}));
 await page.addInitScript(()=>{window.grist={ready(){},mapColumn(){},onOptions(){},onRecords(cb){window.receive=cb;}};});
 await page.goto('https://budget.test/');
 await page.evaluate(()=>window.receive([
 {gp:'GP A',structure:'Structure A',year:2025,nature:'PRS',program:'Programme A',theme:'T',amount:100},
 {gp:'GP B',structure:'Structure A',year:2026,nature:'FCT',program:'Programme B',theme:'T',amount:200},
 {gp:'GP A',structure:'Structure B',year:2025,nature:'INV',program:'Autre structure',theme:'T',amount:300},
 ]));
 await page.locator('[data-tab="structure"]').click();
 assert.deepEqual(await page.locator('#structure .legend button').allTextContents(),['Fonctionnement','Investissement','Personnel']);
 const bar=page.locator('#structure rect[role="button"]').first();
 assert.equal(await page.locator('#structure rect.bar[role="button"]').count(),0);
 await bar.click(); assert.equal(await page.locator('#zoom-dialog').isVisible(),false);
 await bar.dblclick();
 assert.match(await page.locator('#zoom-title').innerText(),/Structure : Structure A/);
 let detail=await page.locator('#zoom-plot').innerText();
 assert.match(detail,/Programme A/);assert.match(detail,/Programme B/);assert.doesNotMatch(detail,/Autre structure/);
 await page.locator('#close-zoom').click();
 await page.locator('#structure .legend button').filter({hasText:'Fonctionnement'}).click();
 await page.locator('#structure rect[role="button"]').last().dblclick();
 detail=await page.locator('#zoom-plot').innerText();assert.match(detail,/Programme A/);assert.doesNotMatch(detail,/Programme B/);
 await page.locator('#close-zoom').click();
 await page.locator('#structure [data-zoom]').click();
 await page.locator('#zoom-plot rect[role="button"]').last().press('Enter');
 assert.match(await page.locator('#zoom-title').innerText(),/Programmes — Structure/);
 await page.locator('#close-zoom').click();
 await page.locator('[data-tab="synthesis"]').click();
 assert.deepEqual(await page.locator('#synthesis-structure-legend button').allTextContents(),['GP A','GP B']);
 await page.locator('[data-tab="annualGp"]').click();
 const segment=page.locator('#annual-gp rect.bar').first();await segment.click();await segment.click();
 assert.match(await page.locator('#zoom-title').innerText(),/Programmes — GP/);
 await page.locator('#close-zoom').click();
 await page.locator('[data-tab="structure"]').click();
 await page.locator('#structure .legend button').filter({hasText:'Fonctionnement'}).click();
 await page.screenshot({path:'/workspace/structure-natures.png',fullPage:true});
 assert.deepEqual(errors,[]);await browser.close();console.log('Structure natures: OK');
})().catch(e=>{console.error(e);process.exit(1)});
