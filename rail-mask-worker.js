// U²-Net small (Qin et al., 2020, Apache 2.0), unchanged rembg ONNX export.
// https://huggingface.co/nfa04/u2netp-onnx • ONNX Runtime Web (MIT).
// All inference runs locally. Only runtime files and model weights are fetched.
const dist='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const model='https://huggingface.co/nfa04/u2netp-onnx/resolve/main/u2netp.onnx';
let session;
async function init(){
 importScripts(dist+'ort.wasm.min.js');
 ort.env.wasm.numThreads=1;
 ort.env.wasm.wasmPaths=dist;
 const response=await fetch(model,{credentials:'omit',cache:'force-cache',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Model unavailable');
 const bytes=await response.arrayBuffer();
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 const sha=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(sha!=='309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8')throw Error('Model mismatch');
 return ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
}
// SegFormer B0 clothes, mattmdjaga (MIT), Xenova ONNX export.
// https://huggingface.co/Xenova/segformer_b0_clothes
let parser;
async function garmentSession(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const url='https://huggingface.co/Xenova/segformer_b0_clothes/resolve/main/onnx/model_quantized.onnx';
  const response=await fetch(url,{signal:controller.signal,credentials:'omit',cache:'force-cache',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Clothing model unavailable');
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength>6000000||bytes.byteLength<3500000)throw Error('Unexpected model size');
  return await ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
 }finally{clearTimeout(timer)}
}
async function clothes(pixels,pants){
 const net=await(parser??=garmentSession());
 const n=320*320,input=new Float32Array(3*n);
 for(let i=0;i<n;i++){
  input[i]=(pixels[4*i]/255-.485)/.229;
  input[i+n]=(pixels[4*i+1]/255-.456)/.224;
  input[i+2*n]=(pixels[4*i+2]/255-.406)/.225;
 }
 const tensor=new ort.Tensor('float32',input,[1,3,320,320]);
 let output;
 try{
  output=await net.run({[net.inputNames[0]]:tensor});
  const logits=output[net.outputNames[0]], [,channels,h,w]=logits.dims;
  if(channels<16||!h||!w)return null;
  const labels=new Uint8Array(w*h),scores=logits.data;
  let other=0,skin=0,target=0,body=0;
  for(let i=0;i<w*h;i++){
   let best=0;
   for(let c=1;c<channels;c++)if(scores[c*w*h+i]>scores[best*w*h+i])best=c;
   if(pants?(best===6||best===8):best===4){labels[i]=255;target++}
   else if(best===4||best===6)other++;
   else if(best===11||best===2||best>=12){
    skin++;
    if(best===11||best===2||best===12||best===13)body++;
   }
  }
  if(target<w*h*.027)return null;
  const mask=new Uint8ClampedArray(n);
  for(let y=0;y<320;y++)for(let x=0;x<320;x++)mask[y*320+x]=labels[Math.floor(y*h/320)*w+Math.floor(x*w/320)];
  return {mask,body:body>w*h*.025||other>w*h*.08,worn:skin>w*h*.015||other>w*h*.07};
 }finally{tensor.dispose?.();if(output)Object.values(output).forEach(t=>t.dispose?.())}
}

// Serialise work to cap mobile memory when both sides change together.
let queue=Promise.resolve();
onmessage=({data})=>{queue=queue.then(()=>processPhoto(data))};
async function processPhoto({id,pixels,pants}){
 try{
  const net=await(session??=init());
  const n=320*320,input=new Float32Array(3*n);
  let peak=1;
  for(let i=0;i<4*n;i+=4)peak=Math.max(peak,pixels[i],pixels[i+1],pixels[i+2]);
  for(let i=0;i<n;i++){
   input[i]=(pixels[4*i]/peak-.485)/.229;
   input[i+n]=(pixels[4*i+1]/peak-.456)/.224;
   input[i+2*n]=(pixels[4*i+2]/peak-.406)/.225;
  }
  const out=await net.run({[net.inputNames[0]]:new ort.Tensor('float32',input,[1,3,320,320])});
  const values=out[net.outputNames[0]].data;
  if(values.length!==n)throw Error('Unexpected mask');
  const alpha=new Uint8ClampedArray(n);
  for(let i=0;i<n;i++)alpha[i]=255*Math.max(0,Math.min(1,(values[i]-.18)/.64));
  Object.values(out).forEach(t=>t.dispose?.());
  let garment=null;
  try{garment=await clothes(pixels,pants)}catch{/* U²-Net remains usable offline. */}
  postMessage({id,alpha,garment},[alpha.buffer]);
 }catch{postMessage({id,error:true})}
};
