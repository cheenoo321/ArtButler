// Shared editable Bézier boundaries for proposed parts.
let traceSelected=new Set(),tracePath=-1,traceNode=-1,traceCache=null,traceTool="move",cutDraft=null;
function traceReset(){traceTool='move';cutDraft=null;traceSelected.clear();tracePath=traceNode=-1;traceCache=null}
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
 const opacity=+$('traceOpacity').value/100;
 for(const [id,p] of traceShapes()){c.fillStyle='hsla('+((id*137.508)%360)+',78%,62%,'+(traceSelected.has(id)?Math.min(.8,opacity+.24):opacity)+')';c.fill(p,'nonzero');}
 c.lineWidth=1.5/z;c.strokeStyle='#f8a8d5';
 for(let i=0;i<g.paths.length;i++){const p=g.paths[i];if(!traceVisible(p))continue;c.beginPath();appendTracePath(c,p);c.strokeStyle=i===tracePath&&mode==='traceEdit'?'#fff':'#fa9dce';c.lineWidth=(i===tracePath&&mode==='traceEdit'?2.5:1.2)/z;c.stroke()}
 if(mode==='traceCut'&&cutDraft){const pts=[cutDraft.startPoint,...cutDraft.points];c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))c.lineTo(p.x,p.y);c.strokeStyle='#fff';c.lineWidth=2/z;c.stroke();for(const p of pts){c.beginPath();c.arc(p.x,p.y,5/z,0,Math.PI*2);c.fillStyle='#fff';c.fill()}}
 if(mode!=='traceEdit')return;
 if(traceTool!=='move'){for(const p of g.paths){if(!traceVisible(p))continue;for(let i=0;i<p.nodes.length;i++){const a=p.nodes[i],locked=(!p.closed&&(i===0||i===p.nodes.length-1))||(p.closed&&i===0&&g.paths.some(other=>other!==p&&(other.start===p.start||other.end===p.start)));c.beginPath();c.arc(a.x,a.y,(locked?3:4)/z,0,Math.PI*2);c.fillStyle=locked?'#b0a3af':'#ffafd7';c.fill();c.strokeStyle='#45313c';c.lineWidth=1/z;c.stroke()}}return}
 if(!g.paths[tracePath])return;
 const p=g.paths[tracePath];
 for(let i=0;i<p.nodes.length;i++){const a=p.nodes[i];if(i===traceNode){for(const type of ['i','o']){if(!p.closed&&(type==='i'&&i===0||type==='o'&&i===p.nodes.length-1))continue;const x=a.x+a[type+'x'],y=a.y+a[type+'y'];c.beginPath();c.moveTo(a.x,a.y);c.lineTo(x,y);c.lineWidth=1/z;c.strokeStyle='#fff';c.stroke();if(Math.hypot(x-a.x,y-a.y)*z>1){c.beginPath();c.arc(x,y,4/z,0,Math.PI*2);c.fillStyle='#fff';c.fill()}}}c.beginPath();c.arc(a.x,a.y,5/z,0,Math.PI*2);c.fillStyle=i===traceNode?'#fff':'#ffa6d2';c.fill();c.strokeStyle='#45313c';c.lineWidth=1/z;c.stroke()}
}
function traceControls(){
 const g=active?.trace,busy=loading||exporting,p=g?.paths[tracePath],n=p?.nodes[traceNode];
 $('autoTrace').disabled=!active||busy;
 for(const id of ['traceEdit','traceSelect','showTrace','traceOpacity','clearTraceSelection'])$(id).disabled=!g||busy;
 $('traceMerge').disabled=busy||traceSelected.size<2;
 $('traceExtract').disabled=busy||!traceSelected.size;
 $('traceExtractAll').disabled=busy||!g?.regions.length;
 $('traceUnmerge').disabled=busy||!g?.regions.some(r=>r.group!=null&&traceSelected.has(r.group));
 for(const id of ['traceAdd','traceErase','traceMove'])$(id).disabled=busy||!g;
 $('traceCut').disabled=busy||!g||traceSelected.size!==1;
 $('traceCutTools').hidden=mode!=='traceCut';$('traceBackCut').disabled=!cutDraft?.points.length;
 $('traceEraserSizeLabel').hidden=traceTool!=='erase';
 for(const [id,tool] of [['traceAdd','add'],['traceErase','erase'],['traceMove','move']])$(id).classList.toggle('active',traceTool===tool);
 $('traceToolHint').textContent=traceTool==='add'?'Tap any visible curve repeatedly to add points.':traceTool==='erase'?'Scrub over points to delete them. Shared junctions stay protected.':'Tap a curve, then drag points or handles.';
 $('traceDelete').disabled=busy||!n||p.nodes.length<=(p.closed?3:2)||!canDeleteTraceNode(g,p,traceNode);
 $('traceCorner').disabled=busy||!n;$('traceSmooth').disabled=busy||!n;
 $('traceEditTools').hidden=mode!=='traceEdit';
 $('traceCount').textContent=g?traceShapes().size+' suggested parts · '+traceSelected.size+' selected':'No suggested parts yet';
}
function traceWorker(rgba,ref,w,h,s){return new Promise((resolve,reject)=>{const job=new Worker('engine/trace.js?v=01100');job.onmessage=e=>{job.terminate();e.data.error?reject(Error(e.data.error)):resolve(e.data.g)};job.onerror=e=>{job.terminate();reject(Error(e.message||'Trace worker failed'))};const transfers=[rgba.buffer];if(ref)transfers.push(ref.buffer);job.postMessage({rgba:rgba.buffer,ref:ref?.buffer,w,h,s},transfers)})}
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
 snap();l.trace=g;traceReset();$('showTrace').checked=true;setMode('traceSelect');say(g.regions.length+' candidate regions · tap to select or edit boundaries.');
 }catch(err){say('Trace failed: '+err.message)}finally{loading=false;controls();draw()}
}
function traceCubic(a,b){return [a,{x:a.x+a.ox,y:a.y+a.oy},{x:b.x+b.ix,y:b.y+b.iy},b]}
const traceLerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function traceSplit(a,b,t){const [A,B,C,D]=traceCubic(a,b),e=traceLerp(A,B,t),f=traceLerp(B,C,t),g=traceLerp(C,D,t),h=traceLerp(e,f,t),i=traceLerp(f,g,t),m=traceLerp(h,i,t);return {a:e,b:g,m,h,i}}
function traceHit(p,only=-1,region=null){
 const g=active.trace;let hit=null,best=13;
 for(let k=0;k<g.paths.length;k++){if(only>=0&&k!==only)continue;const path=g.paths[k];if(!traceVisible(path)||region!=null&&path.left!==region&&path.right!==region)continue;const ns=path.nodes;for(let i=0;i<ns.length-(path.closed?0:1);i++){const a=ns[i],b=ns[(i+1)%ns.length];let old=toView(a);const steps=Math.min(100,Math.max(10,Math.ceil(z*(Math.hypot(b.x-a.x,b.y-a.y)+Math.hypot(a.ox,a.oy)+Math.hypot(b.ix,b.iy))/10)));for(let j=1;j<=steps;j++){const t=j/steps,q=toView(traceSplit(a,b,t).m),dx=q.x-old.x,dy=q.y-old.y,d=dx*dx+dy*dy,u=d?Math.max(0,Math.min(1,((p.x-old.x)*dx+(p.y-old.y)*dy)/d)):0,dist=Math.hypot(p.x-old.x-u*dx,p.y-old.y-u*dy);if(dist<best){best=dist;hit={k,i,t:Math.max(.001,Math.min(.999,(j-1+u)/steps))}}old=q}}}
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
function traceCutTap(p,q){
 const g=active.trace,id=traceSelected.values().next().value,region=g.regions.find(r=>r.id===id);
 if(!region||traceSelected.size!==1||g.regions.filter(r=>(r.group??r.id)===id).length!==1){say('Select exactly one unmerged part first.');return}
 const hit=traceHit(p,-1,id);
 if(!cutDraft){if(!hit){say('Tap the selected part’s outline to start.');return}const ns=g.paths[hit.k].nodes,startPoint=traceSplit(ns[hit.i],ns[(hit.i+1)%ns.length],hit.t).m;cutDraft={start:hit,startPoint,points:[]};controls();say('Tap inside the part, then tap its outline to finish.');draw();return}
 if(!hit){const c=newCanvas(1,1).getContext('2d');if(!c.isPointInPath(cutRegionPath(g,region),q.x,q.y)){say('Keep the divider inside the selected part.');return}cutDraft.points.push(q);controls();draw();return}
 try{const c=newCanvas(1,1).getContext('2d'),result=cutGraph(clone(g),id,cutDraft.start,hit,cutDraft.points,c);snap();active.trace=result.graph;traceCache=null;cutDraft=null;traceSelected=new Set([id,result.nextId]);tracePath=result.seam;traceNode=-1;setMode('traceEdit');say('Part divided into two. Edit the new boundary or select the parts.')}catch(err){say(err.message+' Cancel the divider to start again.')}
}

function tracePointerDown(e,p,q){
 const g=active?.trace;if(!g)return;
 if(!$('showTrace').checked)$('showTrace').checked=true;
 if(mode==='traceCut'){traceCutTap(p,q);return}
 if(mode==='traceSelect'){
  let found=null;const c=newCanvas(1,1).getContext('2d');for(const [id,path] of traceShapes())if(c.isPointInPath(path,q.x,q.y,'nonzero')){found=id;break}
  if(!$('traceMulti').checked)traceSelected.clear();
  if(found!=null){if(traceSelected.has(found))traceSelected.delete(found);else traceSelected.add(found)}controls();draw();return;
 }
 let path=g.paths[tracePath],n=path?.nodes[traceNode];
 if(traceTool==='add'){const hit=traceHit(p);if(!hit){say('Tap a visible boundary.');return}const path=g.paths[hit.k];if(path.nodes.some(n=>near(p,toView(n),5)))return;snap();tracePath=hit.k;traceNode=insertTracePoint(g,hit);traceCache=null;controls();draw();return}
 if(traceTool==='erase'){drag={id:e.pointerId,kind:'traceErase',last:p,saved:false};traceEraseSweep(p,p);draw();return}
 if(n)for(const type of ['i','o'])if(Math.hypot(n[type+'x'],n[type+'y'])*z>8&&near(p,toView({x:n.x+n[type+'x'],y:n.y+n[type+'y']}))){snap();drag={id:e.pointerId,kind:'traceHandle',type};return}
 if(path)for(let i=0;i<path.nodes.length;i++)if(near(p,toView(path.nodes[i]))){traceNode=i;snap();drag={id:e.pointerId,kind:'traceNode'};controls();draw();return}
 const hit=traceHit(p);tracePath=hit?.k??-1;traceNode=-1;
 if(hit){path=g.paths[hit.k];for(let i=0;i<path.nodes.length;i++)if(near(p,toView(path.nodes[i]))){traceNode=i;snap();drag={id:e.pointerId,kind:'traceNode'};break}}
 controls();draw();
}
function tracePointerMove(q){
 if(drag.kind==='traceErase'){const p=toView(q);traceEraseSweep(drag.last,p);drag.last=p;return}
 const g=active.trace,p=g.paths[tracePath],n=p.nodes[traceNode];if(!n)return;
 if(drag.kind==='traceHandle'){n[drag.type+'x']=q.x-n.x;n[drag.type+'y']=q.y-n.y}
 else {
  const x=Math.max(0,Math.min(W,q.x)),y=Math.max(0,Math.min(H,q.y));
  const junction=traceNode===0?p.start:!p.closed&&traceNode===p.nodes.length-1?p.end:null;
  n.x=x;n.y=y;
  if(junction!=null)for(const other of g.paths){if(other.start===junction){other.nodes[0].x=x;other.nodes[0].y=y}if(!other.closed&&other.end===junction){other.nodes.at(-1).x=x;other.nodes.at(-1).y=y}}
 }
 traceCache=null;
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
 for(const id of ['traceEdit','traceSelect','traceCut'])$(id).onclick=()=>{traceTool='move';cutDraft=null;$('showTrace').checked=true;setMode(id);controls()};
 $('showTrace').onchange=draw;$('traceOpacity').oninput=draw;
 for(const id of ['traceThreshold','traceGap','traceMin','traceTolerance'])$(id).oninput=()=>$(id+'Out').textContent=$(id).value;
 $('clearTraceSelection').onclick=()=>{traceSelected.clear();controls();draw()};
 $('traceMerge').onclick=()=>{if(traceSelected.size<2)return;snap();const group=traceSelected.values().next().value;for(const r of active.trace.regions)if(traceSelected.has(r.group??r.id))r.group=group;traceSelected=new Set([group]);tracePath=traceNode=-1;traceCache=null;controls();draw()};
 $('traceUnmerge').onclick=()=>{snap();for(const r of active.trace.regions)if(traceSelected.has(r.group??r.id))delete r.group;traceReset();controls();draw()};
 for(const [id,tool] of [['traceMove','move'],['traceAdd','add'],['traceErase','erase']])$(id).onclick=()=>{traceTool=tool;controls();draw()};
 $('traceEraserSize').oninput=()=>$('traceEraserSizeOut').textContent=$('traceEraserSize').value;
 $('traceBackCut').onclick=()=>{cutDraft?.points.pop();controls();draw()};
 $('traceCancelCut').onclick=()=>{cutDraft=null;setMode('traceSelect');say('Divider cancelled.')};
 $('traceDelete').onclick=()=>{if($('traceDelete').disabled)return;snap();active.trace.paths[tracePath].nodes.splice(traceNode,1);traceNode=-1;traceCache=null;controls();draw()};
 $('traceCorner').onclick=()=>{if($('traceCorner').disabled)return;snap();Object.assign(active.trace.paths[tracePath].nodes[traceNode],{ix:0,iy:0,ox:0,oy:0});traceCache=null;draw()};
 $('traceSmooth').onclick=()=>{if($('traceSmooth').disabled)return;snap();const p=active.trace.paths[tracePath],ns=p.nodes,n=ns[traceNode],a=ns[(traceNode+ns.length-1)%ns.length],b=ns[(traceNode+1)%ns.length];const dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy)||1,r=Math.min(Math.hypot(n.x-a.x,n.y-a.y),Math.hypot(n.x-b.x,n.y-b.y))*.3;Object.assign(n,{ix:-dx/m*r,iy:-dy/m*r,ox:dx/m*r,oy:dy/m*r});traceCache=null;draw()};
 $('traceExtract').onclick=()=>traceExtract(false);$('traceExtractAll').onclick=()=>traceExtract(true);
}
