import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true})
try{
const page=await browser.newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.setContent(readFileSync(resolve('../audit/Builder-current.html'),'utf8'))
const totals=await page.evaluate(()=>{
let groups=0,ores=0
for(let i=0;i<pages.length;i++){
 area.value=i;load()
 for(let j=0;j<pages[i].groups.length;j++){
   pick(j);groups++
   if(!document.querySelector('svg')||/NaN|undefined/.test(document.querySelector('svg').outerHTML))throw Error(pages[i].name+' '+j)
 }
 for(let j=0;j<(pages[i].nodes?.length||0);j++){ore.value=j+1;update();ores++}
}
return [pages.length,groups,ores]
})
console.log(totals,errors)
assert.deepEqual(totals,[23,392,101]);assert.deepEqual(errors,[])
}finally{await browser.close()}
