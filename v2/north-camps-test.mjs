import assert from 'node:assert/strict'
import {northernSites} from './north-camps.js'
import {northFootprints} from './north-sites.js'
import {pilotBlocked,pilotWet} from './pilot-ground.js'
import {bandCap} from './depth-levels.js'
import {campCreature} from './game.js'
import {makeMonster} from './monsters.js'
const sites=northernSites(new Set())
assert.equal(sites.length,480)
assert.equal(sites.filter(a=>a.kind==='prize').length,48)
for(const [x,z] of [[355,-1270],[0,-1490]]){
  const nearest=Math.min(...sites.map(p=>Math.hypot(x-p.x,z-p.z)))
  console.log('Portal clearance',x,z,nearest)
  assert(nearest>=20)
}
assert(sites.some(p=>p.kind==='prize'&&Math.hypot(p.x,p.z+1490)<25))
const checked=new Set()
for(const [i,p] of sites.entries()){
  const {x,z}=p
  assert(!pilotBlocked(x,z)&&!pilotWet(x,z),p.camp)
  for(const [cx,cz,r] of northFootprints)assert(Math.hypot(cx-x,cz-z)>r+3,p.camp)
  assert([0,210,-210].every(mid=>Math.abs(x-mid)>6))
  assert([-1220,-1320,-1420].every(mid=>Math.abs(z-mid)>5))
  const a=campCreature(p,1716+i)
  assert.equal(a.biome,z<-1320?'fire':'frost')
  if(p.form.endsWith('Dragon')){
    assert.equal(a.species,'wyrm')
    assert.equal(a.spell,z<-1320?'flame':'frost')
  }
  if(!checked.has(a.name)){
    const m=makeMonster(a.species,null,a.form,a.biome)
    m.update({moving:true,attack:.5})
    checked.add(a.name)
  }
  const cap=bandCap(z)
  assert(a.eliteTier?a.level>cap&&a.level<=cap*2:a.level<=cap&&a.level>cap-10)
}
console.log('480 homes, 48 captains, models',checked.size)
