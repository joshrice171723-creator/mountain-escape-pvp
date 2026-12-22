import {xpForLevel,levelForXP,MAX_XP} from './progression.js'
export {xpForLevel,levelForXP,MAX_XP}
export function upgradeResources(s){
  if(s.resourceVersion===2)return s
  const out={...s,resourceVersion:2}
  for(const k of ['wood','fire','fletch','fish','cook','mine','smith']){
    const key=k+'XP',x=Number.isSafeInteger(s[key])&&s[key]>0?s[key]:0
    const before=['mine','smith'].includes(k)?xpForLevel:n=>(['fish','cook'].includes(k)?10:20)*(n-1)**2
    let n=1
    while(n<99&&x>=before(n+1))n++
    const p=n===99?0:(x-before(n))/(before(n+1)-before(n))
    out[key]=xpForLevel(n)+Math.floor(p*(xpForLevel(n+1)-xpForLevel(n)))
  }
  return out
}
