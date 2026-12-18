// Optional offline step after build.mjs. No model runs on visitors' devices.
import {pipeline,env} from '@huggingface/transformers';
import {readFileSync,writeFileSync} from 'node:fs';
if(process.env.MODEL_DIR){env.localModelPath=process.env.MODEL_DIR;env.allowRemoteModels=false}
const extract=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:2}});
const rows=JSON.parse(readFileSync('ai/guide.json'));
const corpus=rows.map(r=>r.name+' '+r.body).join(' ').toLowerCase().match(/[a-z]{4,}/g);
const extra='defensive defender defending defensively intercept steal stealing rob dispossess disruption marking recovery blocking attacker offense offensive striker forward scoring goalie keeper goalkeeper midfield playmaker aerial airborne air jump leaping height jumping high headers fast faster quickest quick sprint sprinting running pace acceleration agility stamina energy endurance fatigue tired tackle tackling dribbling passing crossing shooter shooting finishing powerful strength power stronger curling bending curve volley range distance reach radius assist teammate support reduce shorter recharge reset delay timer duration cooldown unlock obtain acquire earn money income payout salary contracts requirement qualification grades ranks rare rarity buffs boosts mobility avoid dodge dribble'.split(' ');
const vocabulary=[...new Set([...corpus,...extra])].sort();
const vectors=[];
for(let i=0;i<vocabulary.length;i+=48){
 const v=await extract(vocabulary.slice(i,i+48),{pooling:'mean',normalize:true});
 vectors.push(...v.tolist());
}
const neighbors={};
for(let i=0;i<vectors.length;i++){
 const scores=[],a=vectors[i];
 for(let j=0;j<vectors.length;j++){
  if(i===j)continue;
  const b=vectors[j];let dot=0;
  for(let k=0;k<a.length;k++)dot+=a[k]*b[k];
  if(dot>=.57)scores.push([vocabulary[j],Math.round(dot*100)]);
 }
 if(scores.length)neighbors[vocabulary[i]]=scores.sort((a,b)=>b[1]-a[1]).slice(0,5);
}
writeFileSync('ai/related.mjs','export default '+JSON.stringify(neighbors)+';\n');
console.log(vocabulary.length,Object.keys(neighbors).length,neighbors.defensively,neighbors.stealing,neighbors.pace);
