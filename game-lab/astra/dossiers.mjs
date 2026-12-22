import fs from 'node:fs'
const A=process.env.A, txt=name=>fs.readFileSync(A+'/'+name,'utf8').trim(),load=name=>JSON.parse(txt(name)),lines=name=>txt(name).split('\n').map(l=>JSON.parse(l)), save=(name,rows)=>fs.writeFileSync(A+'/'+name,JSON.stringify(rows))
const testNames=txt('test-status').split('\n').map(l=>l.split(' '))
const modules={}
for(const [state,name] of testNames){
 const notes=txt('tests/'+name+'.log').split('\n')
 modules[name]={state,info:['combat-styles','dungeon-parity'].includes(name)?notes.length+' rows':state==='CHECK'?notes.slice(4,12).filter(l=>l&&!l.includes('file:')&&!l.includes('node:')):notes.filter(l=>!l.includes('file:')&&!l.includes('sqlite')&&!l.includes('experimental')&&!l.includes('node:')).slice(0,6).map(l=>l.substring(0,160))}
}
const party=[]
for(const f of ['20-direct','20-team','25-direct','25-team','35-team']){
 for(const x of lines('keep-'+f+'.jsonl')){
 if(x.tier!==5||x.meals!==20||x.stall||x.pack.hp!==1||x.bosses.hp!==1||x.food.length!==5)throw Error('settings')
 party.push({level:x.level,tactic:x.tactics,seed:x.seed,clear:x.win,remaining:x.living,objective:x.stage,seconds:Math.round(x.t*.6),kills:x.kills,food:x.food,earnedFood:x.earnedFood,dodges:x.dodges,safeShots:x.safeShots,lastDeath:x.deaths.at(-1)?.[2]||null,endingLevels:x.levels})}}
save('blackpine.json',party)
const skills=['solo','realm'].map(mode=>{const x=load('v92-'+mode+'-equipped-7231.json');return {mode,error:x.error||null,times:x.events.map(e=>[e.event,e.time,e.mining,e.smithing]),messages:x.messages.slice(-3),final:x.events.at(-1).bag}})
const bites=load('bites.json')
const pairs=lines('tests/combat-styles.log')
save('systems.json',{modules,skills,foodTestsIdentical:JSON.stringify(bites[0].tests)===JSON.stringify(bites[1].tests),eatSequences:bites[0].tests.slice(0,4),duels:pairs.map(({left,right,levels,start,tests,wins,losses,draws,stalls})=>[left,right,levels[0],start,tests,wins,losses,draws,stalls])})
console.log('suites',testNames.length,'passed',testNames.filter(x=>x[0]==='PASS').length,'duels',pairs.length, pairs.reduce((s,x)=>s+x.tests,0),'party',party.length,'skills',skills.map(s=>s.error))
if(fs.existsSync(A+'/paired-status')&&txt('paired-status').split('\n').length===13){
const outcomes=[]
for(let i=11;i<=23;i++){
 const r=load(i+'.json'),stop=r.log.at(-1).what
 if(!r.valid)throw Error('invalid character')
 let f=r.log.find(v=>v.what==='field')
 outcomes.push({id:i,mode:r.mode,seed:r.seed,style:r.target,policy:r.policy,field:f.sec,routeXY:f.pos,timeAfterField:+(r.sec-f.sec).toFixed(1),firstKill:r.log.find(s=>s.what.includes(' defeated.'))?.sec??null,kills:r.state.kills,deaths:r.deaths,combat:r.state.combat,food:r.state.food,gold:r.state.gold,weapon:r.state.weapon,upgrades:r.equips,spending:r.bought,stop,diag:r.diag})
 console.log(i,r.mode,r.state.kills,r.deaths.length,r.state.combat,r.diag.blocked,r.diag.attempts,stop,r.bought.length)}
save('followup.json',outcomes)}

