(()=>{
'use strict';
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const context=c=>c.getContext('2d',{willReadFrequently:true});
let worker,serial=0,idle;
const tasks=new Map();
function stop(){
 worker?.terminate();worker=null;
 for(const task of tasks.values())task(null);
 tasks.clear();
}
function infer(source,pants){
 const thumb=canvas(320,320),g=context(thumb);
 g.drawImage(source,0,0,320,320);
 const pixels=g.getImageData(0,0,320,320).data;
 return new Promise(resolve=>{
  clearTimeout(idle);
  try{
   if(!worker){
    worker=new Worker('rail-mask-worker.js?v=11');
    worker.onerror=stop;
    worker.onmessage=({data})=>{
     if(data.error){stop();return}
     tasks.get(data.id)?.(data);
     if(!tasks.size)idle=setTimeout(stop,60000);
    };
   }
   const id=++serial,timer=setTimeout(stop,45000);
   tasks.set(id,alpha=>{clearTimeout(timer);tasks.delete(id);resolve(alpha)});
   worker.postMessage({id,pixels,pants},[pixels.buffer]);
  }catch{stop();resolve(null)}
 });
}
// A connected border mask preserves interior white logos, buttons and seams.
function border(data,w,h,tolerance){
 const n=w*h,queue=new Int32Array(n),seen=new Uint8Array(n),mask=new Uint8ClampedArray(n).fill(255);
 const step=Math.max(1,Math.floor(Math.min(w,h)/28)),edge=[];
 for(let i=0;i<w;i+=step)edge.push(i,n-1-i);
 for(let i=0;i<h;i+=step)edge.push(i*w,i*w+w-1);
 const transparent=edge.filter(i=>data[i*4+3]<24).length>edge.length*.15;
 if(transparent)return {mask,transparent};
 const median=k=>edge.map(i=>data[i*4+k]).sort((a,b)=>a-b)[edge.length>>1];
 const r=median(0),g=median(1),b=median(2);
 let head=0,tail=0;
 function visit(i){
  if(seen[i])return;
  seen[i]=1;
  const j=4*i,d=Math.max(Math.abs(data[j]-r),Math.abs(data[j+1]-g),Math.abs(data[j+2]-b));
  if(d>tolerance+8&&data[j+3]>24)return;
  mask[i]=Math.max(0,d-tolerance)*31;
  if(d<=tolerance||data[j+3]<24)queue[tail++]=i;
 }
 for(let x=0;x<w;x++){visit(x);visit(n-x-1)}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 while(head<tail){
  const i=queue[head++];
  if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);
  if(i>=w)visit(i-w);if(i<n-w)visit(i+w);
 }
 return {mask,plain:edge.filter(i=>mask[i]<20).length>edge.length*.95&&tail>n*.13&&tail<n*.91};
}
function bounds(data,w,h,mask,trim=0){
 const rows=new Uint32Array(h),cols=new Uint32Array(w);
 let area=0;
 for(let i=trim*w;i<w*h;i++)if(mask[i]*data[4*i+3]>128*255){
  rows[Math.floor(i/w)]++;cols[i%w]++;area++;
 }
 if(area<w*h*.024||area>w*h*.965)return null;
 const left=cols.findIndex(v=>v>h*.009),top=rows.findIndex(v=>v>w*.012);
 if(left<0||top<0)return null;
 let right=w-1,bottom=h-1;
 while(right>left&&cols[right]<=h*.009)right--;
 while(bottom>top&&rows[bottom]<=w*.012)bottom--;
 const width=right-left+1,height=bottom-top+1;
 // Estimate the collar centre from the upper silhouette and shoulder breadth below it.
 let centres=[],shoulder=0;
 for(let y=top;y<top+height*.28;y++){
  let l=right,r=left;
  for(let x=left;x<=right;x++){
   const i=y*w+x;
   if(mask[i]*data[4*i+3]>128*255){l=Math.min(l,x);r=Math.max(r,x)}
  }
  if(r<=l)continue;
  if(y<top+height*.1)centres.push((l+r)/2);
  else shoulder=Math.max(shoulder,r-l);
 }
 const mid=left+width/2,anchor=centres.sort((a,b)=>a-b)[centres.length>>1]??mid;
 return {left,top,width,height,shoulder,neck:Math.max(mid-width*.09,Math.min(mid+width*.09,anchor))};
}
function upscale(alpha,w,h){
 const src=canvas(320,320),g=context(src),img=g.createImageData(320,320);
 for(let i=0;i<alpha.length;i++)img.data[i*4+3]=alpha[i];
 g.putImageData(img,0,0);
 const dst=context(canvas(w,h));dst.drawImage(src,0,0,w,h);
 const pixels=dst.getImageData(0,0,w,h).data,mask=new Uint8ClampedArray(w*h);
 for(let i=0;i<w*h;i++)mask[i]=pixels[4*i+3];
 return mask;
}
// A hand holding the hem can trigger the person parser. Find the broad shirt
// within the foreground before deciding whether it needs a new shape.
function heldShirt(d,w,h,alpha,garment){
 if(!alpha||!garment?.worn)return null;
 const rows=new Uint32Array(h);
 for(let i=0;i<w*h;i++)if(alpha[i]>127)rows[Math.floor(i/w)]++;
 const peak=rows.slice().sort()[Math.floor(h*.95)];
 if(peak<w*.24)return null;
 const middle=rows.findIndex((n,y)=>n>peak*.62&&rows[y+Math.round(h*.07)]>peak*.62);
 if(middle<0)return null;
 let top=middle,end=middle;
 while(top>0&&rows[top-1]>peak*.105)top--;
 while(end+1<h&&rows[end+1]>peak*.38)end++;
 const height=end-top+1;
 if(height<h*.48||height>peak*1.72||height<peak*.72||end>h*.948)return null;
 let l=w,r=0,tail=0,warm=0;
 const skin=i=>d[i]>56&&d[i]-d[i+1]>9&&d[i+1]-d[i+2]>2&&d[i]-d[i+2]>24;
 for(let y=top;y<=end;y++)for(let x=0;x<w;x++)if(alpha[y*w+x]>127){
  l=Math.min(l,x);r=Math.max(r,x);
 }
 // Require a narrow skin-coloured extension below a wide hem. Reject
 // portraits and folded stacks even if the clothes parser sees a sleeve.
 for(let y=end+1;y<h;y++)for(let x=0;x<w;x++)if(alpha[y*w+x]>127){
  tail++;if(skin(4*(y*w+x)))warm++;
 }
 if(tail<peak*height*.004||warm<tail*.26||rows[top]>.55*peak||
    rows[end-Math.round(height*.05)]<peak*.48||garment.body)return null;
 const out=alpha.slice(),mid=(l+r)/2;
 out.fill(0,0,top*w);out.fill(0,(end+1)*w);
 // Discard isolated slivers from rails above the shoulders.
 for(let y=top;y<top+.3*height;y++){
  let x=0;
  while(x<w){
   if(out[y*w+x]<32){out[y*w+x++]=0;continue}
   const a=x++;
   while(x<w&&out[y*w+x]>=32)x++;
   if(x-a<peak*.075&&Math.abs((a+x)/2-mid)>peak*.18)out.fill(0,y*w+a,y*w+x);
  }
 }
 // Estimate the fabric colour above the occlusion. Warm checks on the
 // garment itself must not be classified as the hand touching the hem.
 const offset=Math.ceil(height*.135),pad=Math.ceil(peak*.014);
 let sample=0,red=0,chroma=0;
 for(let y=end-offset*2;y<end-offset;y++)for(let x=l;x<=r;x++){
  const i=y*w+x,j=i*4;
  if(out[i]>127){
   sample++;red+=d[j];chroma+=d[j]-d[j+1];
  }
 }
 if(!sample)return out;
 const minRed=Math.max(70,red/sample+40),minDiff=Math.max(12,chroma/sample+8);
 const first=new Int32Array(w).fill(end+1);
 for(let y=end-offset+1;y<=end;y++)for(let x=l;x<=r;x++){
  const i=y*w+x,j=i*4;
  if(out[i]&&d[j]>minRed&&d[j]-d[j+1]>minDiff&&d[j]-d[j+2]>16){
   first[x]=Math.min(first[x],y);
  }
 }
 // Extend the same columns of cloth to the hem, feathering the join.
 // Only treat clusters wide enough to be fingers, ignoring isolated noise.
 for(let x=l;x<=r;x++){
  let from=end+1,count=0;
  for(let k=Math.max(l,x-pad);k<=Math.min(r,x+pad);k++){
   if(first[k]<=end){count++;from=Math.min(from,first[k])}
  }
  if(count<Math.max(1,pad*.4))continue;
  for(let y=from-pad;y<=end;y++){
   const i=y*w+x,j=i-w*offset;
   if(!out[i]||out[j]<180)continue;
   const mix=Math.min(1,(y-from+pad+1)/pad);
   for(let c=0;c<3;c++)d[i*4+c]+=mix*(d[j*4+c]-d[i*4+c]);
  }
 }
 return out;
}
async function extract(source,mode='auto',strength=28,type='shirt'){
 // Use the same reviewed cutouts as the storefront for matching catalogue images.
 const cut=type!=='pants'&&mode==='auto'&&typeof source==='string'&&window.RailData?.frontArt?.(source);
 if(cut){
  try{
   const photo=await extract(cut,'border',strength);
   return {...photo,source,preview:true,method:'ক্যাটালগের সাজানো ছবি ব্যবহার করা হয়েছে'};
  }catch{/* The original is still available when the local cutout is missing. */}
 }
 if(typeof source!=='string'&&(!source?.type?.startsWith('image/')||source.type==='image/svg+xml'||source.size>25000000))throw Error('২৫ এমবির মধ্যে JPG, PNG বা WebP ছবি দাও।');
 const img=new Image(),isUrl=typeof source==='string';
 if(isUrl)img.crossOrigin='anonymous';
 const url=isUrl?source:URL.createObjectURL(source);
 try{
  img.src=url;await img.decode();
  const ratio=Math.min(1,1100/Math.max(img.naturalWidth,img.naturalHeight));
  const w=Math.max(1,Math.round(img.naturalWidth*ratio)),h=Math.max(1,Math.round(img.naturalHeight*ratio));
  const src=canvas(w,h),g=context(src);g.drawImage(img,0,0,w,h);
  const image=g.getImageData(0,0,w,h),d=image.data;
  const edge=border(d,w,h,strength);
  let alternate=null,worn=false,fragment=false,mask=edge.mask,method=edge.transparent?'স্বচ্ছ ছবি':'ব্যাকগ্রাউন্ড সরানো হয়েছে';
  if(!edge.transparent&&mode!=='border'){
   const result=await infer(src,type==='pants');
   const smart=result&&upscale(result.alpha,w,h);
   const garment=result?.garment;
   const held=type==='shirt'&&heldShirt(d,w,h,smart,garment);
   if(held){
    mask=held;method='ক্যাটালগের কাট ও হাতার ভাঁজ রাখা হয়েছে';
   }else if(garment?.worn){
    const specific=upscale(garment.mask,w,h);
    const detected=bounds(d,w,h,specific);
    if(detected){
     mask=specific;worn=true;method='ছবি থেকে পোশাকটি আলাদা করা হয়েছে';
     // A parser may recognise just a pocket or several disconnected patches.
     // Keep its colour sample for the automatic form but use the full subject
     // for the optional original view when the garment mask is incomplete.
     const {left,top,width,height}=detected;
     let empty=0,solid=0;
     for(let y=top;y<top+height;y++){
      let row=0;
      for(let x=left;x<left+width;x++)if(specific[y*w+x]>127)row++;
      solid+=row;
      if(row<width*.06)empty++;
     }
     const full=smart&&bounds(d,w,h,smart);
     if(empty>height*.035||solid<width*height*.35||full&&height<full.height*.47){
      if(full){
       const fullSrc=canvas(w,h),fullCtx=context(fullSrc);
       const rgba=fullCtx.createImageData(w,h);
       rgba.data.set(d);
       for(let i=0;i<w*h;i++)rgba.data[i*4+3]=Math.round(d[4*i+3]*smart[i]/255);
       fullCtx.putImageData(rgba,0,0);
       full.fit=shoulderFit(rgba.data,w,full);
       alternate={src:fullSrc,box:full,method:'মূল ছবির কাটিং দেখাচ্ছি। আশপাশের কিছু অংশ থাকতে পারে',source,type};
      }else fragment=true;
     }
    }
   }
   if(!worn&&!held){
    if(smart&&bounds(d,w,h,smart)){
     mask=smart;method='AI দিয়ে ব্যাকগ্রাউন্ড সরানো হয়েছে';
    }else if(garment&&bounds(d,w,h,upscale(garment.mask,w,h))){
     mask=upscale(garment.mask,w,h);method='পোশাকটি আলাদা করা হয়েছে';
    }else if(!edge.plain){
     // For a close-up or heavily folded photo use a central fabric sample.
     fragment=true;mask=new Uint8ClampedArray(w*h);
     for(let y=Math.floor(h*.21);y<Math.ceil(h*.79);y++)mask.fill(255,y*w+Math.floor(w*.22),y*w+Math.ceil(w*.78));
     method='মাঝের অংশ থেকে কাপড়ের রং নেওয়া হয়েছে';
    }else method='সাধারণ পটভূমি সরানো হয়েছে';
   }
  }
  const box=bounds(d,w,h,mask);
  if(!box||(!edge.transparent&&mask===edge.mask&&!edge.plain&&mode==='auto'))throw Error('পোশাকের চারপাশে একটু ফাঁকা জায়গা রেখে আরেকটি ছবি দাও।');
  for(let i=0;i<w*h;i++)d[4*i+3]=Math.round(d[4*i+3]*mask[i]/255);
  g.putImageData(image,0,0);
  box.fit=shoulderFit(d,w,box);
  return {src,box,method,source,worn,fragment,type,alternate};
 }finally{if(!isUrl)URL.revokeObjectURL(url)}
}
// Sample matching points on the two shoulder slopes of the segmented garment.
// A single sleeve, stray pixel or asymmetric print must not determine the tilt.
function shoulderFit(data,w,box){
 const {left,top,width,height,neck}=box;
 const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
 const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
 const profile=[];
 for(let x=left;x<left+width;x++){
  for(let y=top;y<top+height*.32;y++){
   const i=4*(y*w+x)+3;
   if(data[i]>=135&&data[i+4*w]>=135){profile[x]=y-top;break}
  }
 }
 // A thin wire above a widening centre is the hook of an existing hanger.
 // Leave the original wood and fabric intact. Only its wire is replaced by the rail hook.
 const crown=[];
 for(let y=0;y<height*.28;y++){
  let l=Infinity,r=-1,n=0;
  for(let x=left;x<left+width;x++)if(data[4*((top+y)*w+x)+3]>=100){
   n++;l=Math.min(l,x);r=x;
  }
  crown.push({n,center:(l+r)/2,span:r-l+1});
 }
 const start=crown.findIndex((row,i)=>row.n>width*.082&&crown[i+1]?.n>width*.082);
 const stem=crown.slice(0,Math.max(start,0)).filter(row=>row.n>0&&row.span<width*.16&&Math.abs(row.center-neck)<width*.12);
 const hasHook=start>height*.032&&start<height*.24&&stem.length>height*.018;
 const apex=hasHook?Math.max(0,start-Math.round(width*.02)):0;
 const hookX=hasHook?median(stem.slice(-Math.ceil(height*.028)).map(row=>row.center)):neck;
 const near=[];
 for(let x=left;x<left+width;x++)if(profile[x]<height*.065)near.push(x);
 // Width centre stabilises the collar estimate when one shoulder is higher.
 const mid=left+(width-1)/2;
 const anchor=hasHook?hookX:clamp(near.length>width*.06?(near[0]+near.at(-1))/2:neck,mid-width*.02,mid+width*.02);
 const slopes=[],levels=[],gradients=[];
 for(let d=Math.ceil(.17*width);d<width*.34;d++){
  const l=profile[Math.round(anchor-d)],r=profile[Math.round(anchor+d)];
  if(l==null||r==null)continue;
  const step=Math.max(2,Math.round(width*.065));
  const a=profile[Math.round(anchor-d-step)],b=profile[Math.round(anchor+d+step)];
  if(a!=null&&b!=null)gradients.push(((b-r)+(l-a))/(2*step));
  slopes.push((r-l)/(2*d));levels.push((l+r)/2);
 }
 const gradient=gradients.length>width*.055?median(gradients):0;
 const slope=slopes.length>width*.065?median(slopes):0;
 const tilt=clamp(-Math.atan(Math.abs(slope-gradient)<.14?(slope+gradient)/2:slope),-.16,.16);
 const shoulderY=levels.length?median(levels):height*.1;
 return {anchor,tilt,shoulderY,hasHook,apex,hookX};
}
function placement(box,prefs){
 const {left,width,height,neck,fit}=box;
 const crop=height*prefs.trim/100,h=height-crop;
 const anchor=prefs.original?(fit?.hookX??neck):(fit?.anchor??neck);
 const tilt=(prefs.angle??0)*Math.PI/180;
 const cos=Math.cos(tilt),sin=Math.sin(tilt);
 let extent=0,minY=0,maxY=0;
 for(const x of [left-anchor,left+width-anchor])for(const y of [0,h]){
  extent=Math.max(extent,Math.abs(x*cos-y*sin));
  minY=Math.min(minY,x*sin+y*cos);maxY=Math.max(maxY,x*sin+y*cos);
 }
 const scale=Math.min(388/extent,820/(maxY-minY))*prefs.zoom/100;
 const y=(prefs.original?1:38-minY*scale)+prefs.y*9.15;
 return {scale,tilt,anchor,crop,y,depth:Math.max(136,Math.min(250,y+((fit?.shoulderY??height*.1)-crop)*scale+68))};
}
async function reconstruct(base,type,side){
 const {src,pixels}=await RailTailor.render(base,type,side);
 const mask=new Uint8ClampedArray(src.width*src.height).fill(255);
 const box=bounds(pixels,src.width,src.height,mask);
 if(!box)throw Error('পোশাকের আকৃতি তৈরি হয়নি।');
 box.fit=shoulderFit(pixels,src.width,box);box.fit.hasHook=false;
 return {src,box,type,source:base.source,preview:true,method:side==='back'?'সামনের কাপড় থেকে পেছনের আনুমানিক নকশা তৈরি হয়েছে':'কাপড়ের নমুনা থেকে আনুমানিক আকৃতি তৈরি হয়েছে'};
}
function trouserHanger(g,photo,prefs){
 const {src,box:{left,top,width,height,fit}}=photo;
 const crop=height*prefs.trim/100,angle=prefs.angle*Math.PI/180;
 const h=height-crop,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
 const scale=Math.min(732/(width*c+2*h*s),782/(h*c+width*s))*prefs.zoom/100;
 const cx=405+prefs.x*8.1,waist=(prefs.original?1:84)+prefs.y*9.15;
 const clamp=Math.max(54,Math.min(315,width*scale*.29));
 const wood=prefs.finish==='wood';
 g.save();g.translate(cx,waist);g.rotate(angle);
 if(!prefs.original){
  g.strokeStyle='#514944';g.lineWidth=6;g.lineCap='round';
  g.beginPath();g.moveTo(-clamp,-18);g.lineTo(0,-82);g.lineTo(clamp,-18);g.stroke();
  const fill=g.createLinearGradient(0,-37,0,-7);
  (wood?['#7b4a2e','#d9a369','#7b4322']:['#111','#545454','#131313']).forEach((v,i)=>fill.addColorStop(i/2,v));
  g.fillStyle=fill;g.fillRect(-clamp-41,-34,2*clamp+82,28);
 }
 g.drawImage(src,left,top+crop,width,h,-width*scale/2,0,width*scale,h*scale);
 if(!prefs.original)for(const x of [-clamp,clamp]){
  g.fillStyle='#383532';g.fillRect(x-18,-31,36,68);
  g.fillStyle='#9e9b94';g.fillRect(x-14,-27,28,43);
  g.fillStyle='#d0ccc5';g.fillRect(x-11,-21,22,6);
 }
 g.restore();
}
function compose(photo,prefs){
 const {src,box}=photo,{left,top,width,height}=box;
 const result=canvas(810,915),g=context(result);
 if(photo.type==='pants'){trouserHanger(g,photo,prefs);return result}
 const {scale,tilt,anchor,crop,y,depth}=placement(box,prefs);
 if(!prefs.original){
  // Tuck the tips under the fabric at the sampled shoulder line.
  const arm=Math.min(260,Math.max(84,width*scale*.265));
  const wood=prefs.finish==='wood',paint=g.createLinearGradient(0,0,0,150);
  const tones=wood?['#77452a','#e6b57b','#a26339','#683518']:['#101115','#545761','#25262a','#08090b'];
  tones.forEach((v,i)=>paint.addColorStop(i/3,v));
  g.save();g.translate(405,0);g.scale(1,depth/154);g.lineJoin=g.lineCap='round';
  g.fillStyle=paint;g.strokeStyle=tones[3];g.lineWidth=3;
  g.beginPath();g.moveTo(-20,4);g.quadraticCurveTo(0,-2,20,4);
  g.bezierCurveTo(42,43,arm*.85,70,arm,130);
  g.quadraticCurveTo(arm+13,158,arm-18,154);
  g.quadraticCurveTo(0,-18,18-arm,154);
  g.quadraticCurveTo(-arm-13,158,-arm,130);
  g.bezierCurveTo(-arm*.85,70,-42,43,-20,4);g.closePath();g.fill();g.stroke();
  g.strokeStyle=wood?'#f8d7a591':'#ffffff32';g.lineWidth=3;
  for(const side of [-1,1]){
   g.beginPath();g.moveTo(side*20,17);g.quadraticCurveTo(side*45,44,side*(arm-20),117);g.stroke();
  }
  g.restore();
 }
 g.translate(405+prefs.x*8.1,y);g.rotate(tilt);
 g.shadowColor='#20170e26';g.shadowBlur=8;g.shadowOffsetY=5;
 g.drawImage(src,left,top+crop,width,height-crop,(left-anchor)*scale,0,width*scale,(height-crop)*scale);
 return result;
}
const defaults=()=>({finish:'wood',x:0,y:0,zoom:100,trim:0,angle:0,original:false});
async function exportPhoto(photo,prefs=defaults()){
 const blob=await new Promise(r=>compose(photo,prefs).toBlob(r,'image/webp',.91));
 if(!blob||!['image/webp','image/png'].includes(blob.type))throw Error('র‍্যাকের ছবি তৈরি হয়নি।');
 return {blob,source:photo.source,studio:true,preview:!!photo.preview,generated:!!photo.generated,finish:prefs.finish};
}
function stage(mount,onchange,side='front'){
 const label=side==='back'?'পেছনের ছবি':'সামনের ছবি';
 const root=mount.attachShadow({mode:'open'}),q=s=>root.querySelector(s);
 root.innerHTML=`<link rel="stylesheet" href="rail-studio.css?v=8">
  <section class="box">
   <header><b>${label} · হ্যাঙ্গার</b><button type="button" class="reset">রিসেট</button></header>
   <div class="stage"><div class="bar"></div><div class="swing"><svg viewBox="0 0 50 66" aria-hidden="true"><path d="M10 19C10 -2 40 -3 40 17C40 31 25 28 25 43V65" fill="none" stroke="#5b5143" stroke-width="3"/></svg><canvas width="810" height="915"></canvas></div><div class="empty">ছবি বেছে নাও</div></div>
   <div class="message" role="status" aria-live="polite"></div>
   <button type="button" class="reshape retry" hidden>ভাঁজ খুলে নতুন আকৃতি বানাও</button>
   <label class="original"><input type="checkbox">ছবির নিজের হ্যাঙ্গার রাখো</label>
   <div class="row"><button type="button" class="finish" data-tone="wood" aria-pressed="true"><i></i>কাঠের</button>
   <button type="button" class="finish" data-tone="black" aria-pressed="false"><i></i>কালো</button></div>
   <details><summary>অবস্থান ও কাটিং ঠিক করো</summary>
   ${[['zoom','আকার',65,120],['x','ডানে বা বামে',-20,20],['y','উপরে বা নিচে',-8,20],['angle','কাত ঠিক করো',-15,15],['trim','ওপর থেকে কাটো',0,35]].map(([k,v,a,b])=>`<label>${v}<output></output><input aria-label="${v}" type="range" data-key="${k}" min="${a}" max="${b}"></label>`).join('')}
   <label>পটভূমি সরানোর পদ্ধতি<select><option value="auto">স্বয়ংক্রিয় · AI</option><option value="border">এক রঙের পটভূমি</option></select></label>
   <label class="strength" hidden>রঙের সংবেদনশীলতা<input type="range" min="5" max="75" value="28"></label>
   <button class="retry" type="button">আবার সাজাও</button></details>
  </section>`;
 let base,rebuilt,kind='shirt',bakedSource=false;
 let prefs=defaults(),photo,source,sequence=0,job,frame,problem='';
 const canvasEl=q('canvas'),ctx=context(canvasEl);
 function paint(){
  ctx.clearRect(0,0,810,915);q('.swing').hidden=!photo;q('.empty').hidden=!!photo;
  q('.reshape').hidden=!photo||!!source?.basis||!!base?.fragment||!!base?.baked;
  q('.reshape').textContent=photo===rebuilt?'আসল কাটিং দেখাও':'ভাঁজ খুলে নতুন আকৃতি বানাও';
  q('.original input').checked=prefs.original;
  q('.row').hidden=prefs.original;
  if(photo)ctx.drawImage(compose(photo,prefs),0,0);
  root.querySelectorAll('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tone===prefs.finish)));
  root.querySelectorAll('[data-key]').forEach(i=>{i.value=prefs[i.dataset.key];i.previousElementSibling.textContent=i.value+(i.dataset.key==='angle'?'°':'%')});
  onchange?.(photo?canvasEl:null,!!source,!!problem);
 }
 function redraw(){
  cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);
 }
 function fit(){
  if(!photo)return;
  const f=photo.box.fit;
  prefs={...defaults(),finish:prefs.finish,original:f.hasHook,trim:f.hasHook?Math.round(f.apex*100/photo.box.height):0,angle:f.hasHook?0:Math.round(f.tilt*180/Math.PI)};
  if(kind==='pants'&&!prefs.original)prefs.angle=0;
  if(photo.preview)q('.message').textContent=photo.method+'। আসল রং, প্রিন্ট ও পকেট মিলিয়ে সেভ করো।';
  else if(kind==='pants'&&!prefs.original)q('.message').textContent=photo.method+'। ক্লিপ হ্যাঙ্গারে বসানো হয়েছে।';
  else q('.message').textContent=photo.method+(prefs.original?'। ছবির হ্যাঙ্গারটি র‍্যাকের হুকে বসানো হয়েছে।':'। কাঁধ ও কলার মিলিয়ে হ্যাঙ্গারে বসানো হয়েছে।');
  paint();
 }
 async function autoFit(){
  const ticket=sequence;
  if(!source)return;
  if(!photo&&!problem)await job;
  if(ticket!==sequence)return;
  if(problem||q('select').value!=='auto'){
   q('select').value='auto';q('.strength').hidden=true;
   await set(source,true);
  }else fit();
 }
 async function set(file,keep=false,baked=false,type=kind){
  kind=type;
  if(!keep)bakedSource=baked;
  base=rebuilt=null;
  const ticket=++sequence;
  if(!keep){prefs=defaults();q('select').value='auto';q('.strength').hidden=true}
  source=file;photo=null;problem='';job=null;
  const note=q('.message');
  note.textContent=file?'ছবিটি এই ডিভাইসে প্রস্তুত হচ্ছে…':'';note.classList.remove('bad');
  q('.empty').textContent=file?'পটভূমি সরাচ্ছি…':'ছবি বেছে নাও';paint();
  if(!file)return;
  job=(async()=>{
   const original=file.basis||await extract(file,q('select').value,Number(q('.strength input').value),kind);
   if(ticket!==sequence)return;
   base={...original,type:kind,baked:bakedSource};
   if(window.RailData?.isArtwork?.(source)){base.preview=true;base.method='পেছনের আনুমানিক নকশা ব্যবহার করা হয়েছে'}
   if(bakedSource)Object.assign(base.box.fit,{hasHook:true,apex:0,hookX:base.box.neck});
   if(file.basis||RailTailor.needsShape(base,kind)){
    const value=await reconstruct(base,kind,file.basis?'back':side);
    if(ticket!==sequence)return;
    rebuilt=value;
    if(file.basis){rebuilt.source=file;rebuilt.generated=true;prefs.finish=file.finish||'wood'}
   }
   photo=rebuilt||base;
   fit();
  })().catch(err=>{
   if(ticket!==sequence)return;
   problem=err.message||'প্রিভিউ তৈরি হয়নি।';
   note.classList.add('bad');note.textContent=problem;
   q('.empty').textContent='অন্য ছবি বেছে নাও';paint();
  });
  await job;
 }
 q('.reshape').onclick=async()=>{
  if(!photo||!base||source?.basis)return;
  const ticket=sequence,button=q('.reshape');
  button.disabled=true;
  try{
   const next=photo===rebuilt?(base.alternate||base):rebuilt||await reconstruct(base,kind,side);
   if(ticket!==sequence)return;
   if(next!==base&&next!==base.alternate)rebuilt=next;
   photo=next;fit();
  }catch(e){if(ticket===sequence)q('.message').textContent=e.message}
  finally{button.disabled=false}
 };
 q('.original input').onchange=e=>{
  if(!photo)return;
  prefs.original=e.target.checked;
  if(prefs.original)prefs.angle=0;
  q('.message').textContent=prefs.original?'ছবির হ্যাঙ্গার রাখা হয়েছে।':'নতুন হ্যাঙ্গার যোগ হয়েছে।';
  paint();
 };
 q('.reset').onclick=()=>{prefs=defaults();fit()};
 root.querySelectorAll('[data-tone]').forEach(b=>b.onclick=()=>{prefs.finish=b.dataset.tone;paint()});
 root.querySelectorAll('[data-key]').forEach(i=>i.oninput=()=>{prefs[i.dataset.key]=Number(i.value);if(photo)q('.message').textContent='হাতে ঠিক করা অবস্থান দেখানো হচ্ছে।';redraw()});
 q('select').onchange=()=>q('.strength').hidden=q('select').value!=='border';
 q('details .retry').onclick=()=>{if(source)set(source,true)};
 paint();
 return {set,autoFit,async backSource(){
  const ticket=sequence;await job;
  if(!base||!photo||ticket!==sequence)throw Error('আগে সামনের ছবিটি প্রস্তুত করো।');
  return {basis:base,finish:prefs.finish};
 },get source(){return source},get ready(){return !!photo},async snapshot(){
  const ticket=sequence;await job;
  if(q('.reshape').disabled)throw Error('ছবির কাজ শেষ হলে সেভ করো।');
  if(!photo||ticket!==sequence)throw Error(problem||'প্রিভিউ প্রস্তুত হলে আবার সেভ করো।');
  return exportPhoto(photo,{...prefs});
 }};
}
window.RailStudio={stage,extract,compose,exportPhoto,defaults};
})();
