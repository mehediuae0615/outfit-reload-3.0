// Only the signed-in owner connects this editor. Reuse the rail's versioned store setting.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),D=window.RailData;
 const mount=$('productRail');
 if(!mount||!D||!window.RailStudio)return;
 const root=mount.attachShadow({mode:'open'}),q=s=>root.querySelector(s);
 root.innerHTML=`<link rel="stylesheet" href="rail-studio.css?v=8">
 <style>.box{background:#f6f8ff;margin:10px 0}small{display:block;color:#5c6681;font-size:13px;margin:6px 0 11px}
 .toggle{justify-content:flex-start;font-weight:650;font-size:16px}.toggle input{width:20px;margin-right:3px}
 .duo{display:grid;grid-template-columns:1fr 1fr;gap:8px}.duo>div,.duo label{min-width:0}.duo{grid-template-columns:repeat(2,minmax(0,1fr))}.duo label{display:grid;grid-template-columns:minmax(0,1fr)}.duo span{min-height:24px}
 #chooseRear{display:block;position:relative;padding:10px;border:1px dashed #8b96bc;border-radius:11px;text-align:center;color:#334baf;background:#fff;overflow:hidden;cursor:pointer}
 #chooseRear:focus-within{outline:2px solid #344798}
 #rearFile{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
 #warning{color:#a13827}select{min-width:0;max-width:100%}
 .views{display:grid;gap:8px}.heading{display:flex;align-items:center;justify-content:space-between;gap:10px}
 .label{font:700 10px system-ui;letter-spacing:1.6px;color:#415aca}.label:before{content:'✦ ';font-size:14px}</style>
 <section class="box"><span class="label">THE RAIL</span>
 <label class="toggle"><input type="checkbox" id="enable" checked>AI দিয়ে হ্যাঙ্গারে সাজিয়ে র‍্যাকে রাখো</label>
 <div id="controls"><small>শুধু র‍্যাকের জন্য আলাদা ছবি তৈরি হবে। সেভের আগে রং, কলার আর হাতা দেখে নাও।</small>
 <label>পণ্যের রং<select id="color"></select></label>
 <div class="duo">${['front','back'].map(side=>{
  const title=side==='back'?'পেছনের ছবি':'সামনের ছবি';
  return `<div><label><span>${title}</span><select id="${side}"></select></label><button type="button" class="fit" id="${side}Fit" aria-label="${title} AI দিয়ে হ্যাঙ্গারে বসাও">✦ AI দিয়ে হ্যাঙ্গারে বসাও</button></div>`;
 }).join('')}</div>
 <label id="chooseRear">＋ পেছনের ছবি আলাদা করে নাও (ঐচ্ছিক)<input type="file" accept="image/*" id="rearFile"></label>
 <button type="button" id="makeBack" class="fit">✦ AI দিয়ে পেছনের ছবি বানাও</button>
 <small id="backHint">পেছনের ছবি না থাকলে সামনের কাপড় থেকে আনুমানিক নকশা তৈরি করতে পারো।</small>
 <small id="warning" role="alert"></small>
 <div class="views"><div id="frontView"></div><div id="backView" hidden></div></div>
 <small>প্রথমবার AI মডেল ডাউনলোড হতে সময় লাগতে পারে। একা পোশাকের ছবি সবচেয়ে ভালো কাজ করে।</small></div></section>`;
 const front=RailStudio.stage(q('#frontView')),back=RailStudio.stage(q('#backView'),null,'back');
 let files=[],db=null,existing=[],generation=0,rearFile=null;
 for(const [side,stage] of [['front',front],['back',back]]){
  q('#'+side+'Fit').onclick=async()=>{
   const start=generation;
   await stage.autoFit();
   if(start===generation)q('#'+side+'View').scrollIntoView({block:'center'});
  };
 }
 q('#rearFile').onchange=e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  rearFile=file;
  if(!q('#back option[value="-2"]'))q('#back').append(new Option('আলাদা ছবি','-2'));
  q('#back').value='-2';preview();
 };
 const type=()=>({'Shirts':'shirt','T-Shirts':'tee','Pants':'pants','Jeans':'pants'})[$('pCategory').value];
 let currentType;
 const enabled=()=>!!db&&!mount.hidden&&q('#enable').checked;
 function colors(){
  const selected=q('#color').value;
  const colors=[...new Set($('pColors').value.split(',').map(v=>v.trim()).filter(Boolean))];
  if(!colors.length)colors.push('Default');
  q('#color').replaceChildren(...colors.map(c=>new Option(c,c)));
  if(colors.includes(selected))q('#color').value=selected;
 }
 function preview(){
  generation++;
  const kind=type(),changed=kind!==currentType;
  currentType=kind;
  const f=files[Number(q('#front').value)],b=q('#back').value==='-2'?rearFile:files[Number(q('#back').value)];
  q('#frontFit').disabled=!f;
  q('#backFit').disabled=!b||f===b;
  q('#warning').textContent=b&&f===b?'সামনে ও পেছনের জন্য আলাদা ছবি বেছে নাও।':'';
  const a=enabled()?f:null,z=enabled()&&b!==f?b:null;
  q('#makeBack').hidden=q('#backHint').hidden=!!b;
  q('#makeBack').disabled=!a;
  q('#makeBack').textContent='✦ AI দিয়ে পেছনের ছবি বানাও';
  q('#backHint').textContent='পেছনের ছবি না থাকলে সামনের কাপড় থেকে আনুমানিক নকশা তৈরি করতে পারো।';
  if(front.source!==a||changed)front.set(a,false,false,kind);
  if(back.source!==z||changed)back.set(z,false,false,kind);
  q('#backView').hidden=!z;
  q('#controls').hidden=!enabled();

 }
 q('#makeBack').onclick=async()=>{
  const start=++generation,button=q('#makeBack'),hint=q('#backHint');
  if(!enabled()||!front.source)return;
  if(back.source?.basis){preview();button.textContent='✦ AI দিয়ে পেছনের ছবি বানাও';return}
  button.disabled=true;hint.textContent='কাপড়ের রং ও প্যাটার্ন মিলিয়ে পেছনের ছবি তৈরি হচ্ছে…';
  try{
   const sample=await front.backSource();
   if(start!==generation)return;
   q('#backView').hidden=false;
   await back.set(sample,false,false,type());
   if(start!==generation)return;
   if(!back.ready)throw Error('পেছনের নকশা তৈরি হয়নি। অন্য ছবি বেছে নাও।');
   button.textContent='তৈরি করা পেছনের ছবি সরাও';
   hint.textContent='আনুমানিক নকশা তৈরি হয়েছে। আসল পেছনের ছবি বাছলে এটি বদলে যাবে।';
   q('#backView').scrollIntoView({block:'center'});
  }catch(e){if(start===generation){back.set(null);q('#backView').hidden=true;hint.textContent=e.message}}
  finally{if(start===generation)button.disabled=false}
 };
 function sync(){
  mount.hidden=!db||!files.length||!type();
  colors();preview();
 }
 function choose(){
  rearFile=null;files=[...existing,...$('pImages').files];
  const options=()=>files.map((f,i)=>new Option((i<existing.length?'আগের ছবি ':'নতুন ছবি ')+(i<existing.length?i+1:i-existing.length+1),String(i)));
  q('#front').replaceChildren(...options());q('#front').value=String(existing.length<files.length?existing.length:0);
  q('#back').replaceChildren(new Option('নেই','-1'),...options());
  sync();
 }
 function clear(){
  generation++;rearFile=null;existing=[];files=[];mount.hidden=true;q('#enable').checked=true;
  front.set(null);back.set(null);q('#color').replaceChildren();
 }
 $('pImages').addEventListener('change',choose);
 q('#color').onchange=()=>{if(back.source?.basis)preview()};
 $('pColors').addEventListener('input',colors);
 $('pCategory').addEventListener('change',sync);
 $('productForm').addEventListener('reset',clear);
 for(const s of ['#front','#back','#enable'])q(s).onchange=preview;
 async function prepare(){
  if(!enabled())return null;
  if(q('#makeBack').disabled&&!q('#makeBack').hidden)throw Error('ছবি তৈরি শেষ হলে সেভ করো।');
  const start=generation,index=Number(q('#front').value),color=q('#color').value;
  if(index===Number(q('#back').value))throw Error('সামনে ও পেছনের জন্য আলাদা ছবি বেছে নাও।');
  const a=await front.snapshot(),b=back.source?await back.snapshot():null;
  if(generation!==start||q('#color').value!==color)throw Error('ছবি বা রং বদলেছে। আবার সেভ করো।');
  return {front:a,back:b,index,color,type:type()};
 }
 async function publish(draft,id,urls,variants){
  if(!draft)return '';
  if(!db)throw Error('র‍্যাকের অ্যাক্সেস নেই।');
  const {color,type}=draft;
  if(variants.length&&!variants.some(v=>D.eq(v.color,color)))throw Error('ভ্যারিয়েন্টে এই রংটি নেই। রং মিলিয়ে র‍্যাক থেকে যোগ করো।');
  const {data:row,error}=await db.from('store_settings').select('value,updated_at').eq('key',D.key).maybeSingle();
  if(error)throw error;
  let products=[];
  if(row?.value==null){
   const result=await db.from('products').select('id,image_urls');
   if(result.error)throw result.error;
   products=result.data;
  }
  const cfg=D.read(row?.value,products);
  const index=cfg.items.findIndex(x=>x.id===id&&D.eq(x.color,color));
  const prev=index<0?{}:cfg.items[index];
  const frontUrl=await RailEditor.upload(draft.front);
  const keepBack=!draft.back&&(!prev.generatedBack||prev.original===urls[draft.index]&&type===prev.type);
  const backUrl=draft.back?await RailEditor.upload(draft.back):keepBack?prev.back||'':'';
  const entry={...prev,id,type,color,front:frontUrl,original:urls[draft.index]||'',back:backUrl,
   generatedBack:draft.back?!!draft.back.generated:keepBack&&!!prev.generatedBack,
   frontIllustration:!!draft.front.preview,backIllustration:draft.back?!!draft.back.preview:keepBack&&!!prev.backIllustration,
   hanger:draft.front.finish,backHanger:draft.back?.finish||(keepBack?prev.backHanger:'')||'',first:prev.first??!cfg.items.length};
  if(index<0)cfg.items.push(entry);else cfg.items[index]=entry;
  const patch={value:JSON.stringify(cfg),updated_at:new Date().toISOString()};
  const change=row?db.from('store_settings').update(patch).eq('key',D.key).eq('updated_at',row.updated_at):
   db.from('store_settings').insert({key:D.key,...patch});
  const result=await change.select('updated_at').single();
  if(result.error||!result.data)throw Error('র‍্যাকের সর্বশেষ তথ্য মিলিয়ে র‍্যাক থেকে ছবিটি যোগ করো।');
  if(!cfg.enabled)return 'র‍্যাকে ছবি সেভ হয়েছে। র‍্যাক এখন বন্ধ আছে।';
  if(!$('pActive').checked||!Number($('pStock').value)||(variants.length&&!variants.some(v=>D.eq(v.color,color)&&v.stock>0)))return 'র‍্যাকে সেভ হয়েছে। পণ্য সক্রিয় ও স্টকে থাকলে দেখা যাবে।';
  return 'হ্যাঙ্গারে সাজানো ছবি র‍্যাকে সেভ হয়েছে।';
 }
 window.ProductRail={connect(client){db=client},clear,prepare,publish,
  edit(list){clear();existing=[...list];q('#enable').checked=!list.length;choose()},
  disconnect(){db=null;clear();RailEditor.disconnect?.()}};
})();
