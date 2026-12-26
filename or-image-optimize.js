/* Outfit Reload – safe local photo compression. No paid image transformation API. */
(() => {
  'use strict';
  const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg','image/heic':'heic','image/heif':'heif','image/avif':'avif'};
  const readHeader=async blob=>new Uint8Array(await blob.slice(0,65536).arrayBuffer());
  const str=(bytes,start,n)=>String.fromCharCode(...bytes.slice(start,start+n));
  function signature(b){
    if(b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
    if(b[0]===137&&str(b,1,3)==='PNG')return 'image/png';
    if(str(b,0,4)==='RIFF'&&str(b,8,4)==='WEBP')return 'image/webp';
    if(str(b,0,3)==='GIF')return 'image/gif';
    return '';
  }
  function animated(b,mime){
    if(mime==='image/gif')return true;
    if(mime==='image/webp')return str(b,12,4)==='VP8X'&&!!(b[20]&2);
    if(mime==='image/png'){
      // APNG animation control precedes the first IDAT chunk.
      for(let i=8;i+12<=b.length;){
        const type=str(b,i+4,4);if(type==='acTL')return true;if(type==='IDAT')break;
        const length=((b[i]*0x1000000)+(b[i+1]<<16)+(b[i+2]<<8)+b[i+3]);i+=12+length;
      }
    }
    return false;
  }
  function packageBlob(blob,mime,name=''){
    return {blob:blob.type===mime?blob:new Blob([blob],{type:mime}),mime,ext:extension[mime]||name.split('.').pop()?.replace(/[^a-z0-9]/gi,'').toLowerCase()||'bin'};
  }
  async function decode(blob){
    if(typeof createImageBitmap==='function'){try{return {source:await createImageBitmap(blob),release(){this.source.close?.()}}}catch{}}
    const url=URL.createObjectURL(blob),img=new Image();
    try{
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('Image decoding is not supported'));img.src=url});
      return {source:img,release:()=>URL.revokeObjectURL(url)};
    }catch(e){URL.revokeObjectURL(url);throw e}
  }
  const canvasBlob=(canvas,mime,quality)=>new Promise(resolve=>{try{canvas.toBlob(resolve,mime,quality)}catch{resolve(null)}});
  async function optimize(file,{maxDimension=1440,targetBytes=250000}={}){
    const hdr=await readHeader(file);
    const mime=signature(hdr)||file.type||'application/octet-stream';
    const original=packageBlob(file,mime,file.name||'');
    if(!['image/jpeg','image/png','image/webp'].includes(mime)||animated(hdr,mime)||file.size<=targetBytes)return original;
    let decoded;
    try{
      decoded=await decode(original.blob);
      const src=decoded.source,w=src.width||src.naturalWidth,h=src.height||src.naturalHeight;
      if(!w||!h)return original;
      const factor=Math.min(1,maxDimension/Math.max(w,h));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*factor));canvas.height=Math.max(1,Math.round(h*factor));
      const context=canvas.getContext('2d',{alpha:true});if(!context)return original;
      context.drawImage(src,0,0,canvas.width,canvas.height);
      let result=null,format='image/webp';
      // Safari versions may return PNG from a request for WebP. Verify the actual bytes.
      let test=await canvasBlob(canvas,format,.82);
      if(!test||signature(await readHeader(test))!==format){
        let hasAlpha=false;
        if(mime!=='image/jpeg'){
          const px=context.getImageData(0,0,canvas.width,canvas.height).data;
          for(let i=3;i<px.length;i+=4){if(px[i]!==255){hasAlpha=true;break}}
        }
        format=hasAlpha?'image/png':'image/jpeg';
        test=await canvasBlob(canvas,format,.82);
      }
      if(test&&signature(await readHeader(test))===format)result=test;
      if(format!=='image/png'){
        for(const q of [.76,.70,.64]){
          if(result&&result.size<=targetBytes)break;
          const candidate=await canvasBlob(canvas,format,q);
          if(candidate&&signature(await readHeader(candidate))===format&&(!result||candidate.size<result.size))result=candidate;
        }
      }
      canvas.width=canvas.height=1;
      return result&&result.size<original.blob.size*.9?packageBlob(result,format):original;
    }catch(e){console.warn('Photo optimization unavailable; preserving original:',e.message);return original}
    finally{decoded?.release?.()}
  }
  window.ORImageOptimize={optimize};
})();
