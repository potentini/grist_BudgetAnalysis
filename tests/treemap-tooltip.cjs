const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://budget.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('src/grist-widget.html','utf8')}));
 await page.route('https://docs.getgrist.com/**',r=>r.fulfill({body:''}));
 await page.addInitScript(()=>window.grist={ready(){},mapColumn(){},onOptions(){},onRecords(cb){window.receive=cb;}});
 await page.goto('https://budget.test/');
 const rows=[['Recherche','Programme A',100,2025],['Recherche','Programme B',50,2025],['Recherche','Annulation',-20,2025],['Innovation','Programme C',200,2025],['Recherche','Programme A',30,2026]].map(([theme,program,amount,year])=>({theme,program,amount,year,gp:'GP',structure:'Structure',nature:'PRS'}));
 await page.evaluate(rows=>receive(rows),rows);await page.locator('[data-tab="themeTotal"]').click();
 const tile=root=>page.locator(root+' rect[role="img"]').filter({has:page.locator('title',{hasText:'Programme A'})});
 async function verify(root,amount,themeTotal,total){
  const target=tile(root);await target.hover();
  const lines=await page.locator('#tooltip .tooltip-row').allTextContents();assert.equal(lines.length,3);assert.match(lines[0],new RegExp('^Programme A'+amount+',00'));assert.match(lines[1],new RegExp('^Recherche'+themeTotal+',00'));assert.match(lines[2],new RegExp('^Total de toutes les thématiques'+total+',00'));
  await page.mouse.move(0,0);await target.focus();assert.equal(await page.locator('#tooltip').isVisible(),true);await target.click();assert.equal(await page.locator('#tooltip .tooltip-row').count(),3);
 }
 await verify('#theme-total',130,160,360);
 await page.locator('#theme-total [data-zoom]').click();await verify('#zoom-plot',130,160,360);
 await page.locator('#zoom-legend button').filter({hasText:'Innovation'}).click();await verify('#zoom-plot',130,160,160);
 // Isolate from the heading and restore the pre-existing subset in zoom.
 await page.locator('#zoom-plot rect[data-theme="Recherche"]').dblclick({position:{x:10,y:10}});
 await page.locator('#zoom-restore-themes').click();assert.equal(await page.locator('#zoom-legend button[aria-pressed="true"]').count(),1);
 await page.locator('#zoom-legend button').filter({hasText:'Innovation'}).click();await verify('#zoom-plot',130,160,360);await page.locator('#close-zoom').click();
 // The hierarchy amounts follow period filters, including negative nets in the parent and total.
 await page.locator('[data-filter-view="themeTotal"] [data-filter="years"] summary').click();
 await page.locator('[data-filter-view="themeTotal"] [data-filter="years"] input[value="2026"]').uncheck();await verify('#theme-total',100,130,330);
 // Repeated isolation/restoration preserves all currently selected themes.
 for(let i=0;i<2;i++){await tile('#theme-total').dblclick();await page.locator('#restore-themes').click();assert.equal(await page.locator('#theme-total .legend button[aria-pressed="true"]').count(),2);}
 assert.deepEqual(errors,[]);await browser.close();console.log('Treemap tooltip: OK');
})().catch(e=>{console.error(e);process.exit(1)});
