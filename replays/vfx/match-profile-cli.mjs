import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {matchObservedProfile} from './match-observed-profile.mjs';
const [profilePath,packPath,output]=process.argv.slice(2);
if(!profilePath||!packPath||!output)throw Error('Usage: node match-profile-cli.mjs <profile.json> <private-prepared-pack> <report.json>');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const profile=await read(profilePath), pack=resolve(packPath), manifest=await read(join(pack,'vfx-catalogue.json'));
if(manifest.version!==1||!Array.isArray(manifest.effects)||manifest.effects.length>2000)throw Error('Invalid pack manifest');
const defs=[];
for(const e of manifest.effects){
  if(typeof e.id!=='string'||!/^effects\/[\w.-]+\.json$/.test(e.path))throw Error('Invalid effect entry');
  defs.push({id:e.id,definition:await read(join(pack,e.path))});
}
const matches=matchObservedProfile(profile,defs);
await writeFile(output,JSON.stringify({version:1,style:profile.style,matches},null,2)+'\n',{flag:'wx'});
console.log(matches.map(x=>x.rootName+': '+x.status).join('\n'));
