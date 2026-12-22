// Standard Responses pricing for prompts below 150k tokens, 2026-12-22.
// https://developers.openai.com/api/docs/pricing?latest-pricing=standard&latest-pricing-expanded=true
// Integer nanodollars per token keep fractional cache rates exact.
// Rates include cache reads and both explicit cache write durations.
const fixed=['low','medium','high','xhigh','max']
const flexible=['none',...fixed]
export const defaultModel='gpt-6.3-astra'
export const models={
  'gpt-6.3-astra':{name:'GPT-6.3 Astra',efforts:fixed,input:8000,output:40000,read:400,write30m:10000,write12h:20000},
  'gpt-6.1-terra':{name:'GPT-6.1 Terra',efforts:flexible,input:1000,output:5000,read:50,write30m:1250,write12h:2500},
  'gpt-6-luna':{name:'GPT-6 Luna',efforts:flexible,input:100,output:500,read:10,write30m:125,write12h:250}
}
export function validModel(model,effort){
  return typeof model==='string'&&Object.hasOwn(models,model)&&models[model].efforts.includes(effort)
}
// One existing ledger unit is 100 nanodollars. Always round up once per request.
export function requestBudget(model,available,bound,requested){
  const rate=models[model]
  const input=bound*rate.write12h,output=rate.output*3/2
  const max=Math.max(0,Math.min(requested,Math.floor((available*100-input)/output)))
  return {max,reserve:Math.ceil((input+max*output)/100)}
}
export function measuredCost(model,input,output,read,short,long){
  const r=models[model]
  return Math.ceil(((input-read-short-long)*r.input+read*r.read+short*r.write30m+long*r.write12h+output*r.output)/100)
}
