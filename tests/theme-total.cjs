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
 const data=[['Recherche à impact','GPR BRAIN',600],['Recherche à impact','GPR LIGHT',200],['Contributions','Contributions UB',300],['Fonds','Fonds développement',100]].map(([theme,program,amount],i)=>({theme,program,amount,year:i===1?2026:2025,gp:'GP',structure:'Structure',nature:'PRS'}));
 await page.evaluate(rows=>receive(rows),data);
 await page.locator('[data-tab="theme"]').click();
 const colors=await page.locator('#theme .legend .swatch').evaluateAll(nodes=>nodes.map(node=>node.style.background));
 await page.locator('[data-tab="themeTotal"]').click();
 assert.match(await page.locator('#theme-total .metric').innerText(),/1.?200,00/);
 assert.deepEqual(await page.locator('#theme-total .legend .swatch').evaluateAll(nodes=>nodes.map(node=>node.style.background)),colors);
 const tiles=page.locator('#theme-total rect[role="img"]');assert.equal(await tiles.count(),4);
 const areas=await tiles.evaluateAll(nodes=>nodes.map(n=>({label:n.getAttribute('aria-label'),area:Number(n.getAttribute('width'))*Number(n.getAttribute('height'))})));
 assert.ok(Math.abs(areas.find(x=>x.label.includes('GPR BRAIN')).area/areas.find(x=>x.label.includes('GPR LIGHT')).area-3)<.001);
 await tiles.first().hover();assert.equal(await page.locator('#tooltip').isVisible(),true);
 await page.locator('#theme-total [data-zoom]').click();assert.equal(await page.locator('#zoom-plot rect[role="img"]').count(),4);assert.match(await page.locator('#zoom-title').innerText(),/1.?200,00/);
 await page.locator('#zoom-legend button').filter({hasText:'Fonds'}).click();assert.equal(await page.locator('#zoom-plot rect[role="img"]').count(),3);
 await page.locator('#close-zoom').click();assert.match(await page.locator('#theme-total .metric').innerText(),/1.?100,00/);
 await page.locator('[data-tab="theme"]').click();assert.equal(await page.locator('#theme .legend button[aria-pressed="true"]').count(),3);
 await page.locator('[data-tab="themeTotal"]').click();
 await page.reload();await page.evaluate(rows=>receive(rows),data);await page.locator('[data-tab="themeTotal"]').click();assert.match(await page.locator('#theme-total .metric').innerText(),/1.?100,00/);
 await page.locator('#theme-total .legend button').filter({hasText:'Fonds'}).click();
 await page.mouse.move(0,0);
 await page.screenshot({path:'/workspace/total-thematique.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('#theme-total rect[role="img"]').count(),4);
 // Isolation from a program tile applies to the whole theme and can be undone.
 await page.locator('#theme-total rect[role="img"]').first().dblclick();
 assert.equal(await page.locator('#theme-total .legend button[aria-pressed="true"]').count(),1);
 await page.locator('#restore-themes').click();
 assert.equal(await page.locator('#theme-total .legend button[aria-pressed="true"]').count(),3);
 // Restoring an isolation saved before a source/theme-label change must not deselect everything.
 await page.locator('#theme-total rect[role="img"]').first().dblclick();
 const renamed=data.map(row=>({...row,theme:row.theme+' nouvelle'}));
 await page.evaluate(rows=>receive(rows),renamed);
 await page.reload();await page.evaluate(rows=>receive(rows),renamed);
 await page.locator('#restore-themes').click();
 assert.equal(await page.locator('#theme-total .legend button[aria-pressed="true"]').count(),3,'Restore uses current themes when saved labels no longer exist');
 await page.evaluate(rows=>receive(rows),data);await page.getByRole('button',{name:'Tout sélectionner (sauf années)',exact:true}).click();
 await page.setViewportSize({width:1280,height:1100});
 await page.locator('[data-radial="themeTotal"]').click();
 assert.equal(await page.locator('#theme-total g[role="img"]').count(),4);
 const compact=await page.locator('#theme-total .plot svg').evaluate(svg=>{
   const circles=[...svg.querySelectorAll('circle')];
   const headings=[...svg.querySelectorAll('g:not([role]) text')];
   return {width:svg.getBoundingClientRect().width,clear:headings.every(label=>{
     const box=label.getBBox(),inverse=label.getCTM().inverse();
     return circles.every(circle=>{const point=new DOMPoint(Number(circle.getAttribute('cx')),Number(circle.getAttribute('cy'))).matrixTransform(inverse);
       const dx=Math.max(box.x-point.x,0,point.x-box.x-box.width),dy=Math.max(box.y-point.y,0,point.y-box.y-box.height);
       return Math.hypot(dx,dy)>Number(circle.getAttribute('r'));
     });
   })};
 });
 assert.ok(compact.width<760,'Sparse radial diagram no longer fills a fixed large square');
 assert.ok(compact.clear,'Theme labels stay clear of branch points');

 const radialLabels=await page.locator('#theme-total g[role="img"]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')));
 assert.match(radialLabels[0],/GPR BRAIN/);assert.match(radialLabels[1],/GPR LIGHT/);
 assert.match(radialLabels[2],/Contributions UB/);
 assert.match(await page.locator('#theme-total g[role="img"]').first().getAttribute('transform'),/rotate\(-180\)/);
 await page.locator('#theme-total [data-zoom]').click();
 assert.equal(await page.locator('#zoom-plot g[role="img"]').count(),4);
 await page.locator('#close-zoom').click();
 await page.mouse.move(0,0);
 await page.screenshot({path:'/workspace/budget-radial-programmes.png',fullPage:true});
 await page.locator('[data-tab="structure"]').click();
 await page.locator('[data-radial="structure"]').click();
 await page.evaluate(rows=>receive(rows),[...data,{...data[0],structure:'Structure B',amount:900}]);
 await page.getByRole('button',{name:'Tout sélectionner (sauf années)',exact:true}).click();
 const structureLabels=await page.locator('#structure g[role="img"]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label')));
 assert.match(structureLabels[0],/Recherche à impact — Structure B/);
 assert.match(structureLabels[1],/Recherche à impact — Structure/);
 assert.equal(structureLabels.length,4);
 await page.evaluate(rows=>receive(rows),data);
 assert.equal(await page.locator('#structure g[role="img"]').count(),3);
 await page.locator('#structure [data-zoom]').click();
 assert.equal(await page.locator('#zoom-plot g[role="img"]').count(),3);
 await page.locator('#close-zoom').click();
 await page.locator('[data-radial="structure"]').click();
 await page.locator('[data-tab="themeTotal"]').click();
 await page.locator('[data-radial="themeTotal"]').click();
 // Both radial views wrap theme headings and outer labels, also in zoom.
 const longData=data.map((row,i)=>({...row,theme:'Recherche interdisciplinaire et exploratoire à impact',program:row.program+' programme interdisciplinaire de recherche',structure:'Structure organisationnelle de recherche '+(i%2)}));
 await page.evaluate(rows=>receive(rows),longData);
 await page.getByRole('button',{name:'Tout sélectionner (sauf années)',exact:true}).click();
 for(const [key,section] of [['themeTotal','#theme-total'],['structure','#structure']]){
   await page.locator(`[data-tab="${key}"]`).click();await page.locator(`[data-radial="${key}"]`).click();
   assert.equal(await page.locator(`${section} .plot g:not([role]) text tspan`).count(),2);
   assert.equal(await page.locator(`${section} g[role="img"]`).first().locator('text tspan').count(),2);
   const leaf=page.locator(`${section} g[role="img"]`).first();assert.match(await leaf.getAttribute('aria-label'),/recherche/);
   await page.locator(`${section} [data-zoom]`).click();
   assert.equal(await page.locator('#zoom-plot g[role="img"]').first().locator('text tspan').count(),2);
   await page.locator('#close-zoom').click();await page.locator(`[data-radial="${key}"]`).click();
 }
 await page.locator('[data-tab="themeTotal"]').click();
 // No records and negative net amounts must not break the treemap.
 await page.evaluate(rows=>receive(rows),data.map(row=>({...row,amount:-row.amount})));
 assert.match(await page.locator('#theme-total .plot').innerText(),/Aucune donnée positive/);
 assert.deepEqual(errors,[]);await browser.close();console.log('Theme total: OK');
})().catch(e=>{console.error(e);process.exit(1)});
