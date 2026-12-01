import {PHYSICS,flight3D} from '../../wiki/physics-model.mjs?v=6';
const rad=d=>d*Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const raw={
 'Forced Defense':{kind:'defense',cd:60,note:'Off-ball; rival must hold the ball within 16 studs (ball-to-root distance). Excludes a goalkeeper in their penalty area; field-position restriction also applies. ForcePass animation; ability lock 0.5 s, sliding state 0.6 s. Awakening allows a 1 s recast, then 60 s cooldown.'},
 'Total Clearance':{kind:'movement',cd:40,note:'Grounded, off-ball. Horizontal body-forward dash target 28 studs over 0.4 s, quadratic ease-out. Searches for an eligible opponent within 24.6 studs during the dash and cleans up on target request; timeout 0.5 s. Actual character follows a constraint; target selection is a local geometric scenario.'},
 'Serpent Interception':{kind:'movement',cd:30,note:'Mastery I C, airborne and off-ball. Initial velocity = 80 × normalize(body forward + 3 upward). Two competing 0.5 s tweens target 10% and 50% velocity; the displayed 50% terminal target is a scenario, not measured displacement. Response window 1 s. Outgoing ball velocity comes from the server.'},
 'Snake Deflect':{kind:'movement',cd:30,note:'Mastery II V, grounded, off-ball, |body-local lateral input| > 0.5. Initial velocity = 75 lateral + 50 upward; 0.3 s tween. An accepted response triggers hit animation and a second 90-stud/s lateral velocity, tweened to 10% over 0.5 s. The decompiled follow-up direction is ambiguous; mirrored continuation is shown as a scenario.'},
 'Snake Interception':{kind:'shot',cd:45,p:130,k:.1,mode:'minimum',note:'Regular V while jumping/falling; off-ball. Animation and request precede a response-dependent shot. Power 130, minimum vertical component 0.1. The 1.5 s timeout is cleanup, not a fixed release delay.'},
 'Snake Vision':{kind:'buff',cd:35,time:10,note:'Regular B, off-ball and eligible state. Activates Snake Vision for 10 s. This preview shows the state timer only, not unverified visual or server effects.'},
 'Serpentine Radar':{kind:'buff',cd:45,time:8,note:'Mastery III B. Full adaptation and no active flow required. Active for 8 s; +7 movement-speed parameter, style labels and trajectory prediction. This preview shows the state timer only.'},
 'Serpent Wall':{kind:'pass',cd:70,note:'Awakened C, airborne/off-ball; loose airborne ball within 50 studs. Response launches toward a selected teammate at power 95, then heartbeat guidance at 110 studs/s. Stops within 2 studs or after 3 s. The receiver choice is explicit because the decompiled teammate selection is ambiguous. Forward teammate candidate range 230 studs.'},
 '100% Clearance':{kind:'defense',cd:80,note:'Awakening V without mastery IV; grounded, off-ball, eligible opponent within 25 studs. Client requests a cutscene. 18 s is fallback cleanup, not a verified animation duration. Ball outcome is not reconstructed.'},
 'Venom Clearance':{kind:'shot',cd:80,p:130,k:.18,mode:'additive',time:8.0166666667,note:'Mastery IV awakened V. Grounded, off-ball, eligible rival ball holder within 25 studs. Camera direction plus 0.18 upward is normalized at activation. Power 130; configured duration 8.0167 s. Original cutscene omitted.'},
 'Crushing Bloom':{kind:'defense',cd:60,time:6.6666666667,note:'Mastery IV awakened B. Grounded, off-ball, eligible rival ball holder within 25 studs. Configured cutscene duration 6.6667 s; original cinematic and server outcome omitted.'},
 'Selfish Captain':{kind:'shot',cd:120,p:220,k:0,mode:'additive',time:13.4333333333,note:'Mastery IV awakened B when Sae chemistry context is active. Camera direction captured at activation; power 220. Configured duration 13.4333 s. Requires an armed chemistry context; original cinematic omitted.'}
};

const params={
 'Forced Defense':{ballRange:16,lock:.5,time:.6,recast:1,animation:'74895306559772'},
 'Total Clearance':{range:24.6,distance:28,moveTime:.4,time:.5,animation:'124894396498626'},
 'Serpent Interception':{velocity:80,up:3,moveTime:.5,time:1,terminal:.5},
 'Snake Deflect':{sideThreshold:.5,horizontal:75,vertical:50,moveTime:.3,time:1,terminal:.5,followSpeed:90,followTime:.5,followTerminal:.1},
 'Snake Interception':{cleanup:1.5},
 'Snake Vision':{},
 'Serpentine Radar':{speedBoost:7},
 'Serpent Wall':{ballRange:50,ballMinY:14,receiverRange:230,initialSpeed:95,guidedSpeed:110,stopRange:2,guideTime:3,k:.18},
 '100% Clearance':{range:25,cleanup:18},
 'Venom Clearance':{range:25,normalize:true},
 'Crushing Bloom':{range:25},
 'Selfish Captain':{normalize:true,arrivalRange:22,pressWindow:1.5,passLifetime:4.25}
};
export const AIKU=Object.freeze(Object.fromEntries(Object.entries(raw).map(([name,d])=>[name,Object.freeze({...d,...params[name]})])));
export const getAiku=name=>AIKU[name]||null;
export function aikuSelect({air=false,off=true,awk=false,mastery=0,disabled=[],side=0,looseAir=false,enemy=false,chem=false,canAct=true}={}){
 const m=n=>mastery>=n&&!disabled.includes(n);
 let C=m(1)&&air?'Serpent Interception':'Forced Defense',V=m(2)?(Math.abs(side)>AIKU['Snake Deflect'].sideThreshold?'Snake Deflect':'Total Clearance'):(air?'Snake Interception':'Total Clearance'),B=m(3)?'Serpentine Radar':'Snake Vision';
 if(awk&&off&&air&&looseAir&&canAct)C='Serpent Wall';
 if(awk&&off&&!air&&enemy&&canAct){V=m(4)?'Venom Clearance':'100% Clearance';if(m(4))B='Crushing Bloom';}
 if(awk&&m(4)&&chem&&canAct)B='Selfish Captain';
 return {C,V,B};
}
export function aikuCheck(name,c={}){
 const d=getAiku(name);if(!d)return 'Unknown ability';
 if(c.canAct===false)return 'Cannot act';
 if(c.off===false&&name!=='Selfish Captain')return 'Requires off-ball state';
 if(['Total Clearance','Snake Deflect','Snake Vision','100% Clearance','Venom Clearance','Crushing Bloom'].includes(name)&&c.air===true)return 'Requires grounded state';
 if(['Snake Interception','Serpent Interception','Serpent Wall'].includes(name)&&c.air===false)return 'Requires airborne selection';
 if(name==='Forced Defense'&&(c.enemyHolder===false||c.ballDistance>=d.ballRange||c.enemyGK||c.fieldAllowed===false))return 'Requires eligible enemy ball holder within '+d.ballRange+' studs';
 if(name==='Snake Deflect'&&c.side!=null&&Math.abs(c.side)<=d.sideThreshold)return 'Requires lateral input';
 if(name==='Serpentine Radar'&&(c.adapted===false||c.flow===true))return 'Requires full adaptation and no active flow';
 if(name==='Serpent Wall'&&(c.loose===false||c.ballDistance>d.ballRange||c.ballY<d.ballMinY))return 'Requires loose aerial ball within '+d.ballRange+' studs';
 if(['100% Clearance','Venom Clearance','Crushing Bloom'].includes(name)&&(c.enemyHolder===false||c.enemyDistance>d.range||c.enemyGK))return 'Requires eligible enemy holder within '+d.range+' studs';
 if(name==='Selfish Captain'&&c.chem===false)return 'Requires armed Sae chemistry';
 return '';
}
export function aikuCooldown(name,{awakened=false,charged=false}={}){const d=getAiku(name);return name==='Forced Defense'&&awakened&&!charged?d.recast:d.cd;}
export function aikuStats(name){const d=getAiku(name);if(!d)return [];const labels={cd:['Cooldown','s'],recast:['Awakened first recast','s'],range:['Player activation range','stud'],ballRange:['Ball activation range','stud'],distance:['Dash target distance','stud'],moveTime:['Movement tween duration','s'],time:[d.kind==='buff'?'Duration parameter':d.kind==='movement'||name==='Forced Defense'?'State / cleanup duration':'Configured cutscene duration','s'],p:['Shot power',''],k:['Vertical component',''],velocity:['Movement speed parameter','stud/s'],horizontal:['Initial lateral velocity','stud/s'],vertical:['Initial upward velocity','stud/s'],speedBoost:['Movement speed addition','stud/s'],receiverRange:['Receiver range','stud'],initialSpeed:['Initial guidance speed','stud/s'],guidedSpeed:['Guidance speed','stud/s'],stopRange:['Guidance stop range','stud'],guideTime:['Guidance duration','s'],cleanup:['Cleanup timeout','s']};return Object.entries(labels).filter(([k])=>Number.isFinite(d[k])).map(([k,[label,unit]])=>({label,value:d[k],unit,kind:'Shared Aiku engine · client-derived'}));}
export function aikuShot(name,{yaw=0,elevation=15,launchY=12,postLanding=2,contact}={}){
 const d=getAiku(name);if(!d||d.kind!=='shot')throw Error('No shot model');
 const a=rad(elevation),h=rad(yaw),vertical=d.mode==='minimum'?Math.max(Math.sin(a),d.k):Math.sin(a)+d.k,horizontal=Math.cos(a),n=d.normalize?Math.hypot(horizontal,vertical)||1:1;
 return flight3D([Math.sin(h)*horizontal*d.p/n,vertical*d.p/n,Math.cos(h)*horizontal*d.p/n],{launchY,postLanding,contact});
}
export function motionPosition(name,t,{side=1,body=0,hit=false,response=.3,stop=Infinity}={}){
 const d=getAiku(name);if(!d||d.kind!=='movement')return [0,0,0];const a=rad(body),f=[Math.cos(a),Math.sin(a)],r=[-Math.sin(a)*side,Math.cos(a)*side];
 if(name==='Total Clearance'){const u=clamp(Math.min(t,stop)/d.moveTime,0,1),x=d.distance*(1-(1-u)**2);return [f[0]*x,f[1]*x,0];}
 const lateral=name==='Snake Deflect',T=d.moveTime,dir=lateral?r:f,hs=lateral?d.horizontal:d.velocity/Math.hypot(1,d.up),vs=lateral?d.vertical:d.velocity*d.up/Math.hypot(1,d.up),u=clamp(t,0,T),integral=u-(1-d.terminal)*u*u/(2*T);
 let x=hs*integral,y=vs*integral,free=Math.max(0,t-T);
 if(free)y=Math.max(0,y+vs*d.terminal*free-.5*PHYSICS.gravity*free*free);
 if(lateral&&hit&&t>response){const q=clamp(t-response,0,d.followTime);x+=d.followSpeed*(q-(1-d.followTerminal)*q*q/(2*d.followTime));}
 return [dir[0]*x,dir[1]*x,y];
}
export function dashStop(distance,bearing,body){
 const d=AIKU['Total Clearance'],a=rad(bearing-body),x=distance*Math.cos(a),z=distance*Math.sin(a),R=d.range;
 if(distance<=R)return 0;if(Math.abs(z)>R||x<=0)return d.moveTime;const travel=x-Math.sqrt(R*R-z*z);
 return travel>d.distance||travel<0?d.moveTime:d.moveTime*(1-Math.sqrt(1-travel/d.distance));
}
export function guided(distance,bearing,height,delay=0){
 const d=AIKU['Serpent Wall'],angle=rad(bearing),ground=PHYSICS.landingY,receiver=[Math.sin(angle)*distance,ground+2.5,Math.cos(angle)*distance],points=[],step=PHYSICS.dt;let pos=[0,height,0],t=0,ended=false;
 const push=(phase,speed)=>points.push({t,x:pos[0],y:pos[1],z:pos[2],receiver,phase,speed});
 push('launch',0);if(delay>0){t=delay;push('launch',0);}
 for(let i=0;i<Math.round(d.guideTime/step);i++){const delta=receiver.map((v,j)=>v-pos[j]),n=Math.hypot(...delta);if(n<=d.stopRange){ended=true;break;}const speed=i===0?d.initialSpeed:d.guidedSpeed,move=Math.min(n,speed*step);pos=pos.map((v,j)=>v+delta[j]/n*move);t+=step;push(i===0?'launch':'track',speed);}
 if(Math.hypot(...receiver.map((v,j)=>v-pos[j]))<=d.stopRange)ended=true;
 t+=step;push('free',0);return {points,t,tracking:{enabled:true,delay:delay+step,timeout:delay+d.guideTime},guidanceStart:delay+step,guidanceEnd:t-step,stopReason:ended?'Within '+d.stopRange+' studs of receiver':d.guideTime+' s guidance limit',receiverLabel:'Teammate',launchLabel:'Aerial interception',end:ended?'Velocity set to zero; possession not guaranteed.':'Tracking timeout; velocity set to zero.'};
}
