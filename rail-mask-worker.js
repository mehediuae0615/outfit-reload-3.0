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
onmessage=async({data:{id,pixels}})=>{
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
  postMessage({id,alpha},[alpha.buffer]);
 }catch{postMessage({id,error:true})}
};
