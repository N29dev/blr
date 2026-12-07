/* Lossless packed replay chunks, independent keyframes per chunk. */
globalThis.ReplayPacked=(()=>{
"use strict";
const MAX=1000,MAX_BYTES=16*1024*1024;
function milli(x){const n=Math.round(x*1000);if(!Number.isSafeInteger(n)||n/1000!==x)throw Error("Non-millistud value");return n}
function encode(frames){
 if(!frames.length||frames.length>MAX)throw Error("Invalid packed frame count");
 const dict=[],lookup=new Map(),prior=new Map(),bytes=[],rest=[];let last=0;
 function intern(x){const k=JSON.stringify(x);if(lookup.has(k))return lookup.get(k);const i=dict.length;lookup.set(k,i);dict.push(x);return i}
 function put(n){if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid unsigned integer");while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128)}bytes.push(n)}
 function signed(n){put(n>=0?n*2:-n*2-1)}
 for(const f of frames){
  const ms=milli(f.t);put(ms-last);last=ms;put(f.players.length);
  for(const p of f.players){
   const {id,team,kind,hasBall,cf,...extra}=p;
   if(!Array.isArray(cf)||cf.length!==6||!["Home","Away"].includes(team)||!["player","npc"].includes(kind)||typeof hasBall!=="boolean")throw Error("Unsupported actor");
   if(Number.isSafeInteger(id)&&id>=0&&id<1e9)put(id*2);else put(intern(id)*2+1);
   put((team==="Away"?1:0)+(kind==="npc"?2:0)+(hasBall?4:0));
   const old=prior.get(id)||[0,0,0,0,0,0],now=cf.map(milli);let mask=0;
   for(let j=0;j<6;j++)if(now[j]!==old[j])mask|=1<<j;
   put(mask);for(let j=0;j<6;j++)if(mask&(1<<j))signed(now[j]-old[j]);prior.set(id,now);put(intern(extra));
  }
  const {t,players,...other}=f;rest.push(intern(other));
 }
 let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.slice(i,i+8192));
 return {format:"blr-packed-v1",n:frames.length,actors:btoa(binary),dict,rest};
}
function* decode(d){
 if(!Number.isInteger(d.n)||d.n<1||d.n>MAX||typeof d.actors!=="string"||d.actors.length>MAX_BYTES||!Array.isArray(d.dict)||d.dict.length>100000||!Array.isArray(d.rest)||d.rest.length!==d.n)throw Error("Invalid packed chunk");
 const bytes=atob(d.actors);let offset=0,ms=0;const prior=new Map();
 function get(){let n=0,m=1;for(let i=0;i<8;i++){if(offset>=bytes.length)throw Error("Truncated packed chunk");const x=bytes.charCodeAt(offset++);n+=(x&127)*m;if(!Number.isSafeInteger(n))throw Error("Packed integer overflow");if(x<128)return n;m*=128}throw Error("Invalid packed integer")}
 function signed(){const n=get();return n%2?-(n+1)/2:n/2}
 function ref(i){if(!Number.isInteger(i)||i<0||i>=d.dict.length)throw Error("Invalid packed dictionary index");return d.dict[i]}
 function obj(i){const x=ref(i);if(!x||typeof x!=="object"||Array.isArray(x))throw Error("Invalid packed object");return x}
 for(let i=0;i<d.n;i++){
  ms+=get();const n=get();if(n>64||!Number.isSafeInteger(ms))throw Error("Invalid packed frame");const players=[],seen=new Set();
  for(let k=0;k<n;k++){
   const code=get(),id=code%2?ref((code-1)/2):code/2,flags=get(),mask=get();if(flags>7||mask>63||seen.has(String(id))||!validId(id))throw Error("Invalid packed actor");seen.add(String(id));
   const now=(prior.get(id)||[0,0,0,0,0,0]).slice();
   for(let j=0;j<6;j++)if(mask&(1<<j))now[j]+=signed();
   prior.set(id,now);
   players.push({...obj(get()),id,team:flags&1?"Away":"Home",kind:flags&2?"npc":"player",hasBall:!!(flags&4),cf:now.map(x=>x/1000)});
  }
  yield validateFrame({...obj(d.rest[i]),t:ms/1000,players});
 }
 if(offset!==bytes.length)throw Error("Unexpected trailing packed bytes");
}
return {encode,decode};
})();
