import {readFileSync,writeFileSync} from 'node:fs'
import {ShapeUtils,Vector2} from 'three'
const html=readFileSync('../../../ex/outputs/Dungeons/Mines.html','utf8')
const shapes=Array.from(html.matchAll(/<path d="([^"]+)" fill="#6b6052"/g),m=>{
 const rings=m[1].split('Z').filter(Boolean).map(s=>s.slice(1).split(' ').slice(0,-1).map(p=>{const [x,z]=p.split(',').map(Number);return new Vector2(Math.round((1200+x)*10)/10,z)}))
 const faces=ShapeUtils.triangulateShape(rings[0],rings.slice(1))
 return {rings:rings.map(r=>r.map(p=>p.toArray())),faces}
})
if(shapes.length!==4)throw Error('Check atlas')
console.log(shapes.map(s=>s.faces.length))
writeFileSync('mine-floor.js','// Generated from Dungeons/Mines.html by mine-floor.mjs\nexport const floors='+JSON.stringify(shapes)+'\n')
