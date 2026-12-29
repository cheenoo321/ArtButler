// Shared editable Bézier boundaries for proposed parts.
let traceSelected=new Set(),tracePath=-1,traceNode=-1,traceCache=null,lastTraceTap=null,traceHitContext=null;
function traceReset(){lastTraceTap=null;traceSelected.clear();tracePath=traceNode=-1;traceCache=null}
function traceGroup(id){return active?.trace?.regions.find(r=>r.id===id)?.group??id}
function appendTracePath(c,p,reverse=false,first=true){
 const ns=reverse?[...p.nodes].reverse():p.nodes, n=ns.length;
 if(first)c.moveTo(ns[0].x,ns[0].y);
 for(let i=1;i<n+(p.closed?1:0);i++){const a=ns[i-1],b=ns[i%n];c.bezierCurveTo(a.x+(reverse?a.ix:a.ox),a.y+(reverse?a.iy:a.oy),b.x+(reverse?b.ox:b.ix),b.y+(reverse?b.oy:b.iy),b.x,b.y)}
 if(p.closed)c.closePath();
}
function traceShapes(){
 const g=active?.trace;if(!g)return new Map();
 if(traceCache?.g===g)return traceCache.shapes;
 const shapes=new Map();
 for(const r of g.regions){const id=r.group??r.id;let p=shapes.get(id);if(!p)shapes.set(id,p=new Path2D());for(const ring of r.rings){for(let i=0;i<ring.length;i++){const ref=ring[i];appendTracePath(p,g.paths[Math.abs(ref)-1],ref<0,i===0)}p.closePath()}}
 traceCache={g,shapes};return shapes;
}
function traceVisible(p){return !p.left||!p.right||traceGroup(p.left)!==traceGroup(p.right)}
function drawTrace(c){
 const g=active?.trace;if(!g||!$('showTrace').checked||mode==='path')return;
 const opacity=+$('traceOpacity').value/100,mergePreview=mode==='traceMerge'&&drag?.kind==='traceMerge'?drag.groups:null;
 for(const [id,p] of traceShapes()){c.fillStyle='hsla('+(((mergePreview?.has(id)?mergePreview.values().next().value:id)*137.508)%360)+',78%,62%,'+((traceSelected.has(id)||mergePreview?.has(id))?Math.min(.8,opacity+.24):opacity)+')';c.fill(p,'nonzero');}
 c.lineWidth=1.5/z;c.strokeStyle='#f8a8d5';
 for(let i=0;i<g.paths.length;i++){const p=g.paths[i];if(!traceVisible(p))continue;c.beginPath();appendTracePath(c,p);c.strokeStyle=i===tracePath&&mode==='traceEdit'?'#fff':'#fa9dce';c.lineWidth=(i===tracePath&&mode==='traceEdit'?2.5:1.2)/z;c.stroke()}
 if(mode==='traceAdd'&&drag?.kind==='tracePencil'&&drag.moved){const pts=drag.points;c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))c.lineTo(p.x,p.y);c.strokeStyle='#fff';c.lineWidth=2/z;c.stroke()}
 if(!['traceEdit','traceAdd','traceErase'].includes(mode))return;
 for(let k=0;k<g.paths.length;k++){const p=g.paths[k];if(!traceVisible(p)||mode==='traceEdit'&&k===tracePath)continue;for(const a of p.nodes){c.beginPath();c.arc(a.x,a.y,3/z,0,Math.PI*2);c.fillStyle='#ffafd7';c.fill();c.strokeStyle='#45313c';c.lineWidth=1/z;c.stroke()}}
 if(mode!=='traceEdit')return;
 if(!g.paths[tracePath])return;
 const p=g.paths[tracePath];
 for(let i=0;i<p.nodes.length;i++){const a=p.nodes[i];if(i===traceNode){for(const type of ['i','o']){if(!p.closed&&(type==='i'&&i===0||type==='o'&&i===p.nodes.length-1))continue;const x=a.x+a[type+'x'],y=a.y+a[type+'y'];c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);c.lineWidth=1/z;c.strokeStyle='#fff';c.stroke();if(Math.hypot(x-a.x,y-a.y)*z>1){c.beginPath();c.arc(x,y,4/z,0,Math.PI*2);c.fillStyle='#fff';c.fill()}}}c.beginPath();c.arc(a.x,a.y,5/z,0,Math.PI*2);c.fillStyle=i===traceNode?'#fff':'#ffa6d2';c.fill();c.strokeStyle='#45313c';c.lineWidth=1/z;c.stroke()}
}
function traceControls(){
 const g=active?.trace,busy=loading||exporting,p=g?.paths[tracePath],n=p?.nodes[traceNode];
 $('autoTrace').disabled=!active||busy;
 for(const id of ['traceEdit','traceSelect','traceAdd','traceErase','traceMerge','showTrace','traceOpacity','clearTraceSelection'])$(id).disabled=!g||busy;
 $('traceExtract').disabled=busy||!traceSelected.size;
 $('traceExtractAll').disabled=busy||!g?.regions.length;
 $('traceUnmerge').disabled=busy||!g?.regions.some(r=>r.group!=null&&traceSelected.has(r.group));
 $('traceEraserSizeLabel').hidden=mode!=='traceErase';
 $('traceToolHint').textContent=({traceAdd:'Tap a boundary to add a point; draw across a part to divide it.',traceErase:'Scrub over points to erase them. Shared junctions stay protected.',traceMerge:'Scrub across the parts to join. Lift to merge.',traceEdit:'Tap a curve to add a point, drag points or handles, double-tap a point to delete.',traceSelect:'Tap parts for extraction or unmerge.'})[mode]||'';
 $('traceToolHint').hidden=!$('traceToolHint').textContent;
 $('traceCorner').disabled=busy||!n;$('traceSmooth').disabled=busy||!n;
 $('traceEditTools').hidden=mode!=='traceEdit';
 $('traceCount').textContent=g?traceShapes().size+' suggested parts · '+traceSelected.size+' selected':'No suggested parts yet';
}
function traceWorker(rgba,ref,w,h,s){return new Promise((resolve,reject)=>{const job=new Worker('engine/trace.js?v=01101');job.onmessage=e=>{job.terminate();e.data.error?reject(Error(e.data.error)):resolve(e.data.g)};job.onerror=e=>{job.terminate();reject(Error(e.message||'Trace worker failed'))};const transfers=[rgba.buffer];if(ref)transfers.push(ref.buffer);job.postMessage({rgba:rgba.buffer,ref:ref?.buffer,w,h,s},transfers)})}
async function tracePixels(file,w,h){const im=await bitmap(file),c=newCanvas(w,h);try{const k=c.getContext('2d',{willReadFrequently:true});k.drawImage(im,0,0,w,h);return k.getImageData(0,0,w,h).data}finally{im.close();c.width=c.height=1}}
async function generateTrace(){
 if(!active||loading||exporting)return;
 if(active.trace&&!confirm('Replace the current trace and its edits?'))return;
 const l=active,source=$('traceSource').value,ref=source==='art'?null:referenceFile;
 if(source==='ref'&&!ref){say('Import an aligned lineart reference first.');return}
 const ratio=Math.min(1,1600/Math.max(W,H)),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
 loading=true;controls();say('Finding likely part boundaries…');
 try{const rgba=await tracePixels(l.file,w,h),r=ref?await tracePixels(ref,w,h):null;
 const g=await traceWorker(rgba,r,w,h,{threshold:+$('traceThreshold').value,gap:+$('traceGap').value,minPct:+$('traceMin').value,tolerance:+$('traceTolerance').value,background:$('traceBackground').value,W,H});
 if(active!==l)return;if(!g.regions.length){say('No foreground found. Try Keep background.');return}
 snap();l.trace=g;traceReset();$('showTrace').checked=true;setMode('traceAdd');say(g.regions.length+' candidate regions · draw a divider or merge parts.');
 }catch(err){say('Trace failed: '+err.message)}finally{loading=false;controls();draw()}
}
function traceCubic(a,b){return [a,{x:a.x+a.ox,y:a.y+a.oy},{x:b.x+b.ix,y:b.y+b.iy},b]}
const traceLerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function traceSplit(a,b,t){const [A,B,C,D]=traceCubic(a,b),e=traceLerp(A,B,t),f=traceLerp(B,C,t),g=traceLerp(C,D,t),h=traceLerp(e,f,t),i=traceLerp(f,g,t),m=traceLerp(h,i,t);return {a:e,b:g,m,h,i}}
function traceHit(p,only=-1,region=null,g=active.trace,radius=13){
 let hit=null,best=radius;
 for(let k=0;k<g.paths.length;k++){if(only>=0&&k!==only)continue;const path=g.paths[k];if((g===active.trace&&!traceVisible(path))||region!=null&&path.left!==region&&path.right!==region)continue;const ns=path.nodes;for(let i=0;i<ns.length-(path.closed?0:1);i++){const a=ns[i],b=ns[(i+1)%ns.length];let old=toView(a);const steps=Math.min(100,Math.max(10,Math.ceil(z*(Math.hypot(b.x-a.x,b.y-a.y)+Math.hypot(a.ox,a.oy)+Math.hypot(b.ix,b.iy))/10)));for(let j=1;j<=steps;j++){const t=j/steps,q=toView(traceSplit(a,b,t).m),dx=q.x-old.x,dy=q.y-old.y,d=dx*dx+dy*dy,u=d?Math.max(0,Math.min(1,((p.x-old.x)*dx+(p.y-old.y)*dy)/d)):0,dist=Math.hypot(p.x-old.x-u*dx,p.y-old.y-u*dy);if(dist<best){best=dist;hit={k,i,t:Math.max(.001,Math.min(.999,(j-1+u)/steps))}}old=q}}}
 if(hit){const path=g.paths[hit.k],a=path.nodes[hit.i],b=path.nodes[(hit.i+1)%path.nodes.length];let lo=Math.max(0,hit.t-.12),hi=Math.min(1,hit.t+.12);const dist=t=>{const q=toView(traceSplit(a,b,t).m);return (q.x-p.x)**2+(q.y-p.y)**2};for(let j=0;j<18;j++){const l=(2*lo+hi)/3,r=(lo+2*hi)/3;if(dist(l)<dist(r))hi=r;else lo=l}const t=(lo+hi)/2;if(dist(t)<dist(hit.t))hit.t=Math.max(.001,Math.min(.999,t))}
 return hit;
}
function canDeleteTraceNode(g,p,i){return !!p&&i>=0&&i<p.nodes.length&&p.nodes.length>(p.closed?3:2)&&!( !p.closed&&(i===0||i===p.nodes.length-1))&&!(p.closed&&i===0&&g.paths.some(other=>other!==p&&(other.start===p.start||other.end===p.start)))}
function insertTracePoint(g,hit){const path=g.paths[hit.k],a=path.nodes[hit.i],b=path.nodes[(hit.i+1)%path.nodes.length],s=traceSplit(a,b,hit.t);a.ox=s.a.x-a.x;a.oy=s.a.y-a.y;b.ix=s.b.x-b.x;b.iy=s.b.y-b.y;path.nodes.splice(hit.i+1,0,{...s.m,ix:s.h.x-s.m.x,iy:s.h.y-s.m.y,ox:s.i.x-s.m.x,oy:s.i.y-s.m.y});return hit.i+1}
function traceEraseSweep(a,b){
 const g=active.trace,r=+$('traceEraserSize').value;let changed=false;const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
 for(const p of g.paths){if(!traceVisible(p))continue;for(let i=p.nodes.length-1;i>=0;i--){if(!canDeleteTraceNode(g,p,i))continue;const q=toView(p.nodes[i]),t=l?Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/l)):0;
 if(Math.hypot(q.x-a.x-t*dx,q.y-a.y-t*dy)>r)continue;
 if(!drag.saved){snap();drag.saved=true}p.nodes.splice(i,1);changed=true}}
 if(changed){tracePath=traceNode=-1;traceCache=null}return changed
}
function traceContext(){return traceHitContext??=(newCanvas(1,1).getContext('2d'))}
function tracePartAt(q){const c=traceContext();for(const [id,path] of traceShapes())if(c.isPointInPath(path,q.x,q.y,'nonzero'))return id;return null}
function traceMergeSweep(a,b){const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/1.5));for(let i=0;i<=steps;i++){const id=tracePartAt(toImage(traceLerp(a,b,i/steps)));if(id!=null)drag.groups.add(id)}}
function traceNearestNode(p){const g=active.trace;let best=8,hit=null;for(let k=0;k<g.paths.length;k++){const path=g.paths[k];if(!traceVisible(path))continue;for(let i=0;i<path.nodes.length;i++){const q=toView(path.nodes[i]),d=Math.hypot(q.x-p.x,q.y-p.y);if(d<best){best=d;hit={k,i,node:path.nodes[i]}}}}return hit}
function traceTap(p){
 const g=active.trace,h=traceNearestNode(p);
 if(h){tracePath=h.k;traceNode=h.i;const time=performance.now();if(lastTraceTap?.node===h.node&&time-lastTraceTap.time<360&&Math.hypot(p.x-lastTraceTap.p.x,p.y-lastTraceTap.p.y)<12){lastTraceTap=null;if(!canDeleteTraceNode(g,g.paths[h.k],h.i)){say('Shared junctions and minimum points are protected.');return}snap();g.paths[h.k].nodes.splice(h.i,1);traceNode=-1;traceCache=null;say('Point deleted.')}else lastTraceTap={node:h.node,time,p};return}
 lastTraceTap=null;const hit=traceHit(p);if(!hit){tracePath=traceNode=-1;return}snap();tracePath=hit.k;traceNode=insertTracePoint(g,hit);traceCache=null;
}
function traceDivider(points){
 const c=traceContext(),samples=[points[0]],step=Math.max(.35,2/z);
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/step));for(let j=1;j<=n;j++)samples.push(traceLerp(a,b,j/n))}
 const runs=[];let run=null;
 for(let i=0;i<samples.length;i++){const id=tracePartAt(samples[i]);if(id==null){run=null;continue}if(!run||run.id!==id){run={id,a:i,b:i};runs.push(run)}else run.b=i}
 runs.sort((a,b)=>(b.b-b.a)-(a.b-a.a));
 let error='Draw across a part from one boundary to another.';
 for(const {id,a,b} of runs){if(b-a<2)continue;try{
  const g=dissolveTraceGroup(clone(active.trace),id),shape=cutRegionPath(g,g.regions.find(r=>r.id===id));
  const entry=a>0?traceBoundarySample(samples[a-1],samples[a],shape,c):samples[a];
  const exit=b<samples.length-1?traceBoundarySample(samples[b+1],samples[b],shape,c):samples[b];
  const start=traceHit(toView(entry),-1,id,g),end=traceHit(toView(exit),-1,id,g);
  if(!start||!end)continue;
  const inner=samples.slice(a+1,b),simple=simplifyDivider([entry,...inner,exit],Math.max(.3,1.8/z)).slice(1,-1);
  const result=cutGraph(g,id,start,end,simple,c,true);
  snap();active.trace=result.graph;traceCache=null;traceSelected=new Set([id,result.nextId]);tracePath=result.seam;traceNode=-1;lastTraceTap=null;say('Part divided. Draw another divider or edit the new curve.');return true;
 }catch(err){error=err.message}}
 say(error+' No changes made.');return false;
}
function traceBoundarySample(out,inside,shape,c){for(let i=0;i<14;i++){const p=traceLerp(out,inside,.5);if(c.isPointInPath(shape,p.x,p.y,'nonzero'))inside=p;else out=p}return inside}
function tracePointerDown(e,p,q){
 const g=active?.trace;if(!g)return;
 if(!$('showTrace').checked)$('showTrace').checked=true;
 if(mode==='traceSelect'){const found=tracePartAt(q);if(!$('traceMulti').checked)traceSelected.clear();if(found!=null){if(traceSelected.has(found))traceSelected.delete(found);else traceSelected.add(found)}controls();draw();return}
 if(mode==='traceMerge'){drag={id:e.pointerId,kind:'traceMerge',last:p,groups:new Set()};traceMergeSweep(p,p);draw();return}
 if(mode==='traceAdd'){drag={id:e.pointerId,kind:'tracePencil',start:p,last:p,points:[q],moved:false};return}
 if(mode==='traceErase'){drag={id:e.pointerId,kind:'traceErase',last:p,saved:false};traceEraseSweep(p,p);draw();return}
 const n=g.paths[tracePath]?.nodes[traceNode];
 if(n)for(const type of ['i','o'])if(Math.hypot(n[type+'x'],n[type+'y'])*z>8&&near(p,toView({x:n.x+n[type+'x'],y:n.y+n[type+'y']}))){drag={id:e.pointerId,kind:'traceHandle',type,start:p,saved:false,offset:{x:n.x+n[type+'x']-q.x,y:n.y+n[type+'y']-q.y}};return}
 const hit=traceNearestNode(p);
 if(hit){tracePath=hit.k;traceNode=hit.i;drag={id:e.pointerId,kind:'traceNode',start:p,saved:false,offset:{x:hit.node.x-q.x,y:hit.node.y-q.y}};controls();draw();return}
 drag={id:e.pointerId,kind:'traceTap',start:p};
}
function tracePointerMove(q){
 const p=toView(q);
 if(drag.kind==='traceErase'){traceEraseSweep(drag.last,p);drag.last=p;return}
 if(drag.kind==='traceMerge'){traceMergeSweep(drag.last,p);drag.last=p;return}
 if(drag.kind==='tracePencil'){if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>5)drag.moved=true;if(Math.hypot(p.x-drag.last.x,p.y-drag.last.y)>2){drag.points.push(q);drag.last=p}return}
 if(drag.kind==='traceTap')return;
 if(!drag.saved){if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<3)return;snap();drag.saved=true;lastTraceTap=null}
 const g=active.trace,path=g.paths[tracePath],n=path?.nodes[traceNode];if(!n)return;
 q={x:q.x+drag.offset.x,y:q.y+drag.offset.y};
 if(drag.kind==='traceHandle'){n[drag.type+'x']=q.x-n.x;n[drag.type+'y']=q.y-n.y}
 else {const x=Math.max(0,Math.min(W,q.x)),y=Math.max(0,Math.min(H,q.y));const junction=traceNode===0?path.start:!path.closed&&traceNode===path.nodes.length-1?path.end:null;n.x=x;n.y=y;
 if(junction!=null)for(const other of g.paths){if(other.start===junction){other.nodes[0].x=x;other.nodes[0].y=y}if(!other.closed&&other.end===junction){other.nodes.at(-1).x=x;other.nodes.at(-1).y=y}}}
 traceCache=null;
}
function tracePointerUp(p,q){
 const kind=drag.kind;
 if(kind==='traceMerge'){traceMergeSweep(drag.last,p);const ids=drag.groups;if(ids.size>1){snap();const group=ids.values().next().value;for(const r of active.trace.regions)if(ids.has(r.group??r.id))r.group=group;traceSelected=new Set([group]);tracePath=traceNode=-1;traceCache=null;say(ids.size+' parts merged.')}return}
 if(kind==='traceErase'){tracePointerMove(q);return}
 if(kind==='tracePencil'){tracePointerMove(q);if(drag.moved){drag.points.push(q);traceDivider(drag.points)}else traceTap(p);return}
 if(kind==='traceTap'){if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<6)traceTap(p);return}
 tracePointerMove(q);if(kind==='traceNode'&&!drag.saved)traceTap(p);
}
async function traceExtract(all){
 if(!active?.trace||loading||exporting)return;
 const l=active,targets=[...traceShapes()].filter(([id])=>all||traceSelected.has(id));if(!targets.length)return;
 if(targets.length>40&&!confirm('Create '+targets.length+' layers? This may take a while on iPad.'))return;
 loading=true;controls();let im,c,k,count=0;
 try{im=await bitmap(l.file);c=newCanvas(W,H);k=c.getContext('2d');for(const [id,p] of targets){say('Extracting '+(count+1)+' / '+targets.length+'…');k.clearRect(0,0,W,H);k.save();k.clip(p,'nonzero');k.drawImage(im,0,0);k.restore();const b=await blobOf(c),part=await createLayer(b,l.name+' part '+id);layers.push(part);count++;l.include=false;renderList();await new Promise(r=>setTimeout(r,0))}say(count+' parts created · original canvas size and placement. Select a part for edge refinement.')}
 catch(err){say('Extraction stopped after '+count+' parts: '+err.message)}finally{im?.close();if(c)c.width=c.height=1;loading=false;renderList();draw()}
}
function initTrace(){
 $('autoTrace').onclick=generateTrace;
 for(const id of ['traceEdit','traceSelect','traceAdd','traceErase','traceMerge'])$(id).onclick=()=>toggleMode(id);
 $('showTrace').onchange=draw;$('traceOpacity').oninput=draw;
 for(const id of ['traceThreshold','traceGap','traceMin','traceTolerance'])$(id).oninput=()=>$(id+'Out').textContent=$(id).value;
 $('clearTraceSelection').onclick=()=>{traceSelected.clear();controls();draw()};
 $('traceUnmerge').onclick=()=>{snap();for(const r of active.trace.regions)if(traceSelected.has(r.group??r.id))delete r.group;traceReset();controls();draw()};
 $('traceEraserSize').oninput=()=>$('traceEraserSizeOut').textContent=$('traceEraserSize').value;
 $('traceCorner').onclick=()=>{if($('traceCorner').disabled)return;snap();Object.assign(active.trace.paths[tracePath].nodes[traceNode],{ix:0,iy:0,ox:0,oy:0});traceCache=null;draw()};
 $('traceSmooth').onclick=()=>{if($('traceSmooth').disabled)return;snap();const p=active.trace.paths[tracePath],ns=p.nodes,n=ns[traceNode],a=ns[(traceNode+ns.length-1)%ns.length],b=ns[(traceNode+1)%ns.length];const dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy)||1,r=Math.min(Math.hypot(n.x-a.x,n.y-a.y),Math.hypot(n.x-b.x,n.y-b.y))*.3;Object.assign(n,{ix:-dx/m*r,iy:-dy/m*r,ox:dx/m*r,oy:dy/m*r});traceCache=null;draw()};
 $('traceExtract').onclick=()=>traceExtract(false);$('traceExtractAll').onclick=()=>traceExtract(true);
}
