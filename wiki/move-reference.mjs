// Player-facing fields shared by the moveset and Ask BL:R.
// Do not promote an internal timer, selector distance or response parameter to a live measurement.
export const kitLabel=k=>({base:'Base',awakening:'Awakening',chemical:'Chemical reaction'}[k]||k);
const uniq=xs=>[...new Set(xs.filter(Boolean))];
const useful=/^(?:Cooldown(?: · .+)?|Client cooldown argument|Singularity .*cooldown|Singularity cooldown|Miss cooldown|Shot cooldown|Shared .*cooldown|Unused follow-up cooldown|Initial recast(?: cooldown| lock| \(.+\))?|(?:On|Off)-ball recast timer|Success recast cooldown|Follow-up (?:window|timeout)|Arm window|Hold timeout after catch|Charges|Uses per sequence|Max (?:chain uses|uses per awakening)|Stamina cost|Minimum stamina.*|Shot power(?: · .+)?|Player activation range(?: · .+)?|Ball activation range(?: parameter)?|Activation range parameter|Enemy (?:holder )?range.*|Eligible opponent range|Enemy ball holder range|Teammate range.*|Configured teammate range|Pass range|Target range(?: parameter)?|Configured target range|Ball range|Trap distance parameter|Travel distance parameter|Dash target(?: distance)?|Movement distance parameter|Speed boost|Configured speed boost|Movement speed parameter(?: · .+)?|Movement speed duration(?: · .+)?|Buff duration|Jump height parameter(?: · .+)?|Configured cutscene length|Duration)$/i;
const labelMap={'Client cooldown argument':'Client cooldown argument (not necessarily full cooldown)','Travel distance parameter':'Movement target distance','Trap distance parameter':'Trap distance parameter (not catch range)','Dash target distance':'Dash target distance','Movement distance parameter':'Movement distance parameter','Configured cutscene length':'Configured cutscene length'};
const normalizeCheck=c=>({
 'Possession':'With the ball','No possession':'Without the ball','Off-ball selection':'Without the ball','Off-ball selection (client)':'Without the ball','On-ball selection (client)':'With the ball','Grounded check':'Grounded','Non-grounded branch':'Airborne','Slot ready':'Ability ready',
 'Running humanoid; not stunned, sliding or ragdolled':'Not stunned, sliding or ragdolled; running state required',
 'Running; not stunned, sliding or ragdolled':'Not stunned, sliding or ragdolled; running state required'
}[c]||c);
function cleanStats(stats=[]){
 const seen=new Set();
 return stats.filter(x=>useful.test(x.label)).map(x=>({label:labelMap[x.label]||x.label,value:x.value,unit:x.unit||'',evidence:x.kind||'Client reference'})).filter(x=>{const k=JSON.stringify(x);if(seen.has(k))return false;seen.add(k);return true});
}
export function statText(x){return x.label+': '+x.value+(x.unit?' '+x.unit:'')+' ['+x.evidence+']';}
export function moveRecord(entry,{index=0,parent=''}={}){
 const e=entry;
 const selection=uniq(e.condition?[e.condition]:e.selection||[]);
 const branches=e.implementations?.length?e.implementations.map(i=>({
  name:i.label,checks:uniq((i.checks||[]).map(normalizeCheck)),stats:cleanStats(i.stats),
  phases:(i.phases||[]).filter(p=>p.text).map(p=>({at:p.at,text:p.text})),
  sourceVersion:i.source?.version||null
 })): [{name:e.name,checks:[],stats:cleanStats(e.stats),phases:[],sourceVersion:e.v482?482:null}];
 const id='move-'+e.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+e.kit+'-'+index;
 return {id,input:e.input,kit:e.kit,variant:e.variant||'Regular',selection,description:e.description||'',branches,parent};
}
export function moveBody(m){
 return [m.input+' · '+kitLabel(m.kit)+' · '+m.variant,
  m.parent?'Parent style reference: '+m.parent+'; skin behavior not separately verified.':'',
  m.selection.join(' '),m.description,
  ...m.branches.flatMap(b=>[
    ...(m.branches.length>1?['Branch: '+b.name]:[]),
    ...(b.checks.length?['Requires: '+b.checks.join('; ')]:[]),
    ...b.stats.map(statText),
    ...b.phases.map(p=>'Phase '+p.at+': '+p.text)
  ])
 ].filter(Boolean).join('\n');
}
