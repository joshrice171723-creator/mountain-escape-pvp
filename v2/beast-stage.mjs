// Load only for the private art preview. Keep concurrent releases isolated.
import {registerHooks} from 'node:module'
if(!process.env.RIFT_TEST_OUTPUT?.endsWith('/beasts/stage'))throw Error('preview output required')
registerHooks({load(url,context,next){
 const file=next(url,context)
 if(!url.endsWith('/build.mjs'))return file
 const content=String(file.source).replace('entryPoints:',`plugins:[{name:'drake-art',setup(b){
   b.onLoad({filter:/dungeon-creatures[.]js$/},async({path})=>{
     const text=await readFile(path,'utf8')
     return {contents:"import {wildDrake} from './drake-sculpt.js';"+text.replace('export function creatureArt(a,index){',"export function creatureArt(a,index){ if(['baby','twin','hydra'].includes(a.dragonType))return wildDrake(a.dragonType);")}
   })
 }}],entryPoints:`)
 return {...file,source:content}
}})
