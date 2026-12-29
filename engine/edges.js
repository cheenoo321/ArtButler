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
 if(!s.smooth&&!s.stroke&&(!s.darkWidth||!s.strength))return out;
 for(let i=0;i<n;i++)alpha[i]=src[i*4+3]/255;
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
 function dark(i){let t=s.darkWidth?clamp(1-(Math.max(0,inn[i]-.5))/s.darkWidth):0;return 1-(s.strength||0)*t*t*(3-2*t)*(mask?mask[i]/255:1)}
 for(let i=0;i<n;i++){
  const k=mask?mask[i]/255:1,j=i*4;
  if(!k)continue;
  let coverage=a[i],ref=i,factor=dark(i);
  if(coverage>0&&alpha[i]<.5&&source[i]>=0)ref=source[i];
  if(s.stroke&&outer.ix[i]>=0&&!inside[i]){
   const ext=clamp(s.stroke+.5-outer.d[i])*k;
   if(ext>coverage){coverage=ext;const q=outer.ix[i];ref=alpha[q]>=.5?q:source[q];factor=dark(q)}
  }
  if(ref<0)ref=i;
  if(coverage>0){for(let c=0;c<3;c++)out[j+c]=src[ref*4+c]*factor}
  out[j+3]=coverage*255;
 }
 return out
}
if(typeof self!=='undefined')self.onmessage=e=>{try{const {rgba,w,h,s,mask}=e.data;const a=refine(new Uint8ClampedArray(rgba),w,h,s,mask?new Uint8Array(mask):null);self.postMessage({rgba:a.buffer},[a.buffer])}catch(err){self.postMessage({error:String(err)})}};
if(typeof module!=='undefined')module.exports={refine,distance,blur};
