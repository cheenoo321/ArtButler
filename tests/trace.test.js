const assert=require('node:assert/strict'),{traceParts,graph}=require('../engine/trace');
const w=160,h=120,rgba=new Uint8ClampedArray(w*h*4);
function pixel(x,y,r,g,b,a=255){rgba.set([r,g,b,a],(y*w+x)*4)}
for(let y=10;y<110;y++)for(let x=10;x<150;x++){
 const shade=x<80?195:155;pixel(x,y,shade,shade,shade);
 if(x>=78&&x<=82)pixel(x,y,25,25,25);
 // Dark one-sided shading edge and an enclosed tiny detail.
 if(x>100&&y>70)pixel(x,y,100,100,100);
 if((x===30||x===37)&&y>=30&&y<=37||(y===30||y===37)&&x>=30&&x<=37)pixel(x,y,30,30,30);
}
const g=traceParts(rgba,null,w,h,{minPct:1,tolerance:0.8,W:320,H:240});
assert.equal(g.regions.length,2,'small detail and shadow not separate; seam separates two large parts');
assert.ok(g.paths.some(p=>p.left&&p.right),'shared seam');
assert.ok(g.paths.every(p=>p.nodes.every(n=>n.x>=0&&n.x<=320&&n.y>=0&&n.y<=240)));
const hole=new Int32Array(25).fill(1);hole[12]=0;const hg=graph(hole,5,5,.2);assert.equal(hg.regions[0].rings.length,2);
for(let n=0;n<100;n++){const ids=Int32Array.from({length:100},()=>Math.floor(Math.random()*4));const g=graph(ids,10,10,.2);for(const r of g.regions)for(const ring of r.rings){for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],p=g.paths[Math.abs(a)-1],q=g.paths[Math.abs(b)-1];assert.equal(a>0?p.end:p.start,b>0?q.start:q.end)}}}
console.log('Pass: major seam, small detail suppression, shadow rejection, full-resolution coordinates, holes, shared ring topology');
