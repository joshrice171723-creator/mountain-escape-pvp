import fs from 'node:fs'
import {validModel} from './models.mjs'
import DungeonPlan from './dungeon-plan.cjs'
const catalog=JSON.parse(fs.readFileSync(new URL('dungeon-catalog.json',import.meta.url),'utf8'))
export function selection(suite,plan){
  if(suite==='custom')return DungeonPlan.normalize(plan,catalog)
  if(plan!=null)throw Error('Choose Custom dungeon to use party settings.')
  return null
}

// The ledger stores ten-millionths of a dollar. Reserve whole requests before sending.
export const cent = 100_000
export const total = 500 * cent
export const archived = 2_593_060
export const runId = /^qa-\d{13}$/
export const suites=['brief','checkup','playboth','custom','changed','combat','visual','economy','multiplayer','dungeons','solo','full','retest']
export const personas=['new','casual','efficient','wealth','hunter','skiller','completionist','team']
export const validSelection=(suite,persona,retestId)=>suites.includes(suite)&&personas.includes(persona)&&
  (suite==='retest'?/^QA-\d{4,9}$/.test(retestId):!retestId)
export const deskVersion='v92.5'
export function readBrief(text=''){
  if(typeof text!=='string'||text.length>40000||Buffer.byteLength(text)>60000||
     /sk-[A-Za-z0-9_-]{16,}|bearer\s+\S+|[\\/]Users[\\/]|OPENAI_API_KEY|Cookie:|\x00/i.test(text))
    throw Error('Use plain QA instructions without secrets or local paths. Limit 40,000 characters and 60 KB.')
  return text.trim()?text:''
}
const ticket = 'local/session.json'
const marker = id => 'local/'+id+'.stop'
const read = f => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')
export const readSettings = () => JSON.parse(read(fs.existsSync('local/settings.json') ? 'local/settings.json' : 'settings.json'))
export function writeRecord(path, value) {
  const tmp = path+'.'+process.pid+'.tmp'
  fs.writeFileSync(tmp, JSON.stringify(value,null,2), {flush:true})
  fs.renameSync(tmp,path)
}

export function balance() {
  const rows = fs.existsSync('ledger.jsonl') ? read('ledger.jsonl').trim().split('\n').filter(Boolean).map(JSON.parse) : []
  const ledger = [...new Map(rows.map(x=>[x.id,x])).values()]
  let spent=archived, pending=0
  for (const row of ledger) {
    if (!Number.isSafeInteger(row.cost) || row.cost<0 || !['reserved','hold','rejected','accounted'].includes(row.state)) throw Error('Invalid ledger')
    spent+=row.cost
    if (['reserved','hold'].includes(row.state)) pending+=row.cost
  }
  const left=Math.max(0,total-spent)
  return {ledger, held:pending/1e7, remaining:left/1e7, availableCents:Math.floor(left/cent), left}
}
export function canAfford(account, id, limitCents, reserve) {
  const used=account.ledger.filter(x=>x.id.startsWith(id+'-')).reduce((sum,x)=>sum+x.cost,0)
  return runId.test(id) && Number.isInteger(limitCents) && limitCents>0 && limitCents*cent<=total-archived &&
    Number.isSafeInteger(reserve) && reserve>0 && !account.held && reserve<=account.left && used+reserve<=limitCents*cent
}
export function currentSession() {
  if (!fs.existsSync(ticket)) return null
  const {id,limitCents,startedAt,suite,model,effort,source,persona,retestId,dungeonPlan,instructions}=JSON.parse(read(ticket))
  if(!validSelection(suite,persona,retestId)||!validModel(model,effort)||!/^[a-f0-9]{40}$/.test(source))throw Error('Invalid plan')
  if (!runId.test(id) || !Number.isInteger(limitCents) || limitCents<1 || limitCents*cent>total-archived) throw Error('Invalid session')
  return {id,limitCents,startedAt,suite,model,effort,source,persona,retestId,instructions:readBrief(instructions),dungeonPlan:selection(suite,dungeonPlan),stopping:fs.existsSync(marker(id))}
}
export function blockedReason(account) {
  if (account.held) return 'A previous request has an unsettled cost. Check Spending before starting again.'
  if (['enable.json','session.lock','budget.lock','local/decision.json'].some(f=>fs.existsSync(f))) return 'Another operation has the desk locked. Check the last report before retrying.'
  if (!account.availableCents) return 'The QA allowance is used up. It will not renew automatically.'
  return ''
}
export function begin(limitCents,suite,model,effort,source,persona,retestId='',requestedPlan,brief) {
  const instructions=readBrief(brief)
  if(suite==='brief'&&!instructions)throw Error('Instructions required')
  const dungeonPlan=selection(suite,requestedPlan)
  if (!validSelection(suite,persona,retestId)||!validModel(model,effort)||!/^[a-f0-9]{40}$/.test(source)) throw Error('Unknown test plan.')
  const account=balance()
  if (currentSession() || blockedReason(account)) throw Error('QA is busy or unavailable.')
  if (!Number.isInteger(limitCents) || limitCents<1 || limitCents>account.availableCents) throw Error('Invalid spending limit.')
  const id='qa-'+Date.now()
  if (fs.existsSync('local/'+id+'.json') || fs.existsSync(marker(id))) throw Error('Duplicate run ID')
  fs.writeFileSync(ticket,JSON.stringify({id,suite,model,effort,source,persona,retestId,instructions,dungeonPlan,limitCents,startedAt:new Date().toISOString()}),{flag:'wx',flush:true})
  return id
}
export function stop(id) {
  if (!runId.test(id) || currentSession()?.id!==id) return false
  fs.writeFileSync(marker(id),'Stop requested',{flush:true})
  return true
}
export function finish(id) {
  if (currentSession()?.id!==id) return
  fs.unlinkSync(ticket)
  fs.rmSync(marker(id),{force:true})
}
export function requireRun(id,limitCents) {
  const active=currentSession()
  if (!runId.test(id)||active?.id!==id || active.stopping || active.limitCents!==limitCents) throw Error('STOP_REQUESTED')
  return active
}
