/* Local candidate-part tracing. Raster analysis is bounded; output is a shared cubic path graph. */
'use strict';
function neighbors(p,w,h,fn){const x=p%w,y=(p/w)|0;if(x)fn(p-1);if(x<w-1)fn(p+1);if(y)fn(p-w);if(y<h-1)fn(p+w)}
function morph(a,w,h,r,max){if(!r)return a;const t=new Uint8Array(a.length),o=new Uint8Array(a.length);function pass(src,dst,lines,len,stride,step){const q=new Int32Array(len+2*r+2);for(let l=0;l<lines;l++){let head=0,tail=0,b=l*step;for(let j=-r;j<len+r;j++){let v=src[b+Math.max(0,Math.min(len-1,j))*stride];while(tail>head){let k=q[tail-1],u=src[b+Math.max(0,Math.min(len-1,k))*stride];if(max?u>v:u<v)break;tail--}q[tail++]=j;while(q[head]<j-2*r)head++;if(j>=r)dst[b+(j-r)*stride]=src[b+Math.max(0,Math.min(len-1,q[head]))*stride]}}}pass(a,t,h,w,1,w);pass(t,o,w,h,w,1);return o}
function close(a,w,h,r){return morph(morph(a,w,h,r,true),w,h,r,false)}
function foreground(rgba,w,h,background){
 const n=w*h,fg=new Uint8Array(n),q=new Int32Array(n);let transparent=0;
 for(let i=0;i<n;i++){fg[i]=rgba[4*i+3]>=32?1:0;if(rgba[4*i+3]<32)transparent++}
 if(background==='keep'||transparent>n*.003)return fg;
 // Only border-connected near-white pixels are considered removable background.
 const white=i=>{const j=i*4;return rgba[j+3]<32||Math.min(rgba[j],rgba[j+1],rgba[j+2])>=239};
 let head=0,tail=0;function add(i){if(fg[i]&&white(i)){fg[i]=0;q[tail++]=i}}
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 // An opaque image with no white border remains an ordinary foreground.
 while(head<tail)neighbors(q[head++],w,h,add);
 return fg
}
function detectInk(rgba,ref,fg,w,h,s){
 const n=w*h,a=new Uint8Array(n),gray=new Float32Array(n),src=ref||rgba;let sparseAlpha=0;
 for(let i=0;i<n;i++){const j=i*4,al=src[j+3]/255;if(al<.12)sparseAlpha++;gray[i]=255-(255-(.299*src[j]+.587*src[j+1]+.114*src[j+2]))*al}
 if(ref){
   const alphaInk=sparseAlpha>n*.08;
   for(let i=0;i<n;i++)if(fg[i])a[i]=alphaInk?+(src[i*4+3]>=Math.max(22,s.threshold)): +(255-gray[i]>=s.threshold*1.8);
 }else{
   // A line is darker than BOTH sides of a ridge. A one-sided shadow edge alone is not ink.
   const radii=[2,4,7],dirs=[[1,0],[0,1],[1,1],[1,-1]];
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
     if(!fg[i])continue;const g=gray[i];if(g>248-s.threshold*.3)continue;
     let strongest=0;
     for(const r of radii)for(const [dx,dy] of dirs){const u=x-dx*r,v=y-dy*r,X=x+dx*r,Y=y+dy*r;if(u<0||u>=w||v<0||v>=h||X<0||X>=w||Y<0||Y>=h)continue;const p=v*w+u,k=Y*w+X;if(!fg[p]||!fg[k])continue;const delta=Math.min(gray[p],gray[k])-g;if(delta>strongest)strongest=delta}
     if(strongest>=s.threshold)a[i]=1;
   }
 }
 const joined=close(a,w,h,s.gap);
 // A ridge test lacks two side samples near an outer silhouette. Bridge only the
 // short end of detected ink to the silhouette so real seams can divide a part.
 if(!ref){const reach=Math.max(2,s.gap+2),nearInk=morph(joined,w,h,reach,true),inner=morph(fg,w,h,reach,false);
 for(let i=0;i<n;i++)if(fg[i]&&!inner[i]&&nearInk[i])joined[i]=1}
 return joined
}
function labelParts(fg,ink,w,h,minPct){
 const n=w*h,ids=new Int32Array(n),q=new Int32Array(n);let count=0,area=0;for(let i=0;i<n;i++)area+=fg[i];let sizes=[0];
 for(let i=0;i<n;i++){if(!fg[i]||ink[i]||ids[i])continue;const id=++count;let head=0,tail=0;ids[i]=id;q[tail++]=i;while(head<tail){const p=q[head++];neighbors(p,w,h,k=>{if(fg[k]&&!ink[k]&&!ids[k]){ids[k]=id;q[tail++]=k}})}sizes[id]=tail}
 // Small enclosed details are absorbed by adjacent major parts instead of becoming cutouts.
 const min=Math.max(12,Math.round(area*minPct/100));let k=0;const remap=new Int32Array(count+1);
 for(let id=1;id<=count;id++)if(sizes[id]>=min)remap[id]=++k;
 let head=0,tail=0;for(let i=0;i<n;i++){ids[i]=remap[ids[i]];if(ids[i])q[tail++]=i}
 // First reclaim white spaces, then distribute ink to nearest region. This avoids fat fake cut boundaries.
 while(head<tail){let p=q[head++];neighbors(p,w,h,j=>{if(fg[j]&&!ink[j]&&!ids[j]){ids[j]=ids[p];q[tail++]=j}})}
 head=tail=0;for(let i=0;i<n;i++)if(ids[i])q[tail++]=i;
 while(head<tail){let p=q[head++];neighbors(p,w,h,j=>{if(fg[j]&&!ids[j]){ids[j]=ids[p];q[tail++]=j}})}
 // Isolated pieces (even tiny ones) may not have a seed, but should stay independently selectable.
 for(let i=0;i<n;i++){if(!fg[i]||ids[i])continue;const id=++k;head=0;tail=0;ids[i]=id;q[tail++]=i;while(head<tail)neighbors(q[head++],w,h,j=>{if(fg[j]&&!ids[j]){ids[j]=id;q[tail++]=j}});if(tail<8)for(let j=0;j<tail;j++)ids[q[j]]=0}
 return ids
}
function rdp(points,tol){
 if(points.length<=2)return points;const keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1;const stack=[[0,points.length-1]],tt=tol*tol;
 while(stack.length){const [a,b]=stack.pop(),p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,l=dx*dx+dy*dy;let far=tt,index=-1;for(let i=a+1;i<b;i++){const v=points[i],t=l?Math.max(0,Math.min(1,((v.x-p.x)*dx+(v.y-p.y)*dy)/l)):0,d=(v.x-p.x-t*dx)**2+(v.y-p.y-t*dy)**2;if(d>far){far=d;index=i}}if(index>=0){keep[index]=1;stack.push([a,index],[index,b])}}
 return points.filter((_,i)=>keep[i])
}
function fitNodes(raw,closed,tol,sx,sy){
 let pts;
 if(closed){const n=raw.length-1,mid=Math.max(1,Math.floor(n/2));pts=rdp(raw.slice(0,mid+1),tol).slice(0,-1).concat(rdp(raw.slice(mid),tol).slice(0,-1));if(pts.length<3)pts=raw.slice(0,-1).filter((_,i)=>i%Math.max(1,Math.floor(n/4))===0)}
 else pts=rdp(raw,tol);
 return pts.map((p,i)=>{const prev=pts[(i-1+pts.length)%pts.length],next=pts[(i+1)%pts.length];let ix=0,iy=0,ox=0,oy=0;
  if(closed||(i>0&&i<pts.length-1)){const dx=p.x-prev.x,dy=p.y-prev.y,ex=next.x-p.x,ey=next.y-p.y,a=Math.hypot(dx,dy),b=Math.hypot(ex,ey);if(a&&b&&(dx*ex+dy*ey)/(a*b)>.65){const vx=dx/a+ex/b,vy=dy/a+ey/b,m=Math.hypot(vx,vy);const handle=Math.min(a,b)*.29;ix=-vx/m*handle;iy=-vy/m*handle;ox=-ix;oy=-iy}}
  return {x:p.x*sx,y:p.y*sy,ix:ix*sx,iy:iy*sy,ox:ox*sx,oy:oy*sy}
 })
}
// Trace each shared boundary only once, with its left and right region IDs.
function graph(ids,w,h,tol=1.1,sx=1,sy=1){
 const stride=w+1,edges=[],adj=new Map(),paths=[],regions={};
 function add(a,b,left,right){if(left===right)return;const e={a,b,left,right,used:false};edges.push(e);for(const v of [a,b]){let es=adj.get(v);if(!es)adj.set(v,es=[]);es.push(e)}}
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
   const a=y*stride+x;
   if(x<w)add(a,a+1,y?ids[(y-1)*w+x]:0,y<h?ids[y*w+x]:0);
   if(y<h)add(a,a+stride,x<w?ids[y*w+x]:0,x?ids[y*w+x-1]:0)
 }
 const same=(e,f)=>(e.left===f.left&&e.right===f.right)||(e.left===f.right&&e.right===f.left);
 const endpoint=(v,e)=>{const es=adj.get(v);return es.length!==2||!same(es[0],es[1])};
 function trace(first,start){
  let e=first,v=start,raw=[v],left=v===e.a?e.left:e.right,right=v===e.a?e.right:e.left;
  while(e&&!e.used){e.used=true;v=e.a===v?e.b:e.a;raw.push(v);if(v===start)break;if(endpoint(v,e))break;e=adj.get(v).find(f=>!f.used&&same(e,f))}
  const closed=raw[0]===raw[raw.length-1],coords=raw.map(v=>({x:v%stride,y:Math.floor(v/stride)}));
  const ns=fitNodes(coords,closed,tol,sx,sy);if(ns.length<(closed?3:2))throw Error('Invalid boundary');
  const p={left,right,start:raw[0],end:raw[raw.length-1],closed,nodes:ns,firstDir:[coords[1].x-coords[0].x,coords[1].y-coords[0].y],lastDir:[coords.at(-1).x-coords.at(-2).x,coords.at(-1).y-coords.at(-2).y]};paths.push(p);
 }
 for(const e of edges)if(!e.used&&(endpoint(e.a,e)||endpoint(e.b,e)))trace(e,endpoint(e.a,e)?e.a:e.b);
 for(const e of edges)if(!e.used)trace(e,e.a);
 for(let i=0;i<paths.length;i++){const p=paths[i];for(const [id,sign] of [[p.right,1],[p.left,-1]])if(id){const r=regions[id]??=( {id,refs:[],rings:[],area:0});r.refs.push(sign*(i+1))}}
 for(const id of ids)if(id&&regions[id])regions[id].area++;
 const startOf=r=>r>0?paths[r-1].start:paths[-r-1].end,endOf=r=>r>0?paths[r-1].end:paths[-r-1].start;
 const direction=(r,end)=>{const p=paths[Math.abs(r)-1];return r>0?(end?p.lastDir:p.firstDir):(end?p.firstDir:p.lastDir).map(x=>-x)};
 for(const r of Object.values(regions)){const remaining=new Set(r.refs),byStart=new Map();for(const ref of r.refs){const a=startOf(ref);if(!byStart.has(a))byStart.set(a,[]);byStart.get(a).push(ref)}
  while(remaining.size){let ref=remaining.values().next().value,ring=[ref],start=startOf(ref);remaining.delete(ref);while(endOf(ref)!==start){const choices=(byStart.get(endOf(ref))||[]).filter(x=>remaining.has(x));if(!choices.length)throw Error('Open region boundary');const d=direction(ref,true);choices.sort((a,b)=>{const turn=x=>{const e=direction(x,false);let t=Math.atan2(d[0]*e[1]-d[1]*e[0],d[0]*e[0]+d[1]*e[1]);return t < -3 ? Math.PI:t};return turn(b)-turn(a)});ref=choices[0];ring.push(ref);remaining.delete(ref)}r.rings.push(ring)}
  delete r.refs;
 }
 return {paths,regions:Object.values(regions).sort((a,b)=>b.area-a.area)}
}
function traceParts(rgba,ref,w,h,s={}){
 const settings={threshold:32,gap:2,minPct:1.5,tolerance:1.25,background:'auto',W:w,H:h,...s};
 const fg=foreground(rgba,w,h,settings.background),ink=detectInk(rgba,ref,fg,w,h,settings),ids=labelParts(fg,ink,w,h,settings.minPct);
 const g=graph(ids,w,h,settings.tolerance,settings.W/w,settings.H/h);
 // Budget prevents a pathological textured image from flooding the UI.
 if(g.paths.length>3000||g.regions.length>800)throw Error('Too many candidate parts. Raise Minimum part size or Ink contrast, then trace again.');
 return g
}
if(typeof self!=='undefined')self.onmessage=e=>{try{const {rgba,ref,w,h,s}=e.data;const g=traceParts(new Uint8ClampedArray(rgba),ref?new Uint8ClampedArray(ref):null,w,h,s);self.postMessage({g})}catch(err){self.postMessage({error:String(err.message||err)})}};
if(typeof module!=='undefined')module.exports={traceParts,graph,labelParts,foreground,detectInk,fitNodes};
