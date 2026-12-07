/* Local replay ZIP export. Uses standard ZIP/DEFLATE and packed JSON chunks. */
globalThis.ReplayZipExport=(()=>{
"use strict";
const enc=new TextEncoder(),table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
async function compress(bytes){
 if(typeof CompressionStream!=="function")return {method:0,data:bytes};
 try{
  // The standard zlib wrapper is supported in more browsers than deflate-raw.
  const data=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const raw=data.subarray(2,data.length-4);
  return raw.length<bytes.length?{method:8,data:raw}:{method:0,data:bytes};
 }catch{return {method:0,data:bytes}}
}
const header=n=>{const b=new Uint8Array(n);return [b,new DataView(b.buffer)]};
async function create(recordings,{progress=()=>{},includeVfx=false}={}){
 if(!recordings.length)throw Error("No recordings selected");
 const chunks=[],central=[];let offset=0,entries=0,total=0,done=0;
 const count=recordings.reduce((n,r)=>n+Math.ceil(r.frames.length/960)+2,0);
 async function add(path,value){
  const bytes=enc.encode(JSON.stringify(value)),name=enc.encode(path),crc=crc32(bytes),{method,data}=await compress(bytes);
  if(name.length>65535||offset+data.length>0xffffffff||entries>=65534)throw Error("ZIP size limit");
  const [h,v]=header(30);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(8,method,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,name.length,true);
  const [c,d]=header(46);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(10,method,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,data.length,true);d.setUint32(24,bytes.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);
  chunks.push(h,name,data);central.push(c,name);offset+=h.length+name.length+data.length;entries++;total+=bytes.length;progress(++done,count);
 }
 for(const [i,r] of recordings.entries()){
  if(!Array.isArray(r.frames)||!r.frames.length)continue;
  const id=String(r.meta?.id||"recording").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,48),folder=String(i+1).padStart(2,"0")+"_"+id;
  const frames=r.frames,number=Math.ceil(frames.length/960);
  const meta={...r.meta,frames:frames.length,chunks:number,duration:frames.at(-1).t,chunkEncoding:"blr-packed-v1",exportedBy:"Replay Studio lossless export",particleSidecar:includeVfx&&!!r.vfx};
  await add(folder+"/metadata.json",meta);await add(folder+"/players.json",r.players||{});
  for(let j=0;j<frames.length;j+=960){
   const batch=frames.slice(j,j+960);let packed;try{packed=ReplayPacked.encode(batch)}catch{packed=batch}
   await add(folder+"/chunk_"+String(j/960+1).padStart(6,"0")+".json",packed)
  }
  if(includeVfx&&r.vfx){const side=r.vfx;await add(folder+"_VFX/meta.json",side.meta);for(const [j,c] of side.chunks.entries())await add(folder+"_VFX/chunk_"+String(j+1).padStart(5,"0")+".json",c)}
 }
 const centralSize=central.reduce((n,b)=>n+b.length,0),[end,v]=header(22);
 v.setUint32(0,0x06054b50,true);v.setUint16(8,entries,true);v.setUint16(10,entries,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 return {blob:new Blob([...chunks,...central,end],{type:"application/zip"}),entries,total};
}
return {create};
})();
