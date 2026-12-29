const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{createCanvas,Path2D}=require('@napi-rs/canvas'),{graph}=require('../engine/trace');
const w=120,h=100,ids=new Int32Array(w*h);
for(let y=5;y<95;y++)for(let x=5;x<115;x++)ids[y*w+x]=x<60?1:2;
const el={checked:true,value:18},g=graph(ids,w,h,.2),history=[],messages=[];
let clock=0;
const sandbox={Path2D,Math,Map,Set,Uint8Array,active:{trace:g},mode:'traceMerge',drag:null,W:w,H:h,z:1,toView:p=>p,toImage:p=>p,near:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<8,newCanvas:createCanvas,$:()=>el,clone:x=>JSON.parse(JSON.stringify(x)),snap:()=>history.push(JSON.parse(JSON.stringify(sandbox.active.trace))),say:m=>messages.push(m),controls(){},draw(){},performance:{now:()=>clock},console};
vm.createContext(sandbox);for(const f of ['trace-ui.js','trace-cut.js','trace-network.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);
const run=s=>vm.runInContext(s,sandbox);
function stroke(points){sandbox.pts=points;run('tracePointerDown({pointerId:1},pts[0],pts[0]); for(const p of pts.slice(1,-1))tracePointerMove(p);tracePointerUp(pts.at(-1),pts.at(-1));drag=null;')}
stroke([{x:20,y:45},{x:100,y:45}]);
assert.equal(run('traceShapes().size'),1);assert.equal(history.length,1);
sandbox.mode='traceAdd';run('traceSelected.clear()');
function tap(x,y,hx=0,hy=0){stroke([{x,y},{x:x+hx,y:y+hy}])}
tap(5,30);tap(55,45,8,4);assert.equal(run('traceShapes().size'),1);tap(115,35);
assert.equal(run('traceShapes().size'),2,messages.join('; '));
assert.ok(run('active.trace.paths.some(p=>p.left&&p.right&&p.nodes.some(n=>Math.hypot(n.ix,n.iy)+Math.hypot(n.ox,n.oy)>1))'),'curved handles');
assert.notEqual(run('tracePartAt({x:60,y:15})'),run('tracePartAt({x:60,y:85})'));
assert.equal(run('tracePartAt({x:2,y:15})'),null);
assert.equal(run('penAnchor'),null,'contact finishes pen chain');
console.log('Pass: scrub merge, tap-drag vector chain, open line persists, connected Bézier split, no preselection');
sandbox.active={trace:null,nodes:[]};sandbox.nodes=[];sandbox.loading=false;sandbox.exporting=false;sandbox.mode='idle';sandbox.setMode=m=>{sandbox.mode=m;run('penAnchor=null')};
run('traceReset();startDivider()');
assert.equal(sandbox.mode,'traceAdd');assert.equal(run('active.trace.manual'),true);
tap(20,20);tap(80,20);tap(80,75);assert.equal(run('traceShapes().size'),0);tap(20,75);tap(20,20);
assert.equal(run('traceShapes().size'),1);assert.notEqual(run('tracePartAt({x:50,y:45})'),null);
assert.equal(run('tracePartAt({x:5,y:5})'),null);
sandbox.active={trace:null,nodes:[]};sandbox.nodes=[{x:20,y:20,hx:0,hy:0},{x:80,y:20,hx:0,hy:0},{x:80,y:75,hx:0,hy:0},{x:20,y:75,hx:0,hy:0}];sandbox.mode='idle';
run('traceReset();startDivider()');assert.equal(run('traceShapes().size'),1);assert.equal(sandbox.nodes.length,0);assert.equal(run('active.nodes.length'),0);
console.log('Pass: standalone pen activation, close-to-extract gesture and legacy path migration');
