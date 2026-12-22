// One owner-authorized Responses call. No retry and no silent model or speed change.
import {archived,balance,canAfford,requireRun} from './control.mjs'
import {measuredCost,requestBudget} from './models.mjs'
import fs from 'node:fs'
import {responseFormat} from './review.mjs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const [id,requested,...files]=process.argv.slice(2)
const key=process.env.OPENAI_API_KEY
delete process.env.OPENAI_API_KEY
const approval=JSON.parse(fs.readFileSync('enable.json','utf8'))
const guard=()=>{
  const ticket=requireRun(approval.active,approval.limitCents)
  assert(approval.dashboard===true&&approval.model===ticket.model&&approval.effort===ticket.effort&&approval.source===ticket.source&&approval.suite===ticket.suite)
}
guard()
assert(/^sk-\S+$/.test(key)&&/^qa-\d{13}-[a-z0-9-]+$/.test(id)&&id.startsWith(approval.active+'-'))
assert(Number.isSafeInteger(+requested)&&+requested>=256&&+requested<=8000&&files.length<=8)
const content=[]
let bound=2800
for(const f of [id+'.txt',...files]){
  assert(f.startsWith(approval.active+'-')&&(f===id+'.txt'||/^qa-\d{13}-[a-z0-9-]+\.jpg$/.test(f)))
  const b=fs.readFileSync(f)
  if(f.endsWith('.jpg')){
    assert(b.length<=650000&&b[0]===255&&b[1]===216)
    // At most one 1366 x 768 frame per attachment. Allow room for framing.
    bound+=6000
    content.push({type:'input_image',detail:'high',image_url:'data:image/jpeg;base64,'+b.toString('base64')})
  }else{
    const text=b.toString('utf8')
    if(/sk-[A-Za-z0-9_-]{16,}|bearer\s+\S+|[\\/]Users[\\/]|OPENAI_API_KEY|Cookie:/i.test(text)||text.includes(key))throw Error('Private input')
    bound+=b.length+200
    content.push({type:'input_text',text})
  }
}
assert(bound<150000)
const {model,effort}=approval

const lock=fs.openSync('budget.lock','wx')
try{
  const account=balance()
  const append=x=>fs.appendFileSync('ledger.jsonl',JSON.stringify({when:new Date().toISOString(),id,...x})+'\n',{flush:true})
  assert(!account.ledger.some(x=>x.id===id))
  // Units are 1/10,000,000 USD. Use the highest short-input write rate and
  // headroom on output. The reservation replaces, never adds to, final usage.
  const used=account.ledger.filter(x=>x.id.startsWith(approval.active+'-')).reduce((n,x)=>n+x.cost,0)
  const available=Math.min(account.left,approval.limitCents*100000-used)
  const {max,reserve}=requestBudget(model,available,bound,+requested)
  const request={model,reasoning:{effort},service_tier:'default',store:false,text:{format:responseFormat(id)},max_output_tokens:max,input:[{role:'user',content}]}
  guard()
  if(max<(/-turn\d$/.test(id)?512:1200)||!canAfford(account,approval.active,approval.limitCents,reserve)){
    console.log('BUDGET_LIMIT')
    process.exitCode=4
  }else{
    append({state:'reserved',cost:reserve,model,effort,tier:'default',bound,max:+max,files})
    try{guard()}catch(e){append({state:'rejected',cost:0,model,effort,reason:'Stopped before sending'});throw e}
    const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json',
      Authorization:'Bearer '+key},body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout(300000)})
    const j=await response.json()
    if(!response.ok){
      if([400,401,403,404,429].includes(response.status)&&!j.usage)
        append({state:'rejected',cost:0,status:response.status,code:j.error?.code,model,effort})
      process.exitCode=3
    }else{
      const u=j.usage,d=u?.input_tokens_details,read=d?.cached_tokens??0,write=d?.cache_write_tokens??0
      const w=d?.cache_write_tokens_details,short=w?.ttl_30m_tokens??0,long=w?.ttl_12h_tokens??0
      const usageOK=[u?.input_tokens,u?.output_tokens,read,write,short,long].every(n=>Number.isSafeInteger(n)&&n>=0)&&
        read+write<=u.input_tokens&&short+long===write&&u.input_tokens<=bound&&u.output_tokens<=+max
      const cost=usageOK?measuredCost(model,u.input_tokens,u.output_tokens,read,short,long):reserve
      const ok=usageOK&&(j.model===model||(j.model?.startsWith(model+'-')&&/^\d{4}-\d{2}-\d{2}$/.test(j.model.slice(model.length+1))))&&j.service_tier==='default'&&
        (!j.reasoning?.effort||j.reasoning.effort===effort)&&cost<=reserve
      append({state:ok?'accounted':'hold',cost:ok?cost:Math.max(reserve,cost),model:j.model,requestedModel:model,tier:j.service_tier,
        effort:j.reasoning?.effort||effort,status:j.status,usage:u,usd:ok?cost/1e7:null,
        total:(archived+account.ledger.reduce((n,row)=>n+row.cost,0)+(ok?cost:Math.max(reserve,cost)))/1e7})
      assert(ok)
      const answer=j.output.filter(x=>x.type==='message').flatMap(x=>x.content.filter(c=>c.type==='output_text').map(c=>c.text)).join('\n')
      if(!answer.trim()||answer.includes(key))throw Error('No usable reply')
      fs.writeFileSync(id+'.md',answer,{flag:'wx'})
    }
  }
}finally{fs.closeSync(lock);fs.unlinkSync('budget.lock')}
