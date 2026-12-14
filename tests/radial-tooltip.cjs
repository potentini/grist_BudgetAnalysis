const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:1100}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://budget.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('src/grist-widget.html','utf8')}));
 await page.route('https://docs.getgrist.com/**',r=>r.fulfill({body:''}));
 await page.addInitScript(()=>window.grist={ready(){},mapColumn(){},onOptions(){},onRecords(cb){window.receive=cb;}});
 await page.goto('https://budget.test/');

 const data=[
 {theme:'Recherche',program:'Programme A',structure:'Département A',amount:100},
 {theme:'Recherche',program:'Programme B',structure:'Département B',amount:50},
 {theme:'Innovation',program:'Programme C',structure:'Département A',amount:200},
 {theme:'Recherche',program:'Ajustement',structure:'Département A',amount:-10},
 ].map(row=>({...row,year:2025,nature:'PRS',gp:'GP'}));
 await page.evaluate(rows=>receive(rows),data);
 async function checkTooltip(leaf,label,amount,themeTotal,total,method){
   if(method==='focus')await leaf.focus();else if(method==='click')await leaf.click();else await leaf.hover();
   const rows=page.locator('#tooltip > .tooltip-row');assert.equal(await rows.count(),3);
   const expected=[[label,amount],['Recherche',themeTotal],['Total de toutes les thématiques',total]];
   for(let i=0;i<3;i++){
     assert.equal(await rows.nth(i).locator(':scope > *').first().innerText(),expected[i][0]);
     assert.equal((await rows.nth(i).locator(':scope > *').last().innerText()).replace(/\s/g,''),expected[i][1]);
   }
 }
 for(const [key,section,label,amount] of [['themeTotal','#theme-total','Programme A','100,00€'],['structure','#structure','Département A','90,00€']]){
   await page.locator(`[data-tab="${key}"]`).click();await page.locator(`[data-radial="${key}"]`).click();
   // Accessible labels include the branch name; visible first tooltip row must not.
   const leaf=page.locator(`${section} g[aria-label^="Recherche — ${label} :"]`);
   await checkTooltip(leaf,label,amount,'140,00€','340,00€','hover');
   await page.locator(`${section} [data-zoom]`).click();
   await checkTooltip(page.locator(`#zoom-plot g[aria-label^="Recherche — ${label} :"]`),label,amount,'140,00€','340,00€','focus');
   await page.locator('#close-zoom').click();
   // Excluding Innovation updates the grand total, not the Recherche subtotal.
   await page.locator(`${section} .legend`).getByRole('button',{name:'Innovation',exact:true}).click();
   await checkTooltip(page.locator(`${section} g[aria-label^="Recherche — ${label} :"]`),label,amount,'140,00€','140,00€','click');
   await page.locator(`${section} .legend`).getByRole('button',{name:'Innovation',exact:true}).click();
 }
 await page.locator('#structure g[aria-label^="Recherche — Département A :"]').focus();
 await page.screenshot({path:'/workspace/radial-tooltip.png'});
 assert.deepEqual(errors,[]);await browser.close();console.log('Radial tooltip: OK');
})().catch(e=>{console.error(e);process.exit(1)});
