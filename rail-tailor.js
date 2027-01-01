// Local garment reconstruction. Sample contiguous opaque cloth, avoiding the button
// placket, front prints, neckline, waistband and edges. Never mirror a front as a back.
(()=>{
 'use strict';
 const atlases=new Map();
 function loadAtlas(relaxed){
  if(!atlases.has(relaxed)){
   const img=new Image();
   img.src=relaxed?'rail-relaxed.webp?v=1':'rail-garments.webp?v=1';
   atlases.set(relaxed,img.decode().then(()=>img).catch(()=>{atlases.delete(relaxed);throw Error('পোশাকের আকৃতি লোড হয়নি। আবার চেষ্টা করো।')}));
  }
  return atlases.get(relaxed);
 }
 // Measure both cuffs against the centre hem. Use a relaxed shape for
 // incomplete sources. Retain full sleeves when both reach the hem.
 function rolled(photo){
  if(photo.worn||photo.fragment||needsShape(photo,'shirt'))return true;
  const {left,top,width:w,height:h}=photo.box;
  const d=photo.src.getContext('2d',{willReadFrequently:true}).getImageData(left,top,w,h).data;
  function bottom(a,b){
   const start=Math.floor(w*a),end=Math.ceil(w*b);
   for(let y=h-1;y>=0;y--){
    let solid=0;
    for(let x=start;x<end;x++)if(d[(y*w+x)*4+3]>144)solid++;
    if(solid>(end-start)*.22)return y;
   }
   return 0;
  }
  const hem=bottom(.34,.66),leftCuff=bottom(0,.11),rightCuff=bottom(.89,1);
  return Math.min(leftCuff,rightCuff)<hem-h*.065;
 }
 function swatch(src,box,pants){
  const {left,top,width:w,height:h}=box;
  const data=src.getContext('2d',{willReadFrequently:true}).getImageData(left,top,w,h).data;
  const size=Math.min(w,h),candidates=[];
  for(const k of [.205,.16,.115,.08,.045]){
   const n=Math.max(4,Math.floor(size*k));
   if(n>size)continue;
   for(const x0 of (pants?[.25,.75,.34,.66]:[.30,.70,.33,.67,.24,.76]))for(const y0 of [.55,.68,.42,.76,.32]){
    const x=Math.min(w-n,Math.max(0,Math.round(x0*w-n/2))),y=Math.min(h-n,Math.max(0,Math.round(y0*h-n/2)));
    if(!pants&&x<w*.60&&x+n>w*.40&&k>.05)continue;
    let valid=true,min=255,max=0,sum=0,sumSq=0;
    const rgb=[0,0,0];
    for(let j=y;j<y+n&&valid;j++)for(let i=x;i<x+n;i++){
     const p=4*(j*w+i);
     if(data[p+3]<208){valid=false;break}
     for(let c=0;c<3;c++)rgb[c]+=data[p+c];
     const gray=(data[p]+2*data[p+1]+data[p+2])/4;
     sum+=gray;sumSq+=gray*gray;min=Math.min(min,gray);max=Math.max(max,gray);
    }
    if(valid)candidates.push({x,y,n,rgb:rgb.map(t=>t/n/n),contrast:max-min,sd:Math.sqrt(Math.max(0,sumSq/n/n-(sum/n/n)**2)),score:Math.abs(y0-.56)+Math.abs(Math.abs(x0-.5)-(pants?.24:.16))*2});
   }
   if(candidates.length>=24&&k<=.115)break;
  }
  if(!candidates.length)throw Error('কাপড়ের রং বোঝা যাচ্ছে না। পোশাকটি একটু কাছে থেকে দেখাও।');
  // A white inner layer or a print makes an isolated patch unusually noisy.
  // When the majority of the cloth is smooth, only sample low-variance patches.
  const ordered=candidates.map(c=>c.sd).sort((a,b)=>a-b);
  const plain=ordered[Math.floor(ordered.length*.40)]<16;
  const pool=plain?candidates.filter(c=>c.sd<=18&&c.contrast<100):candidates;
  const choices=pool.length?pool:candidates;
  const avg=choices.map(a=>a.rgb);
  const center=[0,1,2].map(i=>avg.map(c=>c[i]).sort((a,b)=>a-b)[avg.length>>1]);
  for(const c of choices)c.score+=(plain?c.sd/35:0)+c.rgb.reduce((v,x,i)=>v+Math.abs(x-center[i]),0)/110+size/c.n*.07;
  const patch=choices.sort((a,b)=>a.score-b.score)[0];
  return {patch,w,data};
 }
 const reflect=(v,n)=>{const a=Math.floor(v)%(2*n);return a<n?a:2*n-a-1};
 async function render(photo,type,side){
  const relaxed=type==='shirt'&&rolled(photo);
  const img=await loadAtlas(relaxed),pants=type==='pants';
  const {patch:p,w,data}=swatch(photo.src,photo.box,pants);
  const col=pants?2:type==='tee'?1:0,row=side==='back'?1:0;
  const src=document.createElement('canvas');src.width=src.height=512;
  const ctx=src.getContext('2d',{willReadFrequently:true});
  if(relaxed){
   const size=img.naturalWidth/2;
   ctx.drawImage(img,size*row,0,size,img.naturalHeight,0,0,512,512);
  }else ctx.drawImage(img,512*col,512*row,512,512,0,0,512,512);
  const image=ctx.getImageData(0,0,512,512),d=image.data;
  const scale=Math.min(photo.box.height/460,photo.box.width/(pants?192:364));
  // Keep fabric repeats continuous across seams, retaining the relief in the neutral form.
  const texture=p.sd<16 ? .24 : .91;
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const i=(y*512+x)*4;
   if(d[i+3]<130){d[i+3]=0;continue}
   const light=(d[i]+d[i+1]+d[i+2])/3;
   const relief=relaxed?(light-144)/159:(light-166)/166;
   const sx=reflect((x+Math.sin(y*.022)*1.4+10*relief+3)*scale,p.n);
   const sy=reflect((y+Math.sin(x*.028)*1.5+7*relief+4)*scale,p.n);
   const j=4*((p.y+sy)*w+p.x+sx);
   for(let c=0;c<3;c++){
    const cloth=p.rgb[c]+texture*(data[j+c]-p.rgb[c]);
    d[i+c]=cloth+relief*(Math.min(cloth,185)*.87+39);
   }
   d[i+3]=Math.min(255,(d[i+3]-130)*2.4);
  }
  ctx.putImageData(image,0,0);
  return {src,pixels:d};
 }
 function needsShape(photo,type){
  const {width,height,fit}=photo.box;
  if(photo.preview||photo.baked)return false;
  if(photo.worn||photo.fragment)return true;
  if(fit.hasHook)return false;
  const ratio=width/height;
  if(type==='pants')return ratio>.83||ratio<.24;
  if(ratio>1.48||ratio<.5)return true;
  // A folded stack starts almost full-width, unlike a collar and shoulders.
  const stripe=Math.max(1,Math.floor(height*.08));
  const {left,top}=photo.box;
  const data=photo.src.getContext('2d',{willReadFrequently:true}).getImageData(left,top,width,stripe).data;
  let filled=0;
  for(let i=3;i<data.length;i+=4)if(data[i]>144)filled++;
  return filled>width*stripe*.72;
 }
 window.RailTailor={render,needsShape};
})();
