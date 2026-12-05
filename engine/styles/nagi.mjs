// Nagi source-derived shared catalog and numeric models. v480; no original game source.
const S='client review · v480';
const f=(label,value,unit='',kind='Client-derived')=>({label,value,unit,kind});
const cd=v=>f('Cooldown',v,'s');
const flow=(v,label='Singularity cooldown')=>f(label,v,'s');
const cfg=(label,value,unit='')=>f(label,value,unit,'Configured');
const time=(label,v)=>f(label,v,'s');
const shot=(p,t)=>[cfg('Shot power',p),cfg('Vertical tilt',t)];
const entry=(name,kit,input,variant,condition,stats,description,unknown=[])=>({name,kit,input,variant,condition,stats,description,unknown});
export const NAGI_CATALOG={
 nagi:{
  reviewedOn:S,
  summary:'Nagi and its mastery upgrades share one current style page. The standalone NEL Nagi modules are documented separately; their active availability is unverified.',
  entries:[
   entry('Trap','base','C','Regular','Available when the ball is not anchored and the ability is ready.',[cd(45),flow(38,'Singularity cleanup cooldown'),time('On-ball recast timer',2),time('Off-ball recast timer',1),time('On-ball lift sequence',0.9),f('Animation speed modifier',1.35,'×')],'On-ball uses a lift sequence; off-ball acquisition is server-controlled. Five clean client-observed catches occurred around 0.40 s, up to 23.69 studs before acquisition. These observations do not prove a hitbox. The full cooldown is applied on cleanup; actual trap protection needs testing.',['Animation length','Actual trap duration','Server catch shape and range','Player i-frames','Ball i-frames']),
   entry('Trap Shot','base','C','Regular','Follow-up after Trap; possession and sufficient stamina required.',[cd(45),flow(38),time('Shot request delay',0.35),time('Scheduled cleanup',0.6),...shot(130,0.35)],'Initial velocity uses camera direction plus a vertical tilt, multiplied by shot power. The actual launch is response-dependent.',['Actual shot startup','Endlag','Player i-frames','Ball i-frames','First landing range']),
   entry('Dash','base','V','Regular','Ability ready.',[cd(30)],'Lateral dash. The client selects left or right from movement direction. It does not establish actual travel distance or movement duration.',['Dash distance','Dash duration','Player i-frames','Endlag']),
   entry('Skull Trap','base','C','Mastery I','Ability ready; ball not anchored; no existing trap state.',[cd(40),flow(34),time('Recast timer',1.5),time('Animation stop timer',3),time('Post-cleanup cooldown delay',1.4)],'Replaces Trap at mastery I. Opens Breakdance Shot; timers and possession changes can end the trap earlier.',['Animation length','Actual duration','Server catch shape and range','Player i-frames','Ball i-frames']),
   entry('Breakdance Shot','base','C','Mastery I','On-ball; Skull Trap follow-up state; ability ready.',[cd(40),flow(34),time('Shot request delay',1.5),time('Scheduled cleanup',2),...shot(170,0.1),cfg('Shot height parameter',20)],'Replaces Trap Shot at mastery I. The shared shooting helper clamps the vertical aim component to at least 0.1, then applies effective power without normalization. Release remains response-dependent.',['Actual shot startup','Endlag','Player i-frames','Ball i-frames','First landing range']),
   entry('Zero Reset Turn','base','V','Mastery II','On-ball, grounded, ability ready; not trapped.',[cd(45),flow(38.25),cfg('Movement distance parameter',63,'stud'),f('Initial forward target',5,'stud'),time('Initial dash time parameter',0.1),time('Curved movement delay',0.2),time('Scheduled cleanup',0.6)],'Current mastery uses an initial dash and quadratic Bézier steering targets, not the standalone NEL Nagi three-dash sequence. The 63-stud configuration is used in velocity calculation, not guaranteed displacement.',['Actual dash distance','Actual duration','Player i-frames','Ball i-frames']),
   entry('Direct Heel Lift','base','B','Mastery III','On-ball, grounded, ability ready; not trapped.',[cd(35),flow(29.75),cfg('Forward dash target',60,'stud'),time('Dash time parameter',0.5),time('Scheduled cleanup',1.5),...shot(160,0.15)],'Forward movement followed by a shot through a shared helper. A configured movement target is not the same as measured travel.',['Actual shot startup','Animation length','Endlag','Player i-frames','Ball i-frames','First landing range']),
   entry('I Am Nagi','awakening','B','Regular','Awakened, grounded, on-ball; ball not anchored; ability ready.',[cd(70),time('Request delay',0.1),time('Fallback cleanup',10),f('Shot power',161.5),f('Vertical tilt',0.2)],'Cutscene shot with camera-direction velocity. The actual cutscene and release depend on the response; the fallback timer is not the cutscene length.',['Cutscene length','Actual shot startup','Player i-frames','Ball i-frames','First landing range']),
   entry('Effortless Miracle','awakening','V','Mastery IV','Awakened; loose ball within 30 studs, world Y ≥ 14; ability ready. Excludes goalkeeper-associated ball if goalkeeper is in the penalty area.',[cfg('Cooldown',30,'s'),...shot(200,0.1),time('Fallback cleanup',16)],'Available before Effortless Miracle is used in an awakening; the V slot then displays Zero Reset Turn.',['Actual cutscene length','Shot startup','Player i-frames','Ball i-frames','First landing range']),
   entry('Five Stage Volley','awakening','B','Mastery IV','Awakened, on-ball, grounded; ability ready.',[cfg('Cooldown',70,'s'),...shot(200,0.18),time('Fallback cleanup',38)],'On-ball awakened volley variant. The helper schedules a fallback cleanup; normal release is triggered by a response. This is not the measured cutscene length.',['Actual cutscene length','Shot startup','Player i-frames','Ball i-frames','First landing range']),
   entry('Two Stage Volley','awakening','B','Mastery IV','Awakened, off-ball; opponent-held ball condition and ability ready.',[cfg('Cooldown',70,'s'),...shot(171,0.18),time('Fallback cleanup',16)],'Off-ball awakened volley variant. Server acceptance and exact range remain unverified.',['Actual cutscene length','Shot startup','Player i-frames','Ball i-frames','First landing range'])
  ],
  archive:'The separate older NEL Nagi kit lists Trap / Trap Shot / Side Trap Shot, Zero Reset Turn and Juggling Shot, with Death Dance, Five Stage Volley / Two Stage Volley and Tap Lift / Space Shot in awakening. It may predate the mastery rework; the export alone does not establish its active modes or dates. Trap Dance and Trap CR modules also exist, but their current availability is not confirmed.',
  awakeningNote:'Awakening IV replaces the regular C kit with Skull Trap / Breakdance Shot, V with Effortless Miracle (then Zero Reset Turn after use), and B with the possession-dependent volley. Without mastery IV, regular Trap / Trap Shot and Dash remain available during awakening.',
  chemicalNote:'A historical NEL Nagi–NEL Reo reaction is documented in the announcement archive. Its current timing and availability need gameplay verification.'
 }
};


 // v482: keep old simulation exports for historical consumers; the current catalog
 // uses the new NEL configuration and does not reuse the retired ability previews.
 const oldNagiEntries=NAGI_CATALOG.nagi.entries;
 const cfgCd=v=>cfg('Cooldown',v,'s');
 const pending=['Live activation timing','Player i-frames','Ball i-frames','Measured range and endlag'];
 const current=(name,kit,input,variant,condition,stats,description)=>({...entry(name,kit,input,variant,condition,stats,description,pending),v482:true,preview:false});
 NAGI_CATALOG.nagi.reviewedOn='client configuration · v482 · 5 Dec 2026';
 NAGI_CATALOG.nagi.summary='Legendary Nagi and NEL quest/mastery evolution share this page. The new v482 selector uses possession and follow-up states.';
 NAGI_CATALOG.nagi.entries=[
  ...oldNagiEntries.filter(x=>x.variant==='Regular'&&x.name!=='I Am Nagi'),
  current('Fake Volley','base','C','Mastery I','On-ball; NEL C unlocked.',[cfgCd(25)],'On-ball feint. In awakening a successful fake can unlock Two Stage Volley.'),
  current('Blackhole Trap','base','C','Mastery I','Off-ball; NEL C unlocked.',[cfgCd(25),cfg('Trap distance parameter',65,'stud')],'Trap branch when the player lacks possession. A successful trap changes C to Breakdance Shot. The configured distance is not a measured hitbox.'),
  current('Breakdance Shot','base','C','Mastery I','After Blackhole Trap.',[cfgCd(25),...shot(189,.05)],'New v482 follow-up configuration; separate from the retired Skull Trap follow-up.'),
  current('Zero Reset Turn','base','V','Mastery II','On-ball; NEL V unlocked.',[cfgCd(27),cfg('Movement distance parameter',63,'stud'),cfg('Activation range parameter',30,'stud')],'Reworked on-ball move. Shared configured cooldown reduced from 45 s to 27 s. Old steering demonstration does not represent this implementation.'),
  current('Death Flick','base','V','Mastery II','Off-ball; NEL V unlocked.',[cfgCd(20),cfg('Travel distance parameter',43,'stud')],'Off-ball alternative to Zero Reset Turn. Distance parameter is not measured displacement.'),
  current('Genius Shot','base','B','Mastery III','On-ball; NEL B unlocked.',[cfgCd(35),...shot(165,.1)],'New on-ball shot. Configured power and tilt do not establish the full launch equation.'),
  current('Juggling Shot','base','B','Mastery III','Off-ball, or juggle follow-up state.',[cfgCd(25),cfg('Shot cooldown',40,'s'),cfg('Travel distance parameter',6,'stud'),cfg('Ball activation range parameter',14,'stud'),cfg('Follow-up window',1.5,'s'),cfg('Miss endlag parameter',.6,'s'),...shot(180,.2)],'The new configuration separates the trap and shot stages. B selects the shot follow-up after a successful juggle.'),
  current('Jumping Turn','awakening','B','Regular','Awakened and on-ball.',[cfgCd(70),...shot(161.5,.2)],'Legendary Nagi animation rework. Announced as Jumping Turn; the client selector still displays I Am Nagi.'),
  current('Two Stage Volley','awakening','C','Mastery IV','On-ball after a successful Fake Volley.',[cfgCd(40),...shot(171,.18)],'New feint-triggered configuration; the old off-ball B volley is not the same ability.'),
  {...oldNagiEntries.find(x=>x.name==='Effortless Miracle'),description:'Awakened V aerial ability. After use, V selects the new Zero Reset Turn. Client implementation unchanged in the matched export.',v482:true,preview:false},
  {...oldNagiEntries.find(x=>x.name==='Five Stage Volley'),description:'Awakened B on-ball ability; configuration unchanged. Animation changes announced; additional rework is planned.',v482:true,preview:false}
 ];
 NAGI_CATALOG.nagi.awakeningNote='Mastery IV selects the current NEL C trap/feint branches (including Two Stage Volley after a successful fake), V Effortless Miracle until used then Zero Reset Turn, and B Five Stage Volley.';
 NAGI_CATALOG.nagi.archive='Older standalone NEL modules and v480 models are historical references, not the active v482 quest kit.';

// v482 mechanics verified against the 5 Dec client export. Nominal timers are not measured i-frames.
const v482Details={
 'Fake Volley':{condition:'On-ball, grounded, C ready; no internal trap state.',description:'A successful ankle break allows another fake, with alternating animations. Up to four uses in a chain; a failed fake or expired window resets the chain. In mastery IV awakening the successful-fake window selects Two Stage Volley instead.',stats:[flow(21.25),time('Success recast cooldown',.3),time('Success window',3),cfg('Max chain uses',4),time('Odd animation stop-motion timer',.83),time('Even animation stop-motion timer',.97),time('Scheduled cleanup',1)]},
 'Blackhole Trap':{condition:'Off-ball, C ready, ball not anchored; not already trapped.',description:'Catch is confirmed by a response rather than a local geometric test. Successful capture opens Breakdance Shot; possession loss ends the hold. The 65-stud TrapDistance is a configuration parameter, not a verified spherical hitbox.',stats:[flow(21.25),time('Success recast cooldown',.3),time('Possession-monitor delay',.55),time('Hold timeout after catch',4),time('Miss cleanup timer',1.1)]},
 'Breakdance Shot':{condition:'On-ball, C ready, Blackhole Trap follow-up active and trapped attribute present.',description:'Uses the shared camera-directed shot helper. Shot request is scheduled at 0.72 s; fallback cleanup at 1.55 s. Release is response-dependent.',stats:[flow(21.25),time('Shot request delay',.72),time('Fallback cleanup',1.55)],shot:{p:189,k:.05,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared shot helper',requestDelay:.72}},
 'Zero Reset Turn':{condition:'On-ball, grounded, V ready; no internal trap state.',description:'Two branches: when no nearby eligible opponent is selected, the existing curved Zero Reset Turn executes. Otherwise, the new block branch approaches the selected opponent and curves away. Selection radius is not a steal or stun hitbox. The configured 63-stud movement parameter applies to the fallback branch; actual displacement is not guaranteed.',stats:[flow(22.95),f('Block target selection radius',14,'stud'),f('Approach stopping offset',3,'stud'),time('Approach time parameter',.25),f('Curve velocity',100,'stud/s'),f('Curve rotation',15,'°'),time('Curve duration',.25),time('Success curve timer',.95),time('Fallback curve timer',1.37),time('Fallback cleanup',1.95)],moveIds:['nagi-zrt','nagi-zrt-block-v482']},
 'Death Flick':{condition:'Off-ball, grounded, V ready; no internal trap state.',description:'First forward dash aims 40 studs ahead after 0.15 s. A confirmed flick launches the ball in body-facing direction with an upward component, then targets a second 58-stud forward dash. A catch response begins the follow-up animation. Timing of the response and actual catch shape are not established.',stats:[flow(17),f('Initial forward target',40,'stud'),time('Initial dash delay',.15),time('Initial dash time parameter',.93),f('Follow-up forward target',58,'stud'),time('Follow-up dash time parameter',1),f('Flick velocity coefficient',63),f('Flick upward tilt',.62),time('Fallback cleanup',2.05)],moveIds:['nagi-death-flick-start-v482','nagi-death-flick-follow-v482'],shot:{p:63,k:.62,mode:'additive',aim:'Body facing (horizontal)',horizontalFacing:true,helper:'Death Flick initial lift, not a goal shot'}},
 'Genius Shot':{condition:'On-ball, grounded, B ready; no internal trap state.',description:'Uses current camera direction at response time through the shared shot helper; fallback cleanup after 2 s. The server decides the release.',stats:[flow(29.75),time('Fallback cleanup',2)],shot:{p:165,k:.1,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared shot helper'}},
 'Juggling Shot':{condition:'Off-ball and B ready to acquire; on-ball and active juggle state for shot follow-up.',description:'Trap stage: 6-stud forward target over 0.25 s. Client watches possession; a successful catch opens a 1.5 s follow-up window. No catch by 0.5 s triggers the miss phase (0.6 s). Shot stage uses the shared camera-direction helper, with animation speed 1.5×. The 14-stud ball-range parameter is not a measured capture shape.',stats:[flow(21.25,'Singularity trap cooldown'),flow(34,'Singularity shot cooldown'),time('Trap dash time parameter',.25),time('Initial recast cooldown',.1),time('Catch animation pause timer',.4),time('Miss detection timer',.5),f('Shot animation speed',1.5,'×'),time('Shot fallback cleanup',2)],moveIds:['nagi-juggle-v482'],shot:{p:180,k:.2,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared shot helper'}},
 'Jumping Turn':{condition:'Awakened, on-ball, grounded, B ready.',description:'Legendary Nagi awakened shot (display name I Am Nagi). New implementation uses the shared cutscene helper with aim captured at activation. The fallback is not the cutscene duration.',stats:[time('Fallback cleanup',30)],shot:{p:161.5,k:.2,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared cutscene helper',captureAim:true}},
 'Two Stage Volley':{condition:'Mastery IV awakening, active successful Fake Volley window, on-ball, grounded, C ready.',description:'Consumes the successful fake window and resets the fake chain. Uses the shared cutscene shot helper with aim captured at activation. The legacy off-ball B version is separate.',stats:[time('Fallback cleanup',12)],shot:{p:171,k:.18,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared cutscene helper',captureAim:true}},
 'Effortless Miracle':{shot:{p:200,k:.1,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared cutscene helper',captureAim:true}},
 'Five Stage Volley':{shot:{p:200,k:.18,mode:'minimum',aim:'Camera elevation (°)',helper:'v482 shared cutscene helper',captureAim:true}}
};
for(const a of NAGI_CATALOG.nagi.entries){
 if(!a.v482||!v482Details[a.name])continue;
 const {stats=[],shot:shotSpec,moveIds=[],...fields}=v482Details[a.name];
 Object.assign(a,fields,{stats:[...a.stats,...stats],shot:shotSpec,moveIds,preview:!!shotSpec||moveIds.length>0});
 a.unknown=['Server acceptance and effective range','Player and ball i-frames','Measured duration and endlag'];
}

export const NAGI_SHOTS=Object.freeze({
 'Trap Shot':{p:130,k:.35,mode:'additive',aim:'Camera elevation (°)',confirmed:true,requestDelay:.35,animation:'140530897604940'},
 'Breakdance Shot':{p:170,k:.1,mode:'minimum',aim:'Camera elevation (°)',helper:'Shared shot helper',requestDelay:1.5},
 'Direct Heel Lift':{p:160,k:.15,mode:'minimum',aim:'Camera elevation (°)',helper:'Shared shot helper'},
 'I Am Nagi':{p:161.5,k:.2,mode:'additive',aim:'Camera elevation (°)',confirmed:true,requestDelay:.1,animation:'109716854445372',captureAim:true},
 'Effortless Miracle':{p:200,k:.1,mode:'minimum',aim:'Camera elevation (°)',helper:'Shared cutscene helper',captureAim:true},
 'Five Stage Volley':{p:200,k:.18,mode:'minimum',aim:'Camera elevation (°)',helper:'Shared cutscene helper',captureAim:true},
 'Two Stage Volley':{p:171,k:.18,mode:'minimum',aim:'Camera elevation (°)',helper:'Shared cutscene helper',captureAim:true}
});
export const NAGI_OBSERVATIONS=Object.freeze({trap:{observedCleanCatches:5,observedDelay:[.395,.423],largestSampleDistance:23.69,largestHorizontal:17.47,largestVertical:22.93,serverRange:null,serverShape:null},skullTrap:{serverRange:null,serverShape:null}});
export function nagiSelect({awk=false,mastery=0,disabled=[],trapped=false,trapShot=false,blackholeTrap=trapShot,fakeVolleyWindow=false,juggling=false,usedEffortless=false,onBall=false}={}){
 const enabled=n=>mastery>=n&&!disabled.includes(n);
 const out={C:trapped?'Trap Shot':'Trap',V:'Dash',B:awk?'Jumping Turn':null};
 if(!awk){
  if(enabled(1))out.C=blackholeTrap?'Breakdance Shot':onBall?'Fake Volley':'Blackhole Trap';
  if(enabled(2))out.V=onBall?'Zero Reset Turn':'Death Flick';
  if(enabled(3))out.B=juggling?'Juggling Shot':onBall?'Genius Shot':'Juggling Shot';
 }else if(enabled(4)){
  out.C=blackholeTrap?'Breakdance Shot':onBall&&fakeVolleyWindow?'Two Stage Volley':onBall?'Fake Volley':'Blackhole Trap';
  out.V=usedEffortless?'Zero Reset Turn':'Effortless Miracle';out.B='Five Stage Volley';
 }
 return out;
}
export function nagiCheck(name,c={}){
 if(c.ready===false)return 'Slot not ready';
 if(['Trap','Trap Shot','Blackhole Trap','Skull Trap','I Am Nagi'].includes(name)&&c.anchored)return 'Ball anchored';
 if(['Trap Shot','Breakdance Shot','Direct Heel Lift','Zero Reset Turn','I Am Nagi','Jumping Turn','Five Stage Volley','Two Stage Volley','Fake Volley','Genius Shot'].includes(name)&&c.onBall===false)return 'Possession required';
 if(['Blackhole Trap','Death Flick'].includes(name)&&c.onBall===true)return 'Off-ball required';
 if(['Direct Heel Lift','Zero Reset Turn','I Am Nagi','Jumping Turn','Five Stage Volley','Two Stage Volley','Fake Volley','Death Flick','Genius Shot'].includes(name)&&c.grounded===false)return 'Grounded required';
 if(name==='Trap Shot'&&(c.trapped===false||c.stamina!=null&&c.stamina<=10))return 'Trap follow-up and stamina > 10 required';
 if(name==='Breakdance Shot'&&(c.blackholeTrap===false||c.trappedAttribute===false||c.trapped===true))return 'Blackhole Trap follow-up required';
 if(['Blackhole Trap','Skull Trap','Zero Reset Turn','Direct Heel Lift','Death Flick','Fake Volley','Genius Shot'].includes(name)&&c.trapped)return 'Internal trap state active';
 if(['Blackhole Trap','Skull Trap'].includes(name)&&c.trappedAttribute)return 'Already trapped';
 if(name==='Juggling Shot'&&c.onBall===true&&c.juggling===false)return 'Successful juggle follow-up required';
 if(name==='Juggling Shot'&&c.onBall===false&&c.trapped)return 'Internal trap state active';
 if(name==='Effortless Miracle'&&(c.loose===false||c.ballDistance>30||c.ballY<14||c.excludedGK))return 'Eligible loose aerial ball required';
 if(name==='Two Stage Volley'&&c.fakeVolleyWindow===false)return 'Successful fake window required';
 return '';
}
// Coordinates: right +x, forward +y. v18 faces backward, so P1=(30,-25), P2=(0,50).
export function steeringTarget(u){return {x:60*u*(1-u),y:-50*u+100*u*u};}
export function simulatedSteering(u){
 let x=0,y=0,dx=0,dy=1;const dt=.001,speed=63*1.8,steps=Math.floor(Math.max(0,Math.min(1,u))*.2/dt+1e-8);
 for(let i=0;i<steps;i++){if(i%20===0){const q=steeringTarget((Math.floor(i/20)+1)/10),l=Math.hypot(q.x-x,q.y-y)||1;dx=(q.x-x)/l;dy=(q.y-y)/l;}x+=dx*speed*dt;y+=dy*speed*dt;}
 return {x,y};
}
const zrtStages=[{at:0,d:.1,x:0,z:5,name:'Initial forward target'}];
for(let i=0;i<10;i++){const a=simulatedSteering(i/10),b=simulatedSteering((i+1)/10);zrtStages.push({at:.2+i*.02,d:.02,x:b.x-a.x,z:b.y-a.y,linear:true,name:'Steering '+(i+1)});}
export const NAGI_MOVEMENTS=Object.freeze({
 'nagi-juggle-v482':{description:'Juggle acquisition: nominal 6-stud forward target in 0.25 s. Catch is response/possession-dependent; no hitbox inferred.',stages:[{at:0,d:.25,x:0,z:6,name:'Trap approach'}],total:.5,params:[],locked:true},
 'nagi-death-flick-start-v482':{description:'Death Flick opening: 40-stud forward target starting at 0.15 s, over 0.93 s. Target, not measured movement.',stages:[{at:.15,d:.93,x:0,z:40,name:'Opening dash'}],total:1.083,params:[],locked:true},
 'nagi-death-flick-follow-v482':{description:'Conditional second dash, time zero is the flick response; 58-stud forward target over 1 s. Does not predict response or catch timing.',stages:[{at:0,d:1,x:0,z:58,name:'Follow-up dash'}],total:1,params:[],locked:true},
 'nagi-zrt-block-v482':{description:'Block branch illustration: nominal 100 studs/s curve for 0.25 s, turning 15 degrees. Starts at curve onset; prior approach and opponent location are variable.',stages:Array.from({length:10},(_,i)=>({at:i*.025,d:.025,x:2.5*Math.sin((i+.5)*Math.PI/120),z:2.5*Math.cos((i+.5)*Math.PI/120),linear:true,name:'Curve '+(i+1)})),total:.25,params:[],locked:true},
 'nagi-dash':{description:'Body-local movement X selects left/right. Distance and time unresolved; adjustable scenario only.',stages:[{at:0,d:.5,x:[1,0],z:0,name:'Selected side'}],total:.5,params:[{name:'Lateral displacement',value:null}],locked:true,mirror:true,scenarioTime:true},
 'nagi-zrt':{description:'Current mastery: 5-stud target, then ten nominal 0.02 s steering steps at 113.4 studs/s. Piecewise ideal velocity approximation; actual easing and movement not confirmed.',stages:zrtStages,total:.6,params:[],locked:true},
 'nagi-heel':{description:'60-stud forward constraint target over 0.5 s; not measured displacement. Release is response-dependent.',stages:[{at:0,d:.5,x:0,z:60,name:'Forward target'}],total:.5,params:[],locked:true},
 'nel-nagi-zrt':{description:'Standalone NEL Nagi module (availability unverified): three sequential body-forward targets, with facing resampled at third command. Ideal target following, not measured movement.',stages:[{at:.1,d:.9,x:0,z:40,name:'Forward'},{at:1.2,d:.6,x:0,z:-40,name:'Backward'},{at:1.8,d:.4,x:0,z:80,name:'Forward'}],total:2.2,params:[]},
 'nel-nagi-side':{description:'Standalone Side Trap Shot lateral target; initial body-local movement chooses side. Shot request at 0.8 s.',stages:[{at:2/15,d:.35,x:50,z:0,name:'Lateral target'}],total:.8,params:[],locked:true,mirror:true}
});
export const NAGI_MOVE_IDS=Object.freeze({'Dash':'nagi-dash','Zero Reset Turn':'nagi-zrt','Direct Heel Lift':'nagi-heel'});
// Separate archive: do not infer availability from module presence.
export const NEL_NAGI_LEGACY=Object.freeze({
 label:'NEL Nagi · standalone archive',availability:'unverified',
 entries:[
 {name:'Trap',kit:'base',input:'C',cd:40,flowCd:32,recast:1,monitorStart:.5,monitorWindow:.3,cleanup:1.5,unknown:['Server capture shape/range']},
 {name:'Trap Shot',kit:'base',input:'C',cd:40,flowCd:32,requestDelay:.75,shot:{p:135,k:20/135,mode:'additive',aim:'Camera elevation (°)'}},
 {name:'Side Trap Shot',kit:'base',input:'C',cd:40,flowCd:32,requestDelay:.8,move:'nel-nagi-side',shot:{p:130,k:20/130,mode:'additive',aim:'Camera elevation (°)'},condition:'Trapped with possession inside opponent penalty area'},
 {name:'Zero Reset Turn',kit:'base',input:'V',cd:45,move:'nel-nagi-zrt'},
 {name:'Juggling Shot',kit:'base',input:'B',cd:40,shot:{p:155,k:.25,mode:'additive',horizontalFacing:true,note:'Horizontal body facing with fixed upward tilt'},feintDistance:40,feintDuration:.4,maxUses:2},
 {name:'Death Dance',kit:'awakening',input:'C',cd:80,shot:{p:190,k:.2,mode:'additive',aim:'Camera elevation (°)'}},
 {name:'Five Stage Volley',kit:'awakening',input:'V',cd:80,shot:{p:200,k:.13,mode:'additive',aim:'Camera elevation (°)'}},
 {name:'Two Stage Volley',kit:'awakening',input:'V',cd:40,shot:{p:171,k:.13,mode:'additive',aim:'Camera elevation (°)'}},
 {name:'Tap Lift',kit:'awakening',input:'B',cd:80,shot:{p:190,k:.13,mode:'additive',aim:'Camera elevation (°)'}},
 {name:'Space Shot',kit:'awakening',input:'B',cd:80,shot:{p:200,k:.13,mode:'additive',aim:'Camera elevation (°)'},range:80},
 {name:'Trap CR',kit:'chemical',input:'C',cd:40,waitTrigger:50,waitUntilWithin:40,timeout:3,monitorStart:.5,monitorWindow:.5,unknown:['Active chemistry and server range']},
 {name:'Trap Dance',kit:'archive',input:'V',cd:40,unknown:['Selector stub; active availability and launch tilt unresolved'],dashTime:.55,forwardDistance:70,forwardDuration:.6}
 ]
});
