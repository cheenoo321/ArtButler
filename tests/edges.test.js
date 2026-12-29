const assert=require('node:assert/strict');
const {refine,distance}=require('../engine/edges');
const w=30,h=20,n=w*h,src=new Uint8ClampedArray(n*4);
for(let y=5;y<=14;y++)for(let x=5;x<=24;x++){const i=(y*w+x)*4;src.set(x<15?[200,120,80,255]:[70,130,210,255],i)}
const idx=(x,y)=>4*(y*w+x);
let r=refine(src,w,h,{smooth:0,darkWidth:4,strength:.5,stroke:2});
assert(r[idx(5,10)]<200);assert.equal(r[idx(10,10)],200);
assert.equal(r[idx(3,10)+3],128);assert(r[idx(4,10)]>r[idx(4,10)+2]);
assert(r[idx(25,10)+2]>r[idx(25,10)]);assert.equal(r[idx(0,0)+3],0);
let mask=new Uint8Array(n);for(let y=0;y<h;y++)for(let x=0;x<12;x++)mask[y*w+x]=255;
r=refine(src,w,h,{smooth:2,darkWidth:4,strength:.5,stroke:2},mask);
for(let y=0;y<h;y++)for(let x=12;x<w;x++)assert.deepEqual(r.slice(idx(x,y),idx(x,y)+4),src.slice(idx(x,y),idx(x,y)+4));
assert.deepEqual(refine(src,w,h,{smooth:0,darkWidth:0,strength:0,stroke:0}),src);
const isolated=new Uint8ClampedArray(n*4);isolated.set([255,0,0,255],idx(15,10));
r=refine(isolated,w,h,{smooth:2,darkWidth:0,strength:0,stroke:0});assert.equal(r[idx(15,10)+3],0);
const seed=new Uint8Array(n);seed[10*w+10]=1;const d=distance(seed,w,h,true);assert.equal(d.ix[12*w+11],10*w+10);assert(Math.abs(d.d[12*w+11]-2.41421356)<1e-6);
console.log('Pass: local colors, adaptive stroke coverage, darkening falloff, selected-only treatment, smoothing, no-op and distance map');

// White/bright fringe over a dark pencil contour, with different local hues.
const rim=new Uint8ClampedArray(n*4);
for(let y=3;y<=16;y++)for(let x=3;x<=26;x++){
 const edge=Math.min(x-3,26-x,y-3,16-y),red=x<15;
 rim.set(edge===0?[245,239,224,255]:edge===1?(red?[65,25,22,255]:[38,48,72,255]):(red?[160,62,58,255]:[100,145,198,255]),idx(x,y));
}
const settings={smooth:0,fringeWidth:3,fringeStrength:1,darkWidth:0,strength:0,stroke:2};
r=refine(rim,w,h,settings);
assert.deepEqual([...r.slice(idx(8,3),idx(8,3)+4)],[65,25,22,255],'opaque bright fringe replaced with local pencil color');
assert.deepEqual([...r.slice(idx(20,3),idx(20,3)+4)],[38,48,72,255],'blue side samples its own hue');
assert.deepEqual([...r.slice(idx(8,2),idx(8,2)+4)],[65,25,22,255],'stroke extends cleaned color, not white fringe');
assert.deepEqual([...r.slice(idx(8,4),idx(8,4)+4)],[65,25,22,255],'existing dark line preserved');
assert.deepEqual([...r.slice(idx(8,9),idx(8,9)+4)],[160,62,58,255],'interior unchanged');
mask=new Uint8Array(n);for(let y=0;y<h;y++)for(let x=0;x<15;x++)mask[y*w+x]=255;
r=refine(rim,w,h,settings,mask);
for(let y=0;y<h;y++)for(let x=15;x<w;x++)assert.deepEqual(r.slice(idx(x,y),idx(x,y)+4),rim.slice(idx(x,y),idx(x,y)+4));
assert.equal(r[idx(8,3)],65);
r=refine(rim,w,h,{...settings,fringeStrength:.5,stroke:0});
assert.equal(r[idx(8,3)],155,'strength blends rather than replaces');
assert.deepEqual(refine(rim,w,h,{...settings,fringeStrength:0,stroke:0}),rim);
r=refine(rim,w,h,{...settings,fringeWidth:0.45,stroke:0});
assert(r[idx(8,3)]<100&&r[idx(8,3)]>=65,'subpixel preview width still treats outermost pixel');
const partial=new Uint8ClampedArray(rim);partial[idx(8,3)+3]=190;
r=refine(partial,w,h,{...settings,stroke:0});
assert.equal(r[idx(8,3)],65);assert.equal(r[idx(8,3)+3],190,'keep antialias coverage while correcting color');
console.log('Pass: defringe opaque and partial-alpha bright rim, local hues, strength, stroke source, reduced preview and selective mask');
// Trim removes the contaminated pixels before the adaptive stroke samples.
r=refine(rim,w,h,{...settings,trim:1,fringeWidth:0,stroke:0});
assert.equal(r[idx(8,3)+3],0);assert.deepEqual([...r.slice(idx(8,4),idx(8,4)+4)],[65,25,22,255]);
r=refine(rim,w,h,{...settings,trim:1,fringeWidth:0,stroke:1});
assert.deepEqual([...r.slice(idx(8,3),idx(8,3)+4)],[65,25,22,128]);
assert.deepEqual([...r.slice(idx(20,3),idx(20,3)+4)],[38,48,72,128]);
assert.deepEqual([...r.slice(idx(8,9),idx(8,9)+4)],[160,62,58,255]);
r=refine(rim,w,h,{...settings,trim:2,fringeWidth:0,stroke:0},mask);
for(let y=0;y<h;y++)for(let x=15;x<w;x++)assert.deepEqual(r.slice(idx(x,y),idx(x,y)+4),rim.slice(idx(x,y),idx(x,y)+4));
assert.equal(r[idx(8,3)+3],0);assert.equal(r[idx(8,4)+3],0);
r=refine(rim,w,h,{...settings,trim:.5,fringeWidth:0,stroke:0});assert.equal(r[idx(8,3)+3],128);
r=refine(isolated,w,h,{trim:1,smooth:0,darkWidth:0,strength:0,stroke:2});assert.equal(r[idx(15,10)+3],0);assert.equal(r[idx(14,10)+3],0);
assert.deepEqual(refine(rim,w,h,{trim:0,smooth:0,darkWidth:0,strength:0,stroke:0}),rim);
console.log('Pass: trim removes white rim before stroke, local color and selective mask, fractional preview and complete erosion');
// A continuous backing stroke must overlap the smoothed, semi-transparent
// foreground edge. The old max-coverage algorithm left this edge translucent
// between an opaque interior and an opaque outer stroke.
const soft=new Uint8ClampedArray(n*4);
for(let y=3;y<=16;y++)for(let x=3;x<=26;x++){
 const d=Math.min(x-3,26-x,y-3,16-y);
 soft.set([80,30,24,d===0?90:d===1?160:255],idx(x,y));
}
const opts={smooth:0,stroke:4,darkWidth:0,strength:0};
r=refine(soft,w,h,opts);
assert.equal(r[idx(8,4)+3],255,'inside semi-transparent edge is backed by opaque stroke');
assert.equal(r[idx(8,3)+3],255,'outside semi-transparent edge is also backed');
assert.deepEqual([...r.slice(idx(8,4),idx(8,4)+4)],[80,30,24,255]);
assert.equal(r[idx(8,0)+3],128,'only outer boundary is antialiased');
assert.deepEqual(refine(soft,w,h,{...opts,stroke:0}),soft);
r=refine(soft,w,h,{...opts,stroke:1});
assert.equal(r[idx(8,3)+3],173,'source-over: 90 + 128*(1-90/255)');
const colored=new Uint8ClampedArray(soft);colored.set([150,90,70,160],idx(8,4));
r=refine(colored,w,h,opts);
assert.deepEqual([...r.slice(idx(8,4),idx(8,4)+4)],[124,68,53,255],'foreground detail is composited over solid local color');
mask=new Uint8Array(n);mask[4*w+8]=128;
r=refine(soft,w,h,opts,mask);
assert.equal(r[idx(8,4)+3],208,'partial mask respects opacity');
assert.equal(r[idx(9,4)+3],160,'unmarked pixels unchanged');
const interior=new Uint8ClampedArray(soft);interior[idx(15,10)+3]=180;
r=refine(interior,w,h,{...opts,stroke:1});
assert.equal(r[idx(15,10)+3],180,'distant interior transparency stays unchanged');
// A rotated/curved edge with aggressive smoothing, as in the user's example.
const ww=128,hh=96,round=new Uint8ClampedArray(ww*hh*4);
for(let y=0;y<hh;y++)for(let x=0;x<ww;x++){
 const dx=x-64,dy=y-48,xx=.94*dx+.342*dy,yy=-.342*dx+.94*dy;
 if(xx*xx/48**2+yy*yy/27**2<=1)round.set([105,45,38,255],(y*ww+x)*4);
}
const combo={trim:3,smooth:6,fringeWidth:8,fringeStrength:.45,darkWidth:29,strength:.6,stroke:4};
const front=refine(round,ww,hh,{...combo,stroke:0}),combined=refine(round,ww,hh,combo);
let semi=0;
for(let i=0;i<ww*hh;i++)if(front[i*4+3]>=128&&front[i*4+3]<255){semi++;assert.equal(combined[i*4+3],255,'smoothed interior edge must not leak background');}
assert(semi>20,'test contains a substantial soft contour');
console.log('Pass: opaque inward backing, source-over antialias, local color, selective mask, interior preservation and rotated smoothed contour');
