import {studioAssets} from './studio-assets.js'
import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const root=existsSync('node_modules/three')?'node_modules':'../node_modules'
const dir=process.argv[2]||'../samples'
const output=process.argv[3]||(root==='node_modules'?'../outputs':'../../outputs')
const entries=[
 ['mage','Wizard','Alderwatch'],['knight','Knight','Alderwatch'],
 ['orb-staff','Orb staff','Weapons'],['sword','Longsword','Weapons'],
 ['sun-shield','Sun shield','Armour'],['cuirass','Cuirass','Armour'],
 ['loot-chest','Loot chest','Props'],['crown-pass','Crown Pass','Terrain']
]
const models=[]
for(const {id,name,yaw} of studioAssets){
  if(!existsSync("studio/"+id+".glb"))continue
  models.push({id,name,yaw,type:'Tencent Studio',bytes:(await readFile('studio/'+id+'.glb')).toString('base64')})
}
for(const [id,name,type] of entries)models.push({id,name,type,bytes:(await readFile(dir+'/'+id+'.glb')).toString('base64')})
const bundle=await build({entryPoints:['atelier.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2020',legalComments:'inline',define:{RIFTMARCH_MODELS:JSON.stringify(models)}})
const html=(await readFile('atelier.html','utf8')).replace('<!--viewer-->',()=>'<script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
await mkdir(output,{recursive:true})
await writeFile(output+'/Riftmarch-Atelier.html',html+'\n<!-- '+await readFile(root+'/three/LICENSE','utf8')+' -->')
