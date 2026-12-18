import test from 'node:test';import assert from 'node:assert/strict';import {DATA} from './data.mjs';import {average,rubricGrade,qualifies,salary,questRows,missingGrades} from './model.mjs';
test('NEL average and rubric boundaries',()=>{assert.equal(average(20,5),4);assert.equal(average(0,0),null);assert.equal(rubricGrade(4,DATA.rubrics[1]),'S');assert.equal(rubricGrade(3.99,DATA.rubrics[1]),'A');assert.equal(rubricGrade(0,DATA.rubrics[1]),'D');});
test('NEL grade combinations allow higher grades but not unknown',()=>{assert.ok(qualifies(['S','S','S','A','A','D'],'SSSAA'));assert.ok(qualifies(['S','A','A','B'],'AABB'));assert.ok(!qualifies(['S','S','?'],'SSS'));assert.ok(qualifies([],''));});
test('NEL salary individual multipliers',()=>{assert.equal(salary({Goals:1,Assists:1,Saves:2,Steals:3},{Goals:2,Assists:1.5,Saves:1.25,Steals:1}),45400000);assert.equal(salary({Goals:-1},{Goals:2}),0);});
test('NEL quest sets',()=>{for(const p of Object.keys(DATA.quests))for(let i=0;i<4;i++)assert.equal(questRows(p,i).length,3);assert.equal(questRows('Goalkeeper',3)[0][0],'10 saves in one match');});

test('NEL missing grade slots',()=>{assert.deepEqual(missingGrades(['S','S','A','B','D'],'SSSAA'),['S','A','A']);assert.deepEqual(missingGrades(['S','S','S','A','A'],'SSSAA'),[]);});
