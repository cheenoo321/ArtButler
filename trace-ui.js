// Shared editable Bézier boundaries for proposed parts.
let traceSelected=new Set(),tracePath=-1,traceNode=-1,traceCache=null,lastTraceTap=null,traceHitContext=null,penAnchor=null;
function traceReset(){penAnchor=null;lastTraceTap=null;traceSelected.clear();tracePath=traceNode=-1;traceCache=null}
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
 const g=active?.trace;if(!g||!$('showTrace').checked)return;
 const opacity=+$('traceOpacity').value/100,mergePreview=mode==='traceMerge'&&drag?.kind==='traceMerge'?drag.groups:null;
 for(const [id,p] of traceShapes()){c.fillStyle='hsla('+(((mergePreview?.has(id)?mergePreview.values().next().value:id)*137.508)%360)+',78%,62%,'+((traceSelected.has(id)||mergePreview?.has(id))?Math.min(.8,opacity+.24):opacity)+')';c.fill(p,'nonzero');}
 c.lineWidth=1.5/z;c.strokeStyle='#f8a8d5';
 for(let i=0;i<g.paths.length;i++){const p=g.paths[i];if(!traceVisible(p))continue;c.beginPath();appendTracePath(c,p);c.strokeStyle=i===tracePath&&mode==='traceEdit'?'#fff':p.open?'#ffe0f0':'#fa9dce';c.lineWidth=(i===tracePath&&mode==='traceEdit'?2.5:1.2)/z;c.stroke()}
 if(mode==='traceAdd'){
  const d=drag?.kind==='tracePen'?drag:null;
  if(d){const a=penAnchor,b=d.anchor,h=d.handle;if(a){c.beginPath();c.moveTo(a.x,a.y);c.bezierCurveTo(a.x+a.ox,a.y+a.oy,b.x-h.x,b.y-h.y,b.x,b.y);c.strokeStyle='#fff';c.lineWidth=2/z;c.stroke()}
   c.beginPath();c.moveTo(b.x-h.x,b.y-h.y);c.lineTo(b.x+h.x,b.y+h.y);c.strokeStyle='#fff';c.lineWidth=1/z;c.stroke();for(const p of [{x:b.x-h.x,y:b.y-h.y},{x:b.x+h.x,y:b.y+h.y}]){c.beginPath();c.arc(p.x,p.y,3/z,0,Math.PI*2);c.fillStyle='#fff';c.fill()}
  }
  const a=d?.anchor||penAnchor;if(a){c.beginPath();c.arc(a.x,a.y,6/z,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.strokeStyle='#df71b0';c.stroke()}
 }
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
 for(const id of ['traceEdit','traceSelect','traceErase','traceMerge','showTrace','traceOpacity','clearTraceSelection'])$(id).disabled=!g||busy;
 $('traceAdd').disabled=!active||busy;
 $('traceExtract').disabled=busy||!traceSelected.size;
 $('traceExtractAll').disabled=busy||!g?.regions.length;
 $('traceUnmerge').disabled=busy||!g?.regions.some(r=>r.group!=null&&traceSelected.has(r.group));
 $('traceEraserSizeLabel').hidden=mode!=='traceErase';
 $('traceToolHint').textContent=({traceAdd:penAnchor?'Tap the next anchor, or drag to create handles. Finish line to start another.':'Tap a starting point. Tap or drag to add anchors; close the loop to create a part.',traceErase:'Scrub over points to erase them. Shared junctions stay protected.',traceMerge:'Scrub across the parts to join. Lift to merge.',traceEdit:'Tap a curve to add a point, drag points or handles, double-tap a point to delete.',traceSelect:'Tap parts for extraction or unmerge.'})[mode]||'';
 $('traceToolHint').hidden=!$('traceToolHint').textContent;
 $('traceCorner').disabled=busy||!n;$('traceSmooth').disabled=busy||!n;
 $('traceEditTools').hidden=mode!=='traceEdit';if($('finishPen')){$('finishPen').hidden=mode!=='traceAdd';$('finishPen').disabled=!penAnchor||busy;}
 $('traceCount').textContent=g?traceShapes().size+' enclosed parts · '+traceSelected.size+' selected':'No enclosed parts yet';
}
function traceWorker(rgba,ref,w,h,s){return new Promise((resolve,reject)=>{const job=new Worker('engine/trace.js?v=01131');job.onmessage=e=>{job.terminate();e.data.error?reject(Error(e.data.error)):resolve(e.data.g)};job.onerror=e=>{job.terminate();reject(Error(e.message||'Trace worker failed'))};const transfers=[rgba.buffer];if(ref)transfers.push(ref.buffer);job.postMessage({rgba:rgba.buffer,ref:ref?.buffer,w,h,s},transfers)})}
async function tracePixels(file,w,h){const im=await bitmap(file),c=newCanvas(w,h);try{const k=c.getContext('2d',{willReadFrequently:true});k.drawImage(im,0,0,w,h);return k.getImageData(0,0,w,h).data}finally{im.close();c.width=c.height=1}}
async function generateTrace(){
 if(!active||loading||exporting)return;
 if(active.trace&&!active.trace.manual&&!confirm('Replace the current automatic trace and its edits?'))return;
 const l=active,source=$('traceSource').value,ref=source==='art'?null:referenceFile;
 if(source==='ref'&&!ref){say('Import an aligned lineart reference first.');return}
 const ratio=Math.min(1,1600/Math.max(W,H)),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
 loading=true;controls();say('Finding likely part boundaries…');
 try{const rgba=await tracePixels(l.file,w,h),r=ref?await tracePixels(ref,w,h):null;
 let g=await traceWorker(rgba,r,w,h,{threshold:+$('traceThreshold').value,gap:+$('traceGap').value,minPct:+$('traceMin').value,tolerance:+$('traceTolerance').value,background:$('traceBackground').value,W,H});
 if(active!==l)return;if(!g.regions.length){say('No foreground found. Try Keep background.');return}
 if(l.trace?.manual&&l.trace.paths.length){const previous=clone(l.trace);g=netAdd(g,previous.paths.flatMap(netPathCurves),traceContext(),null,previous)}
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
function tracePointerDown(e,p,q){
 const g=active?.trace;if(!g)return;
 if(!$('showTrace').checked)$('showTrace').checked=true;
 if(mode==='traceSelect'){const found=tracePartAt(q);if(!$('traceMulti').checked)traceSelected.clear();if(found!=null){if(traceSelected.has(found))traceSelected.delete(found);else traceSelected.add(found)}controls();draw();return}
 if(mode==='traceMerge'){drag={id:e.pointerId,kind:'traceMerge',last:p,groups:new Set()};traceMergeSweep(p,p);draw();return}
 if(mode==='traceAdd'){
 if(q.x<0||q.y<0||q.x>W||q.y>H)return;
 const node=traceNearestNode(p),hit=node?null:traceHit(p,-1,null,g,9),n=node?.node;
 const a=n?{x:n.x,y:n.y}:hit?traceSplit(g.paths[hit.k].nodes[hit.i],g.paths[hit.k].nodes[(hit.i+1)%g.paths[hit.k].nodes.length],hit.t).m:q;
 drag={id:e.pointerId,kind:'tracePen',start:p,anchor:a,handle:{x:0,y:0},contact:!!(node||hit)};draw();return}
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
 if(drag.kind==='tracePen'){if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>3){const initial=toImage(drag.start);drag.handle={x:q.x-initial.x,y:q.y-initial.y}}else drag.handle={x:0,y:0};return}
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
 if(kind==='tracePen'){
  tracePointerMove(q);const b=drag.anchor,h=drag.handle,a=penAnchor;
  const next={...b,ox:h.x,oy:h.y};
  if(!a){penAnchor=next;say('Starting point placed. Tap or drag the next point.');return}
  if(netDist(a,b)<.5){penAnchor=null;say('Line finished.');return}
  try{const before=traceShapes().size,g=netAdd(clone(active.trace),[[{x:a.x,y:a.y},{x:a.x+a.ox,y:a.y+a.oy},{x:b.x-h.x,y:b.y-h.y},{x:b.x,y:b.y}]],traceContext());snap();active.trace=g;traceCache=null;traceSelected.clear();tracePath=traceNode=-1;penAnchor=drag.contact?null:next;const after=traceShapes().size;say(after>before?(after-before)+' new enclosed part(s).':drag.contact?'Connected to existing boundary.':'Vector added. Continue the line or finish.')}catch(err){say('Vector not added: '+err.message)}
  return;
 }
 if(kind==='traceTap'){if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<6)traceTap(p);return}
 tracePointerMove(q);if(kind==='traceNode'&&!drag.saved)traceTap(p);
 else if(kind==='traceNode'&&drag.saved){
  const g=active.trace,path=g.paths[tracePath],n=path?.nodes[traceNode];if(!n)return;
  let target=null,best=10;for(const other of g.paths){if(other===path||!traceVisible(other))continue;for(const v of other.nodes){const d=netDist(toView(n),toView(v));if(d<best){const sourceJ=traceNode===0?path.start:!path.closed&&traceNode===path.nodes.length-1?path.end:null;const vi=other.nodes.indexOf(v),targetJ=vi===0?other.start:!other.closed&&vi===other.nodes.length-1?other.end:null;if(sourceJ!=null&&sourceJ===targetJ)continue;best=d;target=v}}}
  if(target){try{const copy=clone(g),p=copy.paths[tracePath],node=p.nodes[traceNode],junction=traceNode===0?p.start:!p.closed&&traceNode===p.nodes.length-1?p.end:null;node.x=target.x;node.y=target.y;if(junction!=null)for(const o of copy.paths){if(o.start===junction){o.nodes[0].x=target.x;o.nodes[0].y=target.y}if(!o.closed&&o.end===junction){o.nodes.at(-1).x=target.x;o.nodes.at(-1).y=target.y}}active.trace=netAdd(copy,[],traceContext(),{x:target.x,y:target.y});traceCache=null;tracePath=traceNode=-1;traceSelected.clear();say('Points joined at a shared intersection.')}catch(err){say('Could not join points: '+err.message)}}
 }
}
async function traceExtract(all){
 if(!active?.trace||loading||exporting)return;
 const l=active,targets=[...traceShapes()].filter(([id])=>all||traceSelected.has(id));if(!targets.length)return;
 if(targets.length>40&&!confirm('Create '+targets.length+' layers? This may take a while on iPad.'))return;
 loading=true;controls();let im,c,k,count=0;
 try{im=await bitmap(l.file);c=newCanvas(W,H);k=c.getContext('2d');for(const [id,p] of targets){say('Extracting '+(count+1)+' / '+targets.length+'…');k.clearRect(0,0,W,H);k.save();k.clip(p,'nonzero');k.drawImage(im,0,0);k.restore();const b=await blobOf(c),part=await createLayer(b,l.name+' part '+id);layers.push(part);count++;l.include=false;renderList();await new Promise(r=>setTimeout(r,0))}say(count+' parts created · original canvas size and placement. Select a part for edge refinement.')}
 catch(err){say('Extraction stopped after '+count+' parts: '+err.message)}finally{im?.close();if(c)c.width=c.height=1;loading=false;renderList();draw()}
}
function startDivider(){
 if(!active||loading||exporting)return;
 if(mode==='traceAdd'){setMode('idle');return}
 // Legacy manual path used symmetric handles and auto-closed at 3 anchors.
 // Convert it exactly once on first pen activation, preserving old saved data until then.
 if(nodes.length>=2){
  try{
   const closed=nodes.length>=3,cs=[];
   for(let i=0;i<nodes.length-(closed?0:1);i++){
    const a=nodes[i],b=nodes[(i+1)%nodes.length];
    cs.push([{x:a.x,y:a.y},{x:a.x+(a.hx||0),y:a.y+(a.hy||0)},{x:b.x-(b.hx||0),y:b.y-(b.hy||0)},{x:b.x,y:b.y}]);
   }
   const prev=clone(active.trace||{manual:true,paths:[],regions:[]}),ctx=traceContext();
   const g=prev.manual?netAdd(prev,cs,ctx):netAdd(prev,cs,ctx,null,netAdd({manual:true,paths:[],regions:[]},cs,ctx));
   snap();active.trace=g;nodes=[];active.nodes=nodes;traceReset();say('Previous manual path restored in Divider Pen.');
  }catch(e){say('Could not restore old path: '+e.message);return}
 }else if(!active.trace){
  active.trace={manual:true,paths:[],regions:[]};traceReset();
 }
 if(nodes.length===1){const a=nodes[0];snap();nodes=[];active.nodes=nodes;setMode('traceAdd');penAnchor={x:a.x,y:a.y,ox:a.hx||0,oy:a.hy||0};controls();draw();return}
 setMode('traceAdd');
}
function initTrace(){
 $('autoTrace').onclick=generateTrace; $('finishPen').onclick=()=>{penAnchor=null;controls();draw();say('Line finished. Open lines are kept.')};
 for(const id of ['traceEdit','traceSelect','traceErase','traceMerge'])$(id).onclick=()=>toggleMode(id);$('traceAdd').onclick=startDivider;
 $('showTrace').onchange=draw;$('traceOpacity').oninput=draw;
 for(const id of ['traceThreshold','traceGap','traceMin','traceTolerance'])$(id).oninput=()=>$(id+'Out').textContent=$(id).value;
 $('clearTraceSelection').onclick=()=>{traceSelected.clear();controls();draw()};
 $('traceUnmerge').onclick=()=>{snap();for(const r of active.trace.regions)if(traceSelected.has(r.group??r.id))delete r.group;traceReset();controls();draw()};
 $('traceEraserSize').oninput=()=>$('traceEraserSizeOut').textContent=$('traceEraserSize').value;
 $('traceCorner').onclick=()=>{if($('traceCorner').disabled)return;snap();Object.assign(active.trace.paths[tracePath].nodes[traceNode],{ix:0,iy:0,ox:0,oy:0});traceCache=null;draw()};
 $('traceSmooth').onclick=()=>{if($('traceSmooth').disabled)return;snap();const p=active.trace.paths[tracePath],ns=p.nodes,n=ns[traceNode],a=ns[(traceNode+ns.length-1)%ns.length],b=ns[(traceNode+1)%ns.length];const dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy)||1,r=Math.min(Math.hypot(n.x-a.x,n.y-a.y),Math.hypot(n.x-b.x,n.y-b.y))*.3;Object.assign(n,{ix:-dx/m*r,iy:-dy/m*r,ox:dx/m*r,oy:dy/m*r});traceCache=null;draw()};
 $('traceExtract').onclick=()=>traceExtract(false);$('traceExtractAll').onclick=()=>traceExtract(true);
}
