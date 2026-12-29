// Editable planar Bézier network. Crossings are found on flattened curves, refined
// in parameter space, then split exactly with de Casteljau. Faces use the cubics.
const netDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const netCross=(a,b)=>a.x*b.y-a.y*b.x;
const netSub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
function netCubic(a,b){return traceCubic(a,b)}
function netEval(c,t){let u=1-t;return {x:u*u*u*c[0].x+3*u*u*t*c[1].x+3*u*t*t*c[2].x+t*t*t*c[3].x,y:u*u*u*c[0].y+3*u*u*t*c[1].y+3*u*t*t*c[2].y+t*t*t*c[3].y}}
function netDerivative(c,t){const u=1-t;return {x:3*(u*u*(c[1].x-c[0].x)+2*u*t*(c[2].x-c[1].x)+t*t*(c[3].x-c[2].x)),y:3*(u*u*(c[1].y-c[0].y)+2*u*t*(c[2].y-c[1].y)+t*t*(c[3].y-c[2].y))}}
function netSplit(c,t){const a=traceLerp(c[0],c[1],t),b=traceLerp(c[1],c[2],t),d=traceLerp(c[2],c[3],t),e=traceLerp(a,b,t),f=traceLerp(b,d,t),m=traceLerp(e,f,t);return [[c[0],a,e,m],[m,f,d,c[3]]]}
function netSlice(c,a,b){if(a>0)c=netSplit(c,a)[1];if(b<1)c=netSplit(c,(b-a)/(1-a))[0];return c}
function netFlatten(c,tol=.18){const out=[{...c[0],t:0}];function rec(c,a,b,depth){const chord=netDist(c[0],c[3]),poly=netDist(c[0],c[1])+netDist(c[1],c[2])+netDist(c[2],c[3]);const mid=netEval(c,.5);if(depth>18||poly-chord<tol&&netDist(mid,traceLerp(c[0],c[3],.5))<tol&&chord<40){out.push({...c[3],t:b});return}const [l,r]=netSplit(c,.5),m=(a+b)/2;rec(l,a,m,depth+1);rec(r,m,b,depth+1)}rec(c,0,1,0);return out}
function netBox(points){return {x0:Math.min(...points.map(p=>p.x)),y0:Math.min(...points.map(p=>p.y)),x1:Math.max(...points.map(p=>p.x)),y1:Math.max(...points.map(p=>p.y))}}
function netOverlap(a,b,eps=.3){return a.x0<=b.x1+eps&&b.x0<=a.x1+eps&&a.y0<=b.y1+eps&&b.y0<=a.y1+eps}
function netProject(p,a,b){const d=netSub(b,a),v=netSub(p,a),l=d.x*d.x+d.y*d.y;return l?Math.max(0,Math.min(1,(v.x*d.x+v.y*d.y)/l)):0}
function netClosest(c,p,t){let a=Math.max(0,t-.15),b=Math.min(1,t+.15);for(let i=0;i<24;i++){const u=(2*a+b)/3,v=(a+2*b)/3;if(netDist(netEval(c,u),p)<netDist(netEval(c,v),p))b=v;else a=u}return (a+b)/2}
function netIntersections(a,b){
 if(!netOverlap(netBox(a),netBox(b)))return [];
 const A=netFlatten(a),B=netFlatten(b),hits=[];
 function add(t,u){let p=netEval(a,t),q=netEval(b,u);
  for(let i=0;i<10&&netDist(p,q)>.0001;i++){const v=netDerivative(a,t),w=netDerivative(b,u),d=netSub(q,p),den=netCross(v,w);if(Math.abs(den)<1e-9)break;const dt=netCross(d,w)/den,du=netCross(d,v)/den;t=Math.max(0,Math.min(1,t+dt));u=Math.max(0,Math.min(1,u+du));p=netEval(a,t);q=netEval(b,u);if(netDist(p,q)<1e-5)break}
  if(netDist(p,q)>.55)return; if(t<.0001)t=0;if(t>.9999)t=1;if(u<.0001)u=0;if(u>.9999)u=1;
  p=netEval(a,t);q=netEval(b,u);const point=traceLerp(p,q,.5);
  if(!hits.some(h=>netDist(h.point,point)<.6))hits.push({t,u,point});
 }
 // Exact endpoint contacts, including a tangent that ends on a curve.
 for(const [C,D,F,flip] of [[a,b,B,false],[b,a,A,true]])for(const t of [0,1]){const p=netEval(C,t);let best=.7,u=null;for(let j=1;j<F.length;j++){const x=F[j-1],y=F[j],k=netProject(p,x,y),d=netDist(p,traceLerp(x,y,k));if(d<best){best=d;u=x.t+(y.t-x.t)*k}}if(u!=null){u=netClosest(D,p,u);if(netDist(p,netEval(D,u))<.5)flip?add(u,t):add(t,u)}}
 for(let i=1;i<A.length;i++){const p=A[i-1],q=A[i],v=netSub(q,p),box=netBox([p,q]);for(let j=1;j<B.length;j++){const r=B[j-1],s=B[j],w=netSub(s,r);if(!netOverlap(box,netBox([r,s])))continue;const den=netCross(v,w),d=netSub(r,p);if(Math.abs(den)<1e-9)continue;const t=netCross(d,w)/den,u=netCross(d,v)/den;if(t>=-1e-5&&t<=1.00001&&u>=-1e-5&&u<=1.00001)add(p.t+(q.t-p.t)*Math.max(0,Math.min(1,t)),r.t+(s.t-r.t)*Math.max(0,Math.min(1,u)))}}
 // A genuine isolated tangent may touch without crossing a flattened chord.
 if(!hits.length){let best=.25,candidate=null;for(const p of A)for(let j=1;j<B.length;j++){const r=B[j-1],v=B[j],k=netProject(p,r,v),d=netDist(p,traceLerp(r,v,k));if(d<best){best=d;candidate=[p.t,r.t+(v.t-r.t)*k]}}if(candidate){let [t,u]=candidate;for(let i=0;i<5;i++){u=netClosest(b,netEval(a,t),u);t=netClosest(a,netEval(b,u),t)}if(netDist(netEval(a,t),netEval(b,u))<.08)add(t,u)}}
 return hits;
}
function netPathCurves(p){const ns=p.nodes;return Array.from({length:ns.length-(p.closed?0:1)},(_,i)=>netCubic(ns[i],ns[(i+1)%ns.length]))}
function netNodes(curves){let nodes=[];for(let i=0;i<curves.length;i++){const [a,b,c,d]=curves[i];if(!i)nodes.push({...cutNode(a.x,a.y)});Object.assign(nodes.at(-1),{ox:b.x-a.x,oy:b.y-a.y});nodes.push({...cutNode(d.x,d.y),ix:c.x-d.x,iy:c.y-d.y})}return nodes}
function netSample(g,ring){for(const ref of ring){const p=g.paths[Math.abs(ref)-1],cs=netPathCurves(p);if(ref<0){cs.reverse();for(const c of cs)c.reverse()}for(const c of cs){const m=netEval(c,.5),d=netDerivative(c,.5),l=Math.hypot(d.x,d.y);if(l>.01)return {x:m.x-d.y/l*.12,y:m.y+d.x/l*.12}}}return null}
function netRebuild(g,old,ctx,extra=null){
 const oldShapes=old.regions.map(r=>({id:r.id,group:r.group,shape:cutRegionPath(old,r)}));
 if(extra){let id=Math.max(0,...old.regions.map(r=>r.id));for(const r of extra.regions)oldShapes.push({id:++id,shape:cutRegionPath(extra,r)})}
 const paths=g.paths,at=new Map(),start=r=>{const p=paths[Math.abs(r)-1];return r>0?p.start:p.end},end=r=>start(-r);
 function angle(ref){const p=paths[Math.abs(ref)-1],cs=netPathCurves(p),c=ref>0?cs[0]:cs.at(-1).slice().reverse();const a=c[0],b=netEval(c,.015);return Math.atan2(b.y-a.y,b.x-a.x)}
 for(let i=0;i<paths.length;i++){const p=paths[i];p.left=p.right=0;for(const r of [i+1,-i-1]){const k=start(r);if(!at.has(k))at.set(k,[]);at.get(k).push(r)}}
 for(const list of at.values())list.sort((a,b)=>angle(a)-angle(b));
 const next=r=>{const list=at.get(end(r)),i=list.indexOf(-r);return list[(i+list.length-1)%list.length]};
 const visited=new Set(),rings=[];
 for(let i=0;i<paths.length;i++)for(const first of [i+1,-i-1]){if(visited.has(first))continue;let ring=[],r=first;do{if(visited.has(r))throw Error('Invalid vector junction');visited.add(r);ring.push(r);r=next(r)}while(r!==first);
 // Bridge arcs belong to neither boundary; cancel both directions within a face walk.
 const refs=new Set(ring);ring=ring.filter(v=>!refs.has(-v));if(!ring.length)continue;
 // Bridge removal can yield separate loops. Split the walk wherever end/start differ.
 let parts=[],remaining=ring.slice();while(remaining.length){let loop=[remaining.shift()];while(end(loop.at(-1))!==start(loop[0])){const i=remaining.findIndex(r=>start(r)===end(loop.at(-1)));if(i<0)throw Error('Open face after removing dangling line');loop.push(remaining.splice(i,1)[0])}parts.push(loop)}
 for(const ring of parts){const area=cutRingArea(g,ring);if(Math.abs(area)>.025){const sample=netSample(g,ring);if(sample)rings.push({ring,area,sample,shape:cutRingPath(g,ring)})}}
 }
 const pos=rings.filter(r=>r.area>0).sort((a,b)=>a.area-b.area),neg=rings.filter(r=>r.area<0);
 for(const r of pos){r.holes=[];r.source=oldShapes.find(o=>ctx.isPointInPath(o.shape,r.sample.x,r.sample.y,'nonzero'))}
 for(const n of neg){const p=pos.find(r=>ctx.isPointInPath(r.shape,n.sample.x,n.sample.y,'nonzero'));if(p)p.holes.push(n.ring)}
 let id=Math.max(0,...oldShapes.map(r=>r.id)),used=new Set();g.regions=[];
 // Larger surviving face keeps the old id. All new faces get unique IDs.
 for(const f of pos.slice().reverse()){if(!f.source&&!old.manual)continue;const n=!f.source||used.has(f.source.id)?++id:f.source.id;used.add(n);const region={id:n,rings:[f.ring,...f.holes],area:f.area};if(f.source?.group!=null)region.group=f.source.group;g.regions.push(region);for(const ref of region.rings.flat()){const p=paths[Math.abs(ref)-1];if(ref>0)p.right=n;else p.left=n}}
 for(const p of paths)p.open=!p.left&&!p.right;
 return g;
}
// Collapse ordinary degree-2 joints into internal editable anchors. True
// intersections stay shared endpoints; this lets the point eraser edit pen nodes.
function netJoinDegree2(paths){
 const at=new Map();for(let i=0;i<paths.length;i++){const p=paths[i];for(const ref of [i+1,-i-1]){const k=ref>0?p.start:p.end;if(!at.has(k))at.set(k,[]);at.get(k).push(ref)}}
 const used=new Set(),out=[],start=r=>r>0?paths[r-1].start:paths[-r-1].end,end=r=>start(-r);
 function walk(first){let ref=first,cs=[],a=start(ref),b=a;while(!used.has(Math.abs(ref))){used.add(Math.abs(ref));const p=paths[Math.abs(ref)-1],c=netPathCurves(p);if(ref<0){c.reverse();for(const v of c)v.reverse()}cs.push(...c);b=end(ref);const choices=at.get(b);if(choices.length!==2||b===a)break;const next=choices.find(x=>x!==-ref);if(!next||used.has(Math.abs(next)))break;ref=next}
  const nodes=netNodes(cs);let closed=a===b&&nodes.length>3;if(closed){const last=nodes.pop();nodes[0].ix=last.ix;nodes[0].iy=last.iy}out.push({start:a,end:b,closed,nodes,left:0,right:0})
 }
 for(const refs of at.values())if(refs.length!==2)for(const r of refs)if(!used.has(Math.abs(r)))walk(r);
 for(let i=0;i<paths.length;i++)if(!used.has(i+1))walk(i+1);return out
}
function netAdd(g,newCurves,ctx,weld=null,extra=null){
 // Hidden merge seams are removed only when performing a network edit (undo restores).
 const samples=newCurves.flatMap(c=>{const p=netFlatten(c);return p.flatMap((q,i)=>i?[traceLerp(p[i-1],q,.5),q]:[q])});if(weld)samples.push(weld);
 for(const id of new Set(g.regions.map(r=>r.group??r.id)))if(g.regions.some(r=>r.group===id)&&g.regions.filter(r=>r.group===id).some(r=>{const shape=cutRegionPath(g,r);return samples.some(p=>ctx.isPointInPath(shape,p.x,p.y,'nonzero'))}))g=dissolveTraceGroup(g,id);
 const old=JSON.parse(JSON.stringify(g)),entries=g.paths.map(p=>({p,cs:netPathCurves(p),cuts:[]}));for(const c of newCurves)entries.push({p:null,cs:[c],cuts:[]});
 const oldCount=g.paths.length;
 const touched=new Set();
 if(weld)for(let k=0;k<oldCount;k++){const E=entries[k];for(let i=0;i<E.cs.length;i++)for(const t of [0,1])if(netDist(E.cs[i][t?3:0],weld)<.55){E.cuts.push({i,t,point:weld});touched.add(k)}}
 for(let a=0;a<entries.length;a++)for(let b=a+1;b<entries.length;b++){if(b<oldCount&&!touched.has(a)&&!touched.has(b))continue;const A=entries[a],B=entries[b];for(let i=0;i<A.cs.length;i++)for(let j=0;j<B.cs.length;j++)for(const h of netIntersections(A.cs[i],B.cs[j])){A.cuts.push({i,t:h.t,point:h.point});B.cuts.push({i:j,t:h.u,point:h.point})}}
 // Canonical vertex coordinates. Grid buckets keep matching cheap for dense art.
 const vertices=[],buckets=new Map(),cell=.6;
 function vertex(p){const x=Math.floor(p.x/cell),y=Math.floor(p.y/cell);for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const k of buckets.get(i+','+j)||[])if(netDist(vertices[k],p)<.55)return k;const k=vertices.length;vertices.push({x:p.x,y:p.y});const key=x+','+y;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(k);return k}
 const paths=[],keys=new Map();
 function emit(cs){if(!cs.length)return;const a=vertex(cs[0][0]),b=vertex(cs.at(-1)[3]);if(a===b&&cs.reduce((s,c)=>s+netDist(c[0],c[1])+netDist(c[1],c[2])+netDist(c[2],c[3]),0)<1)return;
  cs=cs.map(c=>c.map(p=>({...p})));cs[0][0]=vertices[a];cs.at(-1)[3]=vertices[b];
  const key=Math.min(a,b)+','+Math.max(a,b),candidate={start:a,end:b,closed:false,nodes:netNodes(cs),left:0,right:0};
  // Coincident straight or same-shaped overlapping segments become one edge.
  if((keys.get(key)||[]).some(p=>{const C=netPathCurves(p),D=cs;const sample=curves=>curves.flatMap(c=>netFlatten(c));const X=sample(C),Y=sample(D);const covered=(x,y)=>x.every(p=>y.some((q,i)=>i>0&&netDist(p,traceLerp(y[i-1],q,netProject(p,y[i-1],q)))<.45));return covered(X,Y)&&covered(Y,X)}))return;
  paths.push(candidate);if(!keys.has(key))keys.set(key,[]);keys.get(key).push(candidate);
 }
 for(const E of entries){const marks=E.cuts.map(h=>({...h,pos:h.i+h.t})).sort((a,b)=>a.pos-b.pos);const cutPos=[0,...marks.map(h=>h.pos).filter(t=>t>1e-5&&t<E.cs.length-1e-5),E.cs.length].filter((t,i,a)=>!i||t-a[i-1]>1e-5);
  for(let k=1;k<cutPos.length;k++){const a=cutPos[k-1],b=cutPos[k],cs=[];for(let i=Math.floor(a);i<Math.ceil(b);i++){const t=Math.max(0,a-i),u=Math.min(1,b-i);if(u-t>1e-6)cs.push(netSlice(E.cs[i],t,u))}
   if(cs.length){const m=marks.find(h=>Math.abs(h.pos-a)<1e-5),n=marks.find(h=>Math.abs(h.pos-b)<1e-5);if(m)cs[0][0]=m.point;if(n)cs.at(-1)[3]=n.point;emit(cs)}
  }
 }
 g.paths=netJoinDegree2(paths);return netRebuild(g,old,ctx,extra);
}
