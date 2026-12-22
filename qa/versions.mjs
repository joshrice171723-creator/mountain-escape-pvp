import fs from 'node:fs'

// Release numbers belong to verified game sources, including isolated previews. A newer QA tool commit,
// an older live client, or a planned next version cannot identify a test.
const folder=new URL('./releases/',import.meta.url)
const releases=fs.readdirSync(folder).filter(f=>/^\d+(?:-(?:preview|final))?\.json$/.test(f)).map(f=>{
  const item=JSON.parse(fs.readFileSync(new URL(f,folder),'utf8'))
  if(!Number.isSafeInteger(item.version)||item.version<1||![item.version+'.json',item.version+'-preview.json',item.version+'-final.json'].includes(f)||
    !/^[a-f0-9-]{36}$/.test(item.rev)||![item.hash,item.sha256].every(s=>/^[a-f0-9]{64}$/.test(s)))
    throw Error('Invalid release record '+f)
  return item
}).sort((a,b)=>a.version-b.version)

export function sourceInfo(hash,rev,records=releases){
  if(!/^[0-9a-f]{64}$/.test(hash))return {version:null,label:'Source unknown'}
  const matches=records.filter(item=>item.hash===hash)
  const release=matches.find(item=>item.rev===rev)||matches[0]
  return {hash,version:release?.version??null,label:release?'V.'+release.version:'Unverified source '+hash.slice(0,8),
    revision:release?.rev,versions:matches.map(item=>item.version)}
}
export function labelRun(run){
  const target=sourceInfo(run.base?.hash,run.base?.rev)
  return {...run,version:target.version,target}
}
export function labelMath(index){
  if(!index)return null
  const {build:buildAtCollection,rev:revisionAtCollection,...report}=index
  const target=sourceInfo(index.hash,revisionAtCollection)
  return {...report,target,build:target.version,rev:target.revision,buildAtCollection,revisionAtCollection}
}
