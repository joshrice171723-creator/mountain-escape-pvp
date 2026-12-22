// Only pure calculations and fixed in-memory fixtures use this path.
// No model client, approval file, account data or game deployment.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {gunzipSync} from 'node:zlib'
import {randomUUID} from 'node:crypto'
import {revision} from '../game-lab/math92/report.mjs'
import probe from './probe.cjs'
import {sourceInfo} from './versions.mjs'

export const mathFile='local/calculations-'+probe.fingerprint('../v2')+'.json.gz'
const file=mathFile
const unpack=bytes=>JSON.parse(gunzipSync(bytes,{maxOutputLength:100*1024*1024}))
export function savedMath(){
 if(!fs.existsSync(file))return null
 const r=unpack(fs.readFileSync(file))
 const target=sourceInfo(r.hash,r.rev)
 return {...r,current:target.version===r.build&&target.revision===r.rev&&r.hash===probe.fingerprint('../v2')&&r.code===revision()}
}
export async function computeMath(base=null,check=()=>{}){
 check()
 const hash=probe.fingerprint('../v2'),code=revision()
 if(base&&hash!==base.hash)throw Error('SOURCE_CHANGED')
 const cached=savedMath()
 if(cached?.current&&(!base||base.rev===cached.rev))return cached
 // Send only the reviewed fingerprint function and two fixed digests.
 const program="const fs=require('node:fs'),crypto=require('node:crypto');import('../game-lab/math92/report.mjs').then(m=>m.report("+
   probe.fingerprint.toString()+",'"+hash+"','"+code+"','"+probe.qaStage+"'))"
 const payload=Buffer.from(program).toString('base64')
 const command='set -eu; cd /workspace/mep/v2; test "$(hostname)" = e65e68413c84; timeout -k 5 300 node -e "eval(Buffer.from(\''+payload+'\',\'base64\').toString())"'
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/(openai|api_key|secret|token)/i.test(k)))
 const {stdout}=await promisify(execFile)('pwsh.exe',['-NoProfile','-File',path.join(os.homedir(),'.codex/tools/MepCloud.ps1'),'-Command',command],
    {env,windowsHide:true,timeout:340000,maxBuffer:100*1024*1024})
 check()
 const encoded=stdout.trim().split('\n').at(-1)
 if(!encoded.startsWith('MATH '))throw Error('No calculation report')
 const bytes=Buffer.from(encoded.slice(5),'base64'),r=unpack(bytes)
 const target=sourceInfo(hash,r.rev)
 if(!target.version||target.version!==r.build||target.revision!==r.rev)throw Error('SOURCE_CHANGED')
 if(!r.tables?.length||r.code!==code||r.hash!==hash||revision()!==code||probe.fingerprint('../v2')!==hash||base&&base.rev!==r.rev)throw Error('SOURCE_CHANGED')
 const temp=file+'.'+randomUUID()+'.pending'
 fs.writeFileSync(temp,bytes,{flag:'wx',flush:true})
 fs.renameSync(temp,file)
 return {...r,current:true}
}
export function mathIndex(r){
 if(!r)return null
 const {tables,...stamp}=r
 return {...stamp,tables:tables.map(({rows,...t})=>({...t,count:rows.length,range:rangeFor({...t,rows})}))}
}
// A compact index into the saved evidence, with original row numbers.
// No combat or game logic runs here. Do not combine incomparable units.
const measures={
 'weapon-matchups':'DPS','weapon-checks':'Differences','pvp-matchups':'Mean damage per second',
 'pvp-finishers':'KO % early meal','pvp-pressure':'KO % meal between','pvp-special-energy':'Weapon recovery ticks',
 'skill-mining':'XP per hour one rock','skill-wood':'XP per hour one tree','skill-fishing':'XP per repeat hour',
 'skill-cooking':'Burn %','skill-agility':'Full lap XP','skill-recipes':'XP per success','skill-economy':'Change per lot',
 'hunt-drops':'Chance %','hunt-returns':'Gross gold','hunt-rates':'After supply per hour',
 'hunt-mines':'Level','hunt-dungeons':'Entry level','hunt-bosses':'Level','hunt-matched':'Ratio'
}
function rangeFor(t){
 const metric=measures[t.id],k=t.columns.indexOf(metric)
 if(k<0)return
 let min=Infinity,max=-Infinity,lowRow,highRow,n=0
 t.rows.forEach((row,i)=>{
   const value=row[k]
   if(!Number.isFinite(value))return
   n++
   if(value<min){min=value;lowRow=i+1}
   if(value>max){max=value;highRow=i+1}
 })
 if(n)return {metric,n,min,lowRow,max,highRow}
}
export const mathTopics={weapons:'weapons vs armor, hit chance and attack timing',pvp:'builds, food, finishers, mastery and XP loss',
 skills:'training milestones, spells, gathering, recipes and merchant value',monsters:'monsters, mine and dungeon populations, drops and returns',
 rules:'equipment, trades, banks, market, prayer, combat, collision, maps and presentation rule checks'}
export function mathPlan(areas,proposal){
 // Add the relevant calculations even if the planner only requested play.
 const defaults={combat:['weapons','pvp','skills','rules'],gathering:['skills','rules'],economy:['monsters','skills','rules'],
    multiplayer:['rules'],dungeons:['monsters','rules'],solo:['monsters','rules'],custom:['monsters']}
 const groups=[...new Set(areas.flatMap(a=>a==='math'?Object.keys(mathTopics):Object.hasOwn(mathTopics,a)?[a]:Object.hasOwn(defaults,a)?defaults[a]:[]))]
 return {groups,queries:(proposal?.lookups||[]).filter(q=>typeof q==='string'&&q.trim()).slice(0,10).map(q=>q.trim().toLowerCase().slice(0,80))}
}
export function mathEvidence(r,plan){
 if(!r.current)throw Error('SOURCE_CHANGED')
 const tables=r.tables.filter(t=>plan.groups.includes(t.group))
 if(!tables.length)throw Error('PLAN_CHANGED')
 const count=tables.reduce((n,t)=>n+t.rows.length,0)
 const problems=tables.flatMap(t=>t.problems.map(p=>[t.id,p]))
 // Preserve matching inputs together with output units. Never pass an unbounded report to the model.
 const samples=[]
 for(const q of plan.queries){
   const terms=q.split(/\s+/)
   for(const t of tables){
     const i=t.rows.findIndex(row=>{const text=row.join(' ').toLowerCase();return terms.every(term=>
        /^\d+$/.test(term)?row.some(x=>String(x)===term):text.includes(term))})
     if(i===-1)continue
     samples.push({q,table:t.id,row:i+1,values:Object.fromEntries(t.columns.map((c,j)=>[c,t.rows[i][j]]))})
     if(samples.length>=18||samples.filter(s=>s.q===q).length===3)break
   }
   if(samples.length>=18)break
 }
 const records=tables.map(t=>({id:t.id,rows:t.rows.length,status:t.status,scope:t.description.slice(0,180),limit:t.notes[0]?.slice(0,140),range:rangeFor(t)}))
 const examples=tables.filter(t=>!samples.some(s=>s.table===t.id)).map(t=>{
   const row=records.find(s=>s.id===t.id).range?.highRow||1
   return {table:t.id,row,values:Object.fromEntries(t.columns.map((c,j)=>[c,t.rows[row-1][j]]))}
 })
 const controls=tables.find(t=>t.id==='rule-checks')?.rows.filter(row=>!row[1].endsWith('.mjs'))||[]
 const excerpts=[]
 for(const s of [...samples,...examples]){
   if(JSON.stringify([...excerpts,s]).length>8500)continue
   excerpts.push(s)
 }
 const missing=plan.queries.filter(q=>!excerpts.some(e=>e.q===q))
 return {job:'math',status:missing.length?'incomplete':'observed',
  summary:tables.length+' calculation tables · '+count+' rows · '+problems.length+' flagged · '+missing.length+' lookups without examples',
  evidence:{hash:r.hash,code:r.code,generatedAt:r.generatedAt,records,problems:problems.slice(0,12),controls,excerpts,missing,
    references:{edition:'Old School RuneScape',basis:'Comparison links from the existing combat plan. Mountain Escape source determines all calculated values. No external calculator is executed.',
      wiki:['https://oldschool.runescape.wiki/w/Maximum_melee_hit','https://oldschool.runescape.wiki/w/Experience','https://oldschool.runescape.wiki/w/Attack_speed'],
      tools:['https://oldschool.tools/experience-table','https://oldschool.tools/calculators/melee-max-hit'],
      local:'600 ms ticks. The standard XP curve uses rounded one-tenth thresholds. Agility and PvP have separate rules.'},
    limits:'Excerpts show selected rows, often maxima. Ranges span all numeric entries across different conditions, never controlled comparisons. Row counts are calculations, never play attempts. Lookups match words anywhere in a row. Check the actual attributes. Missing examples prove nothing.'}}
}
