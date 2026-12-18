import {DATA} from './data.mjs';
export function count(v){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(1e9,Math.floor(n))):0;}
export function average(v,m){return count(m)?count(v)/count(m):null;}
export function rubricGrade(avg,row){if(avg===null||!Number.isFinite(avg))return '?';const i=row.slice(1).findIndex(n=>avg>=n);return DATA.grades[i<0?4:i];}
export function qualifies(grades,requirements){const a=grades.filter(g=>DATA.grades.includes(g)).map(g=>DATA.grades.indexOf(g)).sort((x,y)=>x-y);return [...requirements].every((g,i)=>a[i]!==undefined&&a[i]<=DATA.grades.indexOf(g));}
export function salary(stats,mults){return Object.entries(DATA.salary).reduce((s,[k,v])=>s+count(stats[k])*v*(DATA.multipliers.includes(Number(mults[k]))?Number(mults[k]):1),0);}
export function questRows(p,i){const q=DATA.quests[p]?.[i];if(!q)return [];return [[q[0]+' in one match',(i+1)+' lucky flow spin(s)'],['Win '+q[1]+' matches','¥'+DATA.questWinReward[i].toLocaleString('en-US')],[DATA.questPlay[i],DATA.questPlayReward[i]+' lucky flow + '+DATA.questPlayReward[i]+' lucky style spin(s)']];}

// Slots still missing under the planner's cumulative-grade assumption.
export function missingGrades(grades,requirements){const a=grades.filter(g=>DATA.grades.includes(g)).map(g=>DATA.grades.indexOf(g)).sort((x,y)=>x-y);return [...requirements].filter((g,i)=>a[i]===undefined||a[i]>DATA.grades.indexOf(g));}
