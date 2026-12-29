// Chamfer distance transform, tracking the source pixel for adaptive color extension.
function distance(seed,w,h,nearest=false){
 const n=w*h,d=new Float32Array(n),ix=nearest?new Int32Array(n):null;
 for(let i=0;i<n;i++){d[i]=seed[i]?0:1e9;if(ix)ix[i]=seed[i]?i:-1}
 function relax(p,q,k){const v=d[q]+k;if(v<d[p]){d[p]=v;if(ix)ix[p]=ix[q]}}
 for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){
  if(x)relax(p,p-1,1);if(y){relax(p,p-w,1);if(x)relax(p,p-w-1,1.41421356);if(x+1<w)relax(p,p-w+1,1.41421356)}
 }
 for(let y=h-1,p=n-1;y>=0;y--)for(let x=w-1;x>=0;x--,p--){
  if(x+1<w)relax(p,p+1,1);if(y+1<h){relax(p,p+w,1);if(x)relax(p,p+w-1,1.41421356);if(x+1<w)relax(p,p+w+1,1.41421356)}
 }
 return {d,ix}
}
function blur(a,w,h,r){
 if(!r)return a;
 const b=new Float32Array(w*h),o=new Float32Array(w*h),size=2*r+1;
 for(let y=0;y<h;y++){let t=0,p=y*w;for(let k=-r;k<=r;k++)if(k>=0&&k<w)t+=a[p+k];for(let x=0;x<w;x++){b[p+x]=t/size;if(x-r>=0)t-=a[p+x-r];if(x+r+1<w)t+=a[p+x+r+1]}}
 for(let x=0;x<w;x++){let t=0;for(let k=0;k<=r&&k<h;k++)t+=b[k*w+x];for(let y=0;y<h;y++){o[y*w+x]=t/size;if(y-r>=0)t-=b[(y-r)*w+x];if(y+r+1<h)t+=b[(y+r+1)*w+x]}}
 return o
}
const clamp=x=>Math.max(0,Math.min(1,x));
function refine(src,w,h,s,mask){
 const n=w*h,out=new Uint8ClampedArray(src),alpha=new Float32Array(n);
 const trim=Math.max(0,s.trim||0);
 const fw=Math.max(0,s.fringeWidth||0),fs=clamp(s.fringeStrength??1),defringe=fw>0&&fs>0;
 if(!trim&&!s.smooth&&!s.stroke&&(!s.darkWidth||!s.strength)&&!defringe)return out;
 for(let i=0;i<n;i++)alpha[i]=src[i*4+3]/255;
 // Erode the actual opacity silhouette, before smoothing or color extension.
 // Distances to the canvas border are included for art clipped at the canvas.
 // Alpha is now the surviving source, so later sampling cannot resurrect removed colors.
 if(trim){
  const bg=new Uint8Array(n);for(let i=0;i<n;i++)bg[i]=alpha[i]<.5?1:0;
  const d=distance(bg,w,h).d;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   const k=mask?mask[i]/255:1;if(!k)continue;
   const v=Math.min(d[i],x+1,w-x,y+1,h-y);
   const coverage=Math.min(alpha[i],clamp(v-trim));
   alpha[i]+=(coverage-alpha[i])*k;
  }
 }
 const r=Math.max(0,Math.round(s.smooth)), sm=blur(alpha,w,h,r);
 const inside=new Uint8Array(n),outside=new Uint8Array(n),a=new Float32Array(n);
 for(let i=0;i<n;i++){
  // Contrast the blurred alpha to smooth the contour without softening the entire art.
  const k=mask?mask[i]/255:1;
  a[i]=alpha[i]+(clamp((sm[i]-.32)/.36)-alpha[i])*(r?k:0);
  inside[i]=a[i]>=.5?1:0;outside[i]=1-inside[i];
 }
 const inn=distance(outside,w,h).d,outer=distance(inside,w,h,true);
 // If a smoothed edge exposes previously transparent pixels, take color from the original opaque art.
 const orig=new Uint8Array(n);for(let i=0;i<n;i++)orig[i]=alpha[i]>=.5?1:0;
 const source=distance(orig,w,h,true).ix;
 // Find nearby solid pixels beyond the treated edge band. Never use pixels from
 // outside the part; cap sampling distance to avoid borrowing across narrow gaps.
 let core=null;
 if(defringe){
  const reliable=new Uint8Array(n);
  for(let i=0;i<n;i++)reliable[i]=alpha[i]>=.94&&inn[i]>=Math.max(2,fw+.5)?1:0;
  core=distance(reliable,w,h,true);
 }
 const luma=i=>.2126*src[i*4]+.7152*src[i*4+1]+.0722*src[i*4+2];
 function sample(i){
  if(alpha[i]<.5&&source[i]>=0)return source[i];
  return i;
 }
 function fringe(i,ref){
  if(!core)return null;
  const dep=Math.max(0,inn[i]-1);
  if(dep>=fw)return null;
  const q=core.ix[i];
  if(q<0||core.d[i]>fw*2.5+2)return null;
  // A local inward ray can find the actual dark pencil line before it
  // reaches the brighter fill. Keep a genuinely dark line rather than
  // replacing it with the fill or with a uniform black outline.
  let best=q,light=luma(q);
  const x=i%w,y=Math.floor(i/w),dx=q%w-x,dy=Math.floor(q/w)-y;
  const steps=Math.max(Math.abs(dx),Math.abs(dy));
  for(let j=1;j<steps;j++){
   const p=(y+Math.round(dy*j/steps))*w+x+Math.round(dx*j/steps);
   if(alpha[p]<.94)continue;
   const l=luma(p);
   if(l<light){best=p;light=l}
  }
  // Preserve intentional dark lines and leave unrelated interior detail alone.
  // Fade corrections to zero at the chosen inner distance.
  const t=clamp((fw-dep)/Math.max(.5,fw*.5)),weight=fs*t*t*(3-2*t);
  return light+2<luma(ref)||alpha[i]<.5?{ref:best,weight}:null;
 }
 function dark(i){let t=s.darkWidth?clamp(1-(Math.max(0,inn[i]-.5))/s.darkWidth):0;return 1-(s.strength||0)*t*t*(3-2*t)*(mask?mask[i]/255:1)}
 for(let i=0;i<n;i++){
  const k=mask?mask[i]/255:1,j=i*4;
  if(!k)continue;
  let coverage=a[i],from=i,factor=dark(i),weight=k;
  if(s.stroke&&outer.ix[i]>=0&&!inside[i]){
   const ext=clamp(s.stroke+.5-outer.d[i])*k;
   if(ext>coverage){coverage=ext;from=outer.ix[i];factor=dark(from);weight=k}
  }
  if(coverage>0){
   const ref=sample(from),f=fringe(from,ref);
   for(let c=0;c<3;c++){const base=src[ref*4+c];out[j+c]=(f?base+(src[f.ref*4+c]-base)*f.weight*weight:base)*factor}
  }
  out[j+3]=coverage*255;
 }
 return out
}
if(typeof self!=='undefined')self.onmessage=e=>{try{const {rgba,w,h,s,mask}=e.data;const a=refine(new Uint8ClampedArray(rgba),w,h,s,mask?new Uint8Array(mask):null);self.postMessage({rgba:a.buffer},[a.buffer])}catch(err){self.postMessage({error:String(err)})}};
if(typeof module!=='undefined')module.exports={refine,distance,blur};
