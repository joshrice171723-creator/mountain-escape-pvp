import * as T from 'three'

// Below the walkable floor, a distant surface catches the exposed silhouette
// when a bay cuts away. Keep the colour range below the playable floor.
const depths=[
  [0x100f26,0x3e3471,0x8cb8ef], // Rift, star cloud
  [0x1c141b,0x552a24,0xbf5724], // Emberwatch, kiln
  [0x0d1e1a,0x254438,0x798d47], // Thornwatch, flooded roots
  [0x0c1921,0x235053,0x4ca6aa], // Juniper, tidewater
  [0x0e151d,0x273740,0x865431], // Blackpine, torch reflections
  [0x0b182a,0x225075,0x78c4e9], // Icefall, fractured ice
  [0x160e25,0x4a2556,0xc492d5], // Dusk, violet mist
  null,[0x21121a,0x54201d,0xda5324] // Ashfall, lava seams
]

// Tileable periodic waves. The cloud field, points and ripples cost no
// per-frame simulation or texture uploads after a floor change.
function deepWater(index,floor){
  const size=192,pixels=new Uint8Array(size*size*4)
  const [low,high,glint]=depths[index].map(c=>[c>>16,c>>8&255,c&255])
  const sky=index===0||index===6,water=index>=2&&index<=4
  const tau=Math.PI*2,clamp=v=>Math.min(1,Math.max(0,v))
  let seed=78631+index*113+floor
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0,n=0;j<size;j++){
    const z=j*tau/size
    const cross=Math.sin(3*z)+.39*Math.cos(8*z)
    for(let i=0;i<size;i++){
      const x=i*tau/size
      const warp=Math.sin(x*2+cross)+.32*Math.sin(x*5-z*3)+.08*Math.sin(x*19-z*11)
      const wave=Math.cos(z*2+x+warp)+.55*Math.sin(3*x-z+cross)
      const noise=random()
      let haze=.38+.17*wave+.12*warp+.11*noise,light
      if(sky){
        haze+=.15*Math.sin(z*7+warp*1.7+x)
        light=noise>.998?.28+.68*random():0
      }else if(water){
        const ripple=Math.cos(z*31+warp*3+.57*Math.sin(x*7+z*23))
        haze+=ripple*.096
        light=clamp((ripple+warp*.34+wave*.15-.99)*1.18)
      }else{
        const crack=Math.abs(wave+.26*warp+.1*noise)
        const frost=index===5
        haze+=(frost?.14:.06)*Math.sign(wave)
        light=clamp(1-crack*(frost?33:9))*(.38+.52*noise)
      }
      for(let k=0;k<3;k++){
        const tint=low[k]+(high[k]-low[k])*clamp(haze)
        pixels[n++]=tint+(glint[k]-tint)*light
      }
      pixels[n++]=255
    }
  }
  const map=new T.DataTexture(pixels,size,size)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// One set of abutments per floor. Make the low rim follow the actual mesh,
// including every change of grade on a switchback. No collision or pick hulls.
export function foundations(root,deck,p,floor){
  deck.computeBoundingBox()
  const {min,max}=deck.boundingBox
  const bottom=min.y-9
  const map=deepWater(p.index,floor)
  const width=max.x-min.x+480,length=max.z-min.z+480
  const deep=new T.PlaneGeometry(width,length)
  map.repeat.set(width/39,length/39)
  const basin=new T.Mesh(deep,new T.MeshBasicMaterial({map}))
  basin.name='Lower depths'
  basin.rotation.x=-Math.PI/2
  basin.position.set((min.x+max.x)/2,bottom,(min.z+max.z)/2)
  root.add(basin)

  const positions=[],colors=[],indices=[],spans=[]
  const color=new T.Color()
  function vertex(x,y,z,c,grade){
    positions.push(x,y,z)
    color.setHex(c).multiplyScalar(grade)
    colors.push(color.r,color.g,color.b)
    return positions.length/3-1
  }
  const {stone,dark,metal,index}=p
  const wild=index===2||index===5||index===8
  const depth=depths[index]
  const byX=new Map(),byZ=new Map()
  function add(map,k,u,y){
    if(!map.has(k))map.set(k,new Map())
    map.get(k).set(u,y)
  }
  const attr=deck.attributes.position
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=attr.getZ(i),y=attr.getY(i)
    add(byX,x,z,y)
    add(byZ,z,x,y)
  }
  function border({vertical,side,k,a,b},tiles){
    const stations=vertical?byX.get(k):byZ.get(k)
    const steps=[...stations].filter(([u])=>u>=a&&u<=b).sort((l,r)=>l[0]-r[0])
    const points=[]
    for(let i=0;i<steps.length;i++){
      const [u,y]=steps[i],prior=points.at(-1),next=steps[i+1]
      if(prior&&next&&prior[1]===y&&next[1]===y&&next[0]-prior[0]<=4)continue
      points.push([u,y])
    }
    // Keep crossing mouths open. Never occupy more than one side of a gap.
    let gap=32
    for(const t of tiles){
      const center=vertical?t.z:t.x,radius=(vertical?t.d:t.w)/2
      if(center+radius<=a||center-radius>=b)continue
      const delta=((vertical?t.x:t.z)-k)*side-(vertical?t.w:t.d)/2
      if(delta>0)gap=Math.min(gap,delta)
    }
    const limit=gap*.46
    const first=indices.length
    let last
    for(let i=0;i<points.length;i++){
      const [u,y]=points[i]
      const variation=.5+.5*Math.cos(2.139*u+.431*k+floor)
      const rib=wild?variation:i%3===1?1:.12
      const reach=v=>Math.min(v,limit)
      const rim=(distance,level,tint,fade)=>{
        const v=k+side*distance
        return vertical?vertex(v,level,u,tint,fade):vertex(u,level,v,tint,fade)
      }
      const shoulder=reach(.56),cut=reach(.81+rib*.38)
      const end=reach(4.3+variation*2.7)
      const row=[
        rim(0,y-.16,dark,.72),
        rim(0,y+.043,stone,.94),
        rim(shoulder*.45,y+.074,wild?stone:metal,.78),
        rim(shoulder,y+.026,stone,.52+.16*variation),
        rim(shoulder,y-.29,stone,.27),
        rim(shoulder*.62,y-.39,dark,.52),
        rim(shoulder*.62,y-.83,dark,.68),
        rim(cut,y-1.06,p.stone,.36+.18*rib),
        rim(cut,y-1.41,stone,.19+.16*rib),
        rim(reach(1.14+rib*1.17),y-3.78-variation,depth[1],.45+.49*rib),
        rim(end,bottom-1,depth[0],.84)
      ]
      if(last)for(let j=1;j<row.length;j++)
        indices.push(last[j-1],last[j],row[j],last[j-1],row[j],row[j-1])
      // Return the exposed end into the stone instead of showing the hollow
      // underneath when the next wall around a corner is hidden.
      if(i===0||i===points.length-1){
        const center=rim(0,bottom-1,depth[0],.65)
        for(let j=2;j<row.length;j++)indices.push(center,row[j-1],row[j])
      }
      last=row
    }
    spans.push({vertical,k,a,b,first,end:indices.length})
  }
  function finish(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const source=positions.length/3>65535?new Uint32Array(indices):new Uint16Array(indices)
    positions.length=colors.length=indices.length=0
    byX.clear()
    byZ.clear()
    geometry.setIndex(new T.BufferAttribute(source.slice(),1).setUsage(T.DynamicDrawUsage))
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    mesh.name='Dungeon substructure'
    root.add(mesh)
    let lastX,lastZ
    function update(x,z){
      // Keep a generous margin around the tall-bay range. Only repack when
      // entering another sector. No per-frame vertex or material changes.
      const cx=Math.floor(x/16)*16+8,cz=Math.floor(z/16)*16+8
      if(cx===lastX&&cz===lastZ)return
      lastX=cx;lastZ=cz
      let count=0
      const attr=geometry.index
      for(const {vertical,k,a,b,first,end} of spans){
        const v=vertical?cx:cz,u=vertical?cz:cx
        if((v-k)**2+Math.max(a-u,u-b,0)**2>116**2)continue
        attr.array.set(source.subarray(first,end),count)
        count+=end-first
      }
      geometry.setDrawRange(0,count)
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,count)
      attr.needsUpdate=true
    }
    function dispose(){
      geometry.dispose()
      mesh.material.dispose()
      map.dispose()
      deep.dispose()
      basin.material.dispose()
    }
    return {update,dispose}
  }
  return {border,finish}
}
