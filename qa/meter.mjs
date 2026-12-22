import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const [id,m,...files]=process.argv.slice(2), key=process.env.OPENAI_API_KEY, model="gpt-6.3-astra", cap=50000000-2593060;
if(!/^sk-\S+$/.test(key)||!/^[a-z0-9-]+$/.test(id)||!(+m>=256&&+m<=4500&&Number.isInteger(+m)))throw Error('Invalid setup');
let content=[],bound=4500;
for(const f of [id+'.txt',...files]){
 if(!/^[a-zA-Z0-9._-]+$/.test(f))throw Error('bad path');
 const b=fs.readFileSync(f);
 if(f.endsWith('.jpg')){
  if(b.length>650000||b[0]!==255||b[1]!==216)throw Error('check image');
  bound+=12000;content.push({type:'input_image',detail:'low',image_url:'data:image/jpeg;base64,'+b.toString('base64')});
 }else{
  const text=b.toString('utf8');
  if(/sk-[A-Za-z0-9_-]{16,}|bearer\s+\S+|\/Users\/|OPENAI_API_KEY|Cookie:/i.test(text)||text.includes(key))throw Error('review input');
  bound+=b.length+200;content.push({type:'input_text',text});
 }
}
if(bound>=150000)throw Error('outside short request');
const request={model,reasoning:{effort:'low'},service_tier:'default',store:false,max_output_tokens:+m,input:[{role:'user',content}]};
const approval=JSON.parse(fs.readFileSync('enable.json','utf8'));
if(!approval.active || !id.startsWith(approval.active+'-') || !Number.isInteger(approval.limitCents)||approval.limitCents<1||approval.limitCents>100)throw Error('Paused');
const lock=fs.openSync('budget.lock','wx');
try{
const ledger='ledger.jsonl',logs=fs.existsSync(ledger)?fs.readFileSync(ledger,'utf8').trim().split('\n').map(JSON.parse):[],last=new Map(logs.map(l=>[l.id,l]));
const append=(x)=>fs.appendFileSync(ledger,JSON.stringify({when:new Date().toISOString(),id,...x})+'\n',{flush:true});
if(last.has(id)||[...last.values()].some(x=>x.state==='reserved'||x.state==='hold'))throw Error('duplicate request or outstanding reserve');
const spent=[...last.values()].reduce((a,x)=>a+x.cost,0),reserve=bound*200+ +m*600;
const runCost=[...last.values()].filter(x=>x.id.startsWith(approval.active+'-')).reduce((a,x)=>a+x.cost,0);if(runCost+reserve>approval.limitCents*100000)throw Error('Run cap');if(spent+reserve>cap)throw Error('Stop before $5. Prior '+spent/1e7+' reserve '+reserve/1e7);
append({state:'reserved',cost:reserve,model,effort:'low',tier:'default',bound,max:+m,files});
let r;try{r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(request),redirect:'error',signal:AbortSignal.timeout(300000)})}catch(err){console.log('Connection failure, reserve held',err.cause?.code||err.name);process.exitCode=2}
if(r){
 const j=await r.json();
 if(!r.ok){
 let error={status:r.status,code:j.error?.code,type:j.error?.type,param:j.error?.param};
 if([400,401,403,404,429].includes(r.status)&&!j.usage)append({state:'rejected',cost:0,...error});
 console.log(JSON.stringify(error)); process.exitCode=3;
 }else{
 const u=j.usage,read=u.input_tokens_details?.cached_tokens||0,write=u.input_tokens_details?.cache_write_tokens||0;
 const cost=(u.input_tokens-read-write)*80+read*4+write*100+u.output_tokens*400;
 const ok=(j.model===model||j.model?.startsWith(model+'-'))&&j.service_tier==='default'&&(!j.reasoning?.effort||j.reasoning.effort==='low')&&Number.isSafeInteger(cost)&&cost>=0&&cost<=reserve&&u.input_tokens<=bound&&u.output_tokens<=+m&&u.input_tokens>=read+write;
 const rec={state:ok?'accounted':'hold',cost:ok?cost:reserve,model:j.model,tier:j.service_tier,effort:j.reasoning?.effort,status:j.status,usage:u,usd:cost/1e7,total:(spent+cost)/1e7};
 append(rec);
 const answer=j.output.filter(x=>x.type==='message').flatMap(x=>x.content.map(c=>c.text||c.refusal)).join('\n');
 if(answer.includes(key))throw Error('secret detected');
 fs.writeFileSync(id+'.md',answer,{flag:'wx'});console.log(JSON.stringify(rec));
 }
}
} finally{fs.closeSync(lock);fs.unlinkSync('budget.lock')}