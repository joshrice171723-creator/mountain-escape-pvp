import {finishColossus} from './colossus.js'
import {paintBeast} from './beast-material.js'
import {dressGiant} from './giant-regalia.js'
import {Color,Float32BufferAttribute} from 'three'

// Cache finished geometry by source mesh and authored appearance. Bone indices
// remain untouched. No extra draw call, texture, light or overlay per actor.
const finishes=new WeakMap()
const regions={
  pine:[0x376551,0xadc995,.046],scrub:[0x87512a,0xf6c56f,.088],
  clay:[0x8b3026,0xe69362,-.073],moor:[0x4b365c,0xb1a1de,-.044],
  frost:[0x345374,0x99dafa,.023],fire:[0x48222e,0xea642f,.111]
}
const named={
  'Basalt Knuckle':[0x343341,0xf78839,-.116],
  'Grave Lantern':[0x293446,0x98eae3,.149],
  'The Ice Mason':[0x366d83,0xdaeff8,.103],
  'The Thunder Shepherd':[0x394675,0xffda80,-.123],
  'The Thunder Shepherd Guard':[0x28365a,0xadaff2,.041],
  'Skyhold Warden':[0x304679,0x93d4fa,.067],
  'Ice Giant':[0x304677,0x76c1ec,-.107],
  Whiteout:[0x628fb7,0xfdfbff,-.092]
}
export function finishSculpt(mesh,key,a){
  const source=mesh.geometry,giant=key==='sungiant'||key==='frostgiant'
  const tier=a.eliteTier,champion=tier==='Silver'||tier==='Gold'
  const [cloth,edge,lean]=named[a.name]??regions[a.biome]??[0x3d4c65,0xabc7dc,0]
  const id=[cloth,edge,tier,key,giant?a.biome:null,a.name].join('-')
  if(!finishes.has(source))finishes.set(source,new Map())
  const cache=finishes.get(source)
  if(!cache.has(id)){
    const geometry=source.clone(),material=mesh.material.clone()
    const {position:p,color:old,skinIndex:b,normal:n}=source.attributes
    const tint=new Color(cloth),rim=new Color(edge),badge=new Color(tier==='Silver'?0xc4deff:0xffb92e)
    const beard=new Color(0x592d24),dye=new Color(),colors=new Float32BufferAttribute(new Float32Array(3*p.count),3)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),bone=b?.getX(i),side=Math.abs(x)
      if(old)dye.fromBufferAttribute(old,i)
      else dye.setRGB(1,1,1)
      const arm=bone===2||bone===3
      if(key==='titan'&&a.name==='Skyhold Warden'){
        dye.lerp(y>.612&&side>.227?rim:tint,.53)
        if(side>.278&&y>.569)geometry.attributes.position.setY(i,y+.046*Math.abs(Math.sin(x*21)))
      }
      if(key==='sungiant'){
        const head=x>.214&&y<.228&&z>.102,grip=bone===3&&y>=.214&&y<.345&&z>.07
        const trim=arm&&y>.63&&dye.g>.18,bracer=arm&&y>.356&&y<.49&&dye.g>.15
        if(head){
          // Broaden a maul face or taper a splitting head inside its old reach.
          const width=a.biome==='clay'?1.26:a.biome==='pine'?.77:a.biome==='moor'?1.12:.94
          geometry.attributes.position.setX(i,.305+(x-.305)*width)
          const facet=.37+.55*Math.max(0,n.getZ(i))+.13*Math.abs(n.getY(i))
          dye.setHex(y<.052||y>.163?0x9dbacc:0x516983).multiplyScalar(facet)
          if(y>.097&&y<.128)dye.lerp(rim,.46)
        }else if(grip)dye.setHex(0x3f2826)
        else if(trim||bracer)dye.lerp(trim?tint:rim,.86)
        else if(bone===1&&y<.89&&z>.012)dye.lerp(beard,.67)
        else if(y>.289&&y<.478&&!arm)dye.lerp(tint,.67)
        else if(bone===4||bone===5)dye.lerp(tint,y<.125?.52:.21)
      }else if(key==='frostgiant'&&arm&&y>.44&&y<.71)dye.lerp(rim,.42)
      else if(['boneguard','thornarcher','cryptmage'].includes(key)&&side>.12&&y>.38&&y<.737)dye.lerp(tint,.22)
      if(champion&&((arm&&y>.675&&y<.752)||(y>.245&&y<.285&&side>.081))){
        dye.lerp(badge,.81)
      }
      // Preserve relief in the sculpt while tinting the dominant planes of each clan.
      if(giant){
        const value=Math.min(1,.16+.37*dye.r+.41*dye.g+.22*dye.b)
        const face=y>.76&&z>.05&&side<.165
        const band=y>.56&&y<.75&&side>.17
        const tool=x>.205&&z>.095&&y<.25
        const distinct=!!named[a.name]
        const albedo=tool||band?rim:tint
        const mix=face?.22:tool?.58:band?.81:distinct?.74:a.biome==='fire'?.52:.65
        dye.lerp(albedo.clone().multiplyScalar(value),mix)
        if(champion&&band)dye.lerp(badge,.7)
        if(distinct&&y>.84&&!face&&side<.2)dye.lerp(rim,.55)
      }
      if(key==='boneguard'&&y>.826&&side<.197)geometry.attributes.position.setX(i,x*.83)
      if(champion&&arm&&y>.644&&y<.802){
        const tooth=tier==='Silver'?Math.abs(Math.sin(27*x)):Math.abs(Math.sin(43*x))
        geometry.attributes.position.setY(i,y+.039*tooth)
      }
      // Retain broad highlights. Attenuate undersides and recessed seams.
      const cavity=.88+.17*n.getY(i)+.08*n.getZ(i)+.052*Math.sin(94*y+31*x-17*z)
      // A cool shadow plane and warm lit edge retain contrast under flat dungeon light.
      const edgeLight=Math.max(0,n.getY(i)*.65+n.getX(i)*.46-n.getZ(i)*.48)
      dye.r*=.97+.19*edgeLight
      dye.b*=1.09-.12*edgeLight
      if(key==='boneguard'&&champion&&y>.72&&dye.r>dye.g*1.6)dye.lerp(badge,.82)
      if(['kaia','selene','nyra'].includes(key)&&arm&&y>.37&&y<.59)dye.lerp(rim,.23)
      dye.multiplyScalar(cavity)
      colors.setXYZ(i,dye.r,dye.g,dye.b)
    }
    geometry.setAttribute('color',colors)
    if(giant||['boneguard','thornarcher','cryptmage','dragon','hydra','twin','baby','titan'].includes(key))dressGiant(geometry,a,key)
    material.vertexColors=true
    material.roughness=giant?.655:key==='boneguard'?.56:.741
    material.metalness=giant?.093:key==='boneguard'?.175:.034
    if(giant||key==='titan')finishColossus(geometry,material,key,a)
    else{paintBeast(material,['kaia','nyra','selene'].includes(key)?'weave':'steel',4.6,.64);geometry.userData.finish=key}
    cache.set(id,{geometry,material})
  }
  Object.assign(mesh,cache.get(id))
  return giant?lean*1.32+(tier==='Gold'?-.063:tier==='Silver'?.035:0):0
}
