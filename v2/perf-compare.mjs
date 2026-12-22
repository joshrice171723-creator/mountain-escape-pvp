import fs from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
const req=createRequire(import.meta.url)
const d=process.env.TEMP+'/mep-perf/'
const median=t=>{t.sort((a,b)=>a-b);return (t[t.length/2-1]+t[t.length/2])/2}
for(const key of ['base','final']){
 const all=[]
 for(const r of JSON.parse(fs.readFileSync(d+key+'.json'))){
 const t=r.times.slice(2);all.push(...t)
 console.log(key,r.name,median(t),t[28],r.calls,r.triangles)
 }
 console.log('all',median(all),all[85])
}
const dir=path.dirname(req.resolve('playwright-core/package.json'))
const {PNG}=req(dir+'/lib/utilsBundle.js')
for(const n of ['town','turn','reverse']){
 const [a,b]=['base','final'].map(k=>PNG.sync.read(fs.readFileSync(d+k+n+'.png')).data)
 let sum=0,changed=0
 for(let i=0;i<a.length;i++){sum+=Math.abs(a[i]-b[i]);if(Math.abs(a[i]-b[i])>10)changed++}
 console.log(n,sum/(a.length*.75),changed/(a.length*.75))
}
