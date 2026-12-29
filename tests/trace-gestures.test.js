const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{createCanvas,Path2D}=require('@napi-rs/canvas'),{graph}=require('../engine/trace');
const w=120,h=100,ids=new Int32Array(w*h);
for(let y=5;y<95;y++)for(let x=5;x<115;x++)ids[y*w+x]=x<60?1:2;
const el={checked:true,value:18},g=graph(ids,w,h,.2),history=[],messages=[];
let clock=0;
const sandbox={Path2D,Math,Map,Set,Uint8Array,active:{trace:g},mode:'traceMerge',drag:null,W:w,H:h,z:1,toView:p=>p,toImage:p=>p,near:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<8,newCanvas:createCanvas,$:()=>el,clone:x=>JSON.parse(JSON.stringify(x)),snap:()=>history.push(JSON.parse(JSON.stringify(sandbox.active.trace))),say:m=>messages.push(m),controls(){},draw(){},performance:{now:()=>clock},console};
vm.createContext(sandbox);for(const f of ['trace-ui.js','trace-cut.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);
const run=s=>vm.runInContext(s,sandbox);
function stroke(points){sandbox.pts=points;run('tracePointerDown({pointerId:1},pts[0],pts[0]); for(const p of pts.slice(1,-1))tracePointerMove(p);tracePointerUp(pts.at(-1),pts.at(-1));drag=null;')}
stroke([{x:20,y:45},{x:100,y:45}]);
assert.equal(run('traceShapes().size'),1);assert.equal(history.length,1);
sandbox.mode='traceAdd';
// No preselection; cut the merged part using a curved stroke beginning and ending outside.
run('traceSelected.clear()');
stroke([{x:0,y:28},{x:20,y:35},{x:40,y:49},{x:65,y:57},{x:90,y:51},{x:119,y:40}]);
assert.equal(run('traceShapes().size'),2,messages.join('; '));assert.equal(history.length,2);
assert.ok(run('active.trace.paths[tracePath].nodes.some(n=>Math.hypot(n.ix,n.iy)+Math.hypot(n.ox,n.oy)>1)'),'curved handles');
assert.notEqual(run('tracePartAt({x:60,y:15})'),run('tracePartAt({x:60,y:85})'));
assert.equal(run('tracePartAt({x:2,y:15})'),null);
// A short stroke fully inside must not cut or create history.
stroke([{x:20,y:70},{x:35,y:75}]);assert.equal(history.length,2);
sandbox.mode='traceEdit';
const seam=run('active.trace.paths.find(p=>p.left&&p.right)');
sandbox.pt={x:seam.nodes[1].x,y:seam.nodes[1].y};
clock=100;run('traceTap(pt)');clock=200;run('traceTap(pt)');assert.equal(history.length,3,'double tap deletes without extra undo');
// Tap a visible curve outside node radius; shape remains a cubic.
const a=seam.nodes[0],b=seam.nodes[1];sandbox.a=a;sandbox.b=b;
sandbox.pt=run('traceSplit(a,b,.5).m');clock=800;run('traceTap(pt)');assert.equal(history.length,4,'tap adds point');
console.log('Pass: scrub merge, draw across merged region without selection, smooth divider, no-op failed cut, double tap and point insert');
