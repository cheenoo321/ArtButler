const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{createCanvas,Path2D}=require('@napi-rs/canvas'),{graph}=require('../engine/trace');
const w=120,h=100,ids=new Int32Array(w*h);for(let y=5;y<95;y++)for(let x=5;x<115;x++)ids[y*w+x]=x<60?1:2;
const ctx=createCanvas(w,h).getContext('2d'),s={Path2D,ctx,Math,Map,Set,console,g:graph(ids,w,h,.2)};vm.createContext(s);for(const f of ['trace-ui.js','trace-cut.js','trace-network.js'])vm.runInContext(fs.readFileSync(f,'utf8'),s);
const run=x=>vm.runInContext(x,s);function line(a,b){s.a=a;s.b=b;run('g=netAdd(g,[[a,a,b,b]],ctx)')}
function count(n){assert.equal(run('g.regions.length'),n)}
function coverage(x,y){s.x=x;s.y=y;return run('g.regions.filter(r=>ctx.isPointInPath(cutRegionPath(g,r),x,y)).length')}
line({x:15,y:20},{x:40,y:20});count(2);
line({x:40,y:20},{x:40,y:40});count(2);line({x:40,y:40},{x:15,y:40});count(2);line({x:15,y:40},{x:15,y:20});count(3);
assert.equal(coverage(25,25),1);assert.equal(coverage(10,10),1);
line({x:45,y:55},{x:85,y:55});count(3);line({x:85,y:55},{x:85,y:80});count(3);line({x:85,y:80},{x:45,y:80});count(4);line({x:45,y:80},{x:45,y:55});count(5);
assert.equal(coverage(55,65),1);assert.equal(coverage(65,65),1);assert.equal(coverage(2,2),0);
console.log('Pass: dangling paths, interior loop, crossing two parts, coverage and shared intersections');
// A second stroke exactly over a straight boundary must not add a duplicate region.
line({x:45,y:55},{x:60,y:55});count(5);
// Curved loop, built with four cubic segments, crossing the original center seam.
s.g=graph(ids,w,h,.2);
run(`(()=>{const k=.55228475,r=25,c={x:60,y:48},a={x:85,y:48},b={x:60,y:73},d={x:35,y:48},e={x:60,y:23};for(const C of [[a,{x:85,y:48+k*r},{x:60+k*r,y:73},b],[b,{x:60-k*r,y:73},{x:35,y:48+k*r},d],[d,{x:35,y:48-k*r},{x:60-k*r,y:23},e],[e,{x:60+k*r,y:23},{x:85,y:48-k*r},a]])g=netAdd(g,[C],ctx)})()`);count(4);
assert.equal(coverage(50,48),1);assert.equal(coverage(70,48),1);assert.equal(coverage(10,10),1);
console.log('Pass: coincident boundary deduplication and four-cubic circle across two parts');
// Weld a dangling vector endpoint to an existing boundary anchor.
s.g=graph(ids,w,h,.2);
line({x:18,y:18},{x:40,y:40});
line({x:42,y:40},{x:50,y:65});
run(`(()=>{const p=g.paths.find(p=>p.open&&p.nodes.some(n=>Math.abs(n.x-40)<.1&&Math.abs(n.y-40)<.1));const n=p.nodes.find(n=>Math.abs(n.x-40)<.1&&Math.abs(n.y-40)<.1);n.x=42;n.y=40;g=netAdd(g,[],ctx,{x:42,y:40})})()`);
assert.equal(run('g.paths.filter(p=>p.open).length'),1);
assert.ok(run('g.paths.find(p=>p.open).nodes.length>=3'));
console.log('Pass: welded open endpoints become one editable connected vector');
// An empty manual network does not require an automatic trace.
s.g={manual:true,paths:[],regions:[]};
line({x:10,y:10},{x:50,y:10});count(0);
line({x:50,y:10},{x:50,y:40});count(0);
line({x:50,y:40},{x:10,y:40});count(0);
line({x:10,y:40},{x:10,y:10});count(1);
assert.equal(coverage(25,25),1);assert.equal(coverage(2,2),0);
line({x:10,y:25},{x:50,y:25});count(2);
assert.equal(coverage(30,15),1);assert.equal(coverage(30,35),1);
line({x:80,y:10},{x:100,y:10});line({x:100,y:10},{x:100,y:40});line({x:100,y:40},{x:80,y:40});line({x:80,y:40},{x:80,y:10});count(3);
assert.equal(coverage(90,25),1);
s.auto=graph(ids,w,h,.2);
run('g=netAdd(auto,g.paths.flatMap(netPathCurves),ctx,null,g)');
assert.equal(coverage(25,15),1);assert.equal(coverage(25,35),1);assert.equal(coverage(90,25),1);assert.equal(coverage(65,65),1);assert.equal(coverage(2,2),0);
count(5);
console.log('Pass: standalone open and closed paths, independent regions, splitting, and combining with auto trace');
