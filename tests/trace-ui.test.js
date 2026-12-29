// Integration test for real Canvas Path2D geometry; optional @napi-rs/canvas dependency.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{createCanvas,Path2D}=require('@napi-rs/canvas'),{graph}=require('../engine/trace');
const w=100,h=80,ids=new Int32Array(w*h);
for(let y=5;y<75;y++)for(let x=5;x<95;x++)ids[y*w+x]=x<50?1:2;
for(let y=20;y<30;y++)for(let x=20;x<30;x++)ids[y*w+x]=0;
const g=graph(ids,w,h,.25),c=createCanvas(w,h),ctx=c.getContext('2d');
const el={classList:{remove(){},toggle(){}},value:28,checked:true};
const sandbox={Path2D,Map,Set,Math,active:{trace:g},$:()=>el,ctx,mode:'traceSelect',z:1,console};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('../trace-ui.js'),'utf8'),sandbox);
const shapes=vm.runInContext('traceShapes()',sandbox);
assert.equal(shapes.size,2);assert.equal(ctx.isPointInPath(shapes.get(1),10,10,'nonzero'),true);assert.equal(ctx.isPointInPath(shapes.get(1),25,25,'nonzero'),false);assert.equal(ctx.isPointInPath(shapes.get(2),75,25,'nonzero'),true);
vm.runInContext('active.trace.regions.forEach(r=>r.group=1);traceCache=null;',sandbox);
const merged=vm.runInContext('traceShapes().get(1)',sandbox);assert.equal(ctx.isPointInPath(merged,10,10),true);assert.equal(ctx.isPointInPath(merged,75,25),true);assert.equal(ctx.isPointInPath(merged,25,25),false);
ctx.save();ctx.clip(merged);ctx.fillStyle='red';ctx.fillRect(0,0,w,h);ctx.restore();
assert.equal(ctx.getImageData(0,0,1,1).data[3],0);assert.equal(ctx.getImageData(10,10,1,1).data[3],255);
console.log('Pass: rendered part masks, shared merge, transparent hole and full-canvas clipping');
