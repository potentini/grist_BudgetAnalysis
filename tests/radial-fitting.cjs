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

 const data=Array.from({length:160},(_,i)=>({gp:'GP',program:'Programme de recherche interdisciplinaire numéro '+i,theme:'Thématique de recherche numéro '+(i%8),structure:'Département de recherche numéro '+i,year:2025,nature:'PRS',amount:100+i}));
 await page.evaluate(rows=>receive(rows),data);
 const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 async function check(selector,zoom){
   await settle();const layout=await page.locator(selector).evaluate(svg=>{
     const rect=svg.getBoundingClientRect(),plot=svg.parentElement,box=plot.getBoundingClientRect(),v=svg.viewBox.baseVal,b=svg.getBBox();
     return{w:rect.width,h:rect.height,top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right,pw:plot.clientWidth,ph:plot.clientHeight,scrollW:plot.scrollWidth,scrollH:plot.scrollHeight,wh:innerHeight,ww:innerWidth,view:[v.x,v.y,v.width,v.height],bounds:[b.x,b.y,b.width,b.height],ratio:v.width/v.height,contained:b.x>=v.x-1&&b.y>=v.y-1&&b.x+b.width<=v.x+v.width+1&&b.y+b.height<=v.y+v.height+1};
   });
   assert.ok(layout.w>0&&layout.h>0);
   assert.ok(layout.w<=layout.ww+1&&layout.h<=layout.wh+1,'Diagram fits viewport dimensions');
   assert.ok(layout.right<=layout.ww+1&&layout.left>=-1,'No horizontal overflow');
   assert.ok(layout.contained,'Labels and bars are included in viewBox '+JSON.stringify(layout));
   assert.ok(Math.abs(layout.w/layout.h-layout.ratio)<.05,'Aspect ratio preserved');
   assert.ok(layout.scrollW<=layout.pw+1&&layout.scrollH<=layout.ph+1,'No internal plot scrolling');
   assert.ok(layout.bottom<=layout.wh+1,'Whole diagram visible vertically');
   if(zoom)assert.ok(Math.abs(layout.w-layout.pw)<2||Math.abs(layout.h-layout.ph)<2,'Maximal scale within zoom area');
 }
 for(const viewport of [{width:1280,height:900},{width:768,height:1024},{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(viewport);await settle();
   for(const [key,section] of [['themeTotal','#theme-total'],['structure','#structure']]){
     await page.locator(`[data-tab="${key}"]`).click();
     const toggle=page.locator(`[data-radial="${key}"]`);if(await toggle.getAttribute('aria-pressed')==='false')await toggle.click();
     const selector=section+' svg[data-radial-fit]';await page.locator(selector).scrollIntoViewIfNeeded();await check(selector,false);
     await page.locator(`${section} [data-zoom]`).click();await check('#zoom-plot svg[data-radial-fit]',true);
     await page.setViewportSize({width:viewport.width,height:Math.max(300,viewport.height-70)});await check('#zoom-plot svg[data-radial-fit]',true);
     await page.locator('#close-zoom').click();await page.setViewportSize(viewport);await settle();
   }
 }
 await page.locator('#structure [data-zoom]').click();await settle();await page.screenshot({path:'/workspace/radial-fitted.png'});
 assert.deepEqual(errors,[]);await browser.close();console.log('Radial fitting: OK');
})().catch(e=>{console.error(e);process.exit(1)});
