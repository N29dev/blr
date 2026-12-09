/* Local, lossless BLR1 export. Native deflate or zstd blocks; no uploads. */
globalThis.ReplayBinaryExport=(()=>{
 const MAX=32*1024*1024, TOTAL=512*1024*1024, MAX_FRAMES=1000000, te=new TextEncoder();
 const ascii=s=>te.encode(s),map=x=>x!==null&&typeof x==="object"&&!Array.isArray(x),own=(o,k)=>Object.hasOwn(o,k),missing=Symbol();
 function same(a,b){
  if(a===b)return true;if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&same(a[k],b[k]));
 }
 function encode(items){
  let out=new Uint8Array(4096),pos=0;
  const ids=new Map(BLR1.catalog.map((s,i)=>[s,i]));
  function reserve(n){if(pos+n>MAX)throw Error("BLR1 block too large");if(pos+n>out.length){const next=new Uint8Array(Math.min(MAX,Math.max(pos+n,out.length*2)));next.set(out);out=next}}
  function byte(b){reserve(1);out[pos++]=b}
  function uint(n){if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid binary integer");while(n>=128){byte(n%128+128);n=Math.floor(n/128)}byte(n)}
  function signed(n){uint(n>=0?n*2:-n*2-1)}
  function str(s){if(ids.has(s)){byte(7);uint(ids.get(s));return}const b=te.encode(s);ids.set(s,ids.size);byte(8);uint(b.length);reserve(b.length);out.set(b,pos);pos+=b.length}
  function val(v,p=missing,d=0){
   if(d>80)throw Error("Binary nesting limit");
   if(p!==missing&&same(v,p)){byte(11);return}
   if(v===null){byte(0);return}if(typeof v==="boolean"){byte(v?2:1);return}
   if(typeof v==="string"){str(v);return}
   if(typeof v==="number"){
    if(!Number.isFinite(v))throw Error("Nonfinite replay number");
    if(Number.isSafeInteger(v)&&Math.abs(v)<2**52&&!Object.is(v,-0)){byte(3);signed(v);return}
    const m=Math.round(v*1000);if(Math.abs(m)<2**52&&m/1000===v&&!Object.is(v,-0)){byte(5);signed(m);return}
    byte(6);reserve(8);new DataView(out.buffer).setFloat64(pos,v,true);pos+=8;return
   }
   if(Array.isArray(v)){byte(9);uint(v.length);for(let i=0;i<v.length;i++)val(v[i],Array.isArray(p)&&i<p.length?p[i]:missing,d+1);return}
   if(!map(v))throw Error("Unsupported replay value");
   const keys=Object.keys(v).filter(k=>v[k]!==undefined);
   for(const k of keys)if(["__proto__","constructor","prototype"].includes(k))throw Error("Unsafe replay key");
   if(map(p)){
    const old=Object.keys(p).filter(k=>p[k]!==undefined),removed=old.filter(k=>!own(v,k)||v[k]===undefined),changed=keys.filter(k=>!own(p,k)||!same(v[k],p[k]));
    const order=old.filter(k=>!removed.includes(k)).concat(keys.filter(k=>!old.includes(k)));
    if(order.length===keys.length&&order.every((k,i)=>k===keys[i])){
     byte(12);uint(removed.length);uint(changed.length);for(const k of removed)str(k);for(const k of changed){str(k);val(v[k],own(p,k)?p[k]:missing,d+1)}return
    }
   }
   byte(10);uint(keys.length);for(const k of keys){str(k);val(v[k],missing,d+1)}
  }
  uint(items.length);
  for(const [name,data] of items){str(name);if(/^chunk_\d+\.json$/.test(name)&&Array.isArray(data)){byte(14);uint(data.length);let prior=missing;for(const frame of data){val(frame,prior);prior=frame}}else val(data)}
  return out.slice(0,pos)
 }
 function header(kind,seq,raw,packed,crc){const h=new Uint8Array(20),v=new DataView(h.buffer);h.set(ascii(kind));v.setUint32(4,seq,true);v.setUint32(8,raw,true);v.setUint32(12,packed,true);v.setUint32(16,crc,true);return h}
 async function compress(raw){
  if(typeof CompressionStream!=="function")throw Error("This browser does not support local compression; use a recent Chrome, Firefox or Safari.");
  const payload=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  return payload.length<raw.length?{kind:"BLD1",payload}:{kind:"BLR0",payload:raw}
 }
 async function create(recordings,{progress=()=>{},includeVfx=false}={}){
  const list=recordings.filter(r=>Array.isArray(r.frames)&&r.frames.length);if(!list.length)throw Error("No recordings selected");
  if(list.length>10000||list.reduce((n,r)=>n+r.frames.length,0)>MAX_FRAMES)throw Error("Export limit; choose fewer matches");
  const size=600,expected=list.reduce((n,r)=>n+Math.ceil(r.frames.length/size)+1+(includeVfx&&r.vfx?1+r.vfx.chunks.length:0),0);let done=0,total=0;
  const members=[];
  for(const [i,r] of list.entries()){
   let seq=0;const parts=[ascii("N29BLR1\n")],frames=r.frames,n=Math.ceil(frames.length/size),hasVfx=includeVfx&&!!r.vfx;
   async function add(items){const raw=encode(items);total+=raw.length;if(total>TOTAL)throw Error("Export expanded size limit; choose fewer matches");const {kind,payload}=await compress(raw);parts.push(header(kind,seq++,raw.length,payload.length,BLR1.crc32(payload)),payload);progress(++done,expected)}
   const meta={...r.meta,frames:frames.length,chunks:n,duration:frames.at(-1).t,chunkEncoding:"blr-binary-v1",exportedBy:"Replay Studio lossless binary export",particleSidecar:hasVfx};
   await add([["metadata.json",meta],["players.json",r.players||{}]]);
   for(let j=0;j<frames.length;j+=size)await add([["chunk_"+String(j/size+1).padStart(6,"0")+".json",frames.slice(j,j+size)]]);
   if(hasVfx){await add([["vfx_meta.json",r.vfx.meta]]);for(const [j,c] of r.vfx.chunks.entries())await add([["vfx_chunk_"+String(j+1).padStart(6,"0")+".json",c]])}
   parts.push(header("END1",seq,0,0,0));
   const name=String(r.name||"Match "+(i+1));const safeName=Array.from(name).slice(0,120).join("");
   members.push({name:safeName,blob:new Blob(parts,{type:"application/octet-stream"})});
  }
  if(members.length===1)return {blob:members[0].blob,total,entries:done};
  const parts=[ascii("N29BLB1\n")];const count=new Uint8Array(4);new DataView(count.buffer).setUint32(0,members.length,true);parts.push(count);
  for(const m of members){const name=ascii(m.name),h=new Uint8Array(8),v=new DataView(h.buffer);v.setUint32(0,name.length,true);v.setUint32(4,m.blob.size,true);parts.push(h,name,m.blob)}
  return {blob:new Blob(parts,{type:"application/octet-stream"}),total,entries:done};
 }
 return {create,encode};
})();