// Split one region into two while retaining its exact cubic boundaries.
// The graph is copied by the caller, so failed cuts never change the artwork or trace.
function cutNode(x,y){return {x,y,ix:0,iy:0,ox:0,oy:0}}
function cutRingPath(g,ring){const p=new Path2D();ring.forEach((r,i)=>appendTracePath(p,g.paths[Math.abs(r)-1],r<0,i===0));p.closePath();return p}
function cutRegionPath(g,r){const p=new Path2D();for(const ring of r.rings){ring.forEach((v,i)=>appendTracePath(p,g.paths[Math.abs(v)-1],v<0,i===0));p.closePath()}return p}
function cutRingArea(g,ring){let points=[];for(const ref of ring){const p=g.paths[Math.abs(ref)-1],ns=ref>0?p.nodes:[...p.nodes].reverse();for(let j=0;j<ns.length-(p.closed?0:1);j++){const a=ns[j],b=ns[(j+1)%ns.length];for(let t=0;t<1;t+=.1){const u=1-t;points.push({x:u*u*u*a.x+3*u*u*t*(a.x+(ref>0?a.ox:a.ix))+3*u*t*t*(b.x+(ref>0?b.ix:b.ox))+t*t*t*b.x,y:u*u*u*a.y+3*u*u*t*(a.y+(ref>0?a.oy:a.iy))+3*u*t*t*(b.y+(ref>0?b.iy:b.oy))+t*t*t*b.y})}}if(!p.closed)points.push(ns.at(-1))}
 return points.reduce((a,p,i)=>{const q=points[(i+1)%points.length];return a+p.x*q.y-p.y*q.x},0)/2}
function cutSegment(a,b,c,d){const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);return x*y<0&&u*v<0}
function cutGraph(g,id,start,end,waypoints,hitCtx){
 const region=g.regions.find(r=>r.id===id);if(!region)throw Error('Select one unmerged part.');
 if(g.regions.filter(r=>(r.group??r.id)===(region.group??region.id)).length>1)throw Error('Unmerge the part before splitting.');
 const ringIndex=region.rings.findIndex(r=>r.some(v=>Math.abs(v)-1===start.k)&&r.some(v=>Math.abs(v)-1===end.k));
 if(ringIndex<0||cutRingArea(g,region.rings[ringIndex])<=0)throw Error('Both endpoints must touch the same outside boundary of this part.');
 const oldShape=cutRegionPath(g,region),endpoints=[start,end];
 const startPt=traceSplit(g.paths[start.k].nodes[start.i],g.paths[start.k].nodes[(start.i+1)%g.paths[start.k].nodes.length],start.t).m;
 const endPt=traceSplit(g.paths[end.k].nodes[end.i],g.paths[end.k].nodes[(end.i+1)%g.paths[end.k].nodes.length],end.t).m;
 const line=[startPt,...waypoints,endPt];
 if(Math.hypot(startPt.x-endPt.x,startPt.y-endPt.y)<.01)throw Error('Choose two different endpoints.');
 for(let i=0;i<line.length-1;i++){
  const a=line[i],b=line[i+1],steps=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/1.5));
  for(let j=0;j<=steps;j++){if(i===0&&j===0||i===line.length-2&&j===steps)continue;const p=traceLerp(a,b,j/steps);if(!hitCtx.isPointInPath(oldShape,p.x,p.y,'nonzero'))throw Error('The new divider must stay inside the selected part.')}
  for(let k=i+2;k<line.length-1;k++)if(cutSegment(a,b,line[k],line[k+1]))throw Error('The divider cannot cross itself.');
 }
 const paths=[],mapping=[],vertices=[];
 for(let k=0;k<g.paths.length;k++){
  const p=g.paths[k],hits=endpoints.map((h,i)=>({...h,which:i})).filter(h=>h.k===k);
  if(!hits.length){paths.push(p);mapping[k]=[paths.length];continue}
  const ns=p.nodes,expanded=[],cuts=new Map(),count=ns.length-(p.closed?0:1);
  for(let i=0;i<ns.length;i++){
   expanded.push({...ns[i]});
   if(i>=count)continue;
   let a=expanded.at(-1),b={...ns[(i+1)%ns.length]},prior=0;
   const hs=hits.filter(h=>h.i===i).sort((a,b)=>a.t-b.t);
   for(const h of hs){const t=Math.max(0,Math.min(1,(h.t-prior)/(1-prior||1)));
    if(t<=1e-7){const pos=expanded.length-1;const v=cuts.get(pos)??(i===0&&prior===0?p.start:'cut-'+id+'-'+h.which+'-'+g.paths.length);cuts.set(pos,v);vertices[h.which]=v;continue}
    if(t>=1-1e-7){h.atEnd=true;continue}
    const s=traceSplit(a,b,t);a.ox=s.a.x-a.x;a.oy=s.a.y-a.y;b.ix=s.b.x-b.x;b.iy=s.b.y-b.y;
    const n={...s.m,ix:s.h.x-s.m.x,iy:s.h.y-s.m.y,ox:s.i.x-s.m.x,oy:s.i.y-s.m.y};expanded.push(n);a=n;prior=h.t;
    const v='cut-'+id+'-'+h.which+'-'+g.paths.length;cuts.set(expanded.length-1,v);vertices[h.which]=v;
   }
   // Preserve the incoming control point on the original next node.
   ns[(i+1)%ns.length].ix=b.ix;ns[(i+1)%ns.length].iy=b.iy;
   if(p.closed&&i===ns.length-1){expanded[0].ix=b.ix;expanded[0].iy=b.iy}
   for(const h of hs.filter(h=>h.atEnd)){const next=(i+1)%ns.length;h.targetNode=next;h.targetPos=next===0?0:expanded.length;const v=next===0?p.start:!p.closed&&next===ns.length-1?p.end:'cut-'+id+'-'+h.which+'-'+g.paths.length;cuts.set(h.targetPos,v);vertices[h.which]=v}
  }
  cuts.set(0,p.start);if(!p.closed)cuts.set(expanded.length-1,p.end)
  const indices=[...cuts.keys()].sort((a,b)=>a-b);mapping[k]=[];
  for(let i=0;i<indices.length-(p.closed?0:1);i++){
   const a=indices[i],b=indices[(i+1)%indices.length],ns2=(b>a?expanded.slice(a,b+1):expanded.slice(a).concat(expanded.slice(0,b+1))).map(n=>({...n}));
   paths.push({...p,closed:false,start:cuts.get(a),end:cuts.get(b),nodes:ns2});mapping[k].push(paths.length);
  }
 }
 // Replace every original reference with matching oriented fragments.
 for(const r of g.regions)r.rings=r.rings.map(ring=>ring.flatMap(ref=>ref>0?mapping[ref-1]:[...mapping[-ref-1]].reverse().map(x=>-x)));
 g.paths=paths;
 const ring=region.rings[ringIndex],startOf=ref=>{const p=paths[Math.abs(ref)-1];return ref>0?p.start:p.end};
 const ai=ring.findIndex(r=>startOf(r)===vertices[0]),bi=ring.findIndex(r=>startOf(r)===vertices[1]);
 if(ai<0||bi<0||ai===bi)throw Error('Could not join endpoints. Tap farther apart on the outline.');
 const arc=(a,b)=>a<b?ring.slice(a,b):ring.slice(a).concat(ring.slice(0,b));
 const nextId=Math.max(...g.regions.map(r=>r.id))+1;
 const seam=paths.push({left:id,right:nextId,start:vertices[0],end:vertices[1],closed:false,nodes:line.map(p=>cutNode(p.x,p.y))});
 const ra=[...arc(ai,bi),-seam],rb=[...arc(bi,ai),seam];
 const holes=region.rings.filter((_,i)=>i!==ringIndex),oldRings=[ra],newRings=[rb],shapeA=cutRingPath(g,ra),shapeB=cutRingPath(g,rb);
 for(const h of holes){const p=paths[Math.abs(h[0])-1].nodes[0];if(hitCtx.isPointInPath(shapeA,p.x,p.y))oldRings.push(h);else if(hitCtx.isPointInPath(shapeB,p.x,p.y))newRings.push(h);else throw Error('Could not preserve a hole in this part.')}
 region.rings=oldRings;delete region.group;
 for(const ref of newRings.flat()){const p=paths[Math.abs(ref)-1];if(ref>0)p.right=nextId;else p.left=nextId}
 g.regions.push({id:nextId,rings:newRings,area:region.area/2});region.area/=2;
 return {graph:g,nextId,seam:seam-1};
}
