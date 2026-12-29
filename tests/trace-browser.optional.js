const assert=require('node:assert/strict'),{chromium}=require('playwright'),{graph}=require('../engine/trace'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});try{
const page=await browser.newPage({viewport:{width:1200,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(path.resolve('parts.html')).href);
const W=120,H=100,ids=new Int32Array(W*H);for(let y=5;y<95;y++)for(let x=5;x<115;x++)ids[y*W+x]=x<60?1:2;
const g=graph(ids,W,H,.2);
await page.evaluate(({g,W:w,H:h})=>{W=w;H=h;z=4;ox=20;oy=20;active={id:1,settings:defaults(),trace:g};controls();draw()},{g,W,H});
await page.click('#traceMerge');assert.equal(await page.locator('#traceMerge').getAttribute('aria-pressed'),'true');
const box=await page.locator('#paper').boundingBox();const view=(x,y)=>[box.x+20+4*x,box.y+20+4*y];await page.mouse.move(...view(20,50));await page.mouse.down();await page.mouse.move(...view(100,50),{steps:12});await page.mouse.up();
assert.equal(await page.evaluate(()=>traceShapes().size),1);
await page.click('#traceAdd');assert.equal(await page.locator('#traceMerge').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#traceAdd').getAttribute('aria-pressed'),'true');
await page.mouse.move(...view(0,30));await page.mouse.down();for(const p of [[25,35],[50,50],[85,44],[119,30]])await page.mouse.move(...view(...p),{steps:5});await page.mouse.up();
assert.equal(await page.evaluate(()=>traceShapes().size),2);
await page.click('#traceAdd');assert.equal(await page.evaluate(()=>mode),'idle');assert.equal(await page.locator('#traceAdd').getAttribute('aria-pressed'),'false');
await page.click('#traceErase');assert.equal(await page.locator('#traceErase').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#traceEraserSizeLabel').isVisible(),true);
await page.click('#traceEdit');assert.equal(await page.locator('#traceErase').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#traceEraserSizeLabel').isVisible(),false);
assert.deepEqual(errors,[]);console.log('Pass: real Chromium UI, direct scrub and divide gestures, exclusive mode highlighting and toggle off');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
