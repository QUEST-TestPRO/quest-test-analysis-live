const fs=require('fs');
const path=require('path');
const engine=require('../shared/r2q-engine.js');
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/r2q-25-domain-benchmark.json'),'utf8'));
const input=fs.readFileSync(path.join(__dirname,'fixtures/r2q-25-domain-benchmark.txt'),'utf8');
const result=engine.analyze(input);
const failures=[];
if(result.summary.totalStories!==25) failures.push(`story count ${result.summary.totalStories}, expected 25`);
for(let i=0;i<expected.length;i++){
 const e=expected[i],a=result.stories[i];
 if(!a){failures.push(`${e.id}: missing story`);continue;}
 if(a.id!==e.id) failures.push(`${e.id}: parsed ID ${a.id}`);
 if((a.actor||'').toLowerCase()!==e.actor.toLowerCase()) failures.push(`${e.id}: actor ${a.actor}`);
 if(!a.goal||!a.goal.toLowerCase().includes(e.goal.toLowerCase())) failures.push(`${e.id}: goal mismatch: ${a.goal}`);
 if(!a.benefit||!a.benefit.toLowerCase().includes(e.benefit.toLowerCase())) failures.push(`${e.id}: business value mismatch: ${a.benefit}`);
 if(a.acceptanceCriteriaCount!==e.criteria) failures.push(`${e.id}: AC count ${a.acceptanceCriteriaCount}, expected ${e.criteria}`);
}
const compact=engine.analyze(input.replace(/\n[ \t]*\n/g,'\n'));
if(compact.summary.totalStories!==25) failures.push(`no-blank-line story count ${compact.summary.totalStories}, expected 25`);
if(compact.summary.totalAcceptanceCriteria!==148) failures.push(`no-blank-line AC count ${compact.summary.totalAcceptanceCriteria}, expected 148`);
const report={stories:result.summary.totalStories,structured:result.summary.structuredStories,withBusinessValue:result.summary.storiesWithBusinessValue,acceptanceCriteria:result.summary.totalAcceptanceCriteria,expectedAcceptanceCriteria:expected.reduce((n,x)=>n+x.criteria,0),noBlankLineStories:compact.summary.totalStories,noBlankLineAcceptanceCriteria:compact.summary.totalAcceptanceCriteria,passed:failures.length===0,failures};
console.log(JSON.stringify(report,null,2));
if(failures.length)process.exit(1);
