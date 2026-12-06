// Private VFX profile matching. Observed asset sets identify candidates, not playback cues.
const properties = {
  ParticleEmitter:['Texture'], Beam:['Texture'], Trail:['Texture'],
  MeshPart:['MeshId','TextureID'], SpecialMesh:['MeshId','TextureId'],
  Decal:['Texture'], Texture:['Texture']
};
const assetId = value => typeof value==='string' &&
  (/^rbxassetid:\/\/(\d+)$/.exec(value)?.[1] ??
   /^https?:\/\/www\.roblox\.com\/asset\/\?id=(\d+)$/.exec(value)?.[1]) || null;
const key = row => JSON.stringify([row.class,row.name,row.property,row.assetId]);
export function fingerprintDefinition(definition) {
  if (!Array.isArray(definition?.objects) || definition.objects.length>5000) throw Error('Invalid definition');
  const root=definition.objects.find(o=>o.id===definition.rootId);
  if(!root)throw Error('Missing root');
  const rows=new Set();
  for(const o of definition.objects)for(const property of properties[o.class]??[]){
    const id=assetId(o.properties?.[property]);
    if(id)rows.add(key({class:o.class,name:o.name,property,assetId:id}));
  }
  return {rootName:root.name,rows};
}
export function matchObservedProfile(profile,definitions) {
  if(profile?.version!==1||!Array.isArray(profile.groups)||profile.groups.length>100)throw Error('Invalid profile');
  const index=definitions.map(({id,definition})=>({id,...fingerprintDefinition(definition)}));
  return profile.groups.map(group=>{
    if(!Array.isArray(group.fingerprint)||group.fingerprint.length>5000)throw Error('Invalid fingerprint');
    const observed=new Set(group.fingerprint.map(key));
    const candidates=index.filter(x=>x.rootName===group.rootName).map(x=>{
      const matched=[...observed].filter(k=>x.rows.has(k)).length;
      const union=observed.size+x.rows.size-matched;
      return {effectId:x.id,matched,observed:observed.size,template:x.rows.size,
        score:union?matched/union:0,exact:observed.size>0&&matched===observed.size&&matched===x.rows.size};
    }).sort((a,b)=>b.score-a.score||a.effectId.localeCompare(b.effectId));
    const exact=candidates.filter(x=>x.exact);
    return {rootName:group.rootName,status:exact.length===1?'unique-fingerprint':exact.length>1?'ambiguous':candidates.length?'partial':'missing',candidates:candidates.slice(0,10),verifiedForPlayback:false};
  });
}
