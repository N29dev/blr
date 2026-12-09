/* N29BLR1 local-only decoder. No network or filesystem writes. */
const BLR1=(()=>{
 const catalog=["frames","format","blr-compact-v1","ball","cf","state","owner","free","held","unknown","scoreboard","home","away","timer","cutscene","playerScoreboard","localStats","style","flow","sliding","stunned","hasBall","team","Home","Away","kind","player","npc","events","type","playerId","source","t","id","abilitySlots","flowObserved","visualTracks","camera","fov","metadata.json","players.json","complete","Nagi","NEL Nagi","Fake Volley","Blackhole Trap","Breakdance Shot","Zero Reset Turn","Death Flick","Loki","Kaiser"];
 const MAX=32*1024*1024, MAX_FRAMES=1000000, MAX_RECORDS=20000;
 const magic=[78,50,57,66,76,82,49,10], ascii=b=>String.fromCharCode(...b);
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0});
 function crc32(b){let c=0xffffffff;for(const x of b)c=(c>>>8)^crcTable[(c^x)&255];return (c^0xffffffff)>>>0}
 function decode(raw){
  let pos=0,nodes=0;const strings=catalog.slice(),view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),utf=new TextDecoder("utf-8",{fatal:true}),missing=Symbol(),map=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const bad=m=>{throw Error("BLR1: "+m)};
  function take(n){if(!Number.isSafeInteger(n)||n<0||pos+n>raw.length)bad("truncated value");const p=pos;pos+=n;return p}
  function byte(){return raw[take(1)]}
  function u(){let n=0,m=1;for(let i=0;i<8;i++){const b=byte();n+=(b&127)*m;if(!(b&128)){if(!Number.isSafeInteger(n))bad("varint range");return n}m*=128}bad("invalid varint")}
  function signed(){const n=u();return n%2?-(n+1)/2:n/2}
  function count(max=1000000){const n=u();if(n>max)bad("collection limit");return n}
  function key(d){const k=value(missing,d);if(typeof k!=="string"||["__proto__","constructor","prototype"].includes(k))bad("unsafe map key");return k}
  function value(p=missing,d=0){
   if(d>80||++nodes>8000000)bad("complexity limit");
   const t=byte();
   if(t===0)return null;if(t===1)return false;if(t===2)return true;
   if(t===3||t===4)return signed();if(t===5)return signed()/1000;
   if(t===6){const x=view.getFloat64(take(8),true);if(!Number.isFinite(x))bad("nonfinite number");return x}
   if(t===7){const i=u();if(i>=strings.length)bad("dictionary reference");return strings[i]}
   if(t===8){const n=u(),start=take(n);const s=utf.decode(raw.subarray(start,start+n));strings.push(s);return s}
   if(t===9){const n=count(),a=[];for(let i=0;i<n;i++)a.push(value(Array.isArray(p)&&i<p.length?p[i]:missing,d+1));return a}
   if(t===10){const n=count(),a=Object.create(null);for(let i=0;i<n;i++){const k=key(d+1);if(Object.hasOwn(a,k))bad("duplicate key");a[k]=value(missing,d+1)}return a}
   if(t===11){if(p===missing)bad("missing delta base");return p}
   if(t===12){if(!map(p))bad("missing map base");const a=Object.assign(Object.create(null),p),r=count(),n=count(),seen=new Set();for(let i=0;i<r;i++){const k=key(d+1);if(!Object.hasOwn(a,k))bad("invalid removal");delete a[k];seen.add(k)}for(let i=0;i<n;i++){const k=key(d+1);if(seen.has(k))bad("duplicate patch key");seen.add(k);a[k]=value(Object.hasOwn(p,k)?p[k]:missing,d+1)}return a}
   if(t===13||t===14){const n=count(1000),frames=[];let prior=missing;for(let i=0;i<n;i++){prior=value(prior,d+1);frames.push(prior)}return t===13?{format:"blr-compact-v1",frames}:frames}
   bad("unknown tag");
  }
  const items=[];for(let i=0,n=count(1000);i<n;i++){const name=value(),data=value();if(typeof name!=="string"||!/^(?:metadata|players|chunk_\d+|vfx_meta|vfx_chunk_\d+)\.json$/.test(name))bad("invalid entry");items.push({name,data})}
  if(pos!==raw.length)bad("trailing block bytes");return items
 }
 // Accept only one bounded, dictionary-free Zstandard frame with declared content size.
 function checkZstd(b,expected){
  if(b.length<6||b[0]!==0x28||b[1]!==0xb5||b[2]!==0x2f||b[3]!==0xfd)throw Error("Invalid Zstandard frame");
  const f=b[4],single=!!(f&32),check=!!(f&4),flag=f>>>6;let pos=5;
  if((f&24)||(f&3))throw Error("Unsupported Zstandard flags or dictionary");
  if(!single){const w=b[pos++],base=2**(10+(w>>>3)),window=base+(base/8)*(w&7);if(window>MAX)throw Error("Zstandard window limit")}
  const sizeLen=flag===0?(single?1:0):[0,2,4,8][flag];
  if(!sizeLen||pos+sizeLen>b.length)throw Error("Missing Zstandard content size");
  let size=0;for(let i=0;i<sizeLen;i++)size+=b[pos++]*2**(i*8);if(flag===1)size+=256;
  if(size!==expected)throw Error("Zstandard content size mismatch");
  let last=false;while(!last){if(pos+3>b.length)throw Error("Truncated Zstandard block");const h=b[pos]+b[pos+1]*256+b[pos+2]*65536;pos+=3;last=!!(h&1);const type=(h>>>1)&3,n=h>>>3;if(type===3||n>131072)throw Error("Invalid Zstandard block");pos+=type===1?1:n;if(pos>b.length)throw Error("Truncated Zstandard payload")}
  if(pos+(check?4:0)!==b.length)throw Error("Trailing Zstandard data")
 }
 async function inflate(payload,raw){
  const reader=new Blob([payload]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();const out=new Uint8Array(raw);let n=0;
  try{while(true){const {value,done}=await reader.read();if(done)break;if(n+value.length>raw){await reader.cancel();throw Error("Expanded block exceeds declared size")}out.set(value,n);n+=value.length}}finally{reader.releaseLock()}
  if(n!==raw)throw Error("Decompressed length mismatch");return out
 }
 async function read(file,{maxTotal=512*1024*1024}={}){
  const slice=async (a,b)=>new Uint8Array(await file.slice(a,b).arrayBuffer());
  const m=await slice(0,8);if(m.length!==8||magic.some((x,i)=>x!==m[i]))throw Error("Not an N29BLR1 file");
  let pos=8,seq=0,total=0,frames=0,finalized=false,issue="Missing final marker";const entries=new Map();
  while(pos<file.size){
   if(seq>=MAX_RECORDS)throw Error("BLR1 record limit");
   const h=await slice(pos,pos+20);if(h.length!==20){issue="Interrupted block header";break}
   const v=new DataView(h.buffer,h.byteOffset,h.byteLength),kind=ascii(h.subarray(0,4)),n=v.getUint32(4,true),raw=v.getUint32(8,true),packed=v.getUint32(12,true),crc=v.getUint32(16,true);pos+=20;
   if(n!==seq){issue="Unexpected block sequence";break}
   if(kind==="END1"){if(raw||packed||crc||pos!==file.size){issue="Invalid final marker";break}finalized=true;issue=null;break}
   if(!["BLK1","BLD1","BLR0"].includes(kind)||!raw||!packed||raw>MAX||packed>MAX){issue="Invalid block header";break}
   if(total+raw>maxTotal)throw Error("Expanded BLR1 data exceeds replay size limit");
   if(pos+packed>file.size){issue="Interrupted block payload";break}
   const payload=await slice(pos,pos+packed);pos+=packed;
   if(crc32(payload)!==crc){issue="Block checksum mismatch";break}
   let items,newFrames=0;
   try{
    let out;if(kind==="BLK1"){checkZstd(payload,raw);out=fzstd.decompress(payload)}else if(kind==="BLD1"){out=await inflate(payload,raw)}else out=payload;
    if(out.length!==raw)throw Error("Decompressed length mismatch");
    items=decode(out);const seen=new Set();
    for(const e of items){
     if(seen.has(e.name)||(/^(?:vfx_)?chunk_/.test(e.name)&&entries.has(e.name)))throw Error("Duplicate BLR1 entry");
     seen.add(e.name);
     if(/^chunk_/.test(e.name)){const rows=Array.isArray(e.data)?e.data:e.data?.frames;if(!Array.isArray(rows)||rows.length>1000)throw Error("Invalid replay chunk");newFrames+=rows.length}
     else if(!e.data||typeof e.data!=="object"||Array.isArray(e.data))throw Error("Invalid replay metadata");
    }
   }catch(e){issue=e.message;break}
   if(frames+newFrames>MAX_FRAMES)throw Error("BLR1 replay frame limit");
   frames+=newFrames;total+=raw;seq++;
   for(const e of items)entries.set(e.name,{...e,size:Math.ceil(raw/Math.max(1,items.length))});
  }
  if(!frames)throw Error("No recoverable replay frames"+(issue?": "+issue:""));
  if(!finalized){
   const chunks=[...entries.values()].filter(e=>/^chunk_/.test(e.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
   let last=null;for(const e of chunks){const rows=Array.isArray(e.data)?e.data:e.data.frames;if(rows.length)last=rows.at(-1)}
   const duration=Array.isArray(last)?last[0]:last?.t??0,old=entries.get("metadata.json");
   entries.set("metadata.json",{name:"metadata.json",size:old?.size??0,data:{...old?.data,complete:false,recovered:true,recoveryReason:issue,duration,frames,chunks:chunks.length}});
  }
  return {files:[...entries.values()],totalRaw:total,finalized,issue,frames}
 }
 return {read,decode,catalog:Object.freeze(catalog.slice()),crc32}
})();
