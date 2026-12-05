// A JobId identifies a server instance, not an individual round.
// Recorder-reported identifiers are hints, never server-verified evidence.
export function normalizeJobId(value){
 return typeof value==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)&&value!=='00000000-0000-0000-0000-000000000000'?value.toLowerCase():null;
}
export function duplicateRoundQuery({placeId,jobId,start,duration,home,away,ids}){
 if(!Array.isArray(ids)||ids.length<2||ids.length>24)throw new RangeError('roster');
 const markers=ids.map(()=>'?').join(',');
 const sql="SELECT m.id FROM matches m WHERE m.status IN ('published','hidden') AND m.place_id=? AND (m.server_job_id IS NULL OR ? IS NULL OR m.server_job_id=?) AND m.home_score=? AND m.away_score=? AND ABS(m.started_at-?)<=30000 AND MIN(m.started_at+m.duration_ms,?)-MAX(m.started_at,?)>=0.8*MIN(m.duration_ms,?) AND (SELECT COUNT(*) FROM match_players mp WHERE mp.match_id=m.id AND mp.roblox_id IN ("+markers+"))>=2";
 return {sql,params:[placeId,jobId,jobId,home,away,start,start+duration,start,duration,...ids]};
}
