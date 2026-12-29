const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{createCanvas,Path2D}=require('@napi-rs/canvas'),{graph}=require('../engine/trace');
const w=100,h=80,ctx=createCanvas(w,h).getContext('2d'),sandbox={Path2D,ctx,Math,Map,Set,console};
vm.createContext(sandbox);for(const file of ['trace-ui.js','trace-cut.js'])vm.runInContext(fs.readFileSync(file,'utf8'),sandbox);
function test(ids,regionId,points,waypoints=[],expected=[]){
 const g=graph(ids,w,h,.2);sandbox.g=g;sandbox.regionId=regionId;sandbox.pts=points;sandbox.waypoints=waypoints;
 const result=vm.runInContext(`(()=>{
 const hits=pts.map(q=>{let best=Infinity,hit;g.paths.forEach((p,k)=>{if(p.left!==regionId&&p.right!==regionId)return;for(let i=0;i<p.nodes.length-(p.closed?0:1);i++){const a=p.nodes[i],b=p.nodes[(i+1)%p.nodes.length];for(let j=0;j<=100;j++){const t=Math.min(.999,Math.max(.001,j/100)),m=traceSplit(a,b,t).m,d=Math.hypot(m.x-q.x,m.y-q.y);if(d<best){best=d;hit={k,i,t}}}}});return hit});
 return cutGraph(g,regionId,hits[0],hits[1],waypoints,ctx)
 })()`,sandbox);
 sandbox.g=result.graph;
 for(const r of result.graph.regions)for(const ring of r.rings)for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],p=result.graph.paths[Math.abs(a)-1],q=result.graph.paths[Math.abs(b)-1];assert.equal(a>0?p.end:p.start,b>0?q.start:q.end,'closed graph ring')}
 for(const [x,y,expectedCount] of expected){sandbox.x=x;sandbox.y=y;assert.equal(vm.runInContext('g.regions.filter(r=>ctx.isPointInPath(cutRegionPath(g,r),x,y,"nonzero")).length',sandbox),expectedCount)}
 return result;
}
const ids=new Int32Array(w*h);
for(let y=5;y<75;y++)for(let x=5;x<95;x++)ids[y*w+x]=1;
for(let y=20;y<30;y++)for(let x=20;x<30;x++)ids[y*w+x]=0;
let r=test(ids,1,[{x:50,y:5},{x:50,y:75}],[{x:58,y:40}],[[10,10,1],[75,50,1],[25,25,0],[0,0,0]]);
assert.equal(r.graph.regions.length,2);assert.equal(r.graph.paths[r.seam].nodes.length,3);
for(let y=5;y<75;y++)for(let x=55;x<95;x++)ids[y*w+x]=2;
r=test(ids,1,[{x:5,y:40},{x:55,y:40}],[],[[15,15,1],[15,65,1],[75,40,1],[25,25,0]]);
assert.equal(r.graph.regions.length,3);
console.log('Pass: new divider across closed outline and shared boundary, hole preservation, region coverage and graph topology');
