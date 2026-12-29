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
