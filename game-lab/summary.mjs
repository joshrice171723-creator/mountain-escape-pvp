import {readdirSync,readFileSync} from 'node:fs'
for(const f of readdirSync(new URL('results/',import.meta.url)).filter(f=>f.endsWith('.json'))){
const v=JSON.parse(readFileSync(new URL('results/'+f,import.meta.url)))
if(!v.first)continue
console.log([f,v.speed,v.sec,v.state.kills,v.state.combat,v.first.combat5,v.first.combat10,v.first.combat20,v.milestones.gate?.weapon,v.first.attack5,v.first.attack10,v.deaths.length,v.meals,v.log.at(-1).what,v.state.gold].join(' '))
}
