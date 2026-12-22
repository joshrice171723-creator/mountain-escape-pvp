// Store references to saved reports. No replay, model call or game access here.
import fs from 'node:fs'
import {runId,writeRecord} from './control.mjs'

const file='local/issues.json'
const steps=['Discovered','Reproduced','Confirmed','Assigned','Fixed','Independently verified','Closed']
const systems=['Gameplay','Combat','Progression','Dungeons','Economy','Art','UI','Multiplayer','Performance']
const dungeon=job=>job==='dungeons'||job==='solo'
const clean=x=>typeof x==='string'?x.trim().slice(0,1600):''
const normalized=x=>clean(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const caseNumber=x=>/^(0|[1-9]\d{0,4})$/.test(String(x))?String(x):''
const now=()=>new Date().toISOString()

export function listIssues(){
  if(!fs.existsSync(file))return []
  const rows=JSON.parse(fs.readFileSync(file,'utf8'))
  if(!Array.isArray(rows))throw Error('Invalid issue ledger.')
  return rows
}
function get(rows,id){
  const row=rows.find(x=>x.id===id)
  if(!row)throw Error('Unknown issue.')
  return row
}
function event(row,status,note,proof={}){
  row.updatedAt=now()
  row.status=status
  row.history.push({at:row.updatedAt,status,note,...proof})
}
export function updateIssue(id,status,note=''){
  const rows=listIssues(),row=get(rows,id)
  if(!steps.includes(status)||typeof note!=='string'||note.length>1600)throw Error('Invalid issue update.')
  const same=status===row.status
  if(same&&!note.trim())throw Error('Add a note or change the status.')
  if(!same){
    const next=steps[steps.indexOf(row.status)+1]
    const ownerFix=status==='Fixed'&&!['Closed','Independently verified'].includes(row.status)
    if(status==='Independently verified'||(!ownerFix&&next!==status))
      throw Error('Follow the issue stages. Only a successful independent retest verifies a fix.')
  }
  event(row,status,note.trim(),{kind:'owner'})
  writeRecord(file,rows)
  return row
}
export function retestPlan(id){
  const x=get(listIssues(),id)
  if(x.status!=='Fixed')throw Error('Mark this issue Fixed before requesting a retest.')
  if(dungeon(x.job)&&!caseNumber(x.caseId))throw Error('This finding has no specific dungeon attempt to replay.')
  return {jobs:[x.job],suite:x.suite,persona:x.persona,source:x.head,issueId:id,runId:x.runId,
    title:x.title,location:x.location,expected:x.expected,actual:x.actual,reproduce:x.reproduce,
    image:x.image,imageLabel:x.imageLabel,caseId:x.caseId,evidence:x.evidence}
}

// Keep only measured job facts. A generated finding cannot supply a new job,
// screenshot path, executable payload or test parameters.
function measurement(r,job){
  const result=r.results?.find(x=>x.job===job)
  const group=dungeon(job)&&r.groups?.[job]
  if(result&&!['pass','observed','fail'].includes(result.status))return null
  if(!result&&!(group?.completed>(group?.invalid??0)))return null
  const summary=clean(result?.summary)||(group?group.completed+' saved, '+(group.invalid??0)+' invalid':'')
  const measured=result?.evidence&&Object.keys(result.evidence).length>0
  if(!summary&&!measured)return null
  return {jobStatus:result?.status||'observed',summary,completed:group?.completed,invalid:group?.invalid}
}
function finding(r,f){
  const job=clean(f?.job)
  if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(job)||!systems.includes(f.system)||!['Critical','Major','Minor'].includes(f.severity))return
  const facts=measurement(r,job)
  if(!facts)return
  const fields=Object.fromEntries(['title','location','expected','actual','reproduce','evidence'].map(k=>[k,clean(f[k])]))
  if(!Object.values(fields).every(Boolean)||!normalized(fields.title))return
  const image=r.images?.find(i=>f.image&&(i.label===f.image||i.file===f.image))
  if((f.system==='UI'||f.system==='Art'||job==='visual-hud')&&!image?.file)return
  const caseId=dungeon(job)?caseNumber(f.caseId):''
  if(caseId&&facts.completed!=null&&+caseId>=facts.completed&&!r.retestId)return
  return {...fields,system:f.system,severity:f.severity,job,caseId,
    image:image?.file||'',imageLabel:image?.label||'',...facts}
}
function matches(a,b){
  return a.job===b.job&&a.system===b.system&&normalized(a.location)===normalized(b.location)&&
    (normalized(a.title)===normalized(b.title)||
      (normalized(a.expected)===normalized(b.expected)&&normalized(a.reproduce)===normalized(b.reproduce)))
}
function retest(rows,r,ref){
  const row=get(rows,r.retestId)
  if(row.status!=='Fixed'||row.runId===r.id||row.history.some(e=>e.runId===r.id))return
  const result=r.results?.find(x=>x.job===row.job)
  const facts=measurement(r,row.job)
  const reason=clean(r.review?.reason)
  const evidence=result?.evidence
  const caseId=caseNumber(result?.sourceSeq??evidence?.sourceSeq??r.sourceSeq??result?.caseId??evidence?.caseId??r.caseId)
  const image=row.image&&r.images?.find(i=>i.label===row.imageLabel)
  const matched=facts&&result&&r.persona===row.persona&&(!row.image||image?.file)&&
    (!dungeon(row.job)||(caseId&&caseId===row.caseId))&&
    evidence&&Object.keys(evidence).length>0&&evidence.valid!==false&&!evidence.incomplete
  const verified=matched&&['pass','observed'].includes(facts.jobStatus)&&
    r.review?.verdict==='verified'&&reason&&!facts.invalid
  const failed=matched&&r.review?.verdict==='failed'&&reason
  if(failed)row.occurrences++
  event(row,verified?'Independently verified':failed?'Reproduced':'Fixed',
    reason||'The retest did not provide a conclusive independent review.',
    {kind:'retest',...ref,...facts,caseId,image:image?.file||'',job:row.job,verdict:verified?'verified':failed?'failed':'unclear'})
  return row.id
}
export function recordIssues(r){
  if(!runId.test(r.id))throw Error('Invalid report ID.')
  const rows=listIssues(),ids=new Set()
  const ref={runId:r.id,version:r.version,head:r.head,suite:r.suite,persona:r.persona}
  for(const f of [...(r.findings||[]),...(r.review?.findings||[])]){
    const proof=finding(r,f)
    if(!proof)continue
    let row=rows.find(x=>matches(x,proof))
    if(!row){
      row={id:'QA-'+String(rows.length+1).padStart(4,'0'),createdAt:now(),occurrences:0,history:[]}
      rows.push(row)
    }
    if(row.history.some(e=>e.runId===r.id))continue
    const reopen=['Fixed','Independently verified','Closed'].includes(row.status)
    const status=!row.occurrences?'Discovered':reopen||row.status==='Discovered'?'Reproduced':row.status
    Object.assign(row,ref,proof)
    row.occurrences++
    event(row,status,reopen?'The issue returned.':'',{kind:'finding',...ref,...proof})
    ids.add(row.id)
  }
  if(r.retestId){
    const id=retest(rows,r,ref)
    if(id)ids.add(id)
  }
  if(ids.size)writeRecord(file,rows)
  return [...ids]
}
