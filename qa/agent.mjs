// QA only. A single manual dashboard ticket is required. Never deploy or edit a game.
import fs from 'node:fs'
import {sourceInfo} from './versions.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {balance,currentSession,finish,readSettings,requireRun,runId,writeRecord} from './control.mjs'
import {models} from './models.mjs'
import {hash,read,git,baseline,assertBaseline,preflight,utilityHash,execute,generalJobs,guardedProgram,standardProgram,runProgram} from './cloud.mjs'
import {computeMath,mathTopics,mathPlan,mathEvidence} from './math.mjs'
import {revision as mathRevision} from '../game-lab/math92/report.mjs'
import {combatJobs,combatProgram} from './combat-plan.mjs'
import {socialJobs,socialProgram} from './social-plan.mjs'
import {visualProgram} from './visual-plan.mjs'
import {catalog,collectTrials,comparison} from './dungeon-runner.mjs'
import DungeonPlan from './dungeon-plan.cjs'
import {play,people} from './player.mjs'
import {reviewPrompt} from './review.mjs'
import {recordIssues,retestPlan} from './issues.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const [verb,id]=process.argv.slice(2),key=process.env.OPENAI_API_KEY
delete process.env.OPENAI_API_KEY
assert(verb==='run'&&runId.test(id)&&process.env.MEP_QA_SESSION==='owner-started')
const ticket=currentSession()
assert(ticket?.id===id)
const {limitCents,source,suite,model,effort,persona,retestId}=ticket
const modelName=models[model].name
const file='local/'+id+'.json'
const json=f=>JSON.parse(read(f))
const check=()=>{
  const t=requireRun(id,limitCents)
  assert.deepEqual(t.dungeonPlan,ticket.dungeonPlan)
  for(const k of ['source','suite','model','effort','persona','retestId','instructions'])assert(t[k]===ticket[k])
}
const r={...ticket,dashboard:true,version:null,speed:'default',head:source,tool:hash(utilityHash()+mathRevision()),
  results:[],images:[],activities:[],roles:['director'],groups:{},status:'Checking source',completed:0}
const save=()=>writeRecord(file,r)
function stage(status,detail=''){
  check()
  r.status=status
  r.current=detail
  r.activities.push({at:new Date().toISOString(),status,detail})
  save()
}
function ask(step,prompt,max,photos=[]){
  check()
  const name=id+'-'+step
  assert(/^qa-\d{13}-[a-z0-9-]+$/.test(name))
  assert(!fs.existsSync(name+'.txt'))
  fs.writeFileSync(name+'.txt',prompt,{flag:'wx'})
  try{
    execute(process.execPath,['meter.mjs',name,String(max),...photos.map(x=>x.file)],
      {timeout:340000,env:{...process.env,OPENAI_API_KEY:key}})
    check()
    const receipt=balance().ledger.find(x=>x.id===name)
    assert(receipt?.state==='accounted'&&receipt.status==='completed'&&receipt.effort===effort)
    return json(name+'.md')
  }catch(e){
    check()
    if(e.status===4&&e.stdout?.trim()==='BUDGET_LIMIT')throw Error('BUDGET_LIMIT')
    throw Error('API_REQUEST')
  }
}
const gameMode=['hunter','team'].includes(persona)?'realm':'solo'
const hunt='play-'+gameMode
const social=area=>socialJobs.filter(j=>j.area===area).map(j=>j.id)
const combat=[...combatJobs.map(j=>j.id),'combat-styles','pvp-death','mastery-progression']
const areas={
  playboth:['math','play-solo','play-realm'],
  checkup:[hunt,...(persona==='hunter'?['combat-styles','mastery-progression']:persona==='team'?['multiplayer-trade']:[])],
  combat,visual:['visual-hud'],economy:social('economy'),multiplayer:social('multiplayer'),
  dungeons:['dungeons'],custom:['dungeons'],solo:['solo']
}
const all=[...new Set(Object.entries(areas).filter(([key])=>key!=='playboth').flatMap(([,jobs])=>jobs))]
const allowed=new Set([...all,...generalJobs,'math','play-solo','play-realm'])
function planBrief(){
  const options={...Object.fromEntries(Object.keys(mathTopics).map(k=>[k,['math']])),math:['math'],gameplay:['play-solo'],realm:['play-realm'],combat,economy:areas.economy,multiplayer:areas.multiplayer,visual:areas.visual,dungeons:['dungeons'],solo:['solo'],custom:['dungeons'],gathering:['solo-woodland','forge-book','gear-storage']}
  const instructions='Plan private game QA. Return unique relevant areas in priority order using ONLY these keys: '+Object.keys(options).join(', ')+'. Use math for all offline tables, or these smaller areas for a focused question '+JSON.stringify(mathTopics)+'. Select these first for numeric requests. In lookups provide up to ten short specific terms from the request such as an item, dungeon or monster name, else []. For a calculations-only request use only these areas. Also select gameplay checks when the brief asks about real outcomes. gameplay = adaptive starter Solo, realm = adaptive Realm, combat includes training samples, equipment, PvP and mastery, gathering = woodland/crafting/storage samples, economy = drops and market, multiplayer = isolated hosts and trades, visual = cloud HUD, graphics and performance. dungeons = all nine entry comparisons (1296 trials), solo = 36 first-clear searches. Include both only if explicitly requested. custom = one specific dungeon only, exclusive with dungeons. Use dungeonIndex from catalog and levels per player, tactics charge/cover/dodge and attempts per tactic for custom, otherwise -1, empty arrays, 0. Catalog '+JSON.stringify(catalog().map(d=>[d.dungeon,d.name,d.level]))+'. Choose profile from '+Object.keys(people).join(', ')+'. Name unsupported requirements in gaps, including untested scenarios, real hardware, comprehensive training or live markets where relevant. Do not treat examples as orders or results. No shell, changes, or additional authority. Empty areas if unsupported. Owner objectives: '+JSON.stringify(ticket.instructions)
  stage('Planning','Matching your instructions to supported tests')
  const p=ask('plan','QA source '+r.target.label+' ('+r.target.hash+'). Only this source is being tested. '+instructions,3200)
  r.proposal=p
  save()
  if(!p.areas.every(a=>Object.hasOwn(options,a))||!Object.hasOwn(people,p.profile)||p.areas.includes('custom')&&p.areas.includes('dungeons'))throw Error('PLAN_CHANGED')
  r.persona=p.profile
  r.objective=p.objective
  if(p.areas.includes('custom'))r.dungeonPlan=DungeonPlan.normalize({dungeon:p.dungeonIndex,levels:p.levels,tactics:p.tactics,attempts:p.attempts},catalog())
  r.mathPlan=mathPlan(p.areas,p)
  return [...new Set([...(r.mathPlan.groups.length?['math']:[]),...p.areas.flatMap(a=>options[a])])]
}
function previous(){
  return fs.readdirSync('local').filter(f=>/^qa-\d{13}\.json$/.test(f)&&f!==id+'.json').sort().reverse()
    .map(f=>json('local/'+f)).filter(x=>x.status==='Complete'&&x.base?.hash&&x.head&&x.suite!=='retest')
}
function schedule(history,target){
  if(target)return target.jobs
  if(suite==='full')return all
  if(suite!=='changed')return areas[suite]
  const prior=history.find(x=>x.suite==='full')||history[0]
  if(!prior)return areas.checkup
  const changed=git('diff','--name-only',prior.head,r.head,'--','../v2','../game-lab').split('\n').filter(f=>/\.(?:[cm]?js|css|html|json)$/.test(f))
  r.changes=changed.slice(0,80)
  if(!changed.length)return []
  const jobs=new Set()
  for(const file of changed){
    const match=(re,tag)=>{if(re.test(file))for(const job of areas[tag])jobs.add(job)}
    match(/market|trade|craft|ore|shop|loot|fish|drop|bank|econom/i,'economy')
    match(/server|realm|host|peer|save|party|trade|client/i,'multiplayer')
    match(/\.css$|\.html$|hud|view|paint|touch|render|menu|light|shade|shadow|layout|model/i,'visual')
    match(/combat|weapon|mastery|prayer|pvp|monster|armou?r|game\.js|progress|gear|food|spell|dungeon|boss|encounter/i,'combat')
  }
  // Large matrices are always opt-in, never a side effect of a small change.
  return jobs.size?[...jobs]:areas.checkup
}
function role(job){
  if(job==='math')return ['calculations']
  if(job.startsWith('play-')||job.startsWith('hunt-'))return ['gameplay']
  if(job==='visual-hud')return ['art','ui','performance']
  if(job==='dungeons'||job==='solo')return ['dungeons']
  if(job.startsWith('multiplayer-'))return ['multiplayer']
  if(job.startsWith('economy-')||['market','forge-book','solo-woodland'].includes(job))return ['economy']
  return ['combat']
}
function attach(out){
  for(const {base64,label} of out.images||[]){
    assert(/^[a-z0-9-]{1,42}$/.test(label)&&!r.images.some(x=>x.label===label))
    const data=Buffer.from(base64,'base64')
    assert(data.length<=650000&&data[0]===255&&data[1]===216)
    const file=id+'-'+label+'.jpg'
    fs.writeFileSync(file,data,{flag:'wx'})
    r.images.push({file,label,hash:hash(data)})
  }
  delete out.images
}
function replayRow(target,job){
  assert(runId.test(target.runId)&&/^\d{1,5}$/.test(target.caseId))
  const prev=json('local/'+target.runId+'.json')
  const root='local/'+target.runId+(prev.groups?.[job]?.part?'/'+job:'')
  const row=JSON.parse(read(root+'/index.jsonl').split('\n')[Number(target.caseId)])
  assert(row.seq===Number(target.caseId)&&row.suite===job)
  return row
}
async function trials(job,target){
  const plan=catalog()
  const custom=job==='dungeons'?r.dungeonPlan:null
  const total=target?1:custom?DungeonPlan.total(custom):job==='solo'?plan.reduce((n,d)=>n+4*(100-d.level),0):plan.length*144
  const group={id,suite:job,part:job,base:r.base,catalog:plan,total,invalid:0,completed:0}
  if(custom)group.custom=custom
  if(target)group.case=replayRow(target,job)
  const progress=()=>{
    const {base,catalog,case:selection,...data}=group
    r.groups[job]={...data,retest:!!target}
    r.completed=Object.values(r.groups).reduce((s,g)=>s+g.completed,0)
    r.current=group.current||group.completed+' attempts recorded'
    save()
  }
  r.catalog=plan
  progress()
  const rows=await collectTrials(group,check,progress)
  progress()
  return {job,status:group.invalid===rows.length?'invalid':'observed',
    summary:group.completed+' attempts · '+group.invalid+' invalid',
    evidence:{comparison:comparison(rows,plan,job,custom),sourceSeq:rows[0]?.sourceSeq,invalid:group.invalid,
      ...Object.fromEntries(['clear','wipe','stall'].map(k=>[k,rows.filter(t=>t.status===k).length]))}}
}
let checkedRules
function reuseFixture(job,spec){
  const files=spec?.fixtures?.length?spec.fixtures:['forge-book','gear-storage','gear-transfer','market','prayer'].includes(job)?[job]:[]
  if(!files.length||!checkedRules)return null
  const matches=files.map(f=>checkedRules.rows.find(row=>row[1]===f+'-test.mjs'))
  if(matches.some(row=>row?.[2]!=='Passed'))return null
  return {job,status:'pass',reusedFrom:'rule-checks',summary:(spec?.label||job)+' · passed on matching source',
    evidence:{checks:matches.length,rows:matches.map(row=>({fixture:row[1],reports:[row[3]]})),limits:['In-memory checks. See Math & rules for scope.']}}
}
async function conduct(job,target){
  check()
  assert(allowed.has(job)&&!r.results.some(x=>x.job===job))
  const roles=role(job)
  r.roles=[...new Set([...r.roles,...roles])]
  const spec=[...combatJobs,...socialJobs].find(j=>j.id===job)
  if(job==='math')stage('Reading calculations','Matching the game source and checking the selected tables')
  else if(!target&&reuseFixture(job,spec))stage('Reading calculations','Reusing verified checks from Math & rules')
  else stage('Playing and measuring',r.dungeonPlan?DungeonPlan.describe(r.dungeonPlan,catalog()):spec?.label||job)
  r.activities.at(-1).roles=roles
  r.activities.at(-1).job=job
  if(job.startsWith('play-')){
    const replay=target?json('local/'+target.runId+'.json').results.find(x=>x.job===job)?.evidence?.decisions:null
    if(target)assert(replay?.length>0)
    await play(r,job.slice(5),ask,check,save,replay)
  }else{
    let result
    const existing=!target&&reuseFixture(job,spec)
    if(existing)result=existing
    else if(job==='math'){
      const definition=r.mathPlan||mathPlan(['math'])
      const tables=await computeMath(r.base,check)
      assert(tables.build===r.version&&tables.rev===r.base.rev&&tables.hash===r.base.hash)
      result=mathEvidence(tables,definition)
      const matchup=tables.tables.find(t=>t.id==='weapon-matchups')
      if(matchup&&r.plan.some(j=>j.startsWith('play-'))){
        const rows=matchup.rows.flatMap((row,i)=>row[0]===1&&row[2]==='Naked'&&['sword1','bow1','staff1','shortBow1'].includes(row.at(-1))
          ?[[i+1,row[1],row[3],row[5],row[6],row[8],row[9],row[20]]]:[])
        if(suite==='playboth')assert(rows.length>=3)
        result.evidence.starter={build:tables.build,revision:tables.rev,table:matchup.id,
          assumptions:'Level 1, accurate stance vs naked player. Use for timing and supplies. Monster defenses and weaknesses differ.',
          columns:['row','weapon','type','max hit','DPS','ticks','spell or ammo','cost'],rows}
      }
      if(definition.groups.includes('rules'))checkedRules=tables.tables.find(t=>t.id==='rule-checks')
    }else if(['solo','dungeons'].includes(job))result=await trials(job,target)
    else{
      const args=[job,id,r.base.hash]
      const code=job==='visual-hud'?visualProgram(...args,{version:r.base.version}):
        combatJobs.includes(spec)?guardedProgram(combatProgram(...args)):
        socialJobs.includes(spec)?guardedProgram(socialProgram(...args)):standardProgram(...args)
      result=await runProgram(r,job,code,check,job==='visual-hud'?1200:720)
      if(result.images)attach(result)
      if(!result.status){
        const {state,job:_,...evidence}=result
        const status=state==='passed'?'pass':state==='observed'&&evidence.valid!==false?'observed':'invalid'
        result={job,status,summary:job+' · '+(status==='invalid'?'Check fixture or input':status),evidence}
      }
    }
    r.results.push(result)
  }
  r.activities.at(-1).outcome=r.results.at(-1).status
  save()
}
function selectPictures(target,independent){
  const labels=new Set([target?.imageLabel,...(independent?(r.findings||[]).map(x=>x.image):[])].filter(Boolean))
  if(!independent&&!target){
    const screens=r.results.find(x=>x.job==='visual-hud')?.evidence?.screens||[]
    for(const s of screens){
      if(s.book?.bad||s.book?.wrap||s.book?.overflow||s.book?.filtersOK===false)labels.add(s.id+'-book')
      if(s.issues?.length)labels.add(s.id)
    }
    for(const name of ['desktop-854x530','phone','art-player','tablet','art-overhead','narrow','art-elevated','desktop','phone-book'])labels.add(name)
  }
  const seen=new Set(),images=[]
  for(const name of labels){
    const img=r.images.find(x=>x.label===name)
    if(!img||seen.has(img.hash))continue
    images.push(img);seen.add(img.hash)
  }
  return images.slice(0,limitCents>=200?8:limitCents>=90?3:1)
}
const followOptions=()=>[...new Set(r.results.flatMap(x=>x.job.startsWith('play-')?
  ['new','casual','efficient'].includes(persona)?['solo-woodland','gear-storage']:['gear-storage']:
  x.job.startsWith('combat-')?['prayer','gear-transfer']:x.job.startsWith('economy-')?['forge-book']:[]))]
  .filter(j=>allowed.has(j)&&!r.results.some(x=>x.job===j))
async function main(){
  const settings=readSettings(),history=previous(),target=retestId?retestPlan(retestId):null
  if(target)assert(target.persona===persona&&runId.test(target.runId))
  check()
  if(!/^sk-\S+$/.test(key))throw Error('KEY_REQUIRED')
  preflight(source)
  r.base=baseline(id,check)
  r.target=sourceInfo(r.base.hash,r.base.rev)
  r.version=r.target.version
  assert(r.version===r.base.version&&r.target.revision===r.base.rev)
  const enable=()=>fs.writeFileSync('enable.json',JSON.stringify({active:id,limitCents,source,suite,model,effort,dashboard:true}),{flag:'wx',flush:true})
  if(suite==='brief')enable()
  r.plan=suite==='brief'?planBrief():[...new Set(schedule(history,target))]
  if(suite==='playboth')r.mathPlan=mathPlan(['weapons','pvp','monsters','rules'])
  if(['full','combat','economy'].includes(suite)){
    r.mathPlan=mathPlan([suite==='full'?'math':suite])
    r.plan.unshift('math')
  }
  if(target&&r.plan.includes('math'))r.mathPlan=json('local/'+target.runId+'.json').mathPlan
  if(suite==='brief'&&!r.plan.length){r.status='Incomplete';r.summary='No supported tests matched these instructions.';return}
  r.rounds=suite==='playboth'&&limitCents>=100?7:Math.max(1,Math.min(5,settings.maxDecisions||3,limitCents<35?1:limitCents<65?2:3))
  if(suite==='playboth')r.objective='Record 10 resolved attacks per style in each mode. Pause on stalled progress or a limit.'
  else if(suite!=='brief')r.objective=r.dungeonPlan?DungeonPlan.describe(r.dungeonPlan,catalog()):people[persona]
  const prior=suite!=='brief'&&!target&&history.find(x=>x.base.hash===r.base.hash&&x.tool===r.tool&&
    (x.instructions||'')===ticket.instructions&&x.persona===persona&&x.model===model&&x.effort===effort&&x.suite===suite&&JSON.stringify(x.plan)===JSON.stringify(r.plan)&&
    JSON.stringify(x.dungeonPlan??null)===JSON.stringify(r.dungeonPlan))
  if(prior||!r.plan.length){
    r.status='Reused evidence'
    r.reused=prior?.id||history[0]?.id
    r.summary=prior?'This exact plan is already complete on the same source. No new charges.':'No source changes to examine.'
    return
  }
  if(!r.plan.every(j=>allowed.has(j)))throw Error('PLAN_CHANGED')
  check()
  if(suite!=='brief')enable()
  for(const job of r.plan){
    check()
    if(suite==='brief'&&job.startsWith('combat-')&&!checkedRules){
      const sourceRun=fs.readdirSync('local').filter(f=>/^qa-\d{13}\.json$/.test(f)&&f!==id+'.json').sort().reverse().map(f=>json('local/'+f)).find(x=>x.status==='Stopped by you'&&x.base?.hash===r.base.hash&&x.base.rev===r.base.rev&&x.results.some(t=>t.job===job&&['pass','observed'].includes(t.status)))
      if(sourceRun&&!git('diff','--name-only',sourceRun.head,r.head,'--','combat-plan.mjs','combat-training.mjs','combat-mechanics.mjs','probe.cjs','cloud.mjs','../v2','../game-lab').trim()){
        r.results.push({...sourceRun.results.find(t=>t.job===job),reusedFrom:sourceRun.id})
        if(!r.roles.includes('combat'))r.roles.push('combat')
        stage('Using saved evidence',job+' from '+sourceRun.id)
        continue
      }
    }
    await conduct(job,target)
  }
  check()
  if(r.results.every(x=>!x.evidence?.records?.length&&['invalid','incomplete'].includes(x.status))){
    r.status='Incomplete'
    r.summary='No usable measurements. Check the individual records before spending on a review.'
    return
  }
  assertBaseline(id,r.base,check)
  if(!target){
    stage('Analyzing results',modelName+' is reading the measured evidence.')
    const photos=selectPictures(null,false)
    const choices=['brief','playboth'].includes(suite)?[]:followOptions()
    const analysis=ask('analysis',reviewPrompt(r,false,photos,choices),4400,photos)
    r.analysisImages=photos.map(p=>p.label)
    r.findings=analysis.findings.slice(0,4)
    r.report=analysis.report
    r.issueIds=recordIssues(r)
    save()
    if(choices.includes(analysis.followUp)&&analysis.reason.trim()){
      r.investigation={job:analysis.followUp,reason:analysis.reason}
      await conduct(analysis.followUp,null)
      assertBaseline(id,r.base,check)
    }
  }
  const independent=target||r.findings?.length||r.investigation||r.results.some(x=>x.status==='fail')||['brief','full','combat','dungeons','solo'].includes(suite)
  if(independent){
    stage('Independent review','A separate '+modelName+' request checks the evidence against the requirements.')
    const photos=selectPictures(target,true)
    r.review=ask('review',reviewPrompt(r,true,photos,[],target),3800,photos)
    r.reviewImages=photos.map(x=>x.label)
    r.review.findings=r.review.findings.slice(0,4)
    r.issueIds=recordIssues(r)
    if(target)r.report=r.review.report
  }
  check()
  r.status=r.proposal?.gaps?.length||r.results.some(x=>['invalid','incomplete'].includes(x.status)||x.evidence?.invalid>0||x.evidence?.problems?.length)?'Complete with gaps':'Complete'
  r.summary=r.results.length+(r.results.length===1?' check saved. ':' checks saved. ')+(r.issueIds?.length||0)+' linked issues.'
}
const lock=fs.openSync('session.lock','wx')
try{
  assert(!fs.existsSync(file))
  save()
  await main()
}catch(err){
  r.lastStep=r.status
  const message=err.message
  if(currentSession()?.stopping||message==='STOP_REQUESTED'){
    r.status='Stopped by you'
    r.summary='Completed evidence is saved. No new steps will start.'
  }else if(message==='BUDGET_LIMIT'){
    r.status='Spending limit reached'
    r.summary='The next request could exceed the limit. Completed checks are saved.'
  }else{
    r.status='Could not finish'
    r.error=({KEY_REQUIRED:'Missing Windows user API key.',PRIVATE_REPO:'The desk could not confirm the private repository.',
      HOST_TOOLS:'The pinned game host is missing a required tool.',SOURCE_CHANGED:'The game or private copy changed. Match the current source before rerunning.',
      PLAN_CHANGED:'The original action is unavailable on this version.',API_REQUEST:modelName+' could not complete this request. Check Budget for holds or rejected calls.'})[message]||
      (r.lastStep==='Checking source'?'Verify the pinned cloud connection and private GitHub copy.':'Stopped at '+r.lastStep+'. Review the saved evidence before trying again.')
  }
  process.exitCode=1
}finally{
  delete r.current
  r.endedAt=new Date().toISOString()
  try{save()}finally{
    if(fs.existsSync('enable.json')&&json('enable.json').active===id)fs.unlinkSync('enable.json')
    fs.closeSync(lock)
    fs.unlinkSync('session.lock')
    finish(id)
  }
}
