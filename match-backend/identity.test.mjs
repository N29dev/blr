import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {normalizeJobId,duplicateRoundQuery} from './match-identity.mjs';
const A='11111111-1111-1111-1111-111111111111',B='22222222-2222-2222-2222-222222222222';
test('normalizes only valid server instance UUIDs',()=>{
 assert.equal(normalizeJobId('ABCDEFAB-1234-1234-1234-123456789ABC'),'abcdefab-1234-1234-1234-123456789abc');
 for(const x of [null,undefined,'','not-a-job-id','00000000-0000-0000-0000-000000000000'])assert.equal(normalizeJobId(x),null);
});
test('round deduplication separates simultaneous servers and sequential rounds',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  db.exec("CREATE TABLE matches(id TEXT,status TEXT,place_id TEXT,server_job_id TEXT,home_score INTEGER,away_score INTEGER,started_at INTEGER,duration_ms INTEGER);CREATE TABLE match_players(match_id TEXT,roblox_id TEXT);");
  db.prepare("INSERT INTO matches VALUES('m','published','123',?,2,1,100000,360000)").run(A);
  db.exec("INSERT INTO match_players VALUES('m','1'),('m','2'),('m','3')");
  const check=(overrides={})=>{const q=duplicateRoundQuery({placeId:'123',jobId:A,start:101000,duration:359000,home:2,away:1,ids:['1','2'],...overrides});return db.prepare(q.sql).get(...q.params)?.id};
  assert.equal(check(),'m');assert.equal(check({jobId:null}),'m');
  assert.equal(check({jobId:B}),undefined);assert.equal(check({start:460000}),undefined);
  assert.equal(check({start:140000}),undefined);assert.equal(check({ids:['1','4']}),undefined);
  assert.equal(check({away:2}),undefined);assert.equal(check({placeId:'456'}),undefined);
  db.exec("UPDATE matches SET server_job_id=NULL");assert.equal(check({jobId:B}),'m');
 }finally{db.close();}
});
