const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1280,height:900}}),errors=[];
 context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
 await context.route('https://budget.test/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('src/grist-widget.html','utf8')}));
 await context.route('https://docs.getgrist.com/**',r=>r.fulfill({body:''}));
 await context.addInitScript(()=>window.grist={ready(){window.gristReadyCalled=true;},mapColumn(){},onOptions(){},onRecords(cb){window.receive=cb;}});
 const source=await context.newPage();await source.goto('https://budget.test/');
 const data=[{theme:'Recherche',program:'Programme A',structure:'Département A',amount:100},{theme:'Innovation',program:'Programme B',structure:'Département B',amount:200}].map(row=>({...row,year:2025,nature:'PRS',gp:'GP'}));
 await source.evaluate(rows=>receive(rows),data);await source.locator('[data-tab="themeTotal"]').click();await source.locator('[data-radial="themeTotal"]').click();
 const waiting=source.waitForEvent('popup');await source.locator('#open-standalone').click();const popup=await waiting;
 await popup.locator('#theme-total g[role="img"]').first().waitFor();
 assert.equal(await popup.evaluate(()=>window.gristReadyCalled),undefined);
 assert.equal(await popup.locator('.tabs').isVisible(),false);assert.equal(await popup.locator('#open-mapping').isVisible(),false);
 assert.match(await popup.locator('#standalone-title').innerText(),/Total par thématique/);
 assert.match(await popup.locator('#theme-total .metric').innerText(),/300,00/);
 const saved=await source.evaluate(()=>localStorage.getItem('atterrissage-gp-filters-v1:/'));
 await popup.locator('#theme-total .legend').getByRole('button',{name:'Innovation',exact:true}).click();
 assert.match(await popup.locator('#theme-total .metric').innerText(),/100,00/);
 assert.match(await source.locator('#theme-total .metric').innerText(),/300,00/);
 assert.equal(await source.evaluate(()=>localStorage.getItem('atterrissage-gp-filters-v1:/')),saved);
 await source.evaluate(rows=>receive(rows),data.map(row=>({...row,amount:row.amount*2})));
 await popup.waitForFunction(()=>document.querySelector('#theme-total .metric').textContent.includes('200,00'));
 assert.equal(await popup.locator('#theme-total .legend').getByRole('button',{name:'Innovation',exact:true}).getAttribute('aria-pressed'),'false');
 // The source is not an allowed sender without the matching one-use window token.
 const token=new URL(popup.url()).searchParams.get('standalone');
 await source.evaluate(({token})=>{window.postMessage({type:'budget-standalone-ready',token},location.origin);},{token});
 await popup.locator('#standalone-fullscreen').click();
 await popup.waitForFunction(()=>!!document.fullscreenElement||document.querySelector('#standalone-message').textContent.length>0);
 assert.equal(await popup.evaluate(()=>!!document.fullscreenElement),true,'Standalone page enters real browser fullscreen');
 if(await popup.evaluate(()=>!!document.fullscreenElement)){await popup.locator('#standalone-fullscreen').click();await popup.waitForFunction(()=>!document.fullscreenElement);}
 await popup.screenshot({path:'/workspace/standalone-chart.png'});
 // An open analysis is preserved as the autonomous content.
 await source.locator('[data-tab="synthesis"]').click();await source.locator('#open-dispersion').click();
 const waitingAnalysis=source.waitForEvent('popup');await source.locator('#zoom-standalone').click();const analysis=await waitingAnalysis;
 await analysis.locator('#coverage-diffusion-scatter').waitFor();assert.equal(await analysis.locator('#zoom-dialog').isVisible(),true);
 assert.match(await analysis.locator('#zoom-title').innerText(),/Budget et diffusion/);
 await popup.reload();await popup.locator('#theme-total g[role="img"]').first().waitFor();
 // Closing the source leaves a usable snapshot in each autonomous window.
 await source.close();await popup.locator('#standalone-refresh').click();
 assert.match(await popup.locator('#standalone-message').innerText(),/fermé/);
 await popup.locator('#theme-total .legend').getByRole('button',{name:'Innovation',exact:true}).click();
 assert.ok(await popup.locator('#theme-total g[role="img"]').count()>0);
 // The source can be an embedded custom widget on a different Grist origin.
 await context.route('https://grist.test/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Cadre Grist</h1><iframe src="https://budget.test/" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" style="width:100%;height:800px"></iframe>'}));
 const host=await context.newPage();await host.goto('https://grist.test/');const frame=host.frames().find(frame=>frame.url().startsWith('https://budget.test/'));
 await frame.waitForFunction(()=>typeof window.receive==='function');await frame.evaluate(rows=>receive(rows),data);
 const waitEmbedded=host.waitForEvent('popup');await frame.locator('#open-standalone').click();const embedded=await waitEmbedded;
 await embedded.locator('#standalone-connection').filter({hasText:'Données reçues'}).waitFor();
 assert.equal(await embedded.getByRole('heading',{name:'Cadre Grist'}).count(),0);assert.equal(await embedded.locator('iframe').count(),0);
 await embedded.close();await frame.evaluate(()=>window.open=()=>null);await frame.locator('#open-standalone').click();
 assert.equal(await frame.locator('#standalone-popup-status').isVisible(),true);
 assert.deepEqual(errors,[]);await browser.close();console.log('Standalone: OK');
})().catch(error=>{console.error(error);process.exit(1)});
